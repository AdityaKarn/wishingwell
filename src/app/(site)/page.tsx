import Link from "next/link";
import { WellInvitation } from "@/components/scene/WellInvitation";
import { Envelope, FoldedNote, Hills, Moon } from "@/components/scene/Sky";
import { WishCounter } from "@/components/ui/WishCounter";
import { env } from "@/lib/env";
import { countApprovedWishes, getFeaturedWish } from "@/lib/wishes";

/** The page still stands if the database is out of reach; the live parts step aside. */
async function orNull<T>(work: Promise<T>): Promise<T | null> {
  try { return await work; } catch (error) { console.error(error); return null; }
}

const STEPS = [
  { art: "letter", title: "You write it down", text: "No name, no account. Just a wish on a piece of paper, folded and dropped into the well." },
  { art: "lantern", title: "Someone reads it by lantern light", text: "A person checks every wish and every reply before anyone else sees it, so this stays a gentle place." },
  { art: "key", title: "You keep the only key", text: "You get a private link. If a stranger writes back, their words wait for you there. Nobody else can open it, and we can't replace it." },
] as const;

function StepArt({ kind }: { kind: (typeof STEPS)[number]["art"] }) {
  if (kind === "letter") return <FoldedNote className="h-28 -rotate-6" />;
  if (kind === "lantern")
    return (
      <svg viewBox="0 0 100 130" className="h-32" aria-hidden="true">
        <circle cx="50" cy="76" r="50" fill="#f1d79b" opacity=".13" /><circle cx="50" cy="76" r="34" fill="#f1d79b" opacity=".16" />
        <path d="M50 4a12 12 0 0 1 0 24a12 12 0 0 1 0-24" fill="none" stroke="#c9a35b" strokeWidth="4" />
        <path d="M24 46Q50 14 76 46Z" fill="#c9a35b" /><path d="M50 22Q66 28 76 46H58Z" fill="#e6c88a" />
        <rect x="27" y="46" width="46" height="60" rx="4" fill="#ffe9b0" /><path d="M50 60q-15 20 0 36q15-16 0-36z" fill="#fffbe8" />
        <path d="M28 46v60M50 46v12M72 46v60" stroke="#a88243" strokeWidth="4" /><rect x="21" y="104" width="58" height="11" rx="4" fill="#c9a35b" />
      </svg>
    );
  return (
    <svg viewBox="0 0 140 120" className="h-28" aria-hidden="true">
      <g transform="rotate(-24 70 60)">
        <path d="M40 34A25 25 0 1 0 55 78A19 19 0 1 1 40 34Z" fill="#ecca85" />
        <path d="M54 54H128V66H54Z" fill="#c9a35b" /><path d="M54 54H128V58H54Z" fill="#f1d79b" />
        <path d="M100 66h9v17h-9zM115 66h9v23h-9z" fill="#c9a35b" />
      </g>
    </svg>
  );
}

