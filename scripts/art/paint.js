/* Paints the site's artwork on a canvas, stroke by stroke. Run with: node scripts/art/render.mjs */

let seed = 1;
const rnd = () => (seed = (seed * 16807) % 2147483647, (seed - 1) / 2147483646);
const between = (a, b) => a + rnd() * (b - a);
const pick = (list) => list[Math.floor(rnd() * list.length)];
const TAU = Math.PI * 2;
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, t) => { const [x, y] = [hex(a), hex(b)]; return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * Math.max(0, Math.min(1, t))).toString(16).padStart(2, "0")).join(""); };
const ramp = (stops, t) => { for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])); return stops.at(-1)[1]; };
const jitter = (c, amount) => { const d = (rnd() - 0.5) * amount; return "#" + hex(c).map((v) => Math.max(0, Math.min(255, Math.round(v + d + (rnd() - 0.5) * amount * 0.4))).toString(16).padStart(2, "0")).join(""); };

let ctx, W, H;
function begin(w, h, scale, s) {
  const canvas = document.createElement("canvas");
  canvas.width = w * scale; canvas.height = h * scale;
  ctx = canvas.getContext("2d"); ctx.scale(scale, scale); ctx.lineCap = "round"; ctx.lineJoin = "round";
  [W, H, seed] = [w, h, s];
  return canvas;
}

