import math
from render import wheel, moon, rings, stars, screen_uri

def C(inner, cls="", style=""):
    return f'<div class="content {cls}" style="{style}">{inner}</div>'

def phone(img, w=360, rot=0, extra=""):
    h = int(w * 2.17)
    return (f'<div class="phone" style="width:{w}px;height:{h}px;transform:rotate({rot}deg);{extra}">'
            f'<img src="{screen_uri(img)}"></div>')

def feature(eyebrow, title, body, img, q=None, flip=False):
    qh = f'<div class="serif-i" style="font-size:44px">{q}</div>' if q else ""
    txt = (f'<div style="flex:1;display:flex;flex-direction:column;gap:34px;text-align:left">'
           f'<div class="body" style="font-size:33px">{body}</div>{qh}</div>')
    row = (txt + phone(img)) if flip else (phone(img) + txt)
    return (f'<div class="content top" style="top:130px;gap:26px"><div class="eyebrow">{eyebrow}</div>'
            f'<div class="title md">{title}</div><div class="row" style="margin-top:18px">{row}</div></div>')

# ------------------------------------------------------------------ illustrations
def crescent(x, y, r, glow=True):
    g = (f'<div style="position:absolute;z-index:1;left:{x-r*2}px;top:{y-r*2}px;width:{r*4}px;height:{r*4}px;border-radius:50%;'
         f'background:radial-gradient(circle,rgba(255,226,166,.28),transparent 60%)"></div>') if glow else ""
    svg = (f'<svg width="{2*r}" height="{2*r}" viewBox="0 0 200 200"><defs><linearGradient id="mg" x1="0" y1="0" x2="1" y2="1">'
           f'<stop offset="0" stop-color="#fff3c9"/><stop offset="1" stop-color="#e8b04a"/></linearGradient>'
           f'<mask id="mm"><rect width="200" height="200" fill="#fff"/><circle cx="135" cy="80" r="82" fill="#000"/></mask></defs>'
           f'<circle cx="100" cy="100" r="92" fill="url(#mg)" mask="url(#mm)"/></svg>')
    return f'{g}<div class="motif" style="left:{x-r}px;top:{y-r}px;opacity:1;z-index:1">{svg}</div>'

def clock(h, m, label, sub, dark=True):
    fg = "#F2EAD9" if dark else "#1a1410"
    ha = (h % 12 + m / 60) * 30; ma = m * 6
    def hand(a, L, wdt):
        x = 150 + L * math.sin(math.radians(a)); y = 150 - L * math.cos(math.radians(a))
        return f'<line x1="150" y1="150" x2="{x:.1f}" y2="{y:.1f}" stroke="{fg}" stroke-width="{wdt}" stroke-linecap="round"/>'
    ticks = "".join(
        f'<line x1="{150+122*math.sin(math.radians(i*30)):.1f}" y1="{150-122*math.cos(math.radians(i*30)):.1f}" '
        f'x2="{150+136*math.sin(math.radians(i*30)):.1f}" y2="{150-136*math.cos(math.radians(i*30)):.1f}" stroke="{fg}" stroke-width="3" opacity=".7"/>'
        for i in range(12))
    svg = (f'<svg width="300" height="300"><circle cx="150" cy="150" r="146" fill="none" stroke="{fg}" stroke-opacity=".35" stroke-width="2"/>'
           f'{ticks}{hand(ha,70,8)}{hand(ma,108,5)}<circle cx="150" cy="150" r="9" fill="#ffae42"/></svg>')
    return (f'<div style="display:flex;flex-direction:column;align-items:center;gap:26px;color:{fg}">{svg}'
            f'<div style="font-family:Cormorant;font-size:84px;font-weight:500;line-height:1">{label}</div>'
            f'<div style="font-size:26px;letter-spacing:.28em;text-transform:uppercase;opacity:.75">{sub}</div></div>')

