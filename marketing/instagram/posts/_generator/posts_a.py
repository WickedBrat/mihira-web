"""Batch A: Dec 5–13 2026 (11 posts)."""
import math
from posts import C, phone, feature, crescent, clock, day_arc, orion, q
from render import wheel, moon, rings, stars, screen_uri

NIGHT = {"theme": "t-night", "glow": "bg-night"}
PARCH = {"theme": "t-parchment", "glow": "bg-parchment"}
PAPER = {"theme": "t-paper", "glow": "bg-paper"}
DAWN = {"theme": "t-night", "glow": "bg-dawn"}


def cards(items, num_cls="num gold up"):
    return '<div class="cards">' + "".join(
        f'<div class="card"><div class="{num_cls}">{n}</div><div><h3>{h}</h3><p>{p}</p></div></div>'
        for n, h, p in items) + '</div>'


def moon_phase(k, waxing=True, r=56, lit="#ffe2a6", dark="rgba(255,255,255,.07)", stroke="rgba(201,210,255,.35)"):
    """k = illuminated fraction 0..1."""
    s = 2 * r + 4
    c = r + 2
    if k <= 0.001:
        body = ""
    elif k >= 0.999:
        body = f'<circle cx="{c}" cy="{c}" r="{r}" fill="{lit}"/>'
    else:
        rx = abs(1 - 2 * k) * r
        sweep_t = 0 if k < 0.5 else 1
        path = (f'M{c},{c-r} A{r},{r} 0 0 1 {c},{c+r} A{rx:.1f},{r} 0 0 {sweep_t} {c},{c-r} Z')
        tr = "" if waxing else f' transform="translate({2*c},0) scale(-1,1)"'
        body = f'<path d="{path}" fill="{lit}"{tr}/>'
    return (f'<svg width="{s}" height="{s}"><circle cx="{c}" cy="{c}" r="{r}" fill="{dark}" stroke="{stroke}" stroke-width="2"/>'
            f'{body}</svg>')


def rows(items, kcol="#ffe89a", vcol="#F2EAD9", line="rgba(201,210,255,.18)", vsize=44, pad=22):
    return '<div style="width:100%;display:flex;flex-direction:column">' + "".join(
        f'<div style="display:flex;justify-content:space-between;align-items:baseline;gap:30px;padding:{pad}px 6px;border-bottom:1px solid {line}">'
        f'<span style="font-size:23px;letter-spacing:.24em;color:{kcol};font-weight:600;white-space:nowrap">{a}</span>'
        f'<span style="font-family:Cormorant;font-size:{vsize}px;color:{vcol};text-align:right;line-height:1.15">{b}</span></div>'
        for a, b in items) + '</div>'


POSTS = {}

# ================================================================== Sat 5 Dec · value · Ekadashi parana (night)
POSTS["2026-12-05_ekadashi_parana"] = {**NIGHT, "slides": [
 {"motif": stars(110, 21) + crescent(540, 330, 130), "html": C(
   '<div class="eyebrow">Dwadashi · Sat 5 Dec</div>'
   '<div class="title xl">How to <em>end</em><br>a fast well.</div><div class="rule"></div>'
   '<div class="body">Yesterday was Utpanna Ekadashi. Today is Dwadashi, the day of <b>parana</b>: breaking the fast.</div>',
   style="top:520px")},
 {"motif": stars(60, 22), "html": (
   '<div class="content left" style="flex-direction:row;align-items:center;gap:50px">'
   '<div class="big gold" style="font-size:340px;font-style:normal">12</div>'
   '<div style="display:flex;flex-direction:column;gap:26px">'
   '<div class="eyebrow">What is parana?</div>'
   '<div class="title sm">The fast ends<br>on the twelfth day.</div>'
   '<div class="body sm">Ekadashi is the 11th lunar day. The fast is traditionally broken the next morning, on Dwadashi, within a set window. Breaking it is part of the vrat, not an afterthought.</div>'
   '</div></div>')},
 {"motif": stars(70, 23), "html": C(
   '<div class="eyebrow">The window</div>'
   '<div class="title md">Four simple rules.</div>'
   + cards([("1", "After sunrise", "Parana happens in daylight on Dwadashi, not in the night after Ekadashi."),
            ("2", "After Hari Vasara", "Wait out the first quarter of Dwadashi, called Hari Vasara."),
            ("3", "Before Dwadashi ends", "Breaking it after Dwadashi is over is traditionally avoided."),
            ("4", "Morning is best", "Most traditions prefer the morning and avoid midday.")]), style="gap:26px")},
 {"motif": stars(60, 24) + rings(540, 700), "html": C(
   '<div class="eyebrow">What to break it with</div>'
   '<div class="title md">Start <em>light.</em></div><div class="rule"></div>'
   '<div class="body">A sip of water, a little fruit, then something simple with grain. Many first offer the food to Vishnu, or take a tulsi leaf. A body that fasted needs a gentle start, not a feast.</div>'
   '<div class="body sm" style="color:#8e93b8">If you are pregnant, unwell or on medication, talk to your doctor before fasting.</div>')},
 {"motif": stars(120, 25) + crescent(540, 1040, 90), "html": C(
   '<div class="eyebrow">One thing to know</div>'
   '<div class="title sm">The window is<br><em>local.</em></div><div class="rule"></div>'
   '<div class="body">Sunrise and Dwadashi’s timing differ by city, so the parana window does too. Check it for where you are.</div>'
   '<div class="serif-i">How do you break your fast?</div>', style="top:110px;bottom:420px")},
]}

