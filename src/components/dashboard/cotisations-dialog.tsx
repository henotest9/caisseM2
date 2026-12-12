"use client";

import { useState } from "react";
import type { FormEvent, ReactNode } from "react";
import type { Database } from "@/lib/supabase/database.types";
import { supabase } from "@/lib/supabase/client";
import type { Cotisation, Currency, Member } from "@/components/dashboard/types";
import {
  getContributionMonth,
  getCurrentMonthValue,
  getFirstContributionMonth,
  getTodayDateValue,
} from "@/components/dashboard/types";

type DialogProps = {
  onClose: () => void;
  onSaved: () => Promise<void>;
};

export function CotisationDialog({
  members,
  currentUserId,
  onClose,
  onSaved,
}: DialogProps & { members: Member[]; currentUserId: string }) {
  const available = members.filter((member) => member.id !== currentUserId);
  const [memberId, setMemberId] = useState(available[0]?.id ?? "");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<Currency>("CDF");
  const [depositDate, setDepositDate] = useState(getTodayDateValue);
  const [month, setMonth] = useState(getCurrentMonthValue);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const firstMonth = getFirstContributionMonth();
  const latestMonth = getCurrentMonthValue();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError("Saisis un montant supérieur à zéro.");
      return;
    }
    if (!memberId) {
      setError("Ajoute d’abord les membres de la promotion.");
      return;
    }
    if (!depositDate) {
      setError("Choisis la date du dépôt.");
      return;
    }
    if (!month || month < firstMonth || month > latestMonth) {
      setError("Choisis un mois concerné compris dans la période du membre.");
      return;
    }
    setSaving(true);
    try {
      const values: Database["public"]["Tables"]["cotisations"]["Insert"] = {
        membre_id: memberId,
        montant: numeric,
        devise: currency,
        date_depot: depositDate,
        mois_concerne: `${month}-01`,
      };
      const { error: insertError } = await supabase.from("cotisations").insert(values);
      if (insertError) throw new Error(insertError.message);
      await onSaved();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Impossible d’enregistrer le versement.");
      setSaving(false);
    }
  }

  return (
    <DialogFrame title="Enregistrer un versement" titleId="new-cotisation-title" onClose={onClose}>
      <p className="mt-1 text-sm text-[#718176]">
        Le CP signe à l’enregistrement. Le membre devra approuver depuis son compte.
      </p>
      <form className="mt-5 space-y-4" onSubmit={submit}>
        <FieldSelect label="Membre" value={memberId} onChange={setMemberId}>
          {available.length === 0 && <option value="">Aucun autre membre disponible</option>}
          {available.map((member) => (
            <option key={member.id} value={member.id}>{member.nom}</option>
          ))}
        </FieldSelect>
        {available.length === 0 && (
          <p className="text-sm text-[#718176]">Un versement doit être enregistré pour un autre compte.</p>
        )}
        <div className="grid grid-cols-[1fr_0.85fr] gap-3">
          <FieldInput label="Montant" type="number" value={amount} onChange={setAmount} min="0.01" step="0.01" />
          <FieldInput label="Mois concerné" type="month" value={month} onChange={setMonth} min={firstMonth} max={latestMonth} />
          <FieldSelect label="Devise" value={currency} onChange={(value) => setCurrency(value as Currency)}>
            <option value="CDF">CDF</option>
            <option value="USD">USD</option>
          </FieldSelect>
        </div>
        <FieldInput label="Date du dépôt" type="date" value={depositDate} onChange={setDepositDate} max={getTodayDateValue()} />
        {currency === "USD" && (
          <p className="rounded-lg bg-[#f2f5f1] px-3 py-2 text-xs text-[#52665a]">Taux appliqué : 1 USD = 2 300 CDF.</p>
        )}
        {error && <ErrorMessage message={error} />}
        <SubmitButton saving={saving} disabled={available.length === 0} label="Enregistrer le versement" />
      </form>
    </DialogFrame>
  );
}

