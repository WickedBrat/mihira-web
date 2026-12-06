"""Batch C: Dec 21-27 2026."""
import math
from render import wheel, moon, rings, stars, screen_uri
from posts import C, phone, feature, crescent, orion, q

NIGHT = {"theme": "t-night", "glow": "bg-night"}
PARCH = {"theme": "t-parchment", "glow": "bg-parchment"}
PAPER = {"theme": "t-paper", "glow": "bg-paper"}
SAFF = {"theme": "t-saffron", "glow": "bg-saffron"}
DAWN = {"theme": "t-night", "glow": "bg-dawn"}
POSTS = {}


def cards(items, num_cls="num gold up"):
    return '<div class="cards">' + "".join(
        f'<div class="card"><div class="{num_cls}">{n}</div><div><h3>{h}</h3><p>{p}</p></div></div>' for n, h, p in items) + '</div>'


def rows(items, kc="#c4561f", vc="#0b1024", bc="rgba(11,16,36,.14)", ks=23, vs=44):
    return '<div style="width:100%;display:flex;flex-direction:column">' + "".join(
        f'<div style="display:flex;justify-content:space-between;align-items:baseline;gap:30px;padding:20px 6px;border-bottom:1px solid {bc}">'
        f'<span style="font-size:{ks}px;letter-spacing:.24em;color:{kc};font-weight:600;white-space:nowrap">{a}</span>'
        f'<span style="font-family:Cormorant;font-size:{vs}px;color:{vc};text-align:right;line-height:1.15">{b}</span></div>'
        for a, b in items) + '</div>'


def flame(x, y, s=1.0):
    """Candle with a soft flame, centred at x, flame tip at y."""
    w = int(120 * s)
    return (f'<div style="position:absolute;z-index:1;left:{x-int(260*s)}px;top:{y-int(200*s)}px;width:{int(520*s)}px;height:{int(520*s)}px;'
            f'border-radius:50%;background:radial-gradient(circle,rgba(255,214,140,.55),rgba(255,174,66,.18) 40%,transparent 70%)"></div>'
            f'<div style="position:absolute;z-index:2;left:{x-int(22*s)}px;top:{y}px;width:{int(44*s)}px;height:{int(90*s)}px;'
            f'border-radius:50% 50% 50% 50% / 70% 70% 30% 30%;background:radial-gradient(ellipse at 50% 75%,#fff8e0 0%,#ffd27a 40%,#ff9a2e 80%);'
            f'box-shadow:0 0 40px rgba(255,190,90,.9)"></div>'
            f'<div style="position:absolute;z-index:2;left:{x-2}px;top:{y+int(80*s)}px;width:4px;height:{int(18*s)}px;background:#3a2a1a"></div>'
            f'<div style="position:absolute;z-index:2;left:{x-w//2}px;top:{y+int(96*s)}px;width:{w}px;height:{int(260*s)}px;border-radius:12px 12px 6px 6px;'
            f'background:linear-gradient(90deg,#e9dcc4,#fff6e4 45%,#d8c7a8)"></div>')


# ================================================================== Dec 21 · value · tratak (dawn)
POSTS["2026-12-21_tratak_how_to"] = {**DAWN, "slides": [
 {"motif": stars(40, 21, 0, 500) + flame(540, 760, 1.0), "html": C(
   '<div class="eyebrow">Tratak · candle gazing</div>'
   '<div class="title xl">Focus, in<br><em>three steps.</em></div>'
   '<div class="body" style="color:#e9dcc8">An old yogic practice for a steadier gaze and a quieter mind.</div>',
   style="top:110px;bottom:640px")},
 {"theme": "t-paper", "glow": "bg-paper", "html": C(
   '<div class="eyebrow">The setup</div>'
   '<div class="title md">Sit, and put the flame<br>at <em>eye level.</em></div>'
   '<svg width="860" height="430" viewBox="0 0 860 430">'
   '<line x1="40" y1="380" x2="820" y2="380" stroke="#0b1024" stroke-opacity=".25" stroke-width="2"/>'
   '<circle cx="190" cy="150" r="46" fill="none" stroke="#0b1024" stroke-width="4"/>'
   '<path d="M190 196 L190 300 M120 380 Q190 300 260 380 M190 230 L130 300 M190 230 L250 300" stroke="#0b1024" stroke-width="4" fill="none" stroke-linecap="round"/>'
   '<line x1="222" y1="150" x2="640" y2="150" stroke="#c4561f" stroke-width="3" stroke-dasharray="10 10"/>'
   '<rect x="618" y="190" width="44" height="190" rx="6" fill="#efe3cc" stroke="#0b1024" stroke-width="3"/>'
   '<path d="M640 120 C626 146 626 168 640 182 C654 168 654 146 640 120Z" fill="#ffae42"/>'
   '<line x1="640" y1="182" x2="640" y2="190" stroke="#0b1024" stroke-width="3"/>'
   '<text x="430" y="130" font-family="Inter" font-size="22" letter-spacing="3" fill="#c4561f" text-anchor="middle">ARM\'S LENGTH · 60–90 CM</text>'
   '<text x="190" y="420" font-family="Inter" font-size="20" letter-spacing="3" fill="#4b5270" text-anchor="middle">SPINE TALL</text>'
   '<text x="640" y="420" font-family="Inter" font-size="20" letter-spacing="3" fill="#4b5270" text-anchor="middle">STILL AIR, DIM ROOM</text>'
   '</svg>'
   '<div class="body sm">A quiet room with no draught, so the flame stays still. Glasses off if you can see the flame clearly without them.</div>',
   style="gap:26px")},
 {**NIGHT, "motif": stars(60, 22), "html": C(
   '<div class="eyebrow">The practice</div>'
   '<div class="title md">Three steps.</div>'
   + cards([("1", "Gaze", "Look softly at the tip of the flame for about a minute. Blink when you need to; never force it."),
            ("2", "Close and hold", "Close your eyes. Watch the after-image of the flame until it fades."),
            ("3", "Rest", "Cup warm palms over your eyes for a few breaths, then open them slowly.")]))},
 {"theme": "t-paper", "glow": "bg-paper", "html": C(
   '<div class="eyebrow">Start small</div>'
   '<div class="title md">Add a minute<br>a <em>week.</em></div>'
   '<div class="grid2">'
   '<div class="cell"><div class="k">Week 1</div><div class="v">1 minute<small>gaze, then close and hold</small></div></div>'
   '<div class="cell"><div class="k">Week 2</div><div class="v">2 minutes<small>same seat, same time</small></div></div>'
   '<div class="cell"><div class="k">Week 3</div><div class="v">3 minutes<small>notice the mind settle</small></div></div>'
   '<div class="cell"><div class="k">After</div><div class="v">Stay at 3–5<small>longer isn’t better</small></div></div>'
   '</div>'
   '<div class="body sm">Evening, before bed, or at sunset works well for many people.</div>')},
 {**NIGHT, "motif": stars(90, 23), "cta": "SAVE THIS", "html": C(
   '<div class="eyebrow">Before you try it</div>'
   '<div class="title md">Look after<br>your <em>eyes.</em></div><div class="rule"></div>'
   '<div class="body">Skip tratak if you have epilepsy or are sensitive to flickering light, or have glaucoma or another eye condition, unless your doctor says it’s fine. Stop if your eyes hurt or strain. Never leave a candle burning unattended.</div>'
   '<div class="serif-i">Save this for tonight.</div>')},
]}

