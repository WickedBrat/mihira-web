"""Render Mihira Instagram slides (1080x1350) from HTML snippets with Playwright."""
import base64, pathlib, sys, importlib

ROOT = pathlib.Path(__file__).parent
PROJECT = ROOT.resolve().parents[3]
FONTS = ROOT / "fonts/node_modules/@fontsource"
SCREENS = PROJECT / "screens"
LOGO = (ROOT / "logo.svg" if (ROOT / "logo.svg").exists() else PROJECT / "web/app/logo.svg").read_text()
LOGO_URI = "data:image/svg+xml;base64," + base64.b64encode(LOGO.encode()).decode()


def ff(family, path, weight, style="normal", rng=None):
    font = FONTS / path
    fmt = "woff2"
    if not font.exists():
        installed = PROJECT / "mobile/node_modules/@expo-google-fonts"
        names = {400: "Regular", 500: "Medium", 600: "SemiBold", 700: "Bold"}
        suffix = f"{weight}{names[weight]}" + ("_Italic" if style == "italic" else "")
        if family == "Cormorant":
            font = installed / f"cormorant-garamond/{suffix}/CormorantGaramond_{suffix}.ttf"
        elif family == "Charmonman":
            font = installed / f"charmonman/{suffix}/Charmonman_{suffix}.ttf"
        elif family == "Inter":
            font = PROJECT / f"web/public/fonts/google-sans/GoogleSans_{suffix}.ttf"
        elif family == "NotoDeva":
            return f"@font-face{{font-family:NotoDeva;src:local('Devanagari Sangam MN');font-weight:{weight};}}"
        fmt = "truetype"
    if not font.exists():
        raise FileNotFoundError(f"Required Mihira font missing: {font}")
    u = font.resolve().as_uri()
    r = f"unicode-range:{rng};" if rng else ""
    return f"@font-face{{font-family:'{family}';src:url('{u}') format('{fmt}');font-weight:{weight};font-style:{style};{r}}}"


LATIN = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
LATIN_EXT = "U+0100-02AF,U+0304,U+0308,U+0329,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
faces = []
for w in (400, 500, 600):
    for st in ("normal", "italic"):
        faces.append(ff("Cormorant", f"cormorant-garamond/files/cormorant-garamond-latin-{w}-{st}.woff2", w, st, LATIN))
        faces.append(ff("Cormorant", f"cormorant-garamond/files/cormorant-garamond-latin-ext-{w}-{st}.woff2", w, st, LATIN_EXT))
faces.append(ff("Charmonman", "charmonman/files/charmonman-latin-700-normal.woff2", 700))
for w in (400, 500):
    faces.append(ff("NotoDeva", f"noto-serif-devanagari/files/noto-serif-devanagari-devanagari-{w}-normal.woff2", w))
for w in (400, 500, 600):
    faces.append(ff("Inter", f"google-sans/files/google-sans-latin-{w}-normal.woff2", w))

