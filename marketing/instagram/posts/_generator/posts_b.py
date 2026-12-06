"""Batch B: Dec 14–20 2026."""
from posts import C, phone, feature, crescent, NIGHT, PARCH, PAPER
from render import wheel, moon, rings, stars, screen_uri

DAWN = {"theme": "t-night", "glow": "bg-dawn"}
PN = {"theme": "t-paper", "glow": "bg-paper"}
PC = {"theme": "t-parchment", "glow": "bg-parchment"}
NT = {"theme": "t-night", "glow": "bg-night"}


def cards(items, numcls="num gold up"):
    return '<div class="cards">' + "".join(
        f'<div class="card"><div class="{numcls}">{n}</div><div><h3>{h}</h3><p>{p}</p></div></div>' for n, h, p in items) + '</div>'


def rows(items, kcol="#ffe89a", vcol="#F2EAD9", line="rgba(201,210,255,.18)", vsize=46):
    return ('<div style="width:100%;display:flex;flex-direction:column">' + "".join(
        f'<div style="display:flex;justify-content:space-between;align-items:baseline;gap:30px;padding:24px 6px;border-bottom:1px solid {line}">'
        f'<span style="font-size:23px;letter-spacing:.28em;color:{kcol};font-weight:600;white-space:nowrap">{a}</span>'
        f'<span style="font-family:Cormorant;font-size:{vsize}px;color:{vcol};text-align:right;line-height:1.15">{b}</span></div>'
        for a, b in items) + '</div>')


def verse_slide(deva, iast, text, cite_ref, eyebrow="The verse", qsize=46):
    return C(
        f'<div class="eyebrow">{eyebrow}</div>'
        f'<div class="deva" style="font-size:40px">{deva}</div>'
        f'<div class="translit" style="font-size:30px">{iast}</div>'
        '<div style="width:100%;border-top:1px solid rgba(154,101,0,.3);border-bottom:1px solid rgba(154,101,0,.3);padding:34px 10px">'
        f'<div class="quote" style="font-style:italic;font-size:{qsize}px">“{text}”</div></div>'
        f'<div class="cite">{cite_ref} · Tr. Swami Swarupananda, 1909</div>', style="gap:28px")


def orion_ardra(scale=1.0):
    S = {"bet": (330, 120), "bel": (140, 140), "lam": (240, 40), "phi1": (222, 78), "phi2": (262, 72),
         "a1": (190, 300), "a2": (240, 290), "a3": (290, 280), "sai": (330, 470), "rig": (140, 460)}
    L = [("bet", "a3"), ("bel", "a1"), ("a1", "a2"), ("a2", "a3"), ("a1", "rig"), ("a3", "sai"), ("bel", "phi1"), ("bet", "phi2"),
         ("phi1", "lam"), ("phi2", "lam"), ("phi1", "phi2")]
    lines = "".join(f'<line x1="{S[a][0]}" y1="{S[a][1]}" x2="{S[b][0]}" y2="{S[b][1]}" stroke="#c9d2ff" stroke-opacity=".35" stroke-width="2"/>' for a, b in L)
    dots = ""
    for k, (x, y) in S.items():
        if k == "bet":
            dots += (f'<circle cx="{x}" cy="{y}" r="44" fill="#ff8a4a" opacity=".16"/><circle cx="{x}" cy="{y}" r="26" fill="#ff9a5a" opacity=".3"/>'
                     f'<circle cx="{x}" cy="{y}" r="11" fill="#ffc08a"/>')
        else:
            dots += f'<circle cx="{x}" cy="{y}" r="6" fill="#e6e9ff"/>'
    return f'<svg width="{470*scale:.0f}" height="{520*scale:.0f}" viewBox="0 0 470 520">{lines}{dots}</svg>'


POSTS = {}

# ================================================================== Dec 14 · value · What is Kharmas (night)
POSTS["2026-12-14_what_is_kharmas"] = {**NT, "slides": [
 {"motif": stars(110, 21) + '<div style="position:absolute;z-index:1;left:390px;top:150px;width:300px;height:300px;border-radius:50%;'
   'background:radial-gradient(circle,#fff3c9 0%,#ffae42 38%,rgba(255,174,66,.0) 70%)"></div>', "html": C(
   '<div class="eyebrow">Kharmas begins Wed 16 Dec</div>'
   '<div class="title xl">Why families <em>wait</em> for a month.</div><div class="rule"></div>'
   '<div class="body">From Wednesday the Sun moves into Dhanu. Weddings and housewarmings pause until Makar Sankranti.</div>',
   style="top:480px")},
 {"motif": stars(60, 22), "html": C(
   '<div class="eyebrow">The dates</div>'
   '<div class="title md">A month set by<br>the <em>Sun.</em></div>'
   + rows([("BEGINS", "Wed 16 Dec · 10:25 AM IST<br><span style='font-size:30px;color:#b8bdd8'>Sun enters Dhanu (sidereal)</span>"),
           ("ENDS", "Thu 14 Jan · 9:10 PM IST<br><span style='font-size:30px;color:#b8bdd8'>Sun enters Makara</span>"),
           ("RESUMES", "Fri 15 Jan<br><span style='font-size:30px;color:#b8bdd8'>Makar Sankranti</span>")])
   + '<div class="body sm">Also called Dhanurmas. Times for New Delhi.</div>', style="gap:28px")},
 {"motif": stars(80, 23) + rings(540, 640), "html": C(
   '<div class="eyebrow">Why it happens</div>'
   '<div class="title md">The Sun in<br><em>Jupiter’s</em> sign.</div><div class="rule"></div>'
   '<div class="body">Dhanu is ruled by Guru, Jupiter. Tradition holds that while the Sun passes through it, the support for samskaras, life’s big ceremonies, is weaker. So new beginnings wait for the Sun to move on.</div>')},
 {"motif": stars(50, 24), "html": C(
   '<div class="eyebrow">What pauses, what doesn’t</div>'
   '<div class="title md">A pause, not<br>a <em>bad month.</em></div>'
   '<div class="grid2">'
   '<div class="cell"><div class="k" style="color:#9aa4ee">Paused</div><div class="v" style="font-size:38px">Weddings<br>Griha pravesh<br>Mundan<br>Big purchases<small>for many families</small></div></div>'
   '<div class="cell"><div class="k">Carries on</div><div class="v" style="font-size:38px">Puja and japa<br>Vrats<br>Charity<br>Pilgrimage<small>and reading the Gita</small></div></div>'
   '</div>')},
 {"motif": stars(120, 25) + crescent(540, 1040, 90), "html": C(
   '<div class="eyebrow">Mark the calendar</div>'
   '<div class="title">Auspicious work resumes <em>15 Jan.</em></div><div class="rule"></div>'
   '<div class="body">Use the month to plan and prepare. Customs vary by region; ask your family pandit for your own tradition.</div>'
   '<div class="serif-i">Save this for the family calendar.</div>', style="top:110px;bottom:420px")},
]}