/** One dry-brush stroke: a bundle of bristles, some of them out of paint. */
function brush(x, y, angle, length, width, colour, { alpha = 0.5, bend = 0.12, dry = 0.35, hair = 1.5 } = {}) {
  const n = Math.max(3, Math.round(width / hair));
  const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
  const curve = (rnd() - 0.5) * bend * length * 2;
  for (let i = 0; i < n; i++) {
    if (rnd() < dry) continue;
    const off = (i / (n - 1) - 0.5) * width;
    const from = between(0, 0.18) * length, to = length * between(0.72, 1);
    const [ax, ay] = [x - dy * off + dx * from, y + dx * off + dy * from];
    const [bx, by] = [x - dy * off + dx * to, y + dx * off + dy * to];
    ctx.globalAlpha = alpha * between(0.45, 1);
    ctx.strokeStyle = jitter(colour, 16);
    ctx.lineWidth = hair * between(0.7, 1.5);
    ctx.beginPath(); ctx.moveTo(ax, ay);
    ctx.quadraticCurveTo((ax + bx) / 2 - dy * curve, (ay + by) / 2 + dx * curve, bx, by); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/** A single blade of grass or flick of pencil. */
function wisp(x, y, angle, length, colour, { width = 1.4, bend = 0.35, alpha = 0.85 } = {}) {
  const c = (rnd() - 0.5) * bend * length * 2;
  const [ex, ey] = [x + Math.cos(angle) * length, y + Math.sin(angle) * length];
  ctx.globalAlpha = alpha; ctx.strokeStyle = colour; ctx.lineWidth = width;
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.quadraticCurveTo((x + ex) / 2 - Math.sin(angle) * c, (y + ey) / 2 + Math.cos(angle) * c, ex, ey); ctx.stroke();
  ctx.globalAlpha = 1;
}

function flower(x, y, r, petal = "#f6f0dc", heart = "#c0622c") {
  const turn = rnd() * TAU, n = 5;
  for (let i = 0; i < n; i++) {
    const a = turn + (i / n) * TAU + between(-0.12, 0.12), l = r * between(0.85, 1.1);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.fillStyle = jitter(petal, 22); ctx.globalAlpha = 0.94;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.bezierCurveTo(l * 0.4, -l * 0.52, l * 1.02, -l * 0.42, l, 0); ctx.bezierCurveTo(l * 1.02, l * 0.36, l * 0.4, l * 0.46, 0, 0); ctx.fill(); ctx.restore();
  }
  ctx.globalAlpha = 1; ctx.fillStyle = jitter(heart, 20); ctx.beginPath(); ctx.arc(x, y, r * 0.27, 0, TAU); ctx.fill();
}

function seedhead(x, y, r) {
  ctx.globalAlpha = 0.34; ctx.fillStyle = "#cfe6d8"; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.globalAlpha = 0.5; ctx.fillStyle = "#6db3b4"; ctx.beginPath(); ctx.arc(x, y, r * 0.62, 0, TAU); ctx.fill();
  for (let i = 0; i < 9; i++) wisp(x, y, rnd() * TAU, r * 0.95, "#eef8ec", { width: 0.6, alpha: 0.5, bend: 0 });
  ctx.globalAlpha = 1;
}

function grain(amount) {
  const { width, height } = ctx.canvas, image = ctx.getImageData(0, 0, width, height), d = image.data;
  for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const n = (rnd() - 0.5) * amount; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  ctx.putImageData(image, 0, 0);
}

const sway = (x, y) => Math.sin(x * 0.0061 + 1.3) + Math.sin(y * 0.0083 - x * 0.0032) + 0.6 * Math.sin((x + y) * 0.0127 + 2);

// ------------------------------------------------------------------ the meadow, seen from above, with a clearing for a note

function meadow(w, h, clearing) {
  const canvas = begin(w, h, 1, 4211);
  ctx.fillStyle = "#4a6722"; ctx.fillRect(0, 0, w, h);
  const { x: cx, y: cy, rx, ry } = clearing;
  const near = (x, y) => Math.hypot((x - cx) / rx, (y - cy) / ry);
  const flow = (x, y) => { const ring = Math.atan2((y - cy) / ry, (x - cx) / rx) + Math.PI / 2, k = Math.max(0, 1 - (near(x, y) - 0.8) / 1.1); const wild = -Math.PI / 2 + sway(x, y) * 0.75; return wild + Math.atan2(Math.sin(ring - wild), Math.cos(ring - wild)) * Math.min(1, k); };
  const area = (w * h) / 1e6;
  for (let i = 0; i < 1500 * area; i++) { const x = between(-60, w + 30), y = between(-30, h + 60), t = (sway(x * 1.5, y * 1.5) + 2.6) / 5.2; brush(x, y, flow(x, y), between(60, 170), between(18, 48), ramp([[0, "#2c4716"], [0.4, "#405e1f"], [0.7, "#627f38"], [1, "#8aa35a"]], t + between(-0.18, 0.18)), { alpha: 0.42, dry: 0.45, bend: 0.2 }); }
  for (let i = 0; i < 900 * area; i++) { const a = rnd() * TAU, q = between(0, 1.28), x = cx + Math.cos(a) * q * rx, y = cy + Math.sin(a) * q * ry; brush(x, y, flow(x, y), between(40, 130), between(12, 34), ramp([[0, "#6c8a2e"], [0.55, "#8ea634"], [0.85, "#a9b53d"], [1.28, "#7f9630"]], q), { alpha: q > 1.05 ? 0.2 : 0.36, dry: 0.5, bend: 0.22 }); }
  for (let c = 0; c < 88 * area; c++) {
    const x = between(0, w), y = between(0, h); if (near(x, y) < 0.95) continue;
    const a = flow(x, y) + between(-0.3, 0.3), n = Math.round(between(7, 22)), spread = between(30, 95);
    for (let i = 0; i < n; i++) { const o = between(-0.5, 0.5) * spread; wisp(x - Math.sin(a) * o, y + Math.cos(a) * o + between(-12, 12), a + between(-0.22, 0.22), between(50, 160), pick(["#a5c33c", "#93b435", "#bfd45b", "#7f9f31"]), { width: between(0.8, 1.9), alpha: between(0.55, 0.95), bend: 0.25 }); }
    if (rnd() < 0.42) {
      const [fx, fy] = [x + Math.cos(a) * between(30, 110), y + Math.sin(a) * between(30, 110)];
      if (near(fx, fy) < 0.98) continue;
      for (let i = 0; i < between(2, 6); i++) flower(fx + between(-46, 46), fy + between(-40, 40), between(8, 15));
      for (let i = 0; i < between(4, 9); i++) flower(fx + between(-62, 62), fy + between(-30, 74), between(3.5, 6), "#f3ead2", "#b5562c");
    }
    if (rnd() < 0.3) for (let i = 0; i < between(3, 8); i++) seedhead(x + between(-60, 60), y + between(-55, 55), between(5, 14));
  }
  for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU + between(-0.05, 0.05), q = between(0.98, 1.1), x = cx + Math.cos(a) * rx * q, y = cy + Math.sin(a) * ry * q; flower(x, y, between(8, 16)); flower(x + between(-24, 24), y + between(-20, 20), between(4, 7), "#f3ead2", "#b5562c"); if (i % 4 === 0) seedhead(x + between(-26, 26), y + between(-26, 26), between(7, 14)); }
  grain(14);
  return canvas;
}

// ------------------------------------------------------------------ skies and hills

function sky(w, h, stops, lean = -0.32) {
  for (let y = 0; y < h; y += 4) { ctx.fillStyle = ramp(stops, y / h); ctx.fillRect(0, y, w, 5); }
  for (let i = 0; i < (w * h) / 900; i++) { const y = between(-20, h), x = between(-120, w); brush(x, y, lean + sway(x, y) * 0.13, between(70, 210), between(16, 46), jitter(ramp(stops, y / h + between(-0.1, 0.1)), 14), { alpha: 0.24, dry: 0.5 }); }
}

function cloud(x, y, w, light, shade) {
  ctx.filter = "blur(9px)";
  for (let i = 0; i < 46; i++) { const t = between(-0.92, 0.92), r = w * 0.1 * (0.5 + 0.9 * Math.cos((t * Math.PI) / 2)), k = rnd(); ctx.globalAlpha = 0.5; ctx.fillStyle = mix(shade, light, k); ctx.beginPath(); ctx.arc(x + t * w * 0.44, y - k * w * 0.17 * Math.cos((t * Math.PI) / 2) - r * 0.35, r, 0, TAU); ctx.fill(); }
  ctx.filter = "none"; ctx.globalAlpha = 1;
  for (let i = 0; i < w * 0.95; i++) {
    const t = between(-1, 1), top = -Math.pow(Math.cos((t * Math.PI) / 2), 0.7) * w * 0.27 * (0.8 + 0.3 * Math.sin(t * 9 + x)), k = rnd();
    brush(x + t * w * 0.5, y + top * k, between(-0.5, 0.25), between(14, w * 0.17), between(6, 17), mix(shade, light, k * 1.15 + between(-0.12, 0.12)), { alpha: 0.5, dry: 0.4, bend: 0.4 });
  }
}

function hill(points, h, stops, { lines = [], count = 1 } = {}) {
  const at = (x) => { let i = 0; while (i < points.length - 2 && points[i + 1][0] < x) i++; const [[a, b], [c, d]] = [points[i], points[i + 1]], t = Math.max(0, Math.min(1, (x - a) / (c - a))), s = t * t * (3 - 2 * t); return b + (d - b) * s; };
  ctx.save(); ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 6) ctx.lineTo(x, at(x) + Math.sin(x * 0.31) * 0.7); ctx.lineTo(W, H); ctx.clip();
  ctx.fillStyle = stops[1][1]; ctx.fillRect(0, 0, W, H);
  const lowest = Math.min(...points.map((p) => p[1]));
  for (let i = 0; i < ((W * (H - lowest)) / 760) * count; i++) { const x = between(-80, W), y = at(x) + rnd() * h, slope = Math.atan2(at(x + 30) - at(x), 30); brush(x, y, slope + between(-0.16, 0.16), between(50, 150), between(10, 32), ramp(stops, (y - at(x)) / h + between(-0.2, 0.2)), { alpha: 0.42, dry: 0.42 }); }
  for (const [from, to, drop, colour] of lines) for (let i = 0; i < (to - from) / 5; i++) { const x = between(from, to), t = (x - from) / (to - from); brush(x, at(x) + drop + between(-5, 5) + t * 12, Math.atan2(at(x + 30) - at(x), 30), between(26, 70), 9 * Math.sin(t * Math.PI) + 3, colour, { alpha: 0.6, dry: 0.35 }); }
  ctx.restore();
  return at;
}

