"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Counter, FormError, Honeypot, honeypotValue } from "@/components/ui/FormBits";
import { useForm } from "@/components/ui/useForm";
import { Envelope } from "@/components/scene/Sky";
import { countChars, RESPONSE_MAX, TEXT_MIN } from "@/lib/text";

export function ReplyForm({ slug, autoFocus, onSent }: { slug: string; autoFocus?: boolean; onSent?: () => void }) {
  const [text, setText] = useState("");
  const [sent, setSent] = useState(false);
  const { busy, error, submit } = useForm();
  const field = useRef<HTMLTextAreaElement>(null);
  const thanks = useRef<HTMLHeadingElement>(null);
  const over = countChars(text) > RESPONSE_MAX;

  useEffect(() => { if (autoFocus) field.current?.focus({ preventScroll: false }); }, [autoFocus]);
  useEffect(() => { if (sent) thanks.current?.focus(); }, [sent]);

  if (sent) {
    return (
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="py-4 text-center">
        <motion.div initial={{ y: 26, rotate: -9 }} animate={{ y: 0, rotate: -3 }} transition={{ type: "spring", stiffness: 90, damping: 9 }}><Envelope className="mx-auto w-28" /></motion.div>
        <h2 ref={thanks} tabIndex={-1} className="mt-5 text-[1.9rem] outline-none">Your kindness is on its way</h2>
        <p className="mx-auto mt-2 max-w-sm text-haze">Someone at the department reads it first. Then it waits for the wisher, where only they can find it.</p>
      </motion.div>
    );
  }

  return (
    <motion.form initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} className="paper letter relative px-6 py-6 text-left sm:px-8"
      onSubmit={async (event) => {
        event.preventDefault();
        const result = await submit("/api/responses", { slug, body: text, fax: honeypotValue(event.currentTarget) });
        if (result) { setSent(true); onSent?.(); }
      }}>
      <label htmlFor="reply" className="block font-serif text-[1.5rem] leading-tight">Write them something kind</label>
      <div className="field-wrap mt-2">
        <textarea ref={field} id="reply" rows={4} value={text} onChange={(e) => setText(e.target.value)} aria-describedby="reply-count reply-error" aria-invalid={over || !!error}
          placeholder="In your own words..." className="field ruled hand block text-[1.3rem]" />
      </div>
      <Honeypot />
      <FormError id="reply-error">{error}</FormError>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <Counter id="reply-count" text={text} max={RESPONSE_MAX} />
        <button className="tag tag-ink" disabled={busy || over || countChars(text.trim()) < TEXT_MIN}>{busy ? "Sealing..." : "Send kindness"}</button>
      </div>
    </motion.form>
  );
}
