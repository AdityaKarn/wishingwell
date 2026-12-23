"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useStill } from "@/components/ui/MotionPreference";
import { Doodle, Envelope, Star } from "./Doodles";
import { scallops } from "./geometry";
import { sceneReady } from "./ready";
import { Well, type WellHandle } from "./Well";

const FRAME = scallops(1100, 1240, 5, 6, 46);

/** The homepage well, standing in its painted window. Toss a coin in and a wish comes up. */
export function WellInvitation({ className }: { className?: string }) {
  const router = useRouter();
  const well = useRef<WellHandle>(null);
  const [tossing, setTossing] = useState(false);
  const { still } = useStill();

  // Fetch the next scene while this one is being looked at.
  useEffect(() => {
    const later = setTimeout(() => void sceneReady(), 1200);
    return () => clearTimeout(later);
  }, []);

  const toss = async () => {
    if (tossing) return;
    if (!still) {
      setTossing(true);
      await well.current?.drop("coin");
      await new Promise((resolve) => setTimeout(resolve, 900));
    }
    router.push("/draw");
  };

  return (
    <div className={className}>
      <svg viewBox="0 0 1100 1240" className="block w-full" aria-hidden="true" focusable="false" overflow="visible">
        <defs><clipPath id="frame"><path d={FRAME} /></clipPath></defs>
        <image href="/art/window.webp" width="1100" height="1240" preserveAspectRatio="xMidYMid slice" clipPath="url(#frame)" />
        <path d={FRAME} fill="none" stroke="#7276cf" strokeWidth="4" strokeLinejoin="round" transform="translate(-15 -17) scale(1.026)" />
      </svg>
      <button type="button" onClick={toss} className="well-button group absolute bottom-[5%] left-[18%] right-[18%] top-[22%] z-10 rounded-[30%]" aria-label="Toss a coin into the well and draw a wish">
        <span className="absolute left-1/2 top-[74%] w-max -translate-x-1/2 -rotate-3 font-hand text-[1.1rem] text-ink transition group-hover:scale-105 sm:text-[1.3rem]" aria-hidden="true">
          <span className="paper block px-4 py-1.5">toss a coin in</span>
        </span>
      </button>
      <Well ref={well} className="well-art absolute bottom-[3%] left-[12%] w-[76%]" />
      <Doodle kind="cloud" className="absolute -right-[21%] top-[5%] hidden w-[24%] lg:block" />
      <Star solid className="twinkle absolute -left-[4%] top-[10%] w-[7%] text-white" /><Star className="absolute -left-[9%] top-[17%] w-[4.5%]" />
      <Envelope className="drift absolute -left-[7%] top-[44%] w-[17%] [animation-delay:-3s]" />
      <Doodle kind="posy" className="absolute -right-[20%] bottom-[2%] hidden w-[18%] lg:block" />
    </div>
  );
}
