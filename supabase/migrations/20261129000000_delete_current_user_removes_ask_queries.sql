-- Account deletion also removes the user's saved Ask questions.
--
-- user_ask_queries keys rows on a text user_id (the JWT 'sub', i.e. the auth user id as text) and
-- has no foreign key to auth.users, so it was not covered by the on-delete cascade and the rows
-- survived delete_current_user(). Same signature as before (no arguments, returns void, executable
-- by authenticated), so app builds that already call the RPC keep working unchanged.
--
-- Every later migration that adds a per-user table must redefine this function again to cover it.

create or replace function public.delete_current_user()
returns void
language plpgsql
security definer
set search_path = public, auth
as $delete_current_user_ask_queries$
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

  -- Cascades to public.user_details.
  delete from auth.users where id = current_user_id;
end;
$delete_current_user_ask_queries$;

revoke all on function public.delete_current_user() from public;
grant execute on function public.delete_current_user() to authenticated;
