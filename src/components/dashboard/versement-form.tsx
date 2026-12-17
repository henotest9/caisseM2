"use client";

import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import type { Resume } from "@/components/dashboard/resume";
import {
  capitalize,
  formatMoney,
  formatMonthName,
  formatMonthShort,
  formatNumber,
  getContributionMonth,
  getContributionMonthOptions,
  getCurrentMonthValue,
  getFirstContributionMonth,
  getTodayDateValue,
  USD_TO_CDF,
} from "@/components/dashboard/types";
import type { Cotisation, Currency } from "@/components/dashboard/types";
import { field, primaryButton } from "@/components/styles";
import { Dialog, ErrorMessage } from "@/components/ui";
import { supabase } from "@/lib/supabase/client";

type Props = {
  resumes: Resume[];
  currentUserId: string;
  /** Versement à modifier. Sans lui, le formulaire en crée un. */
  cotisation?: Cotisation;
  initialMemberId?: string;
  initialMonth?: string;
  onClose: () => void;
  onSaved: () => void;
};

export default function VersementForm({
  resumes,
  currentUserId,
  cotisation,
  initialMemberId = "",
  initialMonth,
  onClose,
  onSaved,
}: Props) {
  const firstMonth = getFirstContributionMonth();
  const recordedMonth = cotisation && getContributionMonth(cotisation);
  const [memberId, setMemberId] = useState(cotisation?.membre_id ?? initialMemberId);
  const [amount, setAmount] = useState(cotisation ? String(cotisation.montant) : "");
  const [currency, setCurrency] = useState<Currency>(cotisation?.devise ?? "CDF");
  const [depositDate, setDepositDate] = useState(() => cotisation?.date_depot ?? getTodayDateValue());
  const [month, setMonth] = useState(() =>
    recordedMonth
      ? recordedMonth < firstMonth ? firstMonth : recordedMonth
      : (initialMonth ?? getCurrentMonthValue()),
  );
  const [monthChanged, setMonthChanged] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const available = resumes.filter((resume) => resume.member.id !== currentUserId);
  const selected = resumes.find((resume) => resume.member.id === memberId);
  const remaining = selected?.months.find((item) => item.month === month)?.remaining;
  const numeric = Number(amount);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (!cotisation && !memberId) {
      setError("Choisis le membre qui a fait le versement.");
      return;
    }
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError("Saisis un montant supérieur à zéro.");
      return;
    }
    if (!depositDate || depositDate > getTodayDateValue()) {
      setError("Choisis une date de dépôt, au plus tard aujourd’hui.");
      return;
    }
    if (!month || month < firstMonth || month > getCurrentMonthValue()) {
      setError("Choisis un mois concerné compris dans la période autorisée.");
      return;
    }
    setSaving(true);
    try {
      const values = { montant: numeric, devise: currency, date_depot: depositDate };
      const { error: saveError } = cotisation
        ? await supabase
            .from("cotisations")
            .update(
              // Un ancien dépôt sans mois garde sa répartition automatique, sauf choix explicite.
              cotisation.mois_concerne !== null || monthChanged
                ? { ...values, mois_concerne: `${month}-01` }
                : values,
            )
            .eq("id", cotisation.id)
        : await supabase
            .from("cotisations")
            .insert({ ...values, membre_id: memberId, mois_concerne: `${month}-01` });
      if (saveError) throw new Error(saveError.message);
      onSaved();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Impossible d’enregistrer le versement.");
      setSaving(false);
    }
  }

  return (
    <Dialog onClose={onClose} title={cotisation ? "Modifier le versement" : "Nouveau versement"}>
      <p className="mt-1 pl-1 text-sm font-light text-gris">
        {cotisation
          ? `${selected?.member.nom ?? "Membre introuvable"}. Modifier les informations réinitialise les deux signatures.`
          : "Tu signes en l’enregistrant. Il comptera une fois signé aussi par le membre."}
      </p>
      <form className="mt-5 grid grid-cols-2 gap-x-3 gap-y-4" noValidate onSubmit={submit}>
        {!cotisation && (
          <Field className="col-span-2" label="Membre">
            <select data-autofocus={initialMemberId ? undefined : ""} className={field} onChange={(event) => setMemberId(event.target.value)} required value={memberId}>
              <option value="">
                {available.length === 0 ? "Aucun autre membre disponible" : "Choisir un membre"}
              </option>
              {available.map(({ member }) => (
                <option key={member.id} value={member.id}>{member.nom}</option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Montant">
          <input
            data-autofocus={initialMemberId || cotisation ? "" : undefined}
            className={field}
            inputMode="decimal"
            min="0.01"
            onChange={(event) => setAmount(event.target.value)}
            required
            step="0.01"
            type="number"
            value={amount}
          />
        </Field>
        <Field label="Devise">
          <select className={field} onChange={(event) => setCurrency(event.target.value as Currency)} value={currency}>
            <option value="CDF">CDF</option>
            <option value="USD">USD</option>
          </select>
        </Field>
        <Field label="Mois concerné">
          <select
            className={field}
            onChange={(event) => {
              setMonth(event.target.value);
              setMonthChanged(true);
            }}
            value={month}
          >
            {getContributionMonthOptions().map((value) => (
              <option key={value} value={value}>{formatMonthShort(value)} {value.slice(0, 4)}</option>
            ))}
          </select>
        </Field>
        <Field label="Date du dépôt">
          <input
            className={field}
            max={getTodayDateValue()}
            onChange={(event) => setDepositDate(event.target.value)}
            required
            type="date"
            value={depositDate}
          />
        </Field>
        <p aria-live="polite" className="col-span-2 pl-1 text-sm font-light text-gris empty:hidden">
          {currency === "USD"
            ? numeric > 0
              ? `${formatMoney(numeric, "USD")} = ${formatMoney(numeric * USD_TO_CDF)}, au taux de ${formatNumber(USD_TO_CDF)}.`
              : `Taux appliqué : 1 USD = ${formatMoney(USD_TO_CDF)}.`
            : !cotisation && remaining !== undefined
              ? remaining > 0
                ? `Reste pour ${formatMonthName(month)} : ${formatMoney(remaining)}.`
                : `${capitalize(formatMonthName(month))} est déjà réglé : l’excédent passera aux mois suivants.`
              : ""}
        </p>
        <div className="col-span-2 flex flex-col gap-3">
          {error && <ErrorMessage>{error}</ErrorMessage>}
          <button className={primaryButton} disabled={saving || (!cotisation && available.length === 0)} type="submit">
            {saving ? "Enregistrement…" : cotisation ? "Enregistrer les modifications" : "Signer et enregistrer"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function Field({ label, className = "", children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="pl-1 text-sm">{label}</span>
      {children}
    </label>
  );
}
