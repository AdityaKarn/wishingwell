"use client";

import { forwardRef } from "react";
import { motion } from "motion/react";
import { Hills } from "./Sky";
import { Well, type WellHandle } from "./Well";

/** The well at the foot of the page, resting low until it is needed. */
export const Stage = forwardRef<WellHandle, { raised: boolean }>(function Stage({ raised }, ref) {
  return (
    <div className="pointer-events-none fixed inset-0 -z-[5] overflow-hidden" aria-hidden="true">
      <Hills className="absolute inset-x-0 bottom-0 h-[34svh] w-full" />
      <motion.div className="absolute inset-x-0 bottom-[-1svh] mx-auto w-[min(94vw,68svh)]" initial={false}
        animate={{ y: raised ? "0%" : "60%", opacity: raised ? 1 : 0.6 }} transition={{ duration: 0.85, ease: [0.3, 0.7, 0.2, 1] }}>
        <Well ref={ref} className="block w-full" />
      </motion.div>
    </div>
  );
});
