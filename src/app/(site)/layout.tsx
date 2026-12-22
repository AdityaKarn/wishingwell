import Link from "next/link";
import { Sky } from "@/components/scene/Sky";
import { StillnessSwitch } from "@/components/ui/MotionPreference";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  const support = env.supportUrl;
  return (
    <div className="flex min-h-svh flex-col">
      <a href="#main" className="tag tag-gold fixed left-4 top-3 z-50 -translate-y-24 focus:translate-y-0">Skip to the page</a>
      <Sky />
      <header className="relative z-20 mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-3 sm:px-8">
        <Link href="/" className="quiet font-serif text-[1.15rem] leading-tight" aria-label="The Wishing Department, home">
          <svg viewBox="0 0 24 24" className="size-6 shrink-0" aria-hidden="true"><path d="M13 2A10 10 0 1 0 21.500 15A8 8 0 1 1 13 2Z" fill="#ecca85" /></svg>
          <span className="hidden min-[420px]:inline">The Wishing Department</span>
        </Link>
        <nav aria-label="Main" className="flex gap-5 text-[.98rem] sm:gap-8">
          <Link className="quiet link decoration-transparent" href="/make">Make a wish</Link>
          <Link className="quiet link decoration-transparent" href="/draw">Draw a wish</Link>
          <Link className="quiet link decoration-transparent" href="/#about">About</Link>
        </nav>
      </header>
      <main id="main" className="relative flex min-h-[calc(100svh-68px)] flex-1 flex-col">{children}</main>
      <footer className="relative z-10 bg-midnight/85 px-5 py-8 text-[.95rem] text-haze sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 md:flex-row md:items-center md:justify-between md:gap-8">
          <p className="max-w-md">
            If your wish is a heavy one, you don&rsquo;t have to carry it alone.{" "}
            <a className="link text-candle" href="https://findahelpline.com" rel="noreferrer" target="_blank">Find someone to talk to</a>, wherever you are.
          </p>
          <div className="flex flex-wrap items-center gap-x-7">
            <Link className="quiet link" href="/rules">House rules and privacy</Link>
            {support && <a className="quiet link" href={support} rel="noreferrer" target="_blank">Buy me a coffee</a>}
            <StillnessSwitch />
          </div>
        </div>
      </footer>
    </div>
  );
}
