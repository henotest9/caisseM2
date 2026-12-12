import Link from "next/link";

export default function PendingApprovalPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f4f6f1] px-4 py-8 text-[#172a21]">
      <section className="w-full max-w-md rounded-2xl border border-[#e4e9e2] bg-white p-6 text-center shadow-sm sm:p-8">
        <div
          aria-hidden="true"
          className="mx-auto grid size-14 place-items-center rounded-full bg-amber-50 text-2xl font-semibold text-amber-700"
        >
          …
        </div>
        <p className="mt-5 text-xs font-medium uppercase tracking-[0.12em] text-[#718176]">
          Caisse de promotion · M2
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">
          Compte en attente
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#68796e]">
          Ton inscription est enregistrée. Un administrateur doit approuver ton
          compte avant que tu puisses accéder à la caisse.
        </p>
        <p className="mt-2 text-sm leading-6 text-[#68796e]">
          Après l’approbation, reviens ici et connecte-toi avec ton adresse
          e-mail et ton mot de passe.
        </p>
        <Link
          className="mt-6 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#176b4a] px-5 text-sm font-semibold text-white transition hover:bg-[#12583d] focus:outline-none focus:ring-4 focus:ring-[#176b4a]/20"
          href="/auth"
        >
          Retour à la connexion
        </Link>
      </section>
    </main>
  );
}
