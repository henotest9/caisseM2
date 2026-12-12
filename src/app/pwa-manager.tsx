"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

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

  if (
    isInstalled ||
    isDismissed ||
    (!isIos && !installPrompt && !installError)
  ) {
    return null;
  }

  return (
    <aside
      aria-label="Installation de l’application"
      className="fixed inset-x-3 bottom-3 z-[60] mx-auto flex max-w-lg items-start justify-between gap-3 rounded-2xl border border-[#dce5dc] bg-white p-4 text-[#172a21] shadow-xl"
      role="status"
    >
      <div>
        <p className="text-sm font-semibold">Installer Caisse de promotion</p>
        {isIos ? (
          <p className="mt-1 text-xs leading-5 text-[#52665a]">
            Dans Safari, touche Partager, puis « Sur l’écran d’accueil ».
          </p>
        ) : installError ? (
          <p className="mt-1 text-xs leading-5 text-red-700">{installError}</p>
        ) : (
          <button
            className="mt-2 min-h-9 rounded-lg bg-[#176b4a] px-3 text-xs font-semibold text-white hover:bg-[#12583d]"
            onClick={() => void installApp()}
            type="button"
          >
            Installer
          </button>
        )}
      </div>
      <button
        aria-label="Fermer le message d’installation"
        className="grid size-8 shrink-0 place-items-center rounded-lg text-lg text-[#718176] hover:bg-[#f2f5f1]"
        onClick={() => setIsDismissed(true)}
        type="button"
      >
        ×
      </button>
    </aside>
  );
}
