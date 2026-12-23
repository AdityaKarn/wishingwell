"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { RequestError, send } from "@/lib/client";

const field = "mt-1 w-full rounded-sm border border-ink/40 bg-white/45 px-3 py-2.5";

export function LoginForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <main className="grid min-h-svh place-items-center px-5">
      <form className="paper w-full max-w-sm px-8 py-9" onSubmit={async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        setBusy(true);
        setError(null);
        try {
          await send("/api/admin/login", { email: form.get("email"), password: form.get("password") });
          router.replace("/admin");
          router.refresh();
        } catch (e) {
          setError(e instanceof RequestError ? e.message : "Something went wrong. Please try again.");
          setBusy(false);
        }
      }}>
        <h1 className="text-[2rem]">The moderators&rsquo; desk</h1>
        <label htmlFor="email" className="mt-6 block font-medium">Email</label>
        <input id="email" name="email" type="email" required autoComplete="username" className={field} />
        <label htmlFor="password" className="mt-4 block font-medium">Password</label>
        <input id="password" name="password" type="password" required autoComplete="current-password" className={field} />
        <p role="alert" className="mt-3 font-medium text-berry empty:hidden">{error}</p>
        <button className="tag tag-ink mt-5 w-full" disabled={busy}>{busy ? "Signing in..." : "Sign in"}</button>
      </form>
    </main>
  );
}
