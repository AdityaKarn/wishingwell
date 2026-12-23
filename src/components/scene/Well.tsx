"use client";

import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { motion } from "motion/react";
import { starPath, WELL } from "./geometry";

export type WellHandle = {
  /** The middle of the well's mouth, in screen pixels. */
  mouth(): { x: number; y: number };
  /** Drops a coin or a folded note in, and resolves as it reaches the water. */
  drop(what: "coin" | "note"): Promise<void>;
  /** The water leaps up in glowing arcs, as something arrives or leaves. */
  stir(): void;
};

const { cx, rimY, innerRx, innerRy, waterY, beamY } = WELL;

const DUST = Array.from({ length: 16 }, (_, i) => ({
  x: Math.round(Math.sin(i * 2.4) * 130),
  rise: 90 + ((i * 53) % 210),
  size: 5 + ((i * 7) % 11),
  delay: ((i * 13) % 10) / 20,
}));

/** Fountain arcs: up from the middle and over to either side. */
const JETS = [[-104, 150], [-54, 215], [54, 215], [104, 150]].map(([reach, height]) => `M${cx} ${waterY}C${cx + reach * 0.12} ${waterY - height * 1.3} ${cx + reach} ${waterY - height * 1.25} ${cx + reach} ${waterY + 4}`);

/** Resting glints on the water, always there. */
const GLINTS = [[252, 492, 9, 0], [356, 506, 7, 1.6], [398, 490, 10, 3.1], [300, 514, 6, 2.3], [330, 476, 5, 4]];