export function CotisationEditDialog({
  cotisation,
  member,
  onClose,
  onSaved,
}: DialogProps & { cotisation: Cotisation; member?: Member }) {
  const firstMonth = getFirstContributionMonth();
  const recordedMonth = getContributionMonth(cotisation);
  const initialMonth = recordedMonth < firstMonth ? firstMonth : recordedMonth;
  const [amount, setAmount] = useState(String(cotisation.montant));
  const [currency, setCurrency] = useState<Currency>(cotisation.devise);
  const [depositDate, setDepositDate] = useState(cotisation.date_depot);
  const [month, setMonth] = useState(initialMonth);
  const [monthChanged, setMonthChanged] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const numeric = Number(amount);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      setError("Saisis un montant supérieur à zéro.");
      return;
    }
    if (!depositDate) {
      setError("Choisis la date du dépôt.");
      return;
    }
    if (!month || month < firstMonth || month > getCurrentMonthValue()) {
      setError("Choisis un mois concerné compris dans la période autorisée.");
      return;
    }
    setSaving(true);
    try {
      const updates: Database["public"]["Tables"]["cotisations"]["Update"] = {
        montant: numeric,
        devise: currency,
        date_depot: depositDate,
      };
      if (cotisation.mois_concerne !== null || monthChanged) {
        updates.mois_concerne = `${month}-01`;
      }
      const { error: updateError } = await supabase
        .from("cotisations")
        .update(updates)
        .eq("id", cotisation.id);
      if (updateError) throw new Error(updateError.message);
      await onSaved();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Impossible de modifier le versement.");
      setSaving(false);
    }
  }

  return (
    <DialogFrame title="Modifier le versement" titleId="edit-cotisation-title" onClose={onClose}>
      <p className="mt-1 text-sm text-[#718176]">{member?.nom ?? "Membre introuvable"}</p>
      <p className="mt-1 text-xs text-[#718176]">Modifier les informations réinitialise les deux signatures.</p>
      <form className="mt-5 space-y-4" onSubmit={submit}>
        <FieldInput label="Montant" type="number" value={amount} onChange={setAmount} min="0.01" step="0.01" />
        <FieldSelect label="Devise" value={currency} onChange={(value) => setCurrency(value as Currency)}>
          <option value="CDF">CDF</option>
          <option value="USD">USD</option>
        </FieldSelect>
        <FieldInput
          label="Mois concerné"
          type="month"
          value={month}
          onChange={(value) => { setMonth(value); setMonthChanged(true); }}
          min={firstMonth}
          max={getCurrentMonthValue()}
        />
        <FieldInput label="Date du dépôt" type="date" value={depositDate} onChange={setDepositDate} max={getTodayDateValue()} />
        {currency === "USD" && (
          <p className="rounded-lg bg-[#f2f5f1] px-3 py-2 text-xs text-[#52665a]">Taux appliqué : 1 USD = 2 300 CDF.</p>
        )}
        {error && <ErrorMessage message={error} />}
        <SubmitButton saving={saving} label="Modifier le versement" />
      </form>
    </DialogFrame>
  );
}

function DialogFrame({
  title,
  titleId,
  onClose,
  children,
}: {
  title: string;
  titleId: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#10251d]/50 p-4">
      <section
        aria-labelledby={titleId}
        aria-modal="true"
        className="my-auto w-full max-w-lg rounded-[1.5rem] bg-white p-5 shadow-2xl sm:p-7"
        role="dialog"
      >
        <div className="flex items-start justify-between gap-3">
          <h2 id={titleId} className="text-xl font-semibold">{title}</h2>
          <button
            aria-label="Fermer"
            className="grid size-10 shrink-0 place-items-center rounded-xl text-xl text-[#718176]"
            onClick={onClose}
            type="button"
          >
            ×
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

function FieldInput({ label, type, value, onChange, min, max, step }: {
  label: string;
  type: "number" | "month" | "date";
  value: string;
  onChange: (value: string) => void;
  min?: string;
  max?: string;
  step?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium">{label}</span>
      <input
        className="min-h-12 w-full rounded-xl border border-[#dce5dc] px-4 text-base outline-none focus:border-[#30875f]"
        min={min}
        max={max}
        step={step}
        onChange={(event) => onChange(event.target.value)}
        required
        type={type}
        value={value}
      />
    </label>
  );
}

function FieldSelect({ label, value, onChange, children }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-medium">{label}</span>
      <select
        className="min-h-12 w-full rounded-xl border border-[#dce5dc] bg-white px-4 text-base outline-none focus:border-[#30875f]"
        onChange={(event) => onChange(event.target.value)}
        required
        value={value}
      >
        {children}
      </select>
    </label>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return (
    <p aria-live="polite" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
      {message}
    </p>
  );
}

function SubmitButton({
  saving,
  disabled = false,
  label,
}: {
  saving: boolean;
  disabled?: boolean;
  label: string;
}) {
  return (
    <button
      className="min-h-12 w-full rounded-xl bg-[#176b4a] px-5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
      disabled={saving || disabled}
      type="submit"
    >
      {saving ? "Enregistrement…" : label}
    </button>
  );
}
