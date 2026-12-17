import { getSignature } from "@/components/dashboard/resume";
import {
  formatDepositDate,
  formatMoney,
  formatMonthLabel,
  isCotisationApproved,
} from "@/components/dashboard/types";
import type { Cotisation } from "@/components/dashboard/types";
import { Icon } from "@/components/ui";

export default function VersementRow({
  cotisation,
  memberName,
  currentUserId,
  onOpen,
}: {
  cotisation: Cotisation;
  memberName?: string;
  currentUserId: string;
  onOpen: () => void;
}) {
  const amount = formatMoney(cotisation.montant, cotisation.devise);
  const date = formatDepositDate(cotisation.date_depot);
  const month = cotisation.mois_concerne
    ? `pour ${formatMonthLabel(cotisation.mois_concerne)}`
    : "mois non précisé";

  return (
    <li>
      <button
        className="flex min-h-18 w-full items-center gap-3 rounded-full bg-nuit py-3 pr-4 pl-6 text-left hover:bg-ardoise"
        onClick={onOpen}
        type="button"
      >
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap gap-x-3">
            {memberName && <span className="truncate">{memberName}</span>}
            <span className={memberName ? "font-light" : ""}>{amount}</span>
          </span>
          <span className="block truncate text-sm font-light text-brume">
            {date}, {month}
          </span>
        </span>
        {isCotisationApproved(cotisation) ? (
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-miel text-encre">
            <Icon name="check" />
            <span className="sr-only">Signé par les deux</span>
          </span>
        ) : getSignature(cotisation, currentUserId) ? (
          <span className="shrink-0 rounded-full bg-white px-5 py-2 text-sm font-medium text-encre">Signer</span>
        ) : (
          <span className="shrink-0 rounded-full border border-gravier px-4 py-2 text-sm">En attente</span>
        )}
      </button>
    </li>
  );
}