# ================================================================== Dec 21 · product · restless mind (Guidance)
POSTS["2026-12-21_guidance_restless_mind"] = {"end_cta": "LINK IN BIO", "slides": [
 {**PARCH, "motif": rings(540, 470, 4, 120, 150), "html": C(
   '<div class="deva" style="font-size:130px;line-height:1.2;font-weight:500">चञ्चलम्</div>'
   '<div class="eyebrow">Restless · Bhagavad Gita 6.26</div>'
   '<div class="title md">When the mind<br><em>won’t settle.</em></div>'
   '<div class="body sm">Krishna’s instruction is simpler than you’d think.</div>')},
 {**PARCH, "html": C(
   '<div class="eyebrow">The verse</div>'
   '<div class="deva">यतो यतो निश्चरति मनश्चञ्चलमस्थिरम् ।<br>ततस्ततो नियम्यैतदात्मन्येव वशं नयेत् ॥</div>'
   '<div style="width:100%;border-top:1px solid rgba(154,101,0,.3);border-bottom:1px solid rgba(154,101,0,.3);padding:40px 10px">'
   '<div class="quote" style="font-style:italic">“Through whatever reason the restless, unsteady mind wanders away, let him curbing it from that, bring it under the subjugation of the Self alone.”</div></div>'
   '<div class="cite">Tr. Swami Swarupananda, 1909</div>'
   '<div class="body sm">In plain words: wherever it wanders, bring it back. Every time.</div>')},
 {**PAPER, "html": C(
   '<div class="eyebrow">Three small drills</div>'
   '<div class="title md">Practise the <em>return.</em></div>'
   + cards([("1", "Count ten breaths", "When you lose count, notice it and start again at one. The restart is the practice."),
            ("2", "One task, twenty minutes", "One tab, one job. When you drift, say “back” and return."),
            ("3", "Same seat, same time", "Five minutes daily beats an hour once a week.")]))},
 {"html": feature("Where Mihira comes in", "“Restless Mind” is a <em>starting point.</em>",
   'When you begin, Mihira asks what brings you here. Restless Mind is one of five answers, and your guidance starts from it.', "ss_7.png",
   "Start where you are.")},
 {"glow": "glow-right", "html": feature("Guidance", "Bring the <em>real question.</em>",
   'Ask in your own words. Mihira answers from the sacred texts, shows its sources, and ends with one practice for today.', "ss_5.png",
   "“Why can’t I switch off at night?”", flip=True)},
]}

# ================================================================== Dec 22 · value · meme (saffron single)
POSTS["2026-12-22_kharmas_new_car_waits"] = {**SAFF, "end_cta": "TAG YOUR DAD", "slides": [
 {"html": (
   '<div class="content" style="top:110px;bottom:200px;gap:24px;align-items:stretch;justify-content:flex-start">'
   '<div class="eyebrow" style="text-align:center;color:#5c3f00">Kharmas · 16 Dec – 14 Jan</div>'
   '<div class="who" style="text-align:left;color:#5c3f00;margin-top:16px">Car dealership</div>'
   '<div class="bubble them" style="background:#fff7ed;border:none;color:#1a1410">🚗 YEAR-END OFFER! Zero down payment. Free accessories. Offer ends 31 Dec!!</div>'
   '<div class="bubble them" style="background:#fff7ed;border:none;color:#1a1410">Sir, shall I book the test drive?</div>'
   '<div class="who" style="text-align:right;color:#5c3f00;margin-top:16px">Papa</div>'
   '<div class="bubble me" style="background:#0b1024;color:#F2EAD9">After Makar Sankranti.</div>'
   '<div class="title md" style="text-align:center;margin-top:50px">Some offers end on 31 Dec.<br><em>Papa’s calendar</em> doesn’t.</div>'
   '</div>')},
]}

# ================================================================== Dec 22 · product · weekday lords (Sacred Timing)
DAYS = [("SUN", "Ravivar", "Surya", "Health, authority, meeting elders"),
        ("MON", "Somvar", "Chandra", "Home, family, care"),
        ("TUE", "Mangalvar", "Mangala", "Courage, hard physical work"),
        ("WED", "Budhvar", "Budha", "Learning, writing, trade"),
        ("THU", "Guruvar", "Guru", "Study, teachers, ceremonies"),
        ("FRI", "Shukravar", "Shukra", "Art, relationships, comforts"),
        ("SAT", "Shanivar", "Shani", "Discipline, service, finishing")]
