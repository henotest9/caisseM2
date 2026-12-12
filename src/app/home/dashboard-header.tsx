import Link from "next/link";
import type { Profile } from "@/components/dashboard/types";
import { roleLabel } from "@/components/dashboard/types";

type Props = {
  profile: Profile | null;
  isLoading: boolean;
  isFetching: boolean;
  isSigningOut: boolean;
  onRefresh: () => void;
  onSignOut: () => void;
};

export default function DashboardHeader(props: Props) {
  return (
    <header className="mx-auto flex w-full max-w-7xl items-center justify-between gap-3">
      <Link href="/home" className="flex min-w-0 items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-[#176b4a] text-lg font-bold text-white">C</span>
        <span className="truncate text-sm font-bold tracking-tight sm:text-base">Caisse de promotion</span>
      </Link>
      <div className="flex shrink-0 items-center gap-2">
        {props.profile && (
          <span className="hidden text-right sm:block">
            <span className="block max-w-40 truncate text-sm font-semibold">{props.profile.name}</span>
            <span className="block text-xs text-[#718176]">{roleLabel(props.profile.role)}</span>
          </span>
        )}
        {props.profile?.role === "admin" && (
          <Link className="min-h-10 rounded-xl border border-[#dce5dc] bg-white px-3 py-2 text-xs font-semibold text-[#52665a] sm:px-4 sm:text-sm" href="/admin">
            Utilisateurs
          </Link>
        )}
        <button
          aria-label="Actualiser le tableau de bord"
          className="grid size-10 place-items-center rounded-xl border border-[#dce5dc] bg-white text-[#52665a] disabled:opacity-50"
          disabled={props.isFetching || props.isLoading}
          onClick={props.onRefresh}
          title="Actualiser"
          type="button"
        >
          <svg aria-hidden="true" className={`size-4 ${props.isFetching ? "animate-spin" : ""}`} fill="none" viewBox="0 0 24 24">
            <path d="M20 7v5h-5M4 17v-5h5m10-1a7 7 0 0 0-12-4L4 9m0 3a7 7 0 0 0 12 4l3-3" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
          </svg>
        </button>
        <button
          aria-label={props.isSigningOut ? "Déconnexion en cours" : "Déconnexion"}
          className="grid size-10 place-items-center rounded-xl border border-[#dce5dc] bg-white text-[#52665a] disabled:opacity-50"
          disabled={props.isSigningOut}
          onClick={props.onSignOut}
          title="Déconnexion"
          type="button"
        >
          {props.isSigningOut ? "…" : (
            <svg aria-hidden="true" className="size-4" fill="none" viewBox="0 0 24 24">
              <path d="M10 17l5-5-5-5m5 5H3m9-9h8v18h-8" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
            </svg>
          )}
        </button>
      </div>
    </header>
  );
}
