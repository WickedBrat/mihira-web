"""Build the unpublished queue as editorial HTML for browser rendering.

python3 editorial_build.py [--output PATH]

Builds staged captions, briefs, HTML slides, a gallery and render-manifest.json.
Does not publish, change the calendar, or replace any live queue assets.
Render the manifest's HTML pages at 1080 x 1350, save each JPEG to its
`image` path, then run editorial_install.py to validate and install the batch.
"""
import argparse
import base64
import html
import json
from pathlib import Path

from editorial_content import POSTS

ROOT = Path(__file__).resolve().parents[4]
QUEUE = ROOT / "marketing/instagram/posts"
esc = html.escape

CSS = """* { box-sizing: border-box; }
html, body { margin: 0; width: 1080px; height: 1350px; }
body { font-family: 'Gill Sans', 'Trebuchet MS', sans-serif; }
.slide { --bg: #f2eee5; --ink: #242c2b; --muted: #59645e; --accent: #955537;
  width: 1080px; height: 1350px; position: relative; overflow: hidden;
  background: var(--bg); color: var(--ink); padding: 76px 88px 70px; }
.ink { --bg: #1e2b2b; --ink: #f4eddf; --muted: #bdc8bd; --accent: #d5af7d; }
.clay { --bg: #e8ddce; --ink: #3b302a; --muted: #665447; --accent: #8e482d; }
.sage { --bg: #e5e8df; --ink: #26382f; --muted: #536653; --accent: #536b4d; }
header { display: flex; align-items: center; justify-content: space-between; gap: 24px;
  border-top: 1px solid var(--muted); padding-top: 23px; }
.label, .folio, .eyebrow { font-size: 22px; letter-spacing: 3.5px; text-transform: uppercase; line-height: 1.4; }
.label, .eyebrow { color: var(--muted); }
.folio { color: var(--accent); }
.content { position: relative; z-index: 1; }
.cover .content { margin-top: 116px; max-width: 850px; }
.cover h1 { font-family: Baskerville, 'Times New Roman', serif; font-weight: 400;
  font-size: 102px; line-height: 1.07; letter-spacing: -2px; margin: 30px 0 36px; text-wrap: balance; }
.cover.long h1 { font-size: 92px; }
.deck { font-size: 35px; line-height: 1.45; max-width: 760px; margin: 0; }
.divider { width: 70px; height: 2px; background: var(--accent); margin: 42px 0 32px; }
.section .content { margin-top: 74px; }
.section-number { font-family: Baskerville, 'Times New Roman', serif; font-size: 124px;
  font-weight: 400; line-height: 1; color: var(--accent); opacity: .72; margin-bottom: 37px; }
h2 { font-family: Baskerville, 'Times New Roman', serif; font-size: 70px; line-height: 1.13;
  font-weight: 400; letter-spacing: -.6px; margin: 0 0 35px; max-width: 850px; text-wrap: balance; }
.prose { font-size: 39px; line-height: 1.5; margin: 0; max-width: 840px; white-space: pre-line; }
.verse .prose { font-family: 'Devanagari Sangam MN', 'Noto Serif Devanagari', serif; font-size: 46px; line-height: 1.8; }
.closing .content { margin-top: 148px; }
.closing h2 { font-size: 86px; }
.closing .prose { font-size: 37px; }
.source { position: absolute; left: 88px; right: 88px; bottom: 181px;
  font-size: 21px; line-height: 1.4; color: var(--muted); max-width: 830px; }
footer { position: absolute; left: 88px; right: 88px; bottom: 66px; display: flex;
  justify-content: space-between; align-items: center; border-top: 1px solid var(--muted); padding-top: 23px; }
.brand { display: flex; gap: 17px; align-items: center; }
.brand img { width: 47px; height: 47px; padding: 6px; border-radius: 50%; background: #1e2b2b; }
.brand-name { font-family: Baskerville, 'Times New Roman', serif; font-size: 41px; letter-spacing: .4px; }
.footer-note { font-size: 18px; letter-spacing: 2px; text-transform: uppercase; color: var(--muted); }
.orbit { position: absolute; right: -120px; bottom: 100px; width: 550px; height: 550px; opacity: .13;
  border: 1px solid var(--accent); border-radius: 50%; pointer-events: none; }
.orbit::before { content: ''; position: absolute; inset: 49px; border: 1px solid var(--accent); border-radius: 50%; }
.orbit::after { content: ''; position: absolute; width: 10px; height: 10px; background: var(--accent);
  border-radius: 50%; left: 79px; top: 79px; }
.closing .orbit { bottom: 80px; right: -190px; }
"""