function grass(from, to, y, n, size, colours) { for (let i = 0; i < n; i++) { const x = between(from, to); wisp(x, y(x) + between(-3, 6), -Math.PI / 2 + between(-0.5, 0.5), size * between(0.4, 1.2), pick(colours), { width: between(1, 2.4), bend: 0.35, alpha: between(0.6, 1) }); } }

const PETALS = [["#f6f0dc", "#c0622c"], ["#f6f0dc", "#c0622c"], ["#d9472f", "#4a1d1a"], ["#7478d6", "#f3d98a"], ["#eaa22f", "#8a4a1c"], ["#eba3c8", "#b5562c"]];
const GREENS = ["#a5c33c", "#86a836", "#c3d466", "#5f8130", "#40601f"];

/** Afternoon, for the window on the homepage. */
function window_(w, h) {
  const canvas = begin(w, h, 1, 908);
  sky(w, h * 0.74, [[0, "#d793cf"], [0.2, "#b095df"], [0.5, "#7a7fd8"], [0.78, "#9aa3e6"], [1, "#e6c9e0"]]);
  cloud(w * 0.2, h * 0.24, w * 0.46, "#fff3dc", "#e4ab95"); cloud(w * 0.86, h * 0.15, w * 0.5, "#fff1da", "#dfa79c"); cloud(w * 0.78, h * 0.45, w * 0.34, "#fdeee4", "#b9a5dc");
  hill([[0, h * 0.58], [w * 0.42, h * 0.5], [w * 0.75, h * 0.58], [w, h * 0.53]], h * 0.2, [[0, "#9db36a"], [0.5, "#7f9c52"], [1, "#6a8944"]], { lines: [[w * 0.3, w * 0.8, 16, "#eaa3cf"]] });
  hill([[0, h * 0.62], [w * 0.3, h * 0.66], [w * 0.7, h * 0.6], [w, h * 0.65]], h * 0.2, [[0, "#86a34a"], [0.5, "#648435"], [1, "#4c6c25"]], { lines: [[0, w * 0.45, 20, "#eeb04a"], [w * 0.55, w, 14, "#eaa3cf"]] });
  const at = hill([[0, h * 0.75], [w * 0.5, h * 0.71], [w, h * 0.74]], h * 0.3, [[0, "#6f9136"], [0.4, "#4f7327"], [1, "#355019"]]);
  grass(0, w, (x) => at(x) + rnd() * h * 0.28, 1300, 44, GREENS);
  for (let i = 0; i < 80; i++) { const x = between(0, w), t = Math.sqrt(rnd()), [p, c] = pick(PETALS); flower(x, at(x) + 16 + t * h * 0.24, 5 + t * 13, p, c); }
  grain(18);
  return canvas;
}