def day_arc():
    W, H, cx, base, R = 900, 470, 480, 400, 320
    def pt(frac):
        a = math.pi * (1 - frac)
        return cx + R * math.cos(a), base - R * math.sin(a)
    def arcpath(f1, f2):
        x1, y1 = pt(f1); x2, y2 = pt(f2)
        return f'M{x1:.1f},{y1:.1f} A{R},{R} 0 0 1 {x2:.1f},{y2:.1f}'
    abh = (0.5 - 0.0333, 0.5 + 0.0333)
    rahu = (0.5, 0.625)
    sx, sy = pt(0.5)
    return f'''<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}">
 <line x1="0" y1="{base}" x2="{W}" y2="{base}" stroke="#d9b36a" stroke-opacity=".5" stroke-width="2"/>
 <path d="{arcpath(0,1)}" fill="none" stroke="#d9b36a" stroke-opacity=".45" stroke-width="2" stroke-dasharray="4 10"/>
 <path d="{arcpath(*rahu)}" fill="none" stroke="#6f7bd6" stroke-width="18" stroke-linecap="round"/>
 <path d="{arcpath(*abh)}" fill="none" stroke="#ffae42" stroke-width="18" stroke-linecap="round"/>
 <rect x="{cx-R-110}" y="{base-12}" width="80" height="24" rx="12" fill="#c9d2ff" opacity=".85"/>
 <text x="{cx-R-70}" y="{base+50}" fill="#c9d2ff" font-family="Inter" font-size="20" text-anchor="middle" letter-spacing="2">BRAHMA</text>
 <circle cx="{cx-R}" cy="{base}" r="8" fill="#ffe2a6"/><circle cx="{cx+R}" cy="{base}" r="8" fill="#ffe2a6"/>
 <text x="{cx-R+14}" y="{base+50}" fill="#ffe2a6" font-family="Inter" font-size="20" text-anchor="start" letter-spacing="2">SUNRISE</text>
 <text x="{cx+R}" y="{base+50}" fill="#ffe2a6" font-family="Inter" font-size="20" text-anchor="middle" letter-spacing="2">SUNSET</text>
 <text x="{sx-50}" y="{sy+8}" fill="#ffae42" font-family="Inter" font-weight="600" font-size="22" text-anchor="end" letter-spacing="2">ABHIJIT</text>
 <text x="{pt(.6)[0]+10}" y="{pt(.6)[1]+52}" fill="#9aa4ee" font-family="Inter" font-weight="600" font-size="22" letter-spacing="2">RAHU KAAL</text>
</svg>'''

def orion(scale=1.0, highlight=True):
    S = {"bet": (330, 120), "bel": (140, 140), "lam": (240, 40), "phi1": (222, 78), "phi2": (262, 72),
         "a1": (190, 300), "a2": (240, 290), "a3": (290, 280), "sai": (330, 470), "rig": (140, 460)}
    L = [("bet", "a3"), ("bel", "a1"), ("a1", "a2"), ("a2", "a3"), ("a1", "rig"), ("a3", "sai"), ("bel", "phi1"), ("bet", "phi2"),
         ("phi1", "lam"), ("phi2", "lam"), ("phi1", "phi2")]
    head = {"lam", "phi1", "phi2"}
    lines = ""
    for a, b in L:
        h = a in head and b in head and highlight
        lines += f'<line x1="{S[a][0]}" y1="{S[a][1]}" x2="{S[b][0]}" y2="{S[b][1]}" stroke="{"#ffe89a" if h else "#c9d2ff"}" stroke-opacity="{.95 if h else .35}" stroke-width="{3 if h else 2}"/>'
    dots = ""
    for k, (x, y) in S.items():
        h = k in head and highlight
        if h:
            dots += f'<circle cx="{x}" cy="{y}" r="24" fill="#ffe89a" opacity=".2"/>'
        dots += f'<circle cx="{x}" cy="{y}" r="{8 if h else 6}" fill="{"#fff3c9" if h else "#e6e9ff"}"/>'
    return f'<svg width="{470*scale:.0f}" height="{520*scale:.0f}" viewBox="0 0 470 520">{lines}{dots}</svg>'

POSTS = {}

