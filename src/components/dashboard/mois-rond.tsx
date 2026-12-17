import type { MoisResume } from "@/components/dashboard/resume";
import { formatMoney, formatMonthLabel, MONTHLY_TARGET } from "@/components/dashboard/types";

const tones = {
  sombre: { track: "stroke-ardoise", paid: "stroke-miel", full: "fill-miel", check: "stroke-encre", pending: "stroke-miel-fonce", late: "fill-transparent" },
  clair: { track: "stroke-trait", paid: "stroke-encre", full: "fill-encre", check: "stroke-miel", pending: "stroke-miel", late: "fill-alerte" },
};

/** Un mois du carnet : le cercle se remplit (anneau sur fond sombre, disque sur fond clair), puis porte une coche une fois réglé. */
export default function MoisRond({
  mois,
  tone,
  className = "size-11",
}: {
  mois: MoisResume;
  tone: keyof typeof tones;
  className?: string;
}) {
  const colors = tones[tone];
  const full = mois.state === "regle";
  // Rayon choisi pour que la circonférence vaille 100 : les arcs sont des pourcentages.
  const paid = (mois.paid / MONTHLY_TARGET) * 100;
  const pending = Math.min(100 - paid, (mois.pending / MONTHLY_TARGET) * 100);
  // Un trait aussi large que le rayon dessine une part de disque.
  const shape = tone === "clair" ? { r: 6.25, strokeWidth: 12.5 } : { r: 15.915, strokeWidth: 3 };

  return (
    <svg aria-hidden="true" className={className} fill="none" viewBox="0 0 36 36">
      <circle
        className={`${full ? colors.full : mois.state === "retard" ? colors.late : ""} ${colors.track}`}
        cx="18"
        cy="18"
        r="15.915"
        strokeWidth={full ? 0 : tone === "clair" ? 2 : 3}
      />
      {full ? (
        <path className={`tracer ${colors.check}`} d="m11.5 18.5 4.5 4.5 8.5-9.5" pathLength="1" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.4" />
      ) : (
        <g transform="rotate(-90 18 18)">
          {paid > 0 && <circle className={`arc ${colors.paid}`} cx="18" cy="18" pathLength="100" strokeDasharray={`${paid} 100`} {...shape} />}
          {pending > 0 && <circle className={`arc ${colors.pending}`} cx="18" cy="18" pathLength="100" strokeDasharray={pending < 100 ? `${pending} 100` : undefined} strokeDashoffset={-paid} {...shape} />}
        </g>
      )}
    </svg>
  );
}

export function describeMonth(mois: MoisResume) {
  const label = formatMonthLabel(mois.month);
  if (mois.state === "futur" && mois.paid === 0) return `${label} : à venir`;
  const pending = mois.pending > 0 ? `, ${formatMoney(mois.pending)} à signer` : "";
  return `${label} : ${formatMoney(mois.paid)} sur ${formatMoney(MONTHLY_TARGET)}${pending}`;
}
