let finished = false;
let waiting: Promise<void> | null = null;

export const isSceneReady = () => finished;

/**
 * Settles once the paintings and the handwriting are loaded and decoded, so that
 * nothing pops in halfway through an animation. A very slow connection stops waiting.
 */
export function sceneReady(): Promise<void> {
  waiting ??= (async () => {
    const dusk = window.matchMedia("(max-width: 767px)").matches ? "dusk-tall" : "dusk";
    const pictures = ["well-back", "well-front", dusk].map((name) => {
      const picture = new Image();
      picture.src = `/art/${name}.webp`;
      return picture.decode();
    });
    const hand = getComputedStyle(document.documentElement).getPropertyValue("--font-letter");
    const lettering = hand ? document.fonts.load(`20px ${hand}`) : null;
    await Promise.race([Promise.allSettled([...pictures, lettering]), new Promise((resolve) => setTimeout(resolve, 8_000))]);
    finished = true;
  })();
  return waiting;
}
