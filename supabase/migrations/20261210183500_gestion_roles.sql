begin;

create or replace function public.est_administrateur()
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
      and role = 'admin'
  );
$$;

revoke all on function public.est_administrateur()
  from public, anon, authenticated;
grant execute on function public.est_administrateur() to authenticated;

drop policy if exists users_select_self_or_staff on public.users;
drop policy if exists utilisateurs_lire_soi_ou_admin on public.users;
create policy utilisateurs_lire_soi_ou_admin
  on public.users
  for select
  to authenticated
  using (
    id = (select auth.uid())
    or (select public.est_administrateur())
  );

create or replace function public.modifier_role_utilisateur(
  p_utilisateur_id uuid,
  p_nouveau_role text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  role_actuel text;
  nombre_admins integer;
begin
  if not (select public.est_administrateur()) then
    raise exception 'Cette action est réservée à un administrateur.'
      using errcode = '42501';
  end if;

  if p_nouveau_role is null
    or p_nouveau_role not in ('membre', 'admin', 'cp') then
    raise exception 'Le rôle demandé est invalide.'
      using errcode = '22023';
  end if;

  lock table public.users in share row exclusive mode;

  if not (select public.est_administrateur()) then
    raise exception 'Cette action est réservée à un administrateur.'
      using errcode = '42501';
  end if;

  select role
    into role_actuel
    from public.users
    where id = p_utilisateur_id
    for update;

  if not found then
    raise exception 'Utilisateur introuvable.'
      using errcode = 'P0002';
  end if;

  if p_utilisateur_id = (select auth.uid())
    and p_nouveau_role <> role_actuel then
    raise exception 'Vous ne pouvez pas modifier votre propre rôle.'
      using errcode = '42501';
  end if;

  if role_actuel = 'admin' and p_nouveau_role <> 'admin' then
    select count(*)
      into nombre_admins
      from public.users
      where role = 'admin';

    if nombre_admins <= 1 then
      raise exception 'Impossible de rétrograder le dernier administrateur.'
        using errcode = '23514';
    end if;
  end if;

  update public.users
    set role = p_nouveau_role
    where id = p_utilisateur_id;
end;
$$;

revoke all on function public.modifier_role_utilisateur(uuid, text)
  from public, anon, authenticated;
grant execute on function public.modifier_role_utilisateur(uuid, text)
  to authenticated;

commit;
