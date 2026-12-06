import math
from render import wheel, moon, rings, stars, screen_uri
from posts import C, phone, feature, crescent, orion, q

NIGHT = {"theme": "t-night", "glow": "bg-night"}
PARCH = {"theme": "t-parchment", "glow": "bg-parchment"}
PAPER = {"theme": "t-paper", "glow": "bg-paper"}
SAFF = {"theme": "t-saffron", "glow": "bg-saffron"}
DAWN = {"theme": "t-night", "glow": "bg-dawn"}

SUNDISC = ('<div style="position:absolute;z-index:1;left:240px;top:1060px;width:600px;height:600px;border-radius:50%;'
           'background:radial-gradient(circle,#ffe2a6 0%,#ffae42 35%,rgba(255,174,66,0) 70%)"></div>')


def rows(pairs, kc="#7a4a00", vc="#4a3f33", line="rgba(154,101,0,.22)", kfs=48, vfs=30):
    return "".join(
        f'<div style="display:flex;justify-content:space-between;align-items:baseline;width:100%;border-bottom:1px solid {line};padding:16px 4px;gap:30px">'
        f'<span style="font-family:Cormorant;font-style:italic;font-size:{kfs}px;color:{kc};white-space:nowrap">{a}</span>'
        f'<span style="font-size:{vfs}px;color:{vc};text-align:right">{b}</span></div>' for a, b in pairs)


def cards(items, numstyle="gold up"):
    return '<div class="cards">' + "".join(
        f'<div class="card"><div class="num {numstyle}">{n}</div><div><h3>{h}</h3><p>{p}</p></div></div>' for n, h, p in items) + '</div>'


def paper_card(inner, pad="34px 44px"):
    return (f'<div style="width:100%;background:#fff;border-radius:28px;padding:{pad};box-shadow:0 20px 60px rgba(11,16,36,.12);text-align:left">'
            f'{inner}</div>')


POSTS = {}

# ================================================================== Dec 28 · sankalpa (value, dawn)
POSTS["2026-12-28_sankalpa_2027"] = {"end_cta": "SAVE THIS", "slides": [
 {**DAWN, "motif": stars(70, 28, 0, 560) + SUNDISC, "html": C(
   '<div class="eyebrow">Before you write a resolution</div>'
   '<div class="deva" style="font-size:96px;line-height:1.2;color:#ffe2a6">सङ्कल्प</div>'
   '<div class="title xl">A <em>sankalpa</em><br>for 2027.</div>'
   '<div class="body" style="color:#e9dcc8">Not a wish list. A quiet vow, said in the present tense.</div>',
   style="top:110px;bottom:430px")},
 {**PAPER, "html": C(
   '<div class="eyebrow">Resolution vs sankalpa</div>'
   '<div class="title md">Same new year.<br>Different <em>root.</em></div>'
   + paper_card(
     '<div style="display:grid;grid-template-columns:1fr 1fr;gap:0">'
     '<div style="font-size:22px;letter-spacing:.26em;color:#6d7390;font-weight:600;padding-bottom:14px">RESOLUTION</div>'
     '<div style="font-size:22px;letter-spacing:.26em;color:#c4561f;font-weight:600;padding-bottom:14px">SANKALPA</div>'
     + "".join(f'<div style="font-size:29px;color:#6d7390;padding:18px 20px 18px 0;border-top:1px solid rgba(11,16,36,.1)">{a}</div>'
               f'<div style="font-family:Cormorant;font-size:38px;font-weight:600;color:#0b1024;line-height:1.15;padding:14px 0;border-top:1px solid rgba(11,16,36,.1)">{b}</div>'
               for a, b in [("“I will lose 10 kg.”", "“I care for this body.”"),
                            ("Fixes a flaw", "Grows from a value"),
                            ("A target to hit", "A way to live today"),
                            ("Breaks on a bad day", "Brings you back after one")])
     + '</div>'), style="gap:30px")},
 {**NIGHT, "motif": stars(60, 29), "html": C(
   '<div class="eyebrow">Three parts</div>'
   '<div class="title md">How a sankalpa<br>is <em>made.</em></div>'
   + cards([("1", "Rooted in a value", "Start from what matters to you, not from what is wrong with you."),
            ("2", "Short, present tense", "One sentence you could say in a breath: “I speak gently at home.”"),
            ("3", "Said with intention", "Sit, breathe, say it three times. Many say it at sunrise, hand on heart.")]))},
 {**PAPER, "cta": "SAVE THIS", "html": (
   '<div class="content left" style="gap:30px">'
   '<div class="eyebrow">Fill in yours</div>'
   '<div class="title md" style="text-align:left">My sankalpa<br>for <em>2027.</em></div>'
   + paper_card("".join(
       f'<div style="padding:22px 0;border-bottom:{"2px dashed rgba(11,16,36,.2)" if i < 2 else "none"}">'
       f'<div style="font-size:21px;letter-spacing:.26em;color:#c4561f;font-weight:600;margin-bottom:10px">{k}</div>'
       f'<div style="font-family:Cormorant;font-size:44px;color:#0b1024;font-weight:500">{v}'
       f'<span style="display:inline-block;width:300px;border-bottom:3px solid #0b1024;margin-left:14px"></span></div></div>'
       for i, (k, v) in enumerate([("THE VALUE", "Because I value"), ("THE VOW", "I am someone who"), ("TODAY", "Today that looks like")])))
   + '<div class="body sm" style="text-align:left">Write it once, say it each morning. Share yours in the comments if you like.</div></div>')},
]}

