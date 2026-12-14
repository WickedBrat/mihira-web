"""Validate and install a rendered editorial batch into the local posting queue.

python3 editorial_install.py                 # validate only
python3 editorial_install.py --apply         # backup and install, no publishing

The calendar must still match the preview's original-calendar.md. Existing
images, caption and brief are archived before replacement. No remote operations.
"""
import argparse
import collections
import importlib.util
import json
import re
import shutil
import struct
import tarfile
from pathlib import Path

from editorial_build import ROOT, QUEUE, caption
from editorial_content import POSTS


def jpeg_size(path):
    """Read a JPEG start-of-frame marker without an image-library dependency."""
    data = path.read_bytes()
    if data[:2] != b"\xff\xd8":
        raise ValueError(f"Not a JPEG: {path}")
    i = 2
    while i < len(data):
        if data[i] != 0xFF:
            raise ValueError(f"Invalid JPEG marker in {path}")
        while data[i] == 0xFF:
            i += 1
        marker = data[i]
        i += 1
        if marker in (0xD8, 0xD9) or 0xD0 <= marker <= 0xD7:
            continue
        length = struct.unpack_from(">H", data, i)[0]
        if marker in (0xC0, 0xC1, 0xC2):
            height, width = struct.unpack_from(">HH", data, i + 3)
            return width, height
        i += length
    raise ValueError(f"No dimensions found: {path}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--apply", action="store_true")
    parser.add_argument("--output", type=Path, default=ROOT / "output/instagram-editorial-preview")
    args = parser.parse_args()
    out = args.output.resolve()
    calendar = (QUEUE / "README.md").read_text()
    if calendar != (out / "original-calendar.md").read_text():
        raise ValueError("Calendar changed during editing; reconcile before installing.")
    keys = [line.split("|")[2].strip().rstrip("/") for line in calendar.splitlines()
            if line.startswith("| 20") and "| approved |" in line]
    manifest = json.loads((out / "render-manifest.json").read_text())
    status = json.loads((out / "render-status.json").read_text())
    if status["rendered"] != len(manifest) or status["layoutIssues"]:
        raise ValueError("Rendering or layout validation is incomplete.")
    groups = collections.defaultdict(list)
    for job in manifest:
        if job["key"] not in keys:
            raise ValueError(f"Unapproved folder in render manifest: {job['key']}")
        if jpeg_size(out / job["image"]) != (1080, 1350):
            raise ValueError(f"Incorrect image size: {job['image']}")
        groups[job["key"]].append(job)
    if set(groups) != set(keys):
        raise ValueError("Rendered set does not match the unpublished approved queue.")
    max_length = 0
    for key in keys:
        jobs = groups[key]
        expected = len(POSTS[key]["sections"]) + 2
        if not 2 <= expected <= 10 or [j["index"] for j in jobs] != list(range(1, expected + 1)):
            raise ValueError(f"Slide order/count mismatch: {key}")
        text = (out / key / "caption.md").read_text().split("\n---\n", 1)[1].strip()
        if text != caption(POSTS[key]) or len(text) > 2200:
            raise ValueError(f"Caption mismatch or length violation: {key}")
        if len(re.findall(r"#\w+", text)) > 30:
            raise ValueError(f"Too many hashtags: {key}")
        max_length = max(max_length, len(text))
        for path in (QUEUE / key).iterdir():
            if path.suffix.lower() in (".png", ".jpg", ".jpeg") and not re.fullmatch(r"(?:\d+|post)\.(?:png|jpe?g)", path.name):
                raise ValueError(f"Unexpected image; review before replacing: {path}")
    report = dict(posts=len(keys), slides=len(manifest), max_caption_characters=max_length,
                  dimensions="1080x1350", layout_issues=0, calendar_unchanged=True,
                  published_remotely=False, installed=False)
    if args.apply:
        backup = out / "original-queue-assets.tar.gz"
        if not backup.exists():
            with tarfile.open(backup, "w:gz") as archive:
                for key in keys:
                    archive.add(QUEUE / key, arcname=key)
        for key in keys:
            target = QUEUE / key
            for path in list(target.iterdir()):
                if path.suffix.lower() in (".png", ".jpg", ".jpeg"):
                    path.unlink()
            for job in groups[key]:
                shutil.copy2(out / job["image"], target / Path(job["image"]).name)
            for name in ("caption.md", "brief.md"):
                shutil.copy2(out / key / name, target / name)
        # Verify using the publisher's actual read path; no prepare/publish call.
        spec = importlib.util.spec_from_file_location("publisher", QUEUE / "_publisher/publish.py")
        publisher = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(publisher)
        for key in keys:
            if publisher.caption_of(key) != caption(POSTS[key]):
                raise ValueError(f"Publisher caption mismatch after install: {key}")
            if [p.name for p in publisher.images_of(key)] != [Path(j["image"]).name for j in groups[key]]:
                raise ValueError(f"Publisher image order mismatch after install: {key}")
        if (QUEUE / "README.md").read_text() != calendar:
            raise ValueError("Calendar changed during installation.")
        report["installed"] = True
    (out / "validation.json").write_text(json.dumps(report, indent=2) + "\n")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
