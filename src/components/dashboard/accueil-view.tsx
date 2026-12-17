import MoisRond, { describeMonth } from "@/components/dashboard/mois-rond";
import ProgressBar from "@/components/dashboard/progress-bar";
import { getCarnet } from "@/components/dashboard/resume";
import type { Resume } from "@/components/dashboard/resume";
import {
  capitalize,
  deMois,
  formatMoney,
  formatMonthLabel,
  formatMonthName,
  formatMonthShort,
  formatNumber,
  getCurrentMonthValue,
  MONTHLY_TARGET,
  toCdfCents,
} from "@/components/dashboard/types";
import type { Cotisation } from "@/components/dashboard/types";
import { roundButton } from "@/components/styles";
import { Icon, Initials } from "@/components/ui";

type Props = {
  resume: Resume;
  toSign: Cotisation[];
  fundTotal: number;
  onOpenAccount: () => void;
  onOpenVersement: (cotisation: Cotisation) => void;
  onShowVersements: () => void;
  onShowCotisations: () => void;
};

export default function AccueilView({
  resume,
  toSign,
  fundTotal,
  onOpenAccount,
  onOpenVersement,
  onShowVersements,
  onShowCotisations,
}: Props) {
  const current = resume.months[resume.months.length - 1];
  const name = resume.member.nom;
  const toSignTotal = toSign.reduce((sum, item) => sum + toCdfCents(item), 0) / 100;
  const openToSign = () =>
    toSign.length === 1 ? onOpenVersement(toSign[0]) : onShowVersements();

  return (
    <div className="flex flex-1 flex-col gap-2 pt-2 lg:pt-0">
      <section className="rounded-bloc bg-white lg:rounded-t-none">
        <div className="mx-auto max-w-6xl px-4 pt-5 pb-5 lg:pt-8 lg:pb-8">
          <header className="flex items-center gap-3 lg:hidden">
            <button aria-label="Ouvrir mon compte" className="rounded-full" onClick={onOpenAccount} type="button">
              <Initials className="size-14 bg-papier text-lg" name={name} />
            </button>
            <div className="min-w-0 flex-1">
              <p className="truncate text-lg">{name}</p>
              <p className="text-sm font-light text-gris">{capitalize(formatMonthLabel(current?.month ?? getCurrentMonthValue()))}</p>
            </div>
            {toSign.length > 0 && (
              <button
                aria-label={`${toSign.length} versement${toSign.length > 1 ? "s" : ""} à signer`}
                className={`${roundButton} relative bg-papier`}
                onClick={openToSign}
                type="button"
              >
                <Icon name="cloche" />
                <span className="absolute top-3.5 right-3.5 size-2 rounded-full bg-alerte-encre" />
              </button>
            )}
          </header>

          <div className="mt-6 grid gap-x-12 gap-y-5 lg:mt-0 lg:grid-cols-2 lg:items-end">
            <div>
              <h1 className="text-lg">
                {current?.remaining === 0
                  ? `Ta cotisation ${deMois(current.month)} est réglée`
                  : `Versé pour ${current ? formatMonthName(current.month) : "ce mois"}`}
              </h1>
              <p className="text-5xl leading-tight font-light tracking-tight whitespace-nowrap lg:text-7xl">
                {formatNumber(current?.paid ?? 0)}
                <span className="text-lg tracking-normal lg:text-2xl text-gris"> / {formatNumber(MONTHLY_TARGET)} CDF</span>
              </p>
              <div className="mt-3">
                <ProgressBar
                  label="Progression de ma cotisation ce mois-ci"
                  paid={current?.paid ?? 0}
                  pending={current?.pending ?? 0}
                  target={MONTHLY_TARGET}
                />
              </div>
              {current && current.remaining > 0 && (
                <p className="mt-3 text-sm text-gris">Reste {formatMoney(current.remaining)} ce mois-ci</p>
              )}
              {resume.late > 0 && (
                <p className="mt-3 text-sm text-alerte-encre">
                  {formatMoney(resume.late)} à régulariser sur les mois passés
                </p>
              )}
              {resume.advance > 0 && (
                <p className="mt-3 text-sm text-gris">{formatMoney(resume.advance)} d’avance</p>
              )}
            </div>
            <div className="flex gap-2">
              {toSign.length > 0 && (
                <Shortcut accent label="À signer" onClick={openToSign} value={formatNumber(toSignTotal)} />
              )}
              <Shortcut label="Total versé" onClick={onShowVersements} value={formatNumber(resume.total)} />
            </div>
          </div>
        </div>
      </section>

      <div className="flex-1 rounded-t-bloc bg-encre text-white">
        <div className="mx-auto max-w-6xl px-4 pt-6 pb-32 lg:pb-12">
          <h2 className="text-lg">Mon carnet</h2>
          <ul className="cascade mt-3 grid grid-cols-4 gap-2 lg:grid-cols-8">
            {getCarnet(resume).map((mois) => (
              <li className="flex flex-col items-center rounded-carte bg-nuit px-1 pt-3 pb-3" key={mois.month}>
                <span className="sr-only">{describeMonth(mois)}</span>
                <MoisRond className="size-10" mois={mois} tone="sombre" />
                <span aria-hidden="true" className="mt-2 text-sm">{formatMonthShort(mois.month)}</span>
                <span
                  aria-hidden="true"
                  className={`text-sm font-light ${mois.state === "retard" ? "text-alerte-clair" : "text-brume"}`}
                >
                  {mois.state === "futur" && mois.paid === 0 ? "À venir" : formatNumber(mois.paid)}
                </span>
              </li>
            ))}
          </ul>

          <section className="mt-3 flex flex-col gap-4 rounded-carte bg-nuit p-5 lg:flex-row lg:items-center lg:justify-between lg:p-7">
            <div>
              <h2 className="text-brume">Caisse de la promotion</h2>
              <p className="text-4xl font-light">
                {formatNumber(fundTotal)} <span className="text-base tracking-normal">CDF</span>
              </p>
            </div>
            <button className="min-h-12 rounded-full bg-white px-7 font-medium text-encre" onClick={onShowCotisations} type="button">
              Voir les cotisations de chacun
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}

function Shortcut({ label, value, accent = false, onClick }: { label: string; value: string; accent?: boolean; onClick: () => void }) {
  return (
    <button
      className={`flex min-h-20 min-w-0 flex-1 items-center justify-between gap-2 rounded-carte py-3 pr-3 pl-4 text-left ${accent ? "bg-miel" : "bg-papier"}`}
      onClick={onClick}
      type="button"
    >
      <span>
        <span className="block text-lg leading-snug">{value}</span>
        <span className="block text-sm">{label}</span>
      </span>
      <span className={`grid size-10 shrink-0 place-items-center rounded-full ${accent ? "bg-encre text-white" : "bg-white"}`}>
        <Icon name="suivant" />
      </span>
    </button>
  );
}