/** Dusk, behind the pages where wishes are made and found. */
function dusk(w, h, tall) {
  const canvas = begin(w, h, 1, tall ? 77 : 1523), top = h * (tall ? 0.72 : 0.63);
  sky(w, h * 0.86, [[0, "#30356f"], [0.3, "#3a4a83"], [0.55, "#3f6a8c"], [0.76, "#5e959a"], [0.9, "#a7bfae"], [1, "#e3c3bf"]]);
  cloud(w * 0.1, h * 0.47, tall ? 330 : 430, "#c5aedd", "#5e72a6"); cloud(w * 0.93, h * 0.36, tall ? 300 : 520, "#c9a9d6", "#53689f"); cloud(w * 0.76, h * 0.56, 330, "#e4c0cc", "#7899a7");
  for (let i = 0; i < 130; i++) { const x = between(0, w), y = between(0, h * 0.5); ctx.globalAlpha = between(0.35, 0.9); ctx.fillStyle = "#fdf8e4"; ctx.beginPath(); ctx.arc(x, y, between(0.7, 1.9), 0, TAU); ctx.fill(); }
  hill([[0, top - 50], [w * 0.3, top - 96], [w * 0.62, top - 30], [w, top - 90]], h * 0.18, [[0, "#6f9a80"], [0.5, "#56826b"], [1, "#456e55"]]);
  hill([[0, top + 24], [w * 0.36, top - 22], [w * 0.7, top + 18], [w, top - 14]], h * 0.2, [[0, "#6b9050"], [0.5, "#4e7540"], [1, "#3a5c30"]], { lines: [[w * 0.05, w * 0.4, 16, "#d79ac4"], [w * 0.68, w * 0.98, 14, "#e2ad5a"]] });
  const at = hill([[0, top + 96], [w * 0.5, top + 62], [w, top + 92]], h * 0.36, [[0, "#66892f"], [0.35, "#466a24"], [1, "#243c14"]]);
  grass(0, w, (x) => at(x) + rnd() * h * 0.33, Math.round(w * 1.3), 50, ["#9dbb3c", "#7c9e33", "#587a2a", "#3b5b1d", "#b7cb58"]);
  for (let i = 0; i < w / 14; i++) { const x = between(0, w), t = Math.sqrt(rnd()), [p, c] = pick(PETALS); flower(x, at(x) + 22 + t * h * 0.27, 5 + t * 12, p, c); }
  for (let i = 0; i < w / 60; i++) { const x = between(0, w); seedhead(x, at(x) + between(30, h * 0.26), between(6, 13)); }
  grain(16);
  return canvas;
}

