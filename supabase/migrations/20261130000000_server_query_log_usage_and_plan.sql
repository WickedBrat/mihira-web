-- Phase 2: server-only tables next to the existing ones. Nothing an older app build reads or writes
-- changes: user_details keeps its plan and count columns (the server simply stops trusting them),
-- and user_ask_queries stays in place (the server stops writing to it).
--
--   user_queries          one row per signed-in ask / muhurat / chat request (F2)
--   usage_counters        server-side free-tier counts per 30-day period (F1)
--   subscription_records  the server's own record of who has Plus (RevenueCat webhook or API) (F1)
--   revenuecat_events     webhook event ids already applied, so retries are applied once (F1)
--
-- All four have RLS enabled and no policies: only the server (service role) can read or write them.
-- consume_usage() / release_usage() do the counting atomically, apply_subscription_event() records a
-- webhook decision (newest event wins); all three are service-role only.
-- delete_current_user() is redefined to remove the caller's rows from every per-user table.

-- ─── user_queries ────────────────────────────────────────────────────────────────────────────

create table if not exists public.user_queries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  route text not null,
  query_text text not null,
  answered boolean not null,
  created_at timestamptz not null default now(),
  constraint user_queries_route_check check (route in ('ask', 'muhurat', 'chat'))
);

create index if not exists user_queries_user_created_idx
  on public.user_queries (user_id, created_at desc);

alter table public.user_queries enable row level security;
revoke all on public.user_queries from anon, authenticated;

comment on table public.user_queries is
  'Every signed-in ask, muhurat and chat request, one row each, written by the server after the answer. Server only.';

-- Copy the saved Ask questions over (one row per entry, route ask, answered), for users that still
-- exist. Rows of user_ask_queries whose user no longer exists (left behind by account deletion
-- before 20261129000000) are removed. Entries without a question are skipped.
insert into public.user_queries (user_id, route, query_text, answered, created_at)
select
  u.id,
  'ask',
  entry ->> 'question',
  true,
  coalesce(
    case
      when (entry ->> 'timestamp') ~ '^\d{4}-\d{2}-\d{2}T'
        then (entry ->> 'timestamp')::timestamptz
    end,
    q.updated_at
  )
from public.user_ask_queries q
join auth.users u on u.id::text = q.user_id
cross join lateral jsonb_array_elements(q.queries) as entry
where jsonb_typeof(entry) = 'object'
  and coalesce(entry ->> 'question', '') <> '';

delete from public.user_ask_queries q
where not exists (select 1 from auth.users u where u.id::text = q.user_id);

-- ─── usage_counters ──────────────────────────────────────────────────────────────────────────

create table if not exists public.usage_counters (
  user_id uuid primary key references auth.users (id) on delete cascade,
  period_start timestamptz not null default now(),
  ask_count integer not null default 0,
  muhurat_count integer not null default 0,
  updated_at timestamptz not null default now(),
  constraint usage_counters_counts_check check (ask_count >= 0 and muhurat_count >= 0)
);

alter table public.usage_counters enable row level security;
revoke all on public.usage_counters from anon, authenticated;

comment on table public.usage_counters is
  'Server-side free-tier usage per 30-day period. Server only; user_details.*_count are no longer trusted.';

-- Takes one use of p_feature for p_user_id if fewer than p_limit were used in the current 30-day
-- period (a period older than 30 days is reset first). The row is locked, so two calls at the same
-- moment can never both take the last use. Returns whether it was allowed, the count after the
-- call, and the period.
create or replace function public.consume_usage(
  p_user_id uuid,
  p_feature text,
  p_limit integer,
  p_now timestamptz default now()
)
returns table (allowed boolean, used integer, period_start timestamptz, period_end timestamptz)
language plpgsql
security definer
set search_path = public
as $consume_usage$
declare
  row_ public.usage_counters%rowtype;
  current_count integer;
begin
  if p_feature not in ('ask', 'muhurat') then
    raise exception 'unknown feature %', p_feature;
  end if;

  insert into public.usage_counters (user_id, period_start)
  values (p_user_id, p_now)
  on conflict (user_id) do nothing;

  select * into row_ from public.usage_counters c where c.user_id = p_user_id for update;

  if p_now >= row_.period_start + interval '30 days' then
    update public.usage_counters c
    set period_start = p_now, ask_count = 0, muhurat_count = 0, updated_at = p_now
    where c.user_id = p_user_id
    returning * into row_;
  end if;

  current_count := case p_feature when 'ask' then row_.ask_count else row_.muhurat_count end;

  if current_count >= p_limit then
    return query select false, current_count, row_.period_start, row_.period_start + interval '30 days';
    return;
  end if;

  update public.usage_counters c
  set ask_count = c.ask_count + (case when p_feature = 'ask' then 1 else 0 end),
      muhurat_count = c.muhurat_count + (case when p_feature = 'muhurat' then 1 else 0 end),
      updated_at = p_now
  where c.user_id = p_user_id
  returning * into row_;

  return query select
    true,
    case p_feature when 'ask' then row_.ask_count else row_.muhurat_count end,
    row_.period_start,
    row_.period_start + interval '30 days';
