begin;

create view public.annuaire_membres as
select id, name as nom, role, created_at as date_inscription
from public.users;

revoke all on public.annuaire_membres from public, anon;
grant select on public.annuaire_membres to authenticated;

revoke all on public.users from public, anon, authenticated;
grant select on public.users to authenticated;
grant update (name) on public.users to authenticated;

create policy utilisateurs_modifier_nom_responsables
  on public.users
  for update
  to authenticated
  using ((select public.is_admin_or_cp()))
  with check ((select public.is_admin_or_cp()));

create table public.cotisations (
  id uuid primary key default gen_random_uuid(),
  membre_id uuid not null references public.users (id) on delete restrict,
  montant numeric(12, 2) not null check (montant > 0),
  devise text not null check (devise in ('CDF', 'USD')),
  date_depot date not null default current_date,
  enregistre_par uuid not null default auth.uid()
    references public.users (id) on delete restrict,
  enregistre_le timestamptz not null default now()
);

alter table public.cotisations enable row level security;
revoke all on public.cotisations from public, anon, authenticated;
grant select on public.cotisations to authenticated;
grant insert (membre_id, montant, devise, date_depot)
  on public.cotisations to authenticated;

create policy cotisations_lire_membres_connectes
  on public.cotisations
  for select
  to authenticated
  using (true);

create policy cotisations_ajouter_responsables
  on public.cotisations
  for insert
  to authenticated
  with check (
    (select public.is_admin_or_cp())
    and enregistre_par = (select auth.uid())
  );

commit;
