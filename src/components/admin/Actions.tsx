"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { AdminAction } from "@/app/api/admin/action/route";
import { RequestError, send } from "@/lib/client";

export function useAdminAction() {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async (action: AdminAction) => {
    setSending(true);
    setError(null);
    try {
      await send("/api/admin/action", action);
      startRefresh(() => router.refresh());
      return true;
    } catch (e) {
      if (e instanceof RequestError && e.code === "signed_out") router.replace("/admin/login");
      setError(e instanceof RequestError ? e.message : "That didn't work. Please try again.");
      return false;
    } finally {
      setSending(false);
    }
  };
  return { run, busy: sending || refreshing, error };
}

export type ActionButton = { label: string; action: AdminAction; tone?: "main" | "plain" | "danger"; confirm?: string };

const TONES = {
  main: "bg-gold text-midnight font-semibold hover:brightness-110",
  plain: "border border-lavender/50 hover:bg-lavender/15",
  danger: "text-[#f3a9b5] underline underline-offset-4 decoration-[#f3a9b5]/50 hover:decoration-current",
};

export function Actions({ buttons }: { buttons: ActionButton[] }) {
  const { run, busy, error } = useAdminAction();
  return (
    <div>
      <div className="flex flex-wrap gap-2.5">
        {buttons.map(({ label, action, tone = "plain", confirm: question }) => (
          <button key={label} type="button" disabled={busy} className={`min-h-11 rounded-md px-4 transition disabled:opacity-50 ${TONES[tone]}`}
            onClick={() => { if (!question || window.confirm(question)) run(action); }}>{label}</button>
        ))}
      </div>
      <p role="alert" className="mt-2 text-[#f3a9b5] empty:hidden">{error}</p>
    </div>
  );
}
