"use client";

import { useState } from "react";

type Day = { day: string; wishes: number; responses: number };
const SERIES = [{ key: "wishes", label: "Wishes", colour: "#8f86d8" }, { key: "responses", label: "Responses", colour: "#c98f3a" }] as const;
const label = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** A round, whole-number top for the axis. */
function ceiling(max: number) {
  if (max <= 4) return 4;
  const power = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 6, 8, 10].map((n) => n * power).find((n) => n >= max && n % 2 === 0) ?? 10 * power;
}

export function DailyChart({ days }: { days: Day[] }) {
  const [active, setActive] = useState<number | null>(null);
  const top = ceiling(Math.max(...days.map((d) => Math.max(d.wishes, d.responses))));
  const shown = active === null ? null : days[active];
  return (
    <figure>
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <figcaption className="font-serif text-[1.5rem]">Received over the last 14 days</figcaption>
        <div className="flex gap-5 text-[.95rem] text-haze">
          {SERIES.map((s) => <span key={s.key} className="flex items-center gap-2"><span className="size-3 rounded-[3px]" style={{ background: s.colour }} />{s.label}</span>)}
        </div>
      </div>
      <div className="relative mt-5 grid grid-cols-[2rem_minmax(0,1fr)]">
        <div className="relative h-48 text-[.82rem] tabular-nums text-haze">
          {[top, top / 2, 0].map((tick, i) => <span key={tick} className="absolute right-2 -translate-y-1/2" style={{ top: `${i * 50}%` }}>{tick.toLocaleString("en")}</span>)}
        </div>
        <div className="relative h-48" onMouseLeave={() => setActive(null)}>
          {[0, 50, 100].map((y) => <div key={y} className="absolute inset-x-0 h-px bg-lavender/20" style={{ top: `${y}%` }} />)}
          <div className="absolute inset-0 flex">
            {days.map((d, i) => (
              <button key={d.day} type="button" className="flex h-full min-w-0 flex-1 cursor-default items-end justify-center gap-[2px] hover:bg-lavender/10 focus-visible:outline-offset-0"
                aria-label={`${label(d.day)}: ${d.wishes} wishes, ${d.responses} responses`} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} onBlur={() => setActive(null)}>
                {SERIES.map((s) => <span key={s.key} className="w-[32%] max-w-5 rounded-t-[4px]" style={{ height: `${(d[s.key] / top) * 100}%`, background: s.colour }} />)}
              </button>
            ))}
          </div>
          {shown && active !== null && (
            <div className="pointer-events-none absolute -top-3 z-10 w-36 -translate-x-1/2 rounded-md bg-cream px-3 py-2 text-[.9rem] leading-snug text-midnight shadow-lg" style={{ left: `clamp(4.500rem, ${((active + 0.5) / days.length) * 100}%, calc(100% - 4.500rem))` }}>
              <strong>{label(shown.day)}</strong>
              {SERIES.map((s) => <span key={s.key} className="flex justify-between"><span>{s.label}</span><span className="tabular-nums">{shown[s.key]}</span></span>)}
            </div>
          )}
        </div>
        <div className="col-start-2 mt-2 flex text-[.82rem] text-haze">
          {days.map((d, i) => <span key={d.day} className="min-w-0 flex-1 whitespace-nowrap text-center last:flex last:justify-end">{i % 4 === 1 ? label(d.day) : ""}</span>)}
        </div>
      </div>
      <details className="mt-3 text-[.95rem] text-haze">
        <summary className="inline-flex min-h-11 cursor-pointer items-center underline underline-offset-4">Show as a table</summary>
        <table className="mt-2 w-full max-w-md text-left tabular-nums">
          <thead><tr><th className="py-1 font-medium">Day (UTC)</th><th className="font-medium">Wishes</th><th className="font-medium">Responses</th></tr></thead>
          <tbody>{days.map((d) => <tr key={d.day} className="border-t border-lavender/15"><td className="py-1">{label(d.day)}</td><td>{d.wishes}</td><td>{d.responses}</td></tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}
