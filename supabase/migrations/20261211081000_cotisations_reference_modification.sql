begin;

alter table public.cotisations
  add column reference text not null default ''
    check (char_length(reference) <= 120),
  add column modifie_par uuid references public.users (id) on delete restrict,
  add column modifie_le timestamptz;

grant insert (membre_id, montant, devise, date_depot, mois_concerne, reference)
  on public.cotisations to authenticated;
grant update (montant, devise, date_depot, mois_concerne)
  on public.cotisations to authenticated;

create policy cotisations_modifier_responsables
  on public.cotisations
  for update
  to authenticated
  using ((select public.is_admin_or_cp()))
  with check ((select public.is_admin_or_cp()));

create function public.marquer_modification_cotisation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.modifie_par := (select auth.uid());
  new.modifie_le := now();
  return new;
end;
$$;

revoke all on function public.marquer_modification_cotisation()
  from public, anon, authenticated;

create trigger cotisations_marquer_modification
  before update on public.cotisations
  for each row
  execute function public.marquer_modification_cotisation();

commit;
