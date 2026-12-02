#!/usr/bin/env python3
"""Stage 1 of the Bhagavad Gita corpus build: parse licence-clean sources.

Inputs (all under scriptures/raw/):
  sbg.txt.gz        Swami Swarupananda, Srimad-Bhagavad-Gita (Advaita Ashrama, 1909),
                    proofread e-text from sacred-texts.com. Public domain (pre-1929,
                    translator d. 1906). Per-verse numbered English + notes.
  gita-verse.json   Devanagari verse text from github.com/gita/gita (data/verse.json),
                    released under The Unlicense. ONLY the Devanagari `text` field is
                    used. Its `transliteration` and `word_meanings` fields are NOT used
                    (they follow a modern copyrighted edition's scheme); IAST is
                    generated here from the Devanagari instead.

Output:
  scriptures/bhagavad-gita/build/sources.json   one record per verse (701: 700 numbered
                                                verses + Arjuna's unnumbered question 13.0)

Numbering follows the common 700-verse vulgate (Shankara / Swarupananda). The gita/gita
dataset numbers chapter 13 with 35 verses (Arjuna's question as 13.1); it is remapped so
that question becomes 13.0 and the rest shift down by one.

Usage:  python3 parse_sources.py [--root path/to/scriptures]
"""
from __future__ import annotations

import argparse
import gzip
import json
import re
import sys
from pathlib import Path


EXPECTED = [47, 72, 43, 42, 29, 47, 30, 28, 34, 42, 55, 20, 34, 27, 20, 24, 28, 78]  # = 700

ORDINALS = ["FIRST", "SECOND", "THIRD", "FOURTH", "FIFTH", "SIXTH", "SEVENTH", "EIGHTH", "NINTH",
            "TENTH", "ELEVENTH", "TWELFTH", "THIRTEENTH", "FOURTEENTH", "FIFTEENTH", "SIXTEENTH",
            "SEVENTEENTH", "EIGHTEENTH"]

SPEAKERS_EN = {
    "Dhritarashtra said": "Dhritarashtra",
    "Sanjaya said": "Sanjaya",
    "Arjuna said": "Arjuna",
    "The Blessed Lord said": "Krishna",
}
SPEAKERS_SA = {
    "धृतराष्ट्र": "Dhritarashtra",
    "सञ्जय": "Sanjaya",
    "संजय": "Sanjaya",
    "अर्जुन": "Arjuna",
    "भगवान": "Krishna",
    "भगवानु": "Krishna",
}

SWARUPANANDA = {
    "translator": "Swami Swarupananda",
    "title": "Srimad-Bhagavad-Gita",
    "publisher": "Advaita Ashrama, Mayavati",
    "year": 1909,
    "url": "https://sacred-texts.com/hin/sbg/index.htm",
    "rights": "PUBLIC_DOMAIN",
    "rights_note": "Published 1909; translator died 1906. Public domain in US (pre-1929) and India (life+60).",
}
GITA_DATASET = {
    "source": "github.com/gita/gita data/verse.json (Devanagari field only)",
    "url": "https://github.com/gita/gita",
    "rights": "UNLICENSE",
    "rights_note": "Ancient text; dataset released under The Unlicense (public-domain dedication).",
}


# ---------------------------------------------------------------- Swarupananda

PAGE_RE = re.compile(r"^\[p\. [0-9ivxlc]+\]$")
VERSE_RE = re.compile(r"^(\d+)(?:-(\d+))?\.\s+(.*)$")
NOTE_RE = re.compile(r"^\^(\d+):(\d+)\s+(.*)$")
MARKER_RE = re.compile(r"\s*\[\*(?:\d+|\*)\]")


def clean(text: str) -> str:
    text = MARKER_RE.sub("", text)
    text = text.replace("[paragraph continues]", " ")
    text = re.sub(r"\s+", " ", text).strip()
    text = text.replace(" ,", ",").replace(" .", ".").replace(". (", ". (")
    return text


# Swarupananda folds a few verses into a neighbour without a range label. Each override says
# "the paragraph printed under number N covers verses N..M" (checked against the Sanskrit).
GROUP_OVERRIDES = {
    (1, 27): 28,  # his 1.27 renders 1.27 + 1.28a ("spoke thus sorrowfully..."); 1.28b opens his 1.29
}


