"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { roleLabel } from "@/components/dashboard/types";
import AdminUserRow from "@/app/admin/admin-user-row";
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
      setNotice(`Le rôle de ${user.name} est maintenant « ${roleLabel(role)} ».`);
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
      setNotice(`Le compte de ${user.name} est maintenant approuvé.`);
    } catch (caught) {
      setError(caught instanceof Error ? `Impossible d’approuver ce compte : ${caught.message}` : "Impossible d’approuver ce compte.");
    } finally {
      setSavingId(null);
    }
  }

  if (loading || !authorized) {
    return (
      <main className="grid min-h-dvh place-items-center bg-[#fafaf9] px-4 py-8 text-[#202923]">
        <section className="w-full max-w-sm text-center">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#78837b]">Caisse de promotion</p>
          <h1 className="mt-3 text-xl font-semibold">{loading ? "Vérification de l’accès…" : "Accès réservé"}</h1>
          {!loading && (
            <>
              <p className="mt-2 text-sm leading-6 text-[#68736b]">{error || "Cette page est réservée aux administrateurs approuvés."}</p>
              <Link className="mt-5 inline-flex min-h-10 items-center text-sm font-medium text-[#176b4a] hover:underline" href="/home">Retour au tableau de bord</Link>
            </>
          )}
        </section>
      </main>
    );
  }

  const adminCount = users.filter((user) => user.role === "admin").length;
  const pendingCount = users.filter((user) => !user.approuve).length;
  const sorted = [...users].sort((left, right) =>
    Number(left.approuve) - Number(right.approuve) || left.name.localeCompare(right.name, "fr"),
  );

  return (
    <main className="min-h-dvh bg-[#fafaf9] px-4 py-5 text-[#202923] sm:px-7 sm:py-8">
      <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 border-b border-[#e7e9e6] pb-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[#78837b]">Administration</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl">Utilisateurs</h1>
        </div>
        <Link className="min-h-10 px-2 py-2 text-sm font-medium text-[#176b4a] hover:underline" href="/home">Retour</Link>
      </header>
      <section className="mx-auto mt-5 w-full max-w-3xl">
        {error && <p aria-live="polite" className="mb-4 border-l-2 border-red-500 bg-white px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
        {notice && <p aria-live="polite" className="mb-4 border-l-2 border-[#176b4a] bg-white px-3 py-2 text-sm text-[#176b4a]" role="status">{notice}</p>}
        <div className="border-y border-[#e7e9e6] bg-white">
          <div className="border-b border-[#e7e9e6] px-4 py-3 text-sm text-[#68736b]">
            {users.length} utilisateur{users.length === 1 ? "" : "s"} · {pendingCount} en attente d’approbation
          </div>
          {sorted.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-[#78837b]">Aucun utilisateur.</p>
          ) : sorted.map((user) => (
            <AdminUserRow
              key={user.id}
              user={user}
              currentUserId={currentUserId}
              selectedRole={draftRoles[user.id] ?? user.role}
              saving={savingId === user.id || savingId !== null}
              adminCount={adminCount}
              roleOptions={roleOptions}
              onRoleChange={(role) => setDraftRoles((current) => ({ ...current, [user.id]: role }))}
              onSave={() => void saveRole(user)}
              onApprove={() => void approveUser(user)}
            />
          ))}
        </div>
      </section>
    </main>
  );
}
