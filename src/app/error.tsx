"use client";

import { useEffect } from "react";
import { Dusk } from "@/components/scene/Dusk";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main className="grid min-h-svh place-items-center px-5 text-center text-cream">
      <Dusk />
      <div className="relative">
        <h1 className="text-[2.8rem]">The rope slipped</h1>
        <p className="mx-auto mt-3 max-w-sm">Something went wrong at our end. Give us a moment to wind it back up.</p>
        <button type="button" className="tag tag-poppy mt-7" onClick={reset}>Try again</button>
      </div>
    </main>
  );
}
