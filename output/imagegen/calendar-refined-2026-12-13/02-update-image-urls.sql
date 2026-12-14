-- APPROVED REFINED STYLE: supersedes the earlier calendar image SQL.
-- Run in the SQL Editor of each database after reviewing 01-preview.sql.
-- Only image_url changes; dates, descriptions and other fields remain as stored.
-- Title-based matching supports different IDs between databases.
-- Rerunnable: rows already pointing at the new image are skipped.
-- Covers the 11 upcoming event titles found in the configured database on 2026-12-13.
BEGIN;

-- Vivah Panchami
UPDATE public.aksha_calendar
SET image_url = 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/vivah-panchami.webp'
WHERE lower(btrim(title)) = lower('Vivah Panchami')
  AND date >= DATE '2026-12-13'
  AND image_url IS DISTINCT FROM 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/vivah-panchami.webp'
RETURNING id, title, date, image_url;

-- Vaikunta Ekadashi
UPDATE public.aksha_calendar
SET image_url = 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/vaikunta-ekadashi.webp'
WHERE lower(btrim(title)) = lower('Vaikunta Ekadashi')
  AND date >= DATE '2026-12-13'
  AND image_url IS DISTINCT FROM 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/vaikunta-ekadashi.webp'
RETURNING id, title, date, image_url;

-- Mokshada Ekadashi
UPDATE public.aksha_calendar
SET image_url = 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/mokshada-ekadashi.webp'
WHERE lower(btrim(title)) = lower('Mokshada Ekadashi')
  AND date >= DATE '2026-12-13'
  AND image_url IS DISTINCT FROM 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/mokshada-ekadashi.webp'
RETURNING id, title, date, image_url;

-- Gita Jayanti
UPDATE public.aksha_calendar
SET image_url = 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/gita-jayanti.webp'
WHERE lower(btrim(title)) = lower('Gita Jayanti')
  AND date >= DATE '2026-12-13'
  AND image_url IS DISTINCT FROM 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/gita-jayanti.webp'
RETURNING id, title, date, image_url;

-- Winter Solstice
UPDATE public.aksha_calendar
SET image_url = 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/winter-solstice.webp'
WHERE lower(btrim(title)) = lower('Winter Solstice')
  AND date >= DATE '2026-12-13'
  AND image_url IS DISTINCT FROM 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/winter-solstice.webp'
RETURNING id, title, date, image_url;

-- Margashirsha Purnima
UPDATE public.aksha_calendar
SET image_url = 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/margashirsha-purnima.webp'
WHERE lower(btrim(title)) = lower('Margashirsha Purnima')
  AND date >= DATE '2026-12-13'
  AND image_url IS DISTINCT FROM 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/margashirsha-purnima.webp'
RETURNING id, title, date, image_url;

-- Christmas Eve
UPDATE public.aksha_calendar
SET image_url = 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/christmas-eve.webp'
WHERE lower(btrim(title)) = lower('Christmas Eve')
  AND date >= DATE '2026-12-13'
  AND image_url IS DISTINCT FROM 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/christmas-eve.webp'
RETURNING id, title, date, image_url;

-- Christmas
UPDATE public.aksha_calendar
SET image_url = 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/christmas.webp'
WHERE lower(btrim(title)) = lower('Christmas')
  AND date >= DATE '2026-12-13'
  AND image_url IS DISTINCT FROM 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/christmas.webp'
RETURNING id, title, date, image_url;

-- Saphala Ekadashi
UPDATE public.aksha_calendar
SET image_url = 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/saphala-ekadashi.webp'
WHERE lower(btrim(title)) = lower('Saphala Ekadashi')
  AND date >= DATE '2026-12-13'
  AND image_url IS DISTINCT FROM 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/saphala-ekadashi.webp'
RETURNING id, title, date, image_url;

-- Pausha Amavasya
UPDATE public.aksha_calendar
SET image_url = 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/pausha-amavasya.webp'
WHERE lower(btrim(title)) = lower('Pausha Amavasya')
  AND date >= DATE '2026-12-13'
  AND image_url IS DISTINCT FROM 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/pausha-amavasya.webp'
RETURNING id, title, date, image_url;

-- New Year's Eve
UPDATE public.aksha_calendar
SET image_url = 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/new-years-eve.webp'
WHERE lower(btrim(title)) = lower('New Year''s Eve')
  AND date >= DATE '2026-12-13'
  AND image_url IS DISTINCT FROM 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/new-years-eve.webp'
RETURNING id, title, date, image_url;

COMMIT;
