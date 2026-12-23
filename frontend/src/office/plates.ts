// The plates over a floor: one for each room by its name, and the marks of two places that are no rooms (05-labels.md 2.1).
import type { FloorNo } from "../config/types";
import { M } from "../config/types";
import type { PlateInfo, Room } from "./types";

/** metres; h: how high over the floor */
const MARKS: Readonly<Record<FloorNo, readonly { name: string; x: number; y: number; h: number }[]>> = {
  1: [
    { name: "CEO", x: 20.4, y: 1.1, h: 1.5 },
    { name: "Technical Specialist", x: 24.0, y: 0.45, h: 1.5 },
  ],
  2: [],
};
const MARK_HUE = "#fbbf24";

/** A room of several pieces has its plate at the piece marked for it, else at the first. */
export function platesOf(n: FloorNo, rooms: readonly Room[]): PlateInfo[] {
  const at = new Map<string, Room>();
  for (const r of rooms) {
    if (!r.label || r.noName) continue;
    const had = at.get(r.name);
    if (!had || (r.sub && !had.sub)) at.set(r.name, r);
  }
  const plates = rooms.filter(r => at.get(r.name) === r).map((r): PlateInfo => ({ key: r.name, name: r.name, plan: r.caption || r.plan, hue: r.color, i: r.label![0], j: r.label![1], h: 0, plain: r.closed }));
  return [...plates, ...MARKS[n].map((k): PlateInfo => ({ key: k.name, name: k.name, plan: "", hue: MARK_HUE, i: k.x * M, j: k.y * M, h: k.h * M, plain: true }))];
}