# ================================================================== Dec 28 · sankalpa → Daily (product)
POSTS["2026-12-28_sankalpa_to_daily"] = {"end_cta": "LINK IN BIO", "slides": [
 {"glow": "glow-top", "motif": rings(540, 660, 5, 110, 120), "html": C(
   '<div class="eyebrow">From vow to Monday</div>'
   '<div class="title">Turn your <em>sankalpa</em><br>into three actions.</div><div class="rule"></div>'
   '<div class="body">A vow lives in the day, not the diary. Here is how to give it hands and a clock.</div>')},
 {**PAPER, "html": C(
   '<div class="eyebrow">One value, three actions</div>'
   '<div style="background:#0b1024;color:#F2EAD9;border-radius:26px;padding:28px 40px;width:100%;text-align:center">'
   '<div style="font-size:21px;letter-spacing:.26em;color:#ffae42;font-weight:600">MY SANKALPA</div>'
   '<div style="font-family:Cormorant;font-size:52px;font-style:italic;margin-top:6px">“I stay steady.”</div></div>'
   '<div style="font-size:48px;color:#c4561f;line-height:1">↓</div>'
   + paper_card("".join(
       f'<div style="display:flex;gap:26px;align-items:center;padding:20px 0;border-bottom:{"1px dashed rgba(11,16,36,.15)" if i < 2 else "none"}">'
       f'<div style="width:44px;height:44px;border-radius:12px;border:3px solid #c4561f;flex:none"></div>'
       f'<div style="flex:1"><div style="font-size:21px;letter-spacing:.26em;color:#c4561f;font-weight:600">{a}</div>'
       f'<div style="font-family:Cormorant;font-size:42px;font-weight:600;color:#0b1024;line-height:1.1">{b}</div></div>'
       f'<div style="font-size:26px;color:#4b5270;text-align:right">{c}</div></div>'
       for i, (a, b, c) in enumerate([("BODY", "Ten slow breaths", "On waking"),
                                      ("WORK", "One task, phone away", "Late morning"),
                                      ("RELATIONSHIP", "Listen before replying", "Evening")])), pad="16px 40px"),
   style="gap:22px")},
 {"glow": "glow-right", "html": C(
   '<div class="eyebrow">Why it works</div>'
   '<div class="title md">An action without a time<br>is still a <em>wish.</em></div>'
   + cards([("☀", "Three is enough", "Body, work, people. Three small actions are easier to keep than one big promise."),
            ("◐", "Give each a window", "The Panchang gives the day a shape. Put each action where it fits."),
            ("☾", "Repeat, don’t restart", "Miss a day? The vow is still yours. Begin again tomorrow.")]))},
 {"html": feature("Where Mihira comes in", "Three actions, <em>every morning.</em>",
   'Daily Alignment gives you three focus areas, each with an action and a time window, drawn from your chart.', "ss_1.png",
   "Your vow, in today’s hours.", flip=True)},
]}

# ================================================================== Dec 29 · NRI googling (value, saffron, single)
def search_row(t, bold=""):
    return (f'<div style="display:flex;align-items:center;gap:22px;padding:20px 30px;border-top:1px solid rgba(26,20,16,.08)">'
            f'<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#8a6a3a" stroke-width="2.4"><circle cx="10" cy="10" r="7"/><line x1="15.5" y1="15.5" x2="21" y2="21"/></svg>'
            f'<span style="font-size:32px;color:#2f1c07">{t}<b style="color:#1a1410">{bold}</b></span></div>')

POSTS["2026-12-29_nri_festival_googling"] = {**SAFF, "slides": [
 {"cta": "TAG AN NRI", "html": (
   '<div class="content top" style="top:120px;gap:30px">'
   '<div class="eyebrow">Every festival, abroad</div>'
   '<div class="title md">Things NRIs <em>Google</em><br>at 6 AM.</div>'
   '<div style="width:100%;background:#fffaf2;border-radius:34px;box-shadow:0 30px 80px rgba(120,60,0,.35);overflow:hidden;text-align:left">'
   '<div style="display:flex;align-items:center;gap:22px;padding:26px 30px">'
   '<svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#1a1410" stroke-width="2.4"><circle cx="10" cy="10" r="7"/><line x1="15.5" y1="15.5" x2="21" y2="21"/></svg>'
   '<span style="font-size:36px;color:#a08a6a"><span style="display:inline-block;width:3px;height:36px;background:#c4561f;vertical-align:-6px;margin-right:6px"></span>Search</span></div>'
   '<div style="padding:10px 30px 8px;font-size:20px;letter-spacing:.26em;color:#8a6a3a;font-weight:600;border-top:1px solid rgba(26,20,16,.08)">RECENT SEARCHES</div>'
   + search_row("is today amavasya ", "in london")
   + search_row("diwali muhurat ", "toronto")
   + search_row("ekadashi end time ", "new jersey")
   + search_row("rahu kaal today ", "sydney")
   + search_row("makar sankranti 2027 ", "usa date")
   + '</div>'
   '<div class="title sm" style="margin-top:20px">…and then you <em>call Mummy</em> anyway.</div>'
   '</div>')},
]}

# ================================================================== Dec 29 · IST is not your time (product)
CITIES = [("New Delhi", "7:14 AM", "11:07 – 12:24"), ("London", "8:07 AM", "11:05 – 12:04"),
          ("New York", "7:21 AM", "10:50 – 11:59"), ("San Francisco", "7:26 AM", "11:01 – 12:13"),
          ("Sydney", "5:48 AM", "11:10 – 12:58")]
POSTS["2026-12-29_city_time_sacred_timing"] = {"end_cta": "LINK IN BIO", "slides": [
 {"glow": "glow-center", "motif": rings(540, 640, 5, 110, 120), "html": C(
   '<div class="eyebrow">For everyone outside India</div>'
   '<div class="title xl">IST is not<br><em>your time.</em></div><div class="rule"></div>'
   '<div class="body">Most Panchang timings online are for India. Here is why they don’t transfer to your city.</div>')},
 {**NIGHT, "motif": stars(60, 291), "html": C(
   '<div class="eyebrow">Fri 1 Jan 2027 · one day, five cities</div>'
   '<div class="title sm">Sunrise moves <em>everything.</em></div>'
   '<div style="width:100%">'
   '<div style="display:grid;grid-template-columns:1.3fr 1fr 1.2fr;padding:0 10px 12px;font-size:21px;letter-spacing:.24em;color:#8e93b8;font-weight:600;text-align:left">'
   '<span>CITY</span><span>SUNRISE</span><span>RAHU KAAL</span></div>'
   + "".join(f'<div style="display:grid;grid-template-columns:1.3fr 1fr 1.2fr;align-items:baseline;padding:20px 10px;border-top:1px solid rgba(201,210,255,.16);text-align:left">'
             f'<span style="font-family:Cormorant;font-size:44px;color:#F2EAD9;font-weight:500">{c}</span>'
             f'<span style="font-size:30px;color:#ffe89a">{s}</span><span style="font-size:30px;color:#c9cbe0">{r}</span></div>' for c, s, r in CITIES)
   + '</div><div class="body sm">Local times, approx. Rahu Kaal is an eighth of each city’s own daylight, so even its length changes.</div>',
   style="gap:26px")},
 {**PAPER, "html": C(
   '<div class="eyebrow">Three reasons</div>'
   '<div class="title md">Why your windows<br>are <em>your own.</em></div>'
   + cards([("1", "Your sunrise sets the day", "Every muhurat is measured from local sunrise and sunset."),
            ("2", "A tithi starts once, worldwide", "Saphala Ekadashi begins 2:24 PM IST on 2 Jan: that is 3:54 AM in New York."),
            ("3", "So the date can change", "Observances follow the tithi at your sunrise, which can fall a day apart.")]))},
 {"html": feature("Where Mihira comes in", "Your city’s <em>windows.</em>",
   'Sacred Timing works from your location. Describe what you’re planning, pick a date range, and see the supportive windows.', "ss_2.png",
   "No converting from IST.")},
]}