# ================================================================== Dec 14 · product · Plan around Kharmas
POSTS["2026-12-14_plan_around_kharmas"] = {"end_cta": "LINK IN BIO", "slides": [
 {**DAWN, "motif": stars(60, 31, 0, 520) + '<div style="position:absolute;z-index:1;left:240px;top:1060px;width:600px;height:600px;border-radius:50%;background:radial-gradient(circle,#ffe2a6 0%,#ffae42 35%,rgba(255,174,66,0) 70%)"></div>',
  "html": C(
   '<div class="eyebrow">Kharmas starts Wednesday</div>'
   '<div class="title xl">Before, during, <em>after.</em></div>'
   '<div class="body" style="color:#e9dcc8">A simple plan for the month when new beginnings pause.</div>', style="top:120px;bottom:440px")},
 {**PN, "html": C(
   '<div class="eyebrow">Use the month, don’t lose it</div>'
   '<div class="title md">Three phases.</div>'
   + cards([("1", "Before 16 Dec", "Start what you meant to start: sign it, book it, begin it."),
            ("2", "16 Dec – 14 Jan", "Prepare. Plan, save, research, practise. Worship carries on as usual."),
            ("3", "From 15 Jan", "Big starts: weddings, griha pravesh, a launch, a move.")]))},
 {**PN, "html": (
   '<div class="content left" style="gap:30px">'
   '<div class="eyebrow">This week</div>'
   '<div class="title md" style="text-align:left">Your <em>Kharmas</em> checklist.</div>'
   '<div style="width:100%;background:#fff;border-radius:28px;padding:26px 44px;box-shadow:0 20px 60px rgba(11,16,36,.12)">'
   + "".join(f'<div style="display:flex;gap:28px;align-items:center;padding:24px 0;border-bottom:{"1px dashed rgba(11,16,36,.15)" if i<2 else "none"}">'
             f'<div style="width:44px;height:44px;border-radius:12px;border:3px solid #c4561f;flex:none"></div>'
             f'<div style="font-family:Cormorant;font-size:40px;font-weight:600;color:#0b1024;line-height:1.15">{t}</div></div>'
             for i, t in enumerate(["List anything to begin before Wednesday", "Write your ‘after 15 Jan’ list", "Choose those dates early"]))
   + '</div><div class="body sm" style="text-align:left">The weeks after Makar Sankranti are popular for weddings and housewarmings. Plan now, not in January.</div></div>')},
 {"html": feature("Where Mihira comes in", "Scan the weeks <em>after 15 Jan.</em>",
   'In Sacred Timing, describe what you’re planning, choose a date range after Makar Sankranti, and see the most supportive windows for where you are.', "ss_2.png",
   "A move, a launch, a ceremony.", flip=True)},
]}

# ================================================================== Dec 15 · value · Family WhatsApp (saffron single)
def bub(name, text, extra=""):
    return (f'<div style="align-self:flex-start;max-width:780px;background:#fff7ed;border-radius:30px;border-bottom-left-radius:10px;'
            f'padding:18px 30px;text-align:left;box-shadow:0 8px 24px rgba(120,60,0,.12);{extra}">'
            f'<div style="font-size:21px;font-weight:600;letter-spacing:.06em;color:#c4561f;margin-bottom:4px">{name}</div>'
            f'<div style="font-size:31px;line-height:1.35;color:#1a1410">{text}</div></div>')

