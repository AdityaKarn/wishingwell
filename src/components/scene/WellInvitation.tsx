"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useStill } from "@/components/ui/MotionPreference";
import { Envelope, FoldedNote } from "./Sky";
import { Well, type WellHandle } from "./Well";

/** The homepage well. Toss a coin in and a wish comes up. */
export function WellInvitation({ className }: { className?: string }) {
  const router = useRouter();
  const well = useRef<WellHandle>(null);
  const [tossing, setTossing] = useState(false);
  const { still } = useStill();

  const toss = async () => {
    if (tossing) return;
    if (!still) {
      setTossing(true);
      await well.current?.drop("coin");
      await new Promise((resolve) => setTimeout(resolve, 650));
    }
    router.push("/draw");
  };

  return (
    <div className={className}>
      <button type="button" onClick={toss} className="well-button group absolute inset-x-[14%] bottom-[4%] top-[2%] z-10 rounded-[40%]" aria-label="Toss a coin into the well and draw a wish">
        <span className="absolute left-1/2 top-[72%] w-max -translate-x-1/2 rotate-[-2deg] font-hand text-[1.15rem] text-midnight opacity-90 transition group-hover:scale-105 sm:text-[1.3rem]" aria-hidden="true">
          <span className="paper block px-4 py-1.5">toss a coin in</span>
        </span>
      </button>
      <Well ref={well} className="well-art block w-full" />
      <Envelope className="drift pointer-events-none absolute left-[-1%] top-[24%] w-[13%] [animation-delay:-3s]" />
      <FoldedNote className="drift pointer-events-none absolute right-[3%] top-[52%] w-[9%] [animation-delay:-6s]" />
    </div>
  );
}