def parse_swarupananda(path: Path) -> dict:
    raw = gzip.open(path, "rt", encoding="utf-8").read()
    lines = [ln.rstrip() for ln in raw.splitlines()]

    # chapter boundaries: lines that are exactly "<ORDINAL> CHAPTER" (body, not the contents table)
    starts = {}
    for i, ln in enumerate(lines):
        m = re.fullmatch(r"(\w+) CHAPTER", ln.strip())
        if m and m.group(1) in ORDINALS:
            starts[ORDINALS.index(m.group(1)) + 1] = i
    if len(starts) != 18:
        sys.exit(f"Swarupananda: found {len(starts)} chapter headings, expected 18")
    bounds = sorted(starts.items())

    out: dict[tuple[int, int], dict] = {}
    for idx, (ch, start) in enumerate(bounds):
        end = bounds[idx + 1][1] if idx + 1 < len(bounds) else len(lines)
        body = lines[start + 1:end]

        verses: list[dict] = []   # in order
        notes: dict[int, list[str]] = {}
        speaker = None
        current = None
        last_note = None
        skipping = False
        for ln in body:
            s = ln.strip()
            if not s or PAGE_RE.match(s) or s == "[]" or "at sacred-texts.com" in s:
                continue
            if s.startswith("THE GREATNESS OF THE GITA") or s == "INDEX":
                break  # back matter (Gita-mahatmya, index) is not part of the 700 verses
            if s.startswith("Next:") or s.startswith("Footnotes"):
                current = None
                continue
            if s.startswith("Thus in the Srimad-Bhagavad-Gita") or skipping:
                # closing colophon; skip until the footnotes begin
                skipping = not NOTE_RE.match(s)
                current = None
                if skipping:
                    continue
            nm = NOTE_RE.match(s)
            if nm:
                num = int(nm.group(2))
                notes.setdefault(num, []).append(nm.group(3))
                last_note = num
                current = None
                continue
            sp = s.rstrip(":")
            if s.endswith(":") and sp in SPEAKERS_EN:
                speaker = SPEAKERS_EN[sp]
                current = None
                last_note = None
                continue
            vm = VERSE_RE.match(s)
            if vm and last_note is None:
                a = int(vm.group(1))
                b = int(vm.group(2)) if vm.group(2) else a
                b = GROUP_OVERRIDES.get((ch, a), b)
                current = {"start": a, "end": b, "text": vm.group(3), "speaker": speaker}
                verses.append(current)
                continue
            if vm and last_note is not None:
                # numbered lines after footnotes started are note continuations, never verses
                notes[last_note][-1] += " " + s
                continue
            if last_note is not None:
                notes[last_note][-1] += " " + s
                continue
            if current is not None:
                current["text"] += " " + s
                continue
            if ch == 13 and speaker == "Arjuna" and not verses:
                # Arjuna's unnumbered opening question (13.0 in the 700-verse count)
                current = {"start": 0, "end": 0, "text": s, "speaker": speaker}
                verses.append(current)
                continue
            if ch == 1 and not verses:
                continue  # chapter preamble
            # anything else is unexpected stray prose; keep it attached to nothing but report
            print(f"  [warn] ch{ch}: unattached line: {s[:90]}", file=sys.stderr)

        for v in verses:
            text = clean(v["text"])
            group = [v["start"], v["end"]] if v["end"] != v["start"] else None
            for n in range(v["start"], v["end"] + 1):
                if (ch, n) in out:
                    sys.exit(f"Swarupananda: duplicate verse {ch}.{n}")
                out[(ch, n)] = {
                    "english": text,
                    "group": group,
                    "speaker": v["speaker"],
                    "notes": [clean(x) for x in notes.get(v["start"], [])] if n == v["start"] else [],
                }
    return out


# ---------------------------------------------------------------- Sanskrit

NUM_RE = re.compile(r"[।|]{1,2}\s*[\d०-९]+\.[\d०-९]+\s*[।|]{1,2}")
UVACA_RE = re.compile(r"^\s*(श्री\s*भगवानुवाच|[^\s।]+?\s*उवाच)\s*")

