import { useState } from "react";
import type { ReactNode } from "react";
import { getSignature } from "@/components/dashboard/resume";
import {
  capitalize,
  formatMoney,
  formatMonthLabel,
  formatNumber,
  getContributionMonth,
  isCotisationApproved,
  toCdfCents,
} from "@/components/dashboard/types";
import type { Cotisation } from "@/components/dashboard/types";
import VersementRow from "@/components/dashboard/versement-row";

type Props = {
  cotisations: Cotisation[];
  names: Map<string, string>;
  currentUserId: string;
  isStaff: boolean;
  accountButton: ReactNode;
  onOpenVersement: (cotisation: Cotisation) => void;
};

/** Les responsables voient toute la promotion, un membre voit ses versements. */
export default function VersementsView({
  cotisations,
  names,
  currentUserId,
  isStaff,
  accountButton,
  onOpenVersement,
}: Props) {
  const [month, setMonth] = useState("");
  const months = Array.from(new Set(cotisations.map(getContributionMonth))).sort(
    (left, right) => right.localeCompare(left),
  );
  // Après une modification, le mois choisi peut ne plus exister.
  const activeMonth = months.includes(month) ? month : "";
  const visible = activeMonth
    ? cotisations.filter((item) => getContributionMonth(item) === activeMonth)
    : cotisations;
  const toSign = visible.filter((item) => getSignature(item, currentUserId));
  const others = visible.filter((item) => !getSignature(item, currentUserId));
  const signed = sumCdf(visible.filter(isCotisationApproved));
  const waiting = sumCdf(visible.filter((item) => !isCotisationApproved(item)));

  const list = (items: Cotisation[]) => (
    <ul className="cascade mt-3 grid grid-cols-1 gap-2 lg:grid-cols-2">
      {items.map((item) => (
        <VersementRow
          cotisation={item}
          currentUserId={currentUserId}
          key={item.id}
          memberName={isStaff ? (names.get(item.membre_id) ?? "Membre introuvable") : undefined}
          onOpen={() => onOpenVersement(item)}
        />
      ))}
    </ul>
  );

  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto grid w-full max-w-6xl grid-cols-[3.5rem_1fr_3.5rem] items-center px-4 py-5 lg:block lg:py-8">
        <h1 className="col-start-2 text-center text-lg lg:text-left lg:text-2xl lg:font-light">
          {isStaff ? "Versements" : "Mes versements"}
        </h1>
        <div className="lg:hidden">{accountButton}</div>
      </header>
      <div className={`flex-1 rounded-t-bloc bg-encre text-white lg:pb-12 ${isStaff ? "pb-52" : "pb-32"}`}>
        <div className="mx-auto max-w-6xl px-4 pt-4 lg:pt-8">
          <section className="rounded-carte bg-nuit p-5 lg:p-7">
            <h2 className="text-brume">
              {activeMonth ? `Versé pour ${formatMonthLabel(activeMonth)}` : "Versé au total"}
            </h2>
            <p className="text-5xl leading-tight font-light tracking-tight">
              {formatNumber(signed)} <span className="text-lg tracking-normal">CDF</span>
            </p>
            <p className="mt-3 flex justify-between gap-3">
              <span className="font-light text-brume">En attente de signature</span>
              <span>{formatMoney(waiting)}</span>
            </p>
          </section>

          {toSign.length > 0 && (
            <section className="mt-6">
              <h2 className="text-lg">À signer par toi</h2>
              {list(toSign)}
            </section>
          )}

          <section className="mt-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg">Historique</h2>
              {months.length > 1 && (
                <select
                  aria-label="Filtrer par mois concerné"
                  className="h-11 rounded-full border border-gravier bg-encre px-4 text-base font-light"
                  onChange={(event) => setMonth(event.target.value)}
                  value={activeMonth}
                >
                  <option value="">Tous les mois</option>
                  {months.map((value) => (
                    <option key={value} value={value}>
                      {capitalize(formatMonthLabel(value))}
                    </option>
                  ))}
                </select>
              )}
            </div>
            {others.length > 0 ? (
              list(others)
            ) : (
              <p className="mt-3 rounded-carte bg-nuit px-5 py-8 text-center font-light text-brume">
                {cotisations.length === 0
                  ? "Aucun versement pour le moment. Ils apparaîtront ici dès leur enregistrement par le CP."
                  : "Aucun autre versement"}
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function sumCdf(cotisations: Cotisation[]) {
  return cotisations.reduce((sum, item) => sum + toCdfCents(item), 0) / 100;
}
