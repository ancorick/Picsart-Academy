// The work on the robots' pictures: files unpacked, the clothes' pages packed with their levels, somebody seen closely
// put together. It runs in the worker (compose.worker.ts), or on the page where there is none (workshop.ts).
import { bare, dressed, frameOf, type Box } from "./dress";
import { isBehind, type FrameNo } from "../../config/robotFrames";
import { WEAR } from "../../config/wear";
import { drawShelf, levelsOf } from "./levels";
import { OpenSheets } from "./openSheets";
import type { Shelf } from "./pack";
import { cellCorner } from "./tables";
import { BASE_H, BASE_W, CELL_H, CELL_LEVELS, CELL_W, LEVELS, type Levels } from "./types";

/** A file as it came, by its name. */
export interface Packed {
  readonly file: string;
  readonly blob: Blob;
}
/** A thing in a close cell: its number, its colour's, where its frame lies in the full-size sheet. */
export interface CellThing extends Packed {
  readonly t: number;
  readonly colour: number;
  readonly at: Box;
}
export type Work =
  | { readonly kind: "base"; readonly frame: FrameNo; readonly own: Packed; readonly finest: 0 | 1 }
  | { readonly kind: "thing"; readonly sheet: Packed; readonly shelves: readonly Shelf[]; readonly finest: 0 | 1 }
  | { readonly kind: "cell"; readonly frame: FrameNo; readonly own: Packed; readonly on: readonly CellThing[] };
/** base, cell: one picture; thing: shine and aux of each shelf. null: a file is broken. */
export type Done = readonly Levels[] | null;

const sheets = new OpenSheets();
const open = ({ file, blob }: Packed): ReturnType<OpenSheets["open"]> => sheets.open(file, blob);

export async function compose(w: Work): Promise<Done> {
  try {
    if (w.kind === "base") return [await baseOf(w.own, w.finest)];
    if (w.kind === "cell") return [await cellOf(w.frame, w.own, w.on)];
    const { read } = await open(w.sheet);
    return w.shelves.flatMap((s) => {
      const { shine, aux } = drawShelf(s, read, LEVELS, w.finest);
      return [shine, aux];
    });
  } catch {
    return null;
  } finally {
    // (read once; a phone's memory for canvases is small, and all of these come in the first seconds)
    if (w.kind === "base") sheets.done(w.own.file);
    else if (w.kind === "thing") sheets.done(w.sheet.file);
  }
}

/** Rows of a premultiplied picture put into a larger empty one, its corner at (x, y). */
function into(W: number, H: number, px: Uint8ClampedArray, w: number, h: number, x: number, y: number): Uint8Array<ArrayBuffer> {
  const o = new Uint8Array(W * H * 4),
    from = Math.max(0, -x),
    to = Math.min(w, W - x);
  for (let j = Math.max(0, -y); j < Math.min(h, H - y); j++)
    o.set(px.subarray((j * w + from) * 4, (j * w + to) * 4), ((j + y) * W + x + from) * 4);
  return o;
}
async function baseOf(own: Packed, finest: 0 | 1): Promise<Levels> {
  const p = await open(own),
    b = bare(p.read(0, 0, p.w, p.h), p.w, p.h, true);
  return levelsOf(into(BASE_W, BASE_H, b.px, b.w, b.h, 0, 0), BASE_W, BASE_H, 4, LEVELS, finest);
}
async function cellOf(frame: FrameNo, own: Packed, on: readonly CellThing[]): Promise<Levels> {
  const [b, laid] = await Promise.all([
    open(own).then((p) => bare(p.read(0, 0, p.w, p.h), p.w, p.h, false)),
    Promise.all(
      on.map(async (c) => {
        // (a broken sheet: the robot without the thing)
        const p = await open(c).catch(() => null);
        const t = WEAR[c.t];
        return p && { worn: { t, id: t.id, color: t.colors[c.colour] }, f: frameOf(p.read, c.at) };
      }),
    ),
  ]);
  const d = dressed(
      b,
      laid.filter((l) => l !== null),
      isBehind(frame),
    ),
    [cx, cy] = cellCorner(frame);
  return levelsOf(into(CELL_W, CELL_H, d.px, d.w, d.h, cx + d.x0, cy + d.y0), CELL_W, CELL_H, 4, CELL_LEVELS);
}
