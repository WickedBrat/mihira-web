"""Editorial source of truth for the December 2026 unpublished Instagram queue.

Each entry supplies both the caption and the carousel, so they remain consistent.
The original dated folder names are stable publishing identifiers, not headlines.
"""

POSTS = {}


def add(key, title, deck, sections, closing, tags, source=""):
    POSTS[key] = dict(title=title, deck=deck, sections=sections,
                      closing=closing, tags=tags, source=source)


add("2026-12-06_pradosh_tonight", "Pradosh: a pause at twilight",
    "An introduction to the observance dedicated to Shiva, held around sunset on Trayodashi.", [
    ("The lunar rhythm", "Pradosh is observed on the thirteenth lunar day of each fortnight. Its evening setting gives the observance its particular character: a pause as daylight recedes."),
    ("Ways of observing", "Families may light a lamp, recite Om Namah Shivaya, or make an offering at a Shiva shrine. The form of worship follows the tradition of the household or temple."),
    ("Begin with your location", "The observance window depends on the local calendar. Check your city’s Panchang. If fasting may affect your health or medication, seek medical advice first.")],
    "Prayer and remembrance can be meaningful even when fasting is not suitable.", "Pradosh Shiva Panchang", "Observance practices vary by tradition.")

add("2026-12-09_shukla_krishna_paksha", "The two halves of a lunar month",
    "Shukla paksha and Krishna paksha describe the Moon’s waxing and waning phases.", [
    ("Shukla paksha", "The bright fortnight runs from the new moon towards the full moon. It contains fifteen tithis, or lunar days, and ends with Purnima."),
    ("Krishna paksha", "The dark fortnight runs from the full moon towards the new moon. Its fifteen tithis end with Amavasya."),
    ("A calendar, with context", "Different observances belong to different tithis. The fortnight alone does not determine whether a day is suitable for a ceremony; local timing and tradition also matter.")],
    "Learning these two terms makes the rest of the Panchang easier to follow.", "Panchang LunarCalendar HinduTraditions")

add("2026-12-10_reflect_one_line", "Make room for one honest line",
    "A brief reflection can give an ordinary day a place in your memory.", [
    ("Notice", "What held your attention today? Record a moment as it happened, without needing to turn it into a lesson."),
    ("Appreciate", "Who made the day a little easier? Write down what they did. You might choose to thank them directly."),
    ("Begin again", "What deserves your attention tomorrow? Choose something small enough to act on, and leave room for the day to change.")],
    "Daily in Mihira pairs a verse with a reflection prompt. Explore it through the link in our bio.", "Reflection DailyPractice MihiraApp")

add("2026-12-11_panchang_quiz", "Five terms that open the Panchang",
    "A short guide to the calendar’s five limbs, and what each one describes.", [
    ("Tithi and vara", "Tithi is the lunar day, determined by the angular separation of the Sun and Moon. Vara is the weekday. A tithi does not necessarily begin at midnight."),
    ("Nakshatra", "Nakshatra identifies the lunar mansion occupied by the Moon. The commonly used system divides the zodiac into twenty-seven such segments."),
    ("Yoga and karana", "Yoga is calculated from the combined longitudes of the Sun and Moon. Karana is half a tithi. Together with the other limbs, they provide the calendar’s framework.")],
    "When reading a Panchang, start by checking the location and the times at which its entries change.", "Panchang HinduCalendar Jyotish")

add("2026-12-11_rahu_kaal_week", "Why Rahu Kaal changes by city",
    "The familiar weekly timetable is a reference pattern. Local sunrise and sunset determine the actual hours.", [
    ("Divide the daylight", "Rahu Kaal occupies one of eight equal parts of the interval from sunrise to sunset. As daylight length changes, so does the duration of each part."),
    ("Follow the weekday", "The assigned part is: Monday 2, Tuesday 7, Wednesday 5, Thursday 6, Friday 4, Saturday 3 and Sunday 8. These numbers are daylight segments, not clock hours."),
    ("Read it in context", "Many traditions avoid beginning certain undertakings during this period. It is not a prohibition on ordinary work, and it is only one consideration in choosing a muhurat.")],
    "Sacred Timing in Mihira uses your location when suggesting windows. Explore it through the link in our bio.", "RahuKaal Panchang MihiraApp")

add("2026-12-12_dinacharya_morning", "A morning routine you can sustain",
    "Dinacharya invites regularity into daily life. Begin with a rhythm that fits your circumstances.", [
    ("Attend to the basics", "Allow time to wake, wash and prepare for the day. Protect adequate sleep rather than treating an early alarm as an achievement in itself."),
    ("Make room for practice", "Choose a little movement, a period of quiet, or a verse to read. Adapt the practice to your health, responsibilities and available time."),
    ("Let moderation guide you", "Bhagavad Gita 6.17 speaks of moderation in eating, recreation, work, sleep and wakefulness. A sustainable routine leaves space for each.")],
    "Choose one part to practise consistently before adding more.", "Dinacharya DailyPractice BhagavadGita", "Bhagavad Gita 6.17 · paraphrase")

