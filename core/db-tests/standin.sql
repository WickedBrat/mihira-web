-- Stand-in for the parts of a Supabase project that supabase/migrations/ assumes already exist.
-- Used only by `npm run test:db` (core/db-tests). It is NOT a migration and must never be copied
-- into supabase/migrations/, which ships to production.
--
-- Creates:
--   * the anon, authenticated and service_role roles (service_role bypasses RLS, like Supabase)
--   * the auth schema with auth.users, auth.uid(), auth.role() and auth.jwt(), using the same
--     request.jwt.* settings Supabase's PostgREST sets per request
--   * public.spiritual_quotes, which production has but no migration creates
--     (20260428000000_add_daily_arth_reflection.sql comments on one of its columns unguarded)
--
-- Not created: public.aksha_calendar (also hand-made in production). No migration references it
-- yet; add it here when one does.

do $roles$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then
    create role anon nologin noinherit;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then
    create role authenticated nologin noinherit;
  end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then
    create role service_role nologin noinherit bypassrls;
  end if;
end $roles$;

-- Let the connecting (test) user switch into the API roles with `set local role`.
do $grant_roles$
begin
  execute format('grant anon, authenticated, service_role to %I', current_user);
end $grant_roles$;

create schema auth;

-- Marker so the harness knows this database was built by it and may be wiped and rebuilt.
create table auth._mihira_test_standin (created_at timestamptz not null default now());

create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  raw_user_meta_data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create function auth.uid() returns uuid
language sql stable
as $$
  select nullif(
    coalesce(
      current_setting('request.jwt.claim.sub', true),
      (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
    ),
    ''
  )::uuid
$$;

create function auth.role() returns text
language sql stable
as $$
  select nullif(
    coalesce(
      current_setting('request.jwt.claim.role', true),
      (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role')
    ),
    ''
  )::text
$$;

create function auth.jwt() returns jsonb
language sql stable
as $$
  select coalesce(
    nullif(current_setting('request.jwt.claim', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')
  )::jsonb
$$;

grant usage on schema auth to anon, authenticated, service_role;
grant execute on all functions in schema auth to anon, authenticated, service_role;

-- Supabase's default grants on public: every API role gets table privileges, and RLS decides.
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;

create table public.spiritual_quotes (
  id bigserial primary key,
  quote text not null,
  source text,
  created_at timestamptz not null default now()
);
