-- Migration: user_gurukul_progress
-- One row per completed Gurukul lesson per user. The app keeps progress on the device and, for
-- signed-in users, merges it with these rows both ways (union of completions) so it survives a
-- reinstall. Reflections (private journaling) stay on the device and are never stored here.

create table if not exists user_gurukul_progress (
  user_id      text        not null,
  lesson_id    text        not null,
  completed_at timestamptz not null default now(),
  created_at   timestamptz not null default now(),
  constraint user_gurukul_progress_user_lesson_key unique (user_id, lesson_id)
);

create index if not exists user_gurukul_progress_user_id_idx on user_gurukul_progress (user_id);

-- RLS: each user can only read and write their own rows.
-- Supabase Auth stores the user ID in the 'sub' claim.
alter table user_gurukul_progress enable row level security;

drop policy if exists "Users manage own gurukul progress" on user_gurukul_progress;
create policy "Users manage own gurukul progress"
  on user_gurukul_progress
  for all
  using  (user_id = (auth.jwt() ->> 'sub'))
  with check (user_id = (auth.jwt() ->> 'sub'));

-- Account deletion also removes Gurukul progress. user_gurukul_progress keys rows on a text user_id
-- with no foreign key to auth.users, so the on-delete cascade does not cover it. Same signature as
-- before (no arguments, returns void, executable by authenticated).
--
-- Every later migration that adds a per-user table must redefine this function again to cover it.

create or replace function public.delete_current_user()
returns void
language plpgsql
security definer
set search_path = public, auth
as $delete_current_user_gurukul$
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

  -- Unchanged from 20261130000000_server_query_log_usage_and_plan.sql.
  delete from public.user_queries where user_id = current_user_id;
  delete from public.usage_counters where user_id = current_user_id;
  delete from public.subscription_records where user_id = current_user_id;
  delete from public.revenuecat_events where app_user_id = current_user_id::text;

  -- Cascades to public.user_details (and the tables above, which reference auth.users).
  delete from auth.users where id = current_user_id;
end;
$delete_current_user_gurukul$;

revoke all on function public.delete_current_user() from public;
grant execute on function public.delete_current_user() to authenticated;
