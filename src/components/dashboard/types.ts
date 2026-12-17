import type { Database, UserRole } from "@/lib/supabase/database.types";

export type Member = Database["public"]["Views"]["annuaire_membres"]["Row"];
export type Cotisation = Database["public"]["Tables"]["cotisations"]["Row"];
export type Profile = Pick<
  Database["public"]["Tables"]["users"]["Row"],
  "id" | "name" | "role" | "approuve"
>;
export type Currency = Cotisation["devise"];
export type Vue = "accueil" | "versements" | "cotisations";

export function isCotisationApproved(cotisation: Cotisation) {
  return (
    cotisation.enregistre_approuve_le !== null &&
    cotisation.membre_approuve_le !== null
  );
}

export const MONTHLY_TARGET = 20000;
export const MONTHLY_TARGET_CENTS = MONTHLY_TARGET * 100;
export const USD_TO_CDF = 2300;
export const CONTRIBUTION_START_MONTH = "2026-11";

export function getTodayDateValue() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getCurrentMonthValue() {
  return getTodayDateValue().slice(0, 7);
}

export function formatMonthLabel(value: string) {
  const [year, month] = value.slice(0, 7).split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, month - 1, 1));
}

export function getContributionMonth(
  cotisation: Pick<Cotisation, "mois_concerne" | "date_depot">,
) {
  return (cotisation.mois_concerne ?? cotisation.date_depot).slice(0, 7);
}

export function getFirstContributionMonth() {
  return CONTRIBUTION_START_MONTH;
}

export function toCdfCents(cotisation: Cotisation) {
  return Math.round(
    cotisation.montant *
      (cotisation.devise === "USD" ? USD_TO_CDF : 1) *
      100,
  );
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(
    value,
  );
}

export function formatMoney(value: number, currency: Currency = "CDF") {
  return `${formatNumber(value)}\u00a0${currency}`;
}

export function formatDepositDate(value: string) {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(
    new Date(year, month - 1, day),
  );
}

export function formatRecordedAt(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function getMonthIndex(value: string) {
  const [year, month] = value.slice(0, 10).split("-").map(Number);
  return year * 12 + month - 1;
}

export function getContributionMonthOptions(
  lastMonth = getCurrentMonthValue(),
) {
  const startIndex = getMonthIndex(CONTRIBUTION_START_MONTH);
  const lastIndex = Math.max(startIndex, getMonthIndex(lastMonth));

  return Array.from({ length: lastIndex - startIndex + 1 }, (_, offset) =>
    getMonthValue(startIndex + offset),
  );
}

export function getMonthValue(monthIndex: number) {
  const year = Math.floor(monthIndex / 12);
  const month = String((monthIndex % 12) + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export function formatMonthShort(value: string) {
  const [year, month] = value.split("-").map(Number);
  const label = new Intl.DateTimeFormat("fr-FR", { month: "short" }).format(
    new Date(year, month - 1, 1),
  );
  return capitalize(label);
}

export function formatMonthName(value: string) {
  return formatMonthLabel(value).split(" ")[0];
}

/** « de mars », « d’avril » */
export function deMois(value: string) {
  const name = formatMonthName(value);
  return /^[aeiouhéè]/i.test(name) ? `d’${name}` : `de ${name}`;
}

export function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/**
 * Répartit les versements approuvés d’un membre, en centimes de CDF : chaque
 * dépôt règle son mois, puis l’excédent passe aux mois suivants et devient une
 * avance au-delà du mois courant.
 */
export function repartirCotisations(
  cotisations: Cotisation[],
  currentMonth: number,
) {
  const firstMonth = getMonthIndex(getFirstContributionMonth());
  const months = Array.from(
    { length: Math.max(0, currentMonth - firstMonth + 1) },
    (_, index) => ({
      month: firstMonth + index,
      paid: 0,
      remaining: MONTHLY_TARGET_CENTS,
    }),
  );
  const memberCotisations = cotisations
    .slice()
    .sort((left, right) => left.date_depot.localeCompare(right.date_depot));

  let advance = 0;

  for (const cotisation of memberCotisations) {
    let remainingAmount = toCdfCents(cotisation);
    const targetMonth = cotisation.mois_concerne;
    const firstMonthIndex = targetMonth
      ? months.findIndex(
          (month) => month.month === getMonthIndex(targetMonth),
        )
      : months.findIndex((month) => month.remaining > 0);

    let monthIndex = firstMonthIndex;
    while (remainingAmount > 0 && monthIndex >= 0) {
      const month = months[monthIndex];
      if (!month) {
        advance += remainingAmount;
        break;
      }

      const appliedAmount = Math.min(remainingAmount, month.remaining);
      month.paid += appliedAmount;
      month.remaining -= appliedAmount;
      remainingAmount -= appliedAmount;
      if (month.remaining === 0) monthIndex += 1;
    }

    if (remainingAmount > 0 && monthIndex < 0) advance += remainingAmount;
  }

  return { months, advance };
}

export function roleLabel(role: UserRole) {
  if (role === "admin") return "Administrateur";
  if (role === "cp") return "Chef de promotion";
  return "Membre";
}
