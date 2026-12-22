import type { Metadata } from "next";
import Link from "next/link";
import { MakeWish } from "@/components/wish/MakeWish";
import { getSettings } from "@/lib/wishes";

export const metadata: Metadata = { title: "Make a wish", description: "Write a wish, fold it up and let it fall. No name needed." };

export default async function MakePage() {
  const { wishes_open } = await getSettings();
  if (!wishes_open) {
    return (
      <div className="mx-auto my-auto max-w-lg px-5 py-24 text-center">
        <h1 className="text-[2.6rem]">The well is resting</h1>
        <p className="mt-4 text-haze">We aren&rsquo;t taking new wishes just now. There are still plenty waiting to be read.</p>
        <Link href="/draw" className="tag tag-gold mt-7">Draw a Wish</Link>
      </div>
    );
  }
  return <MakeWish />;
}
