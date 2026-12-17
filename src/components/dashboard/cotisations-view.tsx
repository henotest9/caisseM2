import type { ReactNode } from "react";
import CotisationsTable from "@/components/dashboard/cotisations-table";
import ProgressBar from "@/components/dashboard/progress-bar";
import { getMonthTotals } from "@/components/dashboard/resume";
import type { Resume, Statut } from "@/components/dashboard/resume";
import { deMois, formatMoney, formatNumber } from "@/components/dashboard/types";
import { Icon, Initials } from "@/components/ui";

export type Filtre = "tous" | "retard" | "signer" | "jour";

const filtres: { id: Filtre; label: string; test: (resume: Resume) => boolean }[] = [
  { id: "tous", label: "Tous", test: () => true },
  { id: "retard", label: "À régulariser", test: (resume) => resume.late > 0 },
  { id: "signer", label: "À signer", test: (resume) => resume.pending > 0 },
  { id: "jour", label: "À jour", test: (resume) => resume.remaining === 0 },
];

export const statutStyles: Record<Statut, string> = {
  "À régulariser": "bg-alerte text-alerte-encre",
  "À signer": "bg-miel text-encre",
  "En cours": "bg-papier text-encre",
  "À jour": "bg-encre text-miel",
};

type Props = {
  resumes: Resume[];
  currentMonth: string;
  currentUserId: string;
  fundTotal: number;
  filtre: Filtre;
  search: string;
  accountButton: ReactNode;
  onFiltreChange: (filtre: Filtre) => void;
  onSearchChange: (search: string) => void;
  onOpenMember: (memberId: string) => void;
  /** Absent pour les membres : ils consultent seulement. */
  onAddVersement?: (memberId: string, month: string) => void;
};

export default function CotisationsView(props: Props) {
  const { resumes, currentMonth, fundTotal, search } = props;
  const { covered, pending, target } = getMonthTotals(resumes, currentMonth);
  const query = normalize(search.trim());
  const active = filtres.find((item) => item.id === props.filtre) ?? filtres[0];
  const visible = resumes.filter(
    (resume) => active.test(resume) && normalize(resume.member.nom).includes(query),
  );

  return (
    <div className={`flex-1 lg:pb-12 ${props.onAddVersement ? "pb-52" : "pb-32"}`}>
      <header className="grid grid-cols-[3.5rem_1fr_3.5rem] items-center px-4 pt-5 pb-4 lg:hidden">
        <div className="col-start-2 text-center">
          <h1 className="text-lg">Cotisations</h1>
          <p className="text-sm font-light text-gris">{formatMoney(fundTotal)} en caisse</p>
        </div>
        {props.accountButton}
      </header>

      <section className="hidden rounded-b-bloc bg-white lg:block">
        <div className="mx-auto flex max-w-6xl items-end gap-12 px-4 pt-8 pb-8">
          <div className="flex-[2]">
            <h1 className="text-2xl">Les cotisations {deMois(currentMonth)}</h1>
            <p className="mb-3 flex flex-wrap items-baseline gap-x-3">
              <span className="text-7xl leading-tight font-light tracking-tight">{formatNumber(covered)}</span>
              <span className="text-lg">CDF signés sur {formatNumber(target)}</span>
            </p>
            <ProgressBar label="Part du mois déjà couverte" paid={covered} pending={pending} target={target} />
          </div>
          <dl className="grid flex-1 grid-cols-2 gap-2">
            <Figure label="En caisse" value={fundTotal} />
            <Figure accent label="À signer ce mois-ci" value={pending} />
          </dl>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 lg:pt-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <label className="flex h-14 items-center gap-3 rounded-full bg-white px-5 focus-within:outline focus-within:outline-gris/60 lg:order-2 lg:w-80">
            <Icon name="recherche" />
            <input
              aria-label="Rechercher un membre"
              className="h-full min-w-0 flex-1 bg-transparent font-light outline-none! placeholder:text-gris"
              onChange={(event) => props.onSearchChange(event.target.value)}
              placeholder="Rechercher un membre"
              type="search"
              value={search}
            />
          </label>
          <div
            aria-label="Filtrer les membres"
            className="flex gap-1 overflow-x-auto rounded-full bg-white p-1"
            role="group"
          >
            {filtres.map((item) => (
              <button
                aria-pressed={item.id === active.id}
                className={`min-h-12 shrink-0 grow rounded-full px-3 text-sm whitespace-nowrap lg:px-4 ${item.id === "signer" ? "max-lg:hidden" : ""} ${
                  item.id === active.id ? "bg-encre text-miel" : "text-gris hover:bg-papier"
                }`}
                key={item.id}
                onClick={() => props.onFiltreChange(item.id)}
                type="button"
              >
                {item.label} {resumes.filter(item.test).length}
              </button>
            ))}
          </div>
        </div>

        {visible.length === 0 ? (
          <p className="mt-3 rounded-carte bg-white px-5 py-10 text-center font-light text-gris">
            {resumes.length === 0
              ? "Aucun membre approuvé pour le moment"
              : "Aucun membre ne correspond. Change le nom ou le filtre."}
          </p>
        ) : (
          <>
            <ul className="cascade mt-3 space-y-2 lg:hidden">
              {visible.map((resume) => (
                <MemberCard key={resume.member.id} onOpen={() => props.onOpenMember(resume.member.id)} resume={resume} />
              ))}
            </ul>
            <div className="mt-4 hidden lg:block">
              <CotisationsTable
                currentMonth={currentMonth}
                currentUserId={props.currentUserId}
                onAddVersement={props.onAddVersement}
                onOpenMember={props.onOpenMember}
                resumes={visible}
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function MemberCard({ resume, onOpen }: { resume: Resume; onOpen: () => void }) {
  const { settled, months } = resume;
  return (
    <li>
      <button className="w-full rounded-carte bg-white p-4 text-left" onClick={onOpen} type="button">
        <span className="flex items-center gap-3">
          <Initials
            className="size-14 bg-papier text-lg"
            name={resume.member.nom}
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate">{resume.member.nom}</span>
            <span className="block text-2xl leading-snug font-light whitespace-nowrap">
              {formatNumber(resume.total)} <span className="text-sm">CDF</span>
            </span>
          </span>
          <span className={`shrink-0 self-start rounded-full px-3 py-2 text-sm leading-none ${statutStyles[resume.statut]}`}>
            {resume.statut}
          </span>
        </span>
        <span className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="rounded-full bg-papier px-3 py-2">{describeBalance(resume)}</span>
          <span className="font-light text-gris">
            {settled} mois réglé{settled > 1 ? "s" : ""} sur {months.length}
          </span>
        </span>
      </button>
    </li>
  );
}

export function describeBalance(resume: Resume) {
  if (resume.remaining > 0) return `Reste ${formatMoney(resume.remaining)}`;
  if (resume.advance > 0) return `${formatMoney(resume.advance)} d’avance`;
  return "Rien à payer";
}

function Figure({ label, value, accent = false }: { label: string; value: number; accent?: boolean }) {
  return (
    <div className={`rounded-carte px-5 py-4 ${accent ? "bg-miel" : "bg-papier"}`}>
      <dt className={`text-sm ${accent ? "" : "text-gris"}`}>{label}</dt>
      <dd className="mt-1 text-2xl font-light whitespace-nowrap">
        {formatNumber(value)} <span className="text-sm">CDF</span>
      </dd>
    </div>
  );
}

function normalize(value: string) {
  return value.toLocaleLowerCase("fr").normalize("NFD").replace(/\p{Diacritic}/gu, "");
}
