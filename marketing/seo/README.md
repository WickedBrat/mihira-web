# SEO and blog calendar, Dec 2026 to Apr 2027

Built Wed 9 Dec 2026. One calendar for three things that have to line up: the blog post, the page work on getmihira.com, and the Instagram post that points at it. The Instagram posting calendar stays in `../instagram/posts/README.md`; the tie-in rows listed at the bottom of this file were added there as `brief only`.

Status values in the table: `planned` → `doing` → `done`, or `skipped` (say why in the Item cell).

## What the data says

Search Console, 7 Sep to 6 Dec 2026 (full numbers in the project doc `claude/seo-baseline.md`):

- 152 clicks and 11.6K impressions, and 82% of the clicks went to four Diwali pages: one blog post and three city pages.
- 68% of all impressions came in the four days ending on Diwali. Impressions only started rising two weeks before. A page has to be indexed and ranking before that final week.
- Google has indexed 11 pages and never crawled 30 others, including `/ask-mihira`, `/daily-alignment`, `/blog` and 21 of the 24 city pages. The three city pages that were indexed are the ones that earned clicks.
- Since mid-November the site gets 15 to 29 impressions a day. Nothing recurring ranks yet.

Google Trends, United States, past 12 months, checked Wed 9 Dec 2026 (weekly peak; each chart is scaled to its own highest term):

| Chart | Term | Peak | Note |
|---|---|---|---|
| A | makar sankranti | 100 | Rising queries: "makar sankranti 2026 usa", "makar sankranti 2027" |
| A | holi 2026 | 77 | Rising: "holika dahan", "holi dahan 2026 date" |
| A | ugadi | 61 | Strongest share in Texas, Tennessee, North Carolina, Virginia |
| A | maha shivaratri | 12 | Rising: "maha shivaratri 2026 in usa" |
| A | vasant panchami | 8 | Rising: "vasant panchami 2026 usa" |
| B (ugadi = 100) | hanuman jayanti | 41 | About 25 on chart A's scale |
| B | ram navami | 33 | About 20 on chart A's scale |
| B | akshaya tritiya | 19 | About 12 on chart A's scale |
| B | vaikuntha ekadashi | 4 | About 2 on chart A's scale |
| C (ugadi = 100) | panchang | 18 | Weekly average 13 against 5 for ugadi: the steadiest term measured |
| C | choghadiya | 5 | Peaks at Diwali |
| C | rahu kaal | 1 | |
| C | griha pravesh muhurat | 1 | |

Trends blocked further queries after these three charts, so Lohri, Pongal, Gudi Padwa, Navratri and the explainer topics in the backlog are not checked yet.

## Rules this calendar follows

1. **Search demand first.** Same rule as `web/content/blog/README.md` on the branch `claude/blog-search-demand-rules`: a topic is written only if people in the US search for it. Every Blog row below names its evidence.
2. **Lead time.** Festival post live 5 to 6 weeks before the day. City pages live 4 weeks before. Refresh and re-check the times 10 days before. The README's "7 to 21 days" window is too late for a site Google crawls this slowly.
3. **Index on the day.** Every new URL is requested in Search Console (URL Inspection → Request indexing) the day it goes live, and is linked from the homepage or a hub page.
4. **One URL per festival, reused every year.** City pages carry no year in the URL, as `/diwali/edison-nj` already does, so next year's page inherits this year's ranking.
5. **Answer first.** Date and city time in the first sentence, both spellings where people use both ("Laxmi" and "Lakshmi"), and a short FAQ. Search Console shows chat-style follow-ups ("in california", "yes for new jersey", zip codes), which means Google's AI answers read these pages.
6. **Times come from the engine.** `npx -y tsx scripts/blog-timings.ts`, spot-checked against Drik Panchang, as the blog README requires.
7. **On days with no Blog row**, the daily blog task follows its rotation, but only for a topic that passes the demand check. A skipped day is better than a post nobody searches for.

## Festival dates, from `core/vedic` (run Wed 9 Dec 2026)

