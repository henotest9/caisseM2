begin;

delete from public.cotisations;

alter table public.cotisations
  add column enregistre_approuve_le timestamptz default now(),
  add column membre_approuve_par uuid references public.users (id) on delete restrict,
  add column membre_approuve_le timestamptz,
  add constraint cotisations_comptes_distincts
    check (membre_id <> enregistre_par),
  add constraint cotisations_approbation_membre_coherente
    check ((membre_approuve_par is null) = (membre_approuve_le is null));

create function public.invalider_approbations_cotisation_modifiee()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.membre_id is distinct from old.membre_id
    or new.montant is distinct from old.montant
    or new.devise is distinct from old.devise
    or new.date_depot is distinct from old.date_depot
    or new.mois_concerne is distinct from old.mois_concerne then
    new.enregistre_approuve_le := null;
    new.membre_approuve_par := null;
    new.membre_approuve_le := null;
  end if;

  return new;
end;
$$;

revoke all on function public.invalider_approbations_cotisation_modifiee()
  from public, anon, authenticated;

create trigger cotisations_invalider_approbations_modification
  before update on public.cotisations
  for each row
  execute function public.invalider_approbations_cotisation_modifiee();

create function public.approuver_cotisation(p_cotisation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  utilisateur_id uuid := (select auth.uid());
  id_membre uuid;
  id_enregistreur uuid;
  signature_enregistreur timestamptz;
  signature_membre timestamptz;
begin
  if not (select public.est_approuve()) then
    raise exception 'Un compte approuvé est nécessaire pour signer.'
      using errcode = '42501';
  end if;

  select membre_id, enregistre_par, enregistre_approuve_le, membre_approuve_le
    into id_membre, id_enregistreur, signature_enregistreur, signature_membre
    from public.cotisations
    where id = p_cotisation_id
    for update;

  if not found then
    raise exception 'Versement introuvable.'
      using errcode = 'P0002';
  end if;

  if utilisateur_id = id_enregistreur then
    if signature_enregistreur is not null then
      raise exception 'Ce versement est déjà signé par le responsable.'
        using errcode = '23514';
    end if;

    update public.cotisations
      set enregistre_approuve_le = now()
      where id = p_cotisation_id;
  elsif utilisateur_id = id_membre then
    if signature_membre is not null then
      raise exception 'Ce versement est déjà approuvé par le membre.'
        using errcode = '23514';
    end if;

    update public.cotisations
      set membre_approuve_par = utilisateur_id,
          membre_approuve_le = now()
      where id = p_cotisation_id;
  else
    raise exception 'Seuls le responsable et le membre concernés peuvent signer.'
      using errcode = '42501';
  end if;
end;
$$;

revoke all on function public.approuver_cotisation(uuid)
  from public, anon, authenticated;
grant execute on function public.approuver_cotisation(uuid)
  to authenticated;

commit;
