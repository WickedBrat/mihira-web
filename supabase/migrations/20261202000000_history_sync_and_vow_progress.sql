-- Phase 3: Ask / Narad / guide history that follows the account (F3), and vow progress (F6).
-- Additive only: nothing an older app build reads or writes changes (user_narad_context and its
-- existing upload stay as they are).
--
-- History (server only: RLS enabled, no policies; the app goes through the authenticated sync route):
--   user_history_items    list items per collection, keyed by the item's own id (merge = union by id)
--   user_history_values   single values (ask context, ask mode, narad context, guide): newest wins
--   user_history_clears   when a collection was last cleared, so cleared items never come back from
--                         another phone's older copy
--
-- Vow progress (users read their own rows; writes only through the functions below):
--   user_vow              the chosen vow, when its count started, and whether a vow was ever kept
--   user_vow_progress     completed parts per local calendar date (merge = union)

-- ─── History ─────────────────────────────────────────────────────────────────────────────────

create table if not exists public.user_history_items (
  user_id uuid not null references auth.users (id) on delete cascade,
  collection text not null,
  item_id text not null,
  payload jsonb not null,
  created_at timestamptz not null,
  deleted_at timestamptz,
  updated_at timestamptz not null default now(),
  primary key (user_id, collection, item_id),
  constraint user_history_items_collection_check
    check (collection in ('ask_messages', 'ask_history', 'saved_passages', 'narad_messages', 'narad_history'))
);

create index if not exists user_history_items_user_collection_created_idx
  on public.user_history_items (user_id, collection, created_at desc);

create table if not exists public.user_history_values (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null,
  value jsonb,
  changed_at timestamptz not null,
  primary key (user_id, key),
  constraint user_history_values_key_check
    check (key in ('ask_context', 'ask_mode', 'narad_context', 'guide'))
);

create table if not exists public.user_history_clears (
  user_id uuid not null references auth.users (id) on delete cascade,
  collection text not null,
  cleared_at timestamptz not null,
  primary key (user_id, collection),
  constraint user_history_clears_collection_check
    check (collection in ('ask_messages', 'ask_history', 'saved_passages', 'narad_messages', 'narad_history'))
);

alter table public.user_history_items enable row level security;
alter table public.user_history_values enable row level security;
alter table public.user_history_clears enable row level security;
revoke all on public.user_history_items from anon, authenticated;
revoke all on public.user_history_values from anon, authenticated;
revoke all on public.user_history_clears from anon, authenticated;

comment on table public.user_history_items is
  'Ask/Narad list items per account (messages, history, saved passages). Server only; written by the history sync route.';
comment on table public.user_history_values is
  'Ask/Narad single values per account (contexts, mode, guide); newest changed_at wins. Server only.';
comment on table public.user_history_clears is
  'Last clear per collection per account; items created at or before it are never kept. Server only.';