POSTS["2026-12-15_family_whatsapp_6am"] = {"theme": "t-saffron", "glow": "bg-saffron", "slides": [
 {"cta": "TAG YOUR FAMILY ADMIN", "html": (
   '<div style="position:absolute;z-index:2;left:96px;right:96px;top:80px;display:flex;align-items:center;gap:22px;'
   'background:rgba(26,20,16,.88);border-radius:28px;padding:22px 30px">'
   '<div style="width:64px;height:64px;border-radius:50%;background:#ffae42;display:flex;align-items:center;justify-content:center;font-size:34px">🙏</div>'
   '<div style="flex:1"><div style="font-family:Inter;font-weight:600;font-size:30px;color:#F2EAD9">Parivaar 🌼</div>'
   '<div style="font-size:22px;color:#a9977c">Bua, Chachu, Dadi, Mausi, Papa, +23</div></div>'
   '<div style="font-size:24px;color:#ffae42;font-weight:600">6:02 AM</div></div>'
   '<div style="position:absolute;z-index:2;left:96px;right:96px;top:250px;display:flex;flex-direction:column;gap:20px">'
   + bub("Bua", "Good morning 🌸")
   + bub("Chachu", '<div style="width:300px;height:150px;border-radius:18px;background:linear-gradient(135deg,#ffd27a,#ff9a8a,#f6c2e0);'
         'display:flex;align-items:center;justify-content:center;font-size:72px">🌺🌼🌸</div>'
         '<div style="font-size:22px;color:#8a7a64;margin-top:8px">GIF</div>')
   + bub("Papa", "“Thy right is to work only; but never to the fruits thereof.” 🙏")
   + '<div style="display:flex;align-items:center;gap:20px">' + bub("Mausi", "Jai Shri Krishna 🙏")
   + '<div style="background:#0b1024;color:#ffe89a;font-family:Cormorant;font-weight:600;font-size:56px;border-radius:999px;padding:4px 30px">×14</div></div>'
   + '</div>'
   '<div style="position:absolute;z-index:2;left:96px;right:96px;top:1000px;text-align:center">'
   '<div style="font-family:Cormorant;font-size:64px;font-weight:500;line-height:1.1;color:#1a1410">Sunrise: 7:07.<br>The family group: <em>6:02.</em></div></div>')},
]}

# ================================================================== Dec 15 · product · Career burnout (Guidance)
POSTS["2026-12-15_guidance_career_burnout"] = {"end_cta": "LINK IN BIO", "slides": [
 {**PC, "motif": rings(540, 560, 4, 120, 150), "html": C(
   '<div class="eyebrow">Career burnout</div>'
   '<div class="title xl">Tired of the work, or of the <em>weight?</em></div><div class="rule"></div>'
   '<div class="body">Three ideas from the Bhagavad Gita for when work has taken more than it should.</div>')},
 {**PC, "html": verse_slide("नियतं कुरु कर्म त्वं कर्म ज्यायो ह्यकर्मणः ।", "niyataṃ kuru karma tvaṃ karma jyāyo hyakarmaṇaḥ",
   "Do thou perform obligatory action; for action is superior to inaction, and even the bare maintenance of thy body would not be possible if thou art inactive.",
   "Gita 3.8", eyebrow="01 · Keep the work that’s yours", qsize=44)
   .replace('<div class="cite">', '<div class="body sm">The answer to burnout isn’t doing nothing. It’s doing your part, steadily, and not everyone else’s.</div><div class="cite">')},
 {**PC, "html": verse_slide("कर्मण्येवाधिकारस्ते मा फलेषु कदाचन ।", "karmaṇyevādhikāraste mā phaleṣu kadācana",
   "Thy right is to work only; but never to the fruits thereof.", "Gita 2.47", eyebrow="02 · Put down the outcomes", qsize=52)
   .replace('<div class="cite">', '<div class="body sm">Much of the exhaustion comes from carrying results you were never in control of.</div><div class="cite">')},
 {**PN, "html": C(
   '<div class="eyebrow">03 · Try this week</div>'
   '<div class="title md">Small, <em>steady</em> changes.</div>'
   + cards([("1", "Two columns", "Write what you control on the left, everything else on the right. Work only from the left."),
            ("2", "A fixed stop time", "Gita 6.17 praises moderation in work and sleep. Pick a stop time for three days."),
            ("3", "One thing fully", "Finish one task completely before starting the next.")]))},
 {"html": feature("Where Mihira comes in", "Bring your <em>burnout</em> question.",
   'Guidance answers from the sacred texts, shows the sources it draws on, and ends with one practical step for today.', "ss_5.png",
   "“Why am I so tired of work I used to love?”")},
]}

# ================================================================== Dec 16 · value · Sun into Dhanu, one focus per rashi (night)
RASHIS = [
 ("Mesha", "Aries", 9, "Teachers and study", "Thank a teacher. Start the book you keep postponing."),
 ("Vrishabha", "Taurus", 8, "Inner work", "Review joint money or shared commitments. Journal what you’re holding."),
 ("Mithuna", "Gemini", 7, "Partnerships", "Plan one unhurried talk with your partner or closest collaborator."),
 ("Karka", "Cancer", 6, "Health and routine", "Fix one daily habit: sleep time, a walk, water."),
 ("Simha", "Leo", 5, "Creativity and study", "Give one hour a week to something you make for joy."),
 ("Kanya", "Virgo", 4, "Home and roots", "Call an elder. Clear one corner of your home."),
 ("Tula", "Libra", 3, "Courage and writing", "Send the message you’ve been drafting. Call a sibling."),
 ("Vrishchika", "Scorpio", 2, "Family and speech", "Speak gently at the family table. Track spending for a week."),
 ("Dhanu", "Sagittarius", 1, "Self and body", "Begin a morning routine: ten minutes of movement."),
 ("Makara", "Capricorn", 12, "Rest and retreat", "Schedule real rest. Give something away."),
 ("Kumbha", "Aquarius", 11, "Friends and goals", "Write three goals for 2027. Meet a friend you’ve lost touch with."),
 ("Meena", "Pisces", 10, "Work and public role", "Take one visible step at work. Ask for the feedback you need."),
]
def ordinal(n): return f"{n}{'th' if 11<=n<=13 else {1:'st',2:'nd',3:'rd'}.get(n%10,'th')}"
def rashi_slide(group, seed, last=False):
    items = "".join(
        f'<div class="card" style="padding:26px 34px"><div class="num gold up" style="font-size:58px;min-width:70px">{h}</div><div>'
        f'<div style="font-size:20px;letter-spacing:.24em;color:#8e93b8;font-weight:600;margin-bottom:6px">{ordinal(h).upper()} FROM YOUR MOON · {f.upper()}</div>'
        f'<h3>{r} <span style="font-weight:400;color:#8e93b8;font-size:34px">· {w}</span></h3><p>{a}</p></div></div>'
        for r, w, h, f, a in group)
    tail = '<div class="serif-i" style="font-size:40px">Which rashi are you? Comment below.</div>' if last else ""
    head = '<div class="eyebrow">Sun in Dhanu · 16 Dec – 14 Jan</div>'
    return {"motif": stars(50, seed), "html": C(f'{head}<div class="cards">{items}</div>{tail}', style="gap:30px;top:120px")}

