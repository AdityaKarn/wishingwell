"use client";

import { useEffect, useRef } from "react";

type Point = { x: number; y: number };

const FOLD = { duration: 640, easing: "cubic-bezier(.45,.05,.3,1)", fill: "both" } as const;
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** One unbroken arc between the well and the page. Sampled, so the browser can fly it off the main thread. */
function arc(from: Point, to: Point, small: number, way: "in" | "out") {
  const peak = { x: (from.x + to.x) / 2, y: Math.min(from.y, to.y) - 190 };
  return Array.from({ length: 41 }, (_, i) => {
    const time = i / 40;
    const t = time * time * (3 - 2 * time); // gentle at both ends, never pausing between
    const at = (a: number, b: number, c: number) => (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t * t * c;
    const near = way === "out" ? t : 1 - t;
    const scale = small + (1 - small) * near ** 1.4;
    const tilt = Math.sin(near * Math.PI) * -9 + (1 - near) * 5;
    return { transform: `translate(${at(from.x, peak.x, to.x).toFixed(2)}px, ${at(from.y, peak.y, to.y).toFixed(2)}px) rotate(${tilt.toFixed(2)}deg) scale(${scale.toFixed(4)})` };
  });
}

/**
 * A sheet of paper that folds itself in three and flies to the well, or flies
 * out and unfolds. It floats above the page over `rect`, where the real,
 * readable note sits hidden until this has finished.
 */
export function Folding({ rect, way, mouth, onDone, children }: {
  rect: { left: number; top: number; width: number; height: number };
  way: "in" | "out";
  mouth: () => Point;
  onDone: () => void;
  children: React.ReactNode;
}) {
  const sheet = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const bottom = useRef<HTMLDivElement>(null);
  const third = rect.height / 3;

  useEffect(() => {
    let cancelled = false;
    const running: Animation[] = [];
    const play = (element: HTMLElement, frames: Keyframe[], options: KeyframeAnimationOptions) => {
      const animation = element.animate(frames, options);
      running.push(animation);
      return animation.finished;
    };
    const turn = (element: HTMLElement, lift: number, from: number, to: number, delay = 0) =>
      play(element, [from, to].map((angle) => ({ transform: `translateZ(${lift}px) rotateX(${angle}deg)` })), { ...FOLD, delay });
    const fly = (from: Point, to: Point) => play(sheet.current!, arc(from, to, 92 / rect.width, way), { duration: 1250, fill: "both" });

    (async () => {
      // Let the sheet be painted once first, so its opening frames aren't dropped.
      await nextFrame();
      await nextFrame();
      if (cancelled) return;
      const m = mouth();
      const well = { x: m.x - (rect.left + rect.width / 2), y: m.y - (rect.top + rect.height / 2) - 14 };
      const home = { x: 0, y: 0 };
      if (way === "in") {
        await Promise.all([turn(bottom.current!, 1, 0, 180), turn(top.current!, 2, 0, -180, 400)]);
        await fly(home, well);
      } else {
        play(sheet.current!.parentElement!, [{ opacity: 0 }, { opacity: 1 }], { duration: 220, fill: "both" });
        await fly(well, home);
        await Promise.all([turn(top.current!, 2, -180, 0), turn(bottom.current!, 1, 180, 0, 300)]);
      }
      if (!cancelled) onDone();
    })().catch(() => {}); // Cancelling rejects the animations; there is nothing left to do.
    return () => { cancelled = true; running.forEach((animation) => animation.cancel()); };
  }, [mouth, onDone, rect, way]);

  const closed = way === "out";
  const strip = (i: number) => (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", backfaceVisibility: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: -third * i, width: rect.width, height: rect.height }}>{children}</div>
    </div>
  );
  const back = (seal?: boolean) => (
    <div className="paper-back" style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden", transform: "rotateX(180deg)", display: "grid", placeItems: "center", boxShadow: "0 0 0 1px rgb(120 95 60 / .16) inset" }}>
      {seal && <svg viewBox="-20 -20 40 40" width={Math.min(76, third * 0.6)} style={{ transform: "rotateX(180deg)" }}><circle r="18" fill="#c63f28" /><circle r="14" fill="none" stroke="#93291a" strokeWidth="1.5" /><path d="M0-10Q1.600-1.600 10 0Q1.600 1.600 0 10Q-1.600 1.600-10 0Q-1.600-1.600 0-10Z" fill="#fde2c8" /></svg>}
    </div>
  );

  return (
    <div aria-hidden="true" style={{ position: "fixed", left: rect.left, top: rect.top, width: rect.width, height: rect.height, zIndex: 40, perspective: 1500, pointerEvents: "none", opacity: closed ? 0 : 1 }}>
      <div ref={sheet} style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", willChange: "transform" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: third, height: third }}>{strip(1)}</div>
        <div ref={bottom} style={{ position: "absolute", left: 0, right: 0, top: third * 2, height: third, transformOrigin: "50% 0", transformStyle: "preserve-3d", transform: `translateZ(1px) rotateX(${closed ? 180 : 0}deg)` }}>{strip(2)}{back()}</div>
        <div ref={top} style={{ position: "absolute", left: 0, right: 0, top: 0, height: third, transformOrigin: "50% 100%", transformStyle: "preserve-3d", transform: `translateZ(2px) rotateX(${closed ? -180 : 0}deg)` }}>{strip(0)}{back(true)}</div>
      </div>
    </div>
  );
}
