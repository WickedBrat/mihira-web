#!/usr/bin/env python3
"""Stage 3 of the Bhagavad Gita corpus build: assemble the app corpus + integrity gate.

Reads  bhagavad-gita/build/sources.json      (parse_sources.py)
       bhagavad-gita/build/renderings.json   (render_modern.py; optional)
       bhagavad-gita/curated.json            (hand-curated passages that override drafts)
Writes ../core/scriptures/corpus/gita.json   (ScripturePassage[], see core/scriptures/schema.ts)

`translation` is Mihira's modern rendering when one exists (review_status "unreviewed" until
approved), otherwise the public-domain Swarupananda 1909 text (translation_by
"swarupananda-1909"). Hand-curated passages keep their text and are marked "approved".

The build fails (writes nothing) if any integrity check fails.

  python3 build_corpus.py [--allow-missing-renderings]
"""
from __future__ import annotations

import argparse
import difflib
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from parse_sources import EXPECTED  # noqa: E402
from render_modern import LIFE_TOPICS, THEMES  # noqa: E402

CHAPTER_TITLES = {
    1: "Arjuna Vishada Yoga · Arjuna's Despair",
    2: "Sankhya Yoga · The Yoga of Knowledge",
    3: "Karma Yoga · The Yoga of Action",
    4: "Jnana Karma Sannyasa Yoga · Knowledge and the Renunciation of Action",
    5: "Karma Sannyasa Yoga · Renunciation",
    6: "Dhyana Yoga · The Yoga of Meditation",
    7: "Jnana Vijnana Yoga · Knowledge and Realisation",
    8: "Akshara Brahma Yoga · The Imperishable Absolute",
    9: "Raja Vidya Raja Guhya Yoga · The Royal Secret",
    10: "Vibhuti Yoga · Divine Manifestations",
    11: "Vishvarupa Darshana Yoga · The Vision of the Universal Form",
    12: "Bhakti Yoga · The Yoga of Devotion",
    13: "Kshetra Kshetrajna Vibhaga Yoga · The Field and its Knower",
    14: "Gunatraya Vibhaga Yoga · The Three Gunas",
    15: "Purushottama Yoga · The Supreme Person",
    16: "Daivasura Sampad Vibhaga Yoga · The Divine and the Demonic",
    17: "Shraddhatraya Vibhaga Yoga · The Threefold Faith",
    18: "Moksha Sannyasa Yoga · Liberation through Renunciation",
}

SOURCE_EDITION_RENDERED = ("Mihira modern rendering from the Sanskrit (draft); reference translation: "
                           "Swami Swarupananda, Srimad-Bhagavad-Gita (1909, public domain)")
SOURCE_EDITION_PD = "Swami Swarupananda, Srimad-Bhagavad-Gita (Advaita Ashrama, 1909), public domain"