export const Well = forwardRef<WellHandle, { className?: string }>(function Well({ className }, ref) {
  const mouthRef = useRef<SVGEllipseElement>(null);
  const [falling, setFalling] = useState<{ key: number; what: "coin" | "note"; done: () => void } | null>(null);
  const [stirs, setStirs] = useState<number[]>([]);
  const counter = useRef(0);

  const stir = () => {
    const key = ++counter.current;
    setStirs((all) => [...all.slice(-2), key]);
    setTimeout(() => setStirs((all) => all.filter((k) => k !== key)), 2600);
  };

  useImperativeHandle(ref, () => ({
    mouth() {
      const box = mouthRef.current!.getBoundingClientRect();
      return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    },
    drop: (what) =>
      new Promise((resolve) => {
        setFalling({ key: ++counter.current, what, done: () => { setFalling(null); stir(); resolve(); } });
      }),
    stir,
  }));

  return (
    <div className={`well ${className ?? ""}`} aria-hidden="true">
    {/* The paintings are layers of their own, so only the small moving parts between them are redrawn. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src="/art/well-back.webp" alt="" />
    <svg viewBox="0 0 640 760" focusable="false" overflow="visible">
      <defs>
        <radialGradient id="w-glow"><stop offset="0" stopColor="#a9efff" stopOpacity=".55" /><stop offset="1" stopColor="#6fc8f5" stopOpacity="0" /></radialGradient>
        <clipPath id="w-opening"><path d={`M${cx - innerRx} -200V${rimY}A${innerRx} ${innerRy} 0 0 0 ${cx + innerRx} ${rimY}V-200Z`} /></clipPath>
        <clipPath id="w-mouth"><ellipse cx={cx} cy={rimY} rx={innerRx} ry={innerRy} /></clipPath>
      </defs>

      <ellipse ref={mouthRef} cx={cx} cy={rimY} rx={innerRx} ry={innerRy} fill="none" />

      <g clipPath="url(#w-mouth)" fill="none" stroke="#f1feff" strokeWidth="3">
        {stirs.flatMap((key) => [0, 1, 2].map((i) => (
          <ellipse key={`${key}-${i}`} className="stir-ring" style={{ animationDelay: `${i * 0.3}s` }} cx={cx} cy={waterY} rx="160" ry="40" vectorEffect="non-scaling-stroke" />
        )))}
      </g>
      <g fill="#fff">
        {GLINTS.map(([x, y, r, delay]) => <path key={x} className="twinkle" style={{ animationDelay: `-${delay}s` }} transform={`translate(${x} ${y})`} d={starPath(r)} />)}
      </g>
      <ellipse className="well-glow" cx={cx} cy={rimY - 26} rx="215" ry="120" fill="url(#w-glow)" />

      {/* Rope and bucket */}
      <g className="well-bucket" strokeLinejoin="round" strokeLinecap="round">
        <path d={`M320 ${beamY + 8}V352`} stroke="#4a382e" strokeWidth="7" /><path d={`M320 ${beamY + 8}V352`} stroke="#d8b988" strokeWidth="4" strokeDasharray="7 3" />
        <path d="M286 382Q288 350 320 350T354 382" fill="none" stroke="#3a4650" strokeWidth="4.500" />
        <path d="M281 380L291 436Q320 448 349 436L359 380Z" fill="#8d6a4c" stroke="#2c2326" strokeWidth="2.600" />
        <path d="M326 384L329 443Q342 441 349 436L358 382Z" fill="#c39c6d" /><path d="M283 382L292 436Q298 439 303 440L299 384Z" fill="#5f4639" />
        <path d="M304 388l3 52M322 390v54M341 387l-4 52" stroke="#3b2c2b" strokeWidth="1.400" opacity=".7" />
        <path d="M284 399Q320 412 356 399M289 425Q320 437 351 425" fill="none" stroke="#54646c" strokeWidth="5" /><path d="M326 409Q343 406 355 400M326 434Q340 432 350 426" fill="none" stroke="#a5b3b3" strokeWidth="2" />
        <ellipse cx="320" cy="380" rx="39" ry="9" fill="#33272a" stroke="#2c2326" strokeWidth="2.600" /><path d="M283 379Q320 366 357 379" fill="none" stroke="#dcc094" strokeWidth="2.400" />
      </g>

      {/* Whatever is falling: in front of the far rim, behind the near one */}
      <g clipPath="url(#w-opening)">
        {falling && (
          <motion.g key={falling.key}
            initial={falling.what === "coin" ? { x: 452, y: 330, rotate: 0, opacity: 0 } : { x: cx, y: rimY - 14, rotate: -5, opacity: 1 }}
            animate={falling.what === "coin"
              ? { x: [452, 396, 322], y: [330, 306, rimY + 62], rotate: 540, opacity: 1 }
              : { x: [cx, cx - 5, cx + 3], y: rimY + 76, rotate: 12, opacity: 1 }}
            transition={{ duration: falling.what === "coin" ? 0.85 : 0.75, ease: falling.what === "coin" ? "easeIn" : [0.5, 0, 0.9, 0.6], opacity: { duration: 0.15 } }}
            onAnimationComplete={falling.done}>
            {falling.what === "coin" ? (
              <g><circle r="15" fill="#efb045" stroke="#7c4d16" strokeWidth="2" /><path d={starPath(10)} fill="#fff1c4" /></g>
            ) : (
              <g><rect x="-48" y="-16" width="96" height="32" rx="2" fill="#f0e1c1" /><path d="M-48-16h96l-48 24z" fill="#fdf6e3" /><circle cy="4" r="6" fill="#c63f28" /></g>
            )}
          </motion.g>
        )}
        {stirs.map((key) => (
          <g key={key} fill="none" strokeLinecap="round">
            {JETS.map((d, i) => [["#7ff0c8", 13, 0.35], ["#a9efff", 7, 0.6], ["#ffffff", 3, 1]].map(([colour, width, opacity]) => (
              <path key={`${i}-${width}`} className="stir-jet" d={d} pathLength="1" stroke={colour as string} strokeWidth={width as number} strokeOpacity={opacity as number} style={{ animationDelay: `${0.05 + (i % 2) * 0.1}s` }} />
            )))}
          </g>
        ))}
      </g>

    </svg>
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src="/art/well-front.webp" alt="" />
    <svg viewBox="0 0 640 760" focusable="false" overflow="visible">
      {stirs.map((key) => (
        <g key={key} fill="#ffffff">
          {DUST.map((p, i) => (
            <path key={i} className="stir-dust" d={starPath(p.size)} style={{ animationDelay: `${p.delay}s`, "--from": `${cx + p.x * 0.5}px, ${rimY}px`, "--to": `${cx + p.x * 1.3}px, ${rimY - p.rise}px` } as React.CSSProperties} />
          ))}
        </g>
      ))}
    </svg>
    </div>
  );
});
