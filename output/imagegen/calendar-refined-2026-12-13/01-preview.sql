-- APPROVED REFINED STYLE: supersedes the earlier calendar image SQL.
-- Run this on EACH database first. No writes.
-- Match by title, not numeric ID. Upcoming means dated on/after 2026-12-13.
-- Save the rollback_sql column from each database if you want to restore its old links.
WITH images(title, new_url) AS (VALUES
  ('Vivah Panchami', 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/vivah-panchami.webp'),
  ('Vaikunta Ekadashi', 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/vaikunta-ekadashi.webp'),
  ('Mokshada Ekadashi', 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/mokshada-ekadashi.webp'),
  ('Gita Jayanti', 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/gita-jayanti.webp'),
  ('Winter Solstice', 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/winter-solstice.webp'),
  ('Margashirsha Purnima', 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/margashirsha-purnima.webp'),
  ('Christmas Eve', 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/christmas-eve.webp'),
  ('Christmas', 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/christmas.webp'),
  ('Saphala Ekadashi', 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/saphala-ekadashi.webp'),
  ('Pausha Amavasya', 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/pausha-amavasya.webp'),
  ('New Year''s Eve', 'https://raw.githubusercontent.com/WickedBrat/images/refs/heads/master/mihira/calendar/2026-12-13-refined/new-years-eve.webp')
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
