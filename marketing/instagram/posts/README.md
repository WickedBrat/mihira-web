# Instagram posts, Dec 2026 to Jan 2027

One folder per post. Folders with PNGs are ready to post (caption in caption.md). Folders with only brief.md are planned and still need slides.

Visual themes rotate by pillar so the grid never repeats itself:

- **night**: Night sky (navy, stars, gold moon/constellation)
- **parch**: Parchment (cream, deep saffron, Devanagari hero)
- **saffron**: Saffron (bold orange, dark type, chat or meme)
- **paper**: Paper (cream + navy + rust, quiz/planner cards)
- **dark**: Dark glow (product: real app screens)
- **dawn**: Dawn (navy-to-saffron horizon, diagrams)

Dec 5 – Jan 4 were built on Dec 4 (two a day, all approved; see `_generator/posts_a…d.py`). Built posts (Dec 4-12) use: Utpanna Ekadashi = night, How Mihira works = dark, Gita 3.35 = parchment, Amavasya meme = saffron, Daily Alignment = dawn + night diagram + paper planner + dark, Mrigashira = night constellation, Panchang quiz = paper, Same tithi = split clocks.

## Auto-posting (Instagram API)

This table is the posting calendar. Two posts go out per day, one of each type:

- **Informational (`value`)**: scheduled task "Mihira · Instagram API post (informational)", about 10 AM IST.
- **App (`product`)**: scheduled task "Mihira · Instagram API post (app)", about 7 PM IST.

Each run publishes **one** post of its type: the oldest row of that type whose Status is `approved` and whose date is today or earlier, and only if no post of that type has gone out today. It then sets the row to `posted` and logs the link in `../posted.md`. A row's type comes from the Type column, or from the `Type:` line in caption.md/brief.md when the column is blank. For two posts a day, give each date one `value` row and one `product` row.

- Status flow: `brief only` → `ready` (slides built, awaiting review) → **`approved`** (you set this) → `posted` (set by the task).
- To approve, change `ready` to `approved` in the Status column. Nothing posts without it.
- To change the date, edit the Date cell. To skip a post, leave it at `ready`.
- Slides are `NN.png` (or one image) plus `caption.md`; the caption is everything after the first `---`.
- The task converts slides to 1080×1350 JPEGs and pushes them to the public repo `WickedBrat/mihira-ig-media` (the API only takes public image URLs). Script: `_publisher/publish.py` (`python3 _publisher/publish.py status` shows the calendar).