POSTS["2026-12-16_sun_into_dhanu_rashis"] = {**NT, "end_cta": "COMMENT", "slides": [
 {"motif": stars(130, 41) + '<div style="position:absolute;z-index:1;left:390px;top:140px;width:300px;height:300px;border-radius:50%;'
   'background:radial-gradient(circle,#fff3c9 0%,#ffae42 38%,rgba(255,174,66,.0) 70%)"></div>'
   + wheel(1000, 540, 290), "html": C(
   '<div class="eyebrow">Sun enters Dhanu · today, 10:25 AM IST</div>'
   '<div class="title xl">One focus for <em>each rashi.</em></div><div class="rule"></div>'
   '<div class="body sm">Read for your Moon sign (rashi), not your Western sun sign. One area to tend and one action for the month the Sun spends in Dhanu.</div>',
   style="top:470px")},
 rashi_slide(RASHIS[0:3], 42), rashi_slide(RASHIS[3:6], 43), rashi_slide(RASHIS[6:9], 44), rashi_slide(RASHIS[9:12], 45, last=True),
]}

# ================================================================== Dec 16 · product · The Gita in 18 weeks
CHAPS = ["Arjuna’s Despair", "Knowledge", "Action", "Knowledge &amp; Action", "Renunciation", "Meditation",
         "Knowing the Divine", "The Imperishable", "The Royal Secret", "Divine Glories", "The Cosmic Form", "Devotion",
         "Field &amp; Knower", "The Three Gunas", "The Supreme Person", "Two Natures", "Three Kinds of Faith", "Liberation"]
POSTS["2026-12-16_gita_in_18_weeks"] = {"end_cta": "LINK IN BIO", "slides": [
 {**PC, "html": (
   '<div class="content" style="gap:26px">'
   '<div class="big gold" style="font-size:340px;font-style:normal;line-height:.85">18</div>'
   '<div class="eyebrow">Starts Gita Jayanti · Sun 20 Dec</div>'
   '<div class="title md">The whole Gita in <em>18 weeks.</em></div>'
   '<div class="body sm">One chapter a week. A few verses a day. Done by late April.</div></div>')},
 {**PN, "html": C(
   '<div class="eyebrow">How to read</div>'
   '<div class="title md">Three steps,<br>ten <em>minutes.</em></div>'
   + cards([("1", "Read the verse", "Aloud if you can. Sanskrit or your language, both count."),
            ("2", "Read the meaning", "One translation is enough. Don’t rush to commentary."),
            ("3", "Write one line", "“What does this ask of me today?” One sentence in a notebook.")]))},
 {**PN, "html": C(
   '<div class="eyebrow">Your 18 weeks · 20 Dec – 24 Apr</div>'
   '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:14px;width:100%">'
   + "".join(f'<div style="background:#fff;border:1px solid rgba(11,16,36,.1);border-radius:18px;padding:16px 20px;text-align:left">'
             f'<div style="font-size:18px;letter-spacing:.2em;color:#c4561f;font-weight:600">WEEK {i+1}</div>'
             f'<div style="font-family:Cormorant;font-size:31px;font-weight:600;color:#0b1024;line-height:1.08;margin-top:4px">{c}</div></div>'
             for i, c in enumerate(CHAPS))
   + '</div><div class="body sm">Week = chapter. Save this and tick them off.</div>', style="gap:24px;top:120px")},
 {"html": feature("Where Mihira comes in", "Stuck on a <em>verse?</em> Ask.",
   'In Guidance, ask what a verse means for your life. Mihira draws on the sacred texts, shows its sources, and ends with one practice for today.', "ss_5.png",
   "“What does 2.47 mean for my job?”", flip=True)},
]}

