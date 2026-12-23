"use client";

import { useState, useSyncExternalStore } from "react";
import { copyText } from "@/lib/client";

const never = () => () => {};
/** False on the server, so the page never promises a share sheet the device lacks. */
export const useCanShare = () => useSyncExternalStore(never, () => typeof navigator.share === "function", () => false);

export function CopyButton({ text, label, copied = "Copied", className = "quiet link", onCopied }: { text: () => string; label: string; copied?: string; className?: string; onCopied?: () => void }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <button type="button" className={className} onClick={async () => {
      const ok = await copyText(text());
      setState(ok ? "copied" : "failed");
      if (ok) onCopied?.();
      setTimeout(() => setState("idle"), 2400);
    }}>
      <span aria-live="polite">{state === "copied" ? copied : state === "failed" ? "Couldn't copy" : label}</span>
    </button>
  );
}

export function ShareBar({ slug, className = "", children }: { slug: string; className?: string; children?: React.ReactNode }) {
  const canShare = useCanShare();
  const address = () => `${window.location.origin}/wish/${slug}`;
  return (
    <div className={`hush mx-auto flex w-fit flex-wrap items-center justify-center gap-x-6 px-6 py-0.5 ${className}`}>
      {canShare && (
        <button type="button" className="quiet link" onClick={() => {
          // Closing the share sheet rejects the promise, which is not an error.
          navigator.share({ title: "A wish from The Wishing Well", text: "I found this wish in the well.", url: address() }).catch(() => {});
        }}>Share this wish</button>
      )}
      <CopyButton text={address} label="Copy link" copied="Link copied" />
      <a className="quiet link" href={`/wish/${slug}/card`} download={`wish-${slug}.png`}>Save as a card</a>
      {children}
    </div>
  );
}