POSTS["2026-12-22_weekday_lords"] = {"end_cta": "LINK IN BIO", "slides": [
 {**DAWN, "motif": stars(60, 24, 0, 600), "html": (
   '<div class="content" style="top:110px;bottom:360px;gap:20px">'
   '<div class="big gold" style="font-size:340px;font-style:normal">7</div>'
   '<div class="eyebrow">Vara · the weekday</div>'
   '<div class="title">Every weekday<br>has a <em>planet.</em></div>'
   '<div class="body" style="color:#e9dcc8">The names say it: Ravi-var, Som-var, Mangal-var…</div></div>')},
 {**PAPER, "html": C(
   '<div class="eyebrow">Traditional associations</div>'
   '<div style="width:100%;background:#fff;border-radius:28px;padding:14px 36px;box-shadow:0 20px 60px rgba(11,16,36,.10)">'
   + "".join(f'<div style="display:flex;align-items:center;gap:26px;padding:16px 0;border-bottom:{"1px solid rgba(11,16,36,.10)" if i < 6 else "none"};text-align:left">'
             f'<div style="width:84px;font-size:22px;letter-spacing:.2em;color:#c4561f;font-weight:600">{a}</div>'
             f'<div style="width:300px"><div style="font-family:Cormorant;font-size:40px;font-weight:600;color:#0b1024;line-height:1">{b}</div>'
             f'<div style="font-size:21px;color:#6d7390;letter-spacing:.1em">{c.upper()}</div></div>'
             f'<div style="flex:1;font-size:26px;color:#2b3352;line-height:1.3">{d}</div></div>'
             for i, (a, b, c, d) in enumerate(DAYS))
   + '</div>', style="gap:28px;top:120px")},
 {"glow": "glow-center", "motif": wheel(1000, 540, 640), "html": C(
   '<div class="eyebrow">Why it matters for timing</div>'
   '<div class="title md">The weekday is one<br>of <em>five limbs.</em></div>'
   + cards([("1", "Tithi, vara, nakshatra…", "A muhurat weighs the lunar day, weekday, Moon’s star, yoga and karana together."),
            ("2", "Not a verdict alone", "A “good” weekday doesn’t rescue a poor tithi, or the other way round."),
            ("3", "Fit the work to the day", "Plan the hard conversation, the study block or the launch where it fits.")]))},
 {"html": feature("Sacred Timing", "Let the calendar do <em>the weighing.</em>",
   'Describe what you’re planning and pick a date range. Mihira scans it for the most supportive windows where you are.', "ss_2.png",
   "Weekday, tithi, nakshatra: in one place.", flip=True)},
]}

# ================================================================== Dec 23 · value · Dattatreya (night)
GURUS = ["Earth", "Air", "Sky", "Water", "Fire", "Moon", "Sun", "Pigeon", "Python", "Ocean", "Moth", "Honeybee",
         "Elephant", "Honey-gatherer", "Deer", "Fish", "Pingala", "Osprey", "Child", "Maiden", "Arrow-maker", "Serpent", "Spider", "Wasp"]
FULLMOON = ('<div style="position:absolute;z-index:1;left:390px;top:120px;width:300px;height:300px;border-radius:50%;'
            'background:radial-gradient(circle at 42% 38%,#fff6dc,#f3d79a 55%,#d9a94d);box-shadow:0 0 120px rgba(255,226,166,.55)"></div>')
POSTS["2026-12-23_dattatreya_24_gurus"] = {**NIGHT, "end_cta": "COMMENT", "slides": [
 {"motif": stars(110, 31) + FULLMOON, "html": C(
   '<div class="eyebrow">Dattatreya Jayanti · Wed 23 Dec</div>'
   '<div class="title xl">The sage with<br><em>24 teachers.</em></div>'
   '<div class="body">None of them knew they were teaching him.</div>', style="top:470px")},
 {"motif": stars(60, 32) + rings(540, 640), "html": C(
   '<div class="eyebrow">Who is Dattatreya?</div>'
   '<div class="title md">Three gods,<br><em>one form.</em></div><div class="rule"></div>'
   '<div class="body">Born to the sage Atri and Anasuya, Dattatreya is honoured as Brahma, Vishnu and Shiva in one form. His day falls on the full moon of Margashirsha: today.</div>'
   '<div class="body sm">In the Bhagavata Purana, a wandering ascetic, identified as Dattatreya, tells King Yadu that he learned from 24 gurus found in nature and ordinary life.</div>')},
 {"motif": stars(40, 33), "html": C(
   '<div class="eyebrow">The 24 gurus</div>'
   '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;width:100%">'
   + "".join(f'<div style="background:rgba(255,255,255,.05);border:1px solid rgba(200,210,255,.16);border-radius:16px;padding:16px 10px;text-align:center">'
             f'<div style="font-size:18px;letter-spacing:.2em;color:#ffe89a">{i+1:02d}</div>'
             f'<div style="font-family:Cormorant;font-size:34px;color:#F2EAD9;line-height:1.1">{g}</div></div>' for i, g in enumerate(GURUS))
   + '</div><div class="body sm">Bhagavata Purana, Book 11</div>', style="gap:26px;top:120px")},
 {"motif": stars(50, 34), "html": C(
   '<div class="eyebrow">Three of the lessons</div>'
   '<div class="title md">What they <em>taught.</em></div>'
   + cards([("i", "The earth: patience", "It is dug, walked on and burned, and still it gives. Steadiness when people press on you."),
            ("ii", "The honeybee: take the essence", "It sips a little from many flowers. Learn from every teacher; keep only what’s true."),
            ("iii", "The child: simple joy", "Content without worry or pride. Happiness that doesn’t wait for a reason.")]))},
 {"motif": stars(120, 35) + crescent(540, 1040, 90), "html": C(
   '<div class="eyebrow">Your turn</div>'
   '<div class="title">Who taught you something <em>without knowing it?</em></div>'
   '<div class="body sm">A stranger, an animal, a river, a child. Tell us below.</div>', style="top:110px;bottom:420px")},
]}

