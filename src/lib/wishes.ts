import "server-only";
import { cache } from "react";
import { db, must } from "./db";
import { SLUG_PATTERN } from "./security";

export type Settings = { wishes_open: boolean; responses_open: boolean; max_responses_per_wish: number };

export const getSettings = cache(async (): Promise<Settings> =>
  must(await db().from("settings").select("wishes_open, responses_open, max_responses_per_wish").single()));

export async function countApprovedWishes(): Promise<number> {
  const { count, error } = await db().from("wishes").select("id", { count: "exact", head: true }).eq("status", "approved");
  if (error) throw new Error(`Database: ${error.message}`);
  return count ?? 0;
}

export async function getFeaturedWish(): Promise<{ slug: string; body: string } | null> {
  return must(await db().rpc("featured_wish"))[0] ?? null;
}

export type PublicWish =
  | { state: "approved"; slug: string; body: string; full: boolean }
  | { state: "pending" };

/** What a stranger may see. Unapproved text never leaves this function. */
export const getPublicWish = cache(async (slug: string): Promise<PublicWish | null> => {
  if (!SLUG_PATTERN.test(slug)) return null;
  const { data, error } = await db().from("wishes").select("id, slug, body, status").eq("slug", slug).maybeSingle();
  if (error) throw new Error(`Database: ${error.message}`);
  if (!data || data.status === "rejected" || data.status === "removed") return null;
  if (data.status === "pending") return { state: "pending" };
  const [{ count, error: countError }, settings] = await Promise.all([
    db().from("responses").select("id", { count: "exact", head: true }).eq("wish_id", data.id).eq("status", "approved"),
    getSettings(),
  ]);
  if (countError) throw new Error(`Database: ${countError.message}`);
  return { state: "approved", slug: data.slug, body: data.body, full: (count ?? 0) >= settings.max_responses_per_wish };
});