# ================================================================== Sun 6 Dec · value · Pradosh tonight (night/dawn)
def linga():
    return ('<svg width="300" height="300" viewBox="0 0 300 300" fill="none" stroke="#ffe89a" stroke-width="3">'
            '<path d="M150 40 C118 40 104 70 104 110 L104 190 L196 190 L196 110 C196 70 182 40 150 40Z" fill="rgba(255,232,154,.08)"/>'
            '<path d="M40 190 L260 190 L230 230 L70 230 Z" fill="rgba(255,232,154,.06)"/>'
            '<path d="M260 205 L292 205" stroke-linecap="round"/>'
            '<path d="M128 90 L172 90 M128 104 L172 104 M128 118 L172 118" stroke-opacity=".7"/>'
            '<circle cx="150" cy="104" r="5" fill="#ffae42" stroke="none"/></svg>')

POSTS["2026-12-06_pradosh_tonight"] = {**NIGHT, "end_cta": "SAVE THIS", "slides": [
 {"glow": "bg-dawn", "motif": stars(60, 31, 0, 500) + '<div style="position:absolute;z-index:1;left:240px;top:1060px;width:600px;height:600px;border-radius:50%;background:radial-gradient(circle,#ffe2a6 0%,#ffae42 35%,rgba(255,174,66,0) 70%)"></div>',
  "html": C(
   '<div class="eyebrow">Ravi Pradosh · Sun 6 Dec</div>'
   '<div class="title xl">Shiva at<br><em>twilight.</em></div>'
   '<div class="body" style="color:#e9dcc8">Tonight is Pradosh. What it is, and three simple ways people keep it.</div>', style="top:120px;bottom:440px")},
 {"motif": stars(80, 32), "html": C(
   f'<div>{linga()}</div>'
   '<div class="eyebrow">What is Pradosh?</div>'
   '<div class="title md">The 13th day,<br>at <em>dusk.</em></div>'
   '<div class="body">Pradosh falls on Trayodashi, the 13th lunar day, twice a month. It is kept in <b>pradosh kaal</b>, the twilight around sunset, a time held sacred to Shiva.</div>', style="gap:24px")},
 {"motif": stars(60, 33), "html": C(
   '<div class="eyebrow">Named by the weekday</div>'
   '<div class="grid2">'
   '<div class="cell"><div class="k">Sunday</div><div class="v">Ravi Pradosh<small>Tonight, 6 Dec.</small></div></div>'
   '<div class="cell"><div class="k">Monday</div><div class="v">Som Pradosh<small>Next: 21 Dec and 4 Jan.</small></div></div>'
   '<div class="cell"><div class="k">Saturday</div><div class="v">Shani Pradosh<small>Held especially dear by many.</small></div></div>'
   '<div class="cell"><div class="k">The window</div><div class="v">Around sunset<small>Roughly 1½ hours either side; it moves with your sunset.</small></div></div>'
   '</div>')},
 {"motif": stars(60, 34), "html": C(
   '<div class="eyebrow">How people keep it</div>'
   '<div class="title md">Three simple parts.</div>'
   + cards([("1", "Light a lamp at dusk", "A ghee or oil diya as the sun goes down."),
            ("2", "Om Namah Shivaya", "A mala of japa, or simply repeat it quietly for a few minutes."),
            ("3", "Water to a linga", "Water, milk or bilva leaves, at home or at a temple. Many also fast till evening.")]))},
 {"motif": stars(120, 35) + rings(540, 640, 4, 120, 140), "html": C(
   '<div class="eyebrow">Tonight</div>'
   '<div class="title">One lamp.<br>One <em>quiet</em> minute.</div><div class="rule"></div>'
   '<div class="body sm">Times differ by city, so check sunset where you are. If you fast and are pregnant, unwell or on medication, ask your doctor first.</div>'
   '<div class="serif-i">Do you keep Pradosh?</div>')},
]}

