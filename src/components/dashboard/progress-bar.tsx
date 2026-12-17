/** Plein : signé. Hachures : en attente de signature. */
export default function ProgressBar({ paid, pending, target, label }: {
  paid: number;
  pending: number;
  target: number;
  label: string;
}) {
  const paidPercent = target > 0 ? Math.min(100, (paid / target) * 100) : 0;
  const pendingPercent = target > 0 ? Math.min(100 - paidPercent, (pending / target) * 100) : 0;
  return (
    <div
      aria-label={label}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={Math.round(paidPercent)}
      className="flex h-4 overflow-hidden rounded-full bg-trait"
      role="progressbar"
    >
      <div className="remplir bg-encre" style={{ width: `${paidPercent}%` }} />
      <div className="remplir hachures" style={{ width: `${pendingPercent}%` }} />
    </div>
  );
}
