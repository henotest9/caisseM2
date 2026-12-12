"use client";

import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local.",
  );
}

type StorageArea = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const authPersistenceKey = "caisse-auth-persistence";
let rememberAuthSession = true;

function getStorageArea(type: "local" | "session"): StorageArea | null {
  if (typeof window === "undefined") return null;
  return type === "local" ? window.localStorage : window.sessionStorage;
}

function shouldRememberAuthSession() {
  if (typeof window === "undefined") return rememberAuthSession;
  return window.localStorage.getItem(authPersistenceKey) !== "session";
}

function getPreferredStorage(): StorageArea | null {
  return getStorageArea(shouldRememberAuthSession() ? "local" : "session");
}

function getFallbackStorage(): StorageArea | null {
  return getStorageArea(shouldRememberAuthSession() ? "session" : "local");
}

const authStorage: StorageArea = {
  getItem(key) {
    return (
      getPreferredStorage()?.getItem(key) ??
      getFallbackStorage()?.getItem(key) ??
      null
    );
  },
  setItem(key, value) {
    getPreferredStorage()?.setItem(key, value);
    getFallbackStorage()?.removeItem(key);
  },
  removeItem(key) {
    getStorageArea("local")?.removeItem(key);
    getStorageArea("session")?.removeItem(key);
  },
};

export function setAuthPersistence(remember: boolean) {
  rememberAuthSession = remember;
  if (typeof window !== "undefined") {
    window.localStorage.setItem(
      authPersistenceKey,
      remember ? "persistent" : "session",
    );
  }
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    storage: authStorage,
  },
});
