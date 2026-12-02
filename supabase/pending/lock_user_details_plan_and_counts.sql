-- Phase 4 (F1, last step): only the server can write the plan and count columns of user_details.
--
-- Since Phase 2 the server keeps its own plan record (subscription_records) and counts
-- (usage_counters) and ignores these columns; the Phase 2 app stopped writing them. This makes a
-- signed-in user's own insert or update that sets them fail with an error, so nobody can give
-- themselves Plus or reset their count. Profile and onboarding columns stay writable.
--
-- DO NOT SHIP until the Phase 2 app version is required: older builds still write these columns.
--
-- A trigger (not column grants) so that columns added later stay writable by default. It applies to
-- the API roles (anon, authenticated) only; the service role, and security-definer functions such as
-- handle_new_user_details(), are not affected.

create or replace function public.protect_user_details_server_columns()
returns trigger
language plpgsql
set search_path = public
as $protect_user_details_server_columns$
declare
  defaults public.user_details;
begin
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if new.subscription_plan is distinct from old.subscription_plan
       or new.subscription_status is distinct from old.subscription_status
       or new.subscription_source is distinct from old.subscription_source
       or new.subscription_updated_at is distinct from old.subscription_updated_at
       or new.ask_count is distinct from old.ask_count
       or new.muhurat_count is distinct from old.muhurat_count
       or new.period_start is distinct from old.period_start
       or new.period_end is distinct from old.period_end then
      raise exception 'plan and usage columns of user_details can only be changed by the server'
        using errcode = '42501';
    end if;
    return new;
  end if;

  -- INSERT: these columns must keep their defaults.
  if new.subscription_plan is distinct from 'free'
     or new.subscription_status is distinct from 'inactive'
     or new.subscription_source is not null
     or new.subscription_updated_at is not null
     or new.ask_count is distinct from 0
     or new.muhurat_count is distinct from 0 then
    raise exception 'plan and usage columns of user_details can only be set by the server'
      using errcode = '42501';
  end if;
  return new;
end;
$protect_user_details_server_columns$;

drop trigger if exists protect_user_details_server_columns on public.user_details;
create trigger protect_user_details_server_columns
  before insert or update on public.user_details
  for each row execute function public.protect_user_details_server_columns();
