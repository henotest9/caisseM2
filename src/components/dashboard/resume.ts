import {
  getContributionMonth,
  getMonthIndex,
  getMonthValue,
  isCotisationApproved,
  MONTHLY_TARGET,
  repartirCotisations,
  toCdfCents,
} from "@/components/dashboard/types";
import type { Cotisation, Member } from "@/components/dashboard/types";

export type MoisResume = {
  month: string;
  paid: number;
  remaining: number;
  /** Versements de ce mois qui attendent encore une signature. */
  pending: number;
  state: "regle" | "retard" | "courant" | "futur";
};

export type Statut = "À régulariser" | "À signer" | "En cours" | "À jour";

export type Resume = {
  member: Member;
  cotisations: Cotisation[];
  total: number;
  /** Reste des mois passés, sans le mois courant. */
  late: number;
  remaining: number;
  advance: number;
  settled: number;
  pending: number;
  statut: Statut;
  months: MoisResume[];
};

export const NB_MOIS_AFFICHES = 8;
const NB_MOIS_A_VENIR = 3;

export function resumerMembres(
  members: Member[],
  cotisations: Cotisation[],
  currentMonth: number,
): Resume[] {
  const byMember = new Map<string, Cotisation[]>();
  for (const cotisation of cotisations) {
    const list = byMember.get(cotisation.membre_id);
    if (list) list.push(cotisation);
    else byMember.set(cotisation.membre_id, [cotisation]);
  }
  return members.map((member) =>
    resumer(member, byMember.get(member.id) ?? [], currentMonth),
  );
}

function resumer(
  member: Member,
  cotisations: Cotisation[],
  currentMonth: number,
): Resume {
  const approved = cotisations.filter(isCotisationApproved);
  const pendingByMonth = new Map<string, number>();
  let pending = 0;
  for (const cotisation of cotisations) {
    if (isCotisationApproved(cotisation)) continue;
    const amount = toCdfCents(cotisation) / 100;
    const month = getContributionMonth(cotisation);
    pending += amount;
    pendingByMonth.set(month, (pendingByMonth.get(month) ?? 0) + amount);
  }

  const repartition = repartirCotisations(approved, currentMonth);
  const months = repartition.months.map<MoisResume>((item) => {
    const month = getMonthValue(item.month);
    return {
      month,
      paid: item.paid / 100,
      remaining: item.remaining / 100,
      pending: pendingByMonth.get(month) ?? 0,
      state:
        item.remaining === 0
          ? "regle"
          : item.month < currentMonth
            ? "retard"
            : "courant",
    };
  });
  const remaining = months.reduce((sum, month) => sum + month.remaining, 0);
  const late = months.reduce(
    (sum, month) => sum + (month.state === "retard" ? month.remaining : 0),
    0,
  );

  return {
    member,
    cotisations,
    total: approved.reduce((sum, item) => sum + toCdfCents(item), 0) / 100,
    late,
    remaining,
    advance: repartition.advance / 100,
    settled: months.filter((month) => month.state === "regle").length,
    pending,
    statut:
      late > 0
        ? "À régulariser"
        : pending > 0
          ? "À signer"
          : remaining > 0
            ? "En cours"
            : "À jour",
    months,
  };
}

/**
 * Les mois affichés dans le carnet : les plus récents, puis les mois à venir
 * sur lesquels l’avance est étalée.
 */
export function getCarnet(resume: Resume): MoisResume[] {
  const past = resume.months.slice(-(NB_MOIS_AFFICHES - NB_MOIS_A_VENIR));
  const last = resume.months[resume.months.length - 1];
  if (!last) return past;

  const lastIndex = getMonthIndex(last.month);
  let advance = resume.advance;
  const future = Array.from(
    { length: NB_MOIS_AFFICHES - past.length },
    (_, offset): MoisResume => {
      const paid = Math.min(advance, MONTHLY_TARGET);
      advance -= paid;
      return {
        month: getMonthValue(lastIndex + offset + 1),
        paid,
        remaining: MONTHLY_TARGET - paid,
        pending: 0,
        state: paid === MONTHLY_TARGET ? "regle" : "futur",
      };
    },
  );
  return [...past, ...future];
}

export function getMonthTotals(resumes: Resume[], month: string) {
  let covered = 0;
  let pending = 0;
  for (const resume of resumes) {
    const item = resume.months.find((entry) => entry.month === month);
    covered += item?.paid ?? 0;
    pending += item?.pending ?? 0;
  }
  return { covered, pending, target: resumes.length * MONTHLY_TARGET };
}

/** Ce que la personne connectée peut encore signer sur ce versement. */
export function getSignature(cotisation: Cotisation, userId: string) {
  if (cotisation.membre_id === userId && cotisation.membre_approuve_le === null) {
    return "membre";
  }
  if (
    cotisation.enregistre_par === userId &&
    cotisation.enregistre_approuve_le === null
  ) {
    return "responsable";
  }
  return null;
}
