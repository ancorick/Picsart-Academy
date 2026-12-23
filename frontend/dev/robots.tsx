// The robots' pictures tried by themselves: whole looks as the wardrobe has them, the map's pages and close cells, and
// the map's sum done on the processor, all held against the old site's own (window.compare, given the old site's address).
import { FRAMES, FRAME_COUNT, frameNo } from "../src/config/robotFrames";
import { LOOKS, WEAR, lookOf, partsOf } from "../src/config/wear";
import { createFeed } from "../src/view/robots/feed";
import { robotPicture, type RobotPicture } from "../src/view/robots/picture";
import { COLOURS, cellCorner, infoTable, keepTable, NO_THING, paintTable, SOFT_UNIT, thingsOf, writeOutfit } from "../src/view/robots/tables";
import { BASE_W, CELL_H, CELL_W, OUTFIT_MAX, PAGE, RECT_TEXELS, THING, type Levels, type PagePatch } from "../src/view/robots/types";

const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const said = document.getElementById("said")!;
const pages: { shine: Uint8Array; aux: Uint8Array }[] = [];
const base: (Levels | null)[] = [];
const rects: (Int16Array | null)[] = [];
const cells = new Map<number, Levels>();
const log: string[] = [];
const page = (): { shine: Uint8Array; aux: Uint8Array } => ({ shine: new Uint8Array(PAGE * PAGE * 4), aux: new Uint8Array(PAGE * PAGE * 2) });
const START = Number(new URLSearchParams(location.search).get("pages") ?? 18);
for (let k = 0; k < START; k++) pages.push(page());
const t0 = performance.now();
let filled = 0;
const feed = createFeed(
  {
    base: (f, l) => void (base[f] = l),
    patch({ page: p, y, shine, aux }: PagePatch) {
      pages[p].shine.set(shine[0], y * PAGE * 4);
      pages[p].aux.set(aux[0], y * PAGE * 2);
    },
    thing(t, state, r) {
      rects[t] = r;
      if (state === THING.gone || state === THING.late) log.push(`${WEAR[t].id}: ${state}`);
    },
    grow(n) {
      log.push(`grow ${n}`);
      pages.length = 0;
      while (pages.length < n) pages.push(page());
    },
    filled: () => void (filled = Math.round(performance.now() - t0)),
    cell: (k, l) => void cells.set(k, l),
  },
  { pages: START, finest: 0 },
);

const info = infoTable(),
  paints = paintTable(),
  keeps = keepTable();
const lin = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4),
  srgb = (l: number): number => (l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055);
/** What the shader gives at the middle of a pixel of the half-size picture: premultiplied, 0..1. */
function shaderAt(f: number, row: Uint16Array, x: number, y: number): number[] {
  let o = [0, 0, 0, 0],
    near = 0,
    whose = -1;
  if (x >= 0 && y >= 0 && x < info[f * 4] && y < info[f * 4 + 1]) o = [0, 1, 2, 3].map((c) => base[f]![0][(y * BASE_W + x) * 4 + c] / 255);
  const behind = info[(FRAME_COUNT + f) * 4 + 2];
  for (let k = 0; k < OUTFIT_MAX && row[k] !== NO_THING; k++) {
    const t = row[k] & 255,
      c = row[k] >> 8,
      r = rects[t]!,
      at = f * RECT_TEXELS * 4,
      [bx, by, bw, bh, p, px, py, , p2, px2, py2, has] = r.subarray(at, at + 12),
      qx = x - bx,
      qy = y - by;
    if (!bw || qx < 0 || qy < 0 || qx >= bw || qy >= bh) continue;
    const s = ((py + qy) * PAGE + px + qx) * 4,
      sh = pages[p].shine,
      alpha = sh[s + 3] / 255;
    if (alpha < 0.004) continue;
    const e = 2 * (pages[p].aux[s / 2] / 255) ** 2,
      z = pages[p].aux[s / 2 + 1] / 255,
      e2 = has ? 2 * (pages[p2].aux[((py2 + qy) * PAGE + px2 + qx) * 2] / 255) ** 2 : 0;
    let a = alpha;
    if (near > 0) {
      const v = (z - near + keeps[(whose + behind * WEAR.length) * WEAR.length + t]) / SOFT_UNIT;
      if (v <= 0) continue;
      a *= Math.min(v, 1);
    }
    const q = (t * COLOURS + c) * 8;
    o = o.map((v, i) => {
      if (i === 3) return a + v * (1 - a);
      let rgb = sh[s + i] / 255 / alpha;
      if (e + e2 > 0) rgb = srgb(Math.min(1, lin(rgb) + e * paints[q + i] + e2 * paints[q + 4 + i]));
      return rgb * a + v * (1 - a);
    });
    if (a > 0.5) {
      whose = t;
      near = Math.max(near, z);
    }
  }
  return o;
}

interface OldPicture extends HTMLCanvasElement {
  meta: { anchor: number[]; w: number; h: number };
  rough: boolean;
}
type OldRobot = (name: string, wear: readonly string[], px: number, now: boolean) => OldPicture | null;
async function sharp<T extends { rough: boolean }>(get: () => T | null): Promise<T> {
  for (let k = 0; k < 400; k++) {
    const p = get();
    if (p && !p.rough) return p;
    await wait(15);
  }
  throw new Error("in vain");
}
const pixels = (c: HTMLCanvasElement): Uint8ClampedArray => c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;

interface Sums {
  pictures: number;
  worst: number;
  over2: number;
  shapes: string[];
}
const none = (): Sums => ({ pictures: 0, worst: 0, over2: 0, shapes: [] });
/** Two pixels as they are seen: multiplied by their alpha. */
function hold(s: Sums, a: ArrayLike<number>, i: number, b: ArrayLike<number>, j: number, bPre: boolean): void {
  const qa = a[i + 3] / 255,
    qb = bPre ? 1 : b[j + 3] / 255;
  let d = Math.abs(a[i + 3] - b[j + 3]);
  for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(a[i + c] * qa - b[j + c] * qb));
  s.worst = Math.max(s.worst, Math.round(d * 100) / 100);
  if (d > 2) s.over2++;
}

async function compare(old: string, from: number, to: number): Promise<unknown> {
  const { robotPicture: oldRobot } = (await import(/* @vite-ignore */ `${old}/v2/pictures.js`)) as { robotPicture: OldRobot };
  const same = { half: none(), full: none() },
    shader = none(),
    cell = none();
  const row = new Uint16Array(OUTFIT_MAX);
  for (let k = from; k < to; k++) {
    const wear = LOOKS[k]?.[1] ?? lookOf(`robot ${k}`), // (whole looks, then dealt ones: all the things and colours)
      f = (k * 37) % FRAME_COUNT,
      { name } = FRAMES[f];
    feed.need(thingsOf(wear)); // (else its own things might be let go for one another)
    await feed.come(thingsOf(wear));
    const was = [shader.over2, cell.over2];
    for (const size of ["half", "full"] as const) {
      const px = size === "half" ? 0 : 2000,
        a = await sharp<RobotPicture>(() => robotPicture(name, wear, px, true)),
        b = await sharp<OldPicture>(() => oldRobot(name, wear, px, true)),
        s = same[size],
        m = b.meta;
      s.pictures++;
      if (a.canvas.width !== b.width || a.canvas.height !== b.height || a.w !== m.w || a.h !== m.h || Math.abs(a.anchor[0] - m.anchor[0]) + Math.abs(a.anchor[1] - m.anchor[1]) > 1e-9)
        s.shapes.push(`${name} ${wear.join()}`);
      const pa = pixels(a.canvas),
        pb = pixels(b);
      for (let i = 0; i < pb.length; i += 4) hold(s, pa, i, pb, i, false);
      const up = Math.max(0, ...wear.map((w) => (/-(sit|sofa)$/.test(name) ? 0 : (partsOf(w)?.t.lift ?? 0)))),
        x0 = Math.round(FRAMES[f].ax - m.anchor[0]),
        y0 = Math.round(FRAMES[f].ay + up - m.anchor[1]);
      writeOutfit(wear, (t) => feed.state(t) === THING.here, row);
      if (size === "half") {
        shader.pictures++;
        for (let y = 0; y < b.height; y++)
          for (let x = 0; x < b.width; x++) hold(shader, pb, (y * b.width + x) * 4, shaderAt(f, row, x + x0 / 2, y + y0 / 2).map((v) => v * 255), 0, true);
      } else {
        cell.pictures++;
        while (!feed.cell(k, f, row)) await wait(10);
        while (!cells.has(k)) await wait(5);
        const c = cells.get(k)![0],
          [cx, cy] = cellCorner(f);
        for (let y = 0; y < b.height; y++)
          for (let x = 0; x < b.width; x++) hold(cell, pb, (y * b.width + x) * 4, c, ((y + y0 + cy) * CELL_W + x + x0 + cx) * 4, true);
        cells.delete(k);
      }
    }
    if (shader.over2 > was[0] || cell.over2 > was[1]) log.push(`${name} ${wear.join()}: shader +${shader.over2 - was[0]}, cell +${cell.over2 - was[1]}`);
  }
  return { same, shader, cell, log };
}
Object.assign(window, { compare, feed, looks: LOOKS.length });

/** A premultiplied picture shown. */
function show(where: string, px: Uint8Array, w: number, h: number): void {
  const c = document.createElement("canvas"),
    d = new ImageData(w, h);
  for (let k = 0; k < px.length; k += 4) {
    const a = px[k + 3];
    for (let i = 0; i < 3; i++) d.data[k + i] = a ? (px[k + i] * 255) / a : 0;
    d.data[k + 3] = a;
  }
  c.width = w;
  c.height = h;
  c.getContext("2d")!.putImageData(d, 0, 0);
  document.querySelector(where)!.append(c);
}
async function sheet(): Promise<void> {
  const all = [...new Set(LOOKS.flatMap(([, wear]) => thingsOf(wear)))];
  if (new URLSearchParams(location.search).has("still")) return; // (compare asks for things itself)
  feed.need(all);
  await feed.come(all);
  said.textContent = `${all.length} things, ${Math.round(performance.now() - t0)} ms, filled at ${filled}, ${log.join(", ")}`;
  const row = new Uint16Array(OUTFIT_MAX);
  for (let k = 0; k < 10; k++) {
    const wear = LOOKS[k * 2][1],
      f = k < 8 ? frameNo(k, k % 3 ? k : "stand") : frameNo(1 + (k & 1) * 4, k === 8 ? "sit" : "sofa");
    const p = await sharp(() => robotPicture(FRAMES[f].name, wear, 2000, true));
    document.querySelector("#row")!.append(p.canvas);
    writeOutfit(wear, (t) => feed.state(t) === THING.here, row);
    while (!feed.cell(f, f, row)) await wait(10);
    while (!cells.has(f)) await wait(5);
    show("#cells", cells.get(f)![0], CELL_W, CELL_H);
  }
  for (const p of pages.slice(0, 5)) show("#pages", p.shine, PAGE, PAGE);
  said.textContent += " done";
}
void sheet();
