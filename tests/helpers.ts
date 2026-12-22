import { randomInt, randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, type APIRequestContext, type Page } from "@playwright/test";

const url = process.env.SUPABASE_URL!;
if (!["127.0.0.1", "localhost"].includes(new URL(url).hostname)) {
  throw new Error("These tests erase every wish. They only run against a local Supabase.");
}

export const service = createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
export const stranger = () => createClient(url, process.env.SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });

export const moderator = { email: "moderator@example.com", password: "a-long-test-password" };

export async function emptyTheWell() {
  for (const table of ["reports", "responses", "wishes"]) await service.from(table).delete().not("id", "is", null).throwOnError();
  await service.from("audit_log").delete().gt("id", 0).throwOnError();
  await service.from("rate_limits").delete().neq("key", "").throwOnError();
  await service.from("settings").update({ wishes_open: true, responses_open: true, max_responses_per_wish: 3 }).eq("id", true).throwOnError();
}

export async function ensureModerator() {
  const { data } = await service.auth.admin.listUsers();
  let user = data.users.find((u) => u.email === moderator.email);
  if (user) await service.auth.admin.updateUserById(user.id, { password: moderator.password });
  else user = (await service.auth.admin.createUser({ ...moderator, email_confirm: true })).data.user!;
  await service.from("admin_users").upsert({ user_id: user.id, email: moderator.email }).throwOnError();
  return user.id;
}

/** Every visitor gets an address of their own, so rate limits only bite where a test wants them to. */
export const visitor = () => ({ "x-real-ip": `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}` });

const ORIGIN = "http://localhost:3100";
export async function ticket(request: APIRequestContext) {
  const { ticket } = await (await request.get("/api/ticket")).json();
  await new Promise((r) => setTimeout(r, 1_600));
  return ticket as string;
}
export const postJson = (request: APIRequestContext, path: string, data: object, headers: Record<string, string> = visitor()) =>
  request.post(path, { data, headers: { origin: ORIGIN, ...headers } });

export async function addWish(body: string, extra: object = {}) {
  const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";
  const slug = Array.from({ length: 12 }, () => alphabet[randomInt(32)]).join("");
  const { data } = await service.from("wishes").insert({ slug, body, status: "approved", owner_token_hash: (randomUUID() + randomUUID()).replace(/-/g, ""), ...extra }).select("id, slug").single().throwOnError();
  return data as { id: string; slug: string };
}

export async function signIn(page: Page) {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login/);
  await page.getByLabel("Email").fill(moderator.email);
  await page.getByLabel("Password").fill(moderator.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("navigation", { name: "Desk" })).toBeVisible();
}