# ================================================================== Dec 4 · night sky festival
NIGHT = {"theme": "t-night", "glow": "bg-night"}
POSTS["2026-12-04_utpanna_ekadashi"] = {**NIGHT, "slides": [
 {"motif": stars(110, 1) + crescent(540, 330, 150), "html": C(
   '<div class="eyebrow">Utpanna Ekadashi · Fri 4 Dec</div>'
   '<div class="title xl">The day <em>Ekadashi</em><br>was born.</div><div class="rule"></div>'
   '<div class="body">Utpanna means “arisen”. Tradition holds that the Ekadashi vrat itself began on this day.</div>',
   style="top:540px")},
 {"motif": stars(70, 2), "html": (
   '<div class="content left" style="flex-direction:row;align-items:center;gap:50px">'
   '<div class="big gold" style="font-size:380px;font-style:normal">11</div>'
   '<div style="display:flex;flex-direction:column;gap:26px">'
   '<div class="eyebrow">What is Ekadashi?</div>'
   '<div class="title sm">The eleventh<br>day of the Moon.</div>'
   '<div class="body sm">Comes twice a month, after the new moon and after the full moon. About 24 a year, 26 when there is an extra month. A day for fasting and remembering Vishnu.</div>'
   '</div></div>')},
 {"motif": stars(90, 3) + rings(540, 640), "html": C(
   '<div class="eyebrow">The story</div>'
   '<div class="title sm">A power that rose<br>while <em>Vishnu rested.</em></div><div class="rule"></div>'
   '<div class="body">In the Padma Purana, the demon Mura finds Vishnu resting in a cave. A radiant goddess arises from Vishnu and defeats Mura. Pleased, Vishnu names her <b>Ekadashi</b> and blesses all who keep her day.</div>')},
 {"motif": stars(60, 4), "html": C(
   '<div class="eyebrow">How people keep it</div>'
   '<div class="title md">Three simple parts.</div>'
   '<div class="cards">'
   '<div class="card"><div class="num gold up">1</div><div><h3>Set grains aside</h3><p>Many skip rice, wheat and beans. Some fast fully; others take fruit, milk or nuts.</p></div></div>'
   '<div class="card"><div class="num gold up">2</div><div><h3>Turn the mind inward</h3><p>Japa, a few verses of the Gita, a quiet evening lamp.</p></div></div>'
   '<div class="card"><div class="num gold up">3</div><div><h3>Break it at the right time</h3><p>The fast ends on Dwadashi morning, within the parana window.</p></div></div>'
   '</div>')},
 {"motif": stars(120, 5) + crescent(540, 1080, 100), "html": C(
   '<div class="eyebrow">One thing to know</div>'
   '<div class="title sm">The Moon doesn’t<br>follow <em>your clock.</em></div><div class="rule"></div>'
   '<div class="body">A tithi starts and ends at the same moment everywhere, so the local time, and even the date, shifts by city. Check the parana window for where you are.</div>'
   '<div class="serif-i">Do you keep Ekadashi?</div>', style="top:110px;bottom:400px")},
]}

# ================================================================== Dec 5 · product (dark glow)
POSTS["2026-12-05_how_mihira_works"] = {"end_cta": "LINK IN BIO", "slides": [
 {"html": (
   '<div class="content top" style="top:120px;gap:26px"><div class="eyebrow">How Mihira works</div>'
   '<div class="title">Astrology you<br>can <em>act on.</em></div></div>'
   '<div style="position:absolute;z-index:2;left:0;right:0;top:540px;height:700px">'
   f'<div style="position:absolute;left:105px;top:90px">{phone("ss_2.png",280,-9)}</div>'
   f'<div style="position:absolute;right:105px;top:90px">{phone("ss_5.png",280,9)}</div>'
   f'<div style="position:absolute;left:380px;top:0px">{phone("ss_1.png",320,0)}</div></div>'), "cta": "SWIPE &nbsp;→"},
 {"html": feature("01 · Daily", "Your <em>Daily Alignment</em>",
   'Each morning: three areas to focus on, each with one action and a time window, drawn from your chart.', "ss_1.png",
   "Where to place your energy today.")},
 {"glow": "glow-right", "html": feature("02 · Sacred Timing", "Find the <em>right window</em>",
   'Describe what you’re planning, pick a date range, and Mihira scans it for the most supportive windows.', "ss_2.png",
   "A launch, a move, a hard conversation.", flip=True)},
 {"html": feature("03 · Guidance", "Bring a <em>life question</em>",
   'Mihira answers with verses from the sacred texts, explains them plainly, and gives you one practice for today.', "ss_5.png",
   "Grief, work, fear, purpose.")},
 {"glow": "glow-center", "motif": wheel(1000, 540, 640), "html": C(
   '<div class="eyebrow">Ancient wisdom, timed to your chart</div>'
   '<div class="title">Start with <em>today.</em></div><div class="rule"></div>'
   '<div class="body">Built on the Panchang, your Vedic chart and the Bhagavad Gita. Every reading ends in something you can do.</div>'
   '<div class="serif-i">Link in bio.</div>')},
]}