# ================================================================== Dec 30 · sandhya (value, dawn)
def junction_arc():
    W, base, cx, R = 860, 380, 430, 330
    def pt(f):
        a = math.pi * (1 - f); return cx + R * math.cos(a), base - R * math.sin(a)
    p = [(0, "PRĀTAḤ", "dawn"), (0.5, "MADHYĀHNA", "noon"), (1, "SĀYAM", "dusk")]
    dots = ""
    for f, a, b in p:
        x, y = pt(f)
        ty = y - 58 if f == 0.5 else y + 56
        dots += (f'<circle cx="{x:.0f}" cy="{y:.0f}" r="34" fill="#ffae42" opacity=".18"/><circle cx="{x:.0f}" cy="{y:.0f}" r="14" fill="#ffe2a6"/>'
                 f'<text x="{x:.0f}" y="{ty:.0f}" fill="#ffe89a" font-family="Inter" font-weight="600" font-size="22" letter-spacing="3" text-anchor="middle">{a}</text>'
                 f'<text x="{x:.0f}" y="{ty+32:.0f}" fill="#c9cbe0" font-family="Inter" font-size="22" text-anchor="middle">{b}</text>')
    x1, y1 = pt(0); x2, y2 = pt(1)
    return (f'<svg width="{W}" height="580" viewBox="0 -90 {W} 580"><line x1="0" y1="{base}" x2="{W}" y2="{base}" stroke="#d9b36a" stroke-opacity=".5" stroke-width="2"/>'
            f'<path d="M{x1},{y1} A{R},{R} 0 0 1 {x2},{y2}" fill="none" stroke="#d9b36a" stroke-opacity=".55" stroke-width="2" stroke-dasharray="4 10"/>{dots}</svg>')

POSTS["2026-12-30_sandhya_three_junctions"] = {"end_cta": "COMMENT", "slides": [
 {**DAWN, "motif": stars(60, 30, 0, 520) + SUNDISC, "html": C(
   '<div class="eyebrow">Sandhya</div>'
   '<div class="deva" style="font-size:96px;line-height:1.2;color:#ffe2a6">सन्ध्या</div>'
   '<div class="title xl">The three <em>joins</em><br>of the day.</div>'
   '<div class="body" style="color:#e9dcc8">Dawn, noon and dusk: the moments when one part of the day hands over to the next.</div>',
   style="top:100px;bottom:430px")},
 {**NIGHT, "motif": stars(70, 31), "html": C(
   '<div class="eyebrow">Where they fall</div>'
   f'<div>{junction_arc()}</div>'
   '<div class="body">The tradition treats these joins as times to pause. The Sandhyavandana prayers are said at them: morning, midday and evening.</div>',
   style="gap:30px")},
 {**PAPER, "html": C(
   '<div class="eyebrow">A 2-minute pause for each</div>'
   '<div class="title md">Three small <em>stops.</em></div>'
   + cards([("☀", "Dawn", "Face the light. Three slow breaths. Say one intention for the day."),
            ("◐", "Noon", "Before lunch, sit still for a minute. Notice what the morning took."),
            ("☾", "Dusk", "Light a lamp or step outside. Let the day go. One line of thanks.")]))},
 {**NIGHT, "motif": stars(120, 32) + crescent(540, 1040, 90), "html": C(
   '<div class="eyebrow">Your turn</div>'
   '<div class="title md">Which join can you<br>keep <em>this week?</em></div><div class="rule"></div>'
   '<div class="body sm">Dawn, noon or dusk. Tell us in the comments, and save this for the new year.</div>',
   style="top:110px;bottom:420px")},
]}

# ================================================================== Dec 30 · Daily new-year habit (product, brief)
POSTS["2026-12-30_daily_new_year_habit"] = {"end_cta": "LINK IN BIO", "slides": [
 {"glow": "glow-top", "html": (
   '<div class="content top" style="top:120px;gap:24px"><div class="eyebrow">Make 2027 a daily practice</div>'
   '<div class="title">Not a resolution.<br>A <em>ritual.</em></div></div>'
   '<div style="position:absolute;z-index:2;left:0;right:0;top:520px;height:660px">'
   f'<div style="position:absolute;left:190px;top:70px">{phone("ss_6.png", 260, -7)}</div>'
   f'<div style="position:absolute;right:190px;top:20px">{phone("ss_1.png", 280, 6)}</div></div>'), "cta": "SWIPE &nbsp;→"},
 {**PAPER, "html": (
   '<div class="content left" style="gap:34px">'
   '<div class="eyebrow">The habit, in three steps</div>'
   '<div class="title md" style="text-align:left">Three minutes.<br><em>Every</em> morning.</div>'
   + "".join(f'<div style="display:flex;gap:36px;align-items:center;width:100%;border-top:1px solid rgba(11,16,36,.12);padding-top:22px">'
             f'<div style="font-family:Cormorant;font-weight:600;font-size:120px;line-height:.8;color:#c4561f;width:90px">{n}</div>'
             f'<div><div style="font-family:Cormorant;font-size:50px;font-weight:600;color:#0b1024">{a}</div>'
             f'<div style="font-size:29px;color:#4b5270;line-height:1.4">{b}</div></div></div>'
             for n, a, b in [("1", "Read", "One verse from the Gita, slowly."),
                             ("2", "Reflect", "One honest line about what it means today."),
                             ("3", "Act", "Three focus areas, each with an action and a time.")])
   + '</div>')},
 {**DAWN, "motif": stars(50, 301, 0, 500), "html": C(
   '<div class="eyebrow">The arithmetic</div>'
   '<div class="big gold" style="font-style:normal">365</div>'
   '<div class="title sm">mornings beat<br>one <em>big promise.</em></div>'
   '<div class="body" style="color:#e9dcc8">A resolution is made once and tested daily. A ritual is made daily, so it keeps getting stronger.</div>',
   style="top:120px;bottom:420px")},
 {"html": feature("Where Mihira comes in", "Start with <em>tomorrow</em> morning.",
   'Daily Alignment opens with a verse and a Reflect prompt, then three focus areas with an action and a time window, drawn from your chart.', "ss_1.png",
   "One reading. Three actions. Every day.", flip=True)},
]}

