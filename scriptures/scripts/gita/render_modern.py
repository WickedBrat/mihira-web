#!/usr/bin/env python3
"""Stage 2 of the Bhagavad Gita corpus build: draft Mihira's own modern English.

Reads  bhagavad-gita/build/sources.json   (from parse_sources.py)
Writes bhagavad-gita/build/renderings.json

For every verse Claude drafts:
  rendering      faithful modern-English translation of the Sanskrit (Mihira's own text)
  essence        one plain line on what the verse means for a reader's life
  section_title  2-6 word heading
  themes         1-4 tags from THEMES
  life_topics    0-4 tags from LIFE_TOPICS

Everything produced here is a DRAFT: the build marks it review_status="unreviewed" until a
reviewer approves it. Uses the Message Batches API (50% cheaper, async), standard library only.

  export ANTHROPIC_API_KEY=...
  python3 render_modern.py submit          # create the batch, saves build/batch_state.json
  python3 render_modern.py status          # poll
  python3 render_modern.py fetch           # download + validate -> build/renderings.json
  python3 render_modern.py retry           # re-run failed chunks synchronously, merge
"""
from __future__ import annotations

import argparse
import json
import os
import re
import ssl
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

MODEL = "claude-opus-5-5"
API = "https://api.anthropic.com/v1"
CHUNK = 24

THEMES = [
    "action", "abundance", "attention", "clarity", "compassion", "contentment", "courage",
    "desire", "detachment", "devotion", "discernment", "discipline", "duty", "ego", "equanimity",
    "faith", "family", "grace", "grief", "humility", "integrity", "knowledge", "leadership",
    "liberation", "loyalty", "meditation", "mind", "mortality", "nature", "practice", "purpose",
    "renunciation", "responsibility", "restraint", "sacrifice", "self-knowledge", "self-mastery",
    "self-trust", "service", "steadiness", "stillness", "surrender", "the divine", "wealth",
    "wisdom", "war", "food", "speech",
]
LIFE_TOPICS = [
    "anger", "anxiety", "burnout", "career", "comparison", "conflict", "decision-making",
    "devotion", "discipline", "ego", "envy", "ethics", "family", "fear", "focus", "forgiveness",
    "grief", "habits", "health", "impulse", "leadership", "loss", "meaning", "meditation",
    "mental_health", "motivation", "overthinking", "pressure", "purpose", "relationships",
    "responsibility", "restlessness", "self-worth", "spirituality", "stress", "temptation",
    "wealth", "work",
]

SYSTEM = """You are translating the Bhagavad Gita for Mihira, a premium spiritual app for the modern Indian diaspora. You read Sanskrit closely and write clear, warm, contemporary English.

For each verse you receive the Devanagari, an IAST transliteration, and a public-domain 1909 English translation by Swami Swarupananda for reference. Produce Mihira's OWN rendering from the Sanskrit. Do not copy or lightly reword Swarupananda; use it only to check meaning.

rendering
- Faithful to the Sanskrit: keep every idea, image and epithet's meaning; add nothing that is not in the verse. Readers will rely on this as "what the verse says".
- Modern English: no thee/thou/thy/hath/verily. Second person "you".
- Keep names (Arjuna, Krishna, Partha, Kaunteya...). For a vocative epithet, keep the name and add meaning only if it matters ("Arjuna, son of Kunti").
- Keep key Sanskrit terms that have no good English equivalent (dharma, yoga, karma, guna, Brahman, prakriti, atman) but make the sentence understandable around them; at most one short parenthetical gloss per verse.
- 1-3 sentences. Narrative verses (battle, lists of warriors) stay plain and brief.
- If Swarupananda groups several verses into one paragraph, still render each verse from its own Sanskrit so the renderings read in sequence.

essence
- One sentence, max 22 words, on what this verse offers a person today. Grounded in the verse, not generic self-help. For narrative verses, describe the moment ("Arjuna's resolve collapses as he sees his teachers across the field.").

section_title
- 2-6 words naming the verse's idea ("Action without attachment").

themes: 1-4 from the allowed list. life_topics: 0-4 from the allowed list; only where a reader with that problem would genuinely benefit from this verse (leave empty for narrative or cosmological verses).

Return JSON only, matching the schema, one entry per input verse, same ids."""


def schema() -> dict:
    return {
        "type": "object",
        "additionalProperties": False,
        "required": ["verses"],
        "properties": {
            "verses": {
                "type": "array",
                "items": {
                    "type": "object",
                    "additionalProperties": False,
                    "required": ["id", "rendering", "essence", "section_title", "themes", "life_topics"],
                    "properties": {
                        "id": {"type": "string"},
                        "rendering": {"type": "string"},
                        "essence": {"type": "string"},
                        "section_title": {"type": "string"},
                        "themes": {"type": "array", "items": {"type": "string", "enum": THEMES}},
                        "life_topics": {"type": "array", "items": {"type": "string", "enum": LIFE_TOPICS}},
                    },
                },
            }
        },
    }


