-- Migration: sacred_day_content
-- The text shown for a sacred day computed by the festival engine (core/vedic/sacredDays.ts):
-- one row per observance ("festival:diwali", "ekadashi:mokshada"), shared by every year and city.
-- Claude writes it once (core/server/sacredDayContent.ts, or `npm run sacred-days:fill` in core/);
-- edit a row by hand to change what users see, and it is never overwritten.
--
-- Only the server (service role) reads and writes it; the app gets the text through
-- /api/wisdom/sacred-days. Not per-user, so delete_current_user() is unchanged.
-- aksha_calendar (hand-made, read directly by older app builds) is untouched.

create table if not exists public.sacred_day_content (
  content_key       text primary key check (content_key ~ '^(festival|ekadashi):[a-z0-9-]+$'),
  title             text not null,
  short_description text not null,
  significance      text not null,
  mantra            text not null default '',
  rituals           text[] not null default '{}',
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

alter table public.sacred_day_content enable row level security;
-- No policies: anon and authenticated can't read or write; the service role bypasses RLS.
revoke all on table public.sacred_day_content from anon, authenticated;
