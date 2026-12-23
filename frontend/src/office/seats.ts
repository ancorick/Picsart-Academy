// What people are drawn before and behind. Somebody in the scene is a flat picture: sitting it stands just before the
// seat's edge or just before its back (SeatFace), standing it keeps clear of what is near (NearBoxes). Tiles.
import { M, type Box6 } from "../config/types";
import { boxOf } from "./models/kit";
import type { Bench, FloorModel, Place, Prim, Thing } from "./types";

/**
 * A seat's planes across the way its sitter looks (dir), tiles from the sitter's point along it: front its edge, back
 * where its back begins. Of a bench: from its middle.
 */
export interface SeatFace {
  dirX: number;
  dirZ: number;
  front: number;
  back: number;
}
/** What a standing person stays before or behind: x0, z0, x1, z1, foot, top (tiles) each, listed by cells of one tile. */
export interface NearBoxes {
  boxes: Float32Array;
  /** the first so many of them are walls and panels standing on the floor: they part those sitting too */
  walls: number;
  /** cell k's are list[start[k]] .. list[start[k + 1] - 1] */
  start: Uint32Array;
  list: Uint16Array;
  cols: number;
  rows: number;
  x0: number;
  z0: number;
}

/** a seat's top over the floor: from, to (bar stools are higher) */
const LOW = 0.3 * M,
  HIGH = 0.6 * M,
  STOOL = 0.85 * M;
/** half of what somebody takes across */
const WIDE = 0.2 * M;
/** a table hanging over the seat's edge is before them all the same */
const TABLE_GAP = 0.02;
/** the hall's sofa is a wave: no edge to find along it */
const SOFA = { front: 0.352, back: -0.16 };
/** a bean bag: one soft sheet no larger than this, all of it under its sitter */
const BAG = 0.95 * M;

const isBag = (t: Thing): boolean => t.prims[0]?.k === "sheet" && Math.max(t.box[2] - t.box[0], t.box[3] - t.box[1]) < BAG;
const covers = (b: Box6, i: number, j: number, r: number): boolean => b[0] < i + r && b[2] > i - r && b[1] < j + r && b[3] > j - r;

const dirOf = (p: { flip: boolean; back: boolean }): readonly [number, number] => (p.flip ? [p.back ? -1 : 1, 0] : [0, p.back ? -1 : 1]);

/** Prims' boxes by the thing, worked out once a floor and only for those asked about. */
class Boxes {
  private readonly of = new Map<Thing, Box6[]>();
  get(t: Thing): Box6[] {
    let all = this.of.get(t);
    if (!all) this.of.set(t, (all = t.prims.map((p: Prim) => boxOf([p]))));
    return all;
  }
}

/** The face of a sitter's place. */
function faceAt(floor: FloorModel, boxes: Boxes, p: Place): SeatFace {
  const { i, j } = p,
    z = floor.heightAt(i, j),
    [dirX, dirZ] = dirOf(p);
  let seatTop = -1,
    front = 0,
    back = 0,
    table = Infinity;
  // (from ... to along the way they look; across: |.| < WIDE)
  const from = (b: Box6): number => (dirX ? (dirX > 0 ? b[0] - i : i - b[2]) : dirZ > 0 ? b[1] - j : j - b[3]);
  const to = (b: Box6): number => (dirX ? (dirX > 0 ? b[2] - i : i - b[0]) : dirZ > 0 ? b[3] - j : j - b[1]);
  const across = (b: Box6, r: number): boolean => (dirX ? b[1] < j + r && b[3] > j - r : b[0] < i + r && b[2] > i - r);
  for (const t of floor.things) {
    if (t.layer === "lower" || !covers(t.box, i, j, 0.8)) continue;
    if (isBag(t) && covers(t.box, i, j, 0)) return { dirX, dirZ, front: to(t.box), back: from(t.box) };
    for (const b of boxes.get(t)) {
      const top = b[5] - z,
        u0 = from(b),
        u1 = to(b);
      if (top < LOW || top > STOOL || b[4] - z < -0.01 || !across(b, WIDE)) continue;
      if (u0 > 0.02 && top > HIGH) table = Math.min(table, u0);
      // the seat: flat, wide, under them; the highest that is no arm and no table
      if (u0 > 0.1 || u1 < -0.1 || !across(b, 0.05) || u1 - u0 < 0.2 * M) continue;
      if (seatTop < 0 || (top <= HIGH ? seatTop > HIGH || top > seatTop : top < seatTop)) {
        seatTop = top;
        front = u1;
        back = u0;
      }
    }
  }
  if (p.sofa) return { dirX, dirZ, ...SOFA };
  // (nothing found: an office chair's, 0.35 m deep; the sitter's point is not its middle, by the way they look)
  if (seatTop < 0) {
    const plus = dirX + dirZ > 0;
    front = plus ? 0.064 : 0.24;
    back = plus ? -0.496 : -0.32;
  }
  return { dirX, dirZ, front: Math.max(back + 0.1, Math.min(front, table - TABLE_GAP)), back };
}