function nightpaper(size) {
  const canvas = begin(size, size, 1, 33);
  ctx.fillStyle = "#1b1e45"; ctx.fillRect(0, 0, size, size);
  // Fibres are drawn nine times so that the sheet tiles without a seam.
  for (let i = 0; i < 1500; i++) { const [x, y, a, l, c, s] = [rnd() * size, rnd() * size, rnd() * TAU, between(2, 11), pick(["#2c3068", "#13153a", "#3b4083", "#23265a"]), seed]; for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) { seed = s; wisp(x + ox, y + oy, a, l, c, { width: 0.7, alpha: 0.34 }); } }
  grain(15);
  return canvas;
}

// ------------------------------------------------------------------ the well (640 × 760), in two layers so notes can fall between them

const CX = 320, RIM = 482, RX = 206, RY = 62, IX = 160, IY = 43, FLOOR = 694;
const STONE = [[0, "#35495a"], [0.35, "#5c7480"], [0.68, "#93a5a5"], [1, "#dcdfcf"]];
const lightAt = (deg) => Math.max(0, Math.cos(((deg - 34) * Math.PI) / 180));
const round = (deg, rx, ry, y) => [CX + rx * Math.sin((deg * Math.PI) / 180), y + ry * Math.cos((deg * Math.PI) / 180)];

function outline(points) { ctx.beginPath(); points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); }

/** Fills a shape with paint, then loose strokes, a lit edge and a scratchy outline. */
function painted(points, tone, stops, { angle = 0, line = "#26323f", strokes = 14, size = 26 } = {}) {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]), [l, r, t, b] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  ctx.save(); outline(points); ctx.fillStyle = ramp(stops, tone); ctx.fill(); ctx.clip();
  for (let i = 0; i < strokes; i++) { const y = between(t, b), v = tone + (0.5 - (y - t) / (b - t || 1)) * 0.42 + between(-0.14, 0.14); brush(between(l - 8, r), y, angle + between(-0.35, 0.35), between(size * 0.5, size * 1.5), between(4, 11), ramp(stops, v), { alpha: 0.6, dry: 0.3, hair: 1.2 }); }
  ctx.restore();
  ctx.globalAlpha = 0.85; ctx.strokeStyle = line; ctx.lineWidth = 2.2; outline(points); ctx.stroke();
  ctx.globalAlpha = 0.35; ctx.lineWidth = 1; outline(points.map(([x, y]) => [x + between(-1.4, 1.4), y + between(-1.4, 1.4)])); ctx.stroke(); ctx.globalAlpha = 1;
}

const wobble = (points, amount) => points.map(([x, y]) => [x + between(-amount, amount), y + between(-amount, amount)]);
const arc = (a, b, rx, ry, y, n = 5) => Array.from({ length: n + 1 }, (_, i) => round(a + ((b - a) * i) / n, rx, ry, y));

function moss(x, y, w, n) { for (let i = 0; i < n; i++) { const t = between(-1, 1); brush(x + t * w, y + between(-3, 8) + rnd() * rnd() * 14, between(0.9, 2.1), between(5, 15), between(4, 9), pick(["#7fae4e", "#5d8a4a", "#a3c55e", "#4d9479"]), { alpha: 0.75, dry: 0.25, hair: 1.3 }); } }

const WOOD = [[0, "#3e3236"], [0.4, "#6f5648"], [0.72, "#a98763"], [1, "#dcc094"]];