# The gita/gita `text` field sometimes puts a dependent vowel sign straight after a virama
# (कश्िचत् = क श ् ि च त ्) instead of after the conjunct it belongs to (कश्चित् = क श ् च ि त ्).
# That sequence is invalid Unicode and renders with a dotted circle. Move the sign past the
# following consonant cluster: consonant (+nukta), then any further virama+consonant links,
# so तत्ित्रविधं becomes तत्त्रिविधं (the ि belongs after त्र, not after the first त).
_CONS = "क-हक़-य़ॸ-ॿ"
MISPLACED_MATRA_RE = re.compile(
    rf"्([ा-ौॢॣ])((?:[{_CONS}]़?)(?:्[{_CONS}]़?)*)"
)


def fix_misplaced_matras(text: str) -> str:
    return MISPLACED_MATRA_RE.sub(lambda m: "्" + m.group(2) + m.group(1), text)


def parse_sanskrit(path: Path) -> dict:
    from indic_transliteration import sanscript  # pip install indic-transliteration

    data = json.load(open(path, encoding="utf-8"))
    out = {}
    for rec in data:
        ch, n = rec["chapter_number"], rec["verse_number"]
        if ch == 13:
            n -= 1  # remap 35-verse numbering to the 700-verse vulgate (question -> 13.0)
        text = fix_misplaced_matras(rec["text"])
        text = NUM_RE.sub("॥", text)
        speaker = None
        m = UVACA_RE.match(text)
        if m:
            sa = m.group(1)
            speaker = next((v for k, v in SPEAKERS_SA.items() if sa.replace(" ", "").startswith(k) or k in sa), None)
            if "भगवान" in sa:
                speaker = "Krishna"
            text = text[m.end():]
        lines = [re.sub(r"\s+", " ", ln).strip() for ln in re.split(r"\n+|(?<=।)(?=[^\s।॥])", text)]
        lines = [ln for ln in lines if ln]
        # normalise: half-verse ends with "।", verse ends with "॥"
        lines = [ln.replace("।।", "॥").replace("||", "॥") for ln in lines]
        if lines and not lines[-1].endswith("॥"):
            lines[-1] = lines[-1].rstrip("।").rstrip() + " ॥"
        lines = [re.sub(r"\s*([।॥])$", r" \1", ln) for ln in lines]
        iast = [sanscript.transliterate(ln, sanscript.DEVANAGARI, sanscript.IAST)
                .replace("।", "|").replace("॥", "||") for ln in lines]
        out[(ch, n)] = {"devanagari": lines, "iast": iast, "speaker_sa": speaker}
    return out


# ---------------------------------------------------------------- merge

def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=str(Path(__file__).resolve().parents[2]))
    args = ap.parse_args()
    root = Path(args.root)

    en = parse_swarupananda(root / "raw" / "sbg.txt.gz")
    sa = parse_sanskrit(root / "raw" / "gita-verse.json")

    problems = []
    records = []
    for ch, count in enumerate(EXPECTED, start=1):
        nums = ([0] if ch == 13 else []) + list(range(1, count + 1))
        for n in nums:
            e, s = en.get((ch, n)), sa.get((ch, n))
            if not e:
                problems.append(f"missing English {ch}.{n}")
            if not s:
                problems.append(f"missing Sanskrit {ch}.{n}")
            if not (e and s):
                continue
            speaker = e["speaker"] or s["speaker_sa"]
            records.append({
                "id": f"gita-{ch}-{n}",
                "chapter": ch,
                "verse": n,
                "unnumbered": n == 0,
                "speaker": speaker,
                "devanagari": s["devanagari"],
                "iast": s["iast"],
                "source_translation": {
                    "text": e["english"],
                    "verse_group": e["group"],
                    "notes": e["notes"],
                    **SWARUPANANDA,
                },
                "sanskrit_source": GITA_DATASET,
            })
        extra_en = [k for k in en if k[0] == ch and k[1] not in nums]
        extra_sa = [k for k in sa if k[0] == ch and k[1] not in nums]
        if extra_en:
            problems.append(f"unexpected English verses {extra_en}")
        if extra_sa:
            problems.append(f"unexpected Sanskrit verses {extra_sa}")

    if problems:
        print("\n".join(problems), file=sys.stderr)
        sys.exit(f"{len(problems)} problems; refusing to write output")

    numbered = sum(1 for r in records if not r["unnumbered"])
    assert numbered == 700, numbered
    out = root / "bhagavad-gita" / "build" / "sources.json"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(records, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"wrote {len(records)} records ({numbered} numbered) -> {out}")


if __name__ == "__main__":
    main()
