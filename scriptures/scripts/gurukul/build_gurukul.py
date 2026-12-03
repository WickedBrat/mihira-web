#!/usr/bin/env python3
"""Build core/gurukul/gurukul.json from courses.json and the shared scripture corpus.

The bundle carries the course list, the lessons, only the passages those lessons use (in the shape
Ask shows sources in), and the 18 Gita chapter summaries for the reader's chapter list. The full
corpus is never bundled. Explanations are not built here: the server writes each one once with
Claude and caches it (core/server/routes/gurukulExplanation.ts).

Fails (exit 1) when a lesson names a passage that isn't in the corpus, a passage has no
source_edition, a course has fewer than 5 or more than 7 lessons, or a lesson is missing its title
or reflection prompt. Prints the bundle size.

    python3 scriptures/scripts/gurukul/build_gurukul.py
"""

from __future__ import annotations

import argparse
import gzip
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
CORPUS_DIR = ROOT / "core" / "scriptures" / "corpus"
SCRIPTURES_DIR = ROOT / "scriptures"
MIN_LESSONS, MAX_LESSONS = 5, 7
MAX_ECHOES = 2


def load_corpus() -> dict[str, dict]:
    passages: dict[str, dict] = {}
    for path in sorted(CORPUS_DIR.glob("*.json")):
        for p in json.loads(path.read_text()):
            passages[p["id"]] = p
    return passages


def citation_label(p: dict) -> str:
    if p.get("citation_label"):
        return p["citation_label"]
    location = ".".join(x for x in (p.get("chapter"), p.get("verse")) if x)
    if location:
        return f"{p['scripture_name']} {location}"
    parts = [x for x in (p.get("book"), p.get("section_title")) if x]
    return f"{p['scripture_name']} - {': '.join(parts)}" if parts else p["scripture_name"]


def confidence(p: dict) -> str:
    return p.get("editorial_confidence") if p.get("editorial_confidence") in ("high", "medium") else "low"


def passage_fields(p: dict) -> dict:
    src = p.get("source_translation") or None
    return {
        "id": p["id"],
        "scripture": p["scripture_name"],
        "book": p.get("book"),
        "chapter": p.get("chapter"),
        "verse": p.get("verse"),
        "citation_label": citation_label(p),
        "original_text": p.get("original_text", ""),
        "transliteration": p.get("transliteration", ""),
        "translation": p["translation"],
        "relevance_reason": p.get("commentary_summary", ""),
        "confidence": confidence(p),
        "themes": p.get("themes", []),
        "life_topics": p.get("life_topics", []),
        "speaker": p.get("speaker", ""),
        "source_edition": p.get("source_edition", ""),
        "review_status": p.get("review_status"),
        "source_translation": (
            {"text": src["text"], "translator": src["translator"], "year": src["year"]} if src and src.get("text") else None
        ),
    }


_raw_cache: dict[str, str] = {}


