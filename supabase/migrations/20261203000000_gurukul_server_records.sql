-- Phase 4 (F7): Gurukul completions, reflections and badges go through the server; per-passage
-- explanations are cached on the server.
--
-- No shipped app build contains Gurukul (it was "Coming Soon"), so locking down
-- user_gurukul_progress breaks nothing in the field. The newer tables below replace it; it is kept
-- (read-only, own rows) so this migration drops no data.
--
--   user_gurukul_lessons    one row per completed lesson, with the reflection answer that
--                           completed it (uuid user ids, cascade from auth.users)
--   user_gurukul_badges     permanent badges: one per lesson, one per finished course, one for a
--                           kept vow. Awarded only by gurukul_record(), never by the app.
--   gurukul_explanations    Claude's explanation per passage, written once (server only)
--
-- Users can SELECT their own Gurukul rows and nothing else. Every write goes through the
-- authenticated server route (core/server/routes/gurukulRecord.ts), which uses the service role
-- and calls gurukul_record().

-- ─── The older table: read own rows only ─────────────────────────────────────────────────────

drop policy if exists "Users manage own gurukul progress" on public.user_gurukul_progress;
revoke insert, update, delete on public.user_gurukul_progress from anon, authenticated;
drop policy if exists "Users read own gurukul progress" on public.user_gurukul_progress;
create policy "Users read own gurukul progress"
  on public.user_gurukul_progress for select
  using (user_id = (auth.jwt() ->> 'sub'));
comment on table public.user_gurukul_progress is
  'Superseded by user_gurukul_lessons (F7). Kept read-only; nothing writes it.';

-- ─── Completions with their reflections ──────────────────────────────────────────────────────

create table if not exists public.user_gurukul_lessons (
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_id text not null,
  course_id text not null,
  completed_at timestamptz not null,
  reflection text not null,
  reflection_at timestamptz not null,
  recorded_at timestamptz not null default now(),
  primary key (user_id, lesson_id),
  constraint user_gurukul_lessons_reflection_length check (char_length(reflection) between 1 and 4000)
);

create table if not exists public.user_gurukul_badges (
  user_id uuid not null references auth.users (id) on delete cascade,
  badge_id text not null,
  kind text not null,
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_id),
  constraint user_gurukul_badges_kind_check check (kind in ('lesson', 'course', 'vow'))
);

create table if not exists public.gurukul_explanations (
  passage_id text primary key,
  explanation jsonb not null,
  model text not null,
  created_at timestamptz not null default now()
);

alter table public.user_gurukul_lessons enable row level security;
alter table public.user_gurukul_badges enable row level security;
alter table public.gurukul_explanations enable row level security;
revoke all on public.user_gurukul_lessons from anon, authenticated;
revoke all on public.user_gurukul_badges from anon, authenticated;
revoke all on public.gurukul_explanations from anon, authenticated;
grant select on public.user_gurukul_lessons to authenticated;
grant select on public.user_gurukul_badges to authenticated;

drop policy if exists "Users read own gurukul lessons" on public.user_gurukul_lessons;
create policy "Users read own gurukul lessons" on public.user_gurukul_lessons
  for select using (user_id = auth.uid());
drop policy if exists "Users read own gurukul badges" on public.user_gurukul_badges;
create policy "Users read own gurukul badges" on public.user_gurukul_badges
  for select using (user_id = auth.uid());

comment on table public.user_gurukul_lessons is
  'Completed Gurukul lessons and the reflection that completed each. Users read their own rows; writes via gurukul_record (server).';
comment on table public.user_gurukul_badges is
  'Permanent Gurukul badges (lesson, course, vow). Users read their own rows; awarded only by gurukul_record (server).';
comment on table public.gurukul_explanations is
  'Claude''s explanation per Gurukul passage, generated once and reused. Server only.';

