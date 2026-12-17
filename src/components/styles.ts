// Séparé de ui.tsx : les pages serveur ne peuvent pas lire une valeur exportée par un module « use client ».
export const primaryButton =
  "inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-encre px-6 font-medium text-miel hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-50";
export const quietButton =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-5 font-medium hover:bg-papier disabled:opacity-50";
export const roundButton =
  "grid size-14 shrink-0 place-items-center rounded-full disabled:opacity-50";
export const field =
  "mt-2 block h-14 w-full min-w-0 rounded-full border border-gravier bg-white px-4 text-base disabled:bg-papier";
