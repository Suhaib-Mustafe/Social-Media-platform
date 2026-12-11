import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

const rawUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

// Accept a full REST endpoint (`.../rest/v1/`) as well as the project root.
const url = rawUrl?.replace(/\/+$/, "").replace(/\/rest\/v1$/, "");

const hasServiceRoleKey = Boolean(anonKey && anonKey.includes("service_role"));

if (hasServiceRoleKey) {
  // The service role key must never reach a browser bundle. Refuse to start a
  // privileged client rather than risk bypassing Row Level Security.
  console.error(
    "[WADAAG] A service_role key was supplied as VITE_SUPABASE_ANON_KEY. " +
      "Remove it immediately and use the project's anon/publishable key.",
  );
}

export const isSupabaseConfigured = Boolean(url && anonKey && !hasServiceRoleKey);

/**
 * Without a timeout a stalled request leaves forms disabled forever. Supabase
 * does not set one by default, so every request gets a bounded AbortSignal.
 */
const REQUEST_TIMEOUT_MS = 15_000;

const fetchWithTimeout: typeof fetch = (input, init) => {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS);
  const signal = init?.signal ? AbortSignal.any([init.signal, timeout]) : timeout;
  return fetch(input, { ...init, signal });
};

/**
 * Centralised browser client. Only the anon/publishable key is ever used.
 * RLS remains the single source of authorisation for every query.
 */
export const supabase = createClient<Database>(
  url || "https://not-configured.supabase.co",
  anonKey && !hasServiceRoleKey ? anonKey : "not-configured",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: "pkce",
    },
    global: {
      headers: { "x-application-name": "wadaag-web" },
      fetch: fetchWithTimeout,
    },
  },
);

export function assertSupabaseConfigured() {
  if (!isSupabaseConfigured) {
    throw new Error("SUPABASE_NOT_CONFIGURED");
  }
}
