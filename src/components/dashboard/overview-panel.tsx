import { useState } from "react";
import CaissePanel from "@/components/dashboard/caisse-panel";
import { CotisationList } from "@/components/dashboard/cotisations-panel";
import {
  getContributionMonth,
  formatMonthLabel,
  formatMoney,
  MONTHLY_TARGET,
} from "@/components/dashboard/types";
import type {
  Cotisation,
  Member,
  MemberProgress,
  Profile,
} from "@/components/dashboard/types";

type OverviewPanelProps = {
  isStaff: boolean;
  profile: Profile | null;
  currentUserId: string;
  members: Member[];
  memberContributionThisMonth: number;
  progressByMember: Map<string, MemberProgress>;
  cotisations: Cotisation[];
  approvedCotisations: Cotisation[];
  onAddCotisation: () => void;
  onApproveCotisation: (cotisationId: string) => Promise<void>;
  onShowCotisations: () => void;
};

export default function OverviewPanel({
  isStaff,
  profile,
  currentUserId,
  members,
  memberContributionThisMonth,
  progressByMember,
  cotisations,
  approvedCotisations,
  onAddCotisation,
  onApproveCotisation,
  onShowCotisations,
}: OverviewPanelProps) {
  const [historyMonth, setHistoryMonth] = useState("");

  if (!isStaff && profile) {
    const personalCotisations = cotisations.filter(
      (cotisation) => cotisation.membre_id === profile.id,
    );
    const historyMonths = Array.from(
      new Set(
        personalCotisations.map((cotisation) =>
          getContributionMonth(cotisation),
        ),
      ),
    ).sort((left, right) => right.localeCompare(left));
    const filteredCotisations = historyMonth
      ? personalCotisations.filter(
          (cotisation) => getContributionMonth(cotisation) === historyMonth,
        )
      : personalCotisations;
    const personalProgress = progressByMember.get(profile.id);
    const progressPercentage = Math.min(
      100,
      (memberContributionThisMonth / MONTHLY_TARGET) * 100,
    );

    return (
      <section className="mt-4 space-y-3">
        <div>
          <p className="text-sm font-medium text-[#718176]">Mon espace</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
            Bonjour, {profile.name}
          </h1>
        </div>

        <section className="rounded-xl border border-[#e4e9e2] bg-white p-3 sm:p-4">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-base font-semibold">Ma cotisation du mois</h2>
              <p className="mt-1 text-sm text-[#718176]">
                {formatMoney(memberContributionThisMonth)} versés sur{" "}
                {formatMoney(MONTHLY_TARGET)}
              </p>
            </div>
            <p className="text-sm font-semibold text-[#176b4a]">
              Reste :{" "}
              {formatMoney(
                personalProgress?.currentRemaining ?? MONTHLY_TARGET,
              )}
            </p>
          </div>
          <div
            aria-label="Progression de ma cotisation ce mois-ci"
            aria-valuemax={100}
            aria-valuemin={0}
            aria-valuenow={progressPercentage}
            className="mt-2 h-2 overflow-hidden rounded-full bg-[#edf0ec]"
            role="progressbar"
          >
            <div
              className="h-full rounded-full bg-[#176b4a] transition-all"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
          <p className="mt-3 text-sm text-[#68796e]">
            Reste total à régulariser :{" "}
            {formatMoney(personalProgress?.totalRemaining ?? 0)}
          </p>
        </section>

        <CaissePanel
          cotisations={approvedCotisations}
          members={members}
          onShowCotisations={onShowCotisations}
        />

        <section className="rounded-xl border border-[#e4e9e2] bg-white p-3 sm:p-4">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-base font-semibold">Mon historique</h2>
              <p className="mt-1 text-sm text-[#718176]">
                Mes versements, filtrés par mois concerné. Pour l’historique
                antérieur, le mois du dépôt est utilisé.
              </p>
            </div>
            <label className="block sm:min-w-52">
              <span className="sr-only">
                Filtrer l’historique par mois concerné
              </span>
              <select
                className="min-h-9 w-full rounded-lg border border-[#dce5dc] bg-white px-3 text-sm outline-none focus:border-[#30875f]"
                onChange={(event) => setHistoryMonth(event.target.value)}
                value={historyMonth}
              >
                <option value="">Tous les mois</option>
                {historyMonths.map((month) => (
                  <option key={month} value={month}>
                    {formatMonthLabel(month)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="mt-3">
            <CotisationList
              cotisations={filteredCotisations}
              members={members}
              currentUserId={currentUserId}
              onApproveCotisation={onApproveCotisation}
            />
          </div>
        </section>
      </section>
    );
  }

  return (
    <section className="mt-4 space-y-3">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-medium text-[#718176]">
            {isStaff ? "Espace responsable" : "Espace de la promotion"}
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            Bonjour, {profile?.name}
          </h1>
          <p className="mt-1 text-sm leading-5 text-[#68796e]">
            Les cotisations sont visibles par les membres. Seuls l’admin et le
            CP peuvent enregistrer un versement; le membre concerné doit ensuite
            l’approuver depuis son compte.
          </p>
        </div>
        {isStaff && (
          <button
            className="min-h-9 rounded-lg bg-[#176b4a] px-3 text-xs font-semibold text-white transition hover:bg-[#12583d]"
            onClick={onAddCotisation}
            type="button"
          >
            + Enregistrer un versement
          </button>
        )}
      </div>

      <CaissePanel
        cotisations={approvedCotisations}
        members={members}
        onShowCotisations={onShowCotisations}
      />

      <section className="rounded-xl border border-[#e4e9e2] bg-white p-3 sm:p-4">
        <div className="mb-2 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold">Versements récents</h2>
            <p className="mt-1 text-sm text-[#718176]">
              Les derniers dépôts de la promotion.
            </p>
          </div>
          <button
            className="min-h-10 rounded-xl px-3 text-sm font-semibold text-[#176b4a] hover:bg-[#edf8f0]"
            onClick={onShowCotisations}
            type="button"
          >
            Tout voir
          </button>
        </div>
        <CotisationList
          cotisations={cotisations.slice(0, 6)}
          currentUserId={currentUserId}
          members={members}
          onApproveCotisation={onApproveCotisation}
        />
      </section>
    </section>
  );
}
