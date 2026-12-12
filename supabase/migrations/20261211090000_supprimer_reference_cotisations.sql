begin;

alter table public.cotisations
  drop column reference;

grant insert (membre_id, montant, devise, date_depot, mois_concerne)
  on public.cotisations to authenticated;

commit;