# ================================================================== Sun 6 Dec · product · Three, not thirty (Daily)
POSTS["2026-12-06_three_not_thirty"] = {"end_cta": "LINK IN BIO", "slides": [
 {"glow": "glow-center", "html": (
   '<div class="content" style="gap:10px">'
   '<div class="eyebrow">A better to-do list</div>'
   '<div style="display:flex;align-items:center;gap:56px;justify-content:center;margin:20px 0 30px">'
   '<div class="big" style="font-size:260px;opacity:.3;text-decoration:line-through;text-decoration-color:#c0392b;text-decoration-thickness:10px">30</div>'
   '<div style="font-size:80px;color:#ffae42">→</div>'
   '<div class="big gold" style="font-size:300px;font-style:normal">3</div></div>'
   '<div class="title md">Three things,<br>not <em>thirty.</em></div>'
   '<div class="body sm">Why a day goes better with fewer priorities.</div></div>')},
 {**PAPER, "html": (
   '<div class="content left" style="gap:26px">'
   '<div class="eyebrow">Monday’s list, honestly</div>'
   '<div style="width:100%;background:#fff;border-radius:28px;padding:26px 44px;box-shadow:0 20px 60px rgba(11,16,36,.12);font-size:30px;line-height:1.75;color:#4b5270">'
   + "".join(f'<div class="strike">{t}</div>' for t in ["Reply to every email", "Clean the whole house", "Start the gym again", "Finish the deck", "Call the bank", "Read 50 pages", "Meal prep for the week"])
   + '<div style="color:#c4561f;font-weight:600">+ 23 more</div></div>'
   '<div class="body" style="text-align:left">A long list feels productive, but every item competes for the same attention. By evening, the important things lose to the urgent ones.</div></div>')},
 {**PAPER, "html": C(
   '<div class="eyebrow">The rule</div>'
   '<div class="title md">One area, one action,<br>one <em>time.</em></div>'
   + cards([("1", "Pick three areas", "Body, work, a relationship. The rest can wait a day."),
            ("2", "Make each an action", "“Walk 20 minutes”, not “get fit”."),
            ("3", "Give each a window", "Morning, midday or evening. A time makes it real.")]))},
 {"html": feature("Where Mihira comes in", "Your three, <em>every morning.</em>",
   'Daily Alignment gives you three focus areas, each with one action and a time window, drawn from your chart.', "ss_1.png",
   "Three things. Not thirty.", flip=True)},
]}

# ================================================================== Mon 7 Dec · product · Hard conversation timing (Sacred Timing)
POSTS["2026-12-07_hard_conversation_timing"] = {"end_cta": "LINK IN BIO", "slides": [
 {"glow": "glow-top", "html": (
   '<div class="content" style="gap:34px;top:150px">'
   '<div class="bubble them" style="align-self:flex-start;font-size:34px">Can we talk later today?</div>'
   '<div class="bubble me" style="font-size:34px">Sure. About what?</div>'
   '<div class="bubble them" style="align-self:flex-start;font-size:34px;opacity:.75">…</div>'
   '<div class="eyebrow" style="margin-top:30px">Sacred Timing</div>'
   '<div class="title md">Picking a moment for a<br><em>hard conversation.</em></div></div>')},
 {**PAPER, "html": C(
   '<div class="eyebrow">Before you talk</div>'
   '<div class="title md">Prepare the <em>words.</em></div>'
   + cards([("1", "Know what you want", "One outcome, not five grievances."),
            ("2", "Write your first sentence", "“I want us to sort this out” opens more doors than “You always…”."),
            ("3", "Plan to listen first", "Ask how they see it before you explain how you do.")]))},
 {"glow": "bg-dawn", "theme": "t-night", "html": C(
   '<div class="eyebrow">Then choose the moment</div>'
   '<div class="title md">Timing is half<br>the <em>conversation.</em></div>'
   '<div class="grid2">'
   '<div class="cell" style="background:rgba(5,8,20,.55)"><div class="k">Avoid</div><div class="v">Rahu Kaal<small>Tradition keeps new beginnings out of it.</small></div></div>'
   '<div class="cell" style="background:rgba(5,8,20,.55)"><div class="k">Avoid</div><div class="v">Hungry, tired<small>Late night and before meals go badly.</small></div></div>'
   '<div class="cell" style="background:rgba(5,8,20,.55)"><div class="k">Prefer</div><div class="v">A calm hour<small>When neither of you is rushing.</small></div></div>'
   '<div class="cell" style="background:rgba(5,8,20,.55)"><div class="k">Prefer</div><div class="v">Face to face<small>Tone survives better than in text.</small></div></div>'
   '</div>', style="top:110px;bottom:400px")},
 {"html": feature("Where Mihira comes in", "Find a <em>supportive window</em>",
   'Describe what you’re planning, like a difficult conversation with a co-founder. Pick a date range, and Sacred Timing scans it for the most supportive windows.', "ss_2.png",
   "Then walk in prepared.")},
]}