# ================================================================== Dec 23 · product · griha pravesh (brief)
HOUSE = ('<div class="motif" style="left:340px;top:560px;opacity:.9;z-index:1"><svg width="400" height="360" viewBox="0 0 400 360" fill="none" stroke="#1a1410" stroke-width="5" stroke-linejoin="round">'
         '<path d="M30 170 L200 30 L370 170"/><path d="M70 140 V330 H330 V140"/><path d="M165 330 V230 H235 V330"/>'
         '<circle cx="200" cy="120" r="22"/><path d="M150 200 h-40 v-40 h40z M290 200 h-40 v-40 h40z"/></svg></div>'
         '<div style="position:absolute;z-index:1;left:520px;top:840px;width:40px;height:60px;border-radius:50% 50% 50% 50%/70% 70% 30% 30%;background:#fff3d0;box-shadow:0 0 50px #fff0b0"></div>')
POSTS["2026-12-23_muhurat_griha_pravesh"] = {"end_cta": "LINK IN BIO", "slides": [
 {"glow": "bg-dawn", "theme": "t-night", "motif": stars(50, 36, 0, 420) + HOUSE, "html": C(
   '<div class="eyebrow">Griha pravesh · entering a new home</div>'
   '<div class="title">Moving in<br>after <em>15 Jan?</em></div>'
   '<div class="body" style="color:#e9dcc8">What a griha pravesh muhurat actually looks at, in plain words.</div>', style="top:110px;bottom:780px")},
 {**PAPER, "html": C(
   '<div class="eyebrow">Four things a muhurat weighs</div>'
   '<div class="grid2">'
   '<div class="cell"><div class="k">Tithi</div><div class="v">The lunar day<small>Many avoid the “empty” tithis (4th, 9th, 14th) and Amavasya.</small></div></div>'
   '<div class="cell"><div class="k">Nakshatra</div><div class="v">The Moon’s star<small>Steady, gentle stars such as Rohini and the three Uttaras are often preferred.</small></div></div>'
   '<div class="cell"><div class="k">Vara</div><div class="v">The weekday<small>Monday, Wednesday, Thursday and Friday are commonly chosen.</small></div></div>'
   '<div class="cell"><div class="k">Lagna</div><div class="v">The rising sign<small>At the moment you step in. Fixed, steady signs are often favoured.</small></div></div>'
   '</div><div class="body sm">Family tradition and your priest may weigh these differently.</div>', style="gap:30px")},
 {"glow": "bg-night", "theme": "t-night", "motif": stars(70, 37), "html": C(
   '<div class="eyebrow">Why not now?</div>'
   '<div class="title md">Kharmas pauses<br><em>new beginnings.</em></div><div class="rule"></div>'
   '<div class="body">With the Sun in Dhanu (16 Dec – 14 Jan), families hold off on weddings and house-warmings. Makar Sankranti is observed on 15 Jan, and new starts resume.</div>'
   '<div class="body sm">Use the wait: pick dates, book the priest, and plan the move.</div>')},
 {"glow": "glow-center", "html": C(
   '<div class="eyebrow">Plan ahead</div>'
   '<div class="title md">The first weeks after<br>Kharmas fill <em>fast.</em></div>'
   + cards([("1", "Shortlist a range", "Pick the weeks that work for family and work, after 15 Jan."),
            ("2", "Find the windows", "Narrow down the most supportive days and times in that range."),
            ("3", "Confirm locally", "Times depend on your city’s sunrise. Check with your family priest.")]))},
 {"html": feature("Sacred Timing", "Find the <em>right window.</em>",
   'Describe what you’re planning, choose a date range after 15 Jan, and Mihira scans it for the most supportive windows where you live.', "ss_2.png",
   "“Griha pravesh, late January.”")},
]}

# ================================================================== Dec 24 · value · Gita 6.35 (parch)
POSTS["2026-12-24_gita_6_35"] = {**PARCH, "end_cta": "COMMENT", "slides": [
 {"motif": rings(540, 470, 4, 120, 150), "html": C(
   '<div class="deva" style="font-size:118px;line-height:1.25;font-weight:500">अभ्यास · वैराग्य</div>'
   '<div class="eyebrow">Bhagavad Gita 6.35</div>'
   '<div class="title md">The restless mind,<br>and <em>the method.</em></div>'
   '<div class="body sm">Krishna doesn’t deny the problem. He gives two tools.</div>')},
 {"html": C(
   '<div class="eyebrow">The verse</div>'
   '<div class="deva">असंशयं महाबाहो मनो दुर्निग्रहं चलं ।<br>अभ्यासेन तु कौन्तेय वैराग्येण च गृह्यते ॥</div>'
   '<div class="translit">asaṃśayaṃ mahābāho mano durnigrahaṃ calaṃ<br>abhyāsena tu kaunteya vairāgyeṇa ca gṛhyate</div>'
   '<div style="width:100%;border-top:1px solid rgba(154,101,0,.3);border-bottom:1px solid rgba(154,101,0,.3);padding:40px 10px">'
   '<div class="quote" style="font-style:italic">“Without doubt, O mighty-armed, the mind is restless, and difficult to control; but through practice and renunciation, O son of Kunti, it may be governed.”</div></div>'
   '<div class="cite">Tr. Swami Swarupananda, 1909</div>')},
 {"html": (
   '<div class="content left" style="gap:34px">'
   '<div class="eyebrow">Why Krishna says this</div>'
   '<div class="title md" style="text-align:left">Arjuna says the mind<br>is like <em>the wind.</em></div>'
   '<div style="display:flex;gap:30px;align-items:stretch"><div style="width:4px;background:#b8741a;border-radius:2px;flex:none"></div>'
   '<div class="body" style="text-align:left">Just before this, Arjuna admits he can’t hold his mind still any more than he could hold the wind. Krishna’s first word is “asaṃśayam”: no doubt, you’re right. Then he gives the method.</div></div></div>')},
 {**PAPER, "html": (
   '<div class="content" style="gap:30px">'
   '<div class="eyebrow">Two tools, one drill each</div>'
   '<div style="display:grid;grid-template-columns:1fr 1fr;gap:22px;width:100%">'
   + "".join(f'<div style="background:{bg};border-radius:28px;padding:38px 34px;text-align:left;display:flex;flex-direction:column;gap:18px;box-shadow:0 14px 40px rgba(11,16,36,.08)">'
             f'<div style="font-family:NotoDeva;font-size:44px;color:{fg2}">{dv}</div>'
             f'<div style="font-family:Cormorant;font-size:58px;font-weight:600;line-height:1;color:{fg}">{t}</div>'
             f'<div style="font-size:21px;letter-spacing:.24em;color:{acc};font-weight:600">{sub}</div>'
             f'<div style="font-size:27px;line-height:1.45;color:{fg2}">{body}</div>'
             f'<div style="border-top:1px dashed {acc};padding-top:18px;font-size:21px;letter-spacing:.24em;color:{acc};font-weight:600">TODAY’S DRILL</div>'
             f'<div style="font-family:Cormorant;font-size:38px;line-height:1.15;color:{fg}">{drill}</div></div>'
             for bg, fg, fg2, acc, dv, t, sub, body, drill in [
                 ("#ffffff", "#0b1024", "#4b5270", "#c4561f", "अभ्यास", "Abhyasa", "PRACTICE", "Returning to the same effort, again and again, without a break.", "Five minutes, same seat, same time. Every day."),
                 ("#0b1024", "#F2EAD9", "#c9cbe0", "#ffae42", "वैराग्य", "Vairagya", "LETTING GO", "Loosening the grip of what pulls the mind away.", "No phone for the first 30 minutes after you wake.")])
   + '</div></div>')},
 {"motif": rings(540, 640, 4, 130, 140), "html": C(
   '<div class="eyebrow">Which do you need more?</div>'
   '<div class="title"><em>Practice,</em><br>or <em>letting go?</em></div>'
   '<div class="body sm">Answer in one word below. Then try that drill for seven days.</div>')},
]}

