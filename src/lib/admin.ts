import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@supabase/ssr";
import { env } from "./env";

export type Admin = { id: string; email: string };

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production" && env.siteUrl.startsWith("https://"),
  path: "/",
} as const;

/** A Supabase client acting as the signed-in person, not as the service. */
export async function sessionClient() {
  const jar = await cookies();
  return createServerClient(env.supabaseUrl, env.supabasePublishableKey, {
    cookieOptions: sessionCookieOptions,
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        // Pages may not write cookies; proxy.ts refreshes the session before they render.
        try { for (const { name, value, options } of list) jar.set(name, value, options); } catch {}
      },
    },
  });
}

/**
 * Signed in is not enough: the person must also be listed in admin_users.
 * getUser() asks Supabase to verify the session rather than trusting the cookie.
 */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  const supabase = await sessionClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: row, error } = await supabase.from("admin_users").select("user_id, email").eq("user_id", data.user.id).maybeSingle();
  if (error) throw new Error(`Database: ${error.message}`);
  return row ? { id: row.user_id, email: row.email } : null;
});

export async function requireAdmin(): Promise<Admin> {
  return (await getAdmin()) ?? redirect("/admin/login");
}
