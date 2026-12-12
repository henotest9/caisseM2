"use client";

import { useState } from "react";
import type { Cotisation, Member } from "@/components/dashboard/types";
import {
  formatMonthLabel,
  formatMoney,
  getContributionMonth,
  getContributionMonthOptions,
  getCurrentMonthValue,
  getFirstContributionMonth,
  getMemberProgress,
  getMonthIndex,
  isCotisationApproved,
  MONTHLY_TARGET,
  toCdfCents,
} from "@/components/dashboard/types";
import CotisationList from "@/components/dashboard/cotisations-list";
import {
  CotisationDialog,
  CotisationEditDialog,
} from "@/components/dashboard/cotisations-dialog";

type CotisationsPanelProps = {
  cotisations: Cotisation[];
  currentUserId: string;
  members: Member[];
  isStaff: boolean;
  onAddCotisation: () => void;
  onApproveCotisation: (cotisationId: string) => Promise<void>;
  onSaved: () => Promise<void>;
};

export default function CotisationsPanel(props: CotisationsPanelProps) {
  const { cotisations, currentUserId, members, isStaff } = props;
  const [editing, setEditing] = useState<Cotisation | null>(null);
  const [monthFilter, setMonthFilter] = useState("");
  const months = Array.from(
    new Set([
      ...getContributionMonthOptions(),
      ...cotisations.map(getContributionMonth),
    ]),
  ).sort((left, right) => right.localeCompare(left));
  const filtered = monthFilter
    ? cotisations.filter((item) => getContributionMonth(item) === monthFilter)
    : cotisations;
  const approved = cotisations.filter(isCotisationApproved);
  const filteredApproved = filtered.filter(isCotisationApproved);
  const allMonths = monthFilter === "";
  const progressMonth = monthFilter || getCurrentMonthValue();
  const progressIndex = getMonthIndex(progressMonth);
  const eligible = getFirstContributionMonth() <= progressMonth ? members : [];
  const progressMembers = allMonths ? members : eligible;
  const progress = progressMembers.map((member) =>
    getMemberProgress(member, approved, progressIndex),
  );
  const expectedMonths = Math.max(
    0,
    progressIndex - getMonthIndex(getFirstContributionMonth()) + 1,
  );
  const target = allMonths
    ? members.length * expectedMonths * MONTHLY_TARGET
    : eligible.length * MONTHLY_TARGET;
  const remaining = progress.reduce(
    (total, item) =>
      total + (allMonths ? item.totalRemaining : item.currentRemaining),
    0,
  );
  const covered = allMonths
    ? target - remaining
    : progress.reduce((total, item) => total + item.currentPaid, 0);
  const total = filteredApproved.reduce(
    (sum, item) => sum + toCdfCents(item),
    0,
  ) / 100;

  return (
    <section className="mt-5 rounded-2xl border border-[#e4e9e2] bg-white p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">
            Cotisations de la promotion
          </h1>
          <p className="mt-1 text-sm text-[#718176]">
            {isStaff
              ? "Versements et reste à cotiser par mois."
              : "Consultation seule : seuls les admins et le CP peuvent enregistrer ou modifier un versement."}
          </p>
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <label>
            <span className="sr-only">Filtrer les cotisations par mois</span>
            <select
              className="min-h-10 w-full rounded-xl border border-[#dce5dc] bg-white px-3 text-sm outline-none focus:border-[#30875f] sm:w-48"
              onChange={(event) => setMonthFilter(event.target.value)}
              value={monthFilter}
            >
              <option value="">Tous les mois</option>
              {months.map((month) => (
                <option key={month} value={month}>
                  {formatMonthLabel(month)}
                </option>
              ))}
            </select>
          </label>
          {isStaff && (
            <button
              className="min-h-10 rounded-xl bg-[#176b4a] px-4 text-sm font-semibold text-white hover:bg-[#12583d]"
              onClick={props.onAddCotisation}
              type="button"
            >
              Ajouter un versement
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-1.5 sm:gap-2">
        <Summary label="Versements approuvés" value={formatMoney(total)} />
        <Summary
          label={allMonths ? "Couvert / prévu" : `Couvert en ${formatMonthLabel(progressMonth)}`}
          value={`${formatMoney(covered)} / ${formatMoney(target)}`}
        />
        <Summary
          label={allMonths ? "Reste à cotiser" : `Reste en ${formatMonthLabel(progressMonth)}`}
          value={formatMoney(remaining)}
        />
      </div>

      <div className="mt-4">
        <CotisationList
          cotisations={filtered}
          currentUserId={currentUserId}
          members={members}
          onApproveCotisation={props.onApproveCotisation}
          onEditCotisation={isStaff ? setEditing : undefined}
        />
      </div>

      {editing && (
        <CotisationEditDialog
          cotisation={editing}
          member={members.find((item) => item.id === editing.membre_id)}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await props.onSaved();
          }}
        />
      )}
    </section>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <article className="min-w-0 rounded-xl bg-[#f6f8f5] px-2 py-2.5 sm:px-3">
      <p className="text-[10px] leading-tight text-[#718176] sm:text-xs">{label}</p>
      <p className="mt-1 break-words text-[11px] font-semibold leading-tight text-[#176b4a] sm:text-sm">
        {value}
      </p>
    </article>
  );
}

export { CotisationDialog };
export { default as CotisationList } from "@/components/dashboard/cotisations-list";