# ================================================================== Dec 24 · product · holiday calm (Daily)
POSTS["2026-12-24_holiday_calm_daily"] = {"end_cta": "LINK IN BIO", "slides": [
 {**SAFF, "motif": rings(540, 675, 5, 110, 120), "html": C(
   '<div class="eyebrow">Holiday week</div>'
   '<div class="title xl">Three minutes<br>of <em>calm.</em></div>'
   '<div class="body">For the days the house is full and the plans keep changing.</div>')},
 {**DAWN, "motif": stars(40, 41, 0, 400), "html": C(
   '<div class="eyebrow">Minute by minute</div>'
   + "".join(f'<div style="display:flex;gap:36px;align-items:center;width:100%;text-align:left;padding:14px 0;border-bottom:1px solid rgba(255,226,166,.22)">'
             f'<div class="big gold" style="font-size:170px;font-style:normal;min-width:110px">{n}</div>'
             f'<div><div style="font-family:Cormorant;font-size:52px;font-weight:600;color:#F2EAD9;line-height:1.05">{h}</div>'
             f'<div style="font-size:28px;color:#e9dcc8;line-height:1.4;margin-top:6px">{p}</div></div></div>'
             for n, h, p in [("1", "One verse", "Read a single line slowly, twice."),
                             ("2", "Six long breaths", "In for four, out for six."),
                             ("3", "Three actions", "One for your body, your work, your people.")]),
   style="gap:10px;top:120px;bottom:380px")},
 {**PAPER, "html": C(
   '<div class="eyebrow">Make it stick</div>'
   '<div class="title md">Before the<br><em>house wakes.</em></div>'
   + cards([("☾", "Before messages", "Do it before you open WhatsApp. Three minutes, then the day."),
            ("✦", "Small and specific", "“Walk with Dadi after lunch”, not “be more present”."),
            ("☀", "Fit the time", "Put each action where it fits: morning, afternoon or evening.")]))},
 {"html": feature("Daily", "Your three minutes, <em>ready each morning.</em>",
   'Daily Alignment opens with a verse to reflect on, then three focus areas, each with one action and a time window, drawn from your chart.', "ss_1.png",
   "Calm doesn’t need a long ritual.", flip=True)},
]}

# ================================================================== Dec 25 · value · myth vs fact (paper)
def myth(n, m, f, extra=""):
    return C(
        f'<div class="eyebrow">Myth {n} of 4</div>'
        f'<div style="width:100%;background:#fff;border-radius:28px;padding:40px 44px;text-align:left;box-shadow:0 14px 40px rgba(11,16,36,.08)">'
        f'<div style="font-size:22px;letter-spacing:.28em;color:#c0392b;font-weight:600;margin-bottom:12px">✕ MYTH</div>'
        f'<div class="strike" style="font-family:Cormorant;font-size:60px;line-height:1.1;color:#4a3f33">{m}</div></div>'
        f'<div style="width:100%;background:#0b1024;border-radius:28px;padding:40px 44px;text-align:left">'
        f'<div style="font-size:22px;letter-spacing:.28em;color:#ffae42;font-weight:600;margin-bottom:12px">✓ FACT</div>'
        f'<div style="font-family:Cormorant;font-size:48px;line-height:1.18;color:#F2EAD9">{f}</div>{extra}</div>', style="gap:26px")
