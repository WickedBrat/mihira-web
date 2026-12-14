# Upcoming calendar artwork — approved refined style

Generated with built-in `image_gen` for the 11 upcoming entries in the configured `public.aksha_calendar` database, using a cutoff of **2026-12-13**. The live inventory contains 100 rows, and its latest dated entry is 2026-12-31. All configured local Supabase URLs resolved to the same project, so the second database was not independently inspected.

This set supersedes the earlier painterly set. The approved Vivah Panchami sample is preserved; the other ten images match its style. Use this folder’s SQL whether or not you already applied the earlier SQL. New versioned URLs avoid stale cached images.

## Apply to both databases

1. Run `01-preview.sql` separately in each database. It shows matching rows, old/new URLs, and any unmatched titles. Save its `rollback_sql` output separately for each database if desired.
2. Run `02-update-image-urls.sql` separately in each database. It contains 11 title-based UPDATE statements in one transaction and only changes `image_url`. Already-updated rows are skipped. IDs may differ between databases.
3. Run the preview again; matched rows should show `ALREADY UPDATED`.

No database changes were executed by the assistant. The image URLs point directly to public WebP files on GitHub. New versioned filenames avoid retaining previously cached images. The existing app already supports these URLs; calendar-table cards need no app update after the SQL is applied.

The separate computed festival API currently hardcodes `image_url: null` in `core/server/routes/sacredDays.ts`. This package updates calendar-table entries only; it does not add image support to that API or create new events.

## Assets and visual context

All exports are **1024 × 1536 WebP**, quality 82, in the smooth, softly sculpted style approved against the existing Buddha and Mother’s Day images. `manifest.json` maps titles, observed dates, old links and new links. `prompts.json` records the full generation prompts. Original PNGs are retained locally under `originals/`.

| Event | Visual context |
|---|---|
| Vivah Panchami | Rama and Sita's wedding in Mithila, wedding garlands and pavilion |
| Vaikunta Ekadashi | Open Vaikunta Dwara and a Vishnu shrine |
| Mokshada Ekadashi | Vishnu, lotus and dawn as a devotional image of liberation |
| Gita Jayanti | Krishna teaching an attentive Arjuna beside their chariot |
| Winter Solstice | Low winter sunrise and a quiet frosted landscape |
| Margashirsha Purnima | Full moon, riverside temple and lamps |
| Christmas Eve | Candlelit church and a small Nativity display |
| Christmas | Mary, Joseph and infant Jesus in a Bethlehem stable |
| Saphala Ekadashi | Vishnu shrine, banyan tree, fruit offerings and a vigil lamp |
| Pausha Amavasya | Moonless riverside, copper vessel, sesame, lamp and winter blanket |
| New Year's Eve | Quiet reflection overlooking city lights and restrained fireworks |

## Context sources

The primary input was each existing calendar row's title, short description, significance and rituals. Scenes use recognizable devotional motifs rather than reproducing the database text's stronger spiritual or health claims.

- [Janakpur municipality heritage inventory](https://janakpurmun.gov.np/sites/janakpurmun.gov.np/files/%E0%A4%9C%E0%A4%A8%E0%A4%95%E0%A4%AA%E0%A5%81%E0%A4%B0%20%E0%A4%B8%E0%A4%AE%E0%A5%8D%E0%A4%AA%E0%A4%A6%E0%A4%BE%20%E0%A4%B8%E0%A5%82%E0%A4%9A%E0%A5%80%20%E0%A4%A1%E0%A4%BF%E0%A4%9C%E0%A4%BE%E0%A4%87%E0%A4%A8.pdf): Vivah Panchami commemorates Rama and Sita's wedding.
- [ISKCON Bangalore festivals](https://www.iskconbangalore.org/activities/festivals/): Vaikuntha Ekadashi and Gita Jayanti context.
- [Padma Purana, volume 7](https://www.explorehinduheritage.in/public/pdf/Padma%20Puran%201-10/Padma-Purana%20Vol-07%20-%20Uttara-Khanda%20-%20pages%202313-2632%20ENG%20Motilal%20Banarsidass%201990.pdf): Saphala Ekadashi narrative reference.
- [Drik Panchang Margashirsha Purnima](https://www.drikpanchang.com/purnima/margashirsha/margashirsha-purnima-date-time.html?geoname-id=1261481&year=2026) and [Pausha observances](https://www.drikpanchang.com/festivals/lunar-month/festivals-pausha.html?lang=en): lunar observance context.
- [Associated Press winter-solstice explanation](https://apnews.com/article/375759d8c49fa98ee190e9e7bcb5e03d): shortest day and longest night in the Northern Hemisphere.

Date review note: the live rows place Saphala Ekadashi on 2026-12-27 and Pausha Amavasya on 2026-12-28, while the consulted Drik Panchang Pausha calendar for New Delhi lists 2027-01-03 and 2027-01-07 respectively. This image-only package preserves the stored dates and contains no date corrections. The illustrations have no printed dates and can be reused after any calendar corrections.
