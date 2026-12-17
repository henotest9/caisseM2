"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import AccountDialog from "@/app/home/account-dialog";
import { loadDashboardData } from "@/app/home/dashboard-data";
import { BottomNavigation, TopNavigation } from "@/app/home/dashboard-navigation";
import AccueilView from "@/components/dashboard/accueil-view";
import CotisationsView from "@/components/dashboard/cotisations-view";
import type { Filtre } from "@/components/dashboard/cotisations-view";
import FicheDialog from "@/components/dashboard/fiche-dialog";
import { getSignature, resumerMembres } from "@/components/dashboard/resume";
import {
  getCurrentMonthValue,
  getMonthIndex,
  roleLabel,
} from "@/components/dashboard/types";
import type { Cotisation, Member, Vue } from "@/components/dashboard/types";
import VersementDialog from "@/components/dashboard/versement-dialog";
import VersementForm from "@/components/dashboard/versement-form";
import VersementsView from "@/components/dashboard/versements-view";
import { primaryButton } from "@/components/styles";
import { Icon, Initials, Presence } from "@/components/ui";
import { supabase } from "@/lib/supabase/client";

const EMPTY_MEMBERS: Member[] = [];
const EMPTY_COTISATIONS: Cotisation[] = [];
const NOTICE_DURATION = 6000;

type OpenDialog =
  | { type: "compte" }
  | { type: "versement"; id: string }
  | { type: "modifier"; id: string }
  | { type: "nouveau"; memberId?: string; month?: string };