POSTS["2026-12-25_myth_vs_fact_kharmas"] = {**PAPER, "end_cta": "COMMENT", "slides": [
 {"html": (
   '<div style="position:absolute;z-index:1;right:-40px;top:-60px;font-family:Cormorant;font-weight:600;font-size:900px;line-height:1;color:#c4561f;opacity:.10">✕</div>'
   '<div class="content left" style="gap:30px">'
   '<div class="eyebrow">Myth vs fact · Kharmas</div>'
   '<div class="title xl" style="text-align:left">Four things your family <em>gets wrong</em> about Kharmas.</div>'
   '<div class="body" style="text-align:left">Sun in Dhanu, 16 Dec – 14 Jan. Swipe for the facts.</div></div>')},
 {"html": myth(1, "“No puja during Kharmas.”", "Worship goes on. Japa, vrats, charity and pilgrimage all continue. Only new beginnings pause.")},
 {"html": myth(2, "“It’s an unlucky month.”", "It’s a pause for samskaras and big starts, like weddings and griha pravesh. Not a bad month.")},
 {**NIGHT, "motif": stars(80, 51), "html": C(
   '<div class="eyebrow">Myth 3 of 4</div>'
   '<div class="title md"><span class="strike" style="color:#8e93b8">“Everyone keeps it<br>the same way.”</span></div>'
   '<div class="rule"></div>'
   '<div class="body">Customs vary by region; Kharmas is kept most strictly in North and East India. In Tamil Nadu, the same Sun-in-Dhanu month is <b>Margazhi</b>, a month of devotion, when Andal’s <b>Tiruppavai</b> is sung every dawn.</div>')},
 {"html": myth(4, "“Nothing can be done till 15 Jan.”", "Only new beginnings wait: weddings, griha pravesh, mundan, and for many families, big purchases. Planning and preparing are fine.")},
 {"theme": "t-night", "glow": "bg-night", "motif": stars(90, 52), "html": C(
   '<div class="eyebrow">Your turn</div>'
   '<div class="title">Which myth did <em>your family</em> believe?</div>'
   '<div class="body sm">Tell us in the comments. Customs differ, and that’s part of the beauty.</div>')},
]}

# ================================================================== Dec 25 · product · roots (Guidance)
POSTS["2026-12-25_guidance_disconnected_roots"] = {"end_cta": "LINK IN BIO", "slides": [
 {**DAWN, "motif": stars(70, 53, 0, 600), "html": C(
   '<div class="eyebrow">Living abroad</div>'
   '<div class="title xl">Far from home,<br><em>far from roots?</em></div>'
   '<div class="body" style="color:#e9dcc8">Four small ways back, wherever you live.</div>', style="top:110px;bottom:520px")},
 {**PAPER, "html": C(
   '<div class="eyebrow">Small, weekly, real</div>'
   '<div class="title md">Roots grow from<br><em>small habits.</em></div>'
   + cards([("1", "Your city’s calendar", "Know when Ekadashi or Purnima falls where you live, not in IST."),
            ("2", "One verse a day", "A single line of the Gita with your morning tea."),
            ("3", "Cook one festival dish", "Food carries memory. Make it with your kids."),
            ("4", "Ask a grandparent", "Call and ask why the family does one ritual.")]))},
 {**SAFF, "html": (
   '<div class="content" style="top:150px;gap:26px;align-items:stretch">'
   '<div class="eyebrow" style="text-align:center">Try this call this week</div>'
   '<div class="who" style="text-align:right;color:#5c3f00">You</div>'
   '<div class="bubble me" style="background:#0b1024;color:#F2EAD9">Nani, why do we light a lamp at sunset?</div>'
   '<div class="who" style="text-align:left;color:#5c3f00;margin-top:10px">Nani</div>'
   '<div class="bubble them" style="background:#fff7ed;border:none;color:#1a1410">Sit down, beta. This will take a while. ☺</div>'
   '<div class="title md" style="text-align:center;margin-top:40px">The best questions<br>open <em>long answers.</em></div></div>')},
 {"html": feature("Where Mihira comes in", "“Disconnected from Roots” <em>is a start.</em>",
   'It’s one of the five reasons Mihira asks about when you begin. Guidance starts from there.', "ss_7.png",
   "Wherever you are.")},
 {"glow": "glow-right", "html": feature("Guidance", "Ask what you <em>never got to ask.</em>",
   'Bring the question in your own words. Mihira answers from the sacred texts, cites its sources, and gives you one practice for today.', "ss_5.png",
   "“Why do we fast on Ekadashi?”", flip=True)},
]}

# ================================================================== Dec 26 · value · chaughadiya (dawn)
CH = {"Amrit": ("#2f9e6e", "Nectar", "good"), "Shubh": ("#2f9e6e", "Auspicious", "good"), "Labh": ("#2f9e6e", "Gain", "good"),
      "Char": ("#d99a2b", "Moving", "neutral"), "Udveg": ("#c0392b", "Unease", "avoid"), "Kaal": ("#c0392b", "Time, loss", "avoid"),
      "Rog": ("#c0392b", "Illness", "avoid")}
