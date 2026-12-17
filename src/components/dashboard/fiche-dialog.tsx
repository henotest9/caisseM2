import type { ReactNode } from "react";
import { describeBalance, statutStyles } from "@/components/dashboard/cotisations-view";
import type { MoisResume, Resume } from "@/components/dashboard/resume";
import {
  capitalize,
  formatMoney,
  formatMonthLabel,
  formatMonthShort,
  formatNumber,
} from "@/components/dashboard/types";
import type { Cotisation } from "@/components/dashboard/types";
import VersementRow from "@/components/dashboard/versement-row";
import { Dialog, Icon, Initials } from "@/components/ui";

type Props = {
  resume: Resume;
  currentUserId: string;
  /** Confirmations et erreurs : le panneau recouvre celles de la page. */
  messages: ReactNode;
  onClose: () => void;
  onOpenVersement: (cotisation: Cotisation) => void;
  /** Absent pour les membres, et pour un responsable sur sa propre fiche. */
  onAddVersement?: (month: string) => void;
};

export default function FicheDialog({ resume, currentUserId, messages, onClose, onOpenVersement, onAddVersement }: Props) {
  const months = [...resume.months].reverse();
  const currentMonth = months[0]?.month;

  return (
    <Dialog
      action={
        onAddVersement && currentMonth ? (
          <button
            aria-label={`Enregistrer un versement pour ${resume.member.nom}`}
            className="grid size-11 shrink-0 place-items-center rounded-full bg-miel text-encre"
            onClick={() => onAddVersement(currentMonth)}
            type="button"
          >
            <Icon name="plus" />
          </button>
        ) : undefined
      }
      dark
      onClose={onClose}
      title="Fiche du membre"
    >
      <section className="mt-2 flex flex-col items-center rounded-carte bg-nuit px-4 pt-6 pb-5 text-center">
        <Initials className="size-20 bg-ardoise text-2xl" name={resume.member.nom} />
        <h3 className="mt-3 max-w-full text-lg break-words">{resume.member.nom}</h3>
        <p className="text-5xl leading-tight font-light tracking-tight">
          {formatNumber(resume.total)} <span className="text-lg tracking-normal">CDF</span>
        </p>
        <p className="text-sm font-light text-brume">versés au total</p>
        <p className="mt-4 flex flex-wrap justify-center gap-2 text-sm">
          <span className={`rounded-full px-4 py-2 ${resume.statut === "À jour" ? "bg-miel text-encre" : statutStyles[resume.statut]}`}>
            {resume.statut}
          </span>
          <span className="rounded-full border border-gravier px-4 py-2">{describeBalance(resume)}</span>
        </p>
      </section>

      <h3 className="sr-only">Mois par mois</h3>
      <ul className="mt-3 space-y-2">
        {months.map((mois) => (
          <MonthRow key={mois.month} mois={mois} onAdd={onAddVersement && (() => onAddVersement(mois.month))} />
        ))}
        {resume.advance > 0 && (
          <li className="flex items-center justify-between gap-3 rounded-full bg-nuit px-6 py-4">
            <span className="font-light">Avance sur les mois suivants</span>
            <span className="whitespace-nowrap">{formatMoney(resume.advance)}</span>
          </li>
        )}
      </ul>

      <h3 className="mt-7 text-lg">Versements</h3>
      {resume.cotisations.length === 0 ? (
        <p className="mt-3 rounded-carte bg-nuit px-5 py-8 text-center font-light text-brume">
          Aucun versement enregistré
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {resume.cotisations.map((item) => (
            <VersementRow
              cotisation={item}
              currentUserId={currentUserId}
              key={item.id}
              onOpen={() => onOpenVersement(item)}
            />
          ))}
        </ul>
      )}
      <div className="sticky bottom-3 flex flex-col items-center gap-2 text-encre">{messages}</div>
    </Dialog>
  );
}

function MonthRow({ mois, onAdd }: { mois: MoisResume; onAdd?: () => void }) {
  const label = formatMonthLabel(mois.month);
  const detail =
    mois.state === "regle"
      ? `${formatMoney(mois.paid)} versés`
      : mois.paid > 0
        ? `${formatNumber(mois.paid)} versés, reste ${formatNumber(mois.remaining)}`
        : `Reste ${formatMoney(mois.remaining)}`;

  return (
    <li className="flex items-center gap-3 rounded-full bg-nuit py-2 pr-4 pl-2">
      <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-full bg-encre text-sm font-light">
        {formatMonthShort(mois.month)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block">{capitalize(label)}</span>
        <span className={`block text-sm font-light ${mois.state === "retard" ? "text-alerte-clair" : "text-brume"}`}>{detail}</span>
        {mois.pending > 0 && <span className="block text-sm font-light text-miel">{formatMoney(mois.pending)} à signer</span>}
      </span>
      {mois.state === "regle" ? (
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-miel text-encre">
          <Icon name="check" />
          <span className="sr-only">Mois réglé</span>
        </span>
      ) : onAdd ? (
        <button
          aria-label={`Enregistrer un versement pour ${label}`}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-ardoise hover:bg-gravier"
          onClick={onAdd}
          type="button"
        >
          <Icon name="plus" />
        </button>
      ) : (
        <span aria-hidden="true" className="size-11 shrink-0 rounded-full border border-gravier" />
      )}
    </li>
  );
}