def paths(root: Path) -> dict:
    b = root / "bhagavad-gita" / "build"
    return {"sources": b / "sources.json", "state": b / "batch_state.json",
            "raw": b / "batch_results.jsonl", "out": b / "renderings.json"}


def chunks(records: list[dict]) -> dict[str, list[dict]]:
    out: dict[str, list[dict]] = {}
    by_ch: dict[int, list[dict]] = {}
    for r in records:
        by_ch.setdefault(r["chapter"], []).append(r)
    for ch, rs in by_ch.items():
        for i in range(0, len(rs), CHUNK):
            part = rs[i:i + CHUNK]
            out[f"ch{ch:02d}-{part[0]['verse']:02d}-{part[-1]['verse']:02d}"] = part
    return out


def user_prompt(part: list[dict]) -> str:
    ch = part[0]["chapter"]
    lines = [f"Bhagavad Gita, chapter {ch}. Verses:"]
    for r in part:
        st = r["source_translation"]
        grp = f" (Swarupananda renders verses {st['verse_group'][0]}-{st['verse_group'][1]} together)" if st["verse_group"] else ""
        lines.append(
            f"\n<verse id=\"{r['id']}\" ref=\"{ch}.{r['verse']}\" speaker=\"{r['speaker']}\">\n"
            f"devanagari: {' / '.join(r['devanagari'])}\n"
            f"iast: {' / '.join(r['iast'])}\n"
            f"swarupananda_1909{grp}: {st['text']}\n</verse>")
    return "\n".join(lines)


def params(part: list[dict]) -> dict:
    return {
        "model": MODEL,
        "max_tokens": 16000,
        "system": SYSTEM,
        "messages": [{"role": "user", "content": user_prompt(part)}],
        "output_config": {"effort": "medium", "format": {"type": "json_schema", "schema": schema()}},
    }


def ssl_context() -> ssl.SSLContext:
    # python.org builds on macOS ship without system CA certs; use certifi's bundle when present.
    try:
        import certifi
        return ssl.create_default_context(cafile=certifi.where())
    except ImportError:
        return ssl.create_default_context()


