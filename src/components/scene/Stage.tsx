"use client";

import { forwardRef, useEffect, useState } from "react";
import { Dusk } from "./Dusk";
import { isSceneReady, sceneReady } from "./ready";
import { Well, type WellHandle } from "./Well";

/** Evening in the meadow, faded in whole once it is painted. The well rests low until it is needed. */
export const Stage = forwardRef<WellHandle, { raised: boolean }>(function Stage({ raised }, ref) {
  const [ready, setReady] = useState(isSceneReady);
  useEffect(() => {
    let here = true;
    sceneReady().then(() => { if (here) setReady(true); });
    return () => { here = false; };
  }, []);
  return (
    <div className="stage pointer-events-none fixed inset-0 -z-[5] overflow-hidden" aria-hidden="true">
      <div className={`stage-scene absolute inset-0 ${ready ? "" : "opacity-0"}`}>
        <Dusk />
        <div className={`stage-well absolute inset-x-0 bottom-[-2svh] mx-auto w-[min(94vw,68svh)] ${raised ? "" : "translate-y-[72%]"}`}>
          <Well ref={ref} className="relative w-full" />
        </div>
      </div>
    </div>
  );
});