add("2026-12-12_same_tithi_different_city", "One tithi. Different local calendars.",
    "A lunar event occurs at one moment worldwide, but its local clock time and observance date can differ.", [
    ("The astronomical moment", "A tithi is defined by the positions of the Sun and Moon. Its boundary occurs simultaneously worldwide; time zones give that moment different clock readings."),
    ("The observance rule", "Local sunrise and the rule for a particular festival help determine its observance date. Some festivals use other parts of the day. One rule does not cover every occasion."),
    ("Check the city", "Use a Panchang calculated for your location and the convention followed by your family or temple. A time-zone conversion alone may not settle the festival date.")],
    "Sacred Timing in Mihira brings location into the calculation. Find it through the link in our bio.", "Panchang HinduCalendar MihiraApp")

add("2026-12-13_what_brings_you", "Begin with the question you have",
    "Questions about work, purpose, belonging and attention deserve time and care.", [
    ("Name what is difficult", "A decision that keeps returning. Work that leaves little room for rest. A wish to understand a tradition you grew up around. Start with the situation in your own words."),
    ("Read with context", "Guidance in Mihira draws on sacred texts and includes references. Read the cited passage as well as the response, allowing room for interpretation and further questions."),
    ("Consider one next step", "A useful reflection can lead to a conversation, a boundary, a practice or a decision to seek support. You remain responsible for what fits your circumstances.")],
    "Explore Guidance in Mihira through the link in our bio.", "SpiritualReflection BhagavadGita MihiraApp")

add("2026-12-14_what_is_kharmas", "Understanding Kharmas",
    "Why some families set aside a period for preparation, worship and restraint in ceremonial beginnings.", [
    ("The calendar context", "This winter observance is associated with the Sun’s passage through Dhanu in the sidereal zodiac. Its calendar boundary is the transition into Makara."),
    ("What families may postpone", "Some traditions defer weddings, housewarming ceremonies and certain other beginnings. The practices are not uniform across regions or households."),
    ("What continues", "Prayer, study, charity and everyday responsibilities continue. For a specific ceremony, consult your local Panchang and the priest or tradition you follow.")],
    "Understanding a custom begins with knowing where, how and by whom it is observed.", "Kharmas HinduCalendar HinduTraditions")

add("2026-12-14_plan_around_kharmas", "Planning with your family’s calendar",
    "When your tradition observes Kharmas, preparation can continue at a considered pace.", [
    ("Clarify the custom", "Find out which ceremonies your family postpones and which activities continue. Avoid treating one household’s practice as a rule for everyone."),
    ("Use the preparation time", "Discuss the event, gather information, work through logistics and agree on a practical budget. There is no need to rush a commitment before a calendar boundary."),
    ("Shortlist dates together", "Compare suitable dates with the availability of your family, venue and priest. A muhurat is one part of a workable plan.")],
    "In Sacred Timing, describe your event and choose a date range to explore location-based suggestions. Available in Mihira; link in bio.", "Kharmas Muhurat MihiraApp")

add("2026-12-15_family_whatsapp_6am", "The care behind a morning message",
    "A greeting, a prayer or a familiar verse can be a small expression of connection across generations.", [
    ("Look beyond the forward", "The message may be familiar. The gesture can still be personal: someone thought of the family as their day began."),
    ("Ask about the meaning", "If a verse or prayer catches your attention, ask what it means to the person who shared it. A conversation can reveal more than another forwarded image."),
    ("Make the exchange your own", "Reply when you have the space. Share a memory, ask how someone is doing, or read the passage together. There is no single correct way to stay connected.")],
    "Family traditions are also carried through ordinary acts of attention.", "FamilyTraditions Connection DailyReflection")

add("2026-12-15_guidance_career_burnout", "When work leaves too little room",
    "Three passages from the Bhagavad Gita offer a starting point for reflecting on work and its limits.", [
    ("Responsibility · 3.8", "The verse calls for action. A contemporary reflection is to ask which responsibilities are truly yours, and which expectations need a conversation."),
    ("Results · 2.47", "The teaching distinguishes action from attachment to its fruits. Consider where you can act carefully, while acknowledging what is outside your control."),
    ("Moderation · 6.17", "Work, rest and daily life belong in the same picture. Reflection cannot resolve excessive demands on its own; practical changes and professional support may also be needed.")],
    "Guidance in Mihira offers passages and references for reflection. It does not replace professional care or changes to harmful working conditions. Link in bio.", "BhagavadGita WorkAndLife MihiraApp", "Bhagavad Gita 3.8, 2.47, 6.17 · reflections")

add("2026-12-16_sun_into_dhanu_rashis", "Dhanu: a month for reflection",
    "In Jyotish, the Sun’s passage through Dhanu can be read in relation to the Moon sign. These are reflective prompts, not predictions.", [
    ("Mesha · Vrishabha · Mithuna", "Mesha: revisit something you want to study.\nVrishabha: review a shared responsibility.\nMithuna: give a partnership your full attention."),
    ("Karka · Simha · Kanya", "Karka: make one daily routine more manageable.\nSimha: return to a creative practice.\nKanya: attend to the place you call home."),
    ("Tula · Vrischika · Dhanu", "Tula: prepare for a conversation carefully.\nVrischika: review how you use your resources.\nDhanu: consider how you want to show up."),
    ("Makara · Kumbha · Meena", "Makara: make space for rest and reflection.\nKumbha: reconnect with a community.\nMeena: review a responsibility in your work.")],
    "These prompts use Dhanu’s position from each Moon sign. A full chart reading requires more context than a single transit.", "Jyotish Rashi Reflection", "Traditional house themes · reflective application")

