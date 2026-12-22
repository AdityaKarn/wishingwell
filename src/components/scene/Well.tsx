"use client";

import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { rimFront, rimTop, shingles, starPath, WELL, wallStones } from "./geometry";

export type WellHandle = {
  /** The middle of the well's mouth, in screen pixels. */
  mouth(): { x: number; y: number };
  /** Drops a coin or a folded note in, and resolves as it reaches the water. */
  drop(what: "coin" | "note"): Promise<void>;
  /** Light and stardust, as something arrives or leaves. */
  stir(): void;
};

const { cx, rimY, innerRx, innerRy } = WELL;
const DUST = Array.from({ length: 14 }, (_, i) => ({
  x: Math.round(Math.sin(i * 2.4) * 120),
  rise: 120 + ((i * 53) % 170),
  size: 3 + ((i * 7) % 6),
  delay: ((i * 13) % 10) / 22,
}));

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
    <svg viewBox="0 0 640 760" className={className} aria-hidden="true" focusable="false" overflow="visible">
      <defs>
        <linearGradient id="w-depth" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#15163a" /><stop offset="1" stopColor="#5a4a6e" />
        </linearGradient>
        <radialGradient id="w-water" cx=".5" cy=".85" r=".75">
          <stop offset="0" stopColor="#fbe7b2" /><stop offset=".4" stopColor="#d9ac62" /><stop offset="1" stopColor="#5a4a7c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="w-beam" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#f3d391" stopOpacity=".42" /><stop offset=".3" stopColor="#d8b0a4" stopOpacity=".16" /><stop offset="1" stopColor="#a48fc4" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="w-post" x1="0" x2="1">
          <stop offset="0" stopColor="#2b2550" /><stop offset=".55" stopColor="#5d4f7c" /><stop offset="1" stopColor="#a795b8" />
        </linearGradient>
        <linearGradient id="w-beamwood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8d7c9f" /><stop offset="1" stopColor="#33294f" />
        </linearGradient>
        <linearGradient id="w-bucket" x1="0" x2="1">
          <stop offset="0" stopColor="#3b2f58" /><stop offset=".6" stopColor="#7e6a8d" /><stop offset="1" stopColor="#c0abbd" />
        </linearGradient>
        <linearGradient id="w-moss" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#262a5a" /><stop offset="1" stopColor="#4d4c84" />
        </linearGradient>
        <radialGradient id="w-lamp"><stop offset="0" stopColor="#ffe6a8" stopOpacity=".75" /><stop offset="1" stopColor="#ffd98a" stopOpacity="0" /></radialGradient>
        <clipPath id="w-opening"><path d={`M${cx - innerRx} 0V${rimY}A${innerRx} ${innerRy} 0 0 0 ${cx + innerRx} ${rimY}V0Z`} /></clipPath>
        <clipPath id="w-mouth"><ellipse cx={cx} cy={rimY + 1} rx={innerRx} ry={innerRy} /></clipPath>
        <clipPath id="w-body"><path d="M150 500V700Q320 760 490 700V500Z" /></clipPath>
      </defs>

      <ellipse cx="330" cy="704" rx="280" ry="38" fill="#14163a" opacity=".55" />

      {/* Rim, far side to near, then the dark inside it */}
      <ellipse cx={cx} cy={rimY + 2} rx={WELL.rx} ry={WELL.ry} fill="#2a2852" />
      <g strokeLinejoin="round" strokeWidth="2.5">
        {rimTop.map((s, i) => <path key={i} d={s.d} fill={s.fill} stroke={s.fill} />)}
      </g>
      <ellipse ref={mouthRef} cx={cx} cy={rimY + 1} rx={innerRx} ry={innerRy} fill="url(#w-depth)" />
      <ellipse className="well-water" cx={cx} cy={rimY + 12} rx={innerRx - 8} ry={innerRy + 6} fill="url(#w-water)" clipPath="url(#w-mouth)" />
      <g clipPath="url(#w-mouth)" fill="none" stroke="#fff3cf">
        <AnimatePresence>
          {stirs.flatMap((key) => [0, 1, 2].map((i) => (
            <motion.ellipse key={`${key}-${i}`} cx={cx} cy={rimY + 12} strokeWidth="2.5"
              initial={{ rx: 8, ry: 2, opacity: 0.9 }} animate={{ rx: 150, ry: 28, opacity: 0 }}
              transition={{ duration: 1.7, delay: i * 0.28, ease: "easeOut" }} />
          )))}
        </AnimatePresence>
      </g>

      {/* Posts */}
      <g>
        <path d="M150 196 L176 196 L178 490 Q164 497 150 490Z" fill="url(#w-post)" />
        <path d="M464 196 L490 196 L490 490 Q477 497 462 490Z" fill="url(#w-post)" />
        <g stroke="#251f47" strokeWidth="1.6" strokeLinecap="round" opacity=".55" fill="none">
          <path d="M158 220q3 60 0 110M168 260q-3 70 1 140M160 380q3 40 0 80M472 230q3 70 0 130M482 290q-3 60 0 120M473 400q2 30 0 60" />
        </g>
      </g>

      {/* Light climbing out of the well */}
      <path className="well-beam" d={`M${cx - 146} ${rimY} L${cx - 215} 150 H${cx + 215} L${cx + 146} ${rimY} Q${cx} ${rimY + 34} ${cx - 146} ${rimY}Z`} fill="url(#w-beam)" />

      {/* Windlass, rope and bucket */}
      <rect x="140" y="268" width="362" height="17" rx="8" fill="url(#w-beamwood)" />
      <g stroke="#d9c79f" strokeWidth="5" strokeLinecap="round">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M${298 + i * 7} 266q4 11 1 21`} fill="none" />)}
      </g>
      <path d="M500 276h26q8 0 8 8v34" fill="none" stroke="#6b5c86" strokeWidth="9" strokeLinecap="round" />
      <rect x="527" y="312" width="14" height="30" rx="6" fill="#c9a35b" />
      <g className="well-bucket">
        <path d="M320 284V368" stroke="#d9c79f" strokeWidth="4" />
        <path d="M288 392Q290 364 320 364Q350 364 352 392" fill="none" stroke="#c9a35b" strokeWidth="4" />
        <path d="M284 390 L292 440 Q320 451 348 440 L356 390Z" fill="url(#w-bucket)" />
        <ellipse cx="320" cy="390" rx="36" ry="8.5" fill="#241f47" />
        <ellipse cx="320" cy="390" rx="36" ry="8.5" fill="none" stroke="#b7a3bd" strokeWidth="3" />
        <path d="M287 409Q320 421 353 409M291 431Q320 442 349 431" fill="none" stroke="#c9a35b" strokeWidth="4" />
        <path d="M306 399l2 45M320 400v47M335 399l-2 45" stroke="#2b2348" strokeWidth="1.4" opacity=".6" />
      </g>

      {/* Whatever is falling: in front of the far rim, behind the near one */}
      <g clipPath="url(#w-opening)">
        {falling && (
          <motion.g key={falling.key}
            initial={falling.what === "coin" ? { x: 470, y: 330, rotate: 0, opacity: 0 } : { x: cx, y: rimY - 8, rotate: -5, opacity: 1 }}
            animate={falling.what === "coin"
              ? { x: [470, 390, 322], y: [330, 300, rimY + 60], rotate: 540, opacity: 1 }
              : { x: [cx, cx - 5, cx + 3], y: rimY + 74, rotate: 12, opacity: 1 }}
            transition={{ duration: falling.what === "coin" ? 0.85 : 0.75, ease: falling.what === "coin" ? "easeIn" : [0.5, 0, 0.9, 0.6], opacity: { duration: 0.15 } }}
            onAnimationComplete={falling.done}>
            {falling.what === "coin" ? (
              <g><circle r="15" fill="#c9a35b" /><circle r="15" fill="none" stroke="#f6e2a9" strokeWidth="2.5" /><path d={starPath(9)} fill="#fbeec4" /></g>
            ) : (
              <g><rect x="-48" y="-16" width="96" height="32" rx="2" fill="#efe2c5" /><path d="M-48-16h96l-48 24z" fill="#fbf3df" /><circle cy="4" r="6" fill="#c9a35b" /></g>
            )}
          </motion.g>
        )}
      </g>

      {/* The wall in front */}
      <path d={`M140 490 L${cx - WELL.baseRx + 8} 690 Q320 746 ${cx + WELL.baseRx - 8} 690 L500 490 A182 43 0 0 1 140 490Z`} fill="#211f49" />
      <g strokeLinejoin="round" strokeWidth="5">
        {wallStones.map((s, i) => <path key={i} d={s.d} fill={s.fill} stroke={s.fill} />)}
      </g>
      <g fill="none" stroke="#fff" strokeLinecap="round" opacity=".14" strokeWidth="2">
        <path d="M396 556q14-2 26-7M428 604q18-3 30-9M360 650q18 0 34-4M330 566q16 1 28-1M402 690q16-3 30-9" />
      </g>
      <path d="M134 486 A186 44 0 0 0 506 486 V524 A186 50 0 0 1 134 524Z" fill="#17173c" opacity=".38" />
      <g strokeLinejoin="round" strokeWidth="4">
        {rimFront.map((s, i) => <path key={i} d={s.d} fill={s.fill} stroke={s.fill} />)}
      </g>
      <path d={`M${cx - innerRx} ${rimY + 1}A${innerRx} ${innerRy} 0 0 0 ${cx + innerRx} ${rimY + 1}`} fill="none" stroke="#f0cd8b" strokeWidth="3" opacity=".8" />

      {/* Roof */}
      <path d="M96 214 Q320 254 544 214 L528 236 Q320 268 112 236Z" fill="#1c1a42" />
      <g strokeLinejoin="round" strokeWidth="1.6" stroke="#201d47">
        {shingles.map((s, i) => <path key={i} d={s.d} fill={s.fill} />)}
      </g>
      <path d="M186 86Q320 98 454 86Q459 76 452 72Q320 86 188 72Q181 76 186 86Z" fill="#b6a5c6" />
      <path d="M188 74Q320 87 452 74" stroke="#efe3ea" strokeWidth="2.5" fill="none" opacity=".7" />
      <path d="M320 82V56" stroke="#c9a35b" strokeWidth="5" />
      <path d="M331 8A25 25 0 1 0 344 47A20 20 0 1 1 331 8Z" fill="#e8c983" />

      {/* Lantern under the near eave */}
      <circle className="well-lamp" cx="122" cy="300" r="82" fill="url(#w-lamp)" />
      <g className="well-lantern">
        <path d="M122 230V264" stroke="#c9a35b" strokeWidth="2.5" />
        <path d="M108 272Q122 252 136 272Z" fill="#c9a35b" /><rect x="109" y="272" width="26" height="38" rx="4" fill="#ffe9b0" />
        <path d="M122 278q-9 13 0 24q9-11 0-24z" fill="#fff9e2" />
        <path d="M109 272v38M122 272v6M135 272v38" stroke="#a88243" strokeWidth="2.5" /><rect x="105" y="309" width="34" height="7" rx="3" fill="#c9a35b" />
      </g>

      {/* Moonflowers on the left post, grass at the foot */}
      <g fill="none" stroke="#3a4173" strokeWidth="4" strokeLinecap="round">
        <path d="M118 716Q92 640 128 590Q170 540 150 470Q136 410 172 366Q184 340 166 312" />
        <path d="M128 590Q104 574 98 548M150 470Q186 462 190 434" />
      </g>
      <g fill="#535a92">
        {[[104, 654, -40], [136, 578, 30], [104, 556, -70], [160, 520, 40], [138, 446, -50], [178, 446, 50], [160, 390, -30], [180, 346, 40], [160, 322, -60], [112, 690, 20]].map(([x, y, r], i) => (
          <path key={i} transform={`translate(${x} ${y}) rotate(${r})`} d="M0 0C-13-9-9-23 0-20C9-23 13-9 0 0Z" fill={i % 3 ? "#535a92" : "#7479ae"} />
        ))}
      </g>
      {[[98, 542, 1], [192, 428, 0.85], [122, 612, 0.8], [166, 306, 0.75]].map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          {[0, 72, 144, 216, 288].map((a) => <path key={a} transform={`rotate(${a})`} d="M0 0C-13-7-10-21 0-20C10-21 13-7 0 0Z" fill={a > 100 && a < 250 ? "#d9cde4" : "#fbf4e3"} />)}
          <circle r="4" fill="#e3bd6e" />
        </g>
      ))}
      <g fill="url(#w-moss)">
        <path d="M44 726Q66 690 74 660Q80 694 88 712Q98 676 118 662Q108 700 116 716Q130 696 146 690Q138 712 142 726Q320 770 496 726Q498 704 490 686Q510 702 516 716Q518 684 508 658Q534 680 540 712Q552 696 570 688Q562 712 584 728Q320 792 44 726Z" />
      </g>

      {/* Stardust */}
      {stirs.map((key) => (
        <g key={key} fill="#f8dd9b">
          {DUST.map((p, i) => (
            <motion.path key={i} d={starPath(p.size)}
              initial={{ x: cx + p.x * 0.5, y: rimY, opacity: 0, scale: 0.4 }}
              animate={{ x: cx + p.x * 1.25, y: rimY - p.rise, opacity: [0, 1, 0], scale: 1 }}
              transition={{ duration: 1.7, delay: p.delay, ease: "easeOut" }} />
          ))}
        </g>
      ))}
    </svg>
  );
});
