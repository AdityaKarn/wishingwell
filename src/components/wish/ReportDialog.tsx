"use client";

import { useId, useRef, useState } from "react";
import { FormError, Honeypot, honeypotValue } from "@/components/ui/FormBits";
import { useForm } from "@/components/ui/useForm";
import { REPORT_REASONS, type ReportReason } from "@/lib/text";

type Target = { type: "wish"; slug: string } | { type: "response"; token: string; responseId: string };

export function ReportDialog({ target, className = "" }: { target: Target; className?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [sent, setSent] = useState(false);
  const { busy, error, submit, setError } = useForm();
  const id = useId();

  return (
    <>
      <button type="button" className={`quiet link ${className}`} onClick={() => { setSent(false); setReason(null); setDetails(""); setError(null); dialog.current?.showModal(); }}>
        Report this {target.type === "wish" ? "wish" : "note"}
      </button>
      <dialog ref={dialog} aria-labelledby={`${id}-title`} className="paper m-auto max-h-[92svh] w-[min(92vw,30rem)] overflow-auto p-7 text-left backdrop:bg-midnight/75"
        onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        {sent ? (
          <div className="text-ink">
            <h2 id={`${id}-title`} className="text-[1.8rem]">Thank you for telling us</h2>
            <p className="mt-2">Someone at the department will look at it.{reason === "worried" ? " If you think anyone is in danger right now, please contact your local emergency services too." : ""}</p>
            <button type="button" className="tag tag-ink mt-5" onClick={() => dialog.current?.close()}>Close</button>
          </div>
        ) : (
          <form className="text-ink" onSubmit={async (event) => {
            event.preventDefault();
            if (!reason) return setError("Please choose a reason.");
            if (await submit("/api/reports", { ...target, reason, details, fax: honeypotValue(event.currentTarget) })) setSent(true);
          }}>
            <h2 id={`${id}-title`} className="text-[1.8rem]">What&rsquo;s wrong with it?</h2>
            <fieldset className="mt-3">
              <legend className="sr-only">Reason</legend>
              {(Object.entries(REPORT_REASONS) as [ReportReason, string][]).map(([value, label]) => (
                <label key={value} className="flex min-h-11 cursor-pointer items-center gap-3">
                  <input type="radio" name={`${id}-reason`} value={value} checked={reason === value} onChange={() => setReason(value)} className="size-5 accent-ink" />{label}
                </label>
              ))}
            </fieldset>
            <label htmlFor={`${id}-details`} className="mt-3 block font-medium">Anything we should know? (optional)</label>
            <textarea id={`${id}-details`} rows={2} maxLength={300} value={details} onChange={(e) => setDetails(e.target.value)} className="mt-1 w-full rounded-sm border border-ink/40 bg-white/40 p-2" />
            <Honeypot />
            <FormError>{error}</FormError>
            <div className="mt-4 flex items-center gap-6">
              <button className="tag tag-ink" disabled={busy}>{busy ? "Sending..." : "Send report"}</button>
              <button type="button" className="quiet link" onClick={() => dialog.current?.close()}>Never mind</button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
