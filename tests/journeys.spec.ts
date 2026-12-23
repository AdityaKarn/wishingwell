import { createHash } from "node:crypto";
import { expect, test } from "@playwright/test";
import { addWish, emptyTheWell, ensureModerator, service, signIn, visitor } from "./helpers";

test.beforeAll(ensureModerator);
test.beforeEach(async ({ context }) => { await emptyTheWell(); await context.setExtraHTTPHeaders(visitor()); });

test("a wish travels from its writer to a stranger and back", async ({ browser }) => {
  test.setTimeout(90_000);
  const open = async () => (await browser.newContext({ extraHTTPHeaders: visitor() })).newPage();
  const wisher = await open();
  const WISH = "I wish the night bus still went as far as the sea.\nJust once more — with you 🌙";
  const REPLY = "I hope you find your way back to that shore. Someone is thinking of you.";

  // Written, folded and dropped, with the full animation playing
  await wisher.goto("/make");
  await expect(wisher.getByPlaceholder("I wish...")).toBeVisible();
  await wisher.getByLabel("Make a wish or get something off your chest").fill(WISH);
  await wisher.getByRole("button", { name: "Let it fall" }).click();
  await expect(wisher.getByRole("heading", { name: "The well has your wish" })).toBeFocused({ timeout: 15_000 });
  const publicUrl = await wisher.getByLabel("Your public link").inputValue();
  const privateUrl = await wisher.getByLabel("Your private link").inputValue();
  expect(publicUrl).toMatch(/\/wish\/[a-z2-9]{12}$/);
  expect(privateUrl).toMatch(/\/keep#[A-Za-z0-9_-]{43}$/);

  // The database holds only the token's hash
  const token = privateUrl.split("#")[1];
  const { data: row } = await service.from("wishes").select("*").single().throwOnError();
  expect(JSON.stringify(row)).not.toContain(token);
  expect(row.owner_token_hash).toBe(createHash("sha256").update(token).digest("hex"));
  expect(row).toMatchObject({ body: WISH, status: "pending" });

  // Before approval a stranger learns nothing, and the owner can already return
  const reader = await open();
  const early = await reader.goto(publicUrl);
  expect(await early!.text()).not.toContain("night bus");
  await expect(reader.getByRole("heading", { name: "This wish is still sinking" })).toBeVisible();
  await wisher.close();
  const owner = await open();
  await owner.goto(privateUrl);
  await expect(owner.getByLabel("Your wish")).toContainText("night bus");
  await expect(owner.getByTestId("wish-status")).toContainText("still reading it");

  // Approved at the desk
  const desk = await open();
  await signIn(desk);
  await desk.goto("/admin/wishes");
  await expect(desk.getByText("night bus")).toBeVisible();
  await desk.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(desk.getByText("Every wish has been read.")).toBeVisible();

  // Drawn by a stranger, who writes back
  await reader.goto("/");
  await expect(reader.getByTestId("wish-counter")).toContainText("1 wish in the well");
  await reader.getByRole("link", { name: "Draw a Wish", exact: true }).click();
  await expect(reader.getByLabel("A wish", { exact: true })).toContainText("night bus", { timeout: 12_000 });
  await reader.getByRole("button", { name: "Leave kindness" }).click();
  await reader.getByLabel("Write them something kind").fill(REPLY);
  await reader.getByRole("button", { name: "Send kindness" }).click();
  await expect(reader.getByRole("heading", { name: "Your kindness is on its way" })).toBeVisible();

  // It waits in the queue until approved
  await owner.reload();
  await expect(owner.getByTestId("wish-status")).toContainText("in the well now");
  await expect(owner.getByText(REPLY)).toHaveCount(0);
  await desk.goto("/admin/responses");
  await desk.getByRole("button", { name: "Approve and deliver" }).click();
  await expect(desk.getByText("Every response has been read.")).toBeVisible();

  // Only the owner sees it
  await owner.reload();
  await expect(owner.getByRole("heading", { name: "Someone wrote back" })).toBeVisible();
  await expect(owner.getByText(REPLY)).toBeVisible();
  const page = await reader.goto(publicUrl);
  const html = await page!.text();
  expect(html).toContain("night bus");
  expect(html).not.toContain(REPLY);
  expect(html).not.toContain(token);

  // And the log remembers who decided what, without the words
  await desk.goto("/admin/log");
  await expect(desk.getByText("Approved a wish")).toBeVisible();
  await expect(desk.getByText("Approved a response")).toBeVisible();
  const { data: log } = await service.from("audit_log").select("*").throwOnError();
  expect(JSON.stringify(log)).not.toContain("night bus");
});

test("drawing again never repeats a wish until all have been seen", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const wishes = ["I wish for snow", "I wish for rain", "I wish for wind", "I wish for thunder", "I wish for fog"];
  for (const wish of wishes) await addWish(wish);
  await addWish("I wish nobody saw this yet", { status: "pending" });
  await page.goto("/draw");
  const note = page.getByLabel("A wish", { exact: true });
  const seen: string[] = [];
  for (let i = 0; i < 12; i++) {
    await expect(note).toBeVisible();
    seen.push((await note.innerText()).trim());
    const reply = page.waitForResponse("**/api/wishes/draw");
    await page.getByRole("button", { name: "Draw another" }).click();
    await reply;
  }
  expect(new Set(seen.slice(0, 5))).toEqual(new Set(wishes));
  seen.forEach((wish, i) => expect(wish).not.toBe(seen[i - 1]));
});

