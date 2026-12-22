import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env } from "./env";

let client: SupabaseClient | undefined;

/** The privileged client. Server only: importing this from the browser fails the build. */
export function db(): SupabaseClient {
  client ??= createClient(env.supabaseUrl, env.supabaseSecretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }) },
  });
  return client;
}

/** Unwraps a Supabase result, turning database errors into exceptions. */
export function must<T>(result: { data: T; error: { message: string; code?: string } | null }): NonNullable<T> {
  if (result.error) throw new Error(`Database: ${result.error.message} (${result.error.code ?? "no code"})`);
  return result.data as NonNullable<T>;
}
