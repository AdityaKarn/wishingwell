"use client";

import { useEffect } from "react";
import { useAnimate } from "motion/react";

type Point = { x: number; y: number };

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
  const [scope, animate] = useAnimate<HTMLDivElement>();
  const third = rect.height / 3;

  useEffect(() => {
    const toMouth = () => {
      const m = mouth();
      return { x: m.x - (rect.left + rect.width / 2), y: m.y - (rect.top + rect.height / 2) };
    };
    const scale = 92 / rect.width;
    const fold = { duration: 0.62, ease: [0.45, 0.05, 0.3, 1] as const };
    // Deferred a tick so that a cancelled mount never starts a flight.
    const start = setTimeout(async () => {
      if (way === "in") {
        animate("[data-fold=bottom]", { z: 1, rotateX: [0, 180] }, fold);
        await animate("[data-fold=top]", { z: 2, rotateX: [0, -180] }, { ...fold, delay: 0.42 });
        const to = toMouth();
        await animate(scope.current, { x: [0, to.x * 0.4, to.x], y: [0, Math.min(-50, to.y * 0.1 - 60), to.y - 14], scale: [1, 0.55, scale], rotate: [0, -9, -4] }, { duration: 1.05, ease: "easeInOut" });
      } else {
        const from = toMouth();
        await animate(scope.current, { x: [from.x, from.x * 0.6, 0], y: [from.y, Math.min(from.y - 170, -40), 0], scale: [scale, 0.45, 1], rotate: [8, -10, 0], opacity: [0, 1, 1] }, { duration: 1.35, ease: "easeInOut", times: [0, 0.45, 1] });
        animate("[data-fold=top]", { z: 2, rotateX: [-180, 0] }, fold);
        await animate("[data-fold=bottom]", { z: 1, rotateX: [180, 0] }, { ...fold, delay: 0.32 });
      }
      onDone();
    });
    return () => clearTimeout(start);
  }, [animate, mouth, onDone, rect, scope, way]);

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
    <div aria-hidden="true" style={{ position: "fixed", left: rect.left, top: rect.top, width: rect.width, height: rect.height, zIndex: 40, perspective: 1500, pointerEvents: "none" }}>
      <div ref={scope} style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d", opacity: closed ? 0 : 1 }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: third, height: third }}>{strip(1)}</div>
        <div data-fold="bottom" style={{ position: "absolute", left: 0, right: 0, top: third * 2, height: third, transformOrigin: "50% 0", transformStyle: "preserve-3d", transform: `translateZ(1px) rotateX(${closed ? 180 : 0}deg)` }}>{strip(2)}{back()}</div>
        <div data-fold="top" style={{ position: "absolute", left: 0, right: 0, top: 0, height: third, transformOrigin: "50% 100%", transformStyle: "preserve-3d", transform: `translateZ(2px) rotateX(${closed ? -180 : 0}deg)` }}>{strip(0)}{back(true)}</div>
      </div>
    </div>
  );
}
