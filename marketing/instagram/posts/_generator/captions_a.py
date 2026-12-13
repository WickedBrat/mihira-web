import json, pathlib, re
C = {}
def add(key, date, typ, pillar, theme, title, cap):
    C[key] = dict(date=date, type=typ, pillar=pillar, theme=theme, title=title, cap=cap.strip())

add("2026-12-05_ekadashi_parana", "2026-12-05", "value", "Learn", "night", "How to end an Ekadashi fast well", """
How to end a fast well. 🌙

Yesterday was Utpanna Ekadashi. Today is Dwadashi, the day of parana, when the fast is broken.

Parana isn't an afterthought; it's part of the vrat. Tradition gives it a window: after sunrise, after Hari Vasara (the first quarter of Dwadashi), before Dwadashi ends, and ideally in the morning rather than at midday.

Start light: water, a little fruit, then something simple. Many first offer the food to Vishnu or take a tulsi leaf.

The window depends on your city's sunrise and Dwadashi's timing, so check it for where you live. If you are pregnant, unwell or on medication, talk to your doctor before fasting.

How do you break your fast? 👇

#Ekadashi #Parana #Dwadashi #Vrat #Fasting #HinduCalendar #Panchang #SanatanaDharma #MihiraApp
""")

add("2026-12-06_pradosh_tonight", "2026-12-06", "value", "Sacred calendar", "night", "Pradosh: Shiva at twilight", """
Tonight is Ravi Pradosh. 🪔

Pradosh falls on Trayodashi, the 13th lunar day, twice a month. It is kept in pradosh kaal, the twilight around sunset, a time held sacred to Shiva.

It takes its name from the weekday: tonight is a Sunday, so Ravi Pradosh. The next two, 21 Dec and 4 Jan, fall on Mondays: Som Pradosh.

Three simple ways people keep it:
1. Light a lamp as the sun goes down
2. Japa of Om Namah Shivaya
3. Water, milk or bilva leaves offered to a Shiva linga

Sunset is different in every city, so check yours. If you fast and are pregnant, unwell or on medication, ask your doctor first.

Do you keep Pradosh? 👇

#Pradosh #PradoshVrat #Shiva #OmNamahShivaya #Trayodashi #Panchang #HinduCalendar #SanatanaDharma #MihiraApp
""")

add("2026-12-06_three_not_thirty", "2026-12-06", "product", "App offerings (Daily)", "dark", "Three things, not thirty", """
Three things, not thirty. ✨

A long to-do list feels productive, but every item competes for the same attention. By evening the important things have lost to the urgent ones.

Try this instead:
1. Pick three areas: body, work, a relationship
2. Make each one an action ("walk 20 minutes", not "get fit")
3. Give each a time: morning, midday or evening

Daily Alignment in Mihira gives you three focus areas every morning, each with one action and a time window, drawn from your chart. Link in bio.

#ToDoList #Focus #Productivity #DailyRitual #Panchang #VedicAstrology #MorningRoutine #MihiraApp
""")

add("2026-12-07_hard_conversation_timing", "2026-12-07", "product", "App offerings (Sacred Timing)", "dark", "Picking a moment for a hard conversation", """
"Can we talk later today?" 💬

Hard conversations go better when you prepare the words and choose the moment.

Before you talk: know the one outcome you want, write your first sentence, and plan to listen first.

Then the timing. Tradition keeps new beginnings out of Rahu Kaal. Common sense keeps hard talks away from late nights and empty stomachs. Pick a calm hour when neither of you is rushing, ideally face to face.

Sacred Timing in Mihira lets you describe exactly this (a difficult conversation with a co-founder, a parent, a partner), pick a date range, and see the most supportive windows. Link in bio.

#HardConversations #Communication #RahuKaal #Muhurat #SacredTiming #VedicAstrology #Panchang #MihiraApp
""")

add("2026-12-08_guidance_decision_fatigue", "2026-12-08", "product", "App offerings (Guidance)", "dark", "Decision fatigue and the Gita", """
Too many small choices. 🧠

Can't pick dinner after a day of decisions? Putting off the big one? Re-deciding things you already decided? That's decision fatigue.

The Gita has a useful angle on it:
"Thy right is to work only; but never to the fruits thereof." (2.47)
"…remaining unconcerned as regards success and failure. This evenness of mind is known as Yoga." (2.48)
Tr. Swami Swarupananda, 1909

Much of the tiredness is worry about outcomes we don't control. One practice: decide small things once. A default breakfast, a fixed workout time, a standing answer for weekday plans.

Bring the real decision to Guidance in Mihira. It answers from the sacred texts, shows its sources, and ends with one practice for today. Link in bio.

#DecisionFatigue #BhagavadGita #Gita247 #Samatva #Mindset #KrishnaWisdom #VedicWisdom #MihiraApp
""")

add("2026-12-09_shukla_krishna_paksha", "2026-12-09", "value", "Learn", "night", "Shukla and Krishna paksha", """
Waxing or waning? 🌒

The lunar month has two halves of 15 tithis each:
🌕 Shukla paksha, the bright half: new moon to full moon
🌑 Krishna paksha, the dark half: full moon to new moon

Traditions often choose the bright half for beginnings (weddings, a new home, a new venture) and give the dark half to fasting, remembrance and finishing what's already begun.

The bright half began today, after Tuesday's Amavasya. Coming up: Shukla Ekadashi on Sun 20 Dec and Purnima on Wed 23 Dec (New Delhi dates; clock times differ by city).

What will you start with the growing Moon? 👇

#ShuklaPaksha #KrishnaPaksha #MoonPhases #Tithi #Panchang #HinduCalendar #LunarCalendar #VedicWisdom #MihiraApp
""")