-- One sync round for one user, atomically: apply what the phone sends, then return the merged
-- account copy. Called only by the server (service role) after it has verified the user.
--
-- p_request = {
--   "clears": { "<collection>": "<cleared at, ISO>" },
--   "items":  { "<collection>": [ { "id", "payload", "createdAt", "deletedAt"? } ] },
--   "values": { "<key>": { "value", "changedAt" } }
-- }
-- Rules: a clear removes every item of that collection created at or before it, and later items
-- older than the clear are refused (so another phone's older copy never brings them back). Items
-- merge by id; a deletion sticks unless the same id is added again after the deletion. Values:
-- newest changedAt wins. Each list keeps the phone's caps (ask_messages 80, ask_history 8,
-- narad_messages 60, narad_history 5; saved_passages uncapped), newest kept.
create or replace function public.history_sync(p_user_id uuid, p_request jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $history_sync$
declare
  collections constant text[] := array['ask_messages', 'ask_history', 'saved_passages', 'narad_messages', 'narad_history'];
  value_keys constant text[] := array['ask_context', 'ask_mode', 'narad_context', 'guide'];
  result jsonb;
begin
  if p_request is null or jsonb_typeof(p_request) <> 'object' then
    p_request := '{}'::jsonb;
  end if;

  -- Clears: keep the latest per collection, and drop everything created at or before it.
  insert into public.user_history_clears as c (user_id, collection, cleared_at)
  select p_user_id, e.key, e.value::timestamptz
  from jsonb_each_text(coalesce(p_request -> 'clears', '{}'::jsonb)) as e
  where e.key = any (collections)
  on conflict (user_id, collection) do update
    set cleared_at = greatest(c.cleared_at, excluded.cleared_at);

  delete from public.user_history_items i
  using public.user_history_clears c
  where i.user_id = p_user_id and c.user_id = p_user_id
    and c.collection = i.collection and i.created_at <= c.cleared_at;

  -- Items.
  insert into public.user_history_items as t (user_id, collection, item_id, payload, created_at, deleted_at, updated_at)
  select p_user_id, coll.key, elem ->> 'id', coalesce(elem -> 'payload', 'null'::jsonb),
         (elem ->> 'createdAt')::timestamptz, (elem ->> 'deletedAt')::timestamptz, now()
  from jsonb_each(coalesce(p_request -> 'items', '{}'::jsonb)) as coll
  cross join lateral jsonb_array_elements(case when jsonb_typeof(coll.value) = 'array' then coll.value else '[]'::jsonb end) as elem
  where coll.key = any (collections)
    and coalesce(elem ->> 'id', '') <> ''
    and elem ? 'createdAt'
    and not exists (
      select 1 from public.user_history_clears c
      where c.user_id = p_user_id and c.collection = coll.key
        and c.cleared_at >= (elem ->> 'createdAt')::timestamptz
    )
  on conflict (user_id, collection, item_id) do update
    set deleted_at = case
          when excluded.deleted_at is not null then greatest(coalesce(t.deleted_at, excluded.deleted_at), excluded.deleted_at)
          when t.deleted_at is not null and excluded.created_at > t.deleted_at then null
          else t.deleted_at
        end,
        payload = case
          when excluded.deleted_at is null and t.deleted_at is not null and excluded.created_at > t.deleted_at then excluded.payload
          else t.payload
        end,
        created_at = case
          when excluded.deleted_at is null and t.deleted_at is not null and excluded.created_at > t.deleted_at then excluded.created_at
          else t.created_at
        end,
        updated_at = now();

  -- Values: newest wins.
  insert into public.user_history_values as v (user_id, key, value, changed_at)
  select p_user_id, e.key, e.value -> 'value', (e.value ->> 'changedAt')::timestamptz
  from jsonb_each(coalesce(p_request -> 'values', '{}'::jsonb)) as e
  where e.key = any (value_keys) and e.value ? 'changedAt'
  on conflict (user_id, key) do update
    set value = excluded.value, changed_at = excluded.changed_at
    where v.changed_at < excluded.changed_at;

  -- Caps: keep the newest live items per list.
  delete from public.user_history_items i
  using (
    select collection, item_id,
           row_number() over (partition by collection order by created_at desc, item_id desc) as rn
    from public.user_history_items
    where user_id = p_user_id and deleted_at is null
  ) ranked
  where i.user_id = p_user_id and i.collection = ranked.collection and i.item_id = ranked.item_id
    and ranked.rn > case ranked.collection
      when 'ask_messages' then 80
      when 'ask_history' then 8
      when 'narad_messages' then 60
      when 'narad_history' then 5
      else 2147483647
    end;

  -- The merged account copy.
  select jsonb_build_object(
    'items', coalesce((
      select jsonb_object_agg(collection, list)
      from (
        select collection,
               jsonb_agg(jsonb_build_object('id', item_id, 'payload', payload, 'createdAt', created_at)
                         order by created_at, item_id) as list
        from public.user_history_items
        where user_id = p_user_id and deleted_at is null
        group by collection
      ) live
    ), '{}'::jsonb),
    'deleted', coalesce((
      select jsonb_object_agg(collection, list)
      from (
        select collection, jsonb_agg(jsonb_build_object('id', item_id, 'deletedAt', deleted_at)) as list
        from public.user_history_items
        where user_id = p_user_id and deleted_at is not null
        group by collection
      ) gone
    ), '{}'::jsonb),
    'values', coalesce((
      select jsonb_object_agg(key, jsonb_build_object('value', value, 'changedAt', changed_at))
      from public.user_history_values where user_id = p_user_id
    ), '{}'::jsonb),
    'clears', coalesce((
      select jsonb_object_agg(collection, cleared_at)
      from public.user_history_clears where user_id = p_user_id
    ), '{}'::jsonb)
  ) into result;

  return result;
end;
$history_sync$;

revoke all on function public.history_sync(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.history_sync(uuid, jsonb) to service_role;

-- ─── Vow ─────────────────────────────────────────────────────────────────────────────────────

create table if not exists public.user_vow (
  user_id uuid primary key references auth.users (id) on delete cascade,
  vow text not null,
  started_on date not null,
  ever_kept boolean not null default false,
  kept_at timestamptz,
  changed_at timestamptz not null default now(),
  constraint user_vow_vow_check check (vow in ('seed', 'growth', 'mastery'))
);

create table if not exists public.user_vow_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null,
  part text not null,
  recorded_at timestamptz not null default now(),
  primary key (user_id, day, part),
  constraint user_vow_progress_part_check check (part in ('alignment', 'reflection', 'timing', 'saarthi', 'study'))
);

alter table public.user_vow enable row level security;
alter table public.user_vow_progress enable row level security;
revoke all on public.user_vow from anon, authenticated;
revoke all on public.user_vow_progress from anon, authenticated;
grant select on public.user_vow to authenticated;
grant select on public.user_vow_progress to authenticated;

drop policy if exists "Users read own vow" on public.user_vow;
create policy "Users read own vow" on public.user_vow for select using (user_id = auth.uid());
drop policy if exists "Users read own vow progress" on public.user_vow_progress;
create policy "Users read own vow progress" on public.user_vow_progress for select using (user_id = auth.uid());

comment on table public.user_vow is 'The vow each user keeps (default growth). Users read their own row; writes via set_vow / mark_vow_kept.';
comment on table public.user_vow_progress is 'Vow parts done per local date. Users read their own rows; writes via record_vow_parts.';

-- Records parts for the caller: p_parts is a json array of {"day": "YYYY-MM-DD", "part": "..."}.
-- Union: a part already recorded for a date is left as it is. Dates more than a day ahead of the
-- server's date (any time zone) are refused. Returns how many new parts were stored.
create or replace function public.record_vow_parts(p_parts jsonb)
returns integer
language plpgsql
security definer
set search_path = public, auth
as $record_vow_parts$
declare
  caller uuid := auth.uid();
  inserted integer;
begin
  if caller is null then
    raise exception 'not authenticated';
  end if;
  if jsonb_typeof(p_parts) <> 'array' then
    raise exception 'p_parts must be an array';
  end if;

  insert into public.user_vow_progress (user_id, day, part)
  select caller, (elem ->> 'day')::date, elem ->> 'part'
  from jsonb_array_elements(p_parts) as elem
  where (elem ->> 'day')::date <= (now() at time zone 'utc')::date + 1
  on conflict (user_id, day, part) do nothing;

  get diagnostics inserted = row_count;
  return inserted;
end;
$record_vow_parts$;

-- Sets the caller's vow. A change made earlier than the stored one never overrides it (newest
-- wins across phones). ever_kept / kept_at are never cleared.
create or replace function public.set_vow(p_vow text, p_started_on date, p_changed_at timestamptz)
returns void
language plpgsql
security definer
set search_path = public, auth
as $set_vow$
declare
  caller uuid := auth.uid();