# ================================================================== Dec 17 · value · Gita 2.20 (parchment)
POSTS["2026-12-17_gita_2_20"] = {**PC, "slides": [
 {"motif": rings(540, 470, 4, 120, 150), "html": C(
   '<div class="deva" style="font-size:140px;line-height:1.2;font-weight:500">अजो नित्यः</div>'
   '<div class="eyebrow">Bhagavad Gita 2.20</div>'
   '<div class="title md">Never born.<br><em>Never dies.</em></div>'
   '<div class="body sm">For anyone carrying a loss this season.</div>')},
 {"html": C(
   '<div class="eyebrow">The verse</div>'
   '<div class="deva" style="font-size:36px;line-height:1.6">न जायते म्रियते वा कदाचिन्<br>नायं भूत्वा भविता वा न भूयः ।<br>अजो नित्यः शाश्वतोऽयं पुराणो<br>न हन्यते हन्यमाने शरीरे ॥</div>'
   '<div style="width:100%;border-top:1px solid rgba(154,101,0,.3);border-bottom:1px solid rgba(154,101,0,.3);padding:30px 10px">'
   '<div class="quote" style="font-style:italic;font-size:44px">“This is never born, nor does It die. … This is unborn, eternal, changeless, ever-Itself. It is not killed when the body is killed.”</div></div>'
   '<div class="cite">Tr. Swami Swarupananda, 1909</div>', style="gap:26px")},
 {"html": C(
   '<div class="eyebrow" style="margin-bottom:14px">Word by word</div>'
   + "".join(f'<div style="display:flex;justify-content:space-between;align-items:baseline;width:100%;border-bottom:1px solid rgba(154,101,0,.22);padding:15px 4px">'
             f'<span style="font-family:Cormorant;font-style:italic;font-size:48px;color:#7a4a00">{a}</span>'
             f'<span style="font-size:30px;color:#4a3f33;text-align:right">{b}</span></div>'
             for a, b in [("na jāyate", "is not born"), ("mriyate", "dies"), ("ajaḥ", "unborn"), ("nityaḥ", "eternal"),
                          ("śāśvataḥ", "changeless, lasting"), ("purāṇaḥ", "ancient"), ("na hanyate", "is not killed"),
                          ("śarīre", "in the body")]), style="gap:4px")},
 {"html": (
   '<div class="content left" style="gap:34px">'
   '<div class="eyebrow">Why Krishna says this</div>'
   '<div class="title md" style="text-align:left">Arjuna’s grief<br><em>came first.</em></div>'
   '<div style="display:flex;gap:30px;align-items:stretch"><div style="width:4px;background:#b8741a;border-radius:2px;flex:none"></div>'
   '<div class="body" style="text-align:left">At Kurukshetra, Arjuna sinks down, unable to face the people he loves. Krishna’s teaching begins here: what you truly are does not end when the body ends.</div></div></div>')},
 {"html": C(
   '<div class="eyebrow">What it offers in grief</div>'
   '<div class="title md">A wider view of<br><em>who they were.</em></div>'
   + cards([("i", "It doesn’t ask you to stop missing them", "The verse speaks about what they are, not about how you should feel."),
            ("ii", "Something was never touched", "The body ended. The verse says the self in it did not."),
            ("iii", "Hold both", "The loss is real. So, says Krishna, is what remains.")]))},
 {"motif": rings(540, 640, 4, 130, 140), "html": C(
   '<div class="eyebrow">Sit with this</div>'
   '<div class="title">Who are you <em>carrying</em> with you?</div>'
   '<div class="body sm">Write their name and one thing of theirs you still live by.</div>')},
]}

# ================================================================== Dec 17 · product · Holiday travel (Sacred Timing)
POSTS["2026-12-17_holiday_travel_muhurat"] = {"end_cta": "LINK IN BIO", "slides": [
 {**DAWN, "motif": stars(70, 51, 0, 560) + '<div style="position:absolute;z-index:1;left:0;right:0;top:1000px;height:2px;background:rgba(255,226,166,.5)"></div>'
   '<svg style="position:absolute;z-index:1;left:0;top:560px" width="1080" height="440"><path d="M40,400 C300,40 780,40 1040,400" fill="none" stroke="#ffe2a6" stroke-width="3" stroke-dasharray="6 14" opacity=".6"/>'
   '<circle cx="40" cy="400" r="10" fill="#ffe2a6"/><circle cx="1040" cy="400" r="10" fill="#ffe2a6"/></svg>', "html": C(
   '<div class="eyebrow">Holiday travel</div>'
   '<div class="title xl">Before you <em>leave home.</em></div>'
   '<div class="body" style="color:#e9dcc8">What the tradition looks at before a journey, and what you can still check tonight.</div>',
   style="top:110px;bottom:640px")},
 {**PN, "html": C(
   '<div class="eyebrow">What tradition checks</div>'
   '<div class="title md">Four things, <em>one glance.</em></div>'
   + rows([("WEEKDAY", "Each day carries a planet’s tone"), ("CHAUGHADIYA", "‘Char’, the moving part of the day, is favoured for travel"),
           ("RAHU KAAL", "Many avoid setting out in it"), ("YOU", "Leave rested, not rushed")],
          kcol="#c4561f", vcol="#0b1024", line="rgba(11,16,36,.14)", vsize=40), style="gap:30px")},
 {**PN, "html": C(
   '<div class="eyebrow">A calm departure</div>'
   '<div class="title md">The <em>practical</em> half.</div>'
   + cards([("1", "Pack the night before", "Morning panic is the worst start to any journey."),
            ("2", "A moment before the door", "A short prayer, a lamp, or just three slow breaths."),
            ("3", "Say a proper goodbye", "To whoever stays behind. Elders notice."),
            ("4", "Leave inside your window", "Not five minutes after it, sprinting.")]))},
 {"html": feature("Where Mihira comes in", "Find your <em>travel window.</em>",
   'Describe the trip, choose your dates, and Sacred Timing scans them for the most supportive windows from where you are.', "ss_2.png",
   "Flights, road trips, the long way home.", flip=True)},
]}

