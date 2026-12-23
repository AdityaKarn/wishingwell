"use client";

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Folding } from "@/components/scene/Folding";
import { isSceneReady, sceneReady } from "@/components/scene/ready";
import { Stage } from "@/components/scene/Stage";
import type { WellHandle } from "@/components/scene/Well";
import { useStill } from "@/components/ui/MotionPreference";
import { RequestError, send } from "@/lib/client";
import { Paper, PaperText } from "./Paper";
import { ReplyForm } from "./ReplyForm";
import { ReportDialog } from "./ReportDialog";
import { ShareBar } from "./ShareBar";

type Wish = { slug: string; body: string; full: boolean };
type Draw = { wish: Wish | null; responsesOpen?: boolean };
type Phase = "drawing" | "rising" | "open" | "returning" | "empty" | "error";
type Rect = { left: number; top: number; width: number; height: number };

const SEEN = "wd:seen";
const readSeen = (): string[] => { try { return JSON.parse(sessionStorage.getItem(SEEN) ?? "[]"); } catch { return []; } };
const rememberSeen = (slug: string) => {
  try { sessionStorage.setItem(SEEN, JSON.stringify([...readSeen().filter((s) => s !== slug), slug].slice(-200))); } catch {}
};

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function DrawWish() {
  const [phase, setPhase] = useState<Phase>("drawing");
  const [draw, setDraw] = useState<Draw | null>(null);
  const [error, setError] = useState("");
  const [rect, setRect] = useState<Rect | null>(null);
  const [replying, setReplying] = useState(false);
  const { still } = useStill();
  const well = useRef<WellHandle>(null);
  const paper = useRef<HTMLElement>(null);
  const started = useRef(false);
  const wish = draw?.wish;

  const mouth = useCallback(() => well.current!.mouth(), []);

  const fetchWish = useCallback(async () => {
    setPhase("drawing");
    setReplying(false);
    window.scrollTo({ top: 0, behavior: "instant" });
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches || "still" in document.documentElement.dataset;
    // The show starts only when all of it is on stage: the well, the meadow and the handwriting.
    const show = async () => {
      if (calm) return;
      if (!isSceneReady()) { await sceneReady(); await pause(650); }
      well.current?.stir();
      await pause(1000);
    };
    try {
      const [result] = await Promise.all([
        send<Draw>("/api/wishes/draw", { seen: readSeen() }),
        show(),
      ]);
      setDraw(result);
      if (!result.wish) return setPhase("empty");
      rememberSeen(result.wish.slug);
      setPhase(calm ? "open" : "rising");
    } catch (e) {
      setError(e instanceof RequestError ? e.message : "The bucket came up empty. Please try again.");
      setPhase("error");
    }
  }, []);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    fetchWish();
  }, [fetchWish]);

  const measure = () => {
    const box = paper.current!.getBoundingClientRect();
    setRect({ left: box.left, top: box.top, width: box.width, height: box.height });
  };
  useLayoutEffect(() => { if (phase === "rising") measure(); }, [phase]);
  useEffect(() => { if (phase === "open") paper.current?.focus({ preventScroll: true }); }, [phase]);

  const unfolded = useCallback(() => { setRect(null); setPhase("open"); }, []);
  const refolded = useCallback(async () => { setRect(null); await well.current?.drop("note"); fetchWish(); }, [fetchWish]);

  const again = () => {
    if (still) return fetchWish();
    window.scrollTo({ top: 0, behavior: "instant" });
    measure();
    setPhase("returning");
  };

  return (
    <>
      <Stage ref={well} raised={phase !== "open" && phase !== "empty"} />
      <div className="mx-auto w-full max-w-xl px-5 pb-40 pt-3 text-center sm:pt-6">
        <h1 className={phase === "open" ? "sr-only" : `text-[2.3rem] transition-opacity duration-500 sm:text-[3rem] ${phase === "rising" || phase === "returning" ? "opacity-0" : ""}`}>
          {phase === "empty" ? "The well is quiet" : phase === "error" ? "The rope slipped" : phase === "open" ? "A wish from the well" : "Something is coming up"}
        </h1>
        <p className="sr-only" role="status">{phase === "drawing" ? "Drawing a wish." : phase === "open" ? "A wish has arrived." : ""}</p>

        {phase === "empty" && (<><p className="mx-auto mt-4 max-w-sm text-mist">There are no wishes to draw yet. Leave the first, and somebody will find it.</p><Link href="/make" className="tag tag-poppy mt-7">Make a Wish</Link></>)}
        {phase === "error" && (<><p role="alert" className="mx-auto mt-4 max-w-sm">{error}</p><button type="button" className="tag tag-poppy mt-7" onClick={fetchWish}>Try again</button></>)}

        {wish && (phase === "rising" || phase === "open" || phase === "returning") && (
          <div className={phase === "open" ? "" : "absolute inset-x-5 top-3 mx-auto max-w-[33.5rem] sm:top-6"}>
            <Paper ref={paper} body={wish.body} hidden={phase !== "open"} className="text-left" />
            <div className={phase === "open" ? "" : "invisible"}>
              {replying ? (
                <div className="mt-6"><ReplyForm slug={wish.slug} autoFocus /></div>
              ) : wish.full ? (
                <p className="hush mx-auto mt-6 w-fit px-5 py-3">This wish has received all the kindness it can hold.</p>
              ) : draw?.responsesOpen === false ? (
                <p className="hush mx-auto mt-6 w-fit px-5 py-3">We aren&rsquo;t taking replies just now.</p>
              ) : null}
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {!replying && !wish.full && draw?.responsesOpen !== false && <button type="button" className="tag tag-poppy" onClick={() => setReplying(true)}>Leave kindness</button>}
                <button type="button" className="tag tag-plain" onClick={again}>Draw another</button>
              </div>
              <ShareBar slug={wish.slug} className="mt-6"><ReportDialog key={wish.slug} target={{ type: "wish", slug: wish.slug }} /></ShareBar>
            </div>
          </div>
        )}
      </div>
      {rect && wish && (
        <Folding key={`${wish.slug}-${phase}`} rect={rect} way={phase === "returning" ? "in" : "out"} mouth={mouth} onDone={phase === "returning" ? refolded : unfolded}>
          <div className="paper text-left" style={{ minHeight: rect.height }}><PaperText body={wish.body} /></div>
        </Folding>
      )}
    </>
  );
}