add("2026-12-16_gita_in_18_weeks", "Read the Gita at a considered pace",
    "Eighteen chapters, one each week. Let understanding set the pace, and allow longer chapters more time.", [
    ("Weeks 1–6", "Read chapters 1–6 in order: Arjuna’s dilemma, the opening teachings, action, knowledge, renunciation and meditation. Notice how each question leads to the next."),
    ("Weeks 7–12", "Continue with chapters 7–12, exploring knowledge, devotion and the vision of the divine. Keep notes on passages you want to return to."),
    ("Weeks 13–18", "Finish with chapters 13–18. Revisit questions about the self, the gunas, faith and liberation in light of the earlier chapters."),
    ("A way to read", "Read a few verses with a translation and commentary. Write down one question. A missed week is a reason to resume where you left off.")],
    "Guidance in Mihira can help you explore a passage with references. Keep the text itself beside you. Link in bio.", "BhagavadGita Svadhyaya MihiraApp")

add("2026-12-17_gita_2_20", "Gita 2.20: the enduring self",
    "A teaching on the atman, read with care for the grief and questions people bring to it.", [
    ("The passage", "“This is never born, nor does It die. … This is unborn, eternal, changeless, ever-Itself. It is not killed when the body is killed.”"),
    ("The setting", "Krishna speaks to Arjuna in a moment of profound distress. The verse belongs to a larger teaching that distinguishes the enduring self from the changing body."),
    ("Space for grief", "A spiritual teaching need not hurry someone through loss. You may sit with the passage, question it, or return to it when you are ready.")],
    "A private reflection: what do you continue to carry from someone who mattered to you?", "BhagavadGita Atman Reflection", "Gita 2.20 · Swami Swarupananda, 1909 · excerpt")

add("2026-12-17_holiday_travel_muhurat", "A thoughtful beginning to a journey",
    "Traditional timing can sit alongside the practical work of travelling safely and with care.", [
    ("Understand the tradition", "Some families consider the weekday, Chaughadiya and Rahu Kaal when choosing a departure time. The conventions depend on the practice they follow."),
    ("Keep practical needs central", "Allow for rest, travel conditions, tickets and the needs of those travelling with you. A preferred time should not create an unsafe or unmanageable journey."),
    ("Choose with context", "Compare possible departure windows for your location. Leave enough room for packing, goodbyes and the ordinary delays that travel brings.")],
    "Sacred Timing in Mihira lets you explore suggestions for a journey and date range. Link in bio.", "Travel Muhurat MihiraApp")

add("2026-12-18_nakshatra_ardra", "Ardra: understanding the symbolism",
    "The sixth nakshatra is associated with Rudra and the image of a teardrop.", [
    ("Its place in the sky", "Ardra is associated with Betelgeuse in Orion. In the sidereal zodiac, its span runs from 6°40′ to 20°00′ of Mithuna."),
    ("Its traditional associations", "Rahu is its planetary ruler and Rudra its deity. The imagery of storms and tears has been used to explore intensity, disruption and renewal."),
    ("A reflective reading", "Symbolism can invite a question without defining a person: what needs to be acknowledged before you can begin putting things in order?")],
    "A nakshatra is one element of a chart. It should not be used to reduce someone to a fixed temperament.", "Ardra Nakshatra Jyotish", "Traditional Jyotish associations")

add("2026-12-18_daily_where_energy_goes", "Where does your attention need to go?",
    "A brief review of daily life can help you choose a realistic next step.", [
    ("Take stock", "Consider your body, work, relationships and state of mind. Notice what feels supported and what has been repeatedly set aside."),
    ("Choose something concrete", "A walk after lunch. A conversation you have postponed. A manageable piece of work. Give one need a practical response."),
    ("Leave room to adjust", "Set a time if it helps, then adapt to what the day asks of you. A plan is useful when it remains responsive to real life.")],
    "Daily Alignment in Mihira offers three focus areas with actions and time windows, informed by your chart. Explore it through the link in our bio.", "DailyReflection Intention MihiraApp")

add("2026-12-19_mokshada_ekadashi_story", "Mokshada Ekadashi: a story of remembrance",
    "The traditional account places care for another person at the heart of the observance.", [
    ("The story", "King Vaikhanasa dreams of his late father in distress. He turns to the sage Parvata, who advises him to observe Ekadashi and dedicate its merit to his father."),
    ("The meaning within the tradition", "The king’s observance is an offering on another’s behalf. The story invites reflection on remembrance, responsibility and the wish to relieve suffering."),
    ("Observing with care", "Practices may include prayer, reading the Gita and fasting. Check the observance and parana times for your city. Seek medical advice if fasting may affect your health or medication.")],
    "Remembering someone can be a quiet, personal act; it does not need to be shared publicly.", "MokshadaEkadashi Remembrance HinduTraditions", "Traditional Mokshada Ekadashi narrative")

