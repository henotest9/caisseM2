import Link from "next/link";
import { primaryButton } from "@/components/styles";

export default function PendingApprovalPage() {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-8">
      <section className="entree w-full max-w-md rounded-bloc bg-white p-6 text-center sm:p-8">
        <div aria-hidden="true" className="hachures mx-auto h-4 w-28 rounded-full" />
        <h1 className="mt-6 text-2xl font-light">Compte en attente</h1>
        <p className="mt-3 font-light text-gris">
          Ton inscription est enregistrée. Un administrateur doit approuver ton
          compte avant que tu puisses accéder à la caisse.
        </p>
        <p className="mt-3 font-light text-gris">
          Après l’approbation, reviens ici et connecte-toi avec ton adresse
          e-mail et ton mot de passe.
        </p>
        <Link className={`${primaryButton} mt-7 w-full`} href="/auth">
          Retour à la connexion
        </Link>
      </section>
    </main>
  );
}
