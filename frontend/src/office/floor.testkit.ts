// Ways to write a floor down, one line a thing, for floor.test.ts and walls.test.ts: the lines of the old site's floors
// were made the same way (its floor.js run in node by tools/golden/old.mjs) and hashed.
import { createHash } from "node:crypto";
import { rgbOf } from "../config/types";
import type { Place, PlanObject, Seat, WallBox } from "./types";

/** three digits, never "-0" */
export const r = (v: number): number => +v.toFixed(3) + 0;
/** [how many lines, their sha1] */
export const digest = (lines: readonly string[]): [number, string] => [lines.length, createHash("sha1").update(lines.join("\n")).digest("hex")];

const way = (p: Pick<Place, "flip" | "back">): string => `${p.flip ? "i" : "j"}${p.back ? "-" : "+"}`;
export const seatLine = (s: Seat): string => `${s.person.id}@${s.room} ${r(s.i)},${r(s.j)} ${way(s)}`;
export const spotLine = (p: Place): string => `${p.kind}@${p.room} ${r(p.i)},${r(p.j)} ${way(p)}${p.teacher ? "T" : ""}${p.sofa ? "S" : ""}`;
export const objectLine = (o: PlanObject): string => `${o.room} ${[o.ci, o.cj, o.L, o.D].map(r)} ${o.solid ? "solid" : "-"}`;

const wallKey = (w: WallBox): string => `${rgbOf(w.c)} ${w.n}/${w.n2} ${w.tall} ${w.raise} ${w.grain} ${r(w.b[4])}..${r(w.b[5])}`;
/** Boxes of one make standing end to end count as one (the old ones were cut in pieces), in the order of their lines. */
export function wallLines(walls: readonly WallBox[]): string[] {
  const list = walls.map(w => ({ key: wallKey(w), b: [...w.b] })), near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-4;
  const joined = ([a, p]: readonly [number, number], A: number[], B: number[]): boolean => near(A[a + 2]!, B[a]!) && near(A[p]!, B[p]!) && near(A[p + 2]!, B[p + 2]!);
  for (let k = 0; k < list.length; k++) {
    const A = list[k]!;
    for (let q = 0; q < list.length; q++) {
      const B = list[q]!, axis = q !== k && A.key === B.key && ([[0, 1], [1, 0]] as const).find(x => joined(x, A.b, B.b));
      if (!axis) continue;
      A.b[axis[0] + 2] = B.b[axis[0] + 2]!;
      list.splice(q, 1);
      k = q = -1;
      break;
    }
  }
  return list.map(w => `${w.b.slice(0, 4).map(r)} ${w.key}`).sort();
}