add("2026-12-10_reflect_one_line", "2026-12-10", "product", "App offerings (Daily)", "dark", "One line a day", """
One line a day. ✍️

Not pages. Not a perfect notebook. One honest sentence.

It takes a minute, so you never skip it. It adds up: 365 lines is a year you can actually reread. And knowing you'll write a line makes you notice more.

Rotate three prompts:
Notice something.
Thank someone.
Intend one thing.

Each morning, Daily in Mihira opens with a verse from the Gita and a Reflect prompt, so your line has somewhere to start. Link in bio.

#Journaling #OneLineADay #Reflection #Gratitude #DailyRitual #BhagavadGita #MorningRoutine #MihiraApp
""")

add("2026-12-11_rahu_kaal_week", "2026-12-11", "product", "App offerings (Sacred Timing)", "dark", "Rahu Kaal for every weekday", """
Rahu Kaal for every weekday. Save this. 🗓️

Rahu Kaal is one eighth of the daytime, and it moves through the week. Approximate times for a 6 AM sunrise:
Mon 7:30–9:00 AM
Tue 3:00–4:30 PM
Wed 12:00–1:30 PM
Thu 1:30–3:00 PM
Fri 10:30 AM–12:00
Sat 9:00–10:30 AM
Sun 4:30–6:00 PM

Your real times shift with your own sunrise and sunset.

Many don't choose it for beginnings: launches, signing, a first day, setting out on a journey. Routine work, ongoing tasks, prayer and japa are usually fine.

Sacred Timing in Mihira works from where you are, so the windows match your city. Link in bio.

#RahuKaal #Panchang #Muhurat #SacredTiming #VedicAstrology #HinduCalendar #Jyotish #MihiraApp
""")

add("2026-12-12_dinacharya_morning", "2026-12-12", "value", "Learn", "dawn", "A Vedic morning in five steps", """
A Vedic morning in five steps. 🌅

Dinacharya, the daily routine, is simple and old:
1. Wake before sunrise. Brahma Muhurta begins about 96 minutes before sunrise; even 20 minutes before the sun helps.
2. Water and cleansing: a glass of water, wash the face, clean the teeth and tongue.
3. Move: a few Surya Namaskars, a walk or simple stretches.
4. Sit for a few minutes: slow breathing, japa, or one verse read aloud.
5. Eat when you're hungry: warm and simple.

"To him who is temperate in eating and recreation, in his effort for work, and in sleep and wakefulness, Yoga becomes the destroyer of misery."
Bhagavad Gita 6.17, tr. Swami Swarupananda, 1909

Pick one step for this week. Which one? 👇

#Dinacharya #BrahmaMuhurta #MorningRoutine #Ayurveda #SuryaNamaskar #BhagavadGita #VedicWisdom #MihiraApp
""")

add("2026-12-13_asato_ma", "2026-12-13", "value", "Learn", "parch", "Asato ma sadgamaya", """
Three lines, three journeys. 🪔

असतो मा सद्गमय ।
तमसो मा ज्योतिर्गमय ।
मृत्योर्मा अमृतं गमय ॥

asato mā sad gamaya
tamaso mā jyotir gamaya
mṛtyor mā amṛtaṃ gamaya

Meaning:
From the unreal, lead me to the real.
From darkness, lead me to light.
From death, lead me to the deathless.

It comes from the Brihadaranyaka Upanishad (1.3.28), one of the oldest Upanishads. Today it opens school days, classes and gatherings across India, often followed by "Om shanti shanti shanti".

What is one darkness you'd like light on? Say the three lines slowly tonight. 👇

#AsatomaSadgamaya #Upanishads #Sanskrit #Mantra #Prayer #SanatanaDharma #VedicWisdom #MihiraApp
""")

add("2026-12-13_what_brings_you", "2026-12-13", "product", "App offerings (Guidance)", "dark", "Five reasons people open Mihira", """
What brings you here? 🪷

When you open Mihira, it asks one question first. These are the five answers:
Decision Fatigue
Career Burnout
Search for Purpose
Disconnected from Roots
Restless Mind

Each has something in the tradition for it. "Thy right is to work only; but never to the fruits thereof" (Gita 2.47, tr. Swarupananda) for the tired decider. Balance in work and sleep (6.17) for burnout. Your own path over another's (3.35) for purpose. Bringing the wandering mind back, again and again (6.26), for restlessness.

Which one brought you here? Tell us below, then bring it to Guidance in Mihira, where answers come from the sacred texts and end in one practice for today. Link in bio.

#BhagavadGita #Purpose #Burnout #Mindfulness #SpiritualGrowth #VedicWisdom #KrishnaWisdom #MihiraApp
""")

from posts_refined import KEY as REFINED_KEY, CAPTION as REFINED_CAPTION
C[REFINED_KEY]["cap"] = REFINED_CAPTION
C[REFINED_KEY]["title"] = "Before you check your notifications."

for k, v in C.items():
    d = pathlib.Path("out", k); assert d.exists(), k
    head = f"Type: {v['type']} · {v['pillar']}"
    (d / "caption.md").write_text(f"# {k}\n\n{head}\n\n---\n\n{v['cap']}\n")
    (d / "meta.json").write_text(json.dumps({"date": v["date"], "key": k, "type": v["type"], "pillar": v["pillar"], "theme": v["theme"], "title": v["title"]}, ensure_ascii=False, indent=1))
    n = len(v["cap"]); h = len(re.findall(r"#\w+", v["cap"]))
    print(f"{k:45s} chars={n} tags={h}")
