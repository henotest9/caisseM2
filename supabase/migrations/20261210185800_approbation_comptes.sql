begin;

alter table public.users
  add column if not exists approuve boolean;

update public.users as utilisateur
set approuve = (auth_utilisateur.email_confirmed_at is not null)
from auth.users as auth_utilisateur
where auth_utilisateur.id = utilisateur.id
  and utilisateur.approuve is null;

update public.users
set approuve = false
where approuve is null;

alter table public.users
  alter column approuve set default false,
  alter column approuve set not null;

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
      and approuve
  );
$$;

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
      and approuve
  );
$$;

create or replace function public.est_approuve()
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
      and approuve
  );
$$;

revoke all on function public.est_approuve()
  from public, anon, authenticated;
grant execute on function public.est_approuve() to authenticated;

create or replace view public.annuaire_membres as
select id, name as nom, role, created_at as date_inscription
from public.users
where approuve
  and (select public.est_approuve());

revoke all on public.annuaire_membres from public, anon;
grant select on public.annuaire_membres to authenticated;

drop policy if exists cotisations_lire_membres_connectes
  on public.cotisations;
drop policy if exists cotisations_lire_comptes_approuves
  on public.cotisations;
create policy cotisations_lire_comptes_approuves
  on public.cotisations
  for select
  to authenticated
  using ((select public.est_approuve()));

drop policy if exists cotisations_ajouter_responsables
  on public.cotisations;
create policy cotisations_ajouter_responsables
  on public.cotisations
  for insert
  to authenticated
  with check (
    (select public.est_approuve())
    and (select public.is_admin_or_cp())
    and enregistre_par = (select auth.uid())
  );

create or replace function public.approuver_utilisateur(
  p_utilisateur_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select public.est_administrateur()) then
    raise exception 'Cette action est réservée à un administrateur.'
      using errcode = '42501';
  end if;

  update public.users
    set approuve = true
    where id = p_utilisateur_id;

  if not found then
    raise exception 'Utilisateur introuvable.'
      using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.approuver_utilisateur(uuid)
  from public, anon, authenticated;
grant execute on function public.approuver_utilisateur(uuid)
  to authenticated;

commit;