| Festival | US date | India date | Window the engine gives | Checked against Drik Panchang |
|---|---|---|---|---|
| Makar Sankranti | Thu 14 Jan 2027 | Fri 15 Jan 2027 | Punya Kala | Yes: California 14 Jan from 7:44 AM (engine 7:45), India 15 Jan |
| Vasant Panchami | not in the engine yet | Thu 11 Feb 2027 | none | India date from Drik Panchang |
| Maha Shivaratri | Fri 5 Mar 2027 in San Jose, Los Angeles, Seattle, Phoenix, Dallas, Houston, Austin; Sat 6 Mar 2027 in Chicago, Atlanta, Washington DC, New York / New Jersey, Boston | Sat 6 Mar 2027 | Nishita Kaal | California 5 Mar and India 6 Mar: yes. Eastern cities on 6 Mar: check before publishing |
| Holika Dahan | Sun 21 Mar 2027 | Sun 21 Mar 2027 | Holika Dahan | Not yet |
| Holi | Mon 22 Mar 2027 | Mon 22 Mar 2027 | none | Not yet |
| Ugadi, Gudi Padwa, Chaitra Navratri day 1 | Wed 7 Apr 2027 | Wed 7 Apr 2027 | Ghatasthapana | India date: yes |
| Ram Navami | Wed 14 Apr 2027 | Thu 15 Apr 2027 | Madhyahna | Yes, both |
| Hanuman Jayanti | Tue 20 Apr 2027 | Tue 20 Apr 2027 | none | Not yet |
| Akshaya Tritiya | not in the engine yet | Sun 9 May 2027 (one published calendar; confirm) | none | Not yet |

## Calendar

Who: **blog task** = the daily scheduled blog post; **Claude** = code or content change on request; **Siddhant** = needs your login or your decision.

