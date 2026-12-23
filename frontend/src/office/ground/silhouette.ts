// What a floor's outline on the screen is made of: every piece of floor, wall and glass, as boxes. The light behind the
// house (scene/glow) is as strong as a point of the screen is near to the nearest of them.
import type { Box6, Rect } from "../../config/types";
import { inPart } from "../geom/compile";
import { wallRest } from "../geom/rules";
import { MODE } from "../geom/types";
import type { FloorModel, Thing } from "../types";
import { common, minus } from "./cut";
import { PART } from "./surfaces";

/** floor: grows with the floor; still: a box as it is; wall: its top goes by the camera's turn (geom/rules.ts) */
export const PIECE = { floor: 0, still: 1, wall: 2 } as const;
export interface Piece {
  /** tiles; a floor's has no height */
  b: Box6;
  kind: number;
  /** of a wall: aWallN and aRule.z of geom/types.ts */
  n: readonly [number, number, number, number];
  raise: number;
  /** no higher than this, whatever the wall does (glass) */
  most: number;
  /** its row in the things' table (geom/compile.ts), 0: none */
  thing: number;
}
/** Those outside the part of floor 1 seen under floor 2 (all, on floor 2), then those in it. */
export interface Silhouette {
  pieces: readonly Piece[];
  a: number;
  b: number;
}

const NO_WALL = [0, 0, 0, 0] as const;
const ANY = 1000;
/** as compile() sorts the solids: a wall is drawn whole or not at all */
const isIn = ({ b }: Piece): boolean => inPart((b[0] + b[2]) / 2, (b[1] + b[3]) / 2);

/** Glass standing in a wall or by itself: the wall over the void's edge, the main door. */
function glassPiece(t: Thing, thing: number): Piece[] {
  const rule = t.prims.find(p => p.rule?.m === "pane")?.rule;
  if (rule?.m !== "pane") return [];
  const most = rule.zMax > 0 ? rule.zMax : ANY;
  return [
    rule.n
      ? { b: t.box, kind: PIECE.wall, n: [rule.n[0], rule.n[1], 0, 0], raise: 0, most, thing }
      : { b: [t.box[0], t.box[1], t.box[2], t.box[3], t.box[4], Math.min(t.box[5], most)], kind: PIECE.still, n: NO_WALL, raise: 0, most, thing },
  ];
}

export function silhouette(floor: Pick<FloorModel, "n" | "rooms" | "walls" | "things">): Silhouette {
  const flat = ([x0, y0, x1, y1]: Rect): Piece => ({ b: [x0, y0, x1, y1, 0, 0], kind: PIECE.floor, n: NO_WALL, raise: 0, most: ANY, thing: 0 });
  const rooms = floor.rooms.map((r): Rect => [r.i0, r.j0, r.i0 + r.w, r.j0 + r.d]);
  const walls = floor.walls.map((w, k): Piece => {
    const { foot, top, moves } = wallRest(w), moving = moves.mode === MODE.wall;
    return { b: [w.b[0], w.b[1], w.b[2], w.b[3], foot, top], kind: moving ? PIECE.wall : PIECE.still, n: moves.n, raise: moves.raise, most: ANY, thing: 1 + floor.things.length + k };
  });
  const glass = (own: boolean): Piece[] => floor.things.flatMap((t, k) => ((t.layer === "own") === own && t.layer !== "lower" ? glassPiece(t, 1 + k) : []));
  const standing = [...walls, ...glass(false)], own = glass(true);
  if (floor.n === 2) {
    const pieces = [...rooms.map(flat), ...standing, ...own];
    return { pieces, a: pieces.length, b: 0 };
  }
  const out = [...rooms.flatMap(r => minus(r, PART)).map(flat), ...standing.filter(p => !isIn(p)), ...own];
  const inside = [...rooms.map(r => common(r, PART)).filter(r => r !== null).map(flat), ...standing.filter(isIn)];
  return { pieces: [...out, ...inside], a: out.length, b: inside.length };
}