# ================================================================== Dec 31 · Kabir (value, parch)
POSTS["2026-12-31_kabir_doha"] = {**PARCH, "end_cta": "COMMENT", "slides": [
 {"motif": rings(540, 480, 4, 120, 150), "html": C(
   '<div class="deva" style="font-size:118px;line-height:1.2;font-weight:500">काल करे सो आज</div>'
   '<div class="eyebrow">Kabir on time · New Year’s Eve</div>'
   '<div class="title md">Why wait for<br><em>tomorrow?</em></div>'
   '<div class="body sm">More than five centuries old, and still the best advice for 31 December.</div>')},
 {"html": C(
   '<div class="eyebrow">The doha</div>'
   '<div class="deva" style="font-size:52px">काल करे सो आज कर, आज करे सो अब ।<br>पल में परलय होएगी, बहुरि करेगा कब ॥</div>'
   '<div class="translit">kāl kare so āj kar, āj kare so ab<br>pal mẽ paralay hoegī, bahuri karegā kab</div>'
   '<div style="width:100%;border-top:1px solid rgba(154,101,0,.3);border-bottom:1px solid rgba(154,101,0,.3);padding:36px 10px">'
   '<div class="eyebrow" style="margin-bottom:16px">Meaning</div>'
   '<div class="quote" style="font-style:italic;font-size:46px">What you’d do tomorrow, do today. What you’d do today, do now. Everything can change in a moment: then when will you do it?</div></div>'
   '<div class="cite">Sant Kabir · 15th century</div>', style="gap:28px")},
 {"html": C(
   '<div class="eyebrow" style="margin-bottom:14px">Word by word</div>'
   + rows([("kāl", "tomorrow (also: time)"), ("āj", "today"), ("ab", "now"), ("pal", "a moment"),
           ("paralay", "dissolution, the end of things"), ("bahuri", "then, afterwards"), ("kab", "when?")]),
   style="gap:4px")},
 {"html": C(
   '<div class="eyebrow">What it is not saying</div>'
   '<div class="title md">Not “rush.”<br><em>Don’t postpone.</em></div>'
   + cards([("i", "It isn’t panic", "Kabir isn’t asking you to do everything. He’s asking about the one thing you keep delaying."),
            ("ii", "Name it", "The call, the apology, the first page. Usually you already know."),
            ("iii", "Do two minutes tonight", "Not in January. Start it before midnight, however small.")]))},
 {"motif": rings(540, 640, 4, 130, 140), "html": C(
   '<div class="eyebrow">Before midnight</div>'
   '<div class="title">What will you do <em>now</em>,<br>not in 2027?</div>'
   '<div class="body sm">Write it in the comments. Saying it out loud is the first step.</div>')},
]}

# ================================================================== Dec 31 · Mihira in one minute (product)
def fcard(name, img, do, get):
    return (f'<div style="flex:1;background:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,.02));border:1px solid rgba(255,232,154,.16);'
            f'border-radius:28px;padding:24px 22px;display:flex;flex-direction:column;align-items:center;gap:18px;text-align:center">'
            f'{phone(img, 200)}'
            f'<div style="font-family:Cormorant;font-size:44px;font-weight:600;color:#F2EAD9;line-height:1">{name}</div>'
            f'<div style="font-size:19px;letter-spacing:.24em;color:#ffae42;font-weight:600">YOU DO</div>'
            f'<div style="font-size:24px;color:#cfc3b1;line-height:1.35;margin-top:-8px">{do}</div>'
            f'<div style="font-size:19px;letter-spacing:.24em;color:#ffae42;font-weight:600">YOU GET</div>'
            f'<div style="font-size:24px;color:#cfc3b1;line-height:1.35;margin-top:-8px">{get}</div></div>')

POSTS["2026-12-31_mihira_in_one_minute"] = {"end_cta": "LINK IN BIO", "slides": [
 {"glow": "glow-top", "html": (
   '<div class="content top" style="top:120px;gap:24px"><div class="eyebrow">Mihira in one minute</div>'
   '<div class="title">Ancient wisdom,<br><em>timed to your chart.</em></div></div>'
   '<div style="position:absolute;z-index:2;left:0;right:0;top:470px;display:flex;justify-content:center;gap:30px">'
   + phone("ss_1.png", 290) + phone("ss_2.png", 290) + phone("ss_5.png", 290) + '</div>'), "cta": "SWIPE &nbsp;→"},
 {"glow": "glow-center", "html": (
   '<div class="content top" style="top:110px;gap:30px;left:60px;right:60px">'
   '<div class="eyebrow">Three tabs, three jobs</div>'
   '<div style="display:flex;gap:22px;width:100%;align-items:stretch">'
   + fcard("Daily", "ss_1.png", "Open it each morning.", "A verse, a reflection and three actions with times.")
   + fcard("Sacred Timing", "ss_2.png", "Describe a plan, pick dates.", "The most supportive windows for your city.")
   + fcard("Guidance", "ss_5.png", "Bring a life question.", "An answer from the texts, cited, ending in a practice.")
   + '</div></div>')},
 {**DAWN, "motif": stars(50, 311, 0, 480), "html": C(
   '<div class="eyebrow">Built on</div>'
   '<div class="title md">Three old<br><em>foundations.</em></div>'
   '<div class="grid2" style="grid-template-columns:1fr 1fr 1fr">'
   '<div class="cell" style="background:rgba(5,8,20,.55)"><div class="k">Time</div><div class="v" style="font-size:38px">The Panchang<small>tithi, nakshatra and the windows of your day</small></div></div>'
   '<div class="cell" style="background:rgba(5,8,20,.55)"><div class="k">You</div><div class="v" style="font-size:38px">Your Vedic chart<small>from your birth date, time and place</small></div></div>'
   '<div class="cell" style="background:rgba(5,8,20,.55)"><div class="k">Wisdom</div><div class="v" style="font-size:38px">Sacred texts<small>starting with the Bhagavad Gita</small></div></div>'
   '</div>', style="top:110px;bottom:420px")},
 {"glow": "glow-center", "motif": wheel(1000, 540, 640), "html": C(
   '<div class="eyebrow">Your year, starting tomorrow</div>'
   '<div class="title">One morning<br><em>at a time.</em></div><div class="rule"></div>'
   '<div class="body">Every reading in Mihira ends in something you can do today.</div>'
   '<div class="serif-i">Link in bio.</div>')},
]}