def norm(s: str) -> str:
    return re.sub(r"[^a-z ]", "", s.lower())


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", default=str(Path(__file__).resolve().parents[2]))
    ap.add_argument("--allow-missing-renderings", action="store_true",
                    help="fall back to the 1909 translation where no rendering exists yet")
    ap.add_argument("--out", help="write somewhere other than core/scriptures/corpus/gita.json")
    args = ap.parse_args()
    root = Path(args.root)
    build = root / "bhagavad-gita" / "build"

    sources = json.loads((build / "sources.json").read_text(encoding="utf-8"))
    rpath = build / "renderings.json"
    renderings = json.loads(rpath.read_text(encoding="utf-8")) if rpath.exists() else {}
    curated = {c["id"]: c for c in json.loads((root / "bhagavad-gita" / "curated.json").read_text(encoding="utf-8"))}

    problems: list[str] = []
    warnings: list[str] = []
    similar: list[dict] = []
    out = []
    for s in sources:
        vid, ch, v = s["id"], s["chapter"], s["verse"]
        st = dict(s["source_translation"])
        st["text"] = re.sub(r"\s*\[\*+\d*\]", "", st["text"])  # stray footnote markers
        r = renderings.get(vid)
        c = curated.get(vid)

        if c and c.get("translation"):
            translation, by, review = c["translation"], "mihira-curated", "approved"
        elif r:
            translation, by, review = r["rendering"], "mihira", "unreviewed"
            sim = difflib.SequenceMatcher(None, norm(translation), norm(st["text"])).ratio()
            # Swarupananda is public domain, so closeness is not a rights problem; literal verses
            # (name lists, short statements) converge on the same English. Near-copies fail the
            # build; close ones are listed for the reviewer in build/similarity_report.json.
            if sim > 0.95:
                problems.append(f"{vid}: rendering is a near-copy of Swarupananda ({sim:.2f})")
            elif sim > 0.8:
                similar.append({"id": vid, "similarity": round(sim, 2), "rendering": translation,
                                "swarupananda": st["text"]})
        else:
            if not args.allow_missing_renderings:
                problems.append(f"{vid}: no rendering")
            translation, by, review = st["text"], "swarupananda-1909", "source"

        themes = list(dict.fromkeys((c or {}).get("themes", []) + (r or {}).get("themes", [])))[:6]
        topics = list(dict.fromkeys((c or {}).get("life_topics", []) + (r or {}).get("life_topics", [])))[:6]
        if r:
            bad = [t for t in r["themes"] if t not in THEMES] + [t for t in r["life_topics"] if t not in LIFE_TOPICS]
            if bad:
                problems.append(f"{vid}: unknown tags {bad}")
        if not themes:
            (problems if r else warnings).append(f"{vid}: no themes")

        if len(s["devanagari"]) not in (2, 4) or len(s["iast"]) != len(s["devanagari"]):
            problems.append(f"{vid}: unexpected Sanskrit line count")
        if not translation.strip():
            problems.append(f"{vid}: empty translation")

        out.append({
            "id": vid,
            "scripture_name": "Bhagavad Gita",
            "tradition": "Smriti",
            "book": "Bhagavad Gita",
            "chapter": str(ch),
            "verse": str(v),
            "chapter_title": CHAPTER_TITLES[ch],
            "section_title": (c or {}).get("section_title") or (r or {}).get("section_title"),
            "speaker": s["speaker"],
            "original_language": "sanskrit",
            "original_text": "\n".join(s["devanagari"]),
            "transliteration": "\n".join(s["iast"]),
            "translation": translation,
            "translation_by": by,
            "review_status": review,
            "commentary_summary": (c or {}).get("commentary_summary") or (r or {}).get("essence"),
            "source_translation": {
                "text": st["text"],
                "translator": st["translator"],
                "year": st["year"],
                "verse_group": st["verse_group"],
                "url": st["url"],
            },
            "themes": themes,
            "life_topics": topics,
            "source_edition": SOURCE_EDITION_PD if by == "swarupananda-1909" else SOURCE_EDITION_RENDERED,
            "source_url": st["url"],
            "editorial_confidence": "high" if review == "approved" else "medium",
        })

    # global integrity
    ids = [p["id"] for p in out]
    if len(ids) != len(set(ids)):
        problems.append("duplicate ids")
    for ch, count in enumerate(EXPECTED, start=1):
        n = sum(1 for p in out if p["chapter"] == str(ch) and p["verse"] != "0")
        if n != count:
            problems.append(f"chapter {ch}: {n} verses, expected {count}")
    missing_curated = set(curated) - set(ids)
    if missing_curated:
        problems.append(f"curated ids not in corpus: {sorted(missing_curated)}")

    if problems:
        print("\n".join(problems[:40]), file=sys.stderr)
        sys.exit(f"integrity gate failed: {len(problems)} problems; nothing written")

    (build / "similarity_report.json").write_text(json.dumps(similar, ensure_ascii=False, indent=1), encoding="utf-8")
    dest = Path(args.out) if args.out else root.parent / "core" / "scriptures" / "corpus" / "gita.json"
    dest.write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    counts = {k: sum(1 for p in out if p["translation_by"] == k)
              for k in ("mihira-curated", "mihira", "swarupananda-1909")}
    print(f"wrote {len(out)} passages -> {dest}\n  translation_by: {counts}\n  warnings: {len(warnings)}"
          f"\n  close to 1909 wording (for review): {len(similar)} -> build/similarity_report.json")


if __name__ == "__main__":
    main()
