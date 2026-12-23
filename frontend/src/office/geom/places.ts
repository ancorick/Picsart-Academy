// What the scene draws by instances: leaves, and where the laptops stand.
import type { Laptop, Leaf, Side } from "../types";
import { LEAF } from "./types";
import type { LaptopPlace, LeafBuffers, ThingRecord } from "./types";

/** Those in the part under floor 2 first: then both sets begin at the first instance. */
export function leavesOf(leaves: readonly Leaf[], things: readonly ThingRecord[], thingAt: number): LeafBuffers {
  const inside = (l: Leaf): boolean => l.layer !== "own" && (l.layer === "lower" || !!things[thingAt + l.thing]?.inPart);
  const first = leaves.filter(inside), list = [...first, ...leaves.filter(l => !inside(l))], n = list.length;
  const base = new Float32Array(3 * n), mid = new Float32Array(3 * n), tip = new Float32Array(3 * n), size = new Float32Array(4 * n);
  const color = new Uint8Array(4 * n), line = new Uint8Array(4 * n), shape = new Uint8Array(2 * n), aThing = new Uint16Array(n);
  list.forEach((l, k) => {
    const m = l.mid ?? [(l.base[0] + l.tip[0]) / 2, (l.base[1] + l.tip[1]) / 2, (l.base[2] + l.tip[2]) / 2];
    base.set([l.base[0], l.base[2], l.base[1]], 3 * k);
    mid.set([m[0], m[2], m[1]], 3 * k);
    tip.set([l.tip[0], l.tip[2], l.tip[1]], 3 * k);
    size.set([l.w, l.seed, l.rim, l.mid ? 1 : 0], 4 * k);
    color.set([...l.c.map(Math.round), 255], 4 * k);
    if (l.line) line.set([...l.line.map(Math.round), 255], 4 * k);
    shape.set([LEAF[l.shape], l.gloss ? 1 : 0], 2 * k);
    aThing[k] = l.thing < 0 ? 0 : thingAt + l.thing;
  });
  return { count: n, inPart: first.length, base, mid, tip, size, color, line, shape, aThing };
}

const TURN: Record<Side, LaptopPlace["turn"]> = { e: 0, n: 1, w: 2, s: 3 };
export function laptopPlaces(laptops: readonly Laptop[], things: readonly ThingRecord[], thingAt: number): LaptopPlace[] {
  return laptops.map(l => {
    const thing = l.thing < 0 ? 0 : thingAt + l.thing;
    return { x: l.i, y: l.z, z: l.j, turn: TURN[l.lid], phase: (l.i * 7.1 + l.j * 3.7) % 6.28, always: l.always, thing, inPart: !!things[thing]?.inPart };
  });
}