export default function Dashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [pageError, setPageError] = useState("");
  const [notice, setNotice] = useState("");
  const [filtre, setFiltre] = useState<Filtre>("tous");
  const [search, setSearch] = useState("");
  const unapprovedRedirectStarted = useRef(false);
  const ficheOpenedHere = useRef(false);

  const authQuery = useQuery({
    queryKey: ["auth", "user"],
    queryFn: async () => {
      const { data, error } = await supabase.auth.getUser();
      // Sans session, on renvoie vers la connexion plutôt que d’afficher une erreur.
      if (error?.name === "AuthSessionMissingError") return null;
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
  const isLoading =
    authQuery.isPending ||
    authQuery.isFetching ||
    (!authUser && !authQuery.error) ||
    (Boolean(authUser) && dashboardQuery.isPending) ||
    Boolean(profile && !profile.approuve && !pageError);
  const queryError = authQuery.error ?? dashboardQuery.error;
  const displayedError =
    pageError || (queryError instanceof Error ? queryError.message : "");
  const isStaff = profile?.role === "admin" || profile?.role === "cp";

  const resumes = useMemo(
    () =>
      resumerMembres(members, cotisations, getMonthIndex(getCurrentMonthValue())),
    [cotisations, members],
  );
  const names = useMemo(
    () => new Map(members.map((member) => [member.id, member.nom])),
    [members],
  );

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), NOTICE_DURATION);
    return () => clearTimeout(timer);
  }, [notice]);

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
      // Next.js garde l’état de cette page : on l’efface pour le compte suivant.
      setDialog(null);
      setNotice("");
      setFiltre("tous");
      setSearch("");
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

  async function signVersement(cotisationId: string) {
    const { error } = await supabase.rpc("approuver_cotisation", {
      p_cotisation_id: cotisationId,
    });
    if (error) throw new Error(error.message);
    setDialog(null);
    setNotice("Versement signé");
    await refreshDashboard();
  }

  // L’écran affiché vit dans l’adresse : le bouton retour et le rechargement le conservent.
  function navigate(vue: Vue) {
    window.history.pushState(null, "", `/home?vue=${vue}`);
    window.scrollTo(0, 0);
    setPageError("");
    setNotice("");
  }

  function openFiche(memberId: string) {
    const params = new URLSearchParams({ vue: "cotisations", membre: memberId });
    window.history.pushState(null, "", `/home?${params}`);
    ficheOpenedHere.current = true;
    setPageError("");
    setNotice("");
  }

  // Fermer revient en arrière, pour que le bouton retour ne rouvre pas la fiche.
  function closeFiche() {
    if (ficheOpenedHere.current) window.history.back();
    else window.history.replaceState(null, "", "/home?vue=cotisations");
    ficheOpenedHere.current = false;
  }

  if (isLoading) return <DashboardLoading />;

  if (!profile || !dashboardData) {
    return (
      <main className="grid min-h-dvh place-items-center px-4">
        <section className="w-full max-w-md rounded-bloc bg-white p-7 text-center">
          <h1 className="text-2xl font-light">La caisse n’a pas pu être chargée</h1>
          <p className="mt-3 font-light text-gris" role="alert">{displayedError}</p>
          <button
            className={`${primaryButton} mt-6 w-full`}
            onClick={() => void (authQuery.error ? authQuery.refetch() : dashboardQuery.refetch())}
            type="button"
          >
            Réessayer
          </button>
        </section>
      </main>
    );
  }

  const userId = profile.id;
  const requested = searchParams.get("vue");
  const vue: Vue =
    requested === "accueil" || requested === "versements" || requested === "cotisations"
      ? requested
      : isStaff
        ? "cotisations"
        : "accueil";
  const openResume =
    vue === "cotisations"
      ? resumes.find((resume) => resume.member.id === searchParams.get("membre"))
      : undefined;
  const ownResume = resumes.find((resume) => resume.member.id === userId);
  const fundTotal = resumes.reduce((sum, resume) => sum + resume.total, 0);
  const toSign = cotisations.filter((item) => getSignature(item, userId));
  const openCotisation =
    dialog?.type === "versement" || dialog?.type === "modifier"
      ? cotisations.find((item) => item.id === dialog.id)
      : undefined;

  const openVersement = (cotisation: Cotisation) =>
    setDialog({ type: "versement", id: cotisation.id });
  const addVersement = (memberId?: string, month?: string) =>
    setDialog({ type: "nouveau", memberId, month });
  const openAccount = () => setDialog({ type: "compte" });
  const closeDialog = () => setDialog(null);
  const accountButton = (
    <button aria-label="Ouvrir mon compte" className="col-start-3 row-start-1 rounded-full" onClick={openAccount} type="button">
      <Initials className="size-14 bg-white text-lg" name={profile.name} />
    </button>
  );

  const messages = (
    <>
      {displayedError && (
        <p className="surgir pointer-events-auto flex max-w-lg items-center gap-2 rounded-carte bg-alerte py-2 pr-2 pl-5 text-sm text-alerte-encre shadow-lg" role="alert">
          {displayedError}
          {pageError && (
            <button aria-label="Fermer le message" className="grid size-11 shrink-0 place-items-center" onClick={() => setPageError("")} type="button">
              <Icon name="fermer" />
            </button>
          )}
        </p>
      )}
      <div aria-live="polite" role="status">
        {notice && <p className="surgir max-w-lg rounded-carte bg-miel px-5 py-3 text-center shadow-lg">{notice}</p>}
      </div>
    </>
  );

  return (
    <main className="flex min-h-dvh flex-col">
      <header className={`mt-2 hidden bg-white lg:block ${vue === "versements" ? "rounded-bloc" : "rounded-t-bloc"}`}>
        <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-6 px-4 pt-6">
          <button className="flex items-center gap-3 justify-self-start rounded-full pr-4 text-left" onClick={openAccount} type="button">
            <Initials className="size-14 bg-papier text-lg" name={profile.name} />
            <span>
              <span className="block text-lg leading-snug">{profile.name}</span>
              <span className="block text-sm font-light text-gris">{roleLabel(profile.role)}, M2</span>
            </span>
          </button>
          <TopNavigation onChange={navigate} vue={vue} />
          {isStaff && (
            <button className={`${primaryButton} justify-self-end`} onClick={() => addVersement()} type="button">
              Enregistrer un versement
            </button>
          )}
        </div>
        {vue === "versements" && <div className="h-6" />}
      </header>

      <div className="entree flex flex-1 flex-col lg:-mt-px" key={vue}>
        {vue === "cotisations" ? (
          <CotisationsView
            accountButton={accountButton}
            currentMonth={getCurrentMonthValue()}
            currentUserId={userId}
            filtre={filtre}
            fundTotal={fundTotal}
            onAddVersement={isStaff ? addVersement : undefined}
            onFiltreChange={setFiltre}
            onOpenMember={openFiche}
            onSearchChange={setSearch}
            resumes={resumes}
            search={search}
          />
        ) : vue === "versements" ? (
          <VersementsView
            accountButton={accountButton}
            cotisations={
              isStaff
                ? cotisations
                : cotisations.filter((item) => item.membre_id === userId)
            }
            currentUserId={userId}
            isStaff={isStaff}
            names={names}
            onOpenVersement={openVersement}
          />
        ) : (
          ownResume && (
            <AccueilView
              fundTotal={fundTotal}
              onOpenAccount={openAccount}
              onOpenVersement={openVersement}
              onShowCotisations={() => navigate("cotisations")}
              onShowVersements={() => navigate("versements")}
              resume={ownResume}
              toSign={toSign}
            />
          )
        )}
      </div>

      <div
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 flex flex-col items-center gap-2 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] ${
          isStaff && vue !== "accueil"
            ? `rounded-t-bloc lg:bg-transparent lg:shadow-none ${
                vue === "versements"
                  ? "bg-fusain shadow-[0_-12px_32px_rgb(0_0_0/0.7)]"
                  : "bg-white shadow-[0_-8px_32px_rgb(0_0_0/0.16)]"
              }`
            : ""
        }`}
      >
        {!openResume && messages}
        {isStaff && vue !== "accueil" && (
          <button
            className={`${primaryButton} pointer-events-auto w-full max-w-lg lg:hidden ${vue === "versements" ? "bg-miel! text-encre!" : ""}`}
            onClick={() => addVersement()}
            type="button"
          >
            <Icon name="plus" />
            Enregistrer un versement
          </button>
        )}
        <div className="pointer-events-auto lg:hidden">
          <BottomNavigation onChange={navigate} vue={vue} />
        </div>
      </div>

      <Presence>
        {openResume && (
          <FicheDialog
            currentUserId={userId}
            key={openResume.member.id}
            messages={messages}
            onAddVersement={
              isStaff && openResume.member.id !== userId
                ? (month) => addVersement(openResume.member.id, month)
                : undefined
            }
            onClose={closeFiche}
            onOpenVersement={openVersement}
            resume={openResume}
          />
        )}
      </Presence>

      <Presence>
        {dialog?.type === "compte" ? (
          <AccountDialog
            isSigningOut={isSigningOut}
            onClose={closeDialog}
            onRefresh={() => {
              closeDialog();
              void refreshDashboard().then(() => setNotice("Données actualisées"));
            }}
            onSignOut={() => void handleSignOut()}
            profile={profile}
          />
        ) : dialog?.type === "versement" && openCotisation ? (
          <VersementDialog
            cotisation={openCotisation}
            currentUserId={userId}
            key={openCotisation.id}
            names={names}
            onClose={closeDialog}
            onEdit={isStaff ? () => setDialog({ type: "modifier", id: openCotisation.id }) : undefined}
            onSign={() => signVersement(openCotisation.id)}
          />
        ) : isStaff && (dialog?.type === "nouveau" || (dialog?.type === "modifier" && openCotisation)) ? (
          <VersementForm
            cotisation={openCotisation}
            currentUserId={userId}
            initialMemberId={dialog.type === "nouveau" ? dialog.memberId : undefined}
            initialMonth={dialog.type === "nouveau" ? dialog.month : undefined}
            key={dialog.type === "nouveau" ? `${dialog.memberId}-${dialog.month}` : dialog.id}
            onClose={closeDialog}
            onSaved={() => {
              closeDialog();
              setNotice(
                dialog.type === "modifier"
                  ? "Versement modifié. Si ses informations ont changé, il doit être signé à nouveau."
                  : "Versement enregistré. Le membre doit maintenant le signer.",
              );
              void refreshDashboard();
            }}
            resumes={resumes}
          />
        ) : null}
      </Presence>
    </main>
  );
}

export function DashboardLoading() {
  return (
    <main className="grid min-h-dvh place-items-center px-4" role="status">
      <p className="font-light text-gris">Chargement de la caisse…</p>
    </main>
  );
}