# ================================================================== Dec 7 · parchment Gita
PARCH = {"theme": "t-parchment", "glow": "bg-parchment"}
POSTS["2026-12-07_gita_3_35"] = {**PARCH, "slides": [
 {"motif": rings(540, 470, 4, 120, 150), "html": C(
   '<div class="deva" style="font-size:150px;line-height:1.2;font-weight:500">स्वधर्म</div>'
   '<div class="eyebrow">Bhagavad Gita 3.35</div>'
   '<div class="title md">Better <em>your own</em> path,<br>walked imperfectly.</div>'
   '<div class="body sm">For anyone who keeps measuring their life against someone else’s.</div>')},
 {"html": C(
   '<div class="eyebrow">The verse</div>'
   '<div class="deva">श्रेयान्स्वधर्मो विगुणः परधर्मात्स्वनुष्ठितात् ।<br>स्वधर्मे निधनं श्रेयः परधर्मो भयावहः ॥</div>'
   '<div class="translit">śreyān sva-dharmo viguṇaḥ para-dharmāt sv-anuṣṭhitāt<br>sva-dharme nidhanaṃ śreyaḥ para-dharmo bhayāvahaḥ</div>'
   '<div style="width:100%;border-top:1px solid rgba(154,101,0,.3);border-bottom:1px solid rgba(154,101,0,.3);padding:40px 10px">'
   '<div class="quote" style="font-style:italic">“Better is one’s own Dharma, though imperfect, than the Dharma of another well-performed. Better is death in one’s own Dharma: the Dharma of another is fraught with fear.”</div></div>'
   '<div class="cite">Tr. Swami Swarupananda, 1909</div>')},
 {"html": C(
   '<div class="eyebrow" style="margin-bottom:14px">Word by word</div>'
   + "".join(f'<div style="display:flex;justify-content:space-between;align-items:baseline;width:100%;border-bottom:1px solid rgba(154,101,0,.22);padding:16px 4px">'
             f'<span style="font-family:Cormorant;font-style:italic;font-size:48px;color:#7a4a00">{a}</span>'
             f'<span style="font-size:30px;color:#4a3f33;text-align:right">{b}</span></div>'
             for a, b in [("śreyān", "better, more truly good"), ("sva-dharmaḥ", "your own dharma"), ("viguṇaḥ", "imperfect, lacking"),
                          ("para-dharmāt", "than another’s dharma"), ("sv-anuṣṭhitāt", "done perfectly"), ("nidhanam", "death, the end"),
                          ("bhayāvahaḥ", "brings fear")]), style="gap:4px")},
 {"html": (
   '<div class="content left" style="gap:34px">'
   '<div class="eyebrow">Why Krishna says this</div>'
   '<div class="title md" style="text-align:left">Arjuna wanted to swap<br><em>his duty</em> for another.</div>'
   '<div style="display:flex;gap:30px;align-items:stretch"><div style="width:4px;background:#b8741a;border-radius:2px;flex:none"></div>'
   '<div class="body" style="text-align:left">Facing the war, Arjuna says it would be better to live on alms than to fight. Krishna’s answer: a path that isn’t yours, however noble it looks, can’t be walked without fear.</div></div></div>')},
 {"html": C(
   '<div class="eyebrow">What it means now</div>'
   '<div class="title md">Comparison is<br>someone else’s <em>dharma.</em></div>'
   '<div class="cards">'
   '<div class="card"><div class="num gold up">i</div><div><h3>Notice the borrowed goal</h3><p>Do you want it, or did you see someone else get it?</p></div></div>'
   '<div class="card"><div class="num gold up">ii</div><div><h3>Imperfect is allowed</h3><p>The verse expects your path to be <i>viguṇa</i>, flawed. Walk it anyway.</p></div></div>'
   '<div class="card"><div class="num gold up">iii</div><div><h3>Fear is a signal</h3><p>Constant anxiety can mean you’re living a role that isn’t yours.</p></div></div>'
   '</div>')},
 {"motif": rings(540, 640, 4, 130, 140), "html": C(
   '<div class="eyebrow">Sit with this</div>'
   '<div class="title">Whose path are you trying to <em>walk perfectly?</em></div>'
   '<div class="body sm">Write one line about the work that feels most like yours, even if you do it badly.</div>')},
]}

