"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { field, primaryButton } from "@/components/styles";
import { ErrorMessage } from "@/components/ui";
import { supabase } from "@/lib/supabase/client";

type AuthMode = "login" | "signup";

function getAuthErrorMessage(error: unknown, mode: AuthMode) {
  const message = error instanceof Error ? error.message : "";
  const normalizedMessage = message.toLowerCase();

  if (
    normalizedMessage.includes("invalid login credentials") ||
    normalizedMessage.includes("invalid credentials")
  ) {
    return "Adresse e-mail ou mot de passe incorrect.";
  }

  if (
    normalizedMessage.includes("email not confirmed") ||
    normalizedMessage.includes("email_not_confirmed")
  ) {
    return "Ton adresse e-mail n’est pas encore confirmée. Ouvre le lien reçu par e-mail, puis réessaie.";
  }

  if (
    normalizedMessage.includes("failed to fetch") ||
    normalizedMessage.includes("networkerror") ||
    normalizedMessage.includes("network request failed") ||
    normalizedMessage.includes("load failed")
  ) {
    return "Problème de connexion. Vérifie ta connexion Internet puis réessaie.";
  }

  if (
    mode === "signup" &&
    (normalizedMessage.includes("already registered") ||
      normalizedMessage.includes("already exists") ||
      normalizedMessage.includes("already been used") ||
      normalizedMessage.includes("user_exists") ||
      normalizedMessage.includes("email_exists"))
  ) {
    return "Un compte existe déjà avec cette adresse e-mail. Si tu l’as confirmé, choisis « Connexion ».";
  }

  return mode === "login"
    ? "La connexion n’a pas abouti. Vérifie ton adresse e-mail et ton mot de passe, puis réessaie."
    : "L’inscription n’a pas abouti. Vérifie l’adresse e-mail et le mot de passe. Si tu as déjà un compte, choisis « Connexion ».";
}

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<AuthMode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { name: name.trim() },
          },
        });

        if (error) {
          setErrorMessage(getAuthErrorMessage(error, mode));
        } else if (data.user?.identities?.length === 0) {
          setErrorMessage(
            "Un compte utilise déjà cette adresse e-mail. Choisis « Connexion ».",
          );
        } else if (data.session) {
          const { error: signOutError } = await supabase.auth.signOut({
            scope: "local",
          });
          if (signOutError) {
            setErrorMessage(
              "Compte créé, mais la déconnexion automatique a échoué. Ferme ta session puis attends l’approbation de l’administrateur.",
            );
          } else {
            leaveTo("/attente");
          }
        } else {
          setErrorMessage(
            "La confirmation e-mail Supabase est encore active. Désactive-la pour utiliser l’approbation par l’administrateur, puis réessaie.",
          );
        }
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMessage(getAuthErrorMessage(error, mode));
      } else {
        const { data: profile, error: profileError } = await supabase
          .from("users")
          .select("approuve")
          .eq("id", data.user.id)
          .single();

        if (profileError) {
          const { error: signOutError } = await supabase.auth.signOut({
            scope: "local",
          });
          if (signOutError) throw new Error(signOutError.message);
          setErrorMessage(
            "Impossible de vérifier le statut de ton compte. Réessaie dans un instant.",
          );
        } else if (!profile.approuve) {
          const { error: signOutError } = await supabase.auth.signOut({
            scope: "local",
          });
          if (signOutError) throw new Error(signOutError.message);
          leaveTo("/attente");
        } else {
          leaveTo("/home");
        }
      }
    } catch (error) {
      setErrorMessage(getAuthErrorMessage(error, mode));
    } finally {
      setIsSubmitting(false);
    }
  }

  // Next.js garde l’état de cette page : le mot de passe ne doit pas y rester.
  function leaveTo(path: "/attente" | "/home") {
    setPassword("");
    setShowPassword(false);
    router.replace(path);
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setShowPassword(false);
    setErrorMessage("");
  }

  return (
    <main className="flex flex-1 flex-col lg:grid lg:grid-cols-2">
      <header className="rounded-b-bloc bg-encre px-5 pt-14 pb-10 text-white lg:m-2 lg:flex lg:rounded-t-bloc lg:flex-col lg:justify-end lg:p-14">
        <div className="mx-auto w-full max-w-md lg:mx-0">
          <p className="font-light text-brume">Promotion M2</p>
          <p className="mt-1 text-5xl leading-[1.05] font-light tracking-tight lg:text-7xl">Caisse de promotion</p>
          <p className="mt-4 text-lg font-light text-brume">Tes cotisations, mois par mois</p>
        </div>
      </header>

      <section className="entree flex-1 px-4 py-8 lg:grid lg:place-items-center">
        <div className="mx-auto w-full max-w-md">
          <h1 className="pl-1 text-2xl font-light">
            {mode === "login" ? "Connexion" : "Créer un compte"}
          </h1>

          <div className="mt-5 grid grid-cols-2 rounded-full bg-white p-1">
            {(["login", "signup"] as const).map((value) => (
              <button
                aria-pressed={mode === value}
                className={`min-h-12 rounded-full px-3 ${mode === value ? "bg-encre text-miel" : "text-gris"}`}
                key={value}
                onClick={() => changeMode(value)}
                type="button"
              >
                {value === "login" ? "Connexion" : "Inscription"}
              </button>
            ))}
          </div>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            {mode === "signup" && (
              <label className="block">
                <span className="pl-1 text-sm">Nom complet</span>
                <input
                  autoComplete="name"
                  className={field}
                  maxLength={100}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Ex. Amina Kalala"
                  required
                  value={name}
                />
              </label>
            )}
            <label className="block">
              <span className="pl-1 text-sm">Adresse e-mail</span>
              <input
                autoComplete="email"
                className={field}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nom@exemple.com"
                required
                type="email"
                value={email}
              />
            </label>
            <div>
              <label className="pl-1 text-sm" htmlFor="password">
                Mot de passe
              </label>
              <span className="relative block">
                <input
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  className={`${field} pr-24!`}
                  id="password"
                  minLength={8}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder={mode === "signup" ? "8 caractères minimum" : undefined}
                  required
                  type={showPassword ? "text" : "password"}
                  value={password}
                />
                <button
                  aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                  aria-pressed={showPassword}
                  className="absolute inset-y-0 right-2 rounded-full px-3 text-sm"
                  onClick={() => setShowPassword((current) => !current)}
                  type="button"
                >
                  {showPassword ? "Masquer" : "Afficher"}
                </button>
              </span>
            </div>

            {errorMessage && <ErrorMessage>{errorMessage}</ErrorMessage>}

            <button className={`${primaryButton} w-full`} disabled={isSubmitting} type="submit">
              {isSubmitting
                ? "Patiente un instant…"
                : mode === "login"
                  ? "Se connecter"
                  : "Créer mon compte"}
            </button>
          </form>
          {mode === "signup" && (
            <p className="mt-4 px-1 text-sm font-light text-gris">
              Un administrateur approuvera ton compte avant ta première connexion.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
