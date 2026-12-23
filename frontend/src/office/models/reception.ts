// Study Place, floor 1 (the reception): a dark platform with a warm line of light along its edge to the hall; the east
// wall clad in anthracite with the lit "Picsart Academy" on a panel of black mesh; the south wall clad the same, with
// two lamps throwing light up and down; a line of light under both walls' tops. Metres.
import type { Room, Side } from "../types";
import { M } from "../../config/types";
import type { ModelBuilder } from "./kit";

type RoomRect = Pick<Room, "i0" | "j0" | "w" | "d">;
/** Study Place as the plan has it, tiles. */
export const STUDY_PLACE: RoomRect = { i0: 34.80098626276858, j0: 15.025008805917574, w: 5.179288481859811, d: 16.334991194082434 };

/** half an outer wall and the cladding on it, tiles */
const HALF_WALL = 0.11, CLAD = 0.07;
/** The faces of the claddings, tiles: the room's furniture stands before them, no part of it behind. */
export const claddingFaces = (r: RoomRect = STUDY_PLACE): { east: number; south: number } => ({ east: r.i0 + r.w - HALF_WALL - CLAD, south: r.j0 + r.d - HALF_WALL - CLAD });

const ANTHRACITE = "#3a3b3f", MESH = "#18191b", LAMP = "#1b1c1f";
/** how much over white the lit lines go (the only thing on the map that does, with the sign) */
const GLOW = 1.3;
/** A wall as high as the storey ends here; what hangs higher is never seen. */
const TOP = 2.4;
/** A line of light: a wide haze, a narrow one and the light itself, each a hair before the last. */
const LIGHT = [
  { w: 0.12, c: [255, 236, 200], a: 0.18, out: 0.003 },
  { w: 0.05, c: [255, 244, 222], a: 0.45, out: 0.0035 },
  { w: 0.015, c: [255, 252, 242], a: 1, out: 0.004 },
] as const;
type Lit = (typeof LIGHT)[number];

export function reception(m: ModelBuilder, room: RoomRect = STUDY_PLACE): void {
  const x0 = room.i0 / M, y0 = room.j0 / M, x1 = (room.i0 + room.w) / M, y1 = (room.j0 + room.d) / M;
  const { east, south } = claddingFaces(room), xe = east / M, ys = south / M, clad = CLAD / M;

  // the floor: the light's three strokes were as wide on the screen, a strip along j is 1.118 as wide on the plan
  m.flat(x0, y0, x1, y1, [22, 23, 26], 0.86);
  const edge = x0 - 0.05 / M;
  for (const [w, c, a] of [[0.32, [255, 226, 170], 0.16], [0.12, [255, 236, 196], 0.35], [0.03, [255, 250, 236], 0.95]] as const) {
    const h = (w * 1.118) / 2 / M;
    m.flat(edge - h, y0 + 0.05 / M, edge + h, ys, c, a);
  }

  m.lining(xe, xe + clad, y0, y1, ANTHRACITE, "e", { grain: true });
  m.lining(x0, xe, ys, ys + clad, ANTHRACITE, "s", { grain: true });

  /** A flat patch on a wall: u0..u1 along it, z0..z1, `out` of the cladding. */
  const patch = (wall: Side, u0: number, u1: number, z0: number, z1: number, out: number, c: readonly number[] | string, look: { a?: number; glow?: number } = {}): void => {
    if (wall === "e") m.face([[xe - out, u0, z0], [xe - out, u1, z0], [xe - out, u1, z1], [xe - out, u0, z1]], [-1, 0, 0], c, { shade: "asis", wall, ...look });
    else m.face([[u0, ys - out, z0], [u1, ys - out, z0], [u1, ys - out, z1], [u0, ys - out, z1]], [0, -1, 0], c, { shade: "asis", wall, ...look });
  };
  // (the light itself is opaque and glows; its hazes are as they were painted)
  const lit = (l: Lit): { a?: number; glow?: number } => (l.a < 1 ? { a: l.a } : { glow: GLOW });
  // (drawn about the wall's very top, half of a haze was over it; the bright line itself keeps its whole width under it)
  const foot = (l: Lit): number => TOP - Math.max(l.w / 2, 0.015);

  // the east wall: the panel along nearly all of it, the sign on it, the line of light under the top
  const u0 = y0 + 0.15 / M, len = ys - u0;
  patch("e", u0 + 0.05, u0 + len - 0.05, 1.24, 2.26, 0.0025, MESH);
  for (const l of LIGHT) patch("e", u0, u0 + len, foot(l), TOP, l.out, l.c, lit(l));
  m.end({ wall: "e", grow: "wall" });
  m.sign({ text: "Picsart Academy", wall: "e", at: [xe - 0.004, u0 + 0.05, 1.24], w: len - 0.1, h: 1.02 });

  // the south wall: the lamps half a metre to each side of its middle, their light falling off over .75 m
  for (const u of [(x0 + xe) / 2 - 0.5, (x0 + xe) / 2 + 0.5]) {
    const y = ys - 0.003, z = 1.6;
    for (const way of [-0.75, 0.75])
      m.face([[u - 0.04, y, z], [u + 0.04, y, z], [u + 0.3, y, z + way], [u - 0.3, y, z + way]], [0, -1, 0], [255, 228, 180], { shade: "asis", wall: "s", alphas: [0.55, 0.55, 0, 0] });
    patch("s", u - 0.045, u + 0.045, z - 0.06, z + 0.06, 0.005, LAMP);
  }
  // the line of light turns down in the corner by the hall and meets the one along the platform's edge
  const corner = x0 + 0.03;
  for (const l of LIGHT) {
    patch("s", corner - l.w / 2, xe, foot(l), TOP, l.out, l.c, lit(l));
    patch("s", corner - l.w / 2, corner + l.w / 2, 0, foot(l), l.out, l.c, lit(l));
  }
  m.end({ wall: "s", grow: "wall" });
}