# ================================================================== Dec 8 · saffron meme
POSTS["2026-12-08_tomorrow_is_amavasya"] = {"theme": "t-saffron", "glow": "bg-saffron", "slides": [
 {"motif": '<div style="position:absolute;z-index:1;left:420px;top:140px;width:240px;height:240px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#2a2018,#0e0b08 70%);box-shadow:0 0 0 2px rgba(26,20,16,.35),0 30px 80px rgba(120,60,0,.35)"></div>', "cta": "TAG YOUR MOM", "html": (
   '<div class="content" style="top:430px;gap:28px;align-items:stretch">'
   '<div class="who" style="text-align:right;color:#5c3f00">Me, Monday night</div>'
   '<div class="bubble me" style="background:#0b1024;color:#F2EAD9">New routine starts tomorrow. Gym, journaling, no phone after 10. Fully decided.</div>'
   '<div class="who" style="text-align:left;margin-top:12px;color:#5c3f00">Mummy</div>'
   '<div class="bubble them" style="background:#fff7ed;border:none;color:#1a1410">Tomorrow is Amavasya 🙂</div>'
   '<div class="title md" style="text-align:center;margin-top:44px">Starting <em>Wednesday</em> then.</div>'
   '</div>')},
]}

# ================================================================== Dec 9 · dawn + diagram + planner + product
POSTS["2026-12-09_daily_alignment"] = {"end_cta": "LINK IN BIO", "slides": [
 {"glow": "bg-dawn", "theme": "t-night",
  "motif": stars(60, 9, 0, 520) + '<div style="position:absolute;z-index:1;left:240px;top:1060px;width:600px;height:600px;border-radius:50%;background:radial-gradient(circle,#ffe2a6 0%,#ffae42 35%,rgba(255,174,66,0) 70%)"></div>',
  "html": C(
   '<div class="eyebrow">The Panchang day</div>'
   '<div class="title xl">Not every hour is the <em>same hour.</em></div>'
   '<div class="body" style="color:#e9dcc8">The tradition gives the day a shape. Three windows worth knowing.</div>', style="top:120px;bottom:440px")},
 {"glow": "bg-night", "theme": "t-night", "html": C(
   '<div class="eyebrow">The shape of a day</div>'
   f'<div>{day_arc()}</div>'
   '<div class="grid2" style="grid-template-columns:1fr 1fr 1fr">'
   '<div class="cell"><div class="k" style="color:#c9d2ff;letter-spacing:.14em">Brahma</div><div class="v" style="font-size:34px">96 min before sunrise<small>lasts 48 min. Study, meditation.</small></div></div>'
   '<div class="cell"><div class="k" style="letter-spacing:.14em">Abhijit</div><div class="v" style="font-size:34px">Around midday<small>about 48 min. Starting key work.</small></div></div>'
   '<div class="cell"><div class="k" style="color:#9aa4ee;letter-spacing:.14em">Rahu Kaal</div><div class="v" style="font-size:34px">90 min, moves daily<small>many avoid new beginnings.</small></div></div>'
   '</div>'
   '<div class="body sm">All three come from <b>your</b> sunrise, so they change by city and season.</div>', style="gap:24px;top:110px")},
 {"theme": "t-paper", "glow": "bg-paper", "html": (
   '<div class="content left" style="gap:30px">'
   '<div class="eyebrow">Try it today</div>'
   '<div class="title md" style="text-align:left">Give each priority<br>a <em>time.</em></div>'
   '<div style="width:100%;background:#fff;border-radius:28px;padding:30px 44px;box-shadow:0 20px 60px rgba(11,16,36,.12)">'
   + "".join(f'<div style="display:flex;gap:28px;align-items:center;padding:22px 0;border-bottom:{"1px dashed rgba(11,16,36,.15)" if i<2 else "none"}">'
             f'<div style="width:44px;height:44px;border-radius:12px;border:3px solid #c4561f;flex:none"></div>'
             f'<div style="flex:1"><div style="font-size:21px;letter-spacing:.26em;color:#c4561f;font-weight:600">{a}</div>'
             f'<div style="font-family:Cormorant;font-size:44px;font-weight:600;color:#0b1024">{b}</div></div>'
             f'<div style="font-size:26px;color:#4b5270;text-align:right">{c}</div></div>'
             for i, (a, b, c) in enumerate([("BODY", "Walk 20 minutes", "Brahma Muhurta"), ("WORK", "Draft the proposal", "Abhijit"), ("RELATIONSHIP", "Call your father", "Evening")]))
   + '</div><div class="body sm" style="text-align:left">Make each one an action, not a wish. Keep Rahu Kaal for routine tasks.</div></div>')},
 {"html": feature("Where Mihira comes in", "We do this <em>every morning.</em>",
   'Daily Alignment gives you three focus areas, each with an action and a time window, drawn from your chart.', "ss_1.png",
   "Three things. Three times. One day.", flip=True)},
]}

