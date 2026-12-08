#!/usr/bin/env python3
"""Mihira Instagram publisher.

The calendar is the table in marketing/instagram/posts/README.md.
Status values:  brief only -> ready (built, awaiting review) -> approved -> posted
Only rows marked "approved" whose date is today (IST) or earlier get published,
oldest first, one per run. Two runs a day: one for --type product (app posts) and
one for --type value (informational posts); each type posts at most once per IST day.

Commands
  status                         print the calendar
  prepare [--type product|value] [--date YYYY-MM-DD]
                                 pick the next approved post (of that type), write JPEGs + manifest.json
                                 to _publisher/out/<folder>/, print the manifest
  publish MANIFEST BASE_URL      publish via the Instagram Graph API. Images must be
                                 reachable at BASE_URL/<folder>/<NN>.jpg.
                                 Needs IG_ACCESS_TOKEN and IG_BUSINESS_ACCOUNT_ID env vars.
  mark FOLDER PERMALINK          set the row to posted and log it in ../posted.md

prepare and mark run where the repo is; publish runs anywhere with network access
to graph.facebook.com. Standard library only (prepare also needs Pillow).
"""
import datetime as dt
import json
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
POSTS = HERE.parent
README = POSTS / "README.md"
POSTED_LOG = POSTS.parent / "posted.md"
OUT = HERE / "out"
GRAPH = "https://graph.facebook.com/v27.0"
IST = dt.timezone(dt.timedelta(hours=5, minutes=30))
ROW = re.compile(r"^\| (\d{4}-\d{2}-\d{2}) \| ([^|]+?)/ \|(.*)\| ([^|]*?) \|\s*$")
TYPES = ("product", "value")


def today_ist():
    return dt.datetime.now(IST).date()


def rows():
    out = []
    for i, line in enumerate(README.read_text().splitlines()):
        m = ROW.match(line)
        if m:
            mid = [c.strip().lower() for c in m.group(3).split("|")]
            out.append({"line": i, "date": m.group(1), "folder": m.group(2).strip(),
                        "status": m.group(4).strip(),
                        "type": type_of(m.group(2).strip(), mid[1] if len(mid) > 1 else "")})
    return out


def type_of(folder, cell=""):
    """product or value: the Type column if filled, else 'Type: x' in caption.md / brief.md."""
    if cell in TYPES:
        return cell
    for name in ("caption.md", "brief.md"):
        f = POSTS / folder / name
        if f.exists():
            m = re.search(r"Type:\s*(product|value)", f.read_text(), re.I)
            if m:
                return m.group(1).lower()
    return "?"


def posted_today(typ):
    """True if posted.md already has a row of this type dated today (IST)."""
    if not POSTED_LOG.exists():
        return False
    pre = f"| {today_ist()} |"
    for l in POSTED_LOG.read_text().splitlines():
        if l.startswith(pre):
            cells = [c.strip().lower() for c in l.split("|")]
            if len(cells) > 3 and cells[3] == typ:
                return True
    return False


def caption_of(folder):
    text = (POSTS / folder / "caption.md").read_text()
    parts = text.split("\n---\n", 1)
    cap = (parts[1] if len(parts) == 2 else text).strip()
    if len(cap) > 2200:
        sys.exit(f"Caption for {folder} is {len(cap)} chars; Instagram's limit is 2200.")
    if len(re.findall(r"#\w+", cap)) > 30:
        sys.exit(f"Caption for {folder} has more than 30 hashtags.")
    return cap


def images_of(folder):
    d = POSTS / folder
    imgs = sorted(p for p in d.iterdir() if p.suffix.lower() in (".png", ".jpg", ".jpeg"))
    numbered = [p for p in imgs if re.match(r"^\d+\.", p.name)]
    return numbered or imgs


def cmd_status():
    for r in rows():
        print(f"{r['date']}  {r['type']:<8} {r['status']:<12} {r['folder']}")