TODAY = [("Kaal", "7:12"), ("Shubh", "8:30"), ("Rog", "9:47"), ("Udveg", "11:04"), ("Char", "12:21"), ("Labh", "1:38"), ("Amrit", "2:55"), ("Kaal", "4:13")]
POSTS["2026-12-26_chaughadiya"] = {**DAWN, "slides": [
 {"motif": stars(60, 61, 0, 500), "html": (
   '<div class="content" style="top:110px;bottom:420px;gap:30px">'
   '<div class="eyebrow">Chaughadiya</div>'
   '<div class="title xl">The day in<br><em>eight parts.</em></div>'
   '<div style="display:flex;gap:10px;width:100%">'
   + "".join(f'<div style="flex:1;height:26px;border-radius:13px;background:{CH[n][0]}"></div>' for n, _ in TODAY)
   + '</div><div class="body" style="color:#e9dcc8">How many families pick the hour for a journey, a purchase or a call.</div></div>')},
 {"theme": "t-paper", "glow": "bg-paper", "html": C(
   '<div class="eyebrow">Seven names, three colours</div>'
   '<div style="width:100%;display:flex;flex-direction:column;gap:12px">'
   + "".join(f'<div style="display:flex;align-items:center;gap:26px;background:#fff;border-radius:20px;padding:18px 30px;text-align:left">'
             f'<div style="width:22px;height:22px;border-radius:50%;background:{CH[n][0]};flex:none"></div>'
             f'<div style="font-family:Cormorant;font-size:46px;font-weight:600;color:#0b1024;width:200px">{n}</div>'
             f'<div style="flex:1;font-size:27px;color:#4b5270">{CH[n][1]}</div>'
             f'<div style="font-size:20px;letter-spacing:.22em;color:{CH[n][0]};font-weight:600">{CH[n][2].upper()}</div></div>'
             for n in ["Amrit", "Shubh", "Labh", "Char", "Udveg", "Kaal", "Rog"])
   + '</div><div class="body sm">Char is traditionally fine for travel.</div>', style="gap:24px;top:120px")},
 {"theme": "t-night", "glow": "bg-night", "motif": stars(50, 62), "html": C(
   '<div class="eyebrow">How it works</div>'
   '<div class="title md">Sunrise to sunset,<br>split into <em>eight.</em></div>'
   + '<div class="cards">'
   '<div class="card"><div class="num gold up">8</div><div><h3>Eight equal parts</h3><p>Daytime is divided by eight (about 1¼–1¾ hours each, by season). Night has its own eight.</p></div></div>'
   '<div class="card"><div class="num gold up">☉</div><div><h3>The weekday starts it</h3><p>Sun starts with Udveg, Mon Amrit, Tue Rog, Wed Labh, Thu Shubh, Fri Char, Sat Kaal.</p></div></div>'
   '<div class="card"><div class="num gold up">↻</div><div><h3>Then a fixed cycle</h3><p>Udveg → Char → Labh → Amrit → Kaal → Shubh → Rog, and round again.</p></div></div>'
   '</div>')},
 {"html": C(
   '<div class="eyebrow">Example · Sat 26 Dec · New Delhi</div>'
   '<div class="title md">Today starts with <em>Kaal.</em></div>'
   '<div style="width:100%;display:flex;flex-direction:column;gap:10px">'
   + "".join(f'<div style="display:flex;align-items:center;gap:24px;background:rgba(5,8,20,.55);border-radius:18px;padding:12px 26px">'
             f'<div style="width:12px;height:44px;border-radius:6px;background:{CH[n][0]}"></div>'
             f'<div style="font-size:28px;color:#e9dcc8;width:120px;text-align:left">{t}</div>'
             f'<div style="font-family:Cormorant;font-size:42px;color:#F2EAD9;flex:1;text-align:left">{n}</div>'
             f'<div style="font-size:19px;letter-spacing:.22em;color:{CH[n][0]};font-weight:600">{CH[n][2].upper()}</div></div>'
             for n, t in TODAY)
   + '</div><div class="body sm" style="color:#F2EAD9">Start times, sunrise 7:12, sunset 5:30. Your city’s will differ.</div>',
   style="gap:20px;top:100px;bottom:190px")},
 {"theme": "t-night", "glow": "bg-night", "motif": stars(100, 63) + rings(540, 640), "cta": "SAVE THIS", "html": C(
   '<div class="eyebrow">Use it lightly</div>'
   '<div class="title md">A guide for small choices,<br>not a <em>rulebook.</em></div><div class="rule"></div>'
   '<div class="body">Many people glance at it for a departure, a purchase or a first call. For big beginnings, a full muhurat weighs much more than one Chaughadiya.</div>'
   '<div class="serif-i">Save this for your next trip.</div>')},
]}

# ================================================================== Dec 26 · product · panchang habit (brief)
LIMBS = [("Tithi", "तिथि", "The lunar day", "Krishna Tritiya"), ("Vara", "वार", "The weekday", "Shanivar (Saturday)"),
         ("Nakshatra", "नक्षत्र", "The Moon’s star", "Pushya"), ("Yoga", "योग", "Sun + Moon together", "Vaidhriti"),
         ("Karana", "करण", "Half a tithi", "Vanija")]
POSTS["2026-12-26_panchang_reading_habit"] = {"end_cta": "LINK IN BIO", "slides": [
 {**DAWN, "motif": stars(50, 64, 0, 500), "html": (
   '<div class="content" style="top:110px;bottom:420px;gap:22px">'
   '<div class="deva" style="font-size:120px;line-height:1.2;color:#ffe2a6">पञ्चाङ्ग</div>'
   '<div class="eyebrow">Panchang · five limbs</div>'
   '<div class="title">Read it in<br><em>60 seconds</em> a day.</div></div>')},
 {**PAPER, "html": C(
   '<div class="eyebrow">The five limbs</div>'
   '<div style="width:100%;display:flex;flex-direction:column;gap:14px">'
   + "".join(f'<div style="display:flex;align-items:center;gap:26px;background:#fff;border-radius:22px;padding:22px 32px;text-align:left;box-shadow:0 10px 30px rgba(11,16,36,.06)">'
             f'<div style="font-family:Cormorant;font-size:60px;color:#c4561f;font-weight:600;width:44px">{i+1}</div>'
             f'<div style="flex:1"><div style="font-family:Cormorant;font-size:46px;font-weight:600;color:#0b1024;line-height:1">{a}</div>'
             f'<div style="font-size:26px;color:#4b5270">{c}</div></div>'
             f'<div style="font-family:NotoDeva;font-size:36px;color:#0b1024">{b}</div></div>'
             for i, (a, b, c, d) in enumerate(LIMBS))
   + '</div>', style="gap:26px;top:120px")},
 {"theme": "t-night", "glow": "bg-night", "motif": stars(60, 65), "html": C(
   '<div class="eyebrow">Example · Sat 26 Dec · Delhi</div>'
   '<div class="title md">Today, <em>at a glance.</em></div>'
   + rows([(a.upper(), d) for a, b, c, d in LIMBS], kc="#ffe89a", vc="#F2EAD9", bc="rgba(201,210,255,.18)")
   + '<div class="body sm">Read at sunrise in New Delhi. Your city may differ.</div>', style="gap:26px")},
 {**PAPER, "html": C(
   '<div class="eyebrow">The 60-second habit</div>'
   '<div class="title md">Look. Ask. <em>Act.</em></div>'
   + cards([("1", "Look", "Glance at the tithi and nakshatra with your first cup of tea."),
            ("2", "Ask", "What is today good for? Starting, finishing, resting or giving?"),
            ("3", "Act", "Let it shape one choice today, not every choice.")]))},
 {"html": feature("Daily", "Your day, <em>already read.</em>",
   'Each morning Daily Alignment gives you a verse to reflect on and three focus areas, each with an action and a time window, drawn from your chart.', "ss_1.png",
   "A habit that takes a minute.", flip=True)},
]}