| Date | Folder | Pillar | Type | Theme | Status |
|---|---|---|---|---|---|
| 2026-12-04 | 2026-12-04_utpanna_ekadashi/ | see caption.md | | | posted |
| 2026-12-05 | 2026-12-05_ekadashi_parana/ | Learn | value | night | posted |
| 2026-12-05 | 2026-12-05_how_mihira_works/ | see caption.md | | | posted |
| 2026-12-06 | 2026-12-06_pradosh_tonight/ | Sacred calendar | value | night | approved |
| 2026-12-06 | 2026-12-06_three_not_thirty/ | App offerings (Daily) | product | dark | posted |
| 2026-12-07 | 2026-12-07_hard_conversation_timing/ | App offerings (Sacred Timing) | product | dark | posted |
| 2026-12-07 | 2026-12-08_tomorrow_is_amavasya/ | see caption.md | | | posted |
| 2026-12-08 | 2026-12-07_gita_3_35/ | see caption.md | | | posted |
| 2026-12-08 | 2026-12-08_guidance_decision_fatigue/ | App offerings (Guidance) | product | dark | posted |
| 2026-12-09 | 2026-12-09_shukla_krishna_paksha/ | Learn | value | night | approved |
| 2026-12-09 | 2026-12-09_daily_alignment/ | see caption.md | | | posted |
| 2026-12-10 | 2026-12-10_nakshatra_mrigashira/ | see caption.md | | | posted |
| 2026-12-10 | 2026-12-10_reflect_one_line/ | App offerings (Daily) | product | dark | approved |
| 2026-12-11 | 2026-12-11_panchang_quiz/ | see caption.md | | | approved |
| 2026-12-11 | 2026-12-11_rahu_kaal_week/ | App offerings (Sacred Timing) | product | dark | approved |
| 2026-12-12 | 2026-12-12_dinacharya_morning/ | Learn | value | dawn | approved |
| 2026-12-12 | 2026-12-12_same_tithi_different_city/ | see caption.md | | | approved |
| 2026-12-13 | 2026-12-13_asato_ma/ | Learn | value | parch | posted |
| 2026-12-13 | 2026-12-13_what_brings_you/ | App offerings (Guidance) | product | dark | approved |
| 2026-12-14 | 2026-12-14_what_is_kharmas/ | Learn | value | night | approved |
| 2026-12-14 | 2026-12-14_plan_around_kharmas/ | App offerings (Sacred Timing) | product | dawn | approved |
| 2026-12-15 | 2026-12-15_family_whatsapp_6am/ | Relatable | value | saffron | approved |
| 2026-12-15 | 2026-12-15_guidance_career_burnout/ | App offerings (Guidance) | product | parch | approved |
| 2026-12-16 | 2026-12-16_sun_into_dhanu_rashis/ | Rotating engagement (rashi) | value | night | approved |
| 2026-12-16 | 2026-12-16_gita_in_18_weeks/ | App offerings (Guidance) | product | parch | approved |
| 2026-12-17 | 2026-12-17_gita_2_20/ | Learn | value | parch | approved |
| 2026-12-17 | 2026-12-17_holiday_travel_muhurat/ | App offerings (Sacred Timing) | product | dawn | approved |
| 2026-12-18 | 2026-12-18_nakshatra_ardra/ | Learn | value | night | approved |
| 2026-12-18 | 2026-12-18_daily_where_energy_goes/ | App offerings (Daily) | product | paper | approved |
| 2026-12-19 | 2026-12-19_mokshada_ekadashi_story/ | Sacred calendar | value | night | approved |
| 2026-12-19 | 2026-12-19_guidance_ask_the_gita/ | App offerings (Guidance) | product | dark | approved |
| 2026-12-20 | 2026-12-20_gita_jayanti/ | Sacred calendar | value | parch | approved |
| 2026-12-20 | 2026-12-20_daily_verse/ | App offerings (Daily) | product | parch | approved |
| 2026-12-21 | 2026-12-21_tratak_how_to/ | Learn | value | dawn | approved |
| 2026-12-21 | 2026-12-21_guidance_restless_mind/ | App offerings (Guidance) | product | dark | approved |
| 2026-12-22 | 2026-12-22_kharmas_new_car_waits/ | Relatable | value | saffron | approved |
| 2026-12-22 | 2026-12-22_weekday_lords/ | App offerings (Sacred Timing) | product | dark | approved |
| 2026-12-23 | 2026-12-23_dattatreya_24_gurus/ | Sacred calendar | value | night | approved |
| 2026-12-23 | 2026-12-23_muhurat_griha_pravesh/ | App offerings (Sacred Timing) | product | dark | approved |
| 2026-12-24 | 2026-12-24_gita_6_35/ | Learn | value | parch | approved |
| 2026-12-24 | 2026-12-24_holiday_calm_daily/ | App offerings (Daily) | product | dark | approved |
| 2026-12-25 | 2026-12-25_myth_vs_fact_kharmas/ | Rotating engagement (myth vs fact) | value | paper | approved |
| 2026-12-25 | 2026-12-25_guidance_disconnected_roots/ | App offerings (Guidance) | product | dark | approved |
| 2026-12-26 | 2026-12-26_chaughadiya/ | Learn | value | dawn | approved |
| 2026-12-26 | 2026-12-26_panchang_reading_habit/ | App offerings (Daily) | product | dark | approved |
| 2026-12-27 | 2026-12-27_navagraha/ | Learn | value | night | approved |
| 2026-12-27 | 2026-12-27_year_review_guidance/ | App offerings (Guidance) | product | dark | approved |
| 2026-12-28 | 2026-12-28_sankalpa_2027/ | Learn | value | dawn | approved |
| 2026-12-28 | 2026-12-28_sankalpa_to_daily/ | App offerings (Daily) | product | dark | approved |
| 2026-12-29 | 2026-12-29_nri_festival_googling/ | Relatable | value | saffron | approved |
| 2026-12-29 | 2026-12-29_city_time_sacred_timing/ | App offerings (Sacred Timing) | product | dark | approved |
| 2026-12-30 | 2026-12-30_sandhya_three_junctions/ | Learn | value | dawn | approved |
| 2026-12-30 | 2026-12-30_daily_new_year_habit/ | App offerings (Daily) | product | dark | approved |
| 2026-12-31 | 2026-12-31_kabir_doha/ | Learn | value | parch | approved |
| 2026-12-31 | 2026-12-31_mihira_in_one_minute/ | App offerings (Overview) | product | dark | approved |
| 2027-01-01 | 2027-01-01_this_or_that_practice/ | Rotating engagement (this or that) | value | paper | approved |
| 2027-01-01 | 2027-01-01_first_morning_2027/ | App offerings (Daily) | product | dark | approved |
| 2027-01-02 | 2027-01-02_saphala_ekadashi/ | Sacred calendar | value | night | approved |
| 2027-01-02 | 2027-01-02_guidance_new_year/ | App offerings (Guidance) | product | dark | approved |
| 2027-01-03 | 2027-01-03_vimshottari_dasha/ | Learn | value | night | approved |
| 2027-01-03 | 2027-01-03_ekadashi_week_plan/ | App offerings (Sacred Timing) | product | dark | approved |
| 2027-01-04 | 2027-01-04_uttarayana_explained/ | Learn | value | dawn | approved |
| 2027-01-04 | 2027-01-04_muhurat_after_kharmas/ | App offerings (Sacred Timing) | product | dark | approved |
| 2027-01-05 | 2027-01-05_arjuna_before_presentation/ | Relatable | value | saffron | brief only |
| 2027-01-07 | 2027-01-07_nakshatra_punarvasu/ | Learn | value | night | brief only |
| 2027-01-08 | 2027-01-08_rashi_not_western_sign/ | Rotating engagement (rashi) | value | night | brief only |
| 2027-01-09 | 2027-01-09_how_mihira_works_2/ | App offerings | product | dark | brief only |
| 2027-01-10 | 2027-01-10_sankranti_us_vs_india/ | Sacred calendar | value | dawn | brief only |
| 2027-01-11 | 2027-01-11_gita_18_66/ | Learn | value | parch | brief only |
| 2027-01-12 | 2027-01-12_mom_sankranti_time/ | Relatable | value | saffron | brief only |
| 2027-01-13 | 2027-01-13_kharmas_is_over/ | App offerings | product | dark | brief only |
| 2027-01-14 | 2027-01-14_makar_sankranti/ | Sacred calendar | value | dawn | brief only |
| 2027-01-15 | 2027-01-15_sun_into_makara_rashis/ | Rotating engagement (rashi) | value | night | brief only |
| 2027-01-20 | 2027-01-20_panchang_five_limbs/ | Learn | value | paper | brief only |
| 2027-01-20 | 2027-01-20_todays_panchang_your_city/ | App offerings (Sacred Timing) | product | dark | brief only |
| 2027-02-09 | 2027-02-09_vasant_panchami/ | Sacred calendar | value | parch | brief only |
| 2027-03-02 | 2027-03-02_shivaratri_which_date/ | Sacred calendar | value | night | brief only |
| 2027-03-04 | 2027-03-04_shivaratri_nishita_your_city/ | App offerings (Sacred Timing) | product | dark | brief only |
| 2027-03-05 | 2027-03-05_maha_shivaratri_night/ | Sacred calendar | value | night | brief only |
| 2027-03-18 | 2027-03-18_holika_dahan_city_time/ | Sacred calendar | value | dawn | brief only |
| 2027-03-20 | 2027-03-20_holi_timing_in_app/ | App offerings (Sacred Timing) | product | dark | brief only |
| 2027-03-22 | 2027-03-22_holi/ | Sacred calendar | value | saffron | brief only |
| 2027-04-04 | 2027-04-04_ugadi_gudi_padwa_navratri/ | Sacred calendar | value | paper | brief only |
| 2027-04-06 | 2027-04-06_ghatasthapana_your_city/ | App offerings (Sacred Timing) | product | dark | brief only |
| 2027-04-12 | 2027-04-12_ram_navami_us_date/ | Sacred calendar | value | parch | brief only |
| 2027-04-19 | 2027-04-19_hanuman_jayanti/ | Sacred calendar | value | night | brief only |


Notes (Dec 9): 14 `brief only` rows from 10 Jan to 19 Apr were added as blog and festival tie-ins. The plan they belong to is `marketing/seo/README.md`.

Notes (Dec 4): `2026-12-16_gurukul_gita_jayanti/` is parked (not in the calendar) until Gurukul has a live screen; its Dec 16 slot became `2026-12-16_gita_in_18_weeks` (Guidance). Gita 3.35 and the Amavasya meme swapped dates (Amavasya is Tue 8 Dec). Sun-into-Dhanu moved to 16 Dec (the day of Dhanu Sankranti), Ardra to 18 Dec (the Mrigashira post promises it next week), muhurat-after-Kharmas to 4 Jan; Punarvasu added on 7 Jan.