end;
$consume_usage$;

-- Gives back a use taken by consume_usage() when the answer failed (only answered requests count).
create or replace function public.release_usage(p_user_id uuid, p_feature text)
returns void
language plpgsql
security definer
set search_path = public
as $release_usage$
begin
  update public.usage_counters c
  set ask_count = greatest(c.ask_count - (case when p_feature = 'ask' then 1 else 0 end), 0),
      muhurat_count = greatest(c.muhurat_count - (case when p_feature = 'muhurat' then 1 else 0 end), 0),
      updated_at = now()
  where c.user_id = p_user_id;
end;
$release_usage$;

revoke all on function public.consume_usage(uuid, text, integer, timestamptz) from public, anon, authenticated;
revoke all on function public.release_usage(uuid, text) from public, anon, authenticated;
grant execute on function public.consume_usage(uuid, text, integer, timestamptz) to service_role;
grant execute on function public.release_usage(uuid, text) to service_role;

-- ─── subscription_records / revenuecat_events ───────────────────────────────────────────────

create table if not exists public.subscription_records (
  user_id uuid primary key references auth.users (id) on delete cascade,
  is_plus boolean not null,
  expires_at timestamptz,
  source text not null,
  last_event_timestamp_ms bigint,
  updated_at timestamptz not null default now(),
  constraint subscription_records_source_check check (source in ('webhook', 'revenuecat_api'))
);

alter table public.subscription_records enable row level security;
revoke all on public.subscription_records from anon, authenticated;

comment on table public.subscription_records is
  'The server''s record of Plus, from the RevenueCat webhook or a direct RevenueCat lookup. Server only; user_details.subscription_* are no longer trusted.';

create table if not exists public.revenuecat_events (
  id text primary key,
  app_user_id text,
  event_type text not null,
  event_timestamp_ms bigint,
  received_at timestamptz not null default now()
);

create index if not exists revenuecat_events_app_user_idx on public.revenuecat_events (app_user_id);

alter table public.revenuecat_events enable row level security;
revoke all on public.revenuecat_events from anon, authenticated;

comment on table public.revenuecat_events is
  'RevenueCat webhook event ids already processed (RevenueCat retries with the same id). Server only.';

-- Applies one RevenueCat webhook decision for a user, atomically: a newer event_timestamp_ms always
-- wins and an older one never overrides it. Returns 'applied', 'stale' or 'unknown_user' (an
-- app_user_id that is not a Supabase user, e.g. an anonymous RevenueCat id).
create or replace function public.apply_subscription_event(
  p_user_id uuid,
  p_is_plus boolean,
  p_expires_at timestamptz,
  p_event_timestamp_ms bigint
)
returns text
language plpgsql
security definer
set search_path = public, auth
as $apply_subscription_event$
declare
  affected integer;
begin
  if not exists (select 1 from auth.users u where u.id = p_user_id) then
    return 'unknown_user';
  end if;

  insert into public.subscription_records as r
    (user_id, is_plus, expires_at, source, last_event_timestamp_ms, updated_at)
  values (p_user_id, p_is_plus, p_expires_at, 'webhook', p_event_timestamp_ms, now())
  on conflict (user_id) do update
    set is_plus = excluded.is_plus,
        expires_at = excluded.expires_at,
        source = 'webhook',
        last_event_timestamp_ms = excluded.last_event_timestamp_ms,
        updated_at = now()
    where r.last_event_timestamp_ms is null
       or r.last_event_timestamp_ms < excluded.last_event_timestamp_ms;

  get diagnostics affected = row_count;
  return case when affected > 0 then 'applied' else 'stale' end;
end;
$apply_subscription_event$;

revoke all on function public.apply_subscription_event(uuid, boolean, timestamptz, bigint) from public, anon, authenticated;
grant execute on function public.apply_subscription_event(uuid, boolean, timestamptz, bigint) to service_role;

-- ─── delete_current_user ─────────────────────────────────────────────────────────────────────

create or replace function public.delete_current_user()
returns void
language plpgsql
security definer
set search_path = public, auth
as $delete_current_user_phase2$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'not authenticated';
  end if;

  if to_regclass('public.user_narad_context') is not null then
    delete from public.user_narad_context where user_id = current_user_id::text;
  end if;

  if to_regclass('public.user_ask_queries') is not null then
    delete from public.user_ask_queries where user_id = current_user_id::text;
  end if;

  delete from public.user_queries where user_id = current_user_id;
  delete from public.usage_counters where user_id = current_user_id;
  delete from public.subscription_records where user_id = current_user_id;
  delete from public.revenuecat_events where app_user_id = current_user_id::text;

  -- Cascades to public.user_details (and the tables above, which reference auth.users).
  delete from auth.users where id = current_user_id;
end;
$delete_current_user_phase2$;

revoke all on function public.delete_current_user() from public;
grant execute on function public.delete_current_user() to authenticated;