def cmd_prepare(date=None, typ=None):
    from PIL import Image
    if typ and typ not in TYPES:
        sys.exit(f"--type must be one of {TYPES}")
    if typ and posted_today(typ):
        print(json.dumps({"none": True, "reason": f"a {typ} post already went out today ({today_ist()} IST)"}))
        return
    limit = dt.date.fromisoformat(date) if date else today_ist()
    cands = [r for r in rows() if r["status"].lower() == "approved"
             and dt.date.fromisoformat(r["date"]) <= limit
             and (typ is None or r["type"] == typ)]
    if not cands:
        what = f"approved {typ} post" if typ else "approved post"
        print(json.dumps({"none": True, "reason": f"no {what} dated {limit} or earlier"}))
        return
    r = cands[0]
    folder = r["folder"]
    imgs = images_of(folder)
    if not imgs:
        sys.exit(f"{folder} is approved but has no images.")
    if len(imgs) > 10:
        sys.exit(f"{folder} has {len(imgs)} images; a carousel takes at most 10.")
    dest = OUT / folder
    dest.mkdir(parents=True, exist_ok=True)
    files = []
    for n, p in enumerate(imgs, 1):
        im = Image.open(p).convert("RGB")
        w, h = im.size
        ratio = w / h
        if ratio > 1.91:
            sys.exit(f"{p.name} is {w}x{h}; Instagram needs an aspect ratio from 4:5 to 1.91:1.")
        if abs(ratio - 0.8) < 0.01:
            im = im.resize((1080, 1350), Image.LANCZOS)
        elif ratio < 0.8:
            # Taller than 4:5: fit inside 1080x1350 and pad the sides with the edge colour
            # rather than cropping text off the top or bottom.
            fit = im.resize((round(1350 * ratio), 1350), Image.LANCZOS)
            edge = fit.crop((0, 0, 4, fit.height)).resize((1, 1)).getpixel((0, 0))
            canvas = Image.new("RGB", (1080, 1350), edge)
            canvas.paste(fit, ((1080 - fit.width) // 2, 0))
            im = canvas
            print(f"note: {p.name} was {w}x{h}; padded to 4:5", file=sys.stderr)
        name = f"{n:02d}.jpg"
        im.save(dest / name, "JPEG", quality=92, optimize=True, progressive=False)
        files.append(name)
    manifest = {"date": r["date"], "folder": folder, "type": r["type"], "files": files,
                "caption": caption_of(folder)}
    (dest / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2))
    print(json.dumps({**manifest, "out_dir": str(dest)}, ensure_ascii=False))


def api(method, path, **params):
    params["access_token"] = os.environ["IG_ACCESS_TOKEN"]
    data = urllib.parse.urlencode(params).encode()
    url = f"{GRAPH}/{path}"
    if method == "GET":
        req = urllib.request.Request(f"{url}?{data.decode()}")
    else:
        req = urllib.request.Request(url, data=data, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            return json.loads(resp.read())
    except urllib.error.HTTPError as e:
        body = e.read().decode(errors="replace")
        body = body.replace(os.environ["IG_ACCESS_TOKEN"], "<token>")
        sys.exit(f"Graph API {method} {path} failed ({e.code}): {body}")


def wait_ready(cid, label):
    for _ in range(40):
        st = api("GET", cid, fields="status_code,status").get("status_code")
        if st == "FINISHED":
            return
        if st in ("ERROR", "EXPIRED"):
            sys.exit(f"Container {label} ended in {st}.")
        time.sleep(3)
    sys.exit(f"Container {label} not ready after 2 minutes.")


def cmd_publish(manifest_path, base_url):
    m = json.loads(Path(manifest_path).read_text())
    ig = os.environ["IG_BUSINESS_ACCOUNT_ID"]
    base = base_url.rstrip("/")
    urls = [f"{base}/{urllib.parse.quote(m['folder'])}/{f}" for f in m["files"]]
    if len(urls) == 1:
        cid = api("POST", f"{ig}/media", image_url=urls[0], caption=m["caption"])["id"]
    else:
        kids = []
        for u in urls:
            kid = api("POST", f"{ig}/media", image_url=u, is_carousel_item="true")["id"]
            wait_ready(kid, u)
            kids.append(kid)
        cid = api("POST", f"{ig}/media", media_type="CAROUSEL",
                  children=",".join(kids), caption=m["caption"])["id"]
    wait_ready(cid, "post")
    media_id = api("POST", f"{ig}/media_publish", creation_id=cid)["id"]
    link = api("GET", media_id, fields="permalink").get("permalink", "")
    print(json.dumps({"media_id": media_id, "permalink": link, "folder": m["folder"]}))


def cmd_mark(folder, permalink):
    lines = README.read_text().splitlines()
    hit = None
    for r in rows():
        if r["folder"] == folder:
            hit = r
            cells = lines[r["line"]].rstrip().split("|")
            cells[-2] = " posted "
            lines[r["line"]] = "|".join(cells)
    if not hit:
        sys.exit(f"{folder} not found in README.md")
    README.write_text("\n".join(lines) + "\n")
    cap = caption_of(folder)
    first = cap.splitlines()[0].strip().replace("|", "/")
    typ = hit["type"] if hit["type"] in TYPES else "value"
    n = len(images_of(folder))
    kind = f"{n}-slide carousel" if n > 1 else "single image"
    row = f"| {today_ist()} | posts/{folder}/ ({kind}, via API) | {typ} | {first} | {permalink} |"
    log = POSTED_LOG.read_text().splitlines()
    for i, l in enumerate(log):
        if l.startswith("|---"):
            log.insert(i + 1, row)
            break
    POSTED_LOG.write_text("\n".join(log) + "\n")
    print(f"Marked {folder} as posted: {permalink}")


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a or a[0] == "status":
        cmd_status()
    elif a[0] == "prepare":
        opts = dict(zip(a[1::2], a[2::2]))
        cmd_prepare(opts.get("--date"), opts.get("--type"))
    elif a[0] == "publish" and len(a) == 3:
        cmd_publish(a[1], a[2])
    elif a[0] == "mark" and len(a) == 3:
        cmd_mark(a[1], a[2])
    else:
        sys.exit(__doc__)