function wellBack() {
  const canvas = begin(640, 760, 2, 611);
  // inside of the far wall
  outline(arc(0, 360, RX, RY, RIM, 60)); ctx.fillStyle = "#33434f"; ctx.fill();
  for (let i = 0; i < 9; i++) { const a = 95 + i * 19, b = a + 18.2; painted(wobble([...arc(a, b, IX + 2, IY, RIM + 1), ...arc(b, a, RX, RY, RIM)], 0.9), 0.66 + 0.3 * lightAt((a + b) / 2 - 60) + between(-0.08, 0.08), STONE, { strokes: 10 }); }
  // water, lit from within
  ctx.save(); outline(arc(0, 360, IX, IY, RIM + 2, 60)); ctx.clip();
  ctx.fillStyle = "#20364f"; ctx.fillRect(0, 380, 640, 200);
  for (let i = 0; i < 90; i++) brush(between(150, 480), between(RIM - 44, RIM - 14), Math.PI / 2, between(8, 22), between(6, 14), pick(["#2b4660", "#38586f", "#22374f"]), { alpha: 0.6 });
  const wy = RIM + 13;
  outline(arc(0, 360, IX - 4, IY - 5, wy, 60)); ctx.clip();
  const g = ctx.createRadialGradient(CX, wy + 6, 4, CX, wy, IX); g.addColorStop(0, "#c9f7ff"); g.addColorStop(0.22, "#63cdf6"); g.addColorStop(0.6, "#2d86e2"); g.addColorStop(1, "#1f4fae"); ctx.fillStyle = g; ctx.fillRect(100, 400, 440, 200);
  for (let i = 0; i < 260; i++) { const a = rnd() * TAU, q = Math.sqrt(rnd()), x = CX + Math.cos(a) * q * IX, y = wy + Math.sin(a) * q * (IY - 5); brush(x - 14, y, between(-0.06, 0.06), between(12, 44), between(2, 5), ramp([[0, "#d8faff"], [0.3, "#79d6f8"], [0.65, "#3a97ea"], [1, "#2459bd"]], q + between(-0.16, 0.16)), { alpha: 0.6, dry: 0.3, hair: 1.1 }); }
  for (const [q, o] of [[0.26, 0.95], [0.47, 0.75], [0.72, 0.5]]) { ctx.strokeStyle = "#e9fcff"; ctx.globalAlpha = o; ctx.lineWidth = 2; for (let a = 0; a < 360; a += between(38, 70)) { ctx.beginPath(); ctx.ellipse(CX, wy + 2, IX * q, (IY - 5) * q, 0, (a * Math.PI) / 180, ((a + between(18, 46)) * Math.PI) / 180); ctx.stroke(); } }
  ctx.globalAlpha = 1; ctx.restore();
  ctx.strokeStyle = "#22303c"; ctx.lineWidth = 2.4; outline(arc(0, 360, IX, IY, RIM + 2, 60)); ctx.stroke();
  // posts and braces
  for (const m of [-1, 1]) {
    const X = (v) => CX + m * v, lit = m > 0 ? 0.62 : 0.4;
    painted(wobble([[X(196), RIM + 14], [X(156), RIM + 20], [X(154), RIM - 24], [X(192), RIM - 28]], 1.2), lit + 0.2, STONE, { strokes: 22 });
    painted(wobble([[X(188), RIM - 20], [X(162), RIM - 17], [X(160), 186], [X(186), 184]], 1.2), lit, WOOD, { angle: Math.PI / 2, strokes: 60, size: 60, line: "#2c2326" });
    painted(wobble([[X(162), 300], [X(160), 272], [X(116), 196], [X(98), 196]], 1), lit - 0.06, WOOD, { angle: Math.PI / 2 + m * 0.5, strokes: 20, size: 44, line: "#2c2326" });
    for (let i = 0; i < 6; i++) wisp(X(between(166, 183)), between(200, 390), Math.PI / 2, between(30, 80), "#33282b", { width: 1.1, alpha: 0.55, bend: 0.06 });
    painted(wobble([[X(193), 332], [X(157), 334], [X(157), 322], [X(193), 320]], 0.8), lit + 0.12, WOOD, { line: "#2c2326" });
  }
  // windlass
  painted(wobble([[120, 262], [548, 258], [548, 276], [120, 281]], 1.2), 0.6, WOOD, { strokes: 46, size: 60, line: "#2c2326" });
  for (const [a, b] of [[212, 276], [364, 428]]) for (let x = a; x < b; x += 8.2) painted(wobble([[x, 255], [x + 8, 254], [x + 11, 284], [x + 3, 286]], 0.7), 0.55 + 0.35 * Math.sin(((x - a) / (b - a)) * Math.PI), [[0, "#6b5440"], [0.5, "#b2926a"], [1, "#ead3a4"]], { angle: Math.PI / 2, strokes: 5, size: 18, line: "#4a382e" });
  painted(wobble([[546, 260], [566, 259], [570, 318], [558, 319], [555, 276], [546, 276]], 0.8), 0.5, WOOD, { line: "#2c2326" }); painted(wobble([[555, 316], [590, 312], [591, 325], [556, 330]], 0.8), 0.72, WOOD, { line: "#2c2326" });
  roof();
  return canvas;
}

