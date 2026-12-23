// Repaints public/art. Usage: node scripts/art/render.mjs [name ...]
import { readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";

const code = await readFile(new URL("paint.js", import.meta.url), "utf8");
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await browser.newPage();
await page.addScriptTag({ content: code });
const names = process.argv.length > 2 ? process.argv.slice(2) : await page.evaluate(() => Object.keys(window.PAINTINGS));
for (const name of names) {
  const data = await page.evaluate((n) => window.PAINTINGS[n]().toDataURL("image/webp", n === "night-paper" ? 0.8 : n.startsWith("well") ? 0.86 : 0.74), name);
  const bytes = Buffer.from(data.split(",")[1], "base64");
  await writeFile(new URL(`../../public/art/${name}.webp`, import.meta.url), bytes);
  console.log(name, `${Math.round(bytes.length / 1024)} KB`);
}
await browser.close();
