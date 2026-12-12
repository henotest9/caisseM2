"use client";

import {
  startTransition,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import DashboardHeader from "@/app/home/dashboard-header";
import DashboardNavigation from "@/app/home/dashboard-navigation";
import { loadDashboardData } from "@/app/home/dashboard-data";
import { useRouter } from "next/navigation";
import CotisationsPanel, {
  CotisationDialog,
} from "@/components/dashboard/cotisations-panel";
import MembersPanel from "@/components/dashboard/members-panel";
import OverviewPanel from "@/components/dashboard/overview-panel";
import {
  getMemberProgress,
  isCotisationApproved,
} from "@/components/dashboard/types";
import type {
  Cotisation,
  DashboardTab,
  Member,
  MemberProgress,
} from "@/components/dashboard/types";
import { supabase } from "@/lib/supabase/client";

const EMPTY_MEMBERS: Member[] = [];
const EMPTY_COTISATIONS: Cotisation[] = [];

export default function Dashboard() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [currentMonth, setCurrentMonth] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [pageError, setPageError] = useState("");
  const [notice, setNotice] = useState("");
  const [memberSearch, setMemberSearch] = useState("");
  const [cotisationDialogOpen, setCotisationDialogOpen] = useState(false);
  const unapprovedRedirectStarted = useRef(false);

  const authQuery = useQuery({
    queryKey: ["auth", "user"],
    queryFn: async () => {
      const { data, error } = await supabase.auth.getUser();
      if (error) throw new Error(error.message);
      return data.user;
    },
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: false,
    retry: false,
  });
  const authUser = authQuery.data;
  const dashboardQuery = useQuery({
    queryKey: ["dashboard", authUser?.id],
    queryFn: () => {
      if (!authUser) throw new Error("Utilisateur non authentifié.");
      return loadDashboardData(authUser.id);
    },
    enabled: Boolean(authUser?.id) && !authQuery.isFetching,
  });
  const dashboardData = dashboardQuery.data;
  const profile = dashboardData?.profile ?? null;
  const members = dashboardData?.members ?? EMPTY_MEMBERS;
  const cotisations = dashboardData?.cotisations ?? EMPTY_COTISATIONS;
  const approvedCotisations = useMemo(
    () => cotisations.filter(isCotisationApproved),
    [cotisations],
  );
  const isLoading =
    authQuery.isPending ||
    authQuery.isFetching ||
    (!authUser && !authQuery.error) ||
    currentMonth === null ||
    (Boolean(authUser) && dashboardQuery.isPending) ||
    (Boolean(profile && !profile.approuve && !pageError));
  const queryError = authQuery.error ?? dashboardQuery.error;
  const displayedError =
    pageError ||
    (queryError instanceof Error ? queryError.message : "");

  const isStaff = profile?.role === "admin" || profile?.role === "cp";

  useEffect(() => {
    const today = new Date();
    startTransition(() => {
      setCurrentMonth(today.getFullYear() * 12 + today.getMonth());
    });
  }, []);

  const progressByMember = useMemo(() => {
    const progress = new Map<string, MemberProgress>();
    if (currentMonth === null) return progress;

    for (const member of members) {
      progress.set(
        member.id,
        getMemberProgress(member, approvedCotisations, currentMonth),
      );
    }
    return progress;
  }, [approvedCotisations, currentMonth, members]);

  const memberContributionThisMonth =
    (profile && progressByMember.get(profile.id)?.currentPaid) ?? 0;

  const filteredMembers = useMemo(() => {
    const query = memberSearch.trim().toLocaleLowerCase("fr");
    if (!query) return members;
    return members.filter((member) =>
      member.nom.toLocaleLowerCase("fr").includes(query),
    );
  }, [memberSearch, members]);

  useEffect(() => {
    if (
      !authQuery.isPending &&
      !authQuery.isFetching &&
      !authQuery.error &&
      !authUser &&
      !unapprovedRedirectStarted.current
    ) {
      router.replace("/auth");
    }
  }, [
    authQuery.error,
    authQuery.isFetching,
    authQuery.isPending,
    authUser,
    router,
  ]);

  useEffect(() => {
    if (
      !profile ||
      profile.approuve ||
      unapprovedRedirectStarted.current
    ) {
      return;
    }

    unapprovedRedirectStarted.current = true;
    async function redirectUnapprovedUser() {
      const { error } = await supabase.auth.signOut({ scope: "local" });
      if (error) {
        setPageError(error.message);
        return;
      }

      queryClient.setQueryData(["auth", "user"], null);
      queryClient.removeQueries({ queryKey: ["dashboard"] });
      router.replace("/attente");
    }

    void redirectUnapprovedUser();
  }, [profile, queryClient, router]);

  async function handleSignOut() {
    setIsSigningOut(true);
    setPageError("");

    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw new Error(error.message);
      queryClient.setQueryData(["auth", "user"], null);
      queryClient.removeQueries({ queryKey: ["dashboard"] });
      router.replace("/auth");
    } catch (error) {
      setPageError(
        error instanceof Error ? error.message : "La déconnexion a échoué.",
      );
    } finally {
      setIsSigningOut(false);
    }
  }

  async function refreshDashboard() {
    setPageError("");
    if (!authUser) return;
    await queryClient.invalidateQueries({
      queryKey: ["dashboard", authUser.id],
    });
  }

  async function approveCotisation(cotisationId: string) {
    setPageError("");
    setNotice("");

    try {
      const { error } = await supabase.rpc("approuver_cotisation", {
        p_cotisation_id: cotisationId,
      });

      if (error) throw new Error(error.message);
      setNotice("Signature enregistrée.");
      await refreshDashboard();
    } catch (error) {
      setPageError(
        error instanceof Error
          ? error.message
          : "Impossible d’approuver ce versement.",
      );
    }
  }

  const tabs: { id: DashboardTab; label: string; count?: number }[] = [
    { id: "overview", label: "Vue d’ensemble" },
    ...(isStaff
      ? [{ id: "members" as const, label: "Membres", count: members.length }]
      : []),
    { id: "cotisations", label: "Cotisations", count: cotisations.length },
  ];

  return (
    <main className="min-h-dvh bg-[#f4f6f1] px-4 py-5 text-[#172a21] sm:px-7 sm:py-8">
      <DashboardHeader
        isFetching={dashboardQuery.isFetching}
        isLoading={isLoading}
        isSigningOut={isSigningOut}
        onRefresh={() => void refreshDashboard()}
        onSignOut={() => void handleSignOut()}
        profile={profile}
      />

      <div className="mx-auto mt-7 w-full max-w-7xl">
        <DashboardNavigation
          activeTab={activeTab}
          onChange={setActiveTab}
          tabs={tabs}
        />

        {displayedError && (
          <p
            aria-live="polite"
            className="mt-4 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700"
            role="alert"
          >
            {displayedError}
          </p>
        )}
        {notice && (
          <p
            aria-live="polite"
            className="mt-4 rounded-xl border border-[#d4eadb] bg-[#edf8f0] px-4 py-3 text-sm text-[#176b4a]"
            role="status"
          >
            {notice}
          </p>
        )}

        {isLoading ? (
          <section className="mt-6 rounded-[1.5rem] border border-[#e4e9e2] bg-white p-8 text-sm text-[#68796e]">
            Chargement des membres et des cotisations…
          </section>
        ) : (
          <>
            {activeTab === "overview" && (
              <OverviewPanel
                cotisations={cotisations}
                approvedCotisations={approvedCotisations}
                currentUserId={profile?.id ?? ""}
                isStaff={isStaff}
                memberContributionThisMonth={memberContributionThisMonth}
                members={members}
                onAddCotisation={() => setCotisationDialogOpen(true)}
                onApproveCotisation={approveCotisation}
                onShowCotisations={() => setActiveTab("cotisations")}
                profile={profile}
                progressByMember={progressByMember}
              />
            )}
            {activeTab === "members" && (
              <MembersPanel
                members={filteredMembers}
                onSearchChange={setMemberSearch}
                search={memberSearch}
              />
            )}
            {activeTab === "cotisations" && (
              <CotisationsPanel
                cotisations={cotisations}
                currentUserId={profile?.id ?? ""}
                isStaff={isStaff}
                members={members}
                onAddCotisation={() => setCotisationDialogOpen(true)}
                onApproveCotisation={approveCotisation}
                onSaved={async () => {
                  setNotice(
                    "Versement modifié. Ses signatures ont été réinitialisées si ses informations ont changé.",
                  );
                  refreshDashboard();
                }}
              />
            )}
          </>
        )}
      </div>

      {cotisationDialogOpen && isStaff && (
        <CotisationDialog
          members={members}
          currentUserId={profile?.id ?? ""}
          onClose={() => setCotisationDialogOpen(false)}
          onSaved={async () => {
            setCotisationDialogOpen(false);
            setNotice("Versement enregistré.");
            await refreshDashboard();
          }}
        />
      )}
    </main>
  );
}