CSS = "\n".join(faces) + """
*{box-sizing:border-box;margin:0;padding:0;font-variant-numeric:lining-nums}
html,body{width:1080px;height:1350px;overflow:hidden;background:#0e0e0e}
.slide{--fg:#F2EAD9;--body:#d8ccbc;--accent:#ffae42;--muted:#a9977c;--cardbg:linear-gradient(180deg,rgba(255,255,255,.055),rgba(255,255,255,.025));
  --cardbd:rgba(255,232,154,.14);--em:linear-gradient(120deg,#ffe89a 0%,#f8c85a 35%,#d99a2b 75%,#ffe89a 100%);--rule:#d99a2b;--stroke:#d9b36a;--cardp:#cfc3b1;--deva:#ffe2a6;
  position:relative;width:1080px;height:1350px;overflow:hidden;color:var(--fg);font-family:Inter,sans-serif;background:#0e0e0e}
.t-parchment .title,.t-saffron .title,.t-paper .title{text-shadow:none}
.t-parchment{--fg:#1f1710;--body:#4a3f33;--accent:#9a6500;--muted:#8a7a64;--cardbg:#f1eadc;--cardbd:rgba(154,101,0,.22);
  --em:linear-gradient(120deg,#c27a1a,#8a5200 70%);--rule:#b8741a;--stroke:#9a6500;--cardp:#5b4e3f;--deva:#7a4a00}
.t-saffron{--fg:#1a1410;--body:#2f1c07;--accent:#5c3f00;--muted:#6b4a10;--cardbg:rgba(255,255,255,.28);--cardbd:rgba(26,20,16,.15);
  --em:linear-gradient(120deg,#0b1024,#1d2a66);--rule:#1a1410;--stroke:#5c3f00;--cardp:#3a2610;--deva:#0b1024}
.t-night{--fg:#F2EAD9;--body:#c9cbe0;--accent:#ffe89a;--muted:#8e93b8;--cardbg:rgba(255,255,255,.05);--cardbd:rgba(200,210,255,.16);
  --rule:#ffe89a;--stroke:#c9d2ff;--cardp:#b8bdd8}
.t-paper{--fg:#0b1024;--body:#2b3352;--accent:#c4561f;--muted:#6d7390;--cardbg:#ffffff;--cardbd:rgba(11,16,36,.12);
  --em:linear-gradient(120deg,#c4561f,#e08a2e);--rule:#c4561f;--stroke:#0b1024;--cardp:#4b5270;--deva:#0b1024}
.bg{position:absolute;inset:0;z-index:0}
.glow-top{background:
  radial-gradient(ellipse 620px 520px at 50% -40px, rgba(196,110,24,.62), rgba(120,62,14,.25) 45%, transparent 72%),
  radial-gradient(ellipse 900px 620px at 30% 1350px, rgba(22,38,104,.85), rgba(11,16,36,.6) 50%, transparent 80%),
  linear-gradient(180deg,#0e0e0e 0%,#100d0a 40%,#0b1024 100%)}
.glow-right{background:
  radial-gradient(ellipse 520px 460px at 88% 60px, rgba(196,110,24,.5), rgba(120,62,14,.18) 50%, transparent 75%),
  radial-gradient(ellipse 900px 600px at 20% 1350px, rgba(22,38,104,.85), rgba(11,16,36,.55) 50%, transparent 80%),
  linear-gradient(180deg,#0e0e0e 0%,#0f0d0b 45%,#0b1024 100%)}
.glow-center{background:
  radial-gradient(ellipse 700px 600px at 50% 45%, rgba(196,110,24,.45), rgba(120,62,14,.15) 50%, transparent 75%),
  linear-gradient(180deg,#0e0e0e 0%,#0e0d0c 55%,#0b1024 100%)}
.bg-parchment{background:radial-gradient(ellipse 800px 600px at 50% 0%,#fff6e6,transparent 70%),radial-gradient(ellipse 700px 500px at 50% 110%,#efe3cc,transparent 70%),#faf7f2}
.bg-saffron{background:radial-gradient(ellipse 700px 600px at 80% 10%,#ffd27a,transparent 70%),linear-gradient(160deg,#ffb84d,#f39a32 60%,#e5812a)}
.bg-night{background:radial-gradient(ellipse 800px 500px at 50% 110%,rgba(60,80,180,.45),transparent 70%),linear-gradient(180deg,#050814,#0b1024 55%,#121a44)}
.bg-paper{background:#F2EAD9}
.bg-dawn{background:linear-gradient(180deg,#0b1024 0%,#1a1f4a 38%,#5a3a3a 62%,#c46e18 82%,#ffae42 100%)}
.footdark .brand span{color:#1a1410}.footdark .cta{color:#1a1410}
.chip{display:inline-flex;align-items:center;justify-content:center;width:64px;height:64px;border-radius:50%;background:#0e0e0e}
.big{font-family:Cormorant;font-weight:600;font-size:300px;line-height:.8;color:var(--fg)}
.split{position:absolute;inset:0;display:grid;grid-template-columns:1fr 1fr}
.motif{position:absolute;z-index:1;opacity:.28;pointer-events:none}
.content{position:absolute;z-index:2;left:96px;right:96px;top:150px;bottom:200px;display:flex;flex-direction:column;
  justify-content:center;align-items:center;text-align:center;gap:34px}
.content.left{align-items:flex-start;text-align:left}
.content.top{justify-content:flex-start}
.eyebrow{font-family:Inter;font-weight:600;font-size:25px;letter-spacing:.34em;color:var(--accent);text-transform:uppercase}
.title{font-family:Cormorant;font-weight:500;font-size:100px;line-height:1.02;color:var(--fg);letter-spacing:-.005em;
  text-shadow:0 4px 30px rgba(0,0,0,.45)}
.title.md{font-size:84px}.title.sm{font-size:70px}.title.xl{font-size:118px}
em,.gold{font-style:italic;background:var(--em);
  -webkit-background-clip:text;background-clip:text;color:transparent;padding-right:.06em}
.gold.up{font-style:normal}
.rule{width:64px;height:2px;background:var(--rule);opacity:.9}
.body{font-size:34px;line-height:1.5;color:var(--body);font-weight:400;max-width:860px}
.body b{color:var(--fg);font-weight:600}
.body.sm{font-size:30px}
.serif-i{font-family:Cormorant;font-style:italic;font-size:46px;line-height:1.3;color:var(--deva)}
.deva{font-family:NotoDeva;font-size:44px;line-height:1.7;color:var(--deva)}
.translit{font-family:Cormorant;font-style:italic;font-size:34px;line-height:1.4;color:var(--muted)}
.quote{font-family:Cormorant;font-weight:500;font-size:52px;line-height:1.28;color:var(--fg)}
.cite{font-family:Inter;font-size:24px;letter-spacing:.28em;color:var(--muted);text-transform:uppercase}
.cards{display:flex;flex-direction:column;gap:22px;width:100%}
.card{background:var(--cardbg);border:1px solid var(--cardbd);
  border-radius:24px;padding:30px 38px;text-align:left;display:flex;gap:30px;align-items:flex-start}
.card .num{font-family:Cormorant;font-size:64px;line-height:.9;min-width:56px;font-weight:500}
.card h3{font-family:Cormorant;font-weight:600;font-size:42px;line-height:1.1;color:var(--fg);margin-bottom:8px}
.card p{font-size:28px;line-height:1.45;color:var(--cardp)}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:20px;width:100%}
.cell{background:var(--cardbg);border:1px solid var(--cardbd);border-radius:22px;padding:26px 30px;text-align:left}
.cell .k{font-family:Inter;font-weight:600;font-size:21px;letter-spacing:.26em;color:var(--accent);text-transform:uppercase;margin-bottom:10px}
.cell .v{font-family:Cormorant;font-weight:500;font-size:44px;line-height:1.12;color:var(--fg)}
.cell .v small{display:block;font-family:Inter;font-size:24px;color:var(--cardp);margin-top:6px;line-height:1.35}
.counter{position:absolute;z-index:3;top:58px;right:86px;font-size:22px;letter-spacing:.22em;color:var(--muted)}
.footer{position:absolute;z-index:3;left:96px;right:96px;bottom:72px;display:flex;align-items:center;justify-content:space-between}
.brand{display:flex;align-items:center;gap:18px}
.brand img{width:44px;height:44px}
.brand span{font-family:Charmonman;font-weight:700;font-size:44px;color:var(--fg);line-height:1;transform:translateY(4px)}
.cta{font-size:22px;letter-spacing:.34em;color:var(--body)}
.phone{position:relative;width:360px;height:781px;border-radius:58px;padding:12px;background:linear-gradient(160deg,#3b2c16,#17120b 40%,#2a2010);
  box-shadow:0 40px 120px rgba(0,0,0,.7),0 0 0 1px rgba(255,232,154,.18), 0 0 90px rgba(217,154,43,.18)}
.phone img{width:100%;height:100%;object-fit:cover;object-position:top;border-radius:47px;display:block}
.row{display:flex;gap:56px;align-items:center;width:100%}
.bubble{max-width:760px;border-radius:34px;padding:28px 38px;font-size:36px;line-height:1.4;text-align:left}
.bubble.me{align-self:flex-end;background:linear-gradient(135deg,#ffae42,#d99a2b);color:#1a1410;border-bottom-right-radius:10px}
.bubble.them{align-self:flex-start;background:var(--cardbg);border:1px solid var(--cardbd);color:var(--fg);border-bottom-left-radius:10px}
.who{font-size:22px;letter-spacing:.24em;color:var(--muted);text-transform:uppercase}
.opt{display:flex;gap:14px;flex-wrap:wrap}
.opt span{font-size:26px;padding:8px 20px;border-radius:999px;border:1px solid var(--cardbd);color:var(--body)}
.strike{text-decoration:line-through;text-decoration-color:#c0392b;color:#8d8172}
"""


