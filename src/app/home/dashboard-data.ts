import { supabase } from "@/lib/supabase/client";
import type { Cotisation, Member, Profile } from "@/components/dashboard/types";

export type DashboardData = {
  profile: Profile;
  members: Member[];
  cotisations: Cotisation[];
};

const PAGE_SIZE = 500;

export async function loadDashboardData(userId: string): Promise<DashboardData> {
  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("id, name, role, approuve")
    .eq("id", userId)
    .single();
  if (profileError) {
    throw new Error(`Impossible de charger le profil. Vérifie la migration des profils: ${profileError.message}`);
  }
  if (!profile.approuve) {
    return { profile, members: [], cotisations: [] };
  }

  const { data: members, error: membersError } = await supabase
    .from("annuaire_membres")
    .select("id, nom, role, date_inscription")
    .order("nom");
  if (membersError) {
    throw new Error(`Impossible de charger la liste. Vérifie la migration de la caisse: ${membersError.message}`);
  }

  const allCotisations: Cotisation[] = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("cotisations")
      .select("id, membre_id, montant, devise, date_depot, mois_concerne, enregistre_par, enregistre_le, enregistre_approuve_le, membre_approuve_par, membre_approuve_le, modifie_par, modifie_le")
      .order("date_depot", { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1);
    if (error) {
      throw new Error(`Impossible de charger les cotisations. Vérifie la migration de la caisse: ${error.message}`);
    }
    allCotisations.push(...data);
    if (data.length < PAGE_SIZE) break;
  }
  return { profile, members, cotisations: allCotisations };
}
