"use client";

import { useEffect, useState } from "react";

const words = new Intl.NumberFormat("en");

/** Checks for new wishes every twenty seconds while the page is being looked at. */
export function WishCounter({ initial }: { initial: number | null }) {
  const [count, setCount] = useState(initial);
  useEffect(() => {
    const check = async () => {
      if (document.hidden) return;
      try {
        const response = await fetch("/api/stats");
        if (response.ok) setCount((await response.json()).wishes);
      } catch {} // Offline: keep the last number we knew.
    };
    const timer = setInterval(check, 20_000);
    document.addEventListener("visibilitychange", check);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", check); };
  }, []);
  if (count === null) return null;
  return (
    <p className="mt-5 text-haze lg:mt-7" data-testid="wish-counter">
      {count === 0 ? "The well is waiting for its first wish." : (
        <><span className="text-[1.3rem] font-semibold text-candle tabular-nums">{words.format(count)}</span> {count === 1 ? "wish" : "wishes"} in the well tonight</>
      )}
    </p>
  );
}
