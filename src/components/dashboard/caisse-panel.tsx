import { useState } from "react";
import {
  formatMoney,
  formatMonthLabel,
  getContributionMonth,
  getContributionMonthOptions,
  getFirstContributionMonth,
  getMemberProgress,
  getMonthIndex,
  toCdfCents,
} from "@/components/dashboard/types";
import type { Cotisation, Member } from "@/components/dashboard/types";

export default function CaissePanel({
  cotisations,
  members,
  onShowCotisations,
}: {
  cotisations: Cotisation[];
  members: Member[];
  onShowCotisations: () => void;
}) {
  const months = getContributionMonthOptions();
  const [selectedMonth, setSelectedMonth] = useState(
    () => months[months.length - 1] ?? "",
  );
  const selectedMonthTotal =
    cotisations
      .filter(
        (cotisation) => getContributionMonth(cotisation) === selectedMonth,
      )
      .reduce((total, cotisation) => total + toCdfCents(cotisation), 0) / 100;
  const progressForMonth = members
    .filter(() => getFirstContributionMonth() <= selectedMonth)
    .map((member) =>
      getMemberProgress(member, cotisations, getMonthIndex(selectedMonth)),
    );
  const amountCovered = progressForMonth.reduce(
    (total, progress) => total + progress.currentPaid,
    0,
  );
  const amountRemaining = progressForMonth.reduce(
    (total, progress) => total + progress.currentRemaining,
    0,
  );
  const totalCollected =
    cotisations.reduce(
      (total, cotisation) => total + toCdfCents(cotisation),
      0,
    ) / 100;
  const summaryRows = [
    {
      label: "Total encaissé",
      value: formatMoney(totalCollected),
      highlight: false,
      className: "border-b border-[#edf0ec] sm:border-r",
    },
    {
      label: "Versements du mois",
      value: formatMoney(selectedMonthTotal),
      highlight: false,
      className: "border-b border-[#edf0ec] sm:border-r-0",
    },
    {
      label: "Couvert du mois",
      value: formatMoney(amountCovered),
      highlight: false,
      className: "border-b border-[#edf0ec] sm:border-b-0 sm:border-r",
    },
    {
      label: "Reste à cotiser",
      value: formatMoney(amountRemaining),
      highlight: true,
      className: "border-b-0",
    },
  ];

  return (
    <section className="space-y-3 rounded-xl border border-[#e4e9e2] bg-white p-3 sm:p-4">
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <h2 className="text-base font-semibold tracking-tight">
          Caisse générale
        </h2>
        <label className="block sm:min-w-52">
          <span className="sr-only">Choisir le mois concerné</span>
          <select
            className="min-h-9 w-full rounded-lg border border-[#dce5dc] bg-white px-3 text-sm outline-none focus:border-[#30875f]"
            onChange={(event) => setSelectedMonth(event.target.value)}
            value={selectedMonth}
          >
            {months.map((month) => (
              <option key={month} value={month}>
                {formatMonthLabel(month)}
              </option>
            ))}
          </select>
        </label>
      </header>

      <dl className="grid grid-cols-1 overflow-hidden rounded-lg border border-[#edf0ec] sm:grid-cols-2">
        {summaryRows.map((row) => (
          <CaisseSummaryRow
            key={row.label}
            className={row.className}
            highlight={row.highlight}
            label={row.label}
            value={row.value}
          />
        ))}
      </dl>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
     
        <button
          className="min-h-9 shrink-0 rounded-lg border border-[#dce5dc] px-3 text-xs font-semibold text-[#52665a] transition hover:border-[#b8cdbd]"
          onClick={onShowCotisations}
          type="button"
        >
          Voir les versements
        </button>
      </div>
    </section>
  );
}

function CaisseSummaryRow({
  className,
  label,
  value,
  highlight = false,
}: {
  className: string;
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={`flex items-center justify-between gap-3 px-3 py-2.5 ${className} ${
        highlight ? "bg-[#edf8f0]" : "bg-white"
      }`}
    >
      <dt className="text-xs text-[#718176]">{label}</dt>
      <dd className="text-sm font-semibold text-[#176b4a]">{value}</dd>
    </div>
  );
}