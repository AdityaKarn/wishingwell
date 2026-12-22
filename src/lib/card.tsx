import "server-only";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

const file = (path: string) => readFile(join(process.cwd(), "src", path));
const picture = async (name: string) => `data:image/jpeg;base64,${(await file(`art/${name}.jpg`)).toString("base64")}`;

/** The largest handwriting that fits the given box, judged from the words themselves. */
function fit(text: string, width: number, height: number, largest: number) {
  for (let size = largest; size > 18; size--) {
    const perLine = Math.floor(width / (size * 0.51));
    const lines = text.split("\n").reduce((sum, line) => sum + Math.max(1, Math.ceil((Array.from(line).length * 1.08) / perLine)), 0);
    if (lines * size * 1.55 <= height) return size;
  }
  return 18;
}

const FORMATS = {
  /** Portrait, for saving and posting. */
  card: { width: 1080, height: 1350, art: "card", paper: { left: 110, top: 100, width: 860, height: 690 }, largest: 62, turn: -1.2, foot: true },
  /** Landscape, for link previews. */
  preview: { width: 1200, height: 630, art: "preview", paper: { left: 60, top: 75, width: 600, height: 480 }, largest: 46, turn: -1.6, foot: false },
} as const;

export async function wishImage(body: string, format: keyof typeof FORMATS, headers?: Record<string, string>) {
  const { width, height, art, paper, largest, turn, foot } = FORMATS[format];
  const [background, hand, serif] = await Promise.all([
    picture(art),
    file("fonts/nothing-you-could-do-latin-400-normal.woff"),
    file("fonts/im-fell-double-pica-latin-400-normal.woff"),
  ]);
  const pad = format === "card" ? 72 : 48;
  const inner = { width: paper.width - pad * 2, height: paper.height - pad * 2 - (foot ? 40 : 0) };
  const crease = { position: "absolute", left: 0, width: paper.width, height: 2, background: "rgba(150,120,80,.2)" } as const;

  return new ImageResponse(
    (
      <div style={{ display: "flex", width, height, position: "relative" }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={background} width={width} height={height} style={{ position: "absolute", left: 0, top: 0 }} />
        <div style={{ display: "flex", position: "absolute", ...paper, transform: `rotate(${turn}deg)`, background: "linear-gradient(200deg, #fdf8ea, #f3e6c8)", borderRadius: 4, boxShadow: "0 26px 60px rgba(8,8,30,.6)", padding: pad, paddingBottom: pad + (foot ? 40 : 0), alignItems: "center" }}>
          <div style={{ ...crease, top: paper.height / 3 }} />
          <div style={{ ...crease, top: (paper.height * 2) / 3 }} />
          <div style={{ display: "flex", width: inner.width, fontFamily: "Hand", fontSize: fit(body, inner.width, inner.height, largest), lineHeight: 1.55, color: "#26254f", whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{body}</div>
          {foot && <div style={{ display: "flex", position: "absolute", left: 0, bottom: 30, width: paper.width, justifyContent: "center", fontFamily: "Fell", fontSize: 32, color: "#6a6192" }}>The Wishing Department</div>}
        </div>
      </div>
    ),
    { width, height, headers, fonts: [{ name: "Hand", data: hand, weight: 400 }, { name: "Fell", data: serif, weight: 400 }] },
  );
}