export interface SeatFaces {
  /** by Place.id; null: nobody sits there */
  places: readonly (SeatFace | null)[];
  /** as FloorModel.benches */
  benches: readonly SeatFace[];
}
/** The faces of all seats of a floor: once, when it is made. */
export function seatFaces(floor: FloorModel): SeatFaces {
  const boxes = new Boxes();
  const bench = ({ rect: [x0, y0, x1, y1], flip, back }: Bench): SeatFace => {
    const [dx, dz] = dirOf({ flip, back }),
      half = flip ? (x1 - x0) / 2 : (y1 - y0) / 2;
    return { dirX: dx, dirZ: dz, front: half, back: -half };
  };
  return { places: floor.places.map((p) => (p.kind === "desk" ? faceAt(floor, boxes, p) : null)), benches: floor.benches.map(bench) };
}

/** a thing larger than this both ways is told by its parts: its box would hold people that only stand by it */
const WHOLE = 1.6;
/** card.ts looks no further */
const REACH = 1.2;
/** lower than this it hides nobody, higher than this over the floor it hangs over all of them */
const FLAT = 0.09,
  OVER = 4.6;

/** a booth's partition: thin, long, from the floor up to over their heads */
const isPanel = (b: Box6): boolean => {
  const w = b[2] - b[0],
    d = b[3] - b[1];
  return Math.min(w, d) < 0.35 && Math.max(w, d) > 1 && b[4] < 0.5 && b[5] > 2;
};

/** Everything of a floor that can hide somebody standing or be hidden by them, by cells. */
export function nearBoxes(floor: FloorModel): NearBoxes {
  const all: Box6[] = [],
    boxes = new Boxes();
  for (const t of floor.things) {
    const b = t.box;
    if (t.layer === "lower") continue;
    if (b[2] - b[0] > WHOLE && b[3] - b[1] > WHOLE) all.push(...boxes.get(t));
    else all.push(b);
  }
  const hides = (b: Box6): boolean => b[5] - b[4] > 1e-4 && b[5] > FLAT && b[4] < OVER,
    things = all.filter(hides),
    parts = [...floor.walls.map((w) => w.b).filter(hides), ...things.filter(isPanel)],
    kept = [...parts, ...things.filter((b) => !isPanel(b))];
  const [fx0, fy0, fx1, fy1] = floor.bounds,
    x0 = Math.floor(fx0) - 1,
    z0 = Math.floor(fy0) - 1,
    cols = Math.ceil(fx1) + 1 - x0,
    rows = Math.ceil(fy1) + 1 - z0;
  const cells: number[][] = Array.from({ length: cols * rows }, () => []),
    out = new Float32Array(kept.length * 6);
  kept.forEach((b, k) => {
    out.set(b, k * 6);
    const c0 = Math.max(0, Math.floor(b[0] - REACH) - x0),
      c1 = Math.min(cols - 1, Math.floor(b[2] + REACH) - x0),
      r0 = Math.max(0, Math.floor(b[1] - REACH) - z0),
      r1 = Math.min(rows - 1, Math.floor(b[3] + REACH) - z0);
    for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) cells[r * cols + c]!.push(k);
  });
  const start = new Uint32Array(cells.length + 1);
  cells.forEach((c, k) => (start[k + 1] = start[k]! + c.length));
  return { boxes: out, walls: parts.length, start, list: Uint16Array.from(cells.flat()), cols, rows, x0, z0 };
}
