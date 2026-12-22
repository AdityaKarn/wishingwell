import { starPath, stars } from "./geometry";

/** The night behind every page. Purely decorative. */
export function Sky() {
  return (
    <div className="sky" aria-hidden="true">
      <svg className="sky-stars" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMin slice">
        {stars.map((s, i) =>
          s.bright ? (
            <path key={i} className="twinkle" style={{ animationDelay: `-${s.delay}s` }} transform={`translate(${s.x} ${s.y})`} d={starPath(s.r * 5)} fill="#f3dca6" />
          ) : (
            <circle key={i} className={i % 3 ? undefined : "twinkle"} style={i % 3 ? undefined : { animationDelay: `-${s.delay}s` }} cx={s.x} cy={s.y} r={s.r} fill="#f6edd8" opacity=".8" />
          ),
        )}
        {/* A constellation for the department: the letter */}
        <g transform="translate(560 96) rotate(-9)" stroke="#cfc2e2" strokeWidth="1" fill="none" opacity=".6">
          <path d="M0 0L132 4L128 86L-4 80ZL62 52L132 4" strokeDasharray="1 5" strokeLinecap="round" />
          <g fill="#fbf1d6" stroke="none">
            <circle r="3" /><circle cx="132" cy="4" r="2.4" /><circle cx="128" cy="86" r="3" /><circle cx="-4" cy="80" r="2.2" /><circle cx="62" cy="52" r="3.6" />
          </g>
        </g>
      </svg>
      <span className="shooting-star" />
    </div>
  );
}

export function Moon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 400 400" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="m-halo"><stop offset="0" stopColor="#d9c8e6" stopOpacity=".26" /><stop offset=".55" stopColor="#c3b2de" stopOpacity=".13" /><stop offset="1" stopColor="#cbb8e0" stopOpacity="0" /></radialGradient>
        <linearGradient id="m-face" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffaea" /><stop offset="1" stopColor="#e9d2a0" /></linearGradient>
      </defs>
      <circle cx="200" cy="200" r="200" fill="url(#m-halo)" />
      <path d="M232 76A126 126 0 1 0 318 250A104 104 0 1 1 232 76Z" fill="url(#m-face)" />
      <g fill="#d6bb84" opacity=".45"><circle cx="112" cy="222" r="11" /><circle cx="142" cy="268" r="7" /><circle cx="122" cy="176" r="5" /><circle cx="196" cy="304" r="9" /></g>
    </svg>
  );
}

/** Layered hills, palest at the horizon. Stretches to any width. */
export function Hills({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 1600 420" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d="M0 150C180 60 330 120 520 100S860 10 1060 70S1420 130 1600 60V420H0Z" fill="#8478ad" opacity=".55" />
      <path d="M0 210C220 130 400 220 640 180S1080 120 1260 170S1500 220 1600 170V420H0Z" fill="#5a5190" />
      <path d="M0 290C260 210 520 270 800 262S1340 230 1600 270V420H0Z" fill="#37346f" />
      <path d="M0 340C300 296 560 330 860 322S1380 316 1600 344V420H0Z" fill="#232456" />
    </svg>
  );
}

export function Envelope({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 84" aria-hidden="true" focusable="false">
      <path d="M4 8L114 2L118 74L8 81Z" fill="#e9dbbd" /><path d="M8 81L52 40L118 74Z" fill="#d8c7ad" /><path d="M4 8L62 50L114 2Z" fill="#fbf4e2" /><circle cx="61" cy="46" r="9" fill="#c9a35b" /><path transform="translate(61 46)" d={starPath(5)} fill="#f7e3ae" />
    </svg>
  );
}

export function FoldedNote({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 90 100" aria-hidden="true" focusable="false">
      <path d="M8 10L78 2L84 88L14 97Z" fill="#fbf4e2" /><path d="M8 10L78 2L80.500 38L10.500 45Z" fill="#efe2c6" />
      <path d="M22 58l44-5M23 68l44-5M24 78l28-3" stroke="#9187b6" strokeWidth="2.400" strokeLinecap="round" />
    </svg>
  );
}
