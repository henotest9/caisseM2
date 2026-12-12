import type { UserRole } from "@/lib/supabase/database.types";
import type { AdminUser } from "@/app/admin/admin-users";

type Props = {
  user: AdminUser;
  currentUserId: string | null;
  selectedRole: UserRole;
  saving: boolean;
  adminCount: number;
  roleOptions: { value: UserRole; label: string }[];
  onRoleChange: (role: UserRole) => void;
  onSave: () => void;
  onApprove: () => void;
};

export default function AdminUserRow(props: Props) {
  const { user } = props;
  const own = user.id === props.currentUserId;
  const date = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(
    new Date(`${user.created_at.slice(0, 10)}T12:00:00`),
  );
  return (
    <article className="flex flex-col gap-3 border-b border-[#eef0ed] px-4 py-4 last:border-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold">{user.name}</p>
        <p className="mt-1 break-all text-sm text-[#52665a]">{user.email}</p>
        <p className="mt-1 text-xs text-[#87948b]">Inscrit le {date}</p>
        <p className="mt-1 text-xs text-[#78837b]">{user.approuve ? "Approuvé" : "En attente"}</p>
        {own && <p className="mt-1 text-xs text-[#718176]">Votre propre rôle ne peut pas être modifié ici.</p>}
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
        <label className="sr-only" htmlFor={`role-${user.id}`}>Rôle de {user.name}</label>
        <select
          className="min-h-10 min-w-36 rounded-lg border border-[#dce5dc] bg-white px-3 text-sm disabled:bg-[#f4f6f1]"
          disabled={own}
          id={`role-${user.id}`}
          onChange={(event) => props.onRoleChange(event.target.value as UserRole)}
          value={props.selectedRole}
        >
          {props.roleOptions.map((option) => (
            <option
              key={option.value}
              disabled={user.role === "admin" && props.adminCount <= 1 && option.value !== "admin"}
              value={option.value}
            >
              {option.label}
            </option>
          ))}
        </select>
        <button
          className="min-h-10 rounded-lg bg-[#176b4a] px-3 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
          disabled={props.saving || props.selectedRole === user.role || own}
          onClick={props.onSave}
          type="button"
        >
          {props.saving ? "…" : "Enregistrer"}
        </button>
        {!user.approuve && (
          <button
            className="min-h-10 rounded-lg border border-[#dce5dc] px-3 text-sm font-medium text-[#176b4a] disabled:opacity-50"
            disabled={props.saving}
            onClick={props.onApprove}
            type="button"
          >
            Approuver
          </button>
        )}
      </div>
    </article>
  );
}
