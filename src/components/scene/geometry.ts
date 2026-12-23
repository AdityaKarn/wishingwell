/**
 * Where things are in the well paintings (640 × 760). These match the numbers in
 * scripts/art/paint.js, so that whatever falls lands in the painted water.
 */
export const WELL = { cx: 320, rimY: 484, innerRx: 158, innerRy: 41, waterY: 497, beamY: 270 };

const round = (n: number) => Math.round(n * 10) / 10;

/** A four-pointed star, centred on 0,0. */
export const starPath = (r: number) => {
  const k = round(r * 0.12);
  return `M0 ${-r}Q${k} ${-k} ${round(r * 0.82)} 0Q${k} ${k} 0 ${r}Q${-k} ${k} ${round(-r * 0.82)} 0Q${-k} ${-k} 0 ${-r}Z`;
};

/** A soft, scalloped window: arcs strung around a rounded rectangle. */
export function scallops(width: number, height: number, across: number, down: number, depth: number) {
  const [w, h] = [width - depth * 2, height - depth * 2];
  const points: [number, number][] = [];
  for (let i = 0; i < across; i++) points.push([depth + (w * i) / across, depth]);
  for (let i = 0; i < down; i++) points.push([width - depth, depth + (h * i) / down]);
  for (let i = 0; i < across; i++) points.push([width - depth - (w * i) / across, height - depth]);
  for (let i = 0; i < down; i++) points.push([depth, height - depth - (h * i) / down]);
  return points.reduce((d, [x, y], i) => {
    const [nx, ny] = points[(i + 1) % points.length];
    const chord = Math.hypot(nx - x, ny - y);
    const r = round((chord * chord) / (8 * depth) + depth / 2);
    return `${d}${i ? "" : `M${round(x)} ${round(y)}`}A${r} ${r} 0 0 1 ${round(nx)} ${round(ny)}`;
  }, "") + "Z";
}