# ================================================================== Tue 8 Dec · product · Decision fatigue (Guidance)
POSTS["2026-12-08_guidance_decision_fatigue"] = {"end_cta": "LINK IN BIO", "slides": [
 {"glow": "glow-center", "motif": wheel(1000, 540, 640), "html": C(
   '<div class="eyebrow">Guidance</div>'
   '<div class="title xl">Too many <em>small</em> choices.</div><div class="rule"></div>'
   '<div class="body">Decision fatigue, and what the Bhagavad Gita says about it.</div>')},
 {**PAPER, "html": C(
   '<div class="eyebrow">Sound familiar?</div>'
   '<div class="title md">Signs of a <em>tired</em><br>decider.</div>'
   '<div class="grid2">'
   '<div class="cell"><div class="k">Evening</div><div class="v" style="font-size:38px">You can’t pick dinner<small>after a day of choices.</small></div></div>'
   '<div class="cell"><div class="k">Delay</div><div class="v" style="font-size:38px">You put off the big one<small>and do easy tasks instead.</small></div></div>'
   '<div class="cell"><div class="k">Default</div><div class="v" style="font-size:38px">You say yes to anything<small>just to be done.</small></div></div>'
   '<div class="cell"><div class="k">Replay</div><div class="v" style="font-size:38px">You re-decide<small>things already decided.</small></div></div>'
   '</div>')},
 {**PARCH, "html": C(
   '<div class="eyebrow">Bhagavad Gita 2.47</div>'
   '<div class="deva" style="font-size:40px">कर्मण्येवाधिकारस्ते मा फलेषु कदाचन ।</div>'
   '<div style="width:100%;border-top:1px solid rgba(154,101,0,.3);border-bottom:1px solid rgba(154,101,0,.3);padding:36px 10px">'
   '<div class="quote" style="font-style:italic;font-size:48px">“Thy right is to work only; but never to the fruits thereof.”</div></div>'
   '<div class="cite">Tr. Swami Swarupananda, 1909</div>'
   '<div class="body sm">Much of the fatigue is worry about outcomes we don’t control. Decide, act, and let the result be what it will be.</div>')},
 {**PARCH, "html": C(
   '<div class="eyebrow">Bhagavad Gita 2.48</div>'
   '<div class="quote" style="font-style:italic;font-size:46px">“…remaining unconcerned as regards success and failure. This evenness of mind is known as Yoga.”</div>'
   '<div class="cite">Tr. Swami Swarupananda, 1909</div><div class="rule"></div>'
   '<div class="title sm">One practice:<br>decide small things <em>once.</em></div>'
   '<div class="body sm">A default breakfast, a fixed workout time, a standing answer for weekday plans. Save your attention for the choices that matter.</div>', style="gap:28px")},
 {"html": feature("Where Mihira comes in", "Bring the <em>real</em> question",
   'Ask Guidance about the decision in front of you. It answers from the sacred texts, shows its sources, and ends with one practice for today.', "ss_3.png",
   "Duty, work, fear, purpose.", flip=True)},
]}

# ================================================================== Wed 9 Dec · value · Shukla vs Krishna paksha (night)
def phase_row(ks, waxing, r=46):
    return ('<div style="display:flex;justify-content:center;gap:18px">'
            + "".join(moon_phase(k, waxing, r) for k in ks) + '</div>')