def _normalise(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def _raw_text(rel: str) -> str | None:
    if rel not in _raw_cache:
        path = SCRIPTURES_DIR / rel
        if not path.exists():
            return None
        raw = gzip.open(path, "rt", errors="ignore").read() if path.suffix == ".gz" else path.read_text(errors="ignore")
        _raw_cache[rel] = _normalise(raw)
    return _raw_cache[rel]


def check_source(p: dict) -> list[str]:
    """Public-domain text shown as-is must be word for word in its source (and its Ganguli section)."""
    check = p.get("source_check")
    if p.get("review_status") != "source":
        return []
    if not check or not check.get("fragments"):
        return [f"{p['id']}: review_status 'source' needs source_check.fragments"]
    text = _raw_text(check["raw"])
    if text is None:
        return [f"{p['id']}: raw source {check['raw']} not found"]
    errors = []
    lower_translation = _normalise(p["translation"]).lower()
    for frag in check["fragments"]:
        at = text.lower().find(_normalise(frag).lower())
        if at < 0:
            errors.append(f"{p['id']}: excerpt not found in {check['raw']}: {frag[:60]}...")
            continue
        if _normalise(frag).lower() not in lower_translation:
            errors.append(f"{p['id']}: translation does not contain the excerpt: {frag[:60]}...")
        if check.get("ganguli_section"):
            sections = re.findall(r"SECTION ([IVXLCDM]+)\b", text[:at])
            if not sections or sections[-1] != check["ganguli_section"]:
                errors.append(f"{p['id']}: excerpt is in section {sections[-1] if sections else '?'}, not {check['ganguli_section']}")
    return errors


def check_content(lid: str, content: dict, corpus: dict[str, dict]) -> list[str]:
    errors = []
    if content.get("status") not in ("draft", "approved"):
        errors.append(f"{lid}: content.status must be 'draft' or 'approved'")
    meaning = content.get("meaning") or {}
    if not str(meaning.get("summary", "")).strip() or not str(meaning.get("explanation", "")).strip():
        errors.append(f"{lid}: content.meaning needs a summary and an explanation")
    echoes = content.get("echoes") or []
    if not 1 <= len(echoes) <= MAX_ECHOES:
        errors.append(f"{lid}: content.echoes needs 1-{MAX_ECHOES} passages")
    for echo in echoes:
        if echo.get("passage_id") not in corpus:
            errors.append(f"{lid}: unknown echo passage {echo.get('passage_id')}")
        if not str(echo.get("note", "")).strip():
            errors.append(f"{lid}: echo {echo.get('passage_id')} needs a note")
    practice = content.get("practice") or {}
    for key in ("action", "misreading", "carry"):
        if not str(practice.get(key, "")).strip():
            errors.append(f"{lid}: content.practice needs {key}")
    if not practice.get("where"):
        errors.append(f"{lid}: content.practice needs at least one 'where'")
    return errors


def chapter_summaries(corpus: dict[str, dict]) -> list[dict]:
    out: dict[int, dict] = {}
    for p in corpus.values():
        if p.get("scripture_name") != "Bhagavad Gita" or not str(p.get("chapter", "")).isdigit():
            continue
        ch = int(p["chapter"])
        entry = out.setdefault(ch, {"chapter": ch, "title": p.get("chapter_title", f"Chapter {ch}"), "verse_count": 0})
        entry["verse_count"] += 1
    return [out[k] for k in sorted(out)]


def build(courses_file: Path, out_file: Path) -> int:
    spec = json.loads(courses_file.read_text())
    corpus = load_corpus()
    errors: list[str] = []
    courses, lessons, passages = [], {}, {}

    for course in spec["courses"]:
        cid = course["id"]
        n = len(course["lessons"])
        if not MIN_LESSONS <= n <= MAX_LESSONS:
            errors.append(f"{cid}: has {n} lessons (want {MIN_LESSONS}-{MAX_LESSONS})")
        if course.get("unlock") not in ("open", "vow"):
            errors.append(f"{cid}: unlock must be 'open' or 'vow'")
        for i, lesson in enumerate(course["lessons"]):
            lid = lesson["id"]
            if lid in lessons:
                errors.append(f"{lid}: duplicate lesson id")
            if not lesson.get("title", "").strip() or not lesson.get("reflection_prompt", "").strip():
                errors.append(f"{lid}: needs a title and a reflection_prompt")
            p = corpus.get(lesson["passage_id"])
            if not p:
                errors.append(f"{lid}: unknown passage {lesson['passage_id']}")
                continue
            used = [p]
            content = lesson.get("content")
            if content:
                errors.extend(check_content(lid, content, corpus))
                used += [corpus[e["passage_id"]] for e in content.get("echoes", []) if e.get("passage_id") in corpus]
                if any(e.get("passage_id") == p["id"] for e in content.get("echoes", [])):
                    errors.append(f"{lid}: an echo repeats the lesson's own passage")
            for q in used:
                if not q.get("source_edition"):
                    errors.append(f"{lid}: passage {q['id']} has no source_edition")
                if q["id"] not in passages:
                    errors.extend(check_source(q))
                passages[q["id"]] = passage_fields(q)
            lessons[lid] = {
                "id": lid, "course_id": cid, "index": i, "title": lesson["title"].strip(),
                "passage_id": p["id"], "reflection_prompt": lesson["reflection_prompt"].strip(),
                **({"content": content} if content else {}),
            }
        courses.append({
            "id": cid, "title": course["title"], "subtitle": course["subtitle"], "unlock": course["unlock"],
            "status": course.get("status", "proposed"), "lesson_ids": [l["id"] for l in course["lessons"]],
        })

    if errors:
        print("Gurukul build failed:", *errors, sep="\n  ", file=sys.stderr)
        return 1

    bundle = {"version": 3, "courses": courses, "lessons": lessons, "passages": passages,
              "chapters": chapter_summaries(corpus)}
    text = json.dumps(bundle, ensure_ascii=False, indent=1) + "\n"
    out_file.write_text(text)
    print(f"Wrote {out_file.relative_to(ROOT)}: {len(courses)} courses, {len(lessons)} lessons, "
          f"{len(passages)} passages, {len(text.encode()) / 1024:.1f} KB")
    return 0


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--courses", type=Path, default=HERE / "courses.json")
    ap.add_argument("--out", type=Path, default=ROOT / "core" / "gurukul" / "gurukul.json")
    args = ap.parse_args()
    sys.exit(build(args.courses, args.out))


if __name__ == "__main__":
    main()