add("2026-12-19_guidance_ask_the_gita", "Bring a considered question to the Gita",
    "A passage becomes easier to engage with when you name the situation you are trying to understand.", [
    ("Start with the situation", "For example: “I am grieving and finding ordinary responsibilities difficult. What might help me reflect on this?” This is an illustrative question, not a customer testimonial."),
    ("Read the reference", "Guidance in Mihira draws on sacred texts and shows its references. Return to the cited passage and consider its setting, as well as its relevance to your question."),
    ("Allow an unfinished answer", "Some questions need time, conversation or professional support. A suggested practice is a starting point for reflection, not a promise that the difficulty will disappear.")],
    "Explore Guidance in Mihira through the link in our bio.", "BhagavadGita SpiritualReflection MihiraApp")

add("2026-12-20_gita_jayanti", "Gita Jayanti: return to the conversation",
    "The observance remembers Krishna’s teaching to Arjuna, traditionally on Margashirsha Shukla Ekadashi.", [
    ("A text that begins with difficulty", "Across eighteen chapters, the Bhagavad Gita explores action, knowledge, devotion and liberation. Arjuna’s questions remain part of its teaching."),
    ("Choose a passage", "Read 2.47 on action and its fruits, 6.5 on the self as friend and adversary, or 18.66 on taking refuge. Read the surrounding verses as well."),
    ("Read without rushing", "Use a translation and commentary you trust. Write down what you understand and what you want to ask. Check your local calendar for the observance date.")],
    "One carefully read passage can be a meaningful way to mark Gita Jayanti.", "GitaJayanti BhagavadGita Svadhyaya", "Bhagavad Gita 2.47, 6.5, 18.66")

add("2026-12-20_daily_verse", "Give one verse your attention",
    "A daily reading practice can begin with a short passage and a little time to consider it.", [
    ("Read", "Take one verse slowly, with its translation. If the wording is unfamiliar, read the surrounding passage before deciding what it means."),
    ("Reflect", "Choose a word or question that stays with you. Write one sentence about why it matters in the circumstances of your day."),
    ("Respond", "Consider a modest action that follows from the reflection. With Gita 6.5, for example, you might examine the way you speak to yourself.")],
    "Daily in Mihira brings a verse, a reflection prompt and three focus areas into one place. Link in bio.", "BhagavadGita DailyPractice MihiraApp", "Bhagavad Gita 6.5 · reflective application")

add("2026-12-21_tratak_how_to", "Tratak: an introduction to steady gazing",
    "A traditional yogic practice that uses a visual point as a focus for attention.", [
    ("Understand before attempting", "Tratak is often described through candle gazing. It is a practice to learn carefully, without treating eye strain or prolonged staring as signs of progress."),
    ("Keep the eyes comfortable", "Do not force yourself to avoid blinking or continue through discomfort. A qualified teacher can explain the practice and appropriate alternatives."),
    ("Know when to avoid it", "If you have an eye condition, epilepsy or sensitivity to flickering light, consult a clinician before attempting candle gazing. Never leave a candle unattended.")],
    "This is an introduction, not a prescribed exercise programme. Choose a form of practice appropriate to your health.", "Tratak Yoga Meditation", "Safety: Epilepsy Action · photosensitive epilepsy")

add("2026-12-21_guidance_restless_mind", "The practice of returning",
    "Bhagavad Gita 6.26 describes bringing the wandering mind back. It is a teaching that leaves room to begin again.", [
    ("Notice the wandering", "When your attention moves away, notice where it has gone. There is no need to turn that moment into a judgment about your ability to practise."),
    ("Return gently", "Come back to the passage, breath or task you chose. Keep the period manageable, and allow the return itself to be part of the practice."),
    ("Read the teaching in context", "Gita 6.26 sits within a chapter on meditation. A contemporary attention exercise is one way to reflect on it, rather than a complete account of the verse.")],
    "Guidance in Mihira offers referenced passages and reflective practices. Explore it through the link in our bio.", "BhagavadGita Attention MihiraApp", "Bhagavad Gita 6.26 · paraphrase and reflection")

add("2026-12-22_kharmas_new_car_waits", "When a purchase meets a family tradition",
    "A significant purchase can involve practical needs, personal preferences and a shared calendar.", [
    ("Understand the reason for waiting", "Some families postpone major purchases during Kharmas. Ask what the custom means in your household before treating it as a universal rule."),
    ("Discuss the practical needs", "Consider affordability, reliability and when the purchase is actually needed. A sales deadline should not be the only reason for a decision."),
    ("Make a decision together", "If timing matters to your family, discuss a suitable date. If circumstances are urgent, speak openly about those needs rather than letting the calendar end the conversation.")],
    "Tradition is easier to carry forward when there is room for understanding and discussion.", "Kharmas FamilyTraditions ThoughtfulLiving")