# ================================================================== Dec 18 · value · Nakshatra Ardra (night)
POSTS["2026-12-18_nakshatra_ardra"] = {**NT, "end_cta": "COMMENT", "slides": [
 {"motif": stars(140, 61), "html": (
   f'<div style="position:absolute;z-index:2;left:305px;top:110px">{orion_ardra(1.0)}</div>'
   '<div class="content" style="top:660px;gap:20px">'
   '<div class="eyebrow">Nakshatra 06 / 27</div>'
   '<div class="title xl"><em>Ardra</em></div>'
   '<div class="deva" style="font-size:46px;color:#ffe2a6">आर्द्रा</div>'
   '<div class="body sm">“The moist one”: Betelgeuse, the red star at Orion’s shoulder.</div></div>')},
 {"motif": stars(60, 62), "html": C(
   '<div class="eyebrow">At a glance</div>'
   + rows([("SPAN", "6°40′ – 20°00′ Mithuna"), ("RULER", "Rahu"), ("DEITY", "Rudra, the storm"), ("SYMBOL", "A teardrop"), ("RASHI", "Gemini (Mithuna)")], vsize=48))},
 {"motif": stars(80, 63) + rings(540, 680), "html": C(
   '<div class="eyebrow">The nature of the storm</div>'
   '<div class="title md">The rain that<br><em>clears the air.</em></div><div class="rule"></div>'
   '<div class="body">With Rudra as its deity, tradition links Ardra with intensity, upheaval and renewal. Its tears aren’t weakness: they are the storm after which things grow.</div>')},
 {"motif": stars(50, 64), "html": C(
   '<div class="eyebrow">The lesson in it</div>'
   '<div class="title md">Feel it fully.<br>Then <em>clear.</em></div>'
   + cards([("1", "Let it rain", "Name one hard feeling honestly, out loud or on paper."),
            ("2", "Tidy after the storm", "After a difficult day, put one thing back in order.")]))},
 {"motif": stars(130, 65), "html": (
   f'<div style="position:absolute;z-index:2;left:399px;top:130px;opacity:.9">{orion_ardra(0.6)}</div>'
   '<div class="content" style="top:500px">'
   '<div class="eyebrow">Your turn</div>'
   '<div class="title md">Is Ardra in<br><em>your chart?</em></div>'
   '<div class="body sm">Look for it as your Moon’s nakshatra or your ascendant’s. The Moon passes through Ardra on Thu 24 Dec. Next in the series: Punarvasu.</div></div>')},
]}

# ================================================================== Dec 18 · product · Where your energy goes (Daily)
POSTS["2026-12-18_daily_where_energy_goes"] = {"end_cta": "LINK IN BIO", "slides": [
 {**PN, "html": (
   '<div style="position:absolute;z-index:1;right:-60px;top:80px;font-family:Cormorant;font-weight:600;font-size:620px;line-height:1;color:#c4561f;opacity:.1">%</div>'
   '<div class="content left" style="gap:30px">'
   '<div class="eyebrow">A two-minute energy audit</div>'
   '<div class="title xl" style="text-align:left">Where your energy goes, <em>your day goes.</em></div>'
   '<div class="body" style="text-align:left">Grab a pen. Four areas, one honest score each.</div></div>')},
 {**PN, "html": C(
   '<div class="eyebrow">Score each from 1 to 5</div>'
   '<div style="width:100%;background:#fff;border-radius:28px;padding:20px 44px;box-shadow:0 20px 60px rgba(11,16,36,.12)">'
   + "".join(f'<div style="display:flex;align-items:center;justify-content:space-between;padding:26px 0;border-bottom:{"1px dashed rgba(11,16,36,.15)" if i<3 else "none"}">'
             f'<div style="text-align:left"><div style="font-size:21px;letter-spacing:.26em;color:#c4561f;font-weight:600">{a}</div>'
             f'<div style="font-family:Cormorant;font-size:40px;font-weight:600;color:#0b1024">{b}</div></div>'
             f'<div style="display:flex;gap:14px">' + "".join('<div style="width:44px;height:44px;border-radius:50%;border:3px solid #0b1024;opacity:.55"></div>' for _ in range(5)) + '</div></div>'
             for i, (a, b) in enumerate([("BODY", "Sleep, food, movement"), ("WORK", "Focus and progress"), ("RELATIONSHIPS", "Time with people"), ("MIND", "Calm and clarity")]))
   + '</div><div class="body sm">Don’t think too long. The first number is usually the true one.</div>', style="gap:30px")},
 {**PN, "html": C(
   '<div class="eyebrow">Now pick one</div>'
   '<div class="title md">The lowest score<br>gets <em>one action.</em></div>'
   '<div style="width:100%;background:#0b1024;border-radius:28px;padding:34px 44px;text-align:left">'
   '<div style="font-size:21px;letter-spacing:.26em;color:#ffae42;font-weight:600">RELATIONSHIPS · 2 / 5</div>'
   '<div style="font-family:Cormorant;font-size:54px;color:#F2EAD9;margin-top:8px">Call your sister</div>'
   '<div style="font-size:28px;color:#c9cbe0;margin-top:6px">7:00 PM, after dinner</div></div>'
   '<div class="body sm">Not the loudest area. The one that needs you. Give it a time, not just a wish.</div>')},
 {"html": feature("Where Mihira comes in", "Where to place <em>your energy.</em>",
   'Daily Alignment does this every morning: three focus areas drawn from your chart, each with an action and a time window.', "ss_1.png",
   "Three areas. Three actions. One day.")},
]}