export default async function Home() {
  const [count, featured] = await Promise.all([orNull(countApprovedWishes()), orNull(getFeaturedWish())]);
  const support = env.supportUrl;

  return (
    <>
      <section className="relative isolate -mt-[68px] overflow-hidden pt-[68px]">
        <Moon className="absolute -right-20 top-[24.5rem] -z-10 w-64 sm:right-[2%] sm:top-[22rem] sm:w-96 lg:top-2 lg:right-[1%] lg:w-[30rem]" />
        <Hills className="absolute inset-x-0 bottom-0 -z-10 h-[38%] w-full" />
        <div className="mx-auto grid max-w-6xl px-5 sm:px-8 lg:min-h-[max(640px,calc(100svh-68px))] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:gap-6">
          <div className="relative z-10 pt-6 text-center sm:pt-10 lg:self-center lg:pb-24 lg:pt-0 lg:text-left">
            <h1 className="text-[clamp(2.9rem,11.5vw,5.6rem)] lg:text-[clamp(4.2rem,6.4vw,5.6rem)]">The Wishing Department</h1>
            <p className="mx-auto mt-4 max-w-[27rem] text-[1.08rem] text-haze sm:text-[1.2rem] lg:mx-0 lg:mt-6">
              Whisper a wish into the well. Find one a stranger left behind, and send a few kind words down after it.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3 lg:mt-9 lg:justify-start">
              <Link href="/make" className="tag tag-gold max-[380px]:px-5">Make a Wish</Link>
              <Link href="/draw" className="tag tag-dusk max-[380px]:px-5">Draw a Wish</Link>
            </div>
            <WishCounter initial={count} />
          </div>
          <WellInvitation className="relative mx-auto -mt-1 w-[min(100%,460px)] lg:mb-2 lg:mt-0 lg:w-[min(100%,calc((100svh-90px)*.84),640px)] lg:self-end" />
        </div>
      </section>

      <section aria-labelledby="featured" className="relative z-10 bg-dusk px-5 pb-20 pt-14 sm:px-8 lg:pb-28">
        <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-[minmax(0,.8fr)_minmax(0,1fr)]">
          <div className="text-center md:text-left">
            <h2 id="featured" className="text-[2.3rem] sm:text-[3rem]">{featured ? "Found floating near the top" : "The water is still tonight"}</h2>
            <p className="mx-auto mt-4 max-w-sm text-haze md:mx-0">
              {featured ? "Someone, somewhere, let go of this one. They'd be glad to know it was read." : "No wishes have surfaced yet. The very first one could be yours."}
            </p>
            <Link href={featured ? `/wish/${featured.slug}` : "/make"} className="tag tag-gold mt-6">{featured ? "Write back to them" : "Make a Wish"}</Link>
          </div>
          {featured ? (
            <figure className="paper mx-auto w-full max-w-md rotate-[1.6deg] px-7 py-10 sm:px-10">
              <blockquote className={`hand ${featured.body.length > 260 ? "text-[1.12rem]" : "text-[1.4rem]"}`}>{featured.body}</blockquote>
              <Envelope className="drift absolute -bottom-9 -right-3 w-24 sm:-right-10" />
            </figure>
          ) : (
            <Envelope className="drift mx-auto w-52" />
          )}
        </div>
      </section>

      <section id="about" aria-labelledby="about-title" className="relative z-10 scroll-mt-4 bg-[linear-gradient(#232456,#191b43)] px-5 pb-24 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <h2 id="about-title" className="text-[2.3rem] sm:text-[3rem]">About the department</h2>
            <p className="mt-5 text-[1.12rem] text-haze">
              Most wishes are never said out loud. This is a small place to put one down, and to find out that somebody else heard it. There are no profiles, no likes and no names. Only notes, and the people kind enough to answer them.
            </p>
          </div>
          <ol className="mt-14 grid gap-12 md:grid-cols-3 md:gap-10">
            {STEPS.map((step) => (
              <li key={step.art} className="flex items-start gap-6 md:block">
                <div className="flex w-24 shrink-0 justify-center md:h-36 md:w-auto md:items-end md:justify-start"><StepArt kind={step.art} /></div>
                <div className="md:mt-6">
                  <h3 className="text-[1.55rem]">{step.title}</h3>
                  <p className="mt-2 text-haze">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          {support && (
            <div className="mt-20 flex flex-col items-start gap-5 border-t border-lavender/25 pt-10 sm:flex-row sm:items-center sm:justify-between">
              <p className="max-w-lg text-[1.12rem] text-haze"><span className="font-serif text-[1.6rem] text-cream">Keep the lantern lit.</span><br />The department runs on goodwill and hot drinks. If it made your night a little softer, you can help with the oil.</p>
              <a href={support} target="_blank" rel="noreferrer" className="tag tag-dusk shrink-0">Buy Me a Coffee</a>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
