-- Guidance › Past chats: a sixth history collection, ask_chats. Each item is one earlier Ask
-- conversation set aside with "New chat" (its own id, the time it was set aside, and up to 40
-- messages). It syncs, clears and is deleted exactly like the other collections; the account keeps
-- the newest 30. delete_current_user() already removes every history row, so it is unchanged.

alter table public.user_history_items drop constraint if exists user_history_items_collection_check;
alter table public.user_history_items add constraint user_history_items_collection_check
  check (collection in ('ask_messages', 'ask_history', 'saved_passages', 'narad_messages', 'narad_history', 'ask_chats'));

alter table public.user_history_clears drop constraint if exists user_history_clears_collection_check;
alter table public.user_history_clears add constraint user_history_clears_collection_check
  check (collection in ('ask_messages', 'ask_history', 'saved_passages', 'narad_messages', 'narad_history', 'ask_chats'));

-- From the body in 20261202000000_history_sync_and_vow_progress.sql, with ask_chats added to the
-- collections and its cap (30).
create or replace function public.history_sync(p_user_id uuid, p_request jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $history_sync$
declare
  collections constant text[] := array['ask_messages', 'ask_history', 'saved_passages', 'narad_messages', 'narad_history', 'ask_chats'];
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
      when 'ask_chats' then 30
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
