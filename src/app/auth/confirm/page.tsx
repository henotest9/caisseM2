import Link from "next/link";

export default function ConfirmEmailPage() {
  return (
    <main className="grid min-h-dvh place-items-center bg-[#f4f6f1] px-4 py-8 text-[#172a21]">
      <section className="w-full max-w-md rounded-[1.75rem] border border-[#e4e9e2] bg-white p-6 text-center shadow-[0_24px_70px_-35px_rgba(18,59,44,0.28)] sm:p-9">
        <div
          className="mx-auto grid size-14 place-items-center rounded-2xl bg-[#edf8f0] text-2xl font-semibold text-[#176b4a]"
          aria-hidden="true"
        >
          ✓
        </div>
        <h1 className="mt-5 text-2xl font-semibold tracking-tight">
          Approbation du compte
        </h1>
        <p className="mt-3 text-sm leading-6 text-[#68796e]" aria-live="polite">
          La confirmation par e-mail est désactivée. Après ton inscription, un
          administrateur doit approuver ton compte avant ta première connexion.
        </p>
        <Link
          className="mt-7 inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#176b4a] px-5 text-sm font-semibold text-white transition hover:bg-[#12583d] focus:outline-none focus:ring-4 focus:ring-[#176b4a]/20"
          href="/auth"
        >
          Retour à la connexion
        </Link>
      </section>
    </main>
  );
}