POSTS["2026-12-09_shukla_krishna_paksha"] = {**NIGHT, "end_cta": "SAVE THIS", "slides": [
 {"motif": stars(120, 41), "html": C(
   phase_row([0, .25, .5, .75, 1], True, 60)
   + '<div class="eyebrow" style="margin-top:20px">The lunar month</div>'
   '<div class="title xl">Waxing or <em>waning?</em></div><div class="rule"></div>'
   '<div class="body">The two halves of the Moon’s month, and why the tradition treats them differently.</div>', style="top:200px")},
 {"motif": stars(60, 42), "html": C(
   '<div class="eyebrow">Shukla paksha · the bright half</div>'
   + phase_row([0.07, .2, .35, .5, .65, .8, 1], True, 46)
   + '<div class="title md">New Moon <span style="color:var(--accent)">→</span> Full Moon</div>'
   '<div class="eyebrow" style="margin-top:30px">Krishna paksha · the dark half</div>'
   + phase_row([1, .8, .65, .5, .35, .2, 0.07], False, 46)
   + '<div class="title md">Full Moon <span style="color:var(--accent)">→</span> New Moon</div>'
   '<div class="body sm">15 tithis each. 30 tithis make a lunar month.</div>', style="gap:26px")},
 {"motif": stars(60, 43), "html": (
   '<div class="split" style="z-index:1">'
   '<div style="background:linear-gradient(180deg,#1b2350,#0b1024)"></div><div style="background:linear-gradient(180deg,#050814,#02030a)"></div></div>'
   '<div style="position:absolute;z-index:2;left:0;width:540px;top:200px;padding:0 60px;display:flex;flex-direction:column;gap:26px;align-items:center;text-align:center">'
   + moon_phase(.6, True, 80) +
   '<div class="eyebrow">Shukla</div><div class="title sm">Growing<br><em>light</em></div>'
   '<div class="body sm">Often chosen for beginnings: weddings, a new home, a new venture.</div></div>'
   '<div style="position:absolute;z-index:2;right:0;width:540px;top:200px;padding:0 60px;display:flex;flex-direction:column;gap:26px;align-items:center;text-align:center">'
   + moon_phase(.4, False, 80) +
   '<div class="eyebrow">Krishna</div><div class="title sm">Turning<br><em>inward</em></div>'
   '<div class="body sm">A time many give to fasting, remembrance and finishing what is already begun.</div></div>')},
 {"motif": stars(80, 44), "html": C(
   '<div class="eyebrow">This week</div>'
   '<div class="title md">The bright half<br>began <em>today.</em></div><div class="rule"></div>'
   + rows([("TUE 8 DEC", "Amavasya, new moon"), ("WED 9 DEC", "Shukla Pratipada"), ("SUN 20 DEC", "Shukla Ekadashi"), ("WED 23 DEC", "Purnima, full moon")])
   + '<div class="body sm">Dates for New Delhi. Clock times differ by city.</div>', style="gap:26px")},
 {"motif": stars(120, 45), "html": C(
   '<div class="eyebrow">Your turn</div>'
   '<div class="title">Start something with the <em>growing</em> Moon.</div>'
   '<div class="body sm">One small thing you’ve been waiting to begin. Name it in the comments.</div>')},
]}

# ================================================================== Thu 10 Dec · product · One line a day (Daily / Reflect)
POSTS["2026-12-10_reflect_one_line"] = {"end_cta": "LINK IN BIO", "slides": [
 {**PAPER, "html": (
   '<div style="position:absolute;z-index:1;left:96px;right:96px;top:250px;height:760px;background:#fff;border-radius:28px;box-shadow:0 20px 60px rgba(11,16,36,.12);'
   'background-image:repeating-linear-gradient(180deg,transparent 0 78px,rgba(11,16,36,.09) 78px 80px)"></div>'
   '<div class="content left" style="gap:30px;left:160px;right:160px">'
   '<div class="eyebrow">A journaling habit that sticks</div>'
   '<div class="title xl" style="text-align:left">One <em>line</em><br>a day.</div>'
   '<div class="body" style="text-align:left">Not pages. Not a perfect notebook. One honest sentence.</div></div>')},
 {"glow": "glow-right", "html": C(
   '<div class="eyebrow">Why one line works</div>'
   '<div class="title md">Small enough to<br><em>never skip.</em></div>'
   + cards([("i", "It takes a minute", "You can write it in the queue, on the train, before sleep."),
            ("ii", "It adds up", "365 lines is a year you can actually reread."),
            ("iii", "It sharpens attention", "Knowing you’ll write one line, you notice more.")]))},
 {**PAPER, "html": (
   '<div class="content left" style="gap:22px">'
   '<div class="eyebrow">Three prompts to rotate</div>'
   '<div style="width:100%;background:#fff;border-radius:28px;padding:22px 40px;box-shadow:0 20px 60px rgba(11,16,36,.12)">'
   + "".join(f'<div style="display:flex;gap:26px;align-items:baseline;padding:16px 0;border-bottom:{"1px dashed rgba(11,16,36,.15)" if i<6 else "none"}">'
             f'<div style="font-size:21px;letter-spacing:.2em;color:#c4561f;font-weight:600;width:70px;flex:none">{d}</div>'
             f'<div style="font-size:21px;letter-spacing:.2em;color:#6d7390;font-weight:600;width:120px;flex:none">{t}</div>'
             f'<div style="font-family:Cormorant;font-size:36px;color:#0b1024;line-height:1.15">{l}</div></div>'
             for i, (d, t, l) in enumerate([("MON", "NOTICE", "The quiet after the rain."), ("TUE", "THANK", "Ma’s call at lunch."),
                                            ("WED", "INTEND", "Listen before I answer."), ("THU", "NOTICE", "I rush when I’m anxious."),
                                            ("FRI", "THANK", "A colleague covered for me."), ("SAT", "INTEND", "No phone at dinner."),
                                            ("SUN", "NOTICE", "Rested, finally.")]))
   + '</div><div class="body sm" style="text-align:left">Notice something. Thank someone. Intend one thing.</div></div>')},
 {"html": feature("Where Mihira comes in", "A verse and a <em>Reflect</em> prompt",
   'Each morning, Daily opens with a verse from the Gita and a Reflect prompt. Your one line has somewhere to start.', "ss_1.png",
   "One verse. One line. Every day.", flip=True)},
]}

