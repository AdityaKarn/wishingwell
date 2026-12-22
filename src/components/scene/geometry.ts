/**
 * The well is drawn from geometry rather than traced: stones are laid around a
 * cylinder and tinted by how far they face the moon. Everything is rounded so
 * the server and the browser draw exactly the same picture.
 */

export const WELL = { cx: 320, rimY: 478, rx: 186, ry: 44, innerRx: 152, innerRy: 31, baseY: 690, baseRx: 200, baseRy: 50 };

const round = (n: number) => Math.round(n * 10) / 10;

/** A small repeatable random source, so the masonry never changes between renders. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

type Rgb = [number, number, number];
const SHADOW: Rgb = [38, 38, 82];
const MIDDLE: Rgb = [98, 90, 143];
const MOONLIT: Rgb = [190, 177, 214];

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * t) as Rgb;
const css = (c: Rgb) => `rgb(${c.map((v) => Math.round(Math.max(0, Math.min(255, v)))).join(" ")})`;

/** -90° is the left edge, 90° the right. The moon hangs up and to the right. */
function stoneColour(angle: number, jitter: number): string {
  const facing = Math.max(0, Math.cos(((angle - 42) * Math.PI) / 180));
  const base = facing < 0.55 ? mix(SHADOW, MIDDLE, facing / 0.55) : mix(MIDDLE, MOONLIT, (facing - 0.55) / 0.6);
  return css(base.map((v) => v + (jitter - 0.5) * 22) as Rgb);
}

export type Shape = { d: string; fill: string };

const at = (angle: number, rx: number, ry: number, y: number) => {
  const a = (angle * Math.PI) / 180;
  return `${round(WELL.cx + rx * Math.sin(a))} ${round(y + ry * Math.cos(a))}`;
};

function ring(edges: number[], from: number, to: number, side: (angle: number, edge: "top" | "bottom") => string, gap: number) {
  return edges.slice(0, -1).map((start, i) => {
    const a = Math.max(from, start + gap);
    const b = Math.min(to, edges[i + 1] - gap);
    const mid = (a + b) / 2;
    return { mid, d: `M${side(a, "top")} L${side(mid, "top")} L${side(b, "top")} L${side(b, "bottom")} L${side(mid, "bottom")} L${side(a, "bottom")} Z` };
  });
}

export const wallStones: Shape[] = (() => {
  const random = seeded(1911);
  const courses = 5;
  const top = WELL.rimY + 26;
  const height = (WELL.baseY - top) / courses;
  const stones: Shape[] = [];
  for (let c = 0; c < courses; c++) {
    const edges = [-90];
    let angle = -90 + (c % 2 ? 13 : 24);
    while (angle < 80) { edges.push(angle); angle += 19 + random() * 13; }
    edges.push(90);
    const level = (edge: "top" | "bottom") => top + height * (c + (edge === "top" ? 0.09 : 0.91));
    const flare = (y: number) => (y - WELL.rimY) / (WELL.baseY - WELL.rimY);
    const wobble = random() * 2;
    for (const { d, mid } of ring(edges, -89, 89, (a, edge) => {
      const y = level(edge);
      const f = flare(y);
      return at(a, 170 + 24 * f, 38 + 10 * f, y - 10 + wobble);
    }, 1.5)) stones.push({ d, fill: stoneColour(mid, random()) });
  }
  return stones;
})();

/** The capping stones: a front face, and a top face you could rest your elbows on. */
const rimEdges = (() => {
  const random = seeded(77);
  const edges = [-90];
  let angle = -76;
  while (angle < 82) { edges.push(angle); angle += 20 + random() * 8; }
  return [...edges, 90];
})();

export const rimFront: Shape[] = ring(rimEdges, -89.5, 89.5, (a, edge) => at(a, WELL.rx, WELL.ry, WELL.rimY + (edge === "top" ? 3 : 27)), 0.9)
  .map(({ d, mid }, i) => ({ d, fill: stoneColour(mid, ((i * 37) % 10) / 10) }));

export const rimTop: Shape[] = (() => {
  const random = seeded(5);
  const edges = Array.from({ length: 19 }, (_, i) => -180 + i * 20);
  return ring(edges, -180, 180, (a, edge) => (edge === "bottom" ? at(a, WELL.rx - 2, WELL.ry - 1, WELL.rimY) : at(a, WELL.innerRx + 3, WELL.innerRy + 1, WELL.rimY + 1)), 0.8)
    .map(({ d }) => ({ d, fill: css(mix([128, 118, 170], [214, 203, 226], random())) }));
})();

/** A roof that has settled a little over the years. */
const ridge = (x: number) => 82 + 9 * Math.cos(((x - 320) / 140) * (Math.PI / 2)) ;
export const shingles: Shape[] = (() => {
  const random = seeded(404);
  const rows = 6;
  const out: Shape[] = [];
  for (let r = rows - 1; r >= 0; r--) {
    const t0 = r / rows;
    const t1 = (r + 1) / rows;
    const half = (t: number) => 128 + 112 * t + 14 * t * t;
    const y = (x: number, t: number) => ridge(320 + ((x - 320) * 128) / half(t)) + 140 * t + 16 * t * Math.pow((x - 320) / half(t), 2) * -1;
    const count = 9 + r;
    const w = (half(t1) * 2) / count;
    for (let i = 0; i < count + (r % 2); i++) {
      const left = Math.max(320 - half(t1), 320 - half(t1) + (i - (r % 2) / 2) * w);
      const right = Math.min(320 + half(t1), 320 - half(t1) + (i + 1 - (r % 2) / 2) * w);
      const topL = 320 + ((left - 320) * half(t0)) / half(t1);
      const topR = 320 + ((right - 320) * half(t0)) / half(t1);
      const drop = 7 + random() * 4;
      const mid = (left + right) / 2;
      const light = Math.max(0, Math.min(1, (mid - 90) / 460)) * 0.75 + random() * 0.22;
      out.push({
        d: `M${round(topL)} ${round(y(topL, t0) - 3)} L${round(topR)} ${round(y(topR, t0) - 3)} L${round(right)} ${round(y(right, t1))} Q${round(mid)} ${round(y(mid, t1) + drop * 1.7)} ${round(left)} ${round(y(left, t1))} Z`,
        fill: css(mix([46, 42, 92], [142, 127, 180], light)),
      });
    }
  }
  return out;
})();

export type Star = { x: number; y: number; r: number; delay: number; bright: boolean };
export const stars: Star[] = (() => {
  const random = seeded(2024);
  return Array.from({ length: 130 }, () => {
    const y = random();
    return { x: round(random() * 1600), y: round(y * y * 760), r: round(0.6 + random() * 1.3), delay: round(random() * 7), bright: random() > 0.9 };
  });
})();

/** A four-pointed star, centred on 0,0. */
export const starPath = (r: number) => {
  const k = round(r * 0.16);
  return `M0 ${-r}Q${k} ${-k} ${r} 0Q${k} ${k} 0 ${r}Q${-k} ${k} ${-r} 0Q${-k} ${-k} 0 ${-r}Z`;
};
