"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

declare global {
  interface WindowEventMap {
    beforeinstallprompt: InstallPromptEvent;
  }
}

const subscribeToStandaloneMode = (onChange: () => void) => {
  const mediaQuery = window.matchMedia("(display-mode: standalone)");
  mediaQuery.addEventListener("change", onChange);
  window.addEventListener("appinstalled", onChange);

  return () => {
    mediaQuery.removeEventListener("change", onChange);
    window.removeEventListener("appinstalled", onChange);
  };
};

const isStandaloneMode = () =>
  window.matchMedia("(display-mode: standalone)").matches;
const subscribeToNothing = () => () => {};
const isIosDevice = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const serverFalseSnapshot = () => false;

export default function PwaManager() {
  const pathname = usePathname();
  const [installPrompt, setInstallPrompt] =
    useState<InstallPromptEvent | null>(null);
  const [isDismissed, setIsDismissed] = useState(false);
  const [installError, setInstallError] = useState("");
  const isInstalled = useSyncExternalStore(
    subscribeToStandaloneMode,
    isStandaloneMode,
    serverFalseSnapshot,
  );
  const isIos = useSyncExternalStore(
    subscribeToNothing,
    isIosDevice,
    serverFalseSnapshot,
  );

  useEffect(() => {
    function handleBeforeInstallPrompt(event: InstallPromptEvent) {
      event.preventDefault();
      setInstallPrompt(event);
    }

    function handleInstalled() {
      setInstallPrompt(null);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) {
      return;
    }

    void navigator.serviceWorker
      .register("/sw.js", { scope: "/", updateViaCache: "none" })
      .catch((error: unknown) => {
        console.error("Impossible d’enregistrer le service worker PWA.", error);
      });
  }, []);

  async function installApp() {
    if (!installPrompt) return;

    try {
      await installPrompt.prompt();
      const choice = await installPrompt.userChoice;
      if (choice.outcome === "accepted") setInstallPrompt(null);
    } catch (error) {
      console.error("Impossible de lancer l’installation de la PWA.", error);
      setInstallError("Installation indisponible. Réessaie depuis le menu du navigateur.");
    } finally {
      setInstallPrompt(null);
    }
  }

  // Proposée seulement à la connexion, pour ne jamais couvrir la navigation.
  if (
    pathname !== "/auth" ||
    isInstalled ||
    isDismissed ||
    (!isIos && !installPrompt && !installError)
  ) {
    return null;
  }

  return (
    <aside
      aria-label="Installation de l’application"
      className="mx-4 mb-[max(1rem,env(safe-area-inset-bottom))] flex items-start justify-between gap-3 rounded-carte bg-white p-4 text-encre sm:mx-auto sm:w-full sm:max-w-md"
      role="status"
    >
      <div>
        <p className="text-sm font-medium">Installer Caisse de promotion</p>
        {isIos ? (
          <p className="mt-1 text-xs leading-5 text-gris">
            Dans Safari, touche Partager, puis « Sur l’écran d’accueil ».
          </p>
        ) : installError ? (
          <p className="mt-1 text-xs leading-5 text-alerte-encre">{installError}</p>
        ) : (
          <button
            className="mt-2 min-h-11 rounded-full bg-encre px-5 text-sm font-medium text-miel"
            onClick={() => void installApp()}
            type="button"
          >
            Installer
          </button>
        )}
      </div>
      <button
        aria-label="Fermer le message d’installation"
        className="grid size-11 shrink-0 place-items-center rounded-full text-lg text-gris hover:bg-papier"
        onClick={() => setIsDismissed(true)}
        type="button"
      >
        ×
      </button>
    </aside>
  );
}