function roof() {
  const sag = (x) => 9 * Math.cos(((x - CX) / 215) * (Math.PI / 2)), top = 52, rows = 4;
  painted(wobble([[104, 206], [536, 206], [528, 228], [112, 228]], 1), 0.12, WOOD, { strokes: 40, size: 70, line: "#2c2326" });
  for (let r = rows - 1; r >= 0; r--) {
    const [t0, t1] = [r / rows, (r + 1) / rows], half = (t) => 184 + 66 * t, y = (t) => top + 156 * t;
    let x = -half(t1);
    while (x < half(t1) - 6) {
      const w = Math.min(between(38, 74), half(t1) - x), end = half(t1) - x - w < 16 ? half(t1) : x + w, up = (v) => CX + (v * half(t0)) / half(t1), low = between(3, 15);
      const pts = wobble([[up(x), y(t0) + sag(up(x)) - 6], [up(end), y(t0) + sag(up(end)) - 6], [CX + end - 1, y(t1) + sag(CX + end) + low + between(-3, 3)], [CX + (x + end) / 2, y(t1) + sag(CX + x) + low + between(-2, 4)], [CX + x + 1, y(t1) + sag(CX + x) + low + between(-3, 3)]], 1.2);
      const tone = 0.5 + (x / half(t1)) * 0.2 + between(-0.12, 0.17);
      painted(pts, tone, [[0, "#4a4247"], [0.4, "#7b6a5f"], [0.72, "#ab9676"], [1, "#e0cfa2"]], { angle: Math.PI / 2, strokes: 20, size: 40, line: "#2c2629" });
      for (let i = 0; i < 3; i++) wisp(CX + between(x + 5, end - 5), y(t0) + between(12, 20), Math.PI / 2, between(12, 26), "#382d2e", { width: 1, alpha: 0.45, bend: 0.06 });
      x = end;
    }
  }
  painted(wobble([[128, 52], [512, 50], [518, 66], [CX, 76], [122, 68]], 1), 0.82, WOOD, { strokes: 50, size: 60, line: "#2c2326" });
  for (const m of [-1, 1]) painted(wobble([[CX + m * 182, 40], [CX + m * 206, 36], [CX + m * 276, 222], [CX + m * 252, 232]], 1.2), m > 0 ? 0.68 : 0.42, WOOD, { angle: Math.PI / 2 - m * 0.36, strokes: 60, size: 70, line: "#2c2326" });
  for (const [x, y, w, n] of [[196, 80, 34, 60], [410, 118, 44, 80], [268, 156, 30, 46], [470, 196, 34, 60], [160, 206, 26, 44], [338, 70, 30, 40]]) moss(x, y, w, n);
  for (const [x, l] of [[238, 40], [246, 26], [447, 46], [456, 30], [150, 30]]) { wisp(x, 222, Math.PI / 2 + between(-0.1, 0.1), l, "#5f8a45", { width: 2 }); for (let i = 1; i < l / 7; i++) { ctx.fillStyle = pick(["#7fae4e", "#a3c55e"]); ctx.beginPath(); ctx.ellipse(x + (i % 2 ? 4 : -4), 222 + i * 7, 4.4, 2.5, i % 2 ? 0.5 : -0.5, 0, TAU); ctx.fill(); } }
}

