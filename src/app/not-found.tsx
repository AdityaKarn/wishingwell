import Link from "next/link";
import { Moon, Sky } from "@/components/scene/Sky";

export const metadata = { title: "Nothing here" };

export default function NotFound() {
  return (
    <main className="grid min-h-svh place-items-center px-5 text-center">
      <Sky />
      <div>
        <Moon className="mx-auto w-44" />
        <h1 className="text-[2.8rem]">Only moonlight here</h1>
        <p className="mx-auto mt-3 max-w-sm">This note may have been taken out of the well, or the link may be missing a letter.</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3"><Link className="tag tag-gold" href="/draw">Draw a Wish</Link><Link className="tag tag-dusk" href="/">Back to the well</Link></div>
      </div>
    </main>
  );
}
