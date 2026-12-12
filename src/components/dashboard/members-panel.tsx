import type { Member } from "@/components/dashboard/types";

type MembersPanelProps = {
  members: Member[];
  search: string;
  onSearchChange: (search: string) => void;
};

export default function MembersPanel({
  members,
  search,
  onSearchChange,
}: MembersPanelProps) {
  return (
    <section className="mt-5 rounded-2xl border border-[#e4e9e2] bg-white p-4 sm:p-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Membres</h1>
        </div>
        <input
          className="min-h-10 w-full rounded-xl border border-[#dce5dc] px-3 text-sm outline-none focus:border-[#30875f] focus:ring-4 focus:ring-[#30875f]/10 sm:max-w-xs"
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Rechercher un membre"
          type="search"
          value={search}
        />
      </div>

      <div className="mt-4 divide-y divide-[#edf0ec]">
        {members.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#718176]">
            Aucun membre ne correspond à cette recherche.
          </p>
        ) : (
          members.map((member) => (
            <p
              key={member.id}
              className="py-3 text-sm font-medium text-[#172a21]"
            >
              {member.nom}
            </p>
          ))
        )}
      </div>
    </section>
  );
}