| Date | Track | Item | Search target | Why | Who | Status |
|---|---|---|---|---|---|---|
| 2026-12-09 Wed | SEO | Request indexing for `/muhurat-finder`, `/ask-mihira`, `/daily-alignment`, `/gurukul`, `/blog`, `/diwali`, `/gita`, `/blog/griha-pravesh-muhurat-usa` (about 10 a day is the limit) | | 30 pages discovered but never crawled | Siddhant | planned |
| 2026-12-09 Wed | SEO | Merge `claude/blog-search-demand-rules` into `master`. The daily task reads `master`, which still has the old rules | | Branch was unmerged on 9 Dec | Siddhant | planned |
| 2026-12-10 Thu | Blog | `makar-sankranti-2027-usa`: Makar Sankranti 2027 in the USA, date and Punya Kala time by city (US 14 Jan, India 15 Jan) | makar sankranti 2027 usa; makar sankranti 2027 date; punya kaal time | Trends 100, the highest term measured; 35 days out | blog task | planned |
| 2026-12-10 Thu | SEO | Request indexing for the new post; link it from the homepage timing section and from `india-panchang-wrong-time-usa` | | Rule 3 | Siddhant | planned |
| 2026-12-11 Fri | SEO | GA4: record App Store button clicks as a key event; add an Apple campaign token per page to the three App Store links and `/get` | | GA4 shows 0 key events; search visits can't be tied to installs | Claude, then Siddhant in GA4 | planned |
| 2026-12-11 Fri | SEO | Sitemap: real last-modified dates; lower priority for the 2026 Diwali city pages and `/lakshmi-puja`; fix "Pre-order" on `/gita` and the past date on `/lakshmi-puja` | | 24 expired pages sit at priority 0.8 to 0.9 | Claude | planned |
| 2026-12-12 Sat | Blog rework | `what-is-a-muhurat`: new title "Muhurat meaning in English: what a muhurat is and how one is chosen", definition in the first paragraph | muhurat meaning in english; what is muhurat | 161 impressions, position 12, 0 clicks | Claude | planned |
| 2026-12-12 Sat | Blog rework | `mokshada-ekadashi-gita-jayanti-2026-usa`: add "Vaikuntha Ekadashi" to the title and first paragraph (same day). No new post | vaikuntha ekadashi 2026 usa | Trends 4 of 100: worth a title edit, not a post | Claude | planned |
| 2026-12-13 Sun | SEO | Internal links: a "Festival times by city" block in the footer, feature pages linked from the homepage body, city pages linked from their hub | | Uncrawled pages are mostly ones with few links pointing at them | Claude | planned |
| 2026-12-14 Mon | Blog | `what-is-panchang`: what a panchang is, its five parts, and how to read today's in a US city | panchang; panchang today; what is panchang | Trends: steadiest term measured, average 13 a week | blog task | planned |
| 2026-12-15 Tue | SEO | Turn `/diwali/[city]` into a general template: `/festivals/[festival]` hub plus `/festivals/[festival]/[city]` for the 24 cities, fed by `core/vedic`, with FAQ and breadcrumb schema. First festival: Makar Sankranti. Due Sun 20 Dec 2026 | makar sankranti 2027 [city]; punya kaal time [city] | The three indexed Diwali city pages earned 54% of all clicks | Claude | planned |
| 2026-12-17 Thu | Blog | `hindu-festivals-2027-usa`: Hindu festival dates for 2027 in the USA, and the ones that fall a day earlier than in India | hindu festivals 2027; hindu calendar 2027 usa | Engine: Makar Sankranti, Ram Navami, Ganesh Chaturthi and Diwali fall a day earlier in the US; Shivaratri and Janmashtami split by city. Run the demand check first | blog task | planned |
| 2026-12-18 Fri | SEO | Blog: image and real modified date in Article schema, breadcrumbs, dates on the index, category pages | | Daily posts have no topic hubs to link into | Claude | planned |
| 2026-12-20 Sun | SEO | Launch `/festivals/makar-sankranti` and its city pages; request indexing for the hub and for Edison, San Jose and Charlotte first | | 25 days out; those three cities are already indexed for Diwali | Claude, Siddhant | planned |
| 2026-12-20 Sun | SEO | Engine: add Vasant Panchami, Ugadi and Gudi Padwa (as names for Chaitra Navratri day 1), Akshaya Tritiya, Dhanteras, Naraka Chaturdashi, Bhai Dooj | | Blog rule: no time in a post unless the engine produced it | Claude | planned |
| 2026-12-22 Tue | Blog | Lohri and Pongal 2027 in the USA. Write only if the Trends check passes | lohri 2027; pongal 2027 usa | Not checked (Trends blocked) | blog task | planned |
| 2026-12-28 Mon | SEO | Launch `/panchang/[city]`: today's tithi, nakshatra, sunrise, Rahu Kaal, Abhijit and Choghadiya for the 24 cities, refreshed daily | panchang today [city]; rahu kaal today [city] | Year-round demand; Rahu Kaal and Choghadiya are too small for posts of their own (Trends 1 and 5) | Claude | planned |
| 2026-12-30 Wed | SEO | Brand: add the App Store listing and @askmihira to the Organization `sameAs`; update `llms.txt` with Gurukul, `/gita`, festival and panchang pages | mihira app | "mihira" sits at position 9.2 with 2 clicks from 198 impressions | Claude | planned |
| 2027-01-04 Mon | Review | Search Console clicks, impressions and indexed pages; GA4 key events; update `claude/seo-baseline.md`. Trends check for the February and March topics (five terms a chart, a minute apart) | | Baseline: 11 pages indexed on 9 Dec | Siddhant or Claude | planned |
| 2027-01-05 Tue | Blog refresh | Makar Sankranti post: re-check times against Drik Panchang, link the city pages, request re-indexing | | 9 days out | Claude | planned |
| 2027-01-07 Thu | Blog | `diwali-2027-date-usa`: Diwali 2027 in the USA is Thu 28 Oct 2027 (India Fri 29 Oct 2027) | when is diwali in usa; diwali 2027 date | "when is diwali in usa" queries rank 10 to 14 on the 2026 post (913 impressions, 0 clicks) | blog task | planned |
| 2027-01-10 Sun | Instagram | Sankranti: 14 Jan in the US, 15 Jan in India (value) | | Points at the blog post four days before the day | new brief | planned |
| 2027-01-12 Tue | Instagram | Existing briefs 12 to 15 Jan (mom's Sankranti time, Kharmas is over, Makar Sankranti, Sun into Makara): name the US date and send people to the link in bio | | Already in the Instagram calendar | existing briefs | planned |
| 2027-01-14 Thu | Blog | Vasant Panchami 2027 (India Thu 11 Feb 2027). One post, no city pages, and only if the engine supports it by then | vasant panchami 2027 usa | Trends 8: low | blog task | planned |
| 2027-01-20 Wed | Instagram | The five parts of a panchang (value) and today's panchang for your city (product) | | Supports `what-is-panchang` and the `/panchang` pages | new briefs | planned |
| 2027-01-28 Thu | Blog | `maha-shivaratri-2027-usa`: Maha Shivaratri 2027 in the USA, 5 March or 6 March? Nishita Kaal by city | maha shivaratri 2027 usa; maha shivaratri 2027 date and time | Trends 12, but the date splits across US cities, which no India-based page answers | blog task | planned |
| 2027-02-01 Mon | Review | Same checks as 4 Jan | | | Siddhant or Claude | planned |
| 2027-02-04 Thu | SEO | `/festivals/maha-shivaratri` and city pages live; request indexing | | 4 weeks out | Claude, Siddhant | planned |
| 2027-02-09 Tue | Instagram | Vasant Panchami (value). Drop it if the blog post was skipped | | | new brief | planned |
| 2027-02-11 Thu | Blog | `holi-2027-usa`: Holi 2027 date in the USA and Holika Dahan muhurat by city | holi 2027 date usa; holika dahan 2027 time | Trends 77 | blog task | planned |
| 2027-02-18 Thu | SEO | `/festivals/holi` and city pages live (Holika Dahan window on each); request indexing | | 4 weeks out | Claude, Siddhant | planned |
| 2027-02-24 Wed | Blog refresh | Maha Shivaratri post: re-check times, link city pages | | 9 days out | Claude | planned |
| 2027-02-25 Thu | Blog | `ugadi-gudi-padwa-2027-usa`: Ugadi and Gudi Padwa 2027 date in the USA | ugadi 2027 usa; gudi padwa 2027 date | Trends 61 | blog task | planned |
| 2027-03-01 Mon | Review | Same checks as 4 Jan | | | Siddhant or Claude | planned |
| 2027-03-02 Tue | Blog | `chaitra-navratri-2027-usa`: Chaitra Navratri 2027, Ghatasthapana muhurat by city. Run the demand check first | chaitra navratri 2027 usa; ghatasthapana muhurat 2027 | Not checked (Trends blocked) | blog task | planned |
| 2027-03-02 Tue | Instagram | Shivaratri: which date in your US city (value, 2 Mar); your city's Nishita Kaal in Sacred Timing (product, 4 Mar); the night itself (value, 5 Mar) | | | new briefs | planned |
| 2027-03-04 Thu | SEO | `/festivals/ugadi` and `/festivals/chaitra-navratri` city pages live, Dallas, Austin and Houston first | | Among the large states, Ugadi's share of these searches is highest in Texas | Claude, Siddhant | planned |
| 2027-03-09 Tue | Blog | `ram-navami-2027-usa`: Ram Navami 2027 is 14 April in the USA and 15 April in India; Madhyahna muhurat by city | ram navami 2027 usa; ram navami 2027 date | Trends about 20 | blog task | planned |
| 2027-03-11 Thu | Blog refresh | Holi post: re-check times, link city pages | | 10 days out | Claude | planned |
| 2027-03-16 Tue | Blog | `hanuman-jayanti-2027-usa`: Hanuman Jayanti 2027 in the USA | hanuman jayanti 2027 usa | Trends about 25 | blog task | planned |
| 2027-03-18 Thu | Instagram | Holika Dahan time changes by city (value, 18 Mar); find it in Sacred Timing (product, 20 Mar); Holi (value, 22 Mar) | | | new briefs | planned |
| 2027-03-25 Thu | Blog refresh | Ugadi and Chaitra Navratri posts: re-check times, link city pages | | 13 days out | Claude | planned |
| 2027-04-01 Thu | Blog | `akshaya-tritiya-2027-usa`: Akshaya Tritiya 2027 in the USA. Needs the engine change of 20 Dec | akshaya tritiya 2027 usa | Trends about 12 | blog task | planned |
| 2027-04-04 Sun | Instagram | Ugadi, Gudi Padwa, Chaitra Navratri: one day, three names (value, 4 Apr); Ghatasthapana window for your city (product, 6 Apr) | | | new briefs | planned |
| 2027-04-05 Mon | Review | Same checks as 4 Jan, then plan the next block from the table below | | | Siddhant or Claude | planned |
| 2027-04-12 Mon | Instagram | Ram Navami: 14 April in the US, 15 April in India (value) | | | new brief | planned |
| 2027-04-19 Mon | Instagram | Hanuman Jayanti (value) | | | new brief | planned |

## Later in 2027: latest dates to stay inside the lead time

| Festival | US date (engine) | Post live by | City pages live by |
|---|---|---|---|
| Janmashtami | Tue 24 Aug 2027 West, Wed 25 Aug 2027 East and India | Tue 13 Jul 2027 | Tue 27 Jul 2027 |
| Ganesh Chaturthi | Fri 3 Sep 2027 (India Sat 4 Sep 2027) | Fri 23 Jul 2027 | Fri 6 Aug 2027 |
| Sharad Navratri | Thu 30 Sep 2027 | Thu 19 Aug 2027 | Thu 2 Sep 2027 |
| Diwali, with Dhanteras, Naraka Chaturdashi and Bhai Dooj | Thu 28 Oct 2027 (India Fri 29 Oct 2027) | Thu 16 Sep 2027 | Thu 30 Sep 2027 |

Diwali is the proven one: give Dhanteras its own page this time (256 impressions at position 3 in 2026 with no page aimed at it), and reuse the existing `/diwali/<city>` URLs.

## Topic backlog: check demand before writing

| Topic | Search target | Evidence so far | Verdict |
|---|---|---|---|
| Griha Pravesh muhurat 2027 in the USA | griha pravesh muhurat 2027 usa | Trends 1 of 100 in the US; the 2026 post is still not indexed | Hold. Get the 2026 post indexed first |
| Rahu Kaal explained | what is rahu kaal | Trends 1 | Section on the `/panchang` pages, not a post |
| Choghadiya explained | choghadiya today | Trends 5, peaking at Diwali | Section on the `/panchang` pages; revisit in October |
| Kharmas 2026 to 2027 | kharmas 2026 end date | Not checked. Instagram already covers Kharmas on 14, 22 and 25 Dec | Check, then decide |
| Lohri and Pongal | lohri 2027; pongal 2027 usa | Not checked | Check before 22 Dec |
| Marriage, namkaran, mundan, vehicle muhurat 2027 | marriage muhurat 2027 usa | Not checked | Check |
| Gita questions | what does the gita say about anxiety; gita 2.47 meaning | Not checked | Check |
| Puja without a pandit | can I do puja at home without a pandit | The blog README's own example; not checked | Check |
| "Is it the same in the USA?" | chat-style follow-ups in Search Console | Seen in Search Console | FAQ lines on city pages, not posts |

## Instagram tie-ins added to `../instagram/posts/README.md`

All `brief only`, each with a `brief.md`. They sit after the built posts (which run to 4 Jan) and do not change any approved row.

| Date | Folder | Type | Points at |
|---|---|---|---|
| 2027-01-10 Sun | `2027-01-10_sankranti_us_vs_india/` | value | `makar-sankranti-2027-usa` |
| 2027-01-20 Wed | `2027-01-20_panchang_five_limbs/` | value | `what-is-panchang` |
| 2027-01-20 Wed | `2027-01-20_todays_panchang_your_city/` | product | `/panchang` city pages |
| 2027-02-09 Tue | `2027-02-09_vasant_panchami/` | value | Vasant Panchami post, if written |
| 2027-03-02 Tue | `2027-03-02_shivaratri_which_date/` | value | `maha-shivaratri-2027-usa` |
| 2027-03-04 Thu | `2027-03-04_shivaratri_nishita_your_city/` | product | `/festivals/maha-shivaratri` |
| 2027-03-05 Fri | `2027-03-05_maha_shivaratri_night/` | value | `maha-shivaratri-2027-usa` |
| 2027-03-18 Thu | `2027-03-18_holika_dahan_city_time/` | value | `holi-2027-usa` |
| 2027-03-20 Sat | `2027-03-20_holi_timing_in_app/` | product | `/festivals/holi` |
| 2027-03-22 Mon | `2027-03-22_holi/` | value | `holi-2027-usa` |
| 2027-04-04 Sun | `2027-04-04_ugadi_gudi_padwa_navratri/` | value | `ugadi-gudi-padwa-2027-usa` |
| 2027-04-06 Tue | `2027-04-06_ghatasthapana_your_city/` | product | `/festivals/chaitra-navratri` |
| 2027-04-12 Mon | `2027-04-12_ram_navami_us_date/` | value | `ram-navami-2027-usa` |
| 2027-04-19 Mon | `2027-04-19_hanuman_jayanti/` | value | `hanuman-jayanti-2027-usa` |

## To make the daily blog task follow this file

The task clones `WickedBrat/mihira-web` and reads `web/content/blog/README.md` on `master`. Two things are needed, both yours to commit:

1. Commit this file (`marketing/seo/README.md`) to `master`.
2. Add one line to `web/content/blog/README.md` under "Categories, in rotation": "First read `marketing/seo/README.md`. If a Blog row is dated today or earlier and is still `planned`, write that post, then set the row to `done`."

## What to measure at each review

- Pages indexed (11 on 9 Dec 2026).
- Impressions a day outside the Diwali pages (15 to 29 in early December).
- Position for "mihira" (9.2).
- App Store clicks from the site (not recorded yet).
