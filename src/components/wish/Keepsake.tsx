"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Envelope } from "@/components/scene/Sky";
import { RequestError, send } from "@/lib/client";
import { Paper } from "./Paper";
import { ReportDialog } from "./ReportDialog";
import { CopyButton, ShareBar } from "./ShareBar";

type Kept = {
  wish: { slug: string; body: string; status: "pending" | "approved" | "rejected" | "removed"; createdAt: string };
  responses: { id: string; body: string }[];
};

/** Pulls the token out of whatever was pasted: a whole link or just its ending. */
const findToken = (text: string) => text.trim().match(/(?:^|#)([A-Za-z0-9_-]{43})$/)?.[1] ?? null;

export function Keepsake() {
  const [token, setToken] = useState<string | null>(null);
  const [kept, setKept] = useState<Kept | null>(null);
  const [state, setState] = useState<"loading" | "ask" | "ready">("loading");
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  const open = useCallback(async (link: string) => {
    const mine = ++latest.current;
    const found = findToken(link);
    if (!found) {
      setError(link.replace("#", "") ? "This private link isn't complete. Check that you copied all of it." : null);
      setState("ask");
      return;
    }
    setState("loading");
    setError(null);
    try {
      const result = await send<Kept>("/api/keep", { token: found });
      if (mine !== latest.current) return;
      setToken(found);
      setKept(result);
      setState("ready");
    } catch (e) {
      if (mine !== latest.current) return;
      setError(e instanceof RequestError ? e.message : "Something went quiet at our end. Please try again.");
      setState("ask");
    }
  }, []);

  useEffect(() => {
    // The token lives after the #, which only this browser can see.
    const read = () => void open(window.location.hash);
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [open]);

  if (state === "loading") return <p role="status" className="mx-auto pt-28 font-serif text-[1.6rem]">Finding your wish...</p>;

  if (state === "ask" || !kept || !token) {
    return (
      <form className="mx-auto w-full max-w-xl px-5 pb-40 pt-8 text-center" onSubmit={(e) => {
        e.preventDefault();
        const link = String(new FormData(e.currentTarget).get("link"));
        const found = findToken(link);
        if (found && `#${found}` !== window.location.hash) window.location.hash = found; // hashchange opens it
        else void open(link);
      }}>
        <h1 className="text-[2.6rem] sm:text-[3.2rem]">Come back to your wish</h1>
        <p className="mx-auto mt-3 max-w-md">Paste the private link you were given when you made it.</p>
        <div className="paper mt-7 px-6 py-7 text-left sm:px-9">
          <label htmlFor="link" className="font-serif text-[1.4rem]">Your private link</label>
          <input id="link" name="link" autoComplete="off" spellCheck={false} aria-describedby="link-error" aria-invalid={!!error} className="mt-2 w-full rounded-sm border border-ink/40 bg-white/45 px-3 py-2.5 text-[1rem]" />
          <p id="link-error" role="alert" className="mt-2 font-medium text-rose empty:hidden">{error}</p>
          <button className="tag tag-ink mt-4">Open my wish</button>
        </div>
      </form>
    );
  }

  const { wish, responses } = kept;
  const written = new Date(wish.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
  const status = {
    pending: "We're still reading it by lantern light. Once that's done, strangers can find it and write to you.",
    approved: responses.length ? null : "It's in the well now, waiting for someone to draw it up. Come back whenever you like.",
    rejected: "We read it with care, but we couldn't add this one to the well. It may have included personal details, or something that could hurt someone. Only you can see it here.",
    removed: "This wish has been taken out of the well. Only you can see it here.",
  }[wish.status];

  return (
    <div className="mx-auto w-full max-w-xl px-5 pb-40 pt-3 text-center sm:pt-6">
      <h1 className="text-[2.4rem] sm:text-[3rem]">{responses.length ? (responses.length === 1 ? "Someone wrote back" : `${["Two", "Three"][responses.length - 2] ?? responses.length} people wrote back`) : "Your wish is safe here"}</h1>
      <p className="mt-2">Written on {written}</p>
      <Paper body={wish.body} className="mt-6 -rotate-[.5deg] text-left" label="Your wish" />
      {status && <p className="mx-auto mt-6 max-w-md" data-testid="wish-status">{status}</p>}

      {responses.length > 0 && (
        <section aria-label="Kind words for you" className="mt-10 space-y-7">
          {responses.map((response, i) => (
            <motion.div key={response.id} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + i * 0.22, duration: 0.6 }}>
              <article aria-label={`Reply ${i + 1}`} className={`paper letter px-7 pb-4 pt-9 text-left ${i % 2 ? "rotate-[.7deg]" : "-rotate-[.7deg]"}`}>
                <Envelope className="absolute -top-6 right-6 w-16" />
                <p className="hand text-[1.3rem]">{response.body}</p>
                <div className="mt-3 text-right text-[.92rem]"><ReportDialog target={{ type: "response", token, responseId: response.id }} /></div>
              </article>
            </motion.div>
          ))}
        </section>
      )}

      {wish.status === "approved" && <ShareBar slug={wish.slug} className="mt-7" />}
      <p className="mx-auto mt-8 max-w-md rounded-sm bg-midnight/60 px-5 py-4">
        Only this link opens this page. Bookmark it or keep a copy, and don&rsquo;t share it.<br />
        <CopyButton text={() => window.location.href} label="Copy my private link" copied="Copied. Keep it safe" className="quiet link text-candle" />
      </p>
    </div>
  );
}