-- One round for one user, atomically: store the completions the phone sends, award every badge
-- they earn, and return the account copy. Called only by the server (service role) after it has
-- checked the bearer token and validated the lessons against the course catalog.
--
-- p_completions = [ { "lessonId", "courseId", "completedAt", "reflection", "reflectionAt" } ]
-- p_courses     = [ { "id", "unlock": "open" | "vow", "lessons": ["<lesson id>", ...] } ]
--
-- Rules: a completion is stored once (the first completedAt stays); a newer reflection replaces an
-- older one. Lessons of a vow course are stored only once the account has kept a vow
-- (user_vow.ever_kept); otherwise they come back in "deferred" and the phone keeps them unsent.
-- Badges: lesson:<id> per completed lesson, course:<id> when every lesson of a course is complete,
-- vow:kept once a vow is kept. Badges are never removed.
create or replace function public.gurukul_record(p_user_id uuid, p_completions jsonb, p_courses jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $gurukul_record$
declare
  vow_kept boolean;
  deferred jsonb;
  result jsonb;
begin
  if p_completions is null or jsonb_typeof(p_completions) <> 'array' then
    p_completions := '[]'::jsonb;
  end if;
  if p_courses is null or jsonb_typeof(p_courses) <> 'array' then
    p_courses := '[]'::jsonb;
  end if;

  select coalesce(bool_or(ever_kept), false) into vow_kept from public.user_vow where user_id = p_user_id;

  with incoming as (
    select elem ->> 'lessonId' as lesson_id, elem ->> 'courseId' as course_id
    from jsonb_array_elements(p_completions) as elem
  ), vow_courses as (
    select c ->> 'id' as course_id from jsonb_array_elements(p_courses) as c where c ->> 'unlock' = 'vow'
  )
  select coalesce(jsonb_agg(i.lesson_id), '[]'::jsonb) into deferred
  from incoming i
  where not vow_kept and i.course_id in (select course_id from vow_courses);

  insert into public.user_gurukul_lessons as l (user_id, lesson_id, course_id, completed_at, reflection, reflection_at)
  select p_user_id, elem ->> 'lessonId', elem ->> 'courseId', (elem ->> 'completedAt')::timestamptz,
         elem ->> 'reflection', (elem ->> 'reflectionAt')::timestamptz
  from jsonb_array_elements(p_completions) as elem
  where not (deferred ? (elem ->> 'lessonId'))
  on conflict (user_id, lesson_id) do update
    set reflection = excluded.reflection,
        reflection_at = excluded.reflection_at
    where l.reflection_at < excluded.reflection_at;

  insert into public.user_gurukul_badges (user_id, badge_id, kind)
  select p_user_id, 'lesson:' || lesson_id, 'lesson'
  from public.user_gurukul_lessons where user_id = p_user_id
  on conflict (user_id, badge_id) do nothing;

  insert into public.user_gurukul_badges (user_id, badge_id, kind)
  select p_user_id, 'course:' || (c ->> 'id'), 'course'
  from jsonb_array_elements(p_courses) as c
  where jsonb_array_length(c -> 'lessons') > 0
    and not exists (
      select 1 from jsonb_array_elements_text(c -> 'lessons') as needed(lesson_id)
      where not exists (
        select 1 from public.user_gurukul_lessons l
        where l.user_id = p_user_id and l.lesson_id = needed.lesson_id
      )
    )
  on conflict (user_id, badge_id) do nothing;

  if vow_kept then
    insert into public.user_gurukul_badges (user_id, badge_id, kind)
    values (p_user_id, 'vow:kept', 'vow')
    on conflict (user_id, badge_id) do nothing;
  end if;

  select jsonb_build_object(
    'lessons', coalesce((
      select jsonb_agg(jsonb_build_object(
        'lessonId', lesson_id, 'courseId', course_id, 'completedAt', completed_at,
        'reflection', reflection, 'reflectionAt', reflection_at
      ) order by completed_at, lesson_id)
      from public.user_gurukul_lessons where user_id = p_user_id
    ), '[]'::jsonb),
    'badges', coalesce((
      select jsonb_agg(jsonb_build_object('id', badge_id, 'kind', kind, 'earnedAt', earned_at) order by earned_at, badge_id)
      from public.user_gurukul_badges where user_id = p_user_id
    ), '[]'::jsonb),
    'vowKept', vow_kept,
    'deferred', deferred
  ) into result;

  return result;
end;
$gurukul_record$;

revoke all on function public.gurukul_record(uuid, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.gurukul_record(uuid, jsonb, jsonb) to service_role;

-- ─── delete_current_user ─────────────────────────────────────────────────────────────────────
-- From the body in 20261202000000_history_sync_and_vow_progress.sql, plus the Gurukul tables.

create or replace function public.delete_current_user()
returns void
language plpgsql
security definer
set search_path = public, auth
as $delete_current_user_phase4_gurukul$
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

  delete from public.user_gurukul_badges where user_id = current_user_id;
  delete from public.user_gurukul_lessons where user_id = current_user_id;

  -- Cascades to public.user_details (and the tables above, which reference auth.users).
  delete from auth.users where id = current_user_id;
end;
$delete_current_user_phase4_gurukul$;

revoke all on function public.delete_current_user() from public;
grant execute on function public.delete_current_user() to authenticated;
