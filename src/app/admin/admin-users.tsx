"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { roleLabel } from "@/components/dashboard/types";
import AdminUserRow from "@/app/admin/admin-user-row";
import { primaryButton, roundButton } from "@/components/styles";
import { ErrorMessage, Icon } from "@/components/ui";
import { supabase } from "@/lib/supabase/client";
import type { Database, UserRole } from "@/lib/supabase/database.types";

export type AdminUser = Pick<
  Database["public"]["Tables"]["users"]["Row"],
  "id" | "email" | "name" | "role" | "created_at" | "approuve"
>;

const roleOptions: { value: UserRole; label: string }[] = [
  { value: "membre", label: "Membre" },
  { value: "cp", label: "Chef de promotion" },
  { value: "admin", label: "Administrateur" },
];

export default function AdminUsers() {
  const router = useRouter();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [draftRoles, setDraftRoles] = useState<Record<string, UserRole>>({});
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { data: auth, error: authError } = await supabase.auth.getUser();
        if (authError) throw new Error(authError.message);
        if (!auth.user) {
          router.replace("/auth");
          return;
        }
        const { data: profile, error: profileError } = await supabase
          .from("users")
          .select("id, role, approuve")
          .eq("id", auth.user.id)
          .single();
        if (profileError) throw new Error(profileError.message);
        if (profile.role !== "admin" || !profile.approuve) {
          router.replace("/home");
          return;
        }
        const { data, error: usersError } = await supabase
          .from("users")
          .select("id, email, name, role, created_at, approuve")
          .order("name");
        if (usersError) throw new Error(usersError.message);
        if (active) {
          setCurrentUserId(auth.user.id);
          setUsers(data);
          setAuthorized(true);
        }
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : "Impossible de charger les utilisateurs.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [router]);

  async function saveRole(user: AdminUser) {
    const role = draftRoles[user.id] ?? user.role;
    if (role === user.role || !currentUserId) return;
    setSavingId(user.id);
    setError("");
    setNotice("");
    try {
      const { error: rpcError } = await supabase.rpc("modifier_role_utilisateur", {
        p_utilisateur_id: user.id,
        p_nouveau_role: role,
      });
      if (rpcError) throw new Error(rpcError.message);
      setUsers((current) => current.map((item) => item.id === user.id ? { ...item, role } : item));
      setDraftRoles((current) => {
        const next = { ...current };
        delete next[user.id];
        return next;
      });
      setNotice(`Le rôle de ${user.name} est maintenant « ${roleLabel(role)} »`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Impossible de modifier ce rôle.");
    } finally {
      setSavingId(null);
    }
  }

  async function approveUser(user: AdminUser) {
    setSavingId(user.id);
    setError("");
    setNotice("");
    try {
      const { error: rpcError } = await supabase.rpc("approuver_utilisateur", { p_utilisateur_id: user.id });
      if (rpcError) throw new Error(rpcError.message);
      setUsers((current) => current.map((item) => item.id === user.id ? { ...item, approuve: true } : item));
      setNotice(`Le compte de ${user.name} est maintenant approuvé`);
    } catch (caught) {
      setError(caught instanceof Error ? `Impossible d’approuver ce compte : ${caught.message}` : "Impossible d’approuver ce compte.");
    } finally {
      setSavingId(null);
    }
  }

  if (loading || !authorized) {
    return (
      <main className="grid min-h-dvh place-items-center px-4 py-8">
        {loading ? (
          <p className="font-light text-gris" role="status">Vérification de l’accès…</p>
        ) : (
          <section className="w-full max-w-md rounded-bloc bg-white p-7 text-center">
            <h1 className="text-2xl font-light">Accès réservé</h1>
            <p className="mt-3 font-light text-gris">{error || "Cette page est réservée aux administrateurs approuvés."}</p>
            <Link className={`${primaryButton} mt-6 w-full`} href="/home">Retour à la caisse</Link>
          </section>
        )}
      </main>
    );
  }

  const adminCount = users.filter((user) => user.role === "admin").length;
  const sorted = [...users].sort((left, right) => left.name.localeCompare(right.name, "fr"));
  const pending = sorted.filter((user) => !user.approuve);
  const approved = sorted.filter((user) => user.approuve);

  const list = (items: AdminUser[]) => (
    <ul className="cascade mt-3 space-y-2">
      {items.map((user) => (
        <AdminUserRow
          adminCount={adminCount}
          currentUserId={currentUserId}
          key={user.id}
          onApprove={() => void approveUser(user)}
          onRoleChange={(role) => setDraftRoles((current) => ({ ...current, [user.id]: role }))}
          onSave={() => void saveRole(user)}
          roleOptions={roleOptions}
          saving={savingId !== null}
          selectedRole={draftRoles[user.id] ?? user.role}
          user={user}
        />
      ))}
    </ul>
  );

  return (
    <main className="entree flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-4xl items-center justify-between px-4 py-5">
        <Link aria-label="Retour à la caisse" className={`${roundButton} bg-white`} href="/home">
          <Icon name="retour" />
        </Link>
        <h1 className="text-lg">Utilisateurs</h1>
        <span className="size-14" />
      </header>
      <div className="flex-1 rounded-t-bloc bg-encre pb-12 text-white">
        <div className="mx-auto max-w-4xl px-4 pt-6">
          <div aria-live="polite" className="space-y-3">
            {error && <ErrorMessage>{error}</ErrorMessage>}
            {notice && <p className="surgir rounded-carte bg-miel px-5 py-3 text-encre">{notice}</p>}
          </div>
          {pending.length > 0 && (
            <section className="mt-3 mb-8">
              <h2 className="text-lg">En attente d’approbation ({pending.length})</h2>
              {list(pending)}
            </section>
          )}
          <section className="mt-3">
            <h2 className="text-lg">Comptes approuvés ({approved.length})</h2>
            {list(approved)}
          </section>
        </div>
      </div>
    </main>
  );
}
