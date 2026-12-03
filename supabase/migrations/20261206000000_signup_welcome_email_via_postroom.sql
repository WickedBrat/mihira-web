-- Sends the Mihira welcome email through Postroom when a user signs up.
--
-- On every new auth.users row, an async HTTP POST (pg_net) goes to
--   <postroom_url>/api/send  {"template":"welcome","to":<email>,"variables":{"name":<first name>}}
-- with the Mihira Postroom key as the bearer token. The template lives in the Postroom repo at
-- emails/mihira/welcome.{html,txt}; Postroom keeps the send history and the unsubscribe list.
--
-- Config is read from Supabase Vault at send time, never stored in this file:
--   select vault.create_secret('https://postroom-iota.vercel.app', 'postroom_url');
--   select vault.create_secret('<MIHIRA_API_KEY>', 'postroom_mihira_api_key');
-- Until both exist the trigger does nothing. Signup never fails because of this trigger:
-- the request is queued asynchronously and any error is swallowed with a warning.
-- Responses land in net._http_response (kept ~6 hours) for debugging.

create extension if not exists pg_net with schema extensions;

create or replace function public.send_signup_welcome_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  postroom_url text;
  api_key text;
  full_name text;
begin
  if new.email is null or new.email = '' or coalesce(new.is_anonymous, false) then
    return new;
  end if;

  select decrypted_secret into postroom_url
    from vault.decrypted_secrets where name = 'postroom_url';
  select decrypted_secret into api_key
    from vault.decrypted_secrets where name = 'postroom_mihira_api_key';
  if postroom_url is null or api_key is null then
    return new;
  end if;

  full_name := nullif(trim(coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    ''
  )), '');

  perform net.http_post(
    url := rtrim(postroom_url, '/') || '/api/send',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || api_key,
      'Content-Type', 'application/json'
    ),
    body := jsonb_build_object(
      'template', 'welcome',
      'to', new.email,
      -- Postroom falls back to "there" when name is empty.
      'variables', jsonb_build_object('name', coalesce(split_part(full_name, ' ', 1), ''))
    ),
    timeout_milliseconds := 15000
  );
  return new;
exception when others then
  raise warning 'send_signup_welcome_email failed for user %: %', new.id, sqlerrm;
  return new;
end;
$$;

revoke all on function public.send_signup_welcome_email() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_welcome_email on auth.users;
create trigger on_auth_user_created_welcome_email
  after insert on auth.users
  for each row execute function public.send_signup_welcome_email();
