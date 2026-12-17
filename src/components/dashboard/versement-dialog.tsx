"use client";

import { useState } from "react";
import { getSignature } from "@/components/dashboard/resume";
import {
  capitalize,
  formatDepositDate,
  formatMoney,
  formatMonthLabel,
  formatRecordedAt,
  toCdfCents,
} from "@/components/dashboard/types";
import type { Cotisation } from "@/components/dashboard/types";
import { primaryButton, quietButton } from "@/components/styles";
import { Dialog, ErrorMessage } from "@/components/ui";

type Props = {
  cotisation: Cotisation;
  names: Map<string, string>;
  currentUserId: string;
  onClose: () => void;
  /** Rejette avec un message lisible si la signature échoue. */
  onSign: () => Promise<void>;
  onEdit?: () => void;
};

/** Détail d’un versement, avec la signature et la modification quand elles sont possibles. */
export default function VersementDialog({ cotisation, names, currentUserId, onClose, onSign, onEdit }: Props) {
  const [signing, setSigning] = useState(false);
  const [error, setError] = useState("");
  const nameOf = (id: string | null) => names.get(id ?? "") ?? "Membre introuvable";
  const signature = getSignature(cotisation, currentUserId);
  const amount = formatMoney(cotisation.montant, cotisation.devise);
  const recorder = nameOf(cotisation.enregistre_par);

  async function sign() {
    setError("");
    setSigning(true);
    try {
      await onSign();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Impossible d’approuver ce versement.");
      setSigning(false);
    }
  }

  return (
    <Dialog
      onClose={onClose}
      title={signature === "membre" ? `As-tu bien remis ${amount} ?` : signature ? `As-tu bien reçu ${amount} ?` : amount}
    >
      <dl className="mt-5 grid grid-cols-2 gap-x-3 gap-y-4 rounded-carte bg-papier p-5">
        <Detail label="Membre" value={nameOf(cotisation.membre_id)} />
        <Detail
          label="Mois concerné"
          value={cotisation.mois_concerne ? capitalize(formatMonthLabel(cotisation.mois_concerne)) : "Non précisé"}
        />
        <Detail label="Date du dépôt" value={formatDepositDate(cotisation.date_depot)} />
        {cotisation.devise === "USD" && <Detail label="Valeur en CDF" value={formatMoney(toCdfCents(cotisation) / 100)} />}
        <Detail label="Enregistré par" value={`${recorder}, ${formatRecordedAt(cotisation.enregistre_le)}`} />
        <Detail
          label="Signature du responsable"
          value={cotisation.enregistre_approuve_le ? formatRecordedAt(cotisation.enregistre_approuve_le) : "En attente"}
        />
        <Detail
          label="Signature du membre"
          value={cotisation.membre_approuve_le ? formatRecordedAt(cotisation.membre_approuve_le) : "En attente"}
        />
        {cotisation.modifie_le && (
          <Detail label="Modifié par" value={`${nameOf(cotisation.modifie_par)}, ${formatRecordedAt(cotisation.modifie_le)}`} />
        )}
      </dl>
      {signature === "membre" && (
        <p className="mt-4 px-1 text-sm font-light text-gris">
          Si un détail est faux, ne signe pas et demande à {recorder} de le corriger.
        </p>
      )}
      <div className="mt-5 flex flex-col gap-2">
        {error && <ErrorMessage>{error}</ErrorMessage>}
        {signature && (
          <button className={primaryButton} disabled={signing} onClick={() => void sign()} type="button">
            {signing ? "Signature…" : "Signer le versement"}
          </button>
        )}
        {onEdit && (
          <button className={`${quietButton} border border-trait`} disabled={signing} onClick={onEdit} type="button">
            Modifier le versement
          </button>
        )}
      </div>
    </Dialog>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm font-light text-gris">{label}</dt>
      <dd className="break-words">{value}</dd>
    </div>
  );
}