# ================================================================== Dec 10 · constellation
POSTS["2026-12-10_nakshatra_mrigashira"] = {**NIGHT, "slides": [
 {"motif": stars(140, 10), "html": (
   f'<div style="position:absolute;z-index:2;left:305px;top:110px">{orion(1.0)}</div>'
   '<div class="content" style="top:660px;gap:20px">'
   '<div class="eyebrow">Nakshatra 05 / 27</div>'
   '<div class="title xl"><em>Mrigashira</em></div>'
   '<div class="deva" style="font-size:46px;color:#ffe2a6">मृगशिरा</div>'
   '<div class="body sm">“The head of the deer”: three small stars at the head of Orion.</div></div>')},
 {"motif": stars(60, 11), "html": C(
   '<div class="eyebrow">At a glance</div>'
   '<div style="width:100%;display:flex;flex-direction:column">'
   + "".join(f'<div style="display:flex;justify-content:space-between;align-items:baseline;padding:26px 6px;border-bottom:1px solid rgba(201,210,255,.18)">'
             f'<span style="font-size:23px;letter-spacing:.28em;color:#ffe89a;font-weight:600">{a}</span>'
             f'<span style="font-family:Cormorant;font-size:48px;color:#F2EAD9">{b}</span></div>'
             for a, b in [("SPAN", "23°20′ Vrishabha – 6°40′ Mithuna"), ("RULER", "Mangala · Mars"), ("DEITY", "Soma · the Moon"),
                          ("SYMBOL", "A deer’s head"), ("RASHIS", "Taurus and Gemini")])
   + '</div>')},
 {"motif": stars(80, 12) + rings(540, 680), "html": C(
   '<div class="eyebrow">The nature of the deer</div>'
   '<div class="title md">Always looking for<br>what’s <em>just ahead.</em></div><div class="rule"></div>'
   '<div class="body">Tradition links Mrigashira with curiosity, a love of learning and travel, a gentle and sensitive manner, and a restlessness that keeps searching even when it has found enough.</div>')},
 {"motif": stars(50, 13), "html": C(
   '<div class="eyebrow">The lesson in it</div>'
   '<div class="title md">The search is good.<br><em>Arriving</em> is a skill.</div>'
   '<div class="cards">'
   '<div class="card"><div class="num gold up">1</div><div><h3>Follow one question</h3><p>Pick one subject this week and go deep instead of wide.</p></div></div>'
   '<div class="card"><div class="num gold up">2</div><div><h3>Notice “not yet”</h3><p>When the mind says “something better is next”, ask what is already here.</p></div></div>'
   '</div>')},
 {"motif": stars(130, 14), "html": (
   f'<div style="position:absolute;z-index:2;left:399px;top:130px;opacity:.9">{orion(0.6)}</div>'
   '<div class="content" style="top:500px">'
   '<div class="eyebrow">Your turn</div>'
   '<div class="title md">Is Mrigashira in<br><em>your chart?</em></div>'
   '<div class="body sm">Look for it as your Moon’s nakshatra or your ascendant’s. Tell us in the comments. Next week: Ardra.</div></div>')},
]}