begin
  if caller is null then
    raise exception 'not authenticated';
  end if;

  insert into public.user_vow as v (user_id, vow, started_on, changed_at)
  values (caller, p_vow, p_started_on, p_changed_at)
  on conflict (user_id) do update
    set vow = excluded.vow, started_on = excluded.started_on, changed_at = excluded.changed_at
    where v.changed_at < excluded.changed_at;
end;
$set_vow$;

-- Marks that the caller kept a vow. Permanent.
create or replace function public.mark_vow_kept(p_kept_at timestamptz)
returns void
language plpgsql
security definer
set search_path = public, auth
as $mark_vow_kept$
declare
  caller uuid := auth.uid();
begin
  if caller is null then
    raise exception 'not authenticated';
  end if;

  update public.user_vow
  set ever_kept = true, kept_at = coalesce(kept_at, p_kept_at)
  where user_id = caller;
end;
$mark_vow_kept$;

revoke all on function public.record_vow_parts(jsonb) from public, anon;
revoke all on function public.set_vow(text, date, timestamptz) from public, anon;
revoke all on function public.mark_vow_kept(timestamptz) from public, anon;
grant execute on function public.record_vow_parts(jsonb) to authenticated, service_role;
grant execute on function public.set_vow(text, date, timestamptz) to authenticated, service_role;
grant execute on function public.mark_vow_kept(timestamptz) to authenticated, service_role;

-- ─── delete_current_user ─────────────────────────────────────────────────────────────────────

create or replace function public.delete_current_user()
returns void
language plpgsql
security definer
set search_path = public, auth
as $delete_current_user_phase3$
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

  if to_regclass('public.user_gurukul_progress') is not null then
    delete from public.user_gurukul_progress where user_id = current_user_id::text;
  end if;

  delete from public.user_queries where user_id = current_user_id;
  delete from public.usage_counters where user_id = current_user_id;
  delete from public.subscription_records where user_id = current_user_id;
  delete from public.revenuecat_events where app_user_id = current_user_id::text;

  delete from public.user_history_items where user_id = current_user_id;
  delete from public.user_history_values where user_id = current_user_id;
  delete from public.user_history_clears where user_id = current_user_id;
  delete from public.user_vow_progress where user_id = current_user_id;
  delete from public.user_vow where user_id = current_user_id;

  -- Cascades to public.user_details (and the tables above, which reference auth.users).
  delete from auth.users where id = current_user_id;
end;
$delete_current_user_phase3$;

revoke all on function public.delete_current_user() from public;
grant execute on function public.delete_current_user() to authenticated;
