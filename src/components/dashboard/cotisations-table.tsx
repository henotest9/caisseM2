import MoisRond, { describeMonth } from "@/components/dashboard/mois-rond";
import { getCarnet } from "@/components/dashboard/resume";
import type { MoisResume, Resume } from "@/components/dashboard/resume";
import { formatMoney, formatMonthShort, formatNumber, MONTHLY_TARGET } from "@/components/dashboard/types";

type Props = {
  resumes: Resume[];
  currentMonth: string;
  currentUserId: string;
  onOpenMember: (memberId: string) => void;
  onAddVersement?: (memberId: string, month: string) => void;
};

export default function CotisationsTable({
  resumes,
  currentMonth,
  currentUserId,
  onOpenMember,
  onAddVersement,
}: Props) {
  const months = getCarnet(resumes[0]).map((item) => item.month);

  return (
    <>
      <div className="overflow-x-auto rounded-carte bg-white px-6 py-2">
        <table className="w-full min-w-[56rem] border-separate border-spacing-0 text-center">
          <thead>
            <tr className="text-sm [&>th]:border-b [&>th]:border-papier [&>th]:py-3 [&>th]:font-normal">
              <th className="text-left" scope="col">Membre</th>
              {months.map((month) => (
                <th
                  className={`w-[7.5%] ${month === currentMonth ? "bg-papier/50" : month > currentMonth ? "font-light text-gris" : ""}`}
                  key={month}
                  scope="col"
                >
                  {formatMonthShort(month)}
                </th>
              ))}
              <th className="text-right" scope="col">Total versé</th>
              <th className="text-right" scope="col">Reste à ce jour</th>
            </tr>
          </thead>
          <tbody className="cascade [&>tr:last-child>*]:border-0">
            {resumes.map((resume) => (
              <tr className="[&>*]:border-b [&>*]:border-papier" key={resume.member.id}>
                <th className="py-2 pr-3 text-left font-normal" scope="row">
                  <button
                    className="min-h-11 text-left underline-offset-4 hover:underline"
                    onClick={() => onOpenMember(resume.member.id)}
                    type="button"
                  >
                    {resume.member.nom}
                    <span className={`block text-sm font-light ${resume.late > 0 ? "text-alerte-encre" : "text-gris"}`}>
                      {describeState(resume)}
                    </span>
                  </button>
                </th>
                {getCarnet(resume).map((mois) => (
                  <td className={`px-1 py-2 ${mois.month === currentMonth ? "bg-papier/50" : ""}`} key={mois.month}>
                    <MonthCell
                      memberName={resume.member.nom}
                      mois={mois}
                      onAdd={
                        onAddVersement &&
                        resume.member.id !== currentUserId &&
                        mois.month <= currentMonth &&
                        mois.state !== "regle"
                          ? () => onAddVersement(resume.member.id, mois.month)
                          : undefined
                      }
                    />
                  </td>
                ))}
                <td className="pl-3 text-right text-lg font-light whitespace-nowrap tabular-nums">{formatMoney(resume.total)}</td>
                <td className="pl-3 text-right font-light whitespace-nowrap tabular-nums">
                  {resume.remaining > 0 ? formatMoney(resume.remaining) : "À jour"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 text-sm font-light text-gris">
        <p>
          {onAddVersement && "Clique sur un mois non réglé pour enregistrer un versement. "}
          Chaque cercle se remplit jusqu’à {formatMoney(MONTHLY_TARGET)}, la cotisation du mois.
        </p>
        <ul className="flex gap-5">
          <Legend className="bg-encre" label="Payé" />
          <Legend className="bg-[conic-gradient(var(--color-encre)_50%,var(--color-trait)_50%)]" label="En partie" />
          <Legend className="bg-miel" label="À signer" />
          <Legend className="bg-alerte" label="À régulariser" />
        </ul>
      </div>
    </>
  );
}

function MonthCell({ mois, memberName, onAdd }: { mois: MoisResume; memberName: string; onAdd?: () => void }) {
  const label = `${memberName}, ${describeMonth(mois)}`;
  const showAmount = mois.state !== "futur" || mois.paid > 0;
  const content = (
    <>
      <MoisRond className="size-10" mois={mois} tone="clair" />
      <span
        aria-hidden="true"
        className={`h-4 text-xs whitespace-nowrap ${mois.state === "regle" ? "font-light text-gris" : mois.state === "retard" ? "text-alerte-encre" : ""}`}
      >
        {showAmount && <>{formatNumber(mois.paid)}<span className="max-xl:hidden"> CDF</span></>}
      </span>
    </>
  );
  return onAdd ? (
    <button
      aria-label={`${label}. Enregistrer un versement`}
      className="mx-auto flex flex-col items-center gap-1 rounded-2xl px-1 py-1 hover:bg-papier"
      onClick={onAdd}
      title={label}
      type="button"
    >
      {content}
    </button>
  ) : (
    <span className="mx-auto flex flex-col items-center gap-1 px-1 py-1" title={label}>
      {content}
      <span className="sr-only">{label}</span>
    </span>
  );
}

function Legend({ className, label }: { className: string; label: string }) {
  return (
    <li className="flex items-center gap-2">
      <span className={`size-4 rounded-full ${className}`} />
      {label}
    </li>
  );
}

function describeState(resume: Resume) {
  if (resume.late > 0) return `${formatMoney(resume.late)} à régulariser`;
  if (resume.pending > 0) return "Signature attendue";
  if (resume.remaining > 0) return "Mois en cours";
  if (resume.advance > 0) return `${formatMoney(resume.advance)} d’avance`;
  return "Tout est réglé";
}
