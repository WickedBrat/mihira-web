-- Saved Muhurat results: one row per answered, signed-in Muhurat search, written by the server after
-- the answer (core/server/muhuratResults.ts) and read back by GET /api/muhurat/history.
-- Server only: RLS enabled, no policies. Rows go with the account (on delete cascade).

create table if not exists public.user_muhurat_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  event_description text not null,
  start_date date not null,
  end_date date not null,
  result jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists user_muhurat_results_user_created_idx
  on public.user_muhurat_results (user_id, created_at desc);

alter table public.user_muhurat_results enable row level security;
revoke all on public.user_muhurat_results from anon, authenticated;

comment on table public.user_muhurat_results is
  'Each answered, signed-in Muhurat search with its full result (windows, recommendation, reasoning). Server only; shown on the Muhurat tab via GET /api/muhurat/history.';