# ================================================================== Dec 19 · value · Mokshada Ekadashi (night)
POSTS["2026-12-19_mokshada_ekadashi_story"] = {**NT, "slides": [
 {"motif": stars(110, 71) + crescent(540, 300, 140), "html": C(
   '<div class="eyebrow">Tomorrow · Sun 20 Dec</div>'
   '<div class="title xl">The Ekadashi of <em>liberation.</em></div><div class="rule"></div>'
   '<div class="body">Mokshada Ekadashi falls on Gita Jayanti this year. In the Americas, it’s today.</div>', style="top:520px")},
 {"motif": stars(70, 72) + moon(860, 250, 200, "full"), "html": (
   '<div class="content left" style="gap:30px">'
   '<div class="eyebrow">As the story is told</div>'
   '<div class="title md" style="text-align:left">A king’s<br><em>troubling dream.</em></div>'
   '<div style="display:flex;gap:30px;align-items:stretch"><div style="width:4px;background:#ffe89a;border-radius:2px;flex:none"></div>'
   '<div class="body" style="text-align:left">King Vaikhanasa dreams that his late father is suffering. He wakes shaken, and goes to the sage Parvata to ask what a son can do.</div></div></div>')},
 {"motif": stars(80, 73) + rings(540, 660), "html": C(
   '<div class="eyebrow">The sage’s answer</div>'
   '<div class="title md">Keep this Ekadashi.<br>Give its <em>merit away.</em></div><div class="rule"></div>'
   '<div class="body">Parvata tells him to keep the Ekadashi of the bright half of Margashirsha and offer its merit to his father. The king fasts and prays, gives the merit away, and his father is freed.</div>')},
 {"motif": stars(60, 74), "html": C(
   '<div class="eyebrow">How people keep it</div>'
   '<div class="title md">Three simple parts.</div>'
   + cards([("1", "Set grains aside", "Many skip rice, wheat and beans; some fast fully, others take fruit and milk."),
            ("2", "Read the Gita", "It’s Gita Jayanti too. Even one verse counts."),
            ("3", "Remember your ancestors", "A lamp or a quiet prayer for those who have gone.")]))},
 {"motif": stars(120, 75) + crescent(540, 1060, 90), "html": C(
   '<div class="eyebrow">One thing to know</div>'
   '<div class="title sm">Ekadashi runs <em>10:09 PM Sat</em><br>to <em>8:15 PM Sun</em> in Delhi.</div><div class="rule"></div>'
   '<div class="body sm">Local times differ by city, so check yours. If you are pregnant, unwell or on medication, talk to your doctor before fasting.</div>'
   '<div class="serif-i">Who will you remember tomorrow?</div>', style="top:110px;bottom:400px")},
]}

# ================================================================== Dec 19 · product · Ask the Gita (Guidance)
def note(n, h, p):
    return (f'<div style="display:flex;gap:22px;align-items:flex-start"><div style="width:52px;height:52px;border-radius:50%;background:#ffae42;color:#0b1024;'
            f'display:flex;align-items:center;justify-content:center;font-weight:700;font-size:24px;flex:none">{n}</div>'
            f'<div><div style="font-family:Cormorant;font-size:40px;font-weight:600;color:#F2EAD9;line-height:1.1">{h}</div>'
            f'<div style="font-size:26px;color:#cfc3b1;line-height:1.4;margin-top:4px">{p}</div></div></div>')

POSTS["2026-12-19_guidance_ask_the_gita"] = {"end_cta": "LINK IN BIO", "slides": [
 {"html": (
   '<div class="content top" style="top:120px;gap:24px"><div class="eyebrow">Gita Jayanti eve</div>'
   '<div class="title">Ask the Gita a<br><em>real question.</em></div>'
   '<div class="body sm">Not “what does chapter 2 say”. The question you’d only ask at 2 AM.</div></div>'
   f'<div style="position:absolute;z-index:2;left:370px;top:640px">{phone("ss_3.png", 340, 0)}</div>'), "cta": "SWIPE &nbsp;→"},
 {"glow": "glow-right", "html": (
   '<div class="content top" style="top:120px;gap:30px"><div class="eyebrow">One real exchange</div>'
   '<div class="title md">How an answer <em>is built.</em></div>'
   '<div class="row" style="margin-top:10px;align-items:flex-start">'
   + phone("ss_5.png", 340) +
   '<div style="flex:1;display:flex;flex-direction:column;gap:34px;text-align:left;padding-top:30px">'
   + note(1, "Your question", "“How do I carry grief without losing myself?”")
   + note(2, "Sources shown", "This answer draws on 3 texts.")
   + note(3, "Plain guidance", "What the texts say, for your life now.")
   + note(4, "A practice", "One step you can take today.")
   + '</div></div></div>')},
 {**PC, "html": C(
   '<div class="eyebrow">Why sources matter</div>'
   '<div class="title md">You can always<br>go back to <em>the verse.</em></div>'
   '<div style="width:100%;background:#f1eadc;border:1px solid rgba(154,101,0,.22);border-radius:24px;padding:34px 40px;text-align:left">'
   '<div class="cite" style="margin-bottom:14px">Bhagavad Gita 2.14</div>'
   '<div class="quote" style="font-style:italic;font-size:40px">“… They have a beginning and an end. They are impermanent in their nature. Bear them patiently, O descendant of Bharata.”</div>'
   '<div style="font-size:22px;color:#8a7a64;margin-top:14px">Tr. Swami Swarupananda, 1909</div></div>'
   '<div class="body sm">Guidance grounds what it says in the sacred texts and shows where it comes from, so you can read the source yourself.</div>')},
 {"glow": "glow-center", "motif": wheel(1000, 540, 640), "html": C(
   '<div class="eyebrow">Grounded · Interpreted · Practical</div>'
   '<div class="title">Bring your question <em>tonight.</em></div><div class="rule"></div>'
   '<div class="body">Guidance in Mihira: answers grounded in sacred texts, interpreted for modern life, ending in a practical step for today.</div>'
   '<div class="serif-i">Link in bio.</div>')},
]}