# ================================================================== Dec 11 · paper quiz
PAPER = {"theme": "t-paper", "glow": "bg-paper"}
def q(n, text, opts):
    o = "".join(f'<div style="display:flex;align-items:center;gap:16px;font-size:30px;color:#2b3352">'
                f'<span style="width:52px;height:52px;border-radius:50%;border:2px solid #0b1024;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:24px;flex:none">{l}</span>{t}</div>'
                for l, t in zip("ABC", opts))
    return (f'<div style="background:#fff;border-radius:28px;padding:32px 40px;width:100%;text-align:left;box-shadow:0 14px 40px rgba(11,16,36,.08)">'
            f'<div style="display:flex;gap:22px;align-items:baseline"><span style="font-family:Cormorant;font-size:64px;color:#c4561f;font-weight:600">{n}</span>'
            f'<span style="font-family:Cormorant;font-size:44px;font-weight:600;color:#0b1024;line-height:1.15">{text}</span></div>'
            f'<div style="display:flex;gap:40px;margin-top:18px;flex-wrap:wrap">{o}</div></div>')
POSTS["2026-12-11_panchang_quiz"] = {**PAPER, "slides": [
 {"html": (
   '<div style="position:absolute;z-index:1;right:-30px;top:-40px;font-family:Cormorant;font-weight:600;font-size:1000px;line-height:1;color:#c4561f;opacity:.12">?</div>'
   '<div class="content left" style="gap:30px">'
   '<div class="eyebrow">Panchang quiz · 5 questions</div>'
   '<div class="title xl" style="text-align:left">How well do you know the <em>Moon’s</em> calendar?</div>'
   '<div class="body" style="text-align:left">Answers on slide 4. Count your score.</div></div>')},
 {"html": C('<div class="eyebrow">Questions 1 – 3</div>'
   + q(1, "How many tithis in a lunar month?", ["27", "30", "28"])
   + q(2, "Which tithi is the full moon?", ["Amavasya", "Ashtami", "Purnima"])
   + q(3, "Ekadashi is which lunar day?", ["11th", "12th", "9th"]), style="gap:26px")},
 {"html": C('<div class="eyebrow">Questions 4 – 5</div>'
   + q(4, "A tithi ends when the Moon gains how much on the Sun?", ["12°", "30°", "13°20′"])
   + q(5, "How many nakshatras are there?", ["12", "24", "27"])
   + '<div class="serif-i" style="color:#0b1024">Got your answers? Swipe.</div>', style="gap:30px")},
 {"theme": "t-night", "glow": "bg-night", "html": C(
   '<div class="eyebrow">Answers</div>'
   + "".join(f'<div style="display:flex;gap:30px;align-items:center;width:100%;padding:18px 0;border-bottom:1px solid rgba(201,210,255,.16);text-align:left">'
             f'<span style="width:74px;height:74px;border-radius:50%;background:#ffae42;color:#0b1024;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:30px;flex:none">{n}{l}</span>'
             f'<div><div style="font-family:Cormorant;font-size:48px;color:#F2EAD9;font-weight:600;line-height:1.1">{a}</div><div style="font-size:26px;color:#b8bdd8">{b}</div></div></div>'
             for n, l, a, b in [(1, "B", "30", "15 waxing, 15 waning"), (2, "C", "Purnima", "Amavasya is the new moon"),
                                (3, "A", "11th", "Ekadasha means eleven"), (4, "A", "12°", "360° ÷ 30 tithis (13°20′ is one nakshatra)"),
                                (5, "C", "27", "each spans 13°20′")]), style="gap:4px")},
 {"html": (
   '<div class="content" style="gap:24px">'
   '<div class="eyebrow">How did you do?</div>'
   '<div style="font-family:Cormorant;font-weight:600;font-size:260px;line-height:.9;color:#0b1024">_ / 5</div>'
   '<div class="title md">Drop your <em>score</em> below.</div>'
   '<div class="body sm">5/5 and you can read a Panchang. Save this for the next family argument about dates.</div></div>'), "cta": "COMMENT"},
]}

