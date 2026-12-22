import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Stage } from "@/components/scene/Stage";
import { PublicWish } from "@/components/wish/PublicWish";
import { getPublicWish, getSettings } from "@/lib/wishes";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const wish = await getPublicWish((await params).slug);
  if (wish?.state !== "approved") return { title: "A wish", robots: { index: false } };
  const start = Array.from(wish.body.replace(/\s+/g, " "));
  const excerpt = start.length > 150 ? `${start.slice(0, 149).join("")}…` : start.join("");
  const title = "A wish from the well";
  return { title, description: excerpt, openGraph: { title, description: excerpt, type: "article", url: `/wish/${wish.slug}` }, twitter: { card: "summary_large_image", title, description: excerpt } };
}

export default async function WishPage({ params }: Props) {
  const [wish, settings] = await Promise.all([getPublicWish((await params).slug), getSettings()]);
  if (!wish) notFound();
  return (
    <>
      <Stage raised={false} />
      <div className="mx-auto w-full max-w-xl px-5 pb-40 pt-3 text-center sm:pt-6">
        {wish.state === "pending" ? (
          <div className="pt-12">
            <h1 className="text-[2.6rem] sm:text-[3.2rem]">This wish is still sinking</h1>
            <p className="mx-auto mt-4 max-w-sm">Someone at the department reads every wish before it can be shared. Please come back a little later.</p>
            <Link href="/draw" className="tag tag-gold mt-7">Draw another wish</Link>
          </div>
        ) : (
          <PublicWish wish={wish} responsesOpen={settings.responses_open} />
        )}
      </div>
    </>
  );
}