add("2026-12-22_weekday_lords", "The planetary names of the week",
    "Vara, the weekday, is one of the Panchang’s five limbs. Its names preserve traditional planetary associations.", [
    ("Sunday to Tuesday", "Ravivar — Surya, the Sun.\nSomvar — Chandra, the Moon.\nMangalvar — Mangala, Mars."),
    ("Wednesday to Saturday", "Budhvar — Budha, Mercury.\nGuruvar — Guru, Jupiter.\nShukravar — Shukra, Venus.\nShanivar — Shani, Saturn."),
    ("One part of choosing a time", "A muhurat considers more than the weekday. The event, location, lunar factors and the tradition being followed provide further context.")],
    "Sacred Timing in Mihira helps you explore windows for a particular event and location. Link in bio.", "Panchang Jyotish MihiraApp")

add("2026-12-23_dattatreya_24_gurus", "Dattatreya and the art of learning",
    "The account of twenty-four teachers asks us to recognise instruction beyond a formal classroom.", [
    ("The narrative", "In the Bhagavata Purana, an avadhuta speaks to King Yadu of teachers found throughout the world. The account is traditionally associated with Dattatreya."),
    ("Teachers in ordinary life", "Earth, air, water, fire and sky appear alongside animals and people. Each encounter becomes an occasion to examine conduct, attachment and understanding."),
    ("A question to carry", "What has an ordinary encounter taught you recently? Consider the lesson carefully, without assuming that every experience has a simple moral.")],
    "Dattatreya Jayanti offers an occasion to return to the story and the humility it asks of a learner.", "Dattatreya BhagavataPurana Learning", "Bhagavata Purana · Book 11 · avadhuta narrative")

add("2026-12-23_muhurat_griha_pravesh", "Choosing a time to enter a new home",
    "A griha pravesh brings together a place, a family and the tradition they follow.", [
    ("Clarify the ceremony", "Discuss the form of griha pravesh with your priest or family. Practices and the factors used to choose a date can differ."),
    ("Understand the considerations", "Tithi, nakshatra, weekday and lagna may all be considered. A date described as broadly suitable still needs to be checked for your location and circumstances."),
    ("Plan the practical details", "Confirm that the home is ready and that the people involved can attend. Coordinate travel, access and preparations before making firm bookings.")],
    "Sacred Timing in Mihira can help you shortlist windows for discussion with your family and priest. Link in bio.", "GrihaPravesh Muhurat MihiraApp")

add("2026-12-24_gita_6_35", "Practice and letting go",
    "In Bhagavad Gita 6.35, Krishna acknowledges the difficulty of steadying the mind before describing a way to work with it.", [
    ("The difficulty is acknowledged", "Arjuna compares the restless mind to the wind. Krishna does not dismiss the difficulty; the response begins by recognising it."),
    ("Abhyasa · practice", "Return to the effort regularly. For a contemporary reflection, choose a manageable period of reading or meditation and revisit it with patience."),
    ("Vairagya · dispassion", "Examine what repeatedly draws your attention away. Letting go asks for a change in your relationship to those pulls, not a harsh rejection of daily life.")],
    "Consider both parts of the teaching: what will you return to, and what might you hold less tightly?", "BhagavadGita Abhyasa Vairagya", "Bhagavad Gita 6.35 · paraphrase and reflection")

add("2026-12-24_holiday_calm_daily", "A little space in a full day",
    "Busy family days can leave little time alone. A brief pause can help you choose what deserves attention.", [
    ("Read something slowly", "Give a short passage your attention before moving into the day’s arrangements. Let it remain a reading, without demanding an immediate insight."),
    ("Notice your capacity", "Consider how much time and energy you actually have. A quieter plan may be more useful than adding another routine to an already full day."),
    ("Choose a simple act of care", "Help with one task. Sit with a relative. Take the rest you need. Make the action specific enough to fit the day in front of you.")],
    "Daily Alignment in Mihira offers a verse, reflection and suggested focus areas. Use what is helpful for your day. Link in bio.", "DailyReflection FamilyLife MihiraApp")

add("2026-12-25_myth_vs_fact_kharmas", "Kharmas, with room for nuance",
    "An observance is easier to understand when regional practice and family tradition remain part of the explanation.", [
    ("Worship continues", "Restrictions associated with Kharmas generally concern particular ceremonial beginnings. Prayer, study and charity continue; the period is not a suspension of spiritual life."),
    ("Practices differ", "Households and regions do not all observe the period in the same way. Ask which custom is being described before treating it as a rule for everyone."),
    ("Preparation remains possible", "A family that postpones a ceremony can still discuss plans and arrange practical details. Consult the tradition you follow for the ceremony itself.")],
    "A respectful question often teaches more than labelling another family’s practice a misconception.", "Kharmas HinduTraditions SacredCalendar")

add("2026-12-25_guidance_disconnected_roots", "Keeping a tradition close, wherever you live",
    "Connection can grow through small acts of learning, conversation and participation.", [
    ("Learn the local calendar", "Check observance dates for your city and the convention followed by your temple or family. Living elsewhere can change the practical details of a familiar festival."),
    ("Ask for the story", "Speak with someone who knows the meaning behind a family practice. Record their explanation, a recipe or a memory in their own words."),
    ("Choose a practice you understand", "Read a passage, prepare a festival meal, or take part in a local observance. Allow learning to deepen the practice over time.")],
    "Bring questions about sacred texts to Guidance in Mihira, where responses include references to explore further. Link in bio.", "HinduTraditions IndianDiaspora MihiraApp")

