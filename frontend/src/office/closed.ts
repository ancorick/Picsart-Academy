// The Staff Only rooms: a block as high as the low walls under a seamed metal roof, a padlock on its middle (the scene
// paints the lock). The numbers of the old v2/roof.js. Tiles.
import type { Rect, Rgb } from "../config/types";
import { M, rgbOf } from "../config/types";
import { ModelBuilder } from "./models/kit";
import { WALL_H, WALL_T } from "./storeys";
import type { ClosedRoom, Room, Thing } from "./types";

/** metres: between the seams, the flashing round the field, a seam's width, its shade beside it */
const SEAM = 0.62, RIM = 0.16, WIDE = 0.04, OFF = 0.045, EDGE = 0.032;
const LID = rgbOf("#99a2b1"), FIELD = rgbOf("#6f7989"), DARK = rgbOf("#161e30"), WHITE = rgbOf("#ffffff");
/** c over b, see-through: the roof stays one opaque thing */
const over = (b: Rgb, c: Rgb, a: number): Rgb => [b[0] + (c[0] - b[0]) * a, b[1] + (c[1] - b[1]) * a, b[2] + (c[2] - b[2]) * a];
/** (a plain box's top is this much brighter than its colour) */
const LID_TOP: Rgb = [LID[0] * 1.04, LID[1] * 1.04, LID[2] * 1.04];

export function closedRooms(rooms: readonly Room[]): ClosedRoom[] {
  const t = WALL_T / 2;
  return rooms
    .filter(r => r.closed)
    .map(r => ({ room: r.id, lid: [r.i0 + t, r.j0 + t, r.i0 + r.w - t, r.j0 + r.d - t], lock: { i: r.i0 + r.w / 2, j: r.j0 + r.d / 2, z: WALL_H } }));
}

/** The block with its roof, one thing. */
export function lidThing({ room, lid }: ClosedRoom): Thing {
  const [x0, y0, x1, y1] = lid.map(v => v / M) as unknown as Rect, h = WALL_H / M, m = new ModelBuilder();
  m.box(x0, x1, y0, y1, 0, h, LID, { shade: "plain" });
  const sheet = (a: number, b: number, c: number, d: number, lift: number, colour: Rgb): void => void m.face([[a, b, h + lift], [c, b, h + lift], [c, d, h + lift], [a, d, h + lift]], [0, 0, 1], colour, { shade: "asis" });
  const rim = Math.min(RIM, (x1 - x0) / 6, (y1 - y0) / 6), a = x0 + rim, b = y0 + rim, c = x1 - rim, d = y1 - rim;
  // the field's edge is a line half on the flashing, half on the field
  const e = EDGE / 2, line = over(LID_TOP, DARK, 0.35), inner = over(FIELD, DARK, 0.35);
  sheet(a - e, b - e, c + e, d + e, 0.001, line);
  sheet(a, b, c, d, 0.002, inner);
  sheet(a + e, b + e, c - e, d - e, 0.003, FIELD);
  // the seams across the shorter side: a pale line with its shade beside it
  const alongX = c - a >= d - b, len = alongX ? c - a : d - b, n = Math.max(2, Math.round(len / SEAM));
  for (let k = 1; k < n; k++)
    for (const [off, colour] of [[OFF, over(FIELD, DARK, 0.3)], [0, over(FIELD, WHITE, 0.34)]] as const) {
      const u = (alongX ? a : b) + (len * k) / n + off;
      if (alongX) sheet(u - WIDE / 2, b + e, u + WIDE / 2, d - e, 0.004, colour);
      else sheet(a + e, u - WIDE / 2, c - e, u + WIDE / 2, 0.004, colour);
    }
  m.end({ hop: false, casts: false });
  return { ...m.model.things[0]!, room };
}
