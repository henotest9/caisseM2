"use client";

import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

const PATHS = {
  accueil: "m4 11 8-7 8 7v8a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM9 15h6",
  versements: "M4 7h16v12H4zM4 11h16M8 15h3",
  cotisations:
    "M12.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM3 20c0-4 2.5-6 6-6s6 2 6 6M16 5a3.5 3.5 0 0 1 0 6.5M18 14.5c2 .8 3 2.8 3 5.5",
  cloche: "M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 21h4",
  suivant: "m9 6 6 6-6 6",
  retour: "M19 12H5M11 6l-6 6 6 6",
  recherche: "M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM20 20l-4-4",
  plus: "M12 5v14M5 12h14",
  check: "m6 12.5 4 4 8-9",
  fermer: "M6 6l12 12M18 6 6 18",
  actualiser:
    "M20 7v5h-5M4 17v-5h5m10-1a7 7 0 0 0-12-4L4 9m0 3a7 7 0 0 0 12 4l3-3",
  sortir: "M10 17l5-5-5-5m5 5H3m9-9h8v18h-8",
};

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "size-5" }: { name: IconName; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      viewBox="0 0 24 24"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

export function Initials({ name, className = "" }: { name: string; className?: string }) {
  const parts = name.trim().split(/\s+/);
  const initials = [parts[0], parts.length > 1 ? parts[parts.length - 1] : ""]
    .map((part) => part?.charAt(0) ?? "")
    .join("")
    .toUpperCase();
  return (
    <span
      aria-hidden="true"
      className={`grid shrink-0 place-items-center rounded-full ${className}`}
    >
      {initials}
    </span>
  );
}

/** Vrai pendant que le panneau redescend. */
const ExitContext = createContext(false);
/** Durée de `.panneau-sortie` dans globals.css. */
const EXIT_DURATION = 220;

/** Garde le dernier panneau affiché le temps qu’il redescende, quelle que soit la façon dont il est fermé. */
export function Presence({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState<ReactNode>(null);
  const closing = !children;
  if (children && children !== shown) setShown(children);
  // Une minuterie plutôt que la fin de l’animation : un panneau invisible ne doit jamais bloquer la page.
  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(() => setShown(null), EXIT_DURATION);
    return () => clearTimeout(timer);
  }, [closing]);
  // Next.js peut masquer la page en pleine sortie : le panneau ne doit pas réapparaître au retour.
  useEffect(() => () => setShown(null), []);

  return <ExitContext value={closing}>{children || shown}</ExitContext>;
}

/**
 * Feuille montant du bas sur téléphone, fenêtre centrée sur ordinateur.
 * L’élément marqué `data-autofocus` reçoit le curseur à l’ouverture.
 */
export function Dialog({
  title,
  onClose,
  action,
  dark = false,
  children,
}: {
  title: string;
  onClose: () => void;
  /** Bouton affiché à côté de la fermeture. */
  action?: ReactNode;
  dark?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const isClosing = useContext(ExitContext);
  const requestClose = () => {
    if (!isClosing) onClose();
  };

  // Fermer avant le retrait du DOM rend le curseur au bouton qui a ouvert le panneau.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    dialog?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      aria-label={title}
      className={`mx-0 mt-auto mb-0 max-h-[94dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-bloc backdrop:bg-encre/65 sm:m-auto sm:max-w-lg sm:rounded-bloc ${
        isClosing ? "panneau-sortie" : "panneau-entree"
      } ${dark ? "bg-encre text-white" : "bg-white text-encre"}`}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) requestClose();
      }}
      ref={ref}
    >
      <div className="sticky top-0 z-10 flex items-start gap-2 bg-inherit px-4 pt-6 pb-2 sm:px-7 sm:pt-7">
        <h2 className="min-w-0 flex-1 pt-2 pl-1 text-2xl leading-tight font-light">
          {title}
        </h2>
        {action}
        <button
          aria-label="Fermer"
          className={`grid size-11 shrink-0 place-items-center rounded-full ${dark ? "bg-ardoise" : "bg-papier"}`}
          onClick={requestClose}
          type="button"
        >
          <Icon name="fermer" />
        </button>
      </div>
      <div className="px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-7 sm:pb-7">
        {children}
      </div>
    </dialog>
  );
}

export function ErrorMessage({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-carte bg-alerte px-5 py-3 text-sm leading-6 text-alerte-encre" role="alert">
      {children}
    </p>
  );
}