def wheel(size=900, x=540, y=1290, spokes=24):
    import math
    r = size / 2
    lines = "".join(
        f'<line x1="{r}" y1="{r}" x2="{r + r*math.cos(2*math.pi*i/spokes):.1f}" y2="{r + r*math.sin(2*math.pi*i/spokes):.1f}"/>'
        for i in range(spokes))
    svg = (f'<svg width="{size}" height="{size}" viewBox="0 0 {size} {size}" fill="none" stroke="var(--stroke)" stroke-width="2">'
           f'<circle cx="{r}" cy="{r}" r="{r-2}"/><circle cx="{r}" cy="{r}" r="{r*0.83}" stroke-dasharray="4 14"/>'
           f'<circle cx="{r}" cy="{r}" r="{r*0.2}"/><circle cx="{r}" cy="{r}" r="{r*0.12}"/>{lines}</svg>')
    return f'<div class="motif" style="left:{x-r}px;top:{y-r}px">{svg}</div>'


def moon(x=860, y=230, size=220, phase="new"):
    r = size / 2
    if phase == "full":
        inner = f'<circle cx="{r}" cy="{r}" r="{r-3}" fill="rgba(255,226,166,.18)" stroke="var(--stroke)"/>'
    else:
        inner = f'<circle cx="{r}" cy="{r}" r="{r-3}" stroke="var(--stroke)"/><path d="M{r},3 A{r-3},{r-3} 0 0 1 {r},{size-3} A{r*0.55},{r-3} 0 0 0 {r},3Z" fill="rgba(255,226,166,.16)"/>'
    return (f'<div class="motif" style="left:{x-r}px;top:{y-r}px;opacity:.55"><svg width="{size}" height="{size}" '
            f'fill="none" stroke-width="2">{inner}</svg></div>')


