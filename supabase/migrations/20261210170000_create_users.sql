begin;

create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  name text not null,
  role text not null default 'membre'
    constraint users_role_check check (role in ('membre', 'admin', 'cp')),
  created_at timestamptz not null default now()
);

alter table public.users enable row level security;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users (id, email, name, role)
  values (
    new.id,
    new.email,
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'name'), ''),
      split_part(new.email, '@', 1)
    ),
    'membre'
  );

  return new;
end;
$$;

revoke all on function public.handle_new_auth_user()
  from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

create or replace function public.is_admin_or_cp()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.users
    where id = (select auth.uid())
      and role in ('admin', 'cp')
  );
$$;

revoke all on function public.is_admin_or_cp() from public;
grant execute on function public.is_admin_or_cp() to authenticated;
grant select on public.users to authenticated;

drop policy if exists users_select_self_or_staff on public.users;
create policy users_select_self_or_staff
  on public.users
  for select
  to authenticated
  using (
    id = (select auth.uid())
    or (select public.is_admin_or_cp())
  );

commit;