# ================================================================== Jan 1 · this or that (value, paper)
def pair(n, a, b):
    return (f'<div style="width:100%;display:grid;grid-template-columns:1fr 90px 1fr;align-items:stretch">'
            f'<div style="background:#fff;border-radius:24px 0 0 24px;padding:44px 28px;box-shadow:0 14px 40px rgba(11,16,36,.08)">'
            f'<div style="font-size:21px;letter-spacing:.26em;color:#c4561f;font-weight:600">{n}A</div>'
            f'<div style="font-family:Cormorant;font-size:52px;font-weight:600;color:#0b1024;line-height:1.1;margin-top:6px">{a}</div></div>'
            f'<div style="background:#0b1024;color:#ffae42;display:flex;align-items:center;justify-content:center;font-family:Cormorant;font-style:italic;font-size:40px">or</div>'
            f'<div style="background:#fff;border-radius:0 24px 24px 0;padding:44px 28px;box-shadow:0 14px 40px rgba(11,16,36,.08);text-align:right">'
            f'<div style="font-size:21px;letter-spacing:.26em;color:#c4561f;font-weight:600">{n}B</div>'
            f'<div style="font-family:Cormorant;font-size:52px;font-weight:600;color:#0b1024;line-height:1.1;margin-top:6px">{b}</div></div></div>')

POSTS["2027-01-01_this_or_that_practice"] = {**PAPER, "end_cta": "COMMENT", "slides": [
 {"html": (
   '<div style="position:absolute;z-index:1;right:-40px;top:20px;font-family:Cormorant;font-weight:600;font-size:520px;line-height:1;color:#c4561f;opacity:.1">2027</div>'
   '<div class="content left" style="gap:30px">'
   '<div class="eyebrow">This or that · 5 pairs</div>'
   '<div class="title xl" style="text-align:left">Pick your<br><em>practice</em><br>for 2027.</div>'
   '<div class="body" style="text-align:left">Choose one from each pair. Then comment your five letters, like <b>A B A A B</b>.</div></div>')},
 {"html": C('<div class="eyebrow">Pairs 1 – 3</div>'
   + pair(1, "Brahma Muhurta", "Sunset sandhya") + pair(2, "Japa", "Tratak") + pair(3, "Gita", "Upanishads"), style="gap:30px")},
 {"html": C('<div class="eyebrow">Pairs 4 – 5</div>'
   + pair(4, "Ekadashi fast", "A day of silence") + pair(5, "Morning journal", "Evening lamp")
   + '<div class="serif-i" style="color:#0b1024">No wrong answers. Only the one you’ll keep.</div>', style="gap:30px")},
 {"theme": "t-night", "glow": "bg-night", "motif": stars(110, 101), "html": C(
   '<div class="eyebrow">Your turn</div>'
   '<div style="font-family:Cormorant;font-weight:600;font-size:170px;line-height:1;color:#ffe89a;letter-spacing:.08em">_ _ _ _ _</div>'
   '<div class="title md">Drop your <em>five letters</em> below.</div>'
   '<div class="body sm">Then tag the friend you’d do the practice with.</div>')},
]}

# ================================================================== Jan 1 · first morning (product)
POSTS["2027-01-01_first_morning_2027"] = {"end_cta": "LINK IN BIO", "slides": [
 {**DAWN, "motif": stars(60, 271, 0, 520) + SUNDISC, "html": C(
   '<div class="eyebrow">Fri 1 January 2027</div>'
   '<div class="title xl">Your first <em>morning</em> of 2027.</div>'
   '<div class="body" style="color:#e9dcc8">No grand resolution needed today. Just a gentle start, timed to your sunrise.</div>',
   style="top:120px;bottom:440px")},
 {**PAPER, "html": (
   '<div class="content left" style="gap:30px">'
   '<div class="eyebrow">A gentle start</div>'
   '<div class="title md" style="text-align:left">Before you open<br>the <em>group chats.</em></div>'
   + paper_card("".join(
       f'<div style="display:flex;gap:26px;align-items:center;padding:22px 0;border-bottom:{"1px dashed rgba(11,16,36,.15)" if i < 3 else "none"}">'
       f'<div style="width:44px;height:44px;border-radius:12px;border:3px solid #c4561f;flex:none"></div>'
       f'<div style="font-family:Cormorant;font-size:42px;font-weight:600;color:#0b1024;line-height:1.1;flex:1">{a}</div>'
       f'<div style="font-size:25px;color:#4b5270;text-align:right">{b}</div></div>'
       for i, (a, b) in enumerate([("Water, then daylight", "2 min"), ("One verse, read slowly", "1 min"),
                                   ("One line: what it asks of you", "1 min"), ("Three actions, three times", "1 min")])), pad="14px 40px")
   + '<div class="body sm" style="text-align:left">New Delhi’s sunrise today is 7:14 AM. Yours depends on your city.</div></div>')},
 {**PARCH, "html": C(
   '<div class="eyebrow">A verse for the year</div>'
   '<div class="deva" style="font-size:42px">उद्धरेदात्मनाऽऽत्मानं नात्मानमवसादयेत् ।<br>आत्मैव ह्यात्मनो बन्धुरात्मैव रिपुरात्मनः ॥</div>'
   '<div style="width:100%;border-top:1px solid rgba(154,101,0,.3);border-bottom:1px solid rgba(154,101,0,.3);padding:36px 10px">'
   '<div class="quote" style="font-style:italic;font-size:48px">“A man should uplift himself by his own self, so let him not weaken this self. For this self is the friend of oneself, and this self is the enemy of oneself.”</div></div>'
   '<div class="cite" style="font-size:20px;letter-spacing:.2em">Bhagavad Gita 6.5 · Tr. Swami Swarupananda, 1909</div>')},
 {"glow": "glow-top", "html": (
   '<div class="content top" style="top:120px;gap:22px"><div class="eyebrow">Where Mihira comes in</div>'
   '<div class="title md">Begin the year<br>with <em>Daily.</em></div>'
   '<div class="body sm" style="max-width:780px">A verse, a Reflect prompt and three focus areas, each with an action and a time window.</div></div>'
   '<div style="position:absolute;z-index:2;left:0;right:0;top:560px;height:620px">'
   f'<div style="position:absolute;left:210px;top:50px">{phone("ss_6.png", 250, -6)}</div>'
   f'<div style="position:absolute;right:210px;top:10px">{phone("ss_1.png", 260, 5)}</div></div>')},
]}

