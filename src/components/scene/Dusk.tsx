import { starPath } from "./geometry";

const SPARKS = [[8, 14, 26, 0], [23, 34, 14, 2.1], [38, 9, 16, 3.7], [61, 20, 12, 1.2], [77, 11, 30, 4.4], [91, 30, 18, 2.8], [70, 41, 13, 0.7], [13, 52, 17, 3.2], [87, 55, 13, 1.7]];

/** The painted evening behind the pages where wishes are made and found. */
export function Dusk() {
  return (
    <div className="dusk" aria-hidden="true">
      <picture>
        <source media="(max-width: 767px)" srcSet="/art/dusk-tall.webp" />
        { }
        <img src="/art/dusk.webp" alt="" className="absolute inset-0 size-full object-cover object-bottom" />
      </picture>
      {SPARKS.map(([left, top, size, delay]) => (
        <svg key={left} viewBox="-20 -20 40 40" width={size} height={size} className={`twinkle absolute ${left < 85 && top < 25 ? "max-md:hidden" : ""}`} style={{ left: `${left}%`, top: `${top}%`, animationDelay: `-${delay}s` }}>
          <circle r="16" fill="#bff3ff" opacity=".22" /><path d={starPath(19)} fill="#fff" />
        </svg>
      ))}
    </div>
  );
}
