"""Concise on-slide copy; order and slide counts match the existing calendar.
Each slide: heading | supporting copy. Semicolons split reference rows.
Original captions retain extended explanations, dates, and attribution.
"""
COPY = {
'pradosh_tonight': '''A pause at dusk.|Pradosh: a twilight observance honouring Shiva.
The thirteenth lunar day.|Pradosh falls on Trayodashi, twice each lunar month.
Same observance. Different names.|Sunday → Ravi Pradosh;Monday → Som Pradosh;Saturday → Shani Pradosh
A simple way to observe.|Light a lamp;Repeat Om Namah Shivaya;Offer water or bilva leaves
One quiet minute.|Begin at dusk. Check the observance window for your city.''',
'shukla_krishna_paksha': '''One Moon. Two halves.|Shukla and Krishna paksha, explained.
Follow the light.|Shukla: new Moon → full Moon;Krishna: full Moon → new Moon
Growing. Then turning inward.|Shukla is often associated with beginnings.;Krishna with remembrance and completion.
Fifteen tithis each.|Together, the two halves make a 30-tithi lunar month.
Look up tonight.|Is the Moon growing or waning?''',
'panchang_quiz': '''Five questions. No searching.|How well do you know the lunar calendar?
Start with these three.|Tithis in a lunar month: 27 / 30 / 28?;Full Moon: Amavasya / Purnima?;Ekadashi: 9th / 11th / 12th?
Two more.|A tithi spans: 12° / 30°?;Nakshatras: 12 / 24 / 27?
Check your answers.|30 tithis;Purnima = full Moon;Ekadashi = 11th tithi;12° of Sun–Moon separation;27 nakshatras
Which one surprised you?|Keep this for your next look at a Panchang.''',
'rahu_kaal_week': '''Rahu Kaal moves.|A fixed clock time can miss your city’s window.
Remember the daytime segment.|Mon 2 · Tue 7 · Wed 5;Thu 6 · Fri 4 · Sat 3 · Sun 8;Divide sunrise → sunset into eight equal parts.
A pause for beginnings.|Traditionally avoided for new starts. Routine work continues.
Use your local sunrise.|Find windows for your plans in Sacred Timing.''',
'dinacharya_morning': '''A morning you can return to.|Five ideas from dinacharya, the daily routine.
Begin with waking.|Make room for a quiet start. Protect your sleep, too.
Keep the next steps simple.|Cleanse;Move gently;Sit quietly;Make time for breakfast
Moderation belongs here.|Gita 6.17 connects practice with balance in eating, activity, work and sleep.
Choose one step.|Which would fit your morning tomorrow?''',
'same_tithi_different_city': '''Same tithi. Different date?|Why your family’s calendar may differ from yours.
One moment. Two clocks.|A tithi changes at the same instant worldwide. Local clock readings differ.
Sunrise changes the observance.|The tithi present at local sunrise helps determine the day to observe.
Location matters.|Sunrise;Sunset;Local time zone;Your observance tradition
Start with your city.|Explore local windows in Sacred Timing.''',
'what_brings_you': '''What brought you here?|A decision? A restless mind? A question about purpose?
You can start anywhere.|Decision fatigue;Career burnout;Search for purpose;Disconnected from roots;Restless mind
Begin with what is on your mind.|Explore real-life questions in Guidance.
Bring your own words.|Explore Guidance in Mihira.''',
'what_is_kharmas': '''Why does the wedding wait?|Understanding Kharmas.
A month marked by the Sun.|In this observance, the Sun’s passage through Dhanu marks the pause.
Why Dhanu?|The sign belongs to Jupiter. Some traditions pause major ceremonies during this transit.
A pause for ceremonies.|Worship continues.;Charity continues.;Planning continues.
Ask about your family’s custom.|Observance varies by region and tradition.''',
'plan_around_kharmas': '''The ceremony can wait. The planning needn’t.|Make room for Kharmas in your calendar.
Before. During. After.|Before: review your plans.;During: prepare and practise.;After: confirm suitable dates.
Start with a shortlist.|What is beginning?;Who needs to be there?;Which weeks work?
Find a window that fits.|Explore your date range in Sacred Timing.''',
'family_whatsapp_6am': '''The sun isn’t up. The family group is.|6:02 AM · Good morning from everyone.''',
'guidance_career_burnout': '''When work feels too heavy.|A few questions to sit with, drawn from the Gita.
What is yours to do?|Gita 3.8 centres the work that is yours to undertake.
What isn’t yours to control?|Gita 2.47 separates action from attachment to results.
Put it on paper.|One column: what I can influence.;One column: what I cannot.
Bring the question behind the tiredness.|Explore Guidance in Mihira.''',
'sun_into_dhanu_rashis': '''One reflection for your rashi.|A traditional lens for the Sun’s passage through Dhanu. Read for your Moon sign.
Study. Review. Connect.|Mesha → Thank a teacher.;Vrishabha → Review a shared commitment.;Mithuna → Make time for a conversation.
Care. Create. Return.|Karka → Tend one daily routine.;Simha → Make something for enjoyment.;Kanya → Call an elder.
Speak. Listen. Begin.|Tula → Send the message.;Vrishchika → Listen at the family table.;Dhanu → Begin a small morning practice.
Rest. Reconnect. Contribute.|Makara → Make space for rest.;Kumbha → Reconnect with a friend.;Meena → Ask for useful feedback.''',
'gita_in_18_weeks': '''One chapter a week.|An 18-week reading plan for the Gita.
Read. Understand. Reflect.|Read a few verses.;Sit with their meaning.;Write one line in your notebook.
Let the chapters set the pace.|Weeks 1–6 → Chapters 1–6;Weeks 7–12 → Chapters 7–12;Weeks 13–18 → Chapters 13–18
A verse left you with a question?|Bring it to Guidance in Mihira.''',
'gita_2_20': '''Never born. Never dies.|The self, through the lens of Gita 2.20.
The teaching in brief.|Krishna describes the self as unborn and enduring beyond the body. A paraphrase of Gita 2.20.
Three words to sit with.|Ajaḥ → unborn;Nityaḥ → eternal;Śāśvataḥ → enduring
The conversation begins with grief.|Arjuna’s distress comes before Krishna’s teaching.
You can still miss them.|A spiritual teaching need not erase the feeling of loss.
What stays with you?|Write one thing you still carry from someone you miss.''',
'holiday_travel_muhurat': '''Before you leave home.|A little planning for the journey ahead.
What tradition considers.|Weekday;Chaughadiya;Rahu Kaal;Your departure location
Leave room to leave calmly.|Pack ahead.;Say your goodbyes.;Allow time for the unexpected.
Find your departure window.|Explore Sacred Timing in Mihira.''',
'nakshatra_ardra': '''Ardra. The storm and what follows.|The sixth of the 27 nakshatras.
Ardra at a glance.|Rashi → Mithuna;Span → 6°40′–20°;Deity → Rudra;Ruler → Rahu;Symbol → teardrop
Why the storm?|Tradition associates Ardra with intensity, upheaval and renewal.
After a difficult day.|Name the feeling. Put one small thing back in order.
Look for Ardra in your chart.|Start with the Moon’s nakshatra.''',
'daily_where_energy_goes': '''Where did your energy go today?|Try a four-part check-in.
Give each a score out of five.|Body;Work;Relationships;Mind
One low score. One small action.|Relationships: 2/5 → Call your sister after dinner.
Give your day a little direction.|Three focus areas, actions and time windows in Daily Alignment.''',
'mokshada_ekadashi_story': '''An observance of remembrance.|The story behind Mokshada Ekadashi.
A king wakes troubled.|In the traditional story, Vaikhanasa dreams of his late father’s suffering.
The sage’s counsel.|Observe Ekadashi and offer its merit to his father. The story ends in liberation.
Ways people observe.|Prayer;Reading the Gita;Remembering ancestors;Fasting, where appropriate
Who comes to mind?|Take a quiet moment to remember them. Check local observance dates.''',
'guidance_ask_the_gita': '''Bring the question you actually have.|Guidance in Mihira.
A question becomes a conversation.|Your words. Sources from the texts. A practical next step.
Read the source, too.|Guidance shows the texts behind its answer.
What would you ask tonight?|Begin in Guidance.''',
'gita_jayanti': '''A conversation that still speaks.|Gita Jayanti honours Krishna’s teaching to Arjuna.
700 verses. 18 chapters.|One conversation at a moment of doubt.
When results occupy your mind.|Gita 2.47: attend to action without clinging to its fruits. Paraphrase.
When you need encouragement.|Gita 6.5: lift yourself up; be a friend to yourself. Paraphrase.
When you think about surrender.|Gita 18.66: Krishna invites refuge in him. Paraphrase.
Which verse will you sit with?|Read it slowly. Return to its context.''',
'daily_verse': '''One verse is enough to begin.|Make a little room for the Gita today.
Read. Notice. Act.|Read slowly.;Notice one word.;Choose one small action.
Try the word “friend”.|Gita 6.5 describes the self as friend or adversary. How will you speak to yourself today?
Your daily verse, in Mihira.|Open Daily Alignment and explore Reflect.''',
'tratak_how_to': '''A still flame. A steady gaze.|An introduction to tratak, a traditional yogic practice.
Begin with the setting.|A stable candle, a quiet room and a comfortable seat. Keep the flame safely away.
Gaze. Close. Rest.|Look softly.;Blink naturally.;Close your eyes and rest.
There is no target to beat.|Keep it brief. Stop at discomfort or strain.
Check before you practise.|Eye conditions or sensitivity to flickering light? Seek clinical advice first. Never leave a flame unattended.''',
'guidance_restless_mind': '''Your mind wandered again.|There is a practice in coming back.
Return, gently.|Gita 6.26 describes bringing the wandering mind back. Again and again.
Try one return.|Notice your next breath. When attention drifts, begin again.
Start where you are.|Bring your question to Guidance.
Ask what is on your mind.|Explore Guidance in Mihira.''',
'kharmas_new_car_waits': '''“The offer ends in December.” “We’ll talk after Sankranti.”|Two calendars. One car purchase.''',
'weekday_lords': '''The planet is in the name.|Ravivar. Somvar. Mangalvar.
Seven days. Seven associations.|Sun → Surya · Mon → Chandra;Tue → Mangala · Wed → Budha;Thu → Guru · Fri → Shukra;Sat → Shani
One part of the picture.|Vara, the weekday, is one of the Panchang’s five limbs.
Look beyond the weekday.|Explore windows for your plans in Sacred Timing.''',
'dattatreya_24_gurus': '''A teacher doesn’t always know they’re teaching.|Dattatreya and the 24 gurus.
Learning from ordinary life.|The Bhagavata Purana recounts lessons drawn from nature, people and everyday encounters.
Twenty-four teachers. A few may surprise you.|Earth;Honeybee;Child;Arrow-maker;Spider;Ocean
Three lessons to carry.|Earth → patience;Honeybee → take the essence;Child → simple joy
Who taught you without knowing it?|A person, a place, or something you noticed.''',
'muhurat_griha_pravesh': '''A new home. A considered beginning.|What goes into a griha pravesh muhurat?
Four parts of the timing.|Tithi → lunar day;Nakshatra → Moon’s star;Vara → weekday;Lagna → rising sign
Why some families wait.|Kharmas is a pause for housewarmings in some traditions.
Plan before you book.|Choose a range.;Shortlist windows.;Confirm with your family priest.
Find windows for your new home.|Explore Sacred Timing in Mihira.''',
'gita_6_35': '''A restless mind isn’t a new problem.|Arjuna asked about it, too.
Two words in Krishna’s reply.|Abhyasa: practice.;Vairagya: letting go.;Gita 6.35, in brief.
“As difficult as the wind.”|Arjuna’s comparison gives the conversation its starting point.
Try one of each.|Practice → Return to a quiet seat.;Letting go → Put the phone aside.
Which needs your attention today?|Returning to practice, or loosening your grip?''',
'holiday_calm_daily': '''The house is full. Take a moment.|A small pause in a busy holiday week.
Keep the pause simple.|One verse.;A few comfortable breaths.;One action for the day.
Make it specific.|“Walk with Dadi after lunch” is a place to start.
A little space for yourself.|Begin with Daily Alignment in Mihira.''',
'myth_vs_fact_kharmas': '''Does everything stop in Kharmas?|Four common misunderstandings.
“No worship this month.”|Worship, japa and charity continue.
“It is an unlucky month.”|Many traditions treat it as a pause for major ceremonies.
“Every family observes it alike.”|Customs differ across regions and communities.
“You cannot prepare anything.”|Planning, research and arrangements can continue.
What does your family observe?|Ask about the custom behind the rule.''',
'guidance_disconnected_roots': '''Far from home. Still connected.|A few small ways to return to your roots.
Choose one familiar thread.|A verse with tea.;A family recipe.;A call to an elder.;Your local festival calendar.
“Why do we do this, Nani?”|Some questions are worth a long call.
Begin with your question.|Explore your connection to tradition in Guidance.
Ask what you never got to ask.|Explore Guidance, with sources from the sacred texts.''',
'chaughadiya': '''A day in eight parts.|A first look at Chaughadiya.
Learn the seven names.|Amrit · Shubh · Labh;Char;Udveg · Kaal · Rog
Start with sunrise and sunset.|Divide the daytime into eight equal parts. The night has its own eight.
The same label won’t mean the same time.|The weekday, location and season shape the windows.
One guide among several.|For major ceremonies, a full muhurat considers more than Chaughadiya.''',
'panchang_reading_habit': '''Five words. A different view of the day.|Begin reading the Panchang.
The five limbs.|Tithi → lunar day;Vara → weekday;Nakshatra → Moon’s star;Yoga → Sun–Moon combination;Karana → half a tithi
Start with two.|Notice today’s tithi and weekday. Add the others as you learn.
Look. Ask. Choose.|Let the calendar inform one choice in your day.
A daily starting point.|Explore Daily Alignment in Mihira.''',
'navagraha': '''Nine grahas. More than planets.|The Navagraha in Jyotish.
What counts as a graha?|The Sun and Moon are included. Rahu and Ketu are lunar nodes, not physical planets.
The traditional associations.|Surya → self · Chandra → mind;Mangala → courage · Budha → speech;Guru → wisdom · Shukra → beauty;Shani → discipline;Rahu → desire · Ketu → detachment
Which would you like to understand?|Start with one graha, then read it within the whole chart.''',
'year_review_guidance': '''Before you close the year.|Three questions for a quiet page.
Write one line for each.|Where did my energy go?;What did I keep avoiding?;What will I carry forward?
The highs and lows both move.|Gita 2.14 reflects on the passing nature of pleasure and pain.
Still sitting with a question?|Bring it to Guidance in Mihira.''',
'sankalpa_2027': '''What do you want to live by?|Begin the year with a sankalpa.
A value you can practise.|“I speak gently at home.” One intention, expressed in everyday life.
Keep it close to you.|Choose a value.;Put it in one sentence.;Return to it deliberately.
Finish this sentence.|Because I value ___, today I will ___.''',
'sankalpa_to_daily': '''Give your intention a place in the day.|A sankalpa becomes concrete through action.
“I stay steady.”|Body → Pause on waking.;Work → Give one task your attention.;People → Listen before replying.
Choose when, too.|After breakfast. Before a meeting. At the evening table.
Three actions for the day ahead.|Explore Daily Alignment in Mihira.''',
'nri_festival_googling': '''You searched three sites. Then called Mum.|Every festival, abroad.''',
'city_time_sacred_timing': '''A Delhi time isn’t a London time.|Your location changes the sacred calendar.
Start with your sunrise.|Daytime windows depend on local sunrise and sunset.
A clock conversion is only part of it.|The tithi changes once worldwide. The observance also depends on local sunrise.
Use the city you are in.|Explore local windows in Sacred Timing.''',
'sandhya_three_junctions': '''The day has three turning points.|Sandhya: dawn, noon and dusk.
Three names to know.|Prātaḥ → dawn;Madhyāhna → noon;Sāyam → dusk
A pause at each threshold.|Dawn → Set an intention.;Noon → Notice your morning.;Dusk → Offer a moment of thanks.
Which pause fits your day?|Begin with one.''',
'daily_new_year_habit': '''Start with one morning.|Make room for a daily practice in 2027.
Read. Reflect. Act.|One verse.;One reflection.;One action to begin with.
Missed yesterday?|Today is still a place to begin.
Tomorrow’s starting point.|A verse and focus areas in Daily Alignment.''',
'kabir_doha': '''What keeps getting postponed?|A question for the last day of the year.
Today. Now.|The doha commonly attributed to Kabir urges us to act before the moment passes.
Three words carry the thought.|Kāl → tomorrow;Āj → today;Ab → now
Choose the thing you keep delaying.|The call. The apology. The first page.
What can you begin tonight?|Give it two minutes.''',
'mihira_in_one_minute': '''A place to begin each day.|Meet Mihira.
Three ways in.|Daily → A verse and focus areas.;Sacred Timing → Windows for your plans.;Guidance → Questions, sources, a next step.
Time. Your chart. The texts.|Panchang;Vedic birth chart;Sacred literature
Begin with what you need today.|Explore Mihira.''',
 'this_or_that_practice': '''What practice fits your life?|Choose from five pairs.
Morning or evening? Sound or stillness?|Dawn / sunset;Japa / quiet sitting;Gita / Upanishads
How will you make space?|A moment of prayer / quiet reflection;Morning notebook / evening lamp
Keep one choice for this week.|Which feels easiest to return to?''',
'first_morning_2027': '''The first morning needs no grand promise.|Give yourself a gentle beginning.
Before the group chats.|Read one verse.;Write one reflection.;Choose one small action.
Be a friend to yourself.|A thought to carry from Gita 6.5.
Begin the year in Daily Alignment.|A verse, a Reflect prompt and focus areas for your day.''',
'saphala_ekadashi': '''The first Ekadashi of the year.|Saphala means “fruitful”.
A night under a peepal tree.|The traditional story tells of Lumpaka’s unintentional fast and vigil, followed by an offering to Vishnu.
Ways people observe.|Prayer and japa.;Reading sacred texts.;Fasting, where appropriate.
Check your local calendar.|Observance and parana windows depend on your location and tradition.''',
'guidance_new_year': '''One question for the new year.|Bring what is on your mind.
“What is mine to do?”|Reflect on the work you would value even without praise. Inspired by Gita 18.47.
“Why do I dread Monday?”|Name one task within your influence. A reflection on Gita 2.47.
“What if it goes wrong?”|Name a practical next step, then return to today. A reflection, not a prediction.
Ask in your own words.|Explore Guidance in Mihira.''',
'vimshottari_dasha': '''What is a dasha?|Planetary periods in Vedic astrology.
The 120-year cycle.|Ketu 7 · Shukra 20 · Surya 6;Chandra 10 · Mangala 7 · Rahu 18;Guru 16 · Shani 19 · Budha 17;Durations in years.
Your starting point is the Moon.|The birth nakshatra and the Moon’s position within it determine the starting period and balance.
Read it with the whole chart.|A dasha is one part of a traditional interpretation, not a guaranteed outcome.
Start with the sequence.|Save the cycle as a reference while you learn.''',
'ekadashi_week_plan': '''Make room before the week fills.|Bring the sacred calendar into your planning.
Four dates to look up locally.|Ekadashi;Pradosh;Amavasya;Makar Sankranti
Plan around what you observe.|Leave space for prayer, family and the commitments that matter to you.
Find windows for your plans.|Explore the weeks ahead in Sacred Timing.''',
'uttarayana_explained': '''Why does Uttarayana have two dates?|The Sun’s northward journey and its traditional calendar marker.
Watch the sunrise point.|After the December solstice, sunrise gradually moves northward along the horizon.
Two markers to distinguish.|Astronomy → December solstice;Traditional observance → Makar Sankranti
A story of waiting.|In the Mahabharata, Bhishma waits for Uttarayana before leaving his body.
Same idea. Different markers.|Keep the astronomical turn and the traditional observance distinct.''',
'muhurat_after_kharmas': '''Planning a big beginning?|Make a shortlist before making a booking.
Start with the essentials.|Name the event.;Check family availability.;Choose a date range.;Shortlist windows.;Confirm, then book.
Look at the whole timing.|Tithi;Nakshatra;Weekday;Time and location
Find your starting window.|Explore your date range in Sacred Timing.''',
}
