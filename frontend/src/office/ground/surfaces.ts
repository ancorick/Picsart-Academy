// The floors of the rooms (02-ground.md 2.1, 3.2): boards with the room's colour, cut where the walls' shade begins and
// ends, so that inside one quad a side either shades or does not and the distance to it is a straight number.
import { LOWER_PART } from "../storeys";
import { M, rgbOf } from "../../config/types";
import type { Rect, Rgb, Side } from "../../config/types";
import type { Run } from "../geometry";
import type { Flat, FloorModel, Room } from "../types";
import { coveringQuads, coveringsOf } from "./coverings";
import { cutFrom, cutTo } from "./cut";
import { SHADE_DEEP, wallRuns } from "./shade";
import { SUN } from "./windows";
import { Y } from "./types";
import type { GroundBlocks, GroundQuad } from "./types";

/** the room's colour over its boards */
export const TINT_A = 0x1c / 255;
/** the oak's mean, until its picture has come */
const OAK: Rgb = [74, 65, 61];
/** the kitchen's tile seen round its covering: its mean (the picture is not worth loading for 7 cm) */
const TILE: Rgb = [219, 236, 232];
/** Study Place's platform (the old reception.js) */
export const PLATFORM = [22, 23, 26, 0.86] as const;
export const PLATFORM_ROOM = "reception";

const inOrder = (v: Iterable<number>): number[] => [...new Set(v)].sort((a, b) => a - b);

/** One room's bare floor. */
export function roomQuads(r: Room): GroundQuad[] {
  const runs = wallRuns(r), xs = [0, r.w], ys = [0, r.d];
  if (runs.w.length) xs.push(Math.min(SHADE_DEEP, r.w));
  if (runs.e.length) xs.push(Math.max(0, r.w - SHADE_DEEP));
  if (runs.n.length) ys.push(Math.min(SHADE_DEEP, r.d));
  if (runs.s.length) ys.push(Math.max(0, r.d - SHADE_DEEP));
  xs.push(...runs.n.flat(), ...runs.s.flat());
  ys.push(...runs.w.flat(), ...runs.e.flat());
  const X = inOrder(xs), Z = inOrder(ys), out: GroundQuad[] = [];
  const room: Rect = [r.i0, r.j0, r.i0 + r.w, r.j0 + r.d], y = r.nested ? Y.nested : Y.room;
  for (let b = 0; b + 1 < Z.length; b++)
    for (let a = 0; a + 1 < X.length; a++) {
      const x = (X[a]! + X[a + 1]!) / 2, z = (Z[b]! + Z[b + 1]!) / 2;
      const far = { n: z, e: r.w - x, s: r.d - z, w: x };
      const wall = (side: Side): Run | undefined => {
        const at = side === "n" || side === "s" ? x : z;
        return far[side] < SHADE_DEEP ? runs[side].find(([p, q]) => at > p && at < q) : undefined;
      };
      const mid = (side: Side): number => {
        const run = wall(side);
        return run ? (side === "n" || side === "s" ? r.i0 : r.j0) + (run[0] + run[1]) / 2 : 0;
      };
      const rect: Rect = [r.i0 + X[a]!, r.j0 + Z[b]!, r.i0 + X[a + 1]!, r.j0 + Z[b + 1]!];
      out.push({
        rect,
        y,
        oak: !r.tiled,
        base: r.tiled ? TILE : OAK,
        tint: rgbOf(r.color),
        over: r.id === PLATFORM_ROOM ? PLATFORM : null,
        seam: null,
        seamAt: [room[0], room[1]],
        shade: [!!wall("n"), !!wall("e"), !!wall("s"), !!wall("w")],
        shadeMid: [mid("n"), mid("e"), mid("s"), mid("w")],
        room,
        sun: rect[3] > SUN.y && rect[1] < SUN.y + SUN.long,
      });
    }
  return out;
}

type Ground = Pick<FloorModel, "rooms" | "flats">;
/** All that is laid on the floor but rugs. Heights part what lies over what, the order is free. */
export function groundQuads(floor: Ground): GroundQuad[] {
  return [...floor.rooms.flatMap(roomQuads), ...coveringsOf(floor.flats).flatMap(coveringQuads)];
}

const tiles = (r: Rect): Rect => [r[0] * M, r[1] * M, r[2] * M, r[3] * M];
/** The part of floor 1 seen under floor 2, tiles of floor 1's plan. */
export const PART: Rect = tiles(LOWER_PART[0]!);

/** The quads of a floor for one mesh, floor 1's cut along the part's edge and sorted by it (90-contradictions 3.2). */
export function groundBlocks(floor: Ground & Pick<FloorModel, "n">): GroundBlocks {
  const all = groundQuads(floor);
  if (floor.n === 2) return { quads: all, a: all.length, b: 0 };
  const out = cutFrom(all, PART), inside = cutTo(all, PART);
  return { quads: [...out, ...inside], a: out.length, b: inside.length };
}

/** What the editor's rugs and mats are, to be drawn at Y.rug: a picture's worth of work, and none on the standard floors. */
export const rugsOf = (floor: Pick<FloorModel, "flats">): Flat[] => floor.flats.filter(f => f.rug);