# ================================================================== Fri 11 Dec · product · Rahu Kaal week (Sacred Timing)
RK = [("MON", "2nd", "7:30 – 9:00 AM"), ("TUE", "7th", "3:00 – 4:30 PM"), ("WED", "5th", "12:00 – 1:30 PM"),
      ("THU", "6th", "1:30 – 3:00 PM"), ("FRI", "4th", "10:30 AM – 12:00"), ("SAT", "3rd", "9:00 – 10:30 AM"), ("SUN", "8th", "4:30 – 6:00 PM")]
POSTS["2026-12-11_rahu_kaal_week"] = {"end_cta": "LINK IN BIO", "slides": [
 {"glow": "bg-night", "theme": "t-night", "motif": stars(80, 51), "html": C(
   '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:12px;width:100%">'
   + "".join(f'<div style="display:flex;flex-direction:column;align-items:center;gap:10px">'
             f'<div style="font-size:20px;letter-spacing:.2em;color:#8e93b8">{d}</div>'
             f'<div style="width:100%;height:220px;border-radius:14px;background:rgba(255,255,255,.05);position:relative">'
             f'<div style="position:absolute;left:0;right:0;top:{(int(p[0])-1)*27.5:.0f}px;height:27.5px;background:#6f7bd6;border-radius:6px"></div></div></div>'
             for d, p, _ in RK) + '</div>'
   '<div class="eyebrow" style="margin-top:20px">Sacred Timing</div>'
   '<div class="title xl">Rahu Kaal for<br>every <em>weekday.</em></div>'
   '<div class="body sm">Save this. It moves every day.</div>', style="top:140px")},
 {**PAPER, "html": C(
   '<div class="eyebrow">Approx. times, for a 6 AM sunrise</div>'
   '<div style="width:100%;background:#fff;border-radius:28px;padding:14px 44px;box-shadow:0 20px 60px rgba(11,16,36,.12)">'
   + "".join(f'<div style="display:flex;align-items:center;padding:16px 0;border-bottom:{"1px solid rgba(11,16,36,.1)" if i<6 else "none"}">'
             f'<span style="font-size:24px;letter-spacing:.24em;color:#c4561f;font-weight:600;width:110px">{d}</span>'
             f'<span style="font-size:24px;color:#6d7390;width:180px">{p} part</span>'
             f'<span style="font-family:Cormorant;font-size:44px;color:#0b1024;font-weight:600;flex:1;text-align:right">{t}</span></div>'
             for i, (d, p, t) in enumerate(RK)) + '</div>'
   '<div class="body sm">Rahu Kaal is one eighth of the daytime. Your real times shift with your sunrise and sunset.</div>', style="gap:24px")},
 {"glow": "bg-dawn", "theme": "t-night", "html": C(
   '<div class="eyebrow">How people use it</div>'
   '<div class="grid2">'
   '<div class="cell" style="background:rgba(5,8,20,.55)"><div class="k">Usually avoided</div><div class="v">New starts<small>Launches, signing, a first day, setting out on a journey.</small></div></div>'
   '<div class="cell" style="background:rgba(5,8,20,.55)"><div class="k">Usually fine</div><div class="v">Ongoing work<small>Routine tasks, things already begun, prayer and japa.</small></div></div>'
   '</div>'
   '<div class="body" style="color:#e9dcc8">It isn’t a bad hour to fear. It’s an hour many simply don’t choose for beginnings.</div>', style="top:110px;bottom:420px")},
 {"html": feature("Where Mihira comes in", "Timing from <em>your sunrise</em>",
   'Sacred Timing works from where you are. Describe what you’re planning, pick a date range, and see the most supportive windows.', "ss_2.png",
   "No 6 AM guesswork.")},
]}

