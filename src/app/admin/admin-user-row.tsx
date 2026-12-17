import type { UserRole } from "@/lib/supabase/database.types";
import type { AdminUser } from "@/app/admin/admin-users";
import { Initials } from "@/components/ui";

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
  const roleChanged = props.selectedRole !== user.role;

  return (
    <li className="flex flex-col gap-4 rounded-carte bg-nuit p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <Initials className="size-14 bg-ardoise text-lg" name={user.name} />
        <div className="min-w-0">
          <p className="truncate">{user.name}</p>
          <p className="text-sm font-light break-all text-brume">{user.email}</p>
          <p className="text-sm font-light text-brume">
            Inscrit le {date}
            {own && ". Tu ne peux pas modifier ton propre rôle."}
          </p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:shrink-0 sm:justify-end">
        <select
          aria-label={`Rôle de ${user.name}`}
          className="h-12 min-w-44 grow rounded-full border border-gravier bg-encre px-4 text-base font-light disabled:opacity-60"
          disabled={own}
          onChange={(event) => props.onRoleChange(event.target.value as UserRole)}
          value={props.selectedRole}
        >
          {props.roleOptions.map((option) => (
            <option
              disabled={user.role === "admin" && props.adminCount <= 1 && option.value !== "admin"}
              key={option.value}
              value={option.value}
            >
              {option.label}
            </option>
          ))}
        </select>
        {roleChanged && !own && (
          <button
            className="min-h-12 grow rounded-full bg-white px-5 font-medium text-encre disabled:opacity-50"
            disabled={props.saving}
            onClick={props.onSave}
            type="button"
          >
            Enregistrer le rôle
          </button>
        )}
        {!user.approuve && (
          <button
            className="min-h-12 grow rounded-full bg-miel px-5 font-medium text-encre disabled:opacity-50"
            disabled={props.saving}
            onClick={props.onApprove}
            type="button"
          >
            Approuver
          </button>
        )}
      </div>
    </li>
  );
}
