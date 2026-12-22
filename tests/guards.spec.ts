import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { addWish, emptyTheWell, ensureModerator, moderator, postJson, service, stranger, ticket, visitor } from "./helpers";

test.beforeAll(async () => { await ensureModerator(); await emptyTheWell(); });

test("the publishable key opens nothing", async () => {
  await addWish("I wish to stay behind the server");
  const outsider = stranger();
  for (const table of ["wishes", "responses", "reports", "settings", "audit_log", "rate_limits", "admin_users"]) {
    const { data, error } = await outsider.from(table).select("*");
    expect(error?.code, `${table} read`).toBe("42501");
    expect(data).toBeNull();
  }
  expect((await outsider.from("wishes").insert({ slug: "a".repeat(12), body: "sneaky", owner_token_hash: "0".repeat(64), status: "approved" })).error?.code).toBe("42501");
  for (const [fn, args] of [["draw_wish", { p_seen: [] }], ["dashboard_stats", {}], ["moderate_wish", { p_admin: randomUUID(), p_id: randomUUID(), p_status: "approved" }]] as const) {
    expect((await outsider.rpc(fn, args)).error?.code, fn).toBe("42501");
  }
});

test("signed-in people who aren't moderators get nowhere", async ({ request }) => {
  const someone = { email: `someone-${randomUUID()}@example.com`, password: "another-long-password" };
  const { data } = await service.auth.admin.createUser({ ...someone, email_confirm: true });
  const response = await postJson(request, "/api/admin/login", someone);
  expect(response.status()).toBe(401);
  // The same refusal as a wrong password, so nobody can fish for accounts
  const wrong = await postJson(request, "/api/admin/login", { ...moderator, password: "wrong" });
  expect(await wrong.json()).toEqual(await response.json());
  const direct = stranger();
  await direct.auth.signInWithPassword(someone);
  expect((await direct.from("admin_users").select("*")).data).toEqual([]);
  expect((await direct.from("wishes").select("*")).error?.code).toBe("42501");
  await service.auth.admin.deleteUser(data.user!.id);
});

test("moderation needs a moderator", async ({ request }) => {
  const wish = await addWish("I wish to be left alone");
  const response = await postJson(request, "/api/admin/action", { action: "erase", target: "wish", id: wish.id });
  expect(response.status()).toBe(401);
  expect((await service.from("wishes").select("id").eq("id", wish.id)).data).toHaveLength(1);
});

test("forms refuse scripts, other sites and bad input", async ({ request }) => {
  const good = await ticket(request);
  const send = (body: object, headers?: Record<string, string>) => postJson(request, "/api/wishes", { body: "I wish for something plain", ticket: good, ...body }, { ...visitor(), ...headers });
  expect((await send({}, { origin: "https://elsewhere.example" })).status()).toBe(403);
  const refused: object[] = [
    { ticket: "made.up" }, { ticket: (await (await request.get("/api/ticket")).json()).ticket }, { fax: "555-0100" },
    { body: "" }, { body: "\u200B\u200B\u200B\u200B" }, { body: "......" }, { body: "x".repeat(501) },
    { body: "I wish you'd visit www.spam.example" }, { body: "I wish you'd write to me@example.com" }, { body: "I wish you'd call +44 7700 900 123" },
  ];
  for (const body of refused) expect((await send(body)).status(), JSON.stringify(body).slice(0, 60)).toBe(400);
  expect((await send({ body: "🌙".repeat(500) })).status()).toBe(200);
  const markup = "I wish <script>alert(1)</script> was\u202E harmless";
  expect((await send({ body: markup })).status()).toBe(200);
  const { data } = await service.from("wishes").select("slug").eq("body", "I wish <script>alert(1)</script> was harmless").single().throwOnError();
  await service.from("wishes").update({ status: "approved" }).eq("slug", data.slug).throwOnError();
  const html = await (await request.get(`/wish/${data.slug}`)).text();
  expect(html).not.toContain("<script>alert(1)");
  // Replies have a shorter limit of their own
  expect((await postJson(request, "/api/responses", { slug: data.slug, body: "x".repeat(301), ticket: good })).status()).toBe(400);
  expect((await postJson(request, "/api/responses", { slug: data.slug, body: "x".repeat(300), ticket: good })).status()).toBe(200);
});

test("rate limits hold", async ({ request }) => {
  const good = await ticket(request);
  const same = visitor();
  const statuses: number[] = [];
  for (let i = 0; i < 7; i++) statuses.push((await postJson(request, "/api/wishes", { body: `I wish for wish number ${i}`, ticket: good }, same)).status());
  expect(statuses).toEqual([200, 200, 200, 200, 200, 429, 429]);
  const { data } = await service.from("rate_limits").select("key").throwOnError();
  expect(JSON.stringify(data)).not.toContain(same["x-real-ip"]);
});

test("two moderators can't both approve the last place", async () => {
  const admin = await ensureModerator();
  const wish = await addWish("I wish for a fair queue");
  const { data } = await service.from("responses").insert(Array.from({ length: 8 }, (_, n) => ({ wish_id: wish.id, body: `Racing reply ${n}` }))).select("id").throwOnError();
  const results = await Promise.all(data!.map((r) => service.rpc("moderate_response", { p_admin: admin, p_id: r.id, p_status: "approved" })));
  expect(results.filter((r) => r.data === "ok")).toHaveLength(3);
  expect(results.filter((r) => r.data === "limit_reached")).toHaveLength(5);
});

test("private pages stay out of search, and previews keep secrets", async ({ request }) => {
  const keep = await request.get("/keep");
  expect(keep.headers()["x-robots-tag"]).toContain("noindex");
  expect(keep.headers()["referrer-policy"]).toBe("no-referrer");
  expect(await keep.text()).toContain('name="robots" content="noindex');
  const wrong = await postJson(request, "/api/keep", { token: "z".repeat(43) });
  expect(wrong.status()).toBe(404);

  const wish = await addWish("I wish this looked lovely when shared");
  const html = await (await request.get(`/wish/${wish.slug}`)).text();
  expect(html).toContain('property="og:description" content="I wish this looked lovely when shared"');
  const image = html.match(/property="og:image" content="([^"]+)"/)![1];
  const preview = await request.get(new URL(image).pathname);
  expect(preview.headers()["content-type"]).toBe("image/png");
  const card = await request.get(`/wish/${wish.slug}/card`);
  expect(card.headers()["content-disposition"]).toContain(`wish-${wish.slug}.png`);
  expect((await card.body()).subarray(1, 4).toString()).toBe("PNG");

  const pending = await addWish("I wish to wait my turn", { status: "pending" });
  expect(await (await request.get(`/wish/${pending.slug}`)).text()).not.toContain("wait my turn");
  expect((await request.get(`/wish/${pending.slug}/card`)).status()).toBe(404);
});
