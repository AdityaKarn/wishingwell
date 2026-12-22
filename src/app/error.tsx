"use client";

import { useEffect } from "react";
import { Sky } from "@/components/scene/Sky";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main className="grid min-h-svh place-items-center px-5 text-center">
      <Sky />
      <div>
        <h1 className="text-[2.8rem]">The lantern went out</h1>
        <p className="mx-auto mt-3 max-w-sm">Something went wrong at our end. Give us a moment to find the matches.</p>
        <button type="button" className="tag tag-gold mt-7" onClick={reset}>Try again</button>
      </div>
    </main>
  );
}
