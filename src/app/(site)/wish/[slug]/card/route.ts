import { wishImage } from "@/lib/card";
import { withinLimit } from "@/lib/security";
import { getPublicWish } from "@/lib/wishes";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  if (!(await withinLimit(request.headers, { name: "card", max: 30, seconds: 600 }))) return new Response("Please try again a little later.", { status: 429 });
  const wish = await getPublicWish((await params).slug);
  if (wish?.state !== "approved") return new Response("Not found", { status: 404 });
  return wishImage(wish.body, "card", {
    // Never cached publicly, so a removed wish stops being served at once.
    "Cache-Control": "private, no-store",
    "Content-Disposition": `attachment; filename="wish-${wish.slug}.png"`,
    "X-Robots-Tag": "noindex",
  });
}