add("2026-12-26_chaughadiya", "Reading Chaughadiya",
    "A traditional division of daytime and nighttime into eight parts each.", [
    ("The local clock matters", "Daytime parts divide the interval from sunrise to sunset. Nighttime parts divide sunset to the following sunrise. Their lengths therefore depend on location and season."),
    ("The names", "Amrit, Shubh and Labh are commonly treated as favourable. Char is associated with movement and travel. Udveg, Kaal and Rog are often avoided for new beginnings."),
    ("Use the wider context", "The sequence follows the weekday. A full muhurat weighs additional factors, so one favourable Chaughadiya does not settle the suitability of an important ceremony.")],
    "Consult a local Panchang for clock times and the conventions you follow.", "Chaughadiya Panchang Muhurat", "Traditional timing conventions")

add("2026-12-26_panchang_reading_habit", "Build a habit of reading the Panchang",
    "Begin with a few terms and your own location. Understanding can develop gradually.", [
    ("Check the setting", "Confirm the city, date and local time. Notice whether an entry changes during the day rather than assuming it applies until midnight."),
    ("Learn the five limbs", "Tithi: lunar day. Vara: weekday. Nakshatra: lunar mansion. Yoga: a calculation using the Sun and Moon’s longitudes. Karana: half a tithi."),
    ("Ask one useful question", "Which observance is approaching? When does the tithi change? Learning one part of the calendar carefully is a reasonable place to start.")],
    "Daily Alignment in Mihira offers a verse, reflection and chart-informed focus areas alongside your daily practice. Link in bio.", "Panchang DailyPractice MihiraApp")

add("2026-12-27_navagraha", "The nine grahas of Jyotish",
    "Graha is a traditional astrological category. It does not correspond exactly to the astronomical category of planet.", [
    ("The luminaries", "Surya, the Sun, is traditionally associated with vitality and selfhood. Chandra, the Moon, is associated with mind and emotion."),
    ("Five visible planets", "Mangala: energy and courage.\nBudha: intellect and speech.\nGuru: wisdom and learning.\nShukra: beauty and relationship.\nShani: discipline and time."),
    ("The lunar nodes", "Rahu and Ketu are the two lunar nodes, not physical planets. Traditional interpretations associate them with desire and detachment, among other themes.")],
    "These associations introduce a symbolic system; they are not fixed descriptions of a person or guarantees about events.", "Navagraha Jyotish HinduTraditions", "Traditional Jyotish associations")

add("2026-12-27_year_review_guidance", "Review the year with some generosity",
    "Make room for what happened, what you learned and what remains unresolved.", [
    ("What received your attention?", "Look at where your time and effort went. Include care work, difficult transitions and responsibilities that may not appear on a list of achievements."),
    ("What needs a different response?", "Notice a pattern you want to change. Consider the circumstances around it before deciding that more discipline is the only answer."),
    ("What will you carry forward?", "Choose a practice, relationship or question that deserves continuing attention. You do not need a complete plan for the coming year.")],
    "Guidance in Mihira offers referenced passages for questions you want to consider further. Link in bio.", "YearInReview Reflection MihiraApp")

add("2026-12-28_sankalpa_2027", "Give your intention a clear form",
    "A sankalpa is a resolve or intention. Its meaning becomes practical through the commitment it expresses.", [
    ("Begin with a value", "Ask what matters enough to shape your conduct: care, honesty, patience or study. Choose language that means something specific to you."),
    ("State the commitment", "For example: “I will listen with greater care at home.” Keep the wording clear enough that you can recognise when you are acting on it."),
    ("Give it a place in daily life", "Choose a modest action that expresses the intention. Return to it regularly and reconsider the form when circumstances change.")],
    "Sankalpa has different uses across ritual and practice traditions. This is a personal reflection exercise, not a prescribed ritual formula.", "Sankalpa Intention DailyPractice")

add("2026-12-28_sankalpa_to_daily", "Let an intention shape an ordinary day",
    "A commitment becomes easier to practise when you can recognise its expression in daily life.", [
    ("Name the intention", "Suppose your intention is to respond with more steadiness. Ask what that would look like in the situations you regularly encounter."),
    ("Choose an expression", "At work, finish one task before opening another. In conversation, listen before replying. Choose the action that fits your circumstances."),
    ("Return without keeping score", "Give the action a place in your day. If you miss it, notice what got in the way and begin again with a workable plan.")],
    "Daily Alignment in Mihira suggests three focus areas, each with an action and time window. Link in bio.", "Sankalpa DailyPractice MihiraApp")

