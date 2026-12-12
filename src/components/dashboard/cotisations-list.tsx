"use client";

import { useState } from "react";
import type { Cotisation, Member } from "@/components/dashboard/types";
import {
  formatDepositDate,
  formatMonthLabel,
  formatMoney,
  formatRecordedAt,
  isCotisationApproved,
  USD_TO_CDF,
} from "@/components/dashboard/types";

type CotisationListProps = {
  cotisations: Cotisation[];
  members: Member[];
  currentUserId: string;
  onApproveCotisation: (cotisationId: string) => Promise<void>;
  onEditCotisation?: (cotisation: Cotisation) => void;
};

export default function CotisationList(props: CotisationListProps) {
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [detailsCotisation, setDetailsCotisation] = useState<Cotisation | null>(null);
  const names = new Map(props.members.map((member) => [member.id, member.nom]));

  async function approve(id: string) {
    setApprovingId(id);
    try {
      await props.onApproveCotisation(id);
    } finally {
      setApprovingId(null);
    }
  }

  if (props.cotisations.length === 0) {
    return (
      <p className="rounded-xl bg-[#f6f8f5] px-4 py-8 text-center text-sm text-[#718176]">
        Aucun versement enregistré pour le moment.
      </p>
    );
  }

  return (
    <>
      <div className="space-y-2 md:hidden">
        {props.cotisations.map((cotisation) => (
          <article key={cotisation.id} className="rounded-xl border border-[#edf0ec] p-3">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">
                  {names.get(cotisation.membre_id) ?? "Membre introuvable"}
                </p>
                <div className="mt-1 flex items-center gap-1.5">
                  <Approval
                    cotisation={cotisation}
                    currentUserId={props.currentUserId}
                    isApproving={approvingId === cotisation.id}
                    names={names}
                    onApprove={() => void approve(cotisation.id)}
                  />
                  <DetailsButton onClick={() => setDetailsCotisation(cotisation)} />
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                <Amount cotisation={cotisation} />
                {props.onEditCotisation && (
                  <EditButton cotisation={cotisation} onEdit={props.onEditCotisation} />
                )}
              </div>
            </div>
          </article>
        ))}
      </div>

      <div className="hidden overflow-x-auto md:block">
        <table className={`w-full table-fixed border-collapse text-left text-sm ${props.onEditCotisation ? "min-w-[900px]" : "min-w-[760px]"}`}>
          <colgroup>
            {props.onEditCotisation ? (
              <>
                <col className="w-[20%]" />
                <col className="w-[13%]" />
                <col className="w-[16%]" />
                <col className="w-[17%]" />
                <col className="w-[20%]" />
                <col className="w-[14%]" />
              </>
            ) : (
              <>
                <col className="w-[22%]" />
                <col className="w-[14%]" />
                <col className="w-[18%]" />
                <col className="w-[18%]" />
                <col className="w-[28%]" />
              </>
            )}
          </colgroup>
          <thead>
            <tr className="border-b border-[#edf0ec] text-xs uppercase tracking-wide text-[#87948b]">
              <th className="border-r border-[#e4e9e2] px-3 py-3">Membre</th>
              <th className="border-r border-[#e4e9e2] px-3 py-3 text-right">Montant</th>
              <th className="border-r border-[#e4e9e2] px-3 py-3">Mois concerné</th>
              <th className="border-r border-[#e4e9e2] px-3 py-3">Date du dépôt</th>
              <th className="border-r border-[#e4e9e2] px-3 py-3 text-center">Détails / approbation</th>
              {props.onEditCotisation && <th className="px-3 py-3 text-center">Modifier</th>}
            </tr>
          </thead>
          <tbody>
            {props.cotisations.map((cotisation) => (
              <tr key={cotisation.id} className="border-b border-[#e4e9e2] last:border-0">
                <td className="break-words border-r border-[#edf0ec] px-3 py-3 font-medium">
                  {names.get(cotisation.membre_id) ?? "Membre introuvable"}
                </td>
                <td className="border-r border-[#edf0ec] px-3 py-3 text-[#176b4a]"><Amount cotisation={cotisation} /></td>
                <td className="whitespace-nowrap border-r border-[#edf0ec] px-3 py-3 text-xs text-[#718176]">
                  {cotisation.mois_concerne ? formatMonthLabel(cotisation.mois_concerne) : "Non précisé"}
                </td>
                <td className="whitespace-nowrap border-r border-[#edf0ec] px-3 py-3 text-xs text-[#718176]">
                  {formatDepositDate(cotisation.date_depot)}
                </td>
                <td className="border-r border-[#edf0ec] px-3 py-3">
                  <div className="flex items-center justify-center gap-2">
                    <Approval
                      cotisation={cotisation}
                      currentUserId={props.currentUserId}
                      isApproving={approvingId === cotisation.id}
                      names={names}
                      onApprove={() => void approve(cotisation.id)}
                    />
                    <DetailsButton onClick={() => setDetailsCotisation(cotisation)} />
                  </div>
                </td>
                {props.onEditCotisation && (
                  <td className="px-3 py-3 text-center">
                    <EditButton cotisation={cotisation} onEdit={props.onEditCotisation} />
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {detailsCotisation && (
        <CotisationDetailsDialog
          cotisation={detailsCotisation}
          memberName={names.get(detailsCotisation.membre_id) ?? "Membre introuvable"}
          recorderName={names.get(detailsCotisation.enregistre_par) ?? "Membre introuvable"}
          modifierName={names.get(detailsCotisation.modifie_par ?? "") ?? "Membre introuvable"}
          onClose={() => setDetailsCotisation(null)}
        />
      )}
    </>
  );
}

function DetailsButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      aria-label="Afficher les détails du versement"
      className="grid size-8 place-items-center rounded-lg text-[#52665a] hover:bg-[#f2f5f1]"
      onClick={onClick}
      title="Détails du versement"
      type="button"
    >
      <svg aria-hidden="true" className="size-5" fill="currentColor" viewBox="0 0 24 24">
        <circle cx="12" cy="5" r="1.8" />
        <circle cx="12" cy="12" r="1.8" />
        <circle cx="12" cy="19" r="1.8" />
      </svg>
    </button>
  );
}

function CotisationDetailsDialog({
  cotisation,
  memberName,
  recorderName,
  modifierName,
  onClose,
}: {
  cotisation: Cotisation;
  memberName: string;
  recorderName: string;
  modifierName: string;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#10251d]/50 p-4">
      <section
        aria-labelledby="cotisation-details-title"
        aria-modal="true"
        className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl"
        role="dialog"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="cotisation-details-title" className="text-lg font-semibold">Détails du versement</h2>
            <p className="mt-1 text-sm text-[#718176]">{memberName}</p>
          </div>
          <button
            aria-label="Fermer"
            className="grid size-9 place-items-center rounded-lg text-xl text-[#52665a] hover:bg-[#f2f5f1]"
            onClick={onClose}
            type="button"
          >
            ×
          </button>
        </div>
        <dl className="mt-4 space-y-3 text-sm">
          <Detail label="Déposé le" value={formatDepositDate(cotisation.date_depot)} />
          <Detail
            label="Mois concerné"
            value={cotisation.mois_concerne ? formatMonthLabel(cotisation.mois_concerne) : "Non précisé"}
          />
          <Detail label="Saisi par" value={recorderName} />
          <Detail label="Date d’enregistrement" value={formatRecordedAt(cotisation.enregistre_le)} />
          {cotisation.modifie_le && (
            <>
              <Detail label="Modifié par" value={modifierName} />
              <Detail label="Date de modification" value={formatRecordedAt(cotisation.modifie_le)} />
            </>
          )}
        </dl>
      </section>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-[#87948b]">{label}</dt>
      <dd className="mt-0.5 font-medium text-[#52665a]">{value}</dd>
    </div>
  );
}

function Approval({ cotisation, currentUserId, isApproving, names, onApprove }: {
  cotisation: Cotisation; currentUserId: string; isApproving: boolean;
  names: Map<string, string>; onApprove: () => void;
}) {
  const recorderName = names.get(cotisation.enregistre_par) ?? "Responsable";
  const memberName = names.get(cotisation.membre_id) ?? "Membre";
  const approved = isCotisationApproved(cotisation);
  const canRecorder = currentUserId === cotisation.enregistre_par && cotisation.enregistre_approuve_le === null;
  const canMember = currentUserId === cotisation.membre_id && cotisation.membre_approuve_le === null;
  const recorderStatus = cotisation.enregistre_approuve_le
    ? `Signé par ${recorderName} · ${formatRecordedAt(cotisation.enregistre_approuve_le)}`
    : "En attente de la signature du responsable";
  const memberStatus = cotisation.membre_approuve_le
    ? `Approuvé par ${memberName} · ${formatRecordedAt(cotisation.membre_approuve_le)}`
    : "En attente de l’approbation du membre";
  const actionLabel = canRecorder ? "Signer comme responsable" : "Approuver son versement";

  return (
    <div className="flex items-center gap-1.5">
      <ApprovalStatus signed={cotisation.enregistre_approuve_le !== null} label={recorderStatus} />
      <ApprovalStatus signed={cotisation.membre_approuve_le !== null} label={memberStatus} />
      {approved ? (
        <span className="sr-only">Les deux comptes ont approuvé</span>
      ) : (canRecorder || canMember) && (
        <button
          aria-label={isApproving ? "Signature en cours" : actionLabel}
          className="grid size-7 place-items-center rounded-full bg-[#176b4a] text-white disabled:opacity-60"
          disabled={isApproving}
          onClick={onApprove}
          title={actionLabel}
          type="button"
        >
          {isApproving ? (
            <span aria-hidden="true" className="text-xs">…</span>
          ) : (
            <svg aria-hidden="true" className="size-4" fill="none" viewBox="0 0 24 24">
              <path d="m5 12 4 4L19 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
            </svg>
          )}
        </button>
      )}
    </div>
  );
}

function ApprovalStatus({ signed, label }: { signed: boolean; label: string }) {
  return (
    <span
      aria-label={label}
      className={`grid size-7 place-items-center rounded-full ${signed ? "bg-[#e6f3e9] text-[#176b4a]" : "bg-[#edf0ec] text-[#87948b]"}`}
      role="img"
      title={label}
    >
      {signed ? (
        <svg aria-hidden="true" className="size-4" fill="none" viewBox="0 0 24 24">
          <path d="m5 12 4 4L19 6" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" />
        </svg>
      ) : (
        <svg aria-hidden="true" className="size-4" fill="none" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.8" />
          <path d="M12 8v4l2.5 1.5" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
        </svg>
      )}
    </span>
  );
}

function Amount({ cotisation }: { cotisation: Cotisation }) {
  const amountInCdf = cotisation.montant * (cotisation.devise === "USD" ? USD_TO_CDF : 1);
  return (
    <span className="block text-right font-semibold">
      {formatMoney(cotisation.montant, cotisation.devise)}
      {cotisation.devise === "USD" && (
        <span className="mt-1 block text-xs font-normal text-[#718176]">≈ {formatMoney(amountInCdf)}</span>
      )}
    </span>
  );
}

function EditButton({ cotisation, onEdit }: { cotisation: Cotisation; onEdit: (item: Cotisation) => void }) {
  return (
    <button
      className="min-h-8 rounded-lg border border-[#dce5dc] px-2.5 text-xs font-semibold text-[#52665a]"
      onClick={() => onEdit(cotisation)}
      type="button"
    >
      Modifier
    </button>
  );
}
