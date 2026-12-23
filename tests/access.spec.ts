import AxeBuilder from "@axe-core/playwright";
import { createHash } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { addWish, emptyTheWell, ensureModerator, service, signIn, visitor } from "./helpers";

const token = "k".repeat(43);
let slug = "";
test.beforeAll(async () => {
  await ensureModerator();
  await emptyTheWell();
  const wish = await addWish("I wish everyone could find their way in.", { owner_token_hash: createHash("sha256").update(token).digest("hex") });
  slug = wish.slug;
  await service.from("responses").insert([{ wish_id: wish.id, body: "The door is open.", status: "approved" }, { wish_id: wish.id, body: "Waiting to be read.", status: "pending" }]).throwOnError();
  await service.from("reports").insert({ wish_id: wish.id, reason: "other" }).throwOnError();
  await addWish("I wish to be read first", { status: "pending", needs_care: true });
});
test.beforeEach(async ({ page, context }) => { await context.setExtraHTTPHeaders(visitor()); await page.emulateMedia({ reducedMotion: "reduce" }); });

async function check(page: Page, path: string) {
  const errors: string[] = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  for (const width of [320, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${path} overflows at ${width}px`).toBeLessThanOrEqual(0);
  }
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => `${n.target} ${n.any[0]?.message ?? ""}`).join(" | ")}`), path).toEqual([]);
  expect(errors, `${path} console`).toEqual([]);
}

test("public pages are accessible and fit every width", async ({ page }) => {
  for (const path of ["/", "/make", "/draw", `/wish/${slug}`, `/keep#${token}`, "/keep", "/rules", "/admin/login"]) await check(page, path);
});

test("the desk is accessible and fits every width", async ({ page }) => {
  await signIn(page);
  for (const path of ["/admin", "/admin/wishes", "/admin/wishes?status=approved", "/admin/responses", "/admin/reports", "/admin/controls", "/admin/log"]) await check(page, path);
});

test("a wish can be made with the keyboard alone, without animation", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to the page" })).toBeFocused();
  await page.goto("/make");
  const field = page.getByLabel("Make a wish or get something off your chest");
  for (let i = 0; i < 12 && !(await field.evaluate((e) => e === document.activeElement)); i++) await page.keyboard.press("Tab");
  await expect(field).toBeFocused();
  await page.keyboard.type("I wish for sure footing");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Let it fall" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "The well has your wish" })).toBeFocused();
});

test("the footer switch stills the page and is remembered", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const running = () => page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").length);
  expect(await running()).toBeGreaterThan(5);
  await page.getByRole("button", { name: "Keep everything still" }).click();
  await expect.poll(running).toBe(0);
  await page.reload();
  await expect(page.getByRole("button", { name: "Let the stars move again" })).toBeVisible();
  expect(await running()).toBe(0);
});
