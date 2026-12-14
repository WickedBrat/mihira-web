-- The app's "update available" prompt (mobile/lib/appUpdate.ts) reads one row per platform:
--   latest_version  newest version live in the store. Older installs see a dismissible banner on the
--                   Daily tab. Raise it once the release is actually live in that store.
--   min_version     oldest version still allowed. Older installs see a full-screen "Update required"
--                   that can't be dismissed. Raise it only when old versions break.
--   store_url       optional override for where the Update button goes (defaults are in the app).
--   message         optional line shown under the prompt's title (e.g. what's new).
-- Read-only for the app; change rows in the Supabase dashboard or SQL editor.

create table if not exists public.app_versions (
  platform text primary key check (platform in ('ios', 'android')),
  latest_version text not null,
  min_version text not null default '0.0.0',
  store_url text,
  message text,
  updated_at timestamptz not null default now()
);

alter table public.app_versions enable row level security;
drop policy if exists "Public read app versions" on public.app_versions;
create policy "Public read app versions" on public.app_versions for select using (true);
grant select on public.app_versions to anon, authenticated;

insert into public.app_versions (platform, latest_version, min_version)
values ('ios', '1.1.3', '0.0.0'), ('android', '1.1.3', '0.0.0')
on conflict (platform) do nothing;
