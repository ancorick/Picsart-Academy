// A white robot with what they have on as a canvas, for the wardrobe: made on the page, no WebGL (dress.ts has the sums).
// The files are the map's (sheets.ts), so what is worn there opens here at once.
import { FRAMES, frameNamed, isBehind, isSeatedFrame, type FrameNo } from "../../config/robotFrames";
import { partsOf, wearIndex } from "../../config/wear";
import { bare, dressed, frameOf, plain, type Laid, type Picture, type ThingFrame } from "./dress";
import { OpenSheets } from "./openSheets";
import { sheets, type Asked } from "./sheets";
import { liftOf, thingsOf } from "./tables";

export interface RobotPicture {
  /** to be drawn at once: it may be let go later */
  readonly canvas: HTMLCanvasElement;
  /** its point that stands on the floor, and its size, in px of the robot's own full-size picture */
  readonly anchor: readonly [x: number, y: number];
  readonly w: number;
  readonly h: number;
  /** a sharper or a fuller one is on its way: ask again in some 100 ms */
  readonly rough: boolean;
}
interface Kept {
  readonly picture: RobotPicture;
  /** files it was made without, being asked for again */
  readonly lacks: readonly Asked<unknown>[];
}
/** pictures and frames of things kept: those not asked for the longest go first */
const PICTURES = 24,
  CUTS = 64;
const kept = new Map<string, Kept>(),
  cuts = new Map<string, ThingFrame>(),
  bares = new Map<string, Picture>(),
  open = new OpenSheets();

/** Taken as used now, the oldest let go. */
function use<T>(map: Map<string, T>, key: string, value: T, most: number): T {
  map.delete(key);
  map.set(key, value);
  const [oldest] = map.keys();
  if (map.size > most) map.delete(oldest);
  return value;
}

/**
 * What of the clothes is seen in this frame. null: not all is here yet (asked for). One that cannot be had is left out,
 * and at half the size one being asked for again too (lacks).
 */
function laidOf(frame: FrameNo, wear: readonly string[], small: boolean): { on: Laid[]; lacks: Asked<unknown>[] } | null {
  const seen = FRAMES[frame].name.slice("master3d-".length),
    on: Laid[] = [],
    lacks: Asked<unknown>[] = [];
  let all = true;
  for (const w of wear) {
    const worn = partsOf(w);
    if (!worn) continue;
    const t = wearIndex(worn.id),
      list = sheets.places(t),
      at = list.value?.[small ? "s" : "f"][seen];
    if (list.state === "gone" || (list.value && !at)) continue;
    // (the full-size sheets are many: asked for only once it is known that the thing is seen from there)
    const sheet = small ? sheets.small(t) : at ? sheets.full(t, frame) : null;
    if (sheet?.state === "gone") continue;
    if (!at || !sheet?.value) {
      const awaited = at && sheet ? sheet : list;
      if (small && awaited.state === "late") lacks.push(awaited);
      else all = false;
      continue;
    }
    const key = `${sheet.file}|${seen}`;
    let f = cuts.get(key);
    if (!f) {
      const p = open.peek(sheet.file, sheet.value);
      if (p === "broken") continue;
      if (!p) {
        all = false;
        continue;
      }
      f = frameOf(p.read, at);
    }
    on.push({ worn, f: use(cuts, key, f, CUTS) });
  }
  return all ? { on, lacks } : null;
}
function bareOf(frame: FrameNo, small: boolean): Picture | null {
  const key = `${frame}|${small}`,
    was = bares.get(key),
    { file, value } = sheets.robot(frame);
  if (was || !value) return was ?? null;
  const p = open.peek(file, value);
  if (!p || p === "broken") return null;
  const b = bare(p.read(0, 0, p.w, p.h), p.w, p.h, small);
  bares.set(key, b);
  return b;
}

// (without `now`: a few milliseconds of it at a time, and after a long one a rest three times as long)
const SPARE = 5;
let since = 0,
  spent = 0;
function busy(): boolean {
  const now = performance.now();
  if (now - since > Math.max(14, spent * 3)) {
    since = now;
    spent = 0;
  }
  return spent > SPARE;
}

/**
 * @param name of the robot's own picture: "master3d-front-stand"
 * @param wear "hoodie:red" each, in the list's order
 * @param px how high the robot's own picture is on the screen, in its px
 * @param now made at once, however long it takes
 * @returns null: not here yet, ask again in some 100 ms
 */
export function robotPicture(name: string, wear: readonly string[], px: number, now = false): RobotPicture | null {
  const frame = frameNamed(name);
  if (frame < 0) return null;
  const { h, ax, ay } = FRAMES[frame],
    small = px * 1.15 <= h / 2,
    key = [small ? "s" : "f", name, ...wear].join("|"),
    was = kept.get(key);
  if (was && (!was.lacks.length || was.lacks.some((f) => f.state === "late"))) return use(kept, key, was, PICTURES).picture;
  const things = thingsOf(wear);
  if (!sheets.robot(frame).value) {
    for (const t of things) {
      sheets.small(t);
      sheets.places(t);
    }
    return null;
  }
  if (!now && busy()) return null;
  const from = performance.now(),
    got = laidOf(frame, wear, small);
  if (!got) {
    // (closer than its pictures here are sharp for: as from afar for a moment)
    if (small || !things.every((t) => sheets.hasSmall(t))) return null;
    const far = robotPicture(name, wear, 0, now);
    return far && { ...far, rough: true };
  }
  const b = bareOf(frame, small);
  if (!b) return null;
  const d = dressed(b, got.on, isBehind(frame)),
    s = small ? 2 : 1,
    canvas = document.createElement("canvas"),
    g = canvas.getContext("2d");
  canvas.width = d.w;
  canvas.height = d.h;
  const data = new ImageData(d.w, d.h);
  plain(d.px);
  data.data.set(d.px);
  g?.putImageData(data, 0, 0);
  // (on wheels one stands so much higher; on a chair one sits as ever)
  const up = isSeatedFrame(frame) ? 0 : liftOf(wear),
    picture: RobotPicture = {
      canvas,
      anchor: [ax - d.x0 * s, ay - d.y0 * s + up],
      w: d.w * s,
      h: d.h * s,
      rough: got.lacks.length > 0,
    };
  spent += performance.now() - from;
  use(kept, key, { picture, lacks: got.lacks }, PICTURES);
  return picture;
}
/** All of it let go: the wardrobe is shut. The files stay. */
export function forgetPictures(): void {
  for (const { picture } of kept.values()) picture.canvas.width = 0; // (Safari: openSheets.ts)
  kept.clear();
  cuts.clear();
  bares.clear();
  open.close();
}