def call(method: str, url: str, body: dict | None = None) -> dict | str:
    key = os.environ.get("ANTHROPIC_API_KEY")
    if not key:
        sys.exit("ANTHROPIC_API_KEY is not set")
    req = urllib.request.Request(url, method=method, data=json.dumps(body).encode() if body else None,
                                 headers={"x-api-key": key, "anthropic-version": "2023-06-01",
                                          "content-type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=170, context=ssl_context()) as res:
            text = res.read().decode()
    except urllib.error.HTTPError as e:
        sys.exit(f"API error {e.code}: {e.read().decode()[:800]}")
    return json.loads(text) if text.lstrip().startswith("{") else text


# ------------------------------------------------------------------ validation

ARCHAIC = re.compile(r"\b(thee|thou|thy|thine|hath|verily|doth|shalt)\b", re.I)


def validate(part: list[dict], payload: dict) -> tuple[dict, list[str]]:
    want = {r["id"] for r in part}
    got = {}
    errs = []
    for v in payload.get("verses", []):
        if v["id"] not in want:
            errs.append(f"unexpected id {v['id']}")
            continue
        if v["id"] in got:
            errs.append(f"duplicate id {v['id']}")
        if ARCHAIC.search(v["rendering"]):
            errs.append(f"{v['id']}: archaic wording")
        if not (15 <= len(v["rendering"]) <= 900):
            errs.append(f"{v['id']}: rendering length {len(v['rendering'])}")
        if len(v["essence"].split()) > 30:
            errs.append(f"{v['id']}: essence too long")
        if not 1 <= len(v["themes"]) <= 4 or len(v["life_topics"]) > 4:
            errs.append(f"{v['id']}: tag counts")
        got[v["id"]] = v
    missing = want - set(got)
    if missing:
        errs.append(f"missing ids {sorted(missing)}")
    return got, errs


def text_of(message: dict) -> str:
    if message.get("stop_reason") in ("max_tokens", "refusal"):
        raise ValueError(f"stop_reason={message['stop_reason']}")
    return "".join(b.get("text", "") for b in message.get("content", []) if b.get("type") == "text")


# ------------------------------------------------------------------ commands

def cmd_submit(p, parts):
    if p["state"].exists() and not ARGS.force:
        sys.exit(f"{p['state']} exists (a batch was already submitted). Use --force to submit again.")
    reqs = [{"custom_id": cid, "params": params(part)} for cid, part in parts.items()]
    res = call("POST", f"{API}/messages/batches", {"requests": reqs})
    p["state"].write_text(json.dumps({"batch_id": res["id"], "submitted": time.time(),
                                      "chunks": list(parts)}, indent=1))
    print(f"submitted batch {res['id']} with {len(reqs)} requests")


def cmd_status(p, parts):
    st = json.loads(p["state"].read_text())
    res = call("GET", f"{API}/messages/batches/{st['batch_id']}")
    print(res["processing_status"], res["request_counts"])


def cmd_cancel(p, parts):
    st = json.loads(p["state"].read_text())
    res = call("POST", f"{API}/messages/batches/{st['batch_id']}/cancel", {})
    print(res["processing_status"], res["request_counts"])


def merge_out(p, results: dict):
    existing = json.loads(p["out"].read_text()) if p["out"].exists() else {}
    existing.update(results)
    p["out"].write_text(json.dumps(existing, ensure_ascii=False, indent=1))
    return existing


def cmd_fetch(p, parts):
    st = json.loads(p["state"].read_text())
    meta = call("GET", f"{API}/messages/batches/{st['batch_id']}")
    if meta["processing_status"] != "ended":
        sys.exit(f"batch not finished: {meta['processing_status']} {meta['request_counts']}")
    raw = call("GET", meta["results_url"])
    p["raw"].write_text(raw if isinstance(raw, str) else json.dumps(raw))
    results, failed = {}, []
    for line in p["raw"].read_text().splitlines():
        if not line.strip():
            continue
        row = json.loads(line)
        cid = row["custom_id"]
        try:
            if row["result"]["type"] != "succeeded":
                raise ValueError(row["result"]["type"])
            got, errs = validate(parts[cid], json.loads(text_of(row["result"]["message"])))
            if errs:
                raise ValueError("; ".join(errs[:5]))
            results.update(got)
        except Exception as e:  # noqa: BLE001
            failed.append(cid)
            print(f"  [fail] {cid}: {e}", file=sys.stderr)
    merged = merge_out(p, results)
    st["failed"] = failed
    p["state"].write_text(json.dumps(st, indent=1))
    print(f"ok {len(results)} verses; failed chunks {len(failed)}; total in renderings.json {len(merged)}")


def cmd_retry(p, parts):
    st = json.loads(p["state"].read_text()) if p["state"].exists() else {}
    done = json.loads(p["out"].read_text()) if p["out"].exists() else {}
    todo = [cid for cid, part in parts.items() if any(r["id"] not in done for r in part)]
    if ARGS.only:
        todo = [ARGS.only]
    todo = todo[: ARGS.limit] if ARGS.limit else todo
    still = []
    for cid in todo:
        try:
            msg = call("POST", f"{API}/messages", params(parts[cid]))
            got, errs = validate(parts[cid], json.loads(text_of(msg)))
            if errs:
                raise ValueError("; ".join(errs[:5]))
            merge_out(p, got)
            print(f"  [ok] {cid}")
        except Exception as e:  # noqa: BLE001
            still.append(cid)
            print(f"  [fail] {cid}: {e}", file=sys.stderr)
    if st:
        st["failed"] = still
        p["state"].write_text(json.dumps(st, indent=1))
    print(f"retried {len(todo)}; still failing {len(still)}")


def main():
    global ARGS
    ap = argparse.ArgumentParser()
    ap.add_argument("cmd", choices=["submit", "status", "fetch", "retry", "cancel", "preview"])
    ap.add_argument("--root", default=str(Path(__file__).resolve().parents[2]))
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--only", help="retry: run just this chunk id (e.g. ch02-25-48)")
    ap.add_argument("--limit", type=int, default=0, help="retry: max chunks this run")
    ARGS = ap.parse_args()
    p = paths(Path(ARGS.root))
    if ARGS.cmd in ("status", "fetch", "cancel") and not p["state"].exists():
        sys.exit("No batch submitted yet - run `render_modern.py submit` first.")
    parts = chunks(json.loads(p["sources"].read_text()))
    if ARGS.cmd == "preview":
        cid = next(iter(parts))
        print(f"{len(parts)} chunks; first = {cid}\n\n{user_prompt(parts[cid])[:3000]}")
        return
    {"submit": cmd_submit, "status": cmd_status, "fetch": cmd_fetch, "retry": cmd_retry,
     "cancel": cmd_cancel}[ARGS.cmd](p, parts)


if __name__ == "__main__":
    main()