# ================================================================== Jan 2 · Saphala Ekadashi (value, night)
POSTS["2027-01-02_saphala_ekadashi"] = {**NIGHT, "end_cta": "SAVE THIS", "slides": [
 {"motif": stars(110, 21) + crescent(540, 330, 150), "html": C(
   '<div class="eyebrow">Tomorrow · Sun 3 Jan in India</div>'
   '<div class="title xl"><em>Saphala</em><br>Ekadashi.</div><div class="rule"></div>'
   '<div class="body">Saphala means “fruitful”. The first Ekadashi of 2027.</div>',
   style="top:540px")},
 {"motif": stars(70, 22) + rings(540, 640), "html": C(
   '<div class="eyebrow">The story</div>'
   '<div class="title sm">A night under<br>a <em>peepal tree.</em></div><div class="rule"></div>'
   '<div class="body">Lumpaka, a king’s son, is exiled for his ways. One winter night he lies cold and hungry under a peepal tree, unable to eat or sleep. Without meaning to, he has fasted and kept vigil on Ekadashi. At dawn he offers fallen fruits to Vishnu, and his life turns.</div>'
   '<div class="cite" style="color:#8e93b8">As the story is told in tradition</div>')},
 {"motif": stars(60, 23), "html": C(
   '<div class="eyebrow">How people keep it</div>'
   '<div class="title md">Three simple parts.</div>'
   + cards([("1", "Set grains aside", "Many skip rice, wheat and beans. Some fast fully; others take fruit, milk or nuts."),
            ("2", "Keep a little vigil", "Japa, a lamp, a few Gita verses before sleep. Fruit is a fitting offering."),
            ("3", "Break it on Dwadashi", "Monday morning after sunrise, within your city’s parana window.")]))},
 {"motif": stars(100, 24) + crescent(540, 1060, 90), "html": C(
   '<div class="eyebrow">Times · New Delhi</div>'
   '<div class="grid2">'
   '<div class="cell"><div class="k">Ekadashi begins</div><div class="v">2:24 PM<small>Sat 2 Jan</small></div></div>'
   '<div class="cell"><div class="k">Ekadashi ends</div><div class="v">4:08 PM<small>Sun 3 Jan</small></div></div>'
   '<div class="cell"><div class="k">Observed</div><div class="v">Sun 3 Jan<small>Ekadashi at sunrise</small></div></div>'
   '<div class="cell"><div class="k">Parana</div><div class="v">Mon 4 Jan<small>morning, after sunrise</small></div></div>'
   '</div>'
   '<div class="body sm">Outside India the date can shift by a day, so check your city. Pregnant, unwell or on medication? Talk to your doctor before fasting.</div>',
   style="top:110px;bottom:380px")},
]}

# ================================================================== Jan 2 · Guidance new year (product, brief)
def qa(n, qtext, src, verse, practice):
    return C(
        f'<div class="eyebrow">Question {n} · the shape of an answer</div>'
        f'<div class="bubble me" style="font-size:38px">{qtext}</div>'
        f'<div class="card" style="width:100%"><div class="num gold up" style="font-size:40px;min-width:40px">✦</div><div>'
        f'<h3 style="font-size:24px;letter-spacing:.24em;font-family:Inter;color:#ffae42;font-weight:600">FROM THE TEXTS · {src}</h3>'
        f'<p style="font-family:Cormorant;font-style:italic;font-size:36px;color:#F2EAD9;line-height:1.25">{verse}</p></div></div>'
        f'<div class="card" style="width:100%"><div class="num gold up" style="font-size:40px;min-width:40px">→</div><div>'
        f'<h3 style="font-size:24px;letter-spacing:.24em;font-family:Inter;color:#ffae42;font-weight:600">A PRACTICE FOR TODAY</h3>'
        f'<p style="font-size:30px">{practice}</p></div></div>', style="gap:28px")

POSTS["2027-01-02_guidance_new_year"] = {"end_cta": "LINK IN BIO", "slides": [
 {"glow": "glow-center", "motif": rings(540, 640, 5, 110, 120), "html": C(
   '<div class="eyebrow">Guidance</div>'
   '<div class="title">Bring <em>one question</em><br>into the new year.</div><div class="rule"></div>'
   '<div class="body">Three questions people carry into January, and the shape a grounded answer takes: a verse, its meaning, one practice.</div>')},
 {"glow": "glow-top", "html": qa(1, "What am I actually meant to do with my life?", "GITA 18.47",
   "“Better is one’s own Dharma, though imperfect, than the Dharma of another well-performed.”",
   "Write down the work you would keep doing even if no one praised it.")},
 {"glow": "glow-right", "html": qa(2, "How do I stop dreading work every Monday?", "GITA 2.47",
   "“Thy right is to work only; but never to the fruits thereof.”",
   "Name the one task this week that is fully in your hands. Do it first.")},
 {"glow": "glow-top", "html": qa(3, "How do I stop fearing everything that could go wrong?", "GITA 2.56",
   "“He whose mind is not shaken by adversity… free from affection, fear, and wrath, is indeed the Muni of steady wisdom.”",
   "When a fear comes, say what you would do if it happened. Then return to today.")},
 {"html": feature("Where Mihira comes in", "Ask the question <em>you</em> carry.",
   'Guidance answers from the sacred texts, cites its sources, explains them plainly, and ends with one practice for today.', "ss_5.png",
   "Purpose, work, fear, grief.")},
]}

# ================================================================== Jan 3 · Vimshottari dasha (value)
DASHA = [("Ketu", 7, "#8e93b8"), ("Shukra", 20, "#f4c2d4"), ("Surya", 6, "#ffae42"), ("Chandra", 10, "#e6e9ff"),
         ("Mangala", 7, "#e0694a"), ("Rahu", 18, "#6f7bd6"), ("Guru", 16, "#ffd27a"), ("Shani", 19, "#4b5270"), ("Budha", 17, "#7fc29b")]

def dasha_bar():
    total = 120; W = 888
    segs = "".join(f'<div style="width:{W*y/total:.1f}px;height:84px;background:{c};{"border-radius:16px 0 0 16px;" if i==0 else ""}{"border-radius:0 16px 16px 0;" if i==8 else ""}"></div>'
                   for i, (n, y, c) in enumerate(DASHA))
    legend = "".join(f'<div style="display:flex;align-items:center;gap:14px;padding:12px 0;border-bottom:1px solid rgba(11,16,36,.1)">'
                     f'<span style="width:26px;height:26px;border-radius:7px;background:{c};flex:none;border:1px solid rgba(11,16,36,.15)"></span>'
                     f'<span style="font-family:Cormorant;font-size:40px;font-weight:600;color:#0b1024;flex:1">{n}</span>'
                     f'<span style="font-size:28px;color:#4b5270">{y} yrs</span></div>' for n, y, c in DASHA)
    return (f'<div style="display:flex;width:{W}px;border-radius:16px;overflow:hidden">{segs}</div>'
            f'<div style="display:grid;grid-template-columns:1fr 1fr;column-gap:60px;width:100%;text-align:left">{legend}</div>')

