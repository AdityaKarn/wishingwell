import { starPath } from "./geometry";

/** Loose pencil drawings, in the periwinkle of the sky. Purely decorative. */
const DRAWINGS = {
  cloud: ["0 0 150 84", "M20 70C2 70 2 46 20 44C16 22 42 14 52 28C60 6 98 8 98 34C122 24 140 46 124 60C132 66 126 72 116 71C84 73 52 72 32 71M34 52C38 44 48 44 52 50M88 44C94 38 104 40 106 48"],
  flower: ["0 0 70 120", "M35 40C24 44 16 34 24 27C12 22 18 8 29 14C32 2 47 4 45 15C57 11 62 25 51 29C58 38 46 46 38 39M35 26a4 4 0 1 0 .1 0M36 42C40 66 34 90 36 116M36 88C26 86 18 76 16 66C28 68 35 76 36 86M37 100C46 98 54 90 58 80C47 81 39 88 37 98"],
  posy: ["0 0 120 90", "M30 34c-9 3-15-6-8-11c-8-6 0-16 7-10c3-9 15-6 13 2c9-1 11 10 3 12c4 7-6 14-13 7M30 21a3 3 0 1 0 .1 0M32 38C34 56 40 70 44 86M84 44c-8 3-13-5-7-10c-7-5 0-14 6-9c3-8 13-5 11 2c8-1 10 9 3 11c4 6-5 12-11 6M84 32a3 3 0 1 0 .1 0M84 48C82 62 76 74 70 86M56 86C56 74 54 66 48 58M58 86c2-10 6-16 12-22"],
  tuft: ["0 0 60 30", "M8 28C8 18 5 11 2 7M16 28C17 16 16 9 14 2M26 28C27 18 32 10 37 6M38 28C40 20 46 14 54 12"],
  swoop: ["0 0 320 120", "M4 114C70 40 190 4 316 8M30 116C110 58 210 30 300 30"],
  bird: ["0 0 90 50", "M4 14C18 4 34 10 44 28C52 10 68 2 86 8C70 12 58 24 50 42C42 34 36 30 30 28C22 22 14 16 4 14Z"],
  letter: ["0 0 110 80", "M6 12C38 8 72 7 104 9C106 30 105 52 103 72C70 75 38 75 8 73C5 52 5 30 6 12ZM7 13C24 30 40 42 55 48C70 41 88 27 103 11M8 72C20 60 30 50 40 42M102 71C92 60 82 50 72 42"],
  hills: ["0 0 1600 240", "M0 96C170 22 330 58 520 92S900 150 1100 84S1440 28 1600 74M0 128C180 62 340 96 520 124S880 176 1090 118S1430 66 1600 106M0 206C260 150 480 190 760 206S1300 160 1600 196"],
} as const;

export function Doodle({ kind, className = "", weight = 2.4 }: { kind: keyof typeof DRAWINGS; className?: string; weight?: number }) {
  const [viewBox, d] = DRAWINGS[kind];
  return (
    <svg viewBox={viewBox} className={`pointer-events-none text-peri ${className}`} preserveAspectRatio={kind === "hills" ? "none" : undefined} aria-hidden="true" focusable="false">
      <path d={d} fill="none" stroke="currentColor" strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export function Star({ className = "", solid = false }: { className?: string; solid?: boolean }) {
  return (
    <svg viewBox="-20 -20 40 40" className={`pointer-events-none text-peri ${className}`} aria-hidden="true" focusable="false">
      <path d={starPath(18)} fill={solid ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export function Envelope({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 84" aria-hidden="true" focusable="false" strokeLinejoin="round">
      <path d="M4 8L114 3L117 74L8 80Z" fill="#fdf6e3" stroke="#2b2d6b" strokeWidth="2.400" /><path d="M8 80L50 42M117 74L70 41" stroke="#2b2d6b" strokeWidth="1.800" /><path d="M4 8L61 51L114 3Z" fill="#fffbf0" stroke="#2b2d6b" strokeWidth="2.400" />
      <circle cx="61" cy="48" r="10" fill="#c63f28" /><path transform="translate(61 48)" d={starPath(6)} fill="#fde2c8" />
    </svg>
  );
}
