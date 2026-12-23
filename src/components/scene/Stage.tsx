"use client";

import { forwardRef } from "react";
import { motion } from "motion/react";
import { Dusk } from "./Dusk";
import { Well, type WellHandle } from "./Well";

/** Evening in the meadow. The well rests low until it is needed. */
export const Stage = forwardRef<WellHandle, { raised: boolean }>(function Stage({ raised }, ref) {
  return (
    <div className="pointer-events-none fixed inset-0 -z-[5] overflow-hidden" aria-hidden="true">
      <Dusk />
      <motion.div className="absolute inset-x-0 bottom-[-2svh] mx-auto w-[min(94vw,68svh)]" initial={false}
        animate={{ y: raised ? "0%" : "72%" }} transition={{ duration: 0.85, ease: [0.3, 0.7, 0.2, 1] }}>
        <Well ref={ref} className="block w-full" />
      </motion.div>
    </div>
  );
});