def caption(post):
    parts = [post["title"], post["deck"]]
    parts += [heading + "\n" + body for heading, body in post["sections"]]
    parts += [post["closing"]]
    if post["source"]:
        parts += [post["source"]]
    parts += [" ".join("#" + tag for tag in post["tags"].split())]
    return "\n\n".join(parts)


def page(title, label, theme, kind, body, index, total, logo, source=""):
    long = " long" if len(title) > 42 else ""
    ornament = '<div class="orbit"></div>' if kind in ("cover", "closing") else ""
    return f'''<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>{esc(title)} · {index:02}</title><style>{CSS}</style></head><body>
<main class="slide {theme} {kind}{long}">
<header><span class="label">{esc(label)}</span><span class="folio">{index:02} / {total:02}</span></header>
{ornament}<div class="content">{body}</div>
<div class="source">{esc(source)}</div>
<footer><div class="brand"><img alt="Mihira" src="{logo}"><span class="brand-name">Mihira</span></div>
<span class="footer-note">{esc('Continue reading' if index < total else 'For thoughtful practice')}</span></footer>
</main></body></html>'''


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=ROOT / "output/instagram-editorial-preview")
    out = parser.parse_args().output.resolve()
    out.mkdir(parents=True, exist_ok=True)
    calendar = (QUEUE / "README.md").read_text()
    baseline = out / "original-calendar.md"
    if not baseline.exists():
        baseline.write_text(calendar)
    approved = [line.split("|")[2].strip().rstrip("/") for line in calendar.splitlines()
                if line.startswith("| 20") and "| approved |" in line]
    missing = set(approved) - POSTS.keys()
    if missing:
        raise ValueError(f"Approved posts without editorial copy: {sorted(missing)}")
    (out / "selected.json").write_text(json.dumps(approved, indent=2))
    logo_svg = (ROOT / "web/app/logo.svg").read_bytes()
    logo = "data:image/svg+xml;base64," + base64.b64encode(logo_svg).decode()
    manifest, gallery = [], []
    for key in approved:
        post = POSTS[key]
        original = (QUEUE / key / "caption.md").read_text()
        typ = "product" if "Type: product" in original else "value"
        label = ("Mihira / Daily life" if typ == "product" else "Notes on tradition")
        if "gita" in key or "kabir" in key:
            label = "Reading & reflection"
        elif any(word in key for word in ("panchang", "kaal", "tithi", "chaughadiya", "paksha", "weekday", "uttarayana")):
            label = "Understanding the calendar"
        elif any(word in key for word in ("nakshatra", "rashi", "dasha", "navagraha")):
            label = "An introduction to Jyotish"
        theme = "ink" if typ == "product" else ("sage" if "daily" in key or "dinacharya" in key else "clay" if any(s in key for s in ("family", "car_waits", "nri_")) else "")
        text = caption(post)
        if len(text) > 2200:
            raise ValueError(f"Caption exceeds Instagram limit: {key}: {len(text)}")
        folder = out / key
        folder.mkdir(exist_ok=True)
        header = original.split("\n---\n", 1)[0]
        (folder / "caption.md").write_text(header + "\n---\n\n" + text + "\n")
        total = len(post["sections"]) + 2
        contents = [("cover", f'<div class="eyebrow">{esc("A considered perspective" if typ == "value" else "In everyday life")}</div><h1>{esc(post["title"])}</h1><div class="divider"></div><p class="deck">{esc(post["deck"])}</p>')]
        contents += [("section" + (" verse" if "काल करे" in body else ""),
                      f'<div class="section-number">{i:02}</div><h2>{esc(heading)}</h2><p class="prose">{esc(body)}</p>')
                     for i, (heading, body) in enumerate(post["sections"], 1)]
        contents += [("closing", f'<div class="eyebrow">{esc("Explore in Mihira" if typ == "product" else "A thought to carry")}</div><div class="divider"></div><h2>{esc("Make space for reflection" if typ == "product" else "Return to it in your own time")}</h2><p class="prose">{esc(post["closing"])}</p>')]
        for index, (kind, body) in enumerate(contents, 1):
            # Light reading pages balance dark product covers without changing text colour by hand.
            slide_theme = theme if index in (1, total) else ("sage" if theme == "ink" else theme)
            name = f"{index:02}"
            (folder / f"{name}.html").write_text(page(post["title"], label, slide_theme, kind, body, index, total, logo, post["source"] if index > 1 else ""))
            manifest.append(dict(key=key, index=index, total=total, html=f"{key}/{name}.html", image=f"{key}/{name}.jpg"))
        brief = (f"# {post['title']}\n\n- Type: {typ}\n- Original queue identifier: `{key}`\n"
                 f"- Format: {total}-slide carousel, 1080 × 1350\n- Visual style: editorial; warm paper, ink, sage and clay; serif headlines; official logo\n\n"
                 "## Editorial direction\n\n" + post["deck"] + "\n\n"
                 "## Slides\n\n1. " + post["title"] + "\n" + "\n".join(f"{i+2}. {heading}" for i, (heading, _) in enumerate(post["sections"])) + f"\n{total}. Closing reflection\n\n"
                 "## Voice\n\nCalm, clear and respectful. Distinguish traditional interpretations from claims of fact. No fabricated testimonials, outcome guarantees, family stereotypes, emoji hooks or requests for public disclosure. Captions and slides share one source.\n")
        (folder / "brief.md").write_text(brief)
        gallery.append(f'<article><a href="{key}/01.html"><img src="{key}/01.jpg" alt="{esc(post["title"])}"></a><h2>{esc(post["title"])}</h2><p>{key[:10]} · {typ} · {total} slides</p><details><summary>Caption and slides</summary><pre>{esc(text)}</pre><div class="strip">' + "".join(f'<a href="{key}/{i:02}.html"><img loading="lazy" src="{key}/{i:02}.jpg" alt="Slide {i}"></a>' for i in range(1, total + 1)) + '</div></details></article>')
    (out / "render-manifest.json").write_text(json.dumps(manifest, indent=2))
    (out / "index.html").write_text('''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Mihira · Editorial Instagram collection</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><style>
*{box-sizing:border-box}body{background:#f2eee5;color:#242c2b;margin:0;padding:56px;font:17px/1.5 'Gill Sans',sans-serif}
header{max-width:850px;margin-bottom:50px}h1{font:56px/1.1 Baskerville,serif;margin:10px 0 22px}header p{max-width:680px}
.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:38px}article{min-width:0;border-top:1px solid #b6b7aa;padding-top:18px}
img{width:100%;display:block}h2{font:27px/1.2 Baskerville,serif;margin-bottom:8px}p{color:#59645e}pre{white-space:pre-wrap;font:16px/1.5 'Gill Sans',sans-serif}
summary{cursor:pointer;color:#955537}.strip{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}
@media(max-width:850px){body{padding:24px}.grid{grid-template-columns:repeat(2,1fr)}}@media(max-width:550px){.grid{grid-template-columns:1fr}}
</style></head><body><header><p>MIHIRA / INSTAGRAM</p><h1>A more considered voice.</h1><p>52 unpublished posts, revised as an editorial collection. Clear explanations, thoughtful reflections and a restrained visual language.</p><p>Open a card to read its caption and review each slide.</p></header><main class="grid">''' + "\n".join(gallery) + '</main></body></html>')
    print(f"Staged {len(approved)} captions and {len(manifest)} slides in {out}")


if __name__ == "__main__":
    main()