function wellFront() {
  const canvas = begin(640, 760, 2, 389);
  // shadow on the grass
  const s = ctx.createRadialGradient(CX, FLOOR + 30, 40, CX, FLOOR + 30, 280); s.addColorStop(0, "#14240ecc"); s.addColorStop(1, "#14240e00"); ctx.save(); ctx.translate(0, (FLOOR + 30) * 0.8); ctx.scale(1, 0.2); ctx.fillStyle = s; ctx.fillRect(0, 400, 640, 700); ctx.restore();
  outline([...arc(-90, 90, 192, 56, RIM + 14, 30), ...arc(90, -90, 202, 58, FLOOR - 14, 30)]); ctx.fillStyle = "#2b3a46"; ctx.fill();
  const courses = 5, y0 = RIM + 26, step = (FLOOR - 14 - y0) / courses;
  for (let c = 0; c < courses; c++) {
    let a = -90 - rnd() * 14; const y = y0 + c * step, r = 190 + c * 2.6;
    while (a < 88) { const b = a + between(18, 34), [l, h] = [Math.max(-89, a + 0.7), Math.min(89, b - 0.7)]; if (h > l + 2) painted(wobble([...arc(l, h, r, 55, y + 3), ...arc(h, l, r + 2, 56, y + step - 2)], 1.3), 0.12 + 0.72 * lightAt((l + h) / 2) * between(0.75, 1.08), STONE, { strokes: 24, angle: (((l + h) / 2) * -0.25 * Math.PI) / 180 }); a = b; }
  }
  for (let i = 0; i < 180; i++) { const a = between(-88, 88), [x, y] = round(a, 192, 55, RIM + between(24, 46)); brush(x - 10, y, 0, 20, 7, "#22303d", { alpha: 0.25 }); }
  // the near rim: front face, then the worn top
  let a = -92; while (a < 90) { const b = a + between(23, 33), [l, h] = [Math.max(-90, a + 0.5), Math.min(90, b - 0.5)]; if (h > l + 2) painted(wobble([...arc(l, h, RX, RY, RIM + 2), ...arc(h, l, RX - 1, RY, RIM + 31)], 1.2), 0.2 + 0.62 * lightAt((l + h) / 2) * between(0.85, 1.05), STONE, { strokes: 24 }); a = b; }
  a = -92; while (a < 90) { const b = a + between(21, 30), [l, h] = [Math.max(-91, a + 0.4), Math.min(91, b - 0.4)]; if (h > l + 2) painted(wobble([...arc(l, h, IX, IY, RIM + 2), ...arc(h, l, RX, RY, RIM + 1)], 1), 0.7 + 0.3 * lightAt((l + h) / 2) * between(0.7, 1.1), STONE, { strokes: 18 }); a = b; }
  ctx.globalAlpha = 0.8; ctx.strokeStyle = "#a9e9ff"; ctx.lineWidth = 2.6; outline(arc(-72, 72, IX - 1, IY - 1, RIM + 1, 30)); ctx.beginPath(); arc(-72, 72, IX, IY, RIM + 1, 30).forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.globalAlpha = 1;
  for (const [d, w, n, dy] of [[-62, 34, 70, 20], [-38, 24, 40, 30], [22, 26, 40, 27], [58, 30, 60, 22], [-20, 30, 50, 110], [44, 30, 50, 140], [-66, 20, 40, 120]]) { const [x, y] = round(d, RX - 4, RY, RIM + dy); moss(x, y, w, n); }
  // grass and flowers at its feet
  const foot = (x) => FLOOR + 40 * Math.sqrt(Math.max(0, 1 - ((x - CX) / 218) ** 2)) - 2;
  for (let i = 0; i < 520; i++) { const side = rnd() < 0.42, x = side ? CX + pick([-1, 1]) * between(135, 268) : between(110, 530), h = side ? between(26, 88) : between(12, 36); wisp(x, foot(x) + between(4, 18), -Math.PI / 2 + between(-0.55, 0.55), h, pick(["#a5c33c", "#86a836", "#c3d466", "#5f8130", "#40601f", "#40601f"]), { width: between(1.4, 3), bend: 0.3, alpha: 0.95 }); }
  for (const [x, y, r, k] of [[96, 676, 15, 0], [128, 702, 11, 2], [70, 712, 12, 3], [160, 718, 8, 0], [524, 684, 15, 0], [556, 706, 12, 3], [500, 716, 9, 4], [576, 676, 9, 0], [540, 660, 7, 5], [110, 650, 7, 5], [200, 738, 8, 0], [446, 738, 9, 2], [390, 745, 6, 0], [270, 746, 6, 4]]) flower(x, y, r, ...PETALS[k]);
  return canvas;
}

window.PAINTINGS = {
  "well-back": () => wellBack(), "well-front": () => wellFront(),
  "meadow": () => meadow(1800, 1200, { x: 900, y: 600, rx: 480, ry: 370 }), "meadow-tall": () => meadow(900, 1300, { x: 450, y: 760, rx: 330, ry: 380 }),
  "window": () => window_(1100, 1240), "dusk": () => dusk(1900, 1200, false), "dusk-tall": () => dusk(860, 1500, true), "night-paper": () => nightpaper(420),
};