# ================================================================== Sat 12 Dec · value · Dinacharya morning (dawn)
POSTS["2026-12-12_dinacharya_morning"] = {**DAWN, "end_cta": "SAVE THIS", "slides": [
 {"motif": stars(60, 61, 0, 520) + '<div style="position:absolute;z-index:1;left:240px;top:1060px;width:600px;height:600px;border-radius:50%;background:radial-gradient(circle,#ffe2a6 0%,#ffae42 35%,rgba(255,174,66,0) 70%)"></div>',
  "html": C(
   '<div class="eyebrow">Dinacharya · the daily routine</div>'
   '<div class="title xl">A Vedic morning in <em>five</em> steps.</div>'
   '<div class="body" style="color:#e9dcc8">Simple, old, and still the best start to a day.</div>', style="top:120px;bottom:440px")},
 {"glow": "bg-night", "motif": stars(80, 62), "html": (
   '<div class="content left" style="flex-direction:row;align-items:center;gap:50px">'
   '<div class="big gold" style="font-size:300px;font-style:normal">1</div>'
   '<div style="display:flex;flex-direction:column;gap:24px">'
   '<div class="eyebrow">Wake before sunrise</div>'
   '<div class="title sm">Brahma<br>Muhurta.</div>'
   '<div class="body sm">The window that begins about 96 minutes before sunrise. Even 20 minutes before the sun is a good start.</div>'
   '</div></div>')},
 {**PAPER, "html": C(
   '<div class="eyebrow">Steps 2 – 5</div>'
   + cards([("2", "Water and cleansing", "A glass of water, wash the face, clean the teeth and tongue."),
            ("3", "Move the body", "A few Surya Namaskars, a walk or simple stretches."),
            ("4", "Sit for a few minutes", "Slow breathing, japa, or a single verse read aloud."),
            ("5", "Eat when you’re hungry", "Let the body wake up before breakfast; keep it warm and simple.")]), style="gap:22px")},
 {**PARCH, "html": C(
   '<div class="eyebrow">Bhagavad Gita 6.17</div>'
   '<div class="deva" style="font-size:40px">युक्ताहारविहारस्य युक्तचेष्टस्य कर्मसु ।<br>युक्तस्वप्नावबोधस्य योगो भवति दुःखहा ॥</div>'
   '<div style="width:100%;border-top:1px solid rgba(154,101,0,.3);border-bottom:1px solid rgba(154,101,0,.3);padding:36px 10px">'
   '<div class="quote" style="font-style:italic;font-size:46px">“To him who is temperate in eating and recreation, in his effort for work, and in sleep and wakefulness, Yoga becomes the destroyer of misery.”</div></div>'
   '<div class="cite">Tr. Swami Swarupananda, 1909</div>')},
 {"motif": stars(50, 63, 0, 450), "html": C(
   '<div class="eyebrow">Start small</div>'
   '<div class="title md">Pick <em>one</em> step<br>for this week.</div>'
   '<div class="body" style="color:#e9dcc8">Which one will you try first? Tell us below.</div>', style="top:120px;bottom:440px")},
]}

# ================================================================== Sun 13 Dec · value · Asato ma (parchment)
LINES = [("असतो मा सद्गमय", "asato mā sad gamaya", "From the unreal, lead me to the real."),
         ("तमसो मा ज्योतिर्गमय", "tamaso mā jyotir gamaya", "From darkness, lead me to light."),
         ("मृत्योर्मा अमृतं गमय", "mṛtyor mā amṛtaṃ gamaya", "From death, lead me to the deathless.")]