POSTS["2027-01-03_vimshottari_dasha"] = {"end_cta": "COMMENT", "slides": [
 {**NIGHT, "motif": stars(120, 31) + rings(540, 640, 5, 100, 120), "html": C(
   '<div class="eyebrow">Vedic astrology basics</div>'
   '<div class="deva" style="font-size:64px;color:#ffe2a6">विंशोत्तरी दशा</div>'
   '<div class="title xl"><em>Dasha</em>,<br>in plain words.</div><div class="rule"></div>'
   '<div class="body">The planetary periods of a life: nine chapters, 120 years in one full cycle.</div>')},
 {**PAPER, "html": C(
   '<div class="eyebrow">The 120-year cycle</div>'
   '<div class="title sm">Nine periods, <em>always in this order.</em></div>'
   + dasha_bar(), style="gap:26px")},
 {**NIGHT, "motif": stars(70, 32), "html": C(
   '<div class="eyebrow">Where yours begins</div>'
   '<div class="title md">Your first dasha comes<br>from the <em>Moon.</em></div>'
   + cards([("1", "Find your birth nakshatra", "The nakshatra the Moon was in when you were born."),
            ("2", "Find its lord", "27 nakshatras, 9 lords, three each. Ashwini, Magha and Mula belong to Ketu."),
            ("3", "That is where you start", "How much of it remains depends on how far the Moon had travelled through that nakshatra.")]))},
 {**PAPER, "html": C(
   '<div class="eyebrow">What a dasha is for</div>'
   '<div class="title md">Themes, <em>not fate.</em></div>'
   + cards([("i", "A season’s colour", "A Shani period is often read as a time of discipline and long work; a Guru period, of learning and teachers."),
            ("ii", "Read with the whole chart", "A dasha means little on its own. Its planet’s place in your chart shapes it."),
            ("iii", "A guide to effort", "Use it to choose where to put your effort, not to wait for things to happen.")]))},
 {**NIGHT, "motif": stars(120, 33) + crescent(540, 1060, 90), "html": C(
   '<div class="eyebrow">Your turn</div>'
   '<div class="title md">Which dasha are<br>you <em>in right now?</em></div><div class="rule"></div>'
   '<div class="body sm">Tell us in the comments. Save this so the order is always to hand.</div>',
   style="top:110px;bottom:420px")},
]}

# ================================================================== Jan 3 · fast day = planning day (product)
DATES = [("Sun 3 Jan", "Saphala Ekadashi", "a fast day for many"), ("Mon 4 Jan", "Som Pradosh", "Shiva at dusk"),
         ("Thu 7 Jan", "Amavasya", "new moon; many avoid new starts"), ("Fri 15 Jan", "Makar Sankranti", "Kharmas ends; new beginnings resume")]
POSTS["2027-01-03_ekadashi_week_plan"] = {"end_cta": "LINK IN BIO", "slides": [
 {**NIGHT, "motif": stars(100, 41) + crescent(860, 260, 110), "html": C(
   '<div class="eyebrow">Plan your January</div>'
   '<div class="title xl">A fast day is a <em>planning day.</em></div><div class="rule"></div>'
   '<div class="body">The sacred calendar is easier to keep when it is already in your diary.</div>')},
 {**PAPER, "html": C(
   '<div class="eyebrow">The next two weeks · New Delhi</div>'
   + "".join(f'<div style="display:flex;gap:30px;align-items:center;width:100%;background:#fff;border-radius:24px;padding:24px 32px;box-shadow:0 14px 40px rgba(11,16,36,.08);text-align:left">'
             f'<div style="width:210px;flex:none;white-space:nowrap;font-family:Cormorant;font-size:42px;font-weight:600;color:#c4561f;line-height:1">{d}</div>'
             f'<div><div style="font-family:Cormorant;font-size:44px;font-weight:600;color:#0b1024;line-height:1.1">{n}</div>'
             f'<div style="font-size:27px;color:#4b5270">{s}</div></div></div>' for d, n, s in DATES)
   + '<div class="body sm">Dates can shift by a day outside India. Check your city.</div>', style="gap:22px")},
 {"glow": "glow-right", "html": C(
   '<div class="eyebrow">How people plan around them</div>'
   '<div class="title md">Give the calendar<br><em>room.</em></div>'
   + cards([("1", "Lighten fast days", "Keep heavy meetings and hard workouts off Ekadashi if you are fasting."),
            ("2", "Keep big starts off Amavasya", "Many families hold launches and signings for the bright half."),
            ("3", "Book after 15 Jan", "With Kharmas ending, put the big beginnings in the weeks after Makar Sankranti.")]))},
 {"html": feature("Where Mihira comes in", "Plan <em>around</em> the calendar.",
   'Describe what you’re planning in Sacred Timing, choose the weeks ahead, and it scans for the most supportive windows from where you are.', "ss_2.png",
   "Your diary, with the Panchang in it.")},
]}

# ================================================================== Jan 4 · Uttarayana (value, dawn)
def sunrise_points():
    W, base = 880, 330
    pts = [(160, "21 DEC", "southernmost sunrise", "#ffae42"), (440, "EQUINOX", "due east", "#ffe2a6"), (720, "21 JUN", "northernmost", "#ffe2a6")]
    s = ""
    for x, a, b, c in pts:
        s += (f'<circle cx="{x}" cy="{base}" r="40" fill="{c}" opacity=".18"/><circle cx="{x}" cy="{base}" r="20" fill="{c}"/>'
              f'<text x="{x}" y="{base+70}" fill="#ffe89a" font-family="Inter" font-weight="600" font-size="22" letter-spacing="3" text-anchor="middle">{a}</text>'
              f'<text x="{x}" y="{base+102}" fill="#c9cbe0" font-family="Inter" font-size="22" text-anchor="middle">{b}</text>')
    return (f'<svg width="{W}" height="460" viewBox="0 0 {W} 460">'
            f'<line x1="0" y1="{base}" x2="{W}" y2="{base}" stroke="#d9b36a" stroke-opacity=".5" stroke-width="2"/>'
            f'<path d="M190,220 Q440,120 690,220" fill="none" stroke="#ffae42" stroke-width="4" stroke-dasharray="2 12" stroke-linecap="round"/>'
            f'<path d="M680,206 L700,224 L674,230" fill="none" stroke="#ffae42" stroke-width="4" stroke-linecap="round"/>'
            f'<text x="440" y="112" fill="#ffae42" font-family="Inter" font-weight="600" font-size="22" letter-spacing="3" text-anchor="middle">UTTARAYANA: SUNRISE MOVES NORTH</text>'
            f'{s}</svg>')