test("an empty well says so", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByTestId("wish-counter")).toContainText("waiting for its first wish");
  await page.goto("/draw");
  await expect(page.getByRole("heading", { name: "The well is quiet" })).toBeVisible();
});

test("a wish holds three responses, and no more", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const wish = await addWish("I wish to be written to");
  await service.from("responses").insert([1, 2, 3, 4].map((n) => ({ wish_id: wish.id, body: `Kind words number ${n}` }))).throwOnError();
  await signIn(page);
  await page.goto("/admin/responses");
  for (let left = 4; left > 1; left--) {
    await page.getByRole("button", { name: "Approve and deliver" }).first().click();
    await expect(page.getByRole("button", { name: "Approve and deliver" })).toHaveCount(left - 1);
  }
  await page.getByRole("button", { name: "Approve and deliver" }).click();
  await expect(page.getByText("already has its full number")).toBeVisible();
  await page.goto(`/wish/${wish.slug}`);
  await expect(page.getByText("all the kindness it can hold")).toBeVisible();
  await expect(page.getByLabel("Write them something kind")).toHaveCount(0);
});

test("a reported wish can be taken down", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const wish = await addWish("I wish something unkind");
  await page.goto(`/wish/${wish.slug}`);
  await page.getByRole("button", { name: "Report this wish" }).click();
  await page.getByLabel("It's hateful or cruel").check();
  await page.getByLabel("Anything we should know?").fill("Please look at this");
  await page.getByRole("button", { name: "Send report" }).click();
  await expect(page.getByRole("heading", { name: "Thank you for telling us" })).toBeVisible();
  await signIn(page);
  await page.goto("/admin/reports");
  await expect(page.getByText("Please look at this")).toBeVisible();
  await page.getByRole("button", { name: "Remove the wish" }).click();
  await expect(page.getByText("No one has reported anything.")).toBeVisible();
  expect((await page.goto(`/wish/${wish.slug}`))!.status()).toBe(404);
  expect((await page.request.get(`/wish/${wish.slug}/card`)).status()).toBe(404);
});

test("featuring, removing, restoring and erasing", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const chosen = await addWish("I wish to be featured");
  for (let i = 0; i < 4; i++) await addWish(`I wish to stay in the background ${i}`);
  await signIn(page);
  await page.goto("/admin/wishes?status=approved");
  await page.getByRole("listitem").filter({ hasText: "I wish to be featured" }).getByRole("button", { name: "Feature on the homepage" }).click();
  await expect(page.getByRole("button", { name: "Stop featuring" })).toBeVisible();
  for (let i = 0; i < 3; i++) { await page.goto("/"); await expect(page.getByRole("figure")).toContainText("I wish to be featured"); }
  await page.goto("/admin/wishes?status=featured");
  await page.getByRole("button", { name: "Remove from the well" }).click();
  await expect(page.getByText("Nothing here yet.")).toBeVisible();
  await page.goto("/");
  await expect(page.getByRole("figure")).toContainText("background");
  await page.goto("/admin/wishes?status=removed");
  await page.getByRole("button", { name: "Put back in the well" }).click();
  await expect(page.getByText("Nothing here yet.")).toBeVisible();
  expect((await page.goto(`/wish/${chosen.slug}`))!.status()).toBe(200);
  await page.goto("/admin/wishes?status=approved");
  page.on("dialog", (d) => d.accept());
  await page.getByRole("listitem").filter({ hasText: "I wish to be featured" }).getByRole("button", { name: "Erase forever" }).click();
  await expect(page.getByText("I wish to be featured")).toHaveCount(0);
  expect((await service.from("wishes").select("id").eq("id", chosen.id)).data).toEqual([]);
});

test("the controls close and reopen the doors", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const wish = await addWish("I wish for a quiet day");
  await signIn(page);
  await page.goto("/admin/controls");
  await page.getByLabel("Accept new wishes").uncheck();
  await page.getByLabel("Accept new responses").uncheck();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.goto("/make");
  await expect(page.getByRole("heading", { name: "The well is resting" })).toBeVisible();
  await page.goto(`/wish/${wish.slug}`);
  await expect(page.getByText("We aren’t taking replies just now")).toBeVisible();
});

test("an owner can report a response, and signing out works", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const token = "t".repeat(43);
  const wish = await addWish("I wish for better manners", { owner_token_hash: createHash("sha256").update(token).digest("hex") });
  await service.from("responses").insert({ wish_id: wish.id, body: "Something not so kind", status: "approved" }).throwOnError();
  await page.goto(`/keep#${token}`);
  await page.getByRole("button", { name: "Report this note" }).click();
  await page.getByLabel("Something else").check();
  await page.getByRole("button", { name: "Send report" }).click();
  await expect(page.getByRole("heading", { name: "Thank you for telling us" })).toBeVisible();
  await signIn(page);
  await page.goto("/admin/reports");
  await page.getByRole("button", { name: "Remove the response" }).click();
  await expect(page.getByText("No one has reported anything.")).toBeVisible();
  await page.goto(`/keep#${token}`);
  await expect(page.getByLabel("Your wish")).toBeVisible();
  await expect(page.getByText("Something not so kind")).toHaveCount(0);
  await page.goto("/admin");
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/login/);
  await page.goto("/admin/wishes");
  await expect(page).toHaveURL(/login/);
});
