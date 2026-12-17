import type { Vue } from "@/components/dashboard/types";
import { Icon } from "@/components/ui";

const items: { id: Vue; label: string }[] = [
  { id: "accueil", label: "Accueil" },
  { id: "versements", label: "Versements" },
  { id: "cotisations", label: "Cotisations" },
];

type Props = { vue: Vue; onChange: (vue: Vue) => void };

/** Téléphone : seul l’onglet actif montre son nom. */
export function BottomNavigation({ vue, onChange }: Props) {
  return (
    <nav aria-label="Navigation principale" className="flex gap-1 rounded-full bg-ardoise p-1">
      {items.map((item) => {
        const active = item.id === vue;
        return (
          <button
            aria-current={active ? "page" : undefined}
            className={`flex h-14 items-center rounded-full px-4.5 ${
              active ? "bg-encre font-medium text-miel" : "text-white"
            }`}
            key={item.id}
            onClick={() => onChange(item.id)}
            type="button"
          >
            <Icon name={item.id} />
            <span
              className={`grid transition-[grid-template-columns,opacity] duration-200 ease-out ${
                active ? "grid-cols-[1fr]" : "grid-cols-[0fr] opacity-0"
              }`}
            >
              <span className="overflow-hidden whitespace-nowrap"><span className="px-2">{item.label}</span></span>
            </span>
          </button>
        );
      })}
    </nav>
  );
}

export function TopNavigation({ vue, onChange }: Props) {
  return (
    <nav aria-label="Navigation principale" className="flex rounded-full bg-papier p-1">
      {items.map((item) => (
        <button
          aria-current={item.id === vue ? "page" : undefined}
          className={`min-h-12 rounded-full px-5 ${item.id === vue ? "bg-encre text-miel" : "text-gris hover:text-encre"}`}
          key={item.id}
          onClick={() => onChange(item.id)}
          type="button"
        >
          {item.label}
        </button>
      ))}
    </nav>
  );
}
