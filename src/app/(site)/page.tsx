import Link from "next/link";
import { Doodle, Envelope, Star } from "@/components/scene/Doodles";
import { WellInvitation } from "@/components/scene/WellInvitation";
import { WishCounter } from "@/components/ui/WishCounter";
import { env } from "@/lib/env";
import { countApprovedWishes, getFeaturedWish } from "@/lib/wishes";

/** The page still stands if the database is out of reach; the live parts step aside. */
async function orNull<T>(work: Promise<T>): Promise<T | null> {
  try { return await work; } catch (error) { console.error(error); return null; }
}

const STEPS = [
  { art: "note", title: "You write it down", text: "A wish, or something you've been carrying. No name and no account. Just a piece of paper, folded and dropped into the well." },
  { art: "eye", title: "Someone reads it first", text: "A person checks every wish and every reply before anyone else sees it, so this stays a gentle place." },
  { art: "key", title: "You keep the only key", text: "You get a private link. If a stranger writes back, their words wait for you there. Nobody else can open it, and we can't replace it." },
] as const;

/** A dab of paint with a pencil drawing over the top. */
function StepArt({ kind }: { kind: (typeof STEPS)[number]["art"] }) {
  const [paint, line] = {
    note: ["#8a3f73", "M42 24L98 18L106 96L50 102ZM43 38L99 32M55 54l36-4M57 66l36-4M58 79l22-2M22 40c-8 2-10 10-4 14M124 78c8 0 10-8 6-12"],
    eye: ["#4c6d2a", "M24 62C46 34 98 32 122 60C98 88 48 90 24 62ZM73 44a17 17 0 1 0 .1 0M73 54a7 7 0 1 0 .1 0M38 40L30 28M58 32L54 18M84 31L86 17M106 38L114 26"],
    key: ["#4d52b8", "M44 38a22 22 0 1 0 .1 0M44 50a9 9 0 1 0 .1 0M66 62L128 66M112 65L111 82M124 66L123 86M100 64l-1 12M92 28l4-8M110 34l8-6"],
  }[kind];
  return (
    <svg viewBox="0 0 148 120" className="h-28 w-36 shrink-0" aria-hidden="true">
      <path d="M36 22C62 4 108 8 126 36C142 64 122 104 84 108C46 112 14 92 14 62C14 44 22 32 36 22Z" fill={paint} />
      <path d={line} fill="none" stroke="#fdf6e3" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default async function Home() {
  const [count, featured] = await Promise.all([orNull(countApprovedWishes()), orNull(getFeaturedWish())]);
  const support = env.supportUrl;

  return (
    <>
      <section className="relative isolate overflow-hidden pb-14 lg:pb-16">
        <Doodle kind="hills" weight={2} className="absolute inset-x-0 bottom-0 -z-10 h-[34%] w-full lg:h-[38%]" />
        <Doodle kind="swoop" className="absolute -left-10 top-0 -z-10 hidden w-72 lg:[@media(min-height:860px)]:block" />
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] px-5 sm:px-8 lg:min-h-[max(620px,calc(100svh-68px))] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.02fr)] lg:items-center lg:gap-16">
          <div className="relative z-10 pt-5 text-center sm:pt-9 lg:pb-10 lg:pt-0 lg:text-left">
            <Star className="absolute bottom-[42%] right-[2%] w-8 max-lg:hidden" />
            <h1 className="text-[clamp(3.1rem,13vw,6.4rem)] leading-[.98] lg:text-[clamp(4.6rem,7.4vw,6.6rem)]">The Wishing Well</h1>
            <p className="mx-auto mt-4 max-w-[27rem] text-[1.08rem] sm:text-[1.2rem] lg:mx-0 lg:mt-6">
              Whisper a wish into the water. Find one a stranger left behind, and send a few kind words down after it.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3 lg:mt-9 lg:justify-start">
              <Link href="/make" className="tag tag-poppy max-[380px]:px-5">Make a Wish</Link>
              <Link href="/draw" className="tag tag-plain max-[380px]:px-5">Draw a Wish</Link>
            </div>
            <WishCounter initial={count} />
            <div className="mt-6 hidden items-end gap-5 lg:flex"><Doodle kind="flower" className="h-24" /><Doodle kind="tuft" className="w-14" /><Doodle kind="posy" className="h-16" /><Doodle kind="tuft" className="w-10" /></div>
          </div>
          <WellInvitation className="relative mx-auto mt-9 w-[min(86%,430px)] lg:mt-0 lg:w-[min(94%,calc((100svh-120px)*.887),560px)]" />
        </div>
      </section>

      <section aria-labelledby="featured" className="meadow grid min-h-[46rem] place-items-center px-5 py-24 md:min-h-[52rem]">
        <figure className="paper w-full max-w-lg -rotate-[1.2deg] px-7 pb-10 pt-9 text-center sm:px-12">
          <h2 id="featured" className="text-[1.9rem] sm:text-[2.2rem]">{featured ? "Found floating near the top" : "The water is still"}</h2>
          {featured ? (
            <blockquote className={`hand mt-5 text-left ${featured.body.length > 260 ? "text-[1.12rem]" : "text-[1.4rem]"}`}>{featured.body}</blockquote>
          ) : (
            <p className="mt-3">No wishes have surfaced yet. The very first one could be yours.</p>
          )}
          <Link href={featured ? `/wish/${featured.slug}` : "/make"} className="tag tag-poppy mt-7">{featured ? "Write back to them" : "Make a Wish"}</Link>
          <Envelope className="drift absolute -right-3 -top-9 w-20 sm:-right-9 sm:w-24" />
        </figure>
      </section>

      <section id="about" aria-labelledby="about-title" className="relative scroll-mt-4 overflow-hidden px-5 pb-24 pt-20 sm:px-8">
        <Doodle kind="cloud" className="absolute right-[7%] top-14 hidden w-44 md:block" /><Doodle kind="bird" className="absolute right-[23%] top-44 hidden w-14 md:block" />
        <div className="relative mx-auto max-w-6xl">
          <div className="max-w-2xl">
            <h2 id="about-title" className="text-[2.5rem] sm:text-[3.3rem]">About the well</h2>
            <p className="mt-5 text-[1.12rem]">
              Most wishes are never said out loud. This is a small place to put one down, and to find out that somebody else heard it. There are no profiles, no likes and no names. Only notes, and the people kind enough to answer them.
            </p>
          </div>
          <ol className="mt-14 grid gap-12 md:grid-cols-3 md:gap-10">
            {STEPS.map((step) => (
              <li key={step.art} className="flex flex-col items-start gap-4">
                <StepArt kind={step.art} />
                <div><h3 className="text-[1.7rem]">{step.title}</h3><p className="mt-2">{step.text}</p></div>
              </li>
            ))}
          </ol>
          {support && (
            <div className="mt-20 flex flex-col items-start gap-5 border-t-2 border-dashed border-peri/60 pt-10 sm:flex-row sm:items-center sm:justify-between">
              <p className="max-w-lg text-[1.12rem]"><span className="font-serif text-[1.8rem]">Keep the water clear.</span><br />The well runs on goodwill and hot drinks. If it made your day a little softer, you can help look after it.</p>
              <a href={support} target="_blank" rel="noreferrer" className="tag tag-plain shrink-0">Buy Me a Coffee</a>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
