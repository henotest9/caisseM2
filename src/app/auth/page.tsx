"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  const [statusMessage, setStatusMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setStatusMessage("");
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
            router.replace("/attente");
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
          router.replace("/attente");
        } else {
          router.replace("/home");
        }
      }
    } catch (error) {
      setErrorMessage(getAuthErrorMessage(error, mode));
    } finally {
      setIsSubmitting(false);
    }
  }

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setShowPassword(false);
    setErrorMessage("");
    setStatusMessage("");
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f4f6f1] px-4 py-8 text-[#172a21] sm:px-8">
      <div className="w-full max-w-md">
        <header className="mb-6 flex w-full items-center justify-center">
          <Link href="/auth" className="flex items-center gap-3">
          </Link>
        </header>

        <section className="w-full">
          <div className="rounded-2xl border border-[#e4e9e2] bg-white p-5 shadow-sm sm:p-7">
            <div>
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-[#718176]">
                Promotion M2
              </p>
              <h1 className="mt-2 text-2xl font-semibold tracking-tight">
                {mode === "login" ? "Connexion" : "Créer un compte"}
              </h1>
              <p className="mt-1 text-sm leading-6 text-[#68796e]">
                {mode === "login"
                  ? "Accède à la caisse de la promotion."
                  : "Utilise ton nom et ton adresse e-mail."}
              </p>
            </div>

            <div className="mt-5 grid grid-cols-2 rounded-xl bg-[#f2f5f1] p-1">
              <button
                type="button"
                onClick={() => changeMode("login")}
                aria-pressed={mode === "login"}
                className={`min-h-11 rounded-lg px-3 text-sm font-semibold transition ${
                  mode === "login"
                    ? "bg-white text-[#176b4a] shadow-sm"
                    : "text-[#718176] hover:text-[#172a21]"
                }`}
              >
                Connexion
              </button>
              <button
                type="button"
                onClick={() => changeMode("signup")}
                aria-pressed={mode === "signup"}
                className={`min-h-11 rounded-lg px-3 text-sm font-semibold transition ${
                  mode === "signup"
                    ? "bg-white text-[#176b4a] shadow-sm"
                    : "text-[#718176] hover:text-[#172a21]"
                }`}
              >
                Inscription
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {mode === "signup" && (
                <label className="block">
                  <span className="mb-2 block text-sm font-medium">
                    Nom complet
                  </span>
                  <input
                    autoComplete="name"
                    className="min-h-12 w-full rounded-xl border border-[#dce5dc] bg-white px-4 text-base outline-none transition placeholder:text-[#9aa89f] focus:border-[#30875f] focus:ring-4 focus:ring-[#30875f]/10"
                    maxLength={100}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Ex. Amina Kalala"
                    required
                    value={name}
                  />
                </label>
              )}

              <label className="block">
                <span className="mb-2 block text-sm font-medium">
                  Adresse e-mail
                </span>
                <input
                  autoComplete="email"
                  className="min-h-12 w-full rounded-xl border border-[#dce5dc] bg-white px-4 text-base outline-none transition placeholder:text-[#9aa89f] focus:border-[#30875f] focus:ring-4 focus:ring-[#30875f]/10"
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="nom@exemple.com"
                  required
                  type="email"
                  value={email}
                />
              </label>

              <div>
                <label
                  className="mb-2 block text-sm font-medium"
                  htmlFor="password"
                >
                  Mot de passe
                </label>
                <span className="relative block">
                  <input
                    id="password"
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    className="min-h-12 w-full rounded-xl border border-[#dce5dc] bg-white px-4 pr-20 text-base outline-none transition placeholder:text-[#9aa89f] focus:border-[#30875f] focus:ring-4 focus:ring-[#30875f]/10"
                    minLength={8}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={
                      mode === "signup" ? "8 caractères minimum" : "Mot de passe"
                    }
                    required
                    type={showPassword ? "text" : "password"}
                    value={password}
                  />
                  <button
                    aria-label={
                      showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"
                    }
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-3 text-xs font-semibold text-[#176b4a]"
                    onClick={() => setShowPassword((current) => !current)}
                    type="button"
                  >
                    {showPassword ? "Masquer" : "Afficher"}
                  </button>
                </span>
              </div>

              {(errorMessage || statusMessage) && (
                <p
                  aria-live="polite"
                  className={`rounded-xl px-4 py-3 text-sm leading-6 ${
                    errorMessage
                      ? "bg-red-50 text-red-700"
                      : "bg-[#edf8f0] text-[#176b4a]"
                  }`}
                  role={errorMessage ? "alert" : "status"}
                >
                  {errorMessage || statusMessage}
                </p>
              )}

              <button
                className="flex min-h-12 w-full items-center justify-center rounded-xl bg-[#176b4a] px-5 text-base font-semibold text-white transition hover:bg-[#12583d] focus:outline-none focus:ring-4 focus:ring-[#176b4a]/20 disabled:cursor-not-allowed disabled:opacity-60"
                disabled={isSubmitting}
                type="submit"
              >
                {isSubmitting
                  ? "Patiente un instant…"
                  : mode === "login"
                    ? "Se connecter"
                    : "Créer mon compte"}
              </button>
            </form>

            {mode === "signup" && (
              <p className="mt-4 text-center text-xs leading-5 text-[#87948b]">
            
              </p>
            )}
          </div>

    
        </section>
      </div>
    </main>
  );
}
