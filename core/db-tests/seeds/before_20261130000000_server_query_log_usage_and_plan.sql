-- Existing production-like data the Phase 2 migration must copy into user_queries.
-- Seed user: 3 saved Ask questions in the old single-row jsonb format.
insert into auth.users (id, email) values
  ('33333333-3333-4333-8333-333333333333', 'seed-a@example.test');

insert into public.user_ask_queries (user_id, queries, updated_at) values
  ('33333333-3333-4333-8333-333333333333',
   '[{"question":"What is dharma?","topic":"general","mode":"quick","timestamp":"2026-11-01T10:00:00.000Z"},
     {"question":"How do I handle anger?","topic":"anger","mode":"deep","timestamp":"2026-11-02T10:00:00.000Z"},
     {"question":"Explain BG 2.47","topic":"career_dharma","mode":"quick","timestamp":"2026-11-03T10:00:00.000Z"}]'::jsonb,
   '2026-11-03T10:00:00Z'),
  -- Left behind by an account deleted before the delete_current_user fix: no auth.users row.
  ('44444444-4444-4444-8444-444444444444',
   '[{"question":"Orphaned question","topic":"general","mode":"quick","timestamp":"2026-10-01T10:00:00.000Z"}]'::jsonb,
   '2026-10-01T10:00:00Z');
