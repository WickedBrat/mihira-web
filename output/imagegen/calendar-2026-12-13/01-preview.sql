-- Run this on EACH database first. No writes.
-- Match by title, not numeric ID. Upcoming means dated on/after 2026-12-13.
-- Save the rollback_sql column from each database if you want to restore its old links.
WITH images(title, new_url) AS (VALUES
  ('Vivah Panchami', 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13/vivah-panchami.webp'),
  ('Vaikunta Ekadashi', 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13/vaikunta-ekadashi.webp'),
  ('Mokshada Ekadashi', 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13/mokshada-ekadashi.webp'),
  ('Gita Jayanti', 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13/gita-jayanti.webp'),
  ('Winter Solstice', 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13/winter-solstice.webp'),
  ('Margashirsha Purnima', 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13/margashirsha-purnima.webp'),
  ('Christmas Eve', 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13/christmas-eve.webp'),
  ('Christmas', 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13/christmas.webp'),
  ('Saphala Ekadashi', 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13/saphala-ekadashi.webp'),
  ('Pausha Amavasya', 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13/pausha-amavasya.webp'),
  ('New Year''s Eve', 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13/new-years-eve.webp')
)
SELECT i.title AS planned_title, c.id, c.date, c.image_url AS old_url, i.new_url,
  CASE WHEN c.id IS NULL THEN 'NO MATCH'
       WHEN c.image_url = i.new_url THEN 'ALREADY UPDATED' ELSE 'READY' END AS status,
  CASE WHEN c.id IS NOT NULL THEN
    'UPDATE public.aksha_calendar SET image_url = ' || quote_nullable(c.image_url) ||
    ' WHERE id = ' || c.id::text || ' AND title = ' || quote_literal(c.title) ||
    ' AND image_url = ' || quote_literal(i.new_url) || ';' END AS rollback_sql
FROM images i
LEFT JOIN public.aksha_calendar c
  ON lower(btrim(c.title)) = lower(btrim(i.title)) AND c.date >= DATE '2026-12-13'
ORDER BY c.date NULLS LAST, i.title;