# ================================================================== Dec 20 · value · Gita Jayanti (parchment)
def gverse(eyebrow, deva, text, ref, line):
    return {"html": C(
        f'<div class="eyebrow">{eyebrow}</div>'
        f'<div class="deva" style="font-size:40px">{deva}</div>'
        '<div style="width:100%;border-top:1px solid rgba(154,101,0,.3);border-bottom:1px solid rgba(154,101,0,.3);padding:34px 10px">'
        f'<div class="quote" style="font-style:italic;font-size:48px">“{text}”</div></div>'
        f'<div class="cite">{ref} · Tr. Swami Swarupananda, 1909</div>'
        f'<div class="body sm">{line}</div>', style="gap:28px")}

POSTS["2026-12-20_gita_jayanti"] = {**PC, "end_cta": "COMMENT", "slides": [
 {"motif": rings(540, 640, 5, 110, 120), "html": C(
   '<div class="eyebrow">Gita Jayanti · Sun 20 Dec</div>'
   '<div class="title xl">The day the <em>Gita</em> was spoken.</div><div class="rule"></div>'
   '<div class="body">Traditionally kept on Margashirsha Shukla Ekadashi, the day Krishna spoke to Arjuna at Kurukshetra. In California, it’s Sat 19 Dec.</div>')},
 {"html": C(
   '<div class="eyebrow">The Gita in numbers</div>'
   '<div style="display:flex;flex-direction:column;gap:10px;width:100%">'
   + "".join(f'<div style="display:flex;align-items:baseline;gap:40px;border-bottom:1px solid rgba(154,101,0,.22);padding:10px 20px">'
             f'<div class="gold" style="font-family:Cormorant;font-weight:600;font-size:170px;line-height:1;font-style:normal;min-width:330px;text-align:right">{n}</div>'
             f'<div style="text-align:left"><div style="font-family:Cormorant;font-size:54px;font-weight:600;color:#1f1710">{a}</div>'
             f'<div style="font-size:28px;color:#4a3f33">{b}</div></div></div>'
             for n, a, b in [("700", "verses", "in the Mahabharata’s Bhishma Parva"), ("18", "chapters", "each called a yoga"), ("1", "conversation", "a teacher and a friend in doubt")])
   + '</div>', style="gap:20px")},
 gverse("Read one verse today · 01", "कर्मण्येवाधिकारस्ते मा फलेषु कदाचन ।",
        "Thy right is to work only; but never to the fruits thereof.", "Gita 2.47", "For anyone anxious about results."),
 gverse("Read one verse today · 02", "उद्धरेदात्मनाऽऽत्मानं नात्मानमवसादयेत् ।",
        "A man should uplift himself by his own self, so let him not weaken this self.", "Gita 6.5", "For a day you need to be your own friend."),
 gverse("Read one verse today · 03", "सर्वधर्मान्परित्यज्य मामेकं शरणं व्रज ।",
        "Relinquishing all Dharmas take refuge in Me alone; I will liberate thee from all sins; grieve not.", "Gita 18.66", "For when you have tried everything."),
 {"motif": rings(540, 640, 4, 130, 140), "html": C(
   '<div class="eyebrow">Your turn</div>'
   '<div class="title">Which verse will you <em>read today?</em></div>'
   '<div class="body sm">Comment 2.47, 6.5 or 18.66, or the verse that has stayed with you.</div>')},
]}

# ================================================================== Dec 20 · product · A verse every morning (Daily)
POSTS["2026-12-20_daily_verse"] = {"end_cta": "LINK IN BIO", "slides": [
 {**PC, "motif": rings(540, 560, 4, 120, 150), "html": C(
   '<div class="eyebrow">A verse every morning</div>'
   '<div class="title xl">Two minutes with <em>one verse.</em></div><div class="rule"></div>'
   '<div class="body">On Gita Jayanti, a small way to keep the Gita for the rest of the year.</div>')},
 {**PN, "html": C(
   '<div class="eyebrow">Three ways to sit with it</div>'
   '<div class="title md">Read. Notice. <em>Act.</em></div>'
   + cards([("1", "Read it aloud", "The sound slows you down. Twice if it’s short."),
            ("2", "Find the word that stays", "Circle one word and carry it into the day."),
            ("3", "Turn it into one action", "Something you can do before lunch.")]))},
 {**PC, "html": C(
   '<div class="eyebrow">Try it with Gita 6.5</div>'
   '<div class="quote" style="font-style:italic;font-size:48px">“… For this self is the friend of oneself, and this self is the enemy of oneself.”</div>'
   '<div class="cite">Tr. Swami Swarupananda, 1909</div>'
   '<div class="grid2" style="grid-template-columns:1fr 1fr 1fr">'
   '<div class="cell"><div class="k">Read</div><div class="v" style="font-size:34px">Aloud, twice</div></div>'
   '<div class="cell"><div class="k">Word</div><div class="v" style="font-size:34px">“Friend”</div></div>'
   '<div class="cell"><div class="k">Action</div><div class="v" style="font-size:34px">Talk to yourself kindly today</div></div>'
   '</div>', style="gap:30px")},
 {"html": feature("Where Mihira comes in", "A verse waits <em>every morning.</em>",
   'Daily opens with a verse from the Gita and a Reflect prompt, then three focus areas for your day, each with an action and a time window.', "ss_1.png",
   "Start the day with one verse.", flip=True)},
]}