POSTS["2026-12-13_asato_ma"] = {**PARCH, "end_cta": "SAVE THIS", "slides": [
 {"motif": rings(540, 470, 4, 120, 150), "html": C(
   '<div class="deva" style="font-size:110px;line-height:1.25;font-weight:500">असतो मा<br>सद्गमय</div>'
   '<div class="eyebrow">Brihadaranyaka Upanishad 1.3.28</div>'
   '<div class="title md">Three lines,<br><em>three</em> journeys.</div>'
   '<div class="body sm">One of the oldest prayers still said every day.</div>', style="gap:26px")},
 {"html": C(
   '<div class="eyebrow">The prayer</div>'
   '<div class="deva" style="font-size:50px;line-height:1.6">असतो मा सद्गमय ।<br>तमसो मा ज्योतिर्गमय ।<br>मृत्योर्मा अमृतं गमय ॥</div>'
   '<div class="translit" style="font-size:36px">asato mā sad gamaya<br>tamaso mā jyotir gamaya<br>mṛtyor mā amṛtaṃ gamaya</div>'
   '<div class="cite">Brihadaranyaka Upanishad 1.3.28</div>')},
 {"html": C(
   '<div class="eyebrow" style="margin-bottom:10px">Line by line · meaning</div>'
   + "".join(f'<div style="width:100%;border-bottom:1px solid rgba(154,101,0,.22);padding:24px 4px;text-align:left">'
             f'<div style="font-family:NotoDeva;font-size:40px;color:#7a4a00;line-height:1.5">{d}</div>'
             f'<div style="font-family:Cormorant;font-style:italic;font-size:30px;color:#8a7a64">{t}</div>'
             f'<div style="font-family:Cormorant;font-weight:600;font-size:44px;color:#1f1710;line-height:1.2;margin-top:6px">{m}</div></div>'
             for d, t, m in LINES), style="gap:4px")},
 {"html": (
   '<div class="content left" style="gap:34px">'
   '<div class="eyebrow">Where you’ve heard it</div>'
   '<div class="title md" style="text-align:left">School assemblies,<br>temples, <em>peace chants.</em></div>'
   '<div style="display:flex;gap:30px;align-items:stretch"><div style="width:4px;background:#b8741a;border-radius:2px;flex:none"></div>'
   '<div class="body" style="text-align:left">In the Upanishad it is a prayer said with a ritual chant. Today it opens school days, classes and gatherings across India, and is often followed by “Om shanti shanti shanti”.</div></div></div>')},
 {"motif": rings(540, 640, 4, 130, 140), "html": C(
   '<div class="eyebrow">Sit with this</div>'
   '<div class="title">What is one <em>darkness</em> you’d like light on?</div>'
   '<div class="body sm">Say the three lines slowly tonight, once for each.</div>')},
]}

# ================================================================== Sun 13 Dec · product · What brings you (onboarding)
REASONS = [("Decision Fatigue", "“Thy right is to work only; but never to the fruits thereof.”", "Gita 2.47"),
           ("Career Burnout", "Temperate in work, in sleep and in rest: balance, not more effort.", "Gita 6.17"),
           ("Search for Purpose", "Better one’s own path, though imperfect, than another’s done well.", "Gita 3.35"),
           ("Disconnected from Roots", "Begin with one verse a day. A tradition lives in practice.", ""),
           ("Restless Mind", "Wherever the mind wanders, gently bring it back.", "Gita 6.26")]
POSTS["2026-12-13_what_brings_you"] = {"end_cta": "LINK IN BIO", "slides": [
 {"glow": "glow-top", "html": (
   '<div class="content top" style="top:130px;gap:26px"><div class="eyebrow">What brings you here?</div>'
   '<div class="title">Five reasons people<br>open <em>Mihira.</em></div>'
   '<div class="body sm">Which one is you? Swipe.</div></div>'
   '<div style="position:absolute;z-index:2;left:190px;right:190px;top:600px;display:flex;flex-direction:column;gap:16px">'
   + "".join(f'<div style="border:1px solid rgba(255,232,154,.2);background:rgba(255,255,255,.04);border-radius:18px;padding:20px;text-align:center;font-size:28px;color:#d8ccbc;letter-spacing:.04em">{r}</div>'
             for r, _, _ in REASONS) + '</div>')},
 {"glow": "glow-right", "html": C(
   '<div class="eyebrow">What the tradition says</div>'
   + '<div class="cards">' + "".join(
       f'<div class="card" style="padding:22px 32px;flex-direction:column;gap:6px"><h3 style="font-size:36px;margin:0">{r}</h3>'
       f'<p style="font-size:26px">{t}{(" <span style=\'color:#a9977c\'>· " + s + "</span>") if s else ""}</p></div>'
       for r, t, s in REASONS) + '</div>', style="gap:22px;top:120px")},
 {"glow": "glow-center", "html": (
   '<div class="content top" style="top:120px;gap:22px"><div class="eyebrow">Where Mihira comes in</div>'
   '<div class="title md">It starts with <em>your</em> reason.</div>'
   '<div class="body sm">Choose what feels true right now, and Mihira begins from there.</div></div>'
   '<div style="position:absolute;z-index:2;left:0;right:0;top:470px;height:720px">'
   f'<div style="position:absolute;left:150px;top:40px">{phone("ss_6.png",300,-6)}</div>'
   f'<div style="position:absolute;right:150px;top:10px">{phone("ss_7.png",300,6)}</div></div>')},
 {"glow": "glow-center", "motif": wheel(1000, 540, 640), "html": C(
   '<div class="eyebrow">Your turn</div>'
   '<div class="title">Which one <em>brought</em> you here?</div><div class="rule"></div>'
   '<div class="body">Tell us in the comments. Then bring it to Guidance, where answers come from the sacred texts and end in one practice for today.</div>'
   '<div class="serif-i">Link in bio.</div>')},
]}

# Single-post revision. Other calendar entries retain their original designs.
from posts_refined import POSTS as REFINED_POSTS
POSTS.update(REFINED_POSTS)