add("2026-12-29_nri_festival_googling", "Observing a festival away from home",
    "The tradition may be familiar while the local date, time and community are new.", [
    ("Start with your city", "Use a Panchang calculated for where you live. A festival date or muhurat copied from another country may not apply locally."),
    ("Check the convention", "When calendars differ, ask which observance rule and tradition each follows. A local temple can help explain its chosen date."),
    ("Keep the connection", "Discuss plans with family, learn the reason behind the observance and choose what you can practise meaningfully in your present circumstances.")],
    "Carrying a tradition into a new place involves both continuity and careful attention to context.", "IndianDiaspora HinduCalendar HinduTraditions")

add("2026-12-29_city_time_sacred_timing", "Sacred timing begins with your location",
    "Local sunrise, daylight length and observance rules matter when you read a calendar.", [
    ("Sunrise is local", "Daylight-based periods are calculated for a particular place. Their clock times and durations can differ between cities."),
    ("A date needs interpretation", "A tithi boundary occurs at one moment worldwide, but its local time differs. The rule for a particular observance helps determine the date on which it is kept."),
    ("Plan for where you are", "Choose your location and date range before comparing suggested windows. For a ceremony, discuss the options with the people conducting it.")],
    "Sacred Timing in Mihira uses your location to suggest windows for the event you describe. Link in bio.", "Panchang SacredTiming MihiraApp")

add("2026-12-30_sandhya_three_junctions", "Sandhya: attending to the day’s transitions",
    "Dawn, midday and dusk are recognised as junctions in the rhythm of the day.", [
    ("The traditional setting", "Sandhyavandana is a formal practice with procedures taught within particular traditions. Understanding that context matters when speaking about the observance."),
    ("A personal reflection", "Separately, you might use a transition in your day as a reminder to pause: before work begins, before lunch, or as the evening opens."),
    ("Choose one moment", "Notice what you are leaving and what comes next. A brief personal pause can be meaningful without being presented as a substitute for the formal ritual.")],
    "To learn Sandhyavandana itself, seek instruction within the tradition you follow.", "Sandhya HinduTraditions DailyReflection")

add("2026-12-30_daily_new_year_habit", "A daily practice with room to last",
    "Choose a simple structure you can return to as the year unfolds.", [
    ("Read", "Begin with one verse and its meaning. Keep a translation nearby, and let unfamiliar words become questions to explore."),
    ("Reflect", "Write one sentence about what the passage brings to mind. Some days it may raise a question rather than provide an answer."),
    ("Act", "Choose a practical response that fits your day. Review the habit over time instead of expecting every morning to follow the same pattern.")],
    "Daily Alignment in Mihira brings a verse, reflection and suggested actions together. Explore it through the link in our bio.", "DailyPractice NewYear2027 MihiraApp")

add("2026-12-31_kabir_doha", "What deserves your attention now?",
    "A familiar doha attributed to Kabir invites reflection on the things we keep postponing.", [
    ("The doha", "काल करे सो आज कर, आज करे सो अब ।\nपल में परलय होएगी, बहुरि करेगा कब ॥"),
    ("A plain-language meaning", "What you would do tomorrow, do today; what you would do today, do now. If circumstances change suddenly, when will the opportunity return?"),
    ("A considered response", "Think of a conversation, an apology or a piece of work that matters to you. Choose a useful first step, without turning the verse into pressure to hurry everything.")],
    "Some things need patience. Others need a beginning. Consider which is true of the thing you have in mind.", "Kabir HindiPoetry Reflection", "Traditional doha attributed to Kabir · meaning paraphrased")

add("2026-12-31_mihira_in_one_minute", "Three ways to use Mihira",
    "A place to bring daily reflection, traditional timing and questions about sacred texts into your routine.", [
    ("Daily Alignment", "Begin with a verse and a reflection prompt, followed by three chart-informed focus areas with suggested actions and time windows."),
    ("Sacred Timing", "Describe an event, choose a date range and explore suggested windows for your location. Use them alongside the practical needs of your plans."),
    ("Guidance", "Bring a question to a response grounded in sacred texts, with references and a suggested practice to consider.")],
    "Explore Mihira through the link in our bio.", "MihiraApp Panchang BhagavadGita")

add("2027-01-01_this_or_that_practice", "Choose a practice you want to understand",
    "The beginning of a year can be an occasion to deepen one commitment at a manageable pace.", [
    ("Reading", "Choose a text, a translation and a regular opportunity to read. Leave time to revisit a passage and ask questions about it."),
    ("Prayer or reflection", "Return to a prayer you know, write a short reflection, or learn a practice from an appropriate teacher. Begin within your understanding and circumstances."),
    ("A sustainable commitment", "Consider your health, responsibilities and available time. Practices have different purposes; you do not need to treat them as competing choices.")],
    "Choose one practice to learn more deeply, then give it space in your week.", "DailyPractice NewYear2027 Svadhyaya")

add("2027-01-01_first_morning_2027", "Begin the year with attention",
    "A first morning is still an ordinary morning, with its own needs and possibilities.", [
    ("Read something worth returning to", "Gita 6.5 asks us to consider the self as both friend and adversary. Read the passage and its context before drawing a lesson for your day."),
    ("Write one honest line", "What would it mean to be a better friend to yourself in the circumstances you are actually living through? Let the answer be specific."),
    ("Choose a workable beginning", "Make time for one action that supports that intention. It can be small, and it can change as you learn what is useful.")],
    "Daily in Mihira offers a verse, a reflection prompt and suggested focus areas. Link in bio.", "NewYear2027 BhagavadGita MihiraApp", "Bhagavad Gita 6.5 · reflective application")

