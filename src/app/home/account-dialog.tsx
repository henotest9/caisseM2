import Link from "next/link";
import { roleLabel } from "@/components/dashboard/types";
import type { Profile } from "@/components/dashboard/types";
import { Dialog, Icon } from "@/components/ui";

const row = "flex min-h-14 w-full items-center gap-3 rounded-full bg-papier px-5 text-left disabled:opacity-50";

export default function AccountDialog({
  profile,
  isSigningOut,
  onRefresh,
  onSignOut,
  onClose,
}: {
  profile: Profile;
  isSigningOut: boolean;
  onRefresh: () => void;
  onSignOut: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog onClose={onClose} title={profile.name}>
      <p className="pl-1 font-light text-gris">{roleLabel(profile.role)}</p>
      <div className="mt-5 space-y-2">
        <button className={row} onClick={onRefresh} type="button">
          <Icon name="actualiser" />
          Actualiser les données
        </button>
        {profile.role === "admin" && (
          <Link className={row} href="/admin">
            <Icon name="cotisations" />
            Gérer les utilisateurs
          </Link>
        )}
        <button className={row} disabled={isSigningOut} onClick={onSignOut} type="button">
          <Icon name="sortir" />
          {isSigningOut ? "Déconnexion…" : "Se déconnecter"}
        </button>
      </div>
    </Dialog>
  );
}
