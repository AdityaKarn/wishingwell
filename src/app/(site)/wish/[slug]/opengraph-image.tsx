import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { wishImage } from "@/lib/card";
import { getPublicWish } from "@/lib/wishes";

export const alt = "A handwritten wish beside a moonlit well";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-dynamic";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const wish = await getPublicWish((await params).slug);
  const headers = { "Cache-Control": "public, max-age=300" };
  if (wish?.state === "approved") return wishImage(wish.body, "preview", headers);
  // Waiting, declined or missing: show the site's own picture and reveal nothing.
  const picture = await readFile(join(process.cwd(), "src/app/opengraph-image.jpg"));
  return new Response(new Uint8Array(picture), { headers: { ...headers, "Content-Type": "image/jpeg" } });
}
