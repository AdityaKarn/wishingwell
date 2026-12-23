"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Folding } from "@/components/scene/Folding";
import { Stage } from "@/components/scene/Stage";
import type { WellHandle } from "@/components/scene/Well";
import { Counter, FormError, Honeypot, honeypotValue } from "@/components/ui/FormBits";
import { useStill } from "@/components/ui/MotionPreference";
import { useForm } from "@/components/ui/useForm";
import { cleanText, countChars, TEXT_MIN, WISH_MAX } from "@/lib/text";
import { PaperText } from "./Paper";
import { CopyButton, useCanShare } from "./ShareBar";

type Receipt = { publicPath: string; privatePath: string; needsCare: boolean };
type Rect = { left: number; top: number; width: number; height: number };

export function MakeWish() {
  const [text, setText] = useState("");
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [phase, setPhase] = useState<"writing" | "falling" | "received">("writing");
  const [rect, setRect] = useState<Rect | null>(null);
  const { busy, error, submit } = useForm();
  const { still } = useStill();
  const well = useRef<WellHandle>(null);
  const paper = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const over = countChars(text) > WISH_MAX;

  const mouth = useCallback(() => well.current!.mouth(), []);
  const reachedMouth = useCallback(async () => {
    setRect(null);
    await well.current?.drop("note");
    setTimeout(() => setPhase("received"), 700);
  }, []);

  if (phase === "received" && receipt) return <><Stage ref={well} raised={false} /><Received receipt={receipt} onAgain={() => { setText(""); setReceipt(null); setPhase("writing"); }} /></>;

  return (
    <>
      <Stage ref={well} raised={phase === "falling"} />
      <p className="sr-only" role="status">{phase === "falling" ? "Your wish is falling into the well." : ""}</p>
      <motion.form animate={{ opacity: phase === "falling" ? 0 : 1 }} transition={{ duration: 0.4 }} className="mx-auto w-full max-w-xl px-5 pb-40 pt-4 sm:pt-8" inert={phase === "falling"}
        onSubmit={async (event) => {
          event.preventDefault();
          const result = await submit<Receipt>("/api/wishes", { body: text, fax: honeypotValue(event.currentTarget) });
          if (!result) return field.current?.focus();
          setReceipt(result);
          window.scrollTo({ top: 0, behavior: "instant" });
          if (still) return setPhase("received");
          const box = paper.current!.getBoundingClientRect();
          setRect({ left: box.left, top: box.top, width: box.width, height: box.height });
          setPhase("falling");
        }}>
        <h1 className="text-center text-[1.95rem] sm:text-[2.7rem]"><label htmlFor="wish">Make a wish or get something off your chest</label></h1>
        <div ref={paper} className="paper mt-6 -rotate-[.6deg] px-6 pb-5 pt-8 sm:px-10">
          <div className="field-wrap">
            <textarea ref={field} id="wish" rows={7} value={text} onChange={(e) => setText(e.target.value)} placeholder="I wish..." aria-describedby="wish-count wish-note wish-error" aria-invalid={over || !!error}
              className="field ruled hand block text-[1.35rem] sm:text-[1.5rem]" />
          </div>
          <Honeypot />
          <FormError id="wish-error">{error}</FormError>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <Counter id="wish-count" text={text} max={WISH_MAX} />
            <button className="tag tag-ink" disabled={busy || over || countChars(text.trim()) < TEXT_MIN}>{busy ? "Folding..." : "Let it fall"}</button>
          </div>
        </div>
        <p id="wish-note" className="hush mx-auto mt-7 max-w-md px-5 py-3 text-center">Nobody will know it was you. Leave out names and contact details, and we&rsquo;ll read it before it joins the others.</p>
      </motion.form>
      {rect && <Folding rect={rect} way="in" mouth={mouth} onDone={reachedMouth}><div className="paper h-full"><PaperText body={cleanText(text)} /></div></Folding>}
    </>
  );
}

function Received({ receipt, onAgain }: { receipt: Receipt; onAgain: () => void }) {
  const [saved, setSaved] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const canShare = useCanShare();
  const publicUrl = window.location.origin + receipt.publicPath;
  const privateUrl = window.location.origin + receipt.privatePath;

  useEffect(() => { title.current?.focus(); }, []);
  // The private link cannot be recovered, so ask before the page closes on it.
  useEffect(() => {
    if (saved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saved]);

  return (
    <motion.section initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} className="mx-auto w-full max-w-xl px-5 pb-32 pt-4 sm:pt-8">
      <h1 ref={title} tabIndex={-1} className="text-center text-[2.5rem] outline-none sm:text-[3.3rem]">The well has your wish</h1>
      {receipt.needsCare && (
        <p className="mt-5 hush p-5">It sounds as though things are very heavy right now. You deserve to talk to someone tonight, not only to a well. <a className="link font-semibold text-butter" href="https://findahelpline.com" target="_blank" rel="noreferrer">Find a free, confidential helpline near you</a>.</p>
      )}
      <div className="paper mt-7 px-6 py-7 sm:px-9">
        <h2 className="flex items-center gap-3 text-[1.7rem]">
          <svg viewBox="0 0 46 24" className="w-10 shrink-0" aria-hidden="true"><path d="M13 2A10 10 0 1 0 19 19A8 8 0 1 1 13 2Z" fill="#c63f28" /><path d="M20 10h25v4h-3v6h-4v-6h-3v4h-4v-4H20z" fill="#c63f28" /></svg>
          Keep this link secret
        </h2>
        <p className="mt-2">It is the only way back to your wish, and the only place you can read what people write to you. We can&rsquo;t look it up or send it again, so save it now.</p>
        <LinkSlip id="private-link" label="Your private link" url={privateUrl} />
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
          <CopyButton className="tag tag-ink" text={() => privateUrl} label="Copy private link" copied="Copied. Keep it safe" onCopied={() => setSaved(true)} />
          <a className="quiet link" href={receipt.privatePath} target="_blank" rel="noreferrer" onClick={() => setSaved(true)}>Open it</a>
        </div>
      </div>
      <div className="paper letter mt-5 px-6 py-7 sm:px-9">
        <h2 className="text-[1.7rem]">Share this one freely</h2>
        <p className="mt-2">Anyone with it can read your wish and write back, once we&rsquo;ve read it ourselves. It doesn&rsquo;t say who you are.</p>
        <LinkSlip id="public-link" label="Your public link" url={publicUrl} />
        <div className="mt-3 flex flex-wrap items-center gap-x-6">
          <CopyButton text={() => publicUrl} label="Copy public link" copied="Link copied" />
          {canShare && <button type="button" className="quiet link" onClick={() => navigator.share({ title: "A wish from The Wishing Well", url: publicUrl }).catch(() => {})}>Share</button>}
        </div>
      </div>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-3">
        <Link href="/draw" className="tag tag-poppy" onClick={(e) => { if (!saved && !confirm("You haven't saved your private link yet. Leave without it?")) e.preventDefault(); }}>Answer someone else&rsquo;s wish</Link>
        <button type="button" className="tag tag-plain" onClick={() => { if (saved || confirm("You haven't saved your private link yet. Continue without it?")) onAgain(); }}>Make another wish</button>
      </div>
    </motion.section>
  );
}

function LinkSlip({ id, label, url }: { id: string; label: string; url: string }) {
  return (
    <>
      <label htmlFor={id} className="sr-only">{label}</label>
      <input id={id} readOnly value={url} onFocus={(e) => e.currentTarget.select()} className="mt-4 w-full rounded-sm border border-ink/35 bg-white/45 px-3 py-2.5 text-[1rem] text-ink" />
    </>
  );
}