POSTS["2027-01-04_uttarayana_explained"] = {"end_cta": "SAVE THIS", "slides": [
 {**DAWN, "motif": stars(60, 44, 0, 520) + SUNDISC, "html": C(
   '<div class="eyebrow">Uttarayana</div>'
   '<div class="deva" style="font-size:96px;line-height:1.2;color:#ffe2a6">उत्तरायण</div>'
   '<div class="title xl">The Sun turns <em>north.</em></div>'
   '<div class="body" style="color:#e9dcc8">Six months the tradition calls the bright path. Here is what it means, and why there are two dates.</div>',
   style="top:100px;bottom:430px")},
 {**NIGHT, "motif": stars(70, 45), "html": C(
   '<div class="eyebrow">Watch the horizon</div>'
   f'<div>{sunrise_points()}</div>'
   '<div class="body">After the winter solstice the Sun rises a little further north each morning, until June. <b>Uttara</b> means north, <b>ayana</b> means path.</div>',
   style="gap:24px")},
 {**PAPER, "html": C(
   '<div class="eyebrow">Two dates, one idea</div>'
   '<div class="title md">Astronomy and the<br><em>calendar</em> part ways.</div>'
   '<div class="grid2">'
   '<div class="cell"><div class="k">Astronomy</div><div class="v">Mon 21 Dec 2026<small>The winter solstice: the Sun’s turn north.</small></div></div>'
   '<div class="cell"><div class="k">Tradition</div><div class="v">Fri 15 Jan 2027<small>Makar Sankranti: the Sun enters sidereal Makara.</small></div></div>'
   '</div>'
   '<div class="body sm">The Vedic calendar uses the sidereal zodiac, so its marker now falls about 24 days after the solstice. This year the Sun enters Makara at 9:10 PM IST on 14 Jan, after sunset, so Sankranti is kept on the 15th.</div>')},
 {**PARCH, "html": C(
   '<div class="eyebrow">Why it mattered to Bhishma</div>'
   '<div class="title sm">He waited on a bed of arrows<br>for <em>the northern path.</em></div>'
   '<div class="body sm">In the Mahabharata, the wounded Bhishma chose to wait for Uttarayana before leaving his body. The Gita names this path:</div>'
   '<div style="width:100%;border-top:1px solid rgba(154,101,0,.3);border-bottom:1px solid rgba(154,101,0,.3);padding:30px 10px">'
   '<div class="quote" style="font-style:italic;font-size:44px">“Fire, flame, day-time, the bright fortnight, the six months of the Northern passage of the sun, taking this path, the knowers of Brahman go to Brahman.”</div></div>'
   '<div class="cite" style="font-size:20px;letter-spacing:.2em">Bhagavad Gita 8.24 · Tr. Swami Swarupananda, 1909</div>', style="gap:26px")},
 {**DAWN, "motif": stars(60, 46, 0, 520) + SUNDISC, "html": C(
   '<div class="eyebrow">Mark your calendar</div>'
   '<div class="title md">Fri 15 Jan:<br>the <em>bright path</em> begins.</div>'
   '<div class="body" style="color:#e9dcc8">Kharmas ends, kites go up, and new beginnings resume. Save this for the day.</div>',
   style="top:120px;bottom:440px")},
]}

# ================================================================== Jan 4 · muhurat after Kharmas (product)
POSTS["2027-01-04_muhurat_after_kharmas"] = {"end_cta": "LINK IN BIO", "slides": [
 {"glow": "glow-top", "motif": rings(540, 660, 5, 110, 120), "html": C(
   '<div class="eyebrow">Kharmas ends Fri 15 Jan</div>'
   '<div class="title">Planning something<br><em>big</em> after 15 Jan?</div><div class="rule"></div>'
   '<div class="body">A wedding, a griha pravesh, a launch. The weeks after Kharmas fill fast. Start choosing now.</div>')},
 {**PAPER, "html": (
   '<div class="content left" style="gap:30px">'
   '<div class="eyebrow">Prepare this week</div>'
   '<div class="title md" style="text-align:left">Five steps<br>before you <em>book.</em></div>'
   + paper_card("".join(
       f'<div style="display:flex;gap:26px;align-items:center;padding:18px 0;border-bottom:{"1px dashed rgba(11,16,36,.15)" if i < 4 else "none"}">'
       f'<div style="font-family:Cormorant;font-size:54px;font-weight:600;color:#c4561f;width:40px;line-height:1">{i+1}</div>'
       f'<div><div style="font-family:Cormorant;font-size:40px;font-weight:600;color:#0b1024;line-height:1.1">{a}</div>'
       f'<div style="font-size:25px;color:#4b5270">{b}</div></div></div>'
       for i, (a, b) in enumerate([("Name the event", "What exactly is beginning?"), ("List who must be there", "Their dates come first."),
                                   ("Pick a date range", "Two to four weeks after 15 Jan."), ("Shortlist two or three windows", "Weekday, tithi, nakshatra, time."),
                                   ("Then book", "Venue, priest, travel.")])), pad="10px 40px")
   + '</div>')},
 {**DAWN, "motif": stars(50, 47, 0, 480), "html": C(
   '<div class="eyebrow">What a muhurat weighs</div>'
   '<div class="title md">Four things,<br><em>in plain words.</em></div>'
   '<div class="grid2">'
   '<div class="cell" style="background:rgba(5,8,20,.55)"><div class="k">Tithi</div><div class="v" style="font-size:38px">The lunar day<small>many avoid Amavasya and Rikta tithis</small></div></div>'
   '<div class="cell" style="background:rgba(5,8,20,.55)"><div class="k">Nakshatra</div><div class="v" style="font-size:38px">The Moon’s star<small>some suit beginnings better</small></div></div>'
   '<div class="cell" style="background:rgba(5,8,20,.55)"><div class="k">Vara</div><div class="v" style="font-size:38px">The weekday<small>each has a planetary lord</small></div></div>'
   '<div class="cell" style="background:rgba(5,8,20,.55)"><div class="k">Time</div><div class="v" style="font-size:38px">The hour<small>lagna, and away from Rahu Kaal</small></div></div>'
   '</div>', style="top:110px;bottom:420px")},
 {"html": feature("Where Mihira comes in", "Scan the range <em>now.</em>",
   'Describe what you’re planning in Sacred Timing, choose the weeks after 15 Jan, and see the most supportive windows for your city.', "ss_2.png",
   "Book before the dates fill up.", flip=True)},
]}
