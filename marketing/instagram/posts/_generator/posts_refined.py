"""Single-post refinement: Daily Alignment / Reflect.

Uses Mihira's existing logo, Charmonman wordmark, requested Jost headlines,
Google Sans body type, theme colours and an unaltered real app screenshot.
This module deliberately contains one post; the calendar is not a batch target.
"""
from pathlib import Path
from render import screen_uri

KEY = "2026-12-10_reflect_one_line"

JOST = (Path(__file__).parent / "fonts/jost/Jost-Variable.ttf").resolve().as_uri()
STYLE = '<style>@font-face{font-family:Jost;src:url("' + JOST + '") format("truetype");font-weight:100 900;font-style:normal;}' + """
.slide{--fg:#fff7ed;--body:#d8ccbc;--accent:#ffae42;--muted:#a9977c;--stroke:#d9b36a;--cardp:#d8ccbc}
.glow-top{background:radial-gradient(ellipse 800px 650px at 100% -5%,rgba(210,159,72,.42),transparent 75%),radial-gradient(ellipse 1000px 900px at -4% 108%,rgba(38,67,153,.75),transparent 75%),#0e0e0e}
.glow-right{background:radial-gradient(ellipse 750px 600px at 108% 0%,rgba(210,159,72,.38),transparent 75%),radial-gradient(ellipse 1000px 900px at -6% 110%,rgba(38,67,153,.72),transparent 75%),#0e0e0e}
.glow-verse{background:radial-gradient(ellipse 950px 750px at -6% -10%,rgba(38,67,153,.65),transparent 75%),radial-gradient(ellipse 800px 700px at 108% 108%,rgba(210,159,72,.38),transparent 75%),#0e0e0e}
.slide{--muted:#aeb8cd;--em:linear-gradient(110deg,#ffe5a4,#d5a34d 80%)}
.title{font-family:Jost,sans-serif;font-weight:450;line-height:1.13;letter-spacing:-1.5px;text-shadow:none}
.title em{font-style:normal}
.quote{font-family:Jost,sans-serif;font-weight:400}
.eyebrow{letter-spacing:.22em;font-size:24px;line-height:1.4}
.body{font-size:33px;line-height:1.5}
.screen-detail{position:relative;overflow:hidden;border-radius:26px;background:#0e0e0e;border:1px solid rgba(229,190,117,.35);box-shadow:0 24px 65px rgba(0,0,0,.25)}
.screen-detail img{display:block;width:100%;height:auto;transform:none}
.safe{position:absolute;z-index:2}
.section-label{font-size:23px;letter-spacing:.2em;color:var(--accent);text-transform:uppercase;font-weight:600}
.quiet-rule{width:64px;height:2px;background:var(--accent);opacity:.7}
.example-row{display:grid;grid-template-columns:150px 1fr;gap:28px;padding:31px 0;border-top:1px solid rgba(255,174,66,.2)}
.example-row .body{font-size:35px;line-height:1.35}
.step{padding:0 0 32px 24px;margin-bottom:28px;border-left:2px solid rgba(255,174,66,.4)}
.step .body{font-size:32px;line-height:1.45;margin-top:13px}
.counter{font-size:21px;color:var(--muted)}
.cta{letter-spacing:.22em;font-size:21px}
</style>"""


def screen_full(width):
    """Show the entire original screenshot at its natural aspect ratio."""
    return (f'<div class="screen-detail" style="width:{width}px">'
            f'<img alt="Full Mihira Daily Alignment screen" src="{screen_uri("2026-12-09/daily-alignment.png")}"></div>')


POSTS = {KEY: {"end_cta": "EXPLORE MIHIRA · LINK IN BIO", "slides": [
    {"html": STYLE +
     '<div class="safe" style="left:88px;top:170px"><div class="eyebrow">A moment before the scroll</div></div>'
     '<div class="safe" style="left:88px;top:340px;right:88px">'
     '<div class="title" style="font-size:112px">Before you<br>check your<br><em>notifications.</em></div>'
     '<div class="quiet-rule" style="margin:60px 0 36px"></div>'
     '<div class="body" style="font-size:40px">Check in with yourself.</div></div>'},
    {"glow": "glow-verse", "html": STYLE +
     '<div class="safe" style="left:96px;top:170px"><div class="eyebrow">One question for today</div></div>'
     '<div class="safe" style="left:96px;top:360px;right:96px">'
     '<div class="title" style="font-size:106px">What are you<br>holding too<br><em>tightly today?</em></div>'
     '<div class="body" style="font-size:33px;margin-top:64px">A reflection inspired by Gita 2.47.</div></div>'},
    {"glow": "glow-right", "html": STYLE +
     '<div class="safe" style="left:96px;top:170px"><div class="eyebrow">Start with what is yours to do</div></div>'
     '<div class="safe" style="left:96px;top:350px;right:96px">'
     '<div class="title" style="font-size:104px">Name one thing<br>you can do.<br><em>Let the rest wait.</em></div>'
     '<div class="body" style="font-size:36px;margin-top:64px">One small action is a start.</div></div>'},
    {"html": STYLE +
     '<div class="safe" style="left:88px;top:170px"><div class="eyebrow">Daily Alignment</div></div>'
     '<div class="safe" style="left:88px;top:390px;width:420px">'
     '<div class="title" style="font-size:80px">A verse.<br>A moment<br><em>for yourself.</em></div>'
     '<div class="body" style="font-size:34px;margin-top:45px">Begin in Mihira.</div></div>'
     '<div class="safe" style="left:564px;top:210px">' + screen_full(430) + '</div>'},
]}}

CAPTION = """Your notifications can wait a moment.

Gita 2.47 asks us to focus on our actions without clinging to their results. What outcome could you loosen your grip on today?

Find a daily verse and a Reflect prompt in Mihira’s Daily Alignment.

Explore Mihira. Link in bio.

#MihiraApp #BhagavadGita #DailyReflection
"""
