create schema if not exists private;

grant usage on schema private to postgres, authenticated, service_role;

create table if not exists public.households (
  id uuid primary key default uuid_generate_v4(),
  join_token uuid not null unique default uuid_generate_v4(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.household_members (
  id uuid primary key default uuid_generate_v4(),
  household_id uuid not null references public.households on delete cascade,
  display_name text not null,
  auth_user_id uuid not null unique references auth.users on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists household_members_name_unique
  on public.household_members (household_id, lower(trim(display_name)));

create index if not exists idx_household_members_household_id
  on public.household_members (household_id);

alter table public.households enable row level security;
alter table public.household_members enable row level security;

create or replace function private.current_household_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select household_id
  from public.household_members
  where auth_user_id = auth.uid()
  limit 1
$$;

revoke all on function private.current_household_id() from public;
grant execute on function private.current_household_id() to authenticated, service_role;

create or replace function private.set_household_id()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.household_id := private.current_household_id();
  if new.household_id is null then
    raise exception 'No household for current user';
  end if;
  return new;
end;
$$;

revoke all on function private.set_household_id() from public;
grant execute on function private.set_household_id() to authenticated, service_role;

create or replace function private.normalize_member_name(p_name text)
returns text
language sql
immutable
set search_path = public
as $$
  select nullif(trim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')), '')
$$;
