"use client";

import { useState } from "react";
import type { Settings } from "@/lib/wishes";
import { useAdminAction } from "./Actions";

export function ControlsForm({ settings }: { settings: Settings }) {
  const [wishesOpen, setWishesOpen] = useState(settings.wishes_open);
  const [responsesOpen, setResponsesOpen] = useState(settings.responses_open);
  const [max, setMax] = useState(String(settings.max_responses_per_wish));
  const [saved, setSaved] = useState(false);
  const { run, busy, error } = useAdminAction();
  const row = "flex cursor-pointer items-start gap-4 border-b border-peri/20 py-5";

  return (
    <form className="mt-3 max-w-xl" onChange={() => setSaved(false)} onSubmit={async (e) => { e.preventDefault(); setSaved(await run({ action: "settings", wishesOpen, responsesOpen, maxResponses: Number(max) })); }}>
      <label className={row}>
        <input type="checkbox" className="mt-1 size-5 shrink-0 accent-marigold" checked={wishesOpen} onChange={(e) => setWishesOpen(e.target.checked)} />
        <span><span className="font-semibold">Accept new wishes</span><span className="block text-mist">When off, visitors see that the well is resting. They can still draw wishes.</span></span>
      </label>
      <label className={row}>
        <input type="checkbox" className="mt-1 size-5 shrink-0 accent-marigold" checked={responsesOpen} onChange={(e) => setResponsesOpen(e.target.checked)} />
        <span><span className="font-semibold">Accept new responses</span><span className="block text-mist">When off, wishes can be read but not answered.</span></span>
      </label>
      <div className="border-b border-peri/20 py-5">
        <label htmlFor="max" className="font-semibold">Approved responses per wish</label>
        <p id="max-note" className="text-mist">Once a wish has this many, it stops accepting more. Lowering it doesn&rsquo;t remove any already delivered.</p>
        <input id="max" type="number" min={1} max={20} required inputMode="numeric" aria-describedby="max-note" value={max} onChange={(e) => setMax(e.target.value)} className="mt-3 w-24 rounded-md border border-peri/50 bg-forest px-3 py-2.5" />
      </div>
      <div className="mt-6 flex items-center gap-5"><button className="tag tag-poppy" disabled={busy}>{busy ? "Saving..." : "Save changes"}</button><span role="status">{saved && !busy ? "Saved" : ""}</span></div>
      <p role="alert" className="mt-3 text-[#f3a9b5] empty:hidden">{error}</p>
    </form>
  );
}
