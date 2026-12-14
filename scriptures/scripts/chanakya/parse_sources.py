#!/usr/bin/env python3
"""Stage 1: pull the Sanskrit shlokas of Chanakya Niti (17 chapters) out of a text file of a
printed edition, keeping only the ancient verse text and its chapter/verse numbers.

The edition's own meanings and commentary are modern and copyrighted. They are never written to the
output and the edition file itself stays outside the repo.

    python3 scripts/chanakya/parse_sources.py [path/to/edition.txt]

Output: chanakya-niti/build/sources.json
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_EDITION = ROOT.parent.parent / "chanakya-niti" / "सम्पूर्ण-चाणक्य-नीति.txt"
OUT = ROOT / "chanakya-niti" / "build" / "sources.json"

CHAPTER_HEADINGS = [
    "पहला", "दूसरा", "तीसरा", "चौथा", "पांचवां", "छठा", "सातवां", "आठवां", "नौवां", "दसवां",
    "ग्यारहवां", "बारहवां", "तेरहवां", "चौदहवां", "पंद्रहवां", "सोलहवां", "सत्रहवां",
]
END_OF_NITI = "।। अथ चाणक्य सूत्रं प्रारभ्यते।।"

# Words that mark a line as Hindi prose (meaning or commentary), not Sanskrit verse.
# Words that also occur in Sanskrit verse (को, या, यदि, एक, का, के, न, च) are left out on purpose.
HINDI_WORDS = set(
    "है हैं की में से और भी तो कि नहीं था थी थे हो होता होती होते यह वह इस उस जो लिए "
    "करना चाहिए कहते जाता जाती जाते रहता करता करती करते जब तब होना जिसमें "
    "वाले वाला वाली उसे उसका उसकी उनके अपने अपनी अपना कोई किसी हुए हुआ हुई "
    "ही दिया रहा जाए दुखी बना देता गया माना सकता सकती पाता किया आधार बखान मियां निष्क्रिय "
    "परस्पर कहलाता बिताए लगा साथ विषय आत्मसंयम लाभ होता।".split()
)
VERSE_END = re.compile(r"।\s*।\s*(\d+)\s*।\s*।")
TOKEN = re.compile(r"[^\s।॥,.?!;:()\-—‘’“”\"']+")


def is_hindi(line: str) -> bool:
    if re.search(r"[,?!;()—]", line):
        return True
    return any(tok in HINDI_WORDS or tok.endswith(("वाला", "वाली", "वाले")) for tok in TOKEN.findall(line))


def clean_line(line: str) -> str:
    line = line.strip().strip("“”\"'‘’")
    line = re.sub(r"\s*।\s*।\s*$", "॥", line)
    line = re.sub(r"\s*।\s*$", "।", line)
    line = re.sub(r"\s+", " ", line)
    return line


def sanskrit_runs(block: list[str]) -> list[list[str]]:
    """Every run of verse lines in `block` (the text between two verse-number markers), in order."""
    runs: list[list[str]] = []
    run: list[str] = []
    for raw in block:
        line = raw.strip()
        if not line:
            continue
        if run and not TOKEN.search(line) and "।" in line:
            run[-1] += line  # a closing ।। that wrapped onto its own line
            runs.append(run)
            run = []
        elif not is_hindi(line) and TOKEN.search(line):
            run.append(line)
            if re.search(r"।\s*।\s*$", line.strip("“”\"' ")):
                runs.append(run)
                run = []
        else:
            run = []
    return runs


def parse(edition: Path) -> list[dict]:
    lines = edition.read_text(encoding="utf-8").splitlines()
    starts: list[int] = []
    cursor = 0
    for name in CHAPTER_HEADINGS:
        heading = f"{name} अध्याय"
        idx = next(i for i in range(cursor, len(lines)) if lines[i].strip() == heading)
        starts.append(idx)
        cursor = idx + 1
    end = next(i for i in range(cursor, len(lines)) if lines[i].strip() == END_OF_NITI)

    verses: list[dict] = []
    for ch, start in enumerate(starts, 1):
        stop = starts[ch] if ch < len(starts) else end
        body = lines[start + 1:stop]
        text = "\n".join(body)
        prev = 0
        last = 0
        seq = 0  # our own running number: the edition skips 17.12 and leaves 4.18 unnumbered
        for m in VERSE_END.finditer(text):
            block = text[prev:m.start()].split("\n")
            prev = m.end()
            number = int(m.group(1))
            runs = sanskrit_runs(block)
            # The edition drops a verse number now and then (4.18, 17.12): the block then holds the
            # unnumbered verse followed by the numbered one.
            missing = number - last - 1
            found = runs[-(missing + 1):]
            for run in found:
                seq += 1
                verses.append({"chapter": ch, "verse": seq, "edition_verse": number if run is found[-1] else None,
                               "lines": [clean_line(l) for l in run]})
            if not found:
                seq += 1
                verses.append({"chapter": ch, "verse": seq, "edition_verse": number, "lines": []})
            last = number
    return verses


def main() -> None:
    edition = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_EDITION
    verses = parse(edition)
    problems = []
    by_ch: dict[int, list[dict]] = {}
    for v in verses:
        by_ch.setdefault(v["chapter"], []).append(v)
    for ch, vs in by_ch.items():
        for v in vs:
            if len(v["lines"]) < 2:
                problems.append(f"{ch}.{v['verse']}: {len(v['lines'])} Sanskrit line(s)")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(verses, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(verses)} verses in {len(by_ch)} chapters → {OUT.relative_to(ROOT)}")
    print("per chapter:", {ch: len(vs) for ch, vs in by_ch.items()})
    for p in problems:
        print("CHECK:", p)


if __name__ == "__main__":
    main()