def rings(x=540, y=675, n=5, step=110, start=120):
    size = (start + step * n) * 2
    c = size / 2
    circles = "".join(f'<circle cx="{c}" cy="{c}" r="{start+step*i}" stroke-dasharray="{"3 12" if i%2 else "none"}"/>' for i in range(n))
    return (f'<div class="motif" style="left:{x-c}px;top:{y-c}px;opacity:.18"><svg width="{size}" height="{size}" fill="none" '
            f'stroke="var(--stroke)" stroke-width="2">{circles}</svg></div>')


def stars(n=90, seed=3, top=0, h=1350, color="#ffffff"):
    import random
    r = random.Random(seed)
    dots = "".join(f'<circle cx="{r.uniform(0,1080):.0f}" cy="{r.uniform(top,top+h):.0f}" r="{r.choice([1,1,1.4,2,2.6]):.1f}" fill="{color}" opacity="{r.uniform(.25,.9):.2f}"/>' for _ in range(n))
    return f'<div class="motif" style="left:0;top:0;opacity:1"><svg width="1080" height="1350">{dots}</svg></div>'


def screen_uri(name):
    return (SCREENS / name).as_uri()


def page(inner, idx, total, glow="glow-top", motif="", cta=None, counter=True, end_cta="SAVE THIS", theme=""):
    dawn = glow == "bg-dawn"
    if dawn: theme += " footdark"
    logo = (f'<span class="chip"><img src="{LOGO_URI}" style="width:42px;height:42px"></span>' if (theme in ("t-parchment","t-saffron","t-paper") or dawn) else f'<img src="{LOGO_URI}">')
    if cta is None:
        cta = "SWIPE &nbsp;→" if idx < total else end_cta
    cnt = f'<div class="counter">{idx:02d} / {total:02d}</div>' if (counter and total > 1 and idx > 1) else ""
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>
<div class="slide {theme}"><div class="bg {glow}"></div>{motif}{cnt}{inner}
<div class="footer"><div class="brand">{logo}<span>Mihira</span></div><div class="cta">{cta}</div></div></div></body></html>"""


def render(post, outdir):
    from playwright.sync_api import sync_playwright
    outdir = pathlib.Path(outdir); outdir.mkdir(parents=True, exist_ok=True)
    slides = post["slides"]
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--allow-file-access-from-files"])
        pg = b.new_page(viewport={"width": 1080, "height": 1350})
        for i, s in enumerate(slides, 1):
            html = page(s["html"], i, len(slides), s.get("glow", post.get("glow","glow-top")), s.get("motif", ""), s.get("cta"), end_cta=post.get("end_cta","SAVE THIS"), theme=s.get("theme",post.get("theme","")))
            f = outdir / f"_tmp.html"; f.write_text(html)
            pg.goto(f.as_uri()); pg.wait_for_timeout(250)
            pg.evaluate("document.fonts.ready")
            name = f"{i:02d}.png" if len(slides) > 1 else "post.png"
            pg.screenshot(path=str(outdir / name))
            f.unlink()
        b.close()


if __name__ == "__main__":
    mod = importlib.import_module("posts")
    keys = sys.argv[1:] or list(mod.POSTS)
    for k in keys:
        render(mod.POSTS[k], ROOT / "out" / k)
        print("rendered", k)
