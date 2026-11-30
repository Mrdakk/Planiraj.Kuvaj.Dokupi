create or replace function private.create_household(p_name text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := private.normalize_member_name(p_name);
  v_household_id uuid;
  v_member_id uuid;
  v_token uuid;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;
  if v_name is null then
    raise exception 'Name required';
  end if;

  select hm.household_id, hm.id, h.join_token
    into v_household_id, v_member_id, v_token
  from public.household_members hm
  join public.households h on h.id = hm.household_id
  where hm.auth_user_id = v_uid
  limit 1;

  if v_household_id is not null then
    update public.household_members
    set display_name = v_name
    where id = v_member_id;
    return jsonb_build_object(
      'household_id', v_household_id,
      'member_id', v_member_id,
      'display_name', v_name,
      'join_token', v_token,
      'action', 'created'
    );
  end if;

  insert into public.households default values
  returning id, join_token into v_household_id, v_token;

  insert into public.household_members (household_id, display_name, auth_user_id)
  values (v_household_id, v_name, v_uid)
  returning id into v_member_id;

  return jsonb_build_object(
    'household_id', v_household_id,
    'member_id', v_member_id,
    'display_name', v_name,
    'join_token', v_token,
    'action', 'created'
  );
end;
$$;

create or replace function private.join_household(p_token uuid, p_name text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := private.normalize_member_name(p_name);
  v_household_id uuid;
  v_token uuid;
  v_member_id uuid;
  v_display_name text;
  v_action text := 'joined';
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;
  if v_name is null then
    raise exception 'Name required';
  end if;

  select id, join_token
    into v_household_id, v_token
  from public.households
  where join_token = p_token;

  if v_household_id is null then
    raise exception 'Invalid token';
  end if;

  select id, display_name
    into v_member_id, v_display_name
  from public.household_members
  where household_id = v_household_id
    and lower(trim(display_name)) = lower(v_name)
  limit 1;

  delete from public.household_members
  where auth_user_id = v_uid
    and (v_member_id is null or id <> v_member_id);

  if v_member_id is not null then
    update public.household_members
    set auth_user_id = v_uid
    where id = v_member_id;
    v_action := 'rebind';
  else
    insert into public.household_members (household_id, display_name, auth_user_id)
    values (v_household_id, v_name, v_uid)
    returning id, display_name into v_member_id, v_display_name;
  end if;

  return jsonb_build_object(
    'household_id', v_household_id,
    'member_id', v_member_id,
    'display_name', coalesce(v_display_name, v_name),
    'join_token', v_token,
    'action', v_action
  );
end;
$$;

create or replace function public.create_household(p_name text)
returns jsonb
language sql
security invoker
set search_path = public
as $$
  select private.create_household(p_name)
$$;

create or replace function public.join_household(p_token uuid, p_name text)
returns jsonb
language sql
security invoker
set search_path = public
as $$
  select private.join_household(p_token, p_name)
$$;

revoke all on function private.create_household(text) from public;
revoke all on function private.join_household(uuid, text) from public;
revoke all on function public.create_household(text) from public;
revoke all on function public.join_household(uuid, text) from public;
revoke all on function public.create_household(text) from anon;
revoke all on function public.join_household(uuid, text) from anon;

grant execute on function private.create_household(text) to authenticated, service_role;
grant execute on function private.join_household(uuid, text) to authenticated, service_role;
grant execute on function public.create_household(text) to authenticated;
grant execute on function public.join_household(uuid, text) to authenticated;