# ================================================================== Dec 12 · two clocks
POSTS["2026-12-12_same_tithi_different_city"] = {"end_cta": "LINK IN BIO", "slides": [
 {"glow": "bg-night", "theme": "t-night", "html": (
   '<div class="split" style="z-index:0"><div style="background:linear-gradient(180deg,#050814,#0b1024 70%,#141c48)"></div>'
   '<div style="background:linear-gradient(180deg,#f7c470,#ffae42 60%,#e5812a)"></div></div>'
   '<div style="position:absolute;z-index:2;left:0;width:540px;top:130px;display:flex;justify-content:center">' + clock(10, 9, "10:09 PM", "New Delhi") + '</div>'
   '<div style="position:absolute;z-index:2;right:0;width:540px;top:130px;display:flex;justify-content:center">' + clock(8, 39, "8:39 AM", "California", dark=False) + '</div>'
   '<div style="position:absolute;z-index:2;left:60px;right:60px;top:720px;text-align:center">'
   '<div style="display:inline-block;background:#0e0e0e;border-radius:36px;padding:44px 60px;box-shadow:0 30px 80px rgba(0,0,0,.45)">'
   '<div class="eyebrow" style="color:#ffae42;margin-bottom:22px">Sat 19 Dec · the same moment</div>'
   '<div style="font-family:Cormorant;font-size:90px;line-height:1.02;font-weight:500;color:#F2EAD9">Same tithi.<br>Different <em>day.</em></div></div></div>')},
 {"glow": "glow-right", "html": C(
   '<div class="eyebrow">One moment, two clocks</div>'
   '<div class="title md">Ekadashi begins at the<br><em>same instant</em> everywhere.</div><div class="rule"></div>'
   '<div class="body">On 19 Dec the Moon enters the 11th tithi once: <b>10:09 PM in Delhi</b> is <b>8:39 AM in California</b>. Only the clock reading changes.</div>')},
 {"glow": "bg-dawn", "theme": "t-night", "html": C(
   '<div class="eyebrow">So why a different date?</div>'
   '<div class="title md">Observances follow<br>your <em>local sunrise.</em></div><div class="rule"></div>'
   '<div class="grid2">'
   '<div class="cell" style="background:rgba(5,8,20,.55)"><div class="k">New Delhi</div><div class="v">Sun 20 Dec<small>Ekadashi is running at sunrise on the 20th.</small></div></div>'
   '<div class="cell" style="background:rgba(5,8,20,.55)"><div class="k">California</div><div class="v">Sat 19 Dec<small>It ends 6:44 AM on the 20th, before sunrise.</small></div></div>'
   '</div>', style="top:110px;bottom:420px")},
 {"glow": "glow-center", "html": C(
   '<div class="eyebrow">The same goes for muhurats</div>'
   '<div class="title md">Every window moves<br>with <em>where you are.</em></div>'
   '<div class="cards">'
   '<div class="card"><div class="num gold up">☀</div><div><h3>Sunrise and sunset</h3><p>They set the length of every muhurat in your day.</p></div></div>'
   '<div class="card"><div class="num gold up">◐</div><div><h3>Rahu Kaal, Abhijit</h3><p>Fractions of your daytime, so they shift by city and season.</p></div></div>'
   '<div class="card"><div class="num gold up">☾</div><div><h3>Tithi and nakshatra</h3><p>Same moment worldwide, different local time and date.</p></div></div>'
   '</div>')},
 {"html": feature("Where Mihira comes in", "Timing for <em>your city.</em>",
   'Sacred Timing works from where you are. Describe what you’re planning, choose a date range, and find the supportive windows.', "ss_2.png",
   "No more converting from IST.")},
]}
