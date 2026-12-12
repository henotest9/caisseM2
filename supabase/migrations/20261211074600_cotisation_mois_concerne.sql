begin;

alter table public.cotisations
  add column mois_concerne date
  check (mois_concerne is null or extract(day from mois_concerne) = 1);

grant insert (membre_id, montant, devise, date_depot, mois_concerne)
  on public.cotisations to authenticated;

commit;
