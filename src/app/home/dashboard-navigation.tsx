import type { DashboardTab } from "@/components/dashboard/types";

type Props = {
  activeTab: DashboardTab;
  tabs: { id: DashboardTab; label: string; count?: number }[];
  onChange: (tab: DashboardTab) => void;
};

export default function DashboardNavigation({ activeTab, tabs, onChange }: Props) {
  return (
    <nav aria-label="Navigation du tableau de bord" className="flex gap-2 overflow-x-auto pb-2">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          aria-current={activeTab === tab.id ? "page" : undefined}
          className={`min-h-11 shrink-0 rounded-xl px-4 text-sm font-semibold transition ${
            activeTab === tab.id
              ? "bg-[#176b4a] text-white shadow-sm"
              : "border border-[#e1e8e0] bg-white text-[#52665a] hover:border-[#b8cdbd]"
          }`}
          onClick={() => onChange(tab.id)}
          type="button"
        >
          {tab.label}
          {tab.count !== undefined && <span className="ml-2 opacity-70">{tab.count}</span>}
        </button>
      ))}
    </nav>
  );
}
