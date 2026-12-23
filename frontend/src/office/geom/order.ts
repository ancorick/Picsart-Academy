// Glass has no depth of its own to be sorted by, so its triangles are put far to near, once for each quarter turn.
import type { MeshSink } from "./sink";
import type { GlassBuffers } from "./types";

/** A piece of glass: count indices of its block, from start. */
export interface Sheet {
  block: 0 | 1 | 2;
  start: number;
  count: number;
}

/**
 * How near to the camera at a quarter turn (VC + VS = c, VC - VS = d). Of an upright pane its line on the floor alone
 * counts: a film low in a pane is not behind the glass over it, and of two in one plane the later one lies on the other.
 */
function nearness(position: Float32Array, normal: Int8Array, index: Uint32Array, s: Sheet, c: number, d: number): number {
  let x = 0, y = 0, z = 0;
  for (let k = s.start; k < s.start + s.count; k++) {
    const v = 3 * index[k]!;
    x += position[v]!;
    y += position[v + 1]!;
    z += position[v + 2]!;
  }
  const upright = normal[4 * index[s.start]! + 1] === 0;
  return (x * c + z * d + (upright ? 0 : 1.25 * y)) / s.count;
}

export function glassOf(S: MeshSink, sheets: readonly Sheet[]): GlassBuffers {
  const all = S.rising(), { a, b } = all, from = [0, a, a + b] as const;
  const placed = sheets.map(s => ({ ...s, start: s.start + from[s.block] }));
  const whole = placed.filter(s => s.block < 2), part = placed.filter(s => s.block > 0);
  const size = (list: readonly Sheet[]): number => list.reduce((n, s) => n + s.count, 0), A = size(whole), C = size(part);
  const one = (quarter: number): Uint32Array => {
    const vc = [1, 0, -1, 0][quarter]!, vs = [0, 1, 0, -1][quarter]!, out = new Uint32Array(A + C);
    let n = 0;
    for (const list of [whole, part]) {
      const at = list.map(s => nearness(all.position, all.normal, all.index, s, vc + vs, vc - vs));
      const order = Array.from(list.keys()).sort((p, q) => at[p]! - at[q]! || p - q);
      for (const k of order) {
        const s = list[k]!;
        out.set(all.index.subarray(s.start, s.start + s.count), n);
        n += s.count;
      }
    }
    return out;
  };
  const orders: GlassBuffers["orders"] = [one(0), one(1), one(2), one(3)];
  return { ...all, a: A, b: 0, c: C, index: orders[0], orders };
}