# ================================================================== Dec 27 · value · navagraha (night)
GRAHAS = [("Surya", "Sun", "Self, vitality", "Sun"), ("Chandra", "Moon", "Mind, emotion", "Mon"), ("Mangala", "Mars", "Energy, courage", "Tue"),
          ("Budha", "Mercury", "Intellect, speech", "Wed"), ("Guru", "Jupiter", "Wisdom, teachers", "Thu"), ("Shukra", "Venus", "Love, beauty", "Fri"),
          ("Shani", "Saturn", "Discipline, time", "Sat"), ("Rahu", "North node", "Desire, the new", "—"), ("Ketu", "South node", "Detachment", "—")]
def orbit():
    pts = "".join(f'<circle cx="{540+330*math.cos(2*math.pi*i/9-math.pi/2):.0f}" cy="{560+330*math.sin(2*math.pi*i/9-math.pi/2):.0f}" r="{[22,18,12,10,20,14,16,9,9][i]}" '
                  f'fill="{["#ffd27a","#f2ead9","#e07a4a","#c9d2ff","#ffe89a","#ffffff","#8e93b8","#6f7bd6","#a9977c"][i]}"/>' for i in range(9))
    return (f'<div class="motif" style="left:0;top:0;opacity:1"><svg width="1080" height="1350">'
            f'<circle cx="540" cy="560" r="330" fill="none" stroke="#c9d2ff" stroke-opacity=".25" stroke-width="2" stroke-dasharray="4 10"/>{pts}</svg></div>')
POSTS["2026-12-27_navagraha"] = {**NIGHT, "end_cta": "COMMENT", "slides": [
 {"motif": stars(110, 71) + orbit(), "html": (
   '<div class="content" style="top:380px;bottom:560px;gap:16px">'
   '<div class="eyebrow">Navagraha</div>'
   '<div class="title" style="font-size:108px">The <em>nine</em><br>grahas</div></div>'
   '<div class="content" style="top:960px;bottom:200px;gap:10px"><div class="body">In one look: what each stands for in Jyotish.</div></div>')},
 {"motif": stars(60, 72) + rings(540, 640), "html": C(
   '<div class="eyebrow">First, a word</div>'
   '<div class="title md">Graha means<br>“that which <em>grasps.</em>”</div><div class="rule"></div>'
   '<div class="body">Not quite “planet”. The Sun and Moon are grahas; Earth isn’t. And Rahu and Ketu aren’t bodies at all: they are the two points where the Moon’s path crosses the Sun’s, where eclipses happen.</div>')},
 {"motif": stars(40, 73), "html": C(
   '<div class="eyebrow">The nine at a glance</div>'
   '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:16px;width:100%">'
   + "".join(f'<div class="cell" style="padding:22px 22px"><div class="k" style="letter-spacing:.16em;font-size:19px">{e}{" · " + d if d != "—" else ""}</div>'
             f'<div class="v" style="font-size:42px">{s}<small style="font-size:23px">{m}</small></div></div>' for s, e, m, d in GRAHAS)
   + '</div><div class="body sm">Each weekday is named for one graha. Rahu and Ketu have no day.</div>', style="gap:26px")},
 {"motif": stars(120, 74) + crescent(540, 1030, 90), "html": C(
   '<div class="eyebrow">Your turn</div>'
   '<div class="title">Which graha should we <em>explain next?</em></div>'
   '<div class="body sm">Comment one name. The most asked gets its own post.</div>', style="top:110px;bottom:420px")},
]}

# ================================================================== Dec 27 · product · year review (Guidance)
def lines(n=3):
    return "".join('<div style="height:2px;background:rgba(11,16,36,.15);margin-top:34px"></div>' for _ in range(n))
POSTS["2026-12-27_year_review_guidance"] = {"end_cta": "LINK IN BIO", "slides": [
 {**PARCH, "motif": rings(540, 470, 4, 120, 150), "html": C(
   '<div class="big gold" style="font-size:220px;font-style:normal">2026</div>'
   '<div class="eyebrow">Before the year ends</div>'
   '<div class="title md">Close it with three<br><em>honest questions.</em></div>'
   '<div class="body sm">Ten quiet minutes. A notebook. Nobody else reads it.</div>')},
 {**PAPER, "html": C(
   '<div class="eyebrow">Write one line for each</div>'
   + "".join(f'<div style="width:100%;background:#fff;border-radius:26px;padding:30px 40px;text-align:left;box-shadow:0 12px 36px rgba(11,16,36,.07)">'
             f'<div style="display:flex;gap:22px;align-items:baseline"><span style="font-family:Cormorant;font-size:60px;color:#c4561f;font-weight:600">{n}</span>'
             f'<span style="font-family:Cormorant;font-size:46px;font-weight:600;color:#0b1024;line-height:1.1">{t}</span></div>{lines(2)}</div>'
             for n, t in [("1", "What did I give my energy to?"), ("2", "What did I keep avoiding?"), ("3", "What do I carry into 2027?")]),
   style="gap:24px")},
 {**PARCH, "html": C(
   '<div class="eyebrow">For the highs and the lows · Gita 2.14</div>'
   '<div class="deva" style="font-size:40px">मात्रास्पर्शास्तु कौन्तेय शीतोष्णसुखदुःखदाः ।<br>आगमापायिनोऽनित्यास्तांस्तितिक्षस्व भारत ॥</div>'
   '<div style="width:100%;border-top:1px solid rgba(154,101,0,.3);border-bottom:1px solid rgba(154,101,0,.3);padding:34px 10px">'
   '<div class="quote" style="font-style:italic;font-size:46px">“Notions of heat and cold, of pain and pleasure, are born, O son of Kunti, only of the contact of the senses with their objects. They have a beginning and an end. They are impermanent in their nature. Bear them patiently, O descendant of Bharata.”</div></div>'
   '<div class="cite">Tr. Swami Swarupananda, 1909</div>', style="gap:26px")},
 {"html": feature("Guidance", "Bring the question <em>that’s left.</em>",
   'If one question is still sitting with you, ask it. Mihira answers from the sacred texts, shows its sources, and ends with a practice for today.', "ss_5.png",
   "“How do I let go of this year?”")},
]}