add("2027-01-02_saphala_ekadashi", "Saphala Ekadashi: the possibility of renewal",
    "The traditional story of Lumpaka gives the observance a theme of change and a new beginning.", [
    ("The narrative", "Lumpaka, an exiled prince, spends a cold night hungry beneath a peepal tree. In the story, his unintended fast and vigil coincide with Ekadashi, and an offering to Vishnu marks a turning point."),
    ("Reading the story", "The account belongs to the devotional tradition of the vrata. It can invite reflection on the possibility of change without becoming a promise of a particular outcome."),
    ("Observe with care", "Check Ekadashi and parana timings for your city and tradition. If fasting may affect your health or medication, seek medical advice; prayer and reading are also ways to participate.")],
    "A new beginning can start with an honest review of how you wish to live.", "SaphalaEkadashi HinduTraditions Reflection", "Traditional Saphala Ekadashi narrative")

add("2027-01-02_guidance_new_year", "A question to carry into the year",
    "Some questions become clearer when you give them a passage, a notebook and time.", [
    ("What is mine to do?", "Gita 18.47 offers a starting point for considering one’s own dharma. Reflect on your responsibilities and abilities before comparing your path with someone else’s."),
    ("How do I relate to results?", "Gita 2.47 distinguishes action from attachment to its fruits. Consider one task you can approach carefully without treating the outcome as a measure of your entire worth."),
    ("What might steadiness mean?", "Gita 2.56 describes steadiness amid difficulty. Read it as a teaching to explore, allowing room for ordinary emotion and the need for support.")],
    "Guidance in Mihira offers responses with references and a practice to consider. Link in bio.", "BhagavadGita Reflection MihiraApp", "Bhagavad Gita 18.47, 2.47, 2.56 · reflections")

add("2027-01-03_vimshottari_dasha", "Vimshottari Dasha, in context",
    "A Jyotish system of planetary periods whose full cycle spans 120 years.", [
    ("The sequence", "Ketu 7 years · Shukra 20 · Surya 6 · Chandra 10 · Mangala 7 · Rahu 18 · Guru 16 · Shani 19 · Budha 17."),
    ("The starting point", "The Moon’s nakshatra at birth determines the starting period. The portion remaining is calculated from the Moon’s position within that nakshatra."),
    ("The wider reading", "Periods are interpreted alongside the whole chart. A dasha label alone is not a sufficient basis for predicting events or making important life decisions.")],
    "Learn the framework before treating a period’s name as a description of what must happen.", "VimshottariDasha Jyotish Nakshatra", "Traditional Jyotish period system")

add("2027-01-03_ekadashi_week_plan", "Give observances space in your week",
    "A calendar becomes useful when it helps you prepare with care.", [
    ("Confirm the local dates", "Check approaching Ekadashi, Pradosh, Amavasya and festival observances in a Panchang for your city and tradition."),
    ("Plan what participation means", "Allow time for prayer, reading, a temple visit or preparations at home. If you fast, take your health and any medical advice into account."),
    ("Coordinate the week", "Discuss plans with the people they affect. Leave enough room for work, care responsibilities and rest, as well as the observance itself.")],
    "Sacred Timing in Mihira can help you explore windows for upcoming plans. Link in bio.", "Panchang DailyPractice MihiraApp")

add("2027-01-04_uttarayana_explained", "Uttarayana and Makar Sankranti",
    "The astronomical turning of the Sun and the traditional calendar marker need to be distinguished.", [
    ("The solstice", "The Sun’s apparent northward movement begins at the December solstice. This is an astronomical turning point in the annual cycle."),
    ("The sidereal marker", "Makar Sankranti marks the Sun’s entry into Makara in the sidereal zodiac. It is traditionally associated with Uttarayana, although the dates no longer coincide."),
    ("The cultural meaning", "The association appears in the Mahabharata’s account of Bhishma. Understanding both the astronomy and the tradition allows the observance to retain its context.")],
    "For a local observance date and timings, consult the Panchang and tradition you follow.", "Uttarayana MakarSankranti HinduCalendar")

add("2027-01-04_muhurat_after_kharmas", "Plan a ceremony with care",
    "When your family resumes ceremonies after Kharmas, a considered shortlist is more useful than a hurried booking.", [
    ("Define the occasion", "Name the ceremony, the people who need to attend and any practical requirements. Agree on a date range that could work for everyone."),
    ("Compare possible windows", "Check location-based timing and discuss it with your priest or family. The end of a restricted period does not make every subsequent date equally suitable."),
    ("Confirm before committing", "Coordinate the venue, travel and preparations once the date is agreed. Keep practical constraints visible throughout the decision.")],
    "Sacred Timing in Mihira suggests windows for the event and range you choose. Use them as a starting point for planning. Link in bio.", "Muhurat SacredTiming MihiraApp")
