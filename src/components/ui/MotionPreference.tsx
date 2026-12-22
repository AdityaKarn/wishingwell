"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import { MotionConfig } from "motion/react";

const KEY = "wd:still";
const listeners = new Set<() => void>();
const query = "(prefers-reduced-motion: reduce)";

function subscribe(listener: () => void) {
  listeners.add(listener);
  const media = window.matchMedia(query);
  media.addEventListener("change", listener);
  return () => { listeners.delete(listener); media.removeEventListener("change", listener); };
}

const Still = createContext({ still: false, system: false, setStill: (() => {}) as (value: boolean) => void });

/** True when animations should be skipped, by system setting or by the footer switch. */
export const useStill = () => useContext(Still);

export function MotionPreference({ children }: { children: React.ReactNode }) {
  const chosen = useSyncExternalStore(subscribe, () => "still" in document.documentElement.dataset, () => false);
  const system = useSyncExternalStore(subscribe, () => window.matchMedia(query).matches, () => false);
  const setStill = (value: boolean) => {
    if (value) document.documentElement.dataset.still = "";
    else delete document.documentElement.dataset.still;
    try { localStorage.setItem(KEY, value ? "1" : "0"); } catch {}
    listeners.forEach((listener) => listener());
  };
  return (
    <Still.Provider value={{ still: chosen || system, system, setStill }}>
      <MotionConfig reducedMotion={chosen ? "always" : "user"}>{children}</MotionConfig>
    </Still.Provider>
  );
}

export function StillnessSwitch() {
  const { still, system, setStill } = useStill();
  if (system) return <span className="quiet">Animations are off, as your device asks</span>;
  return (
    <button type="button" className="quiet link" aria-pressed={still} onClick={() => setStill(!still)}>
      {still ? "Let the stars move again" : "Keep everything still"}
    </button>
  );
}
