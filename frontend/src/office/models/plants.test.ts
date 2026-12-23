// The plants and the bean bag against the old site's: counts and hashes of the OLD ones, printed by
//   node tools/golden/models-plants.mjs --golden
// which also says leaf by leaf what differs when a hash here does not hold.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { M } from "../../config/types";
import type { BoxPrim, SheetPrim } from "../types";
import { bagPoint, beanBagPrims } from "./bag";
import { ModelBuilder } from "./kit";
import { leavesOf } from "./plants";
import type { LeafSpec, PlantKind, PlantSpec } from "./plants";

const num = (v: number): string => String(Number(v.toFixed(4)) || 0);
const nums = (a: Iterable<number>): string => Array.from(a, num).join(" ");
const digest = (lines: readonly string[]): [number, string] => [lines.length, createHash("sha1").update(lines.join("\n")).digest("hex").slice(0, 16)];
const build = (put: (m: ModelBuilder) => void): ModelBuilder["model"] => {
  const m = new ModelBuilder();
  put(m);
  m.end();
  return m.model;
};

const KINDS: Readonly<Record<PlantKind, [number, string]>> = {
  zz: [136, "67b9a61d7f7d2dab"],
  pothos: [134, "2a6dd98a21d1145d"],
  spider: [38, "af40c8d61c78ef81"],
  syngonium: [24, "f820290d450d000d"],
  snake: [22, "bd470543a9f2ce24"],
  lily: [46, "8578ff432cdafd05"],
  yucca: [65, "daeae86a150001ed"],
  dracaena: [41, "734a243fc4e3cbe4"],
};
describe("a plant of each kind is the old one, leaf by leaf", () => {
  const line = (l: LeafSpec): string => [l.shape, nums(l.base), l.mid ? nums(l.mid) : "-", nums(l.tip), num(l.w), l.c, l.line ?? "-", !!l.gloss].join(" ");
  it.each(Object.entries(KINDS) as [PlantKind, [number, string]][])("%s", (kind, golden) => {
    expect(digest(leavesOf(kind, { x: 3.2, y: 1.7, z: 0.86, r: 0.13, seed: 19, size: 0.9 }).map(line))).toEqual(golden);
  });
});

const POTS: readonly (readonly [string, PlantSpec, [number, string]])[] = [
  ["a stand", { x: 2, y: 1, h: 0.7, w: 0.3, kind: "zz", seed: 3 }, [15, "77ff8c90bdeb7ec5"]],
  ["a pot on the floor", { x: 5.85, y: 5.72, p: 0.34, ph: 0.62, pot: [225, 222, 214], kind: "snake", seed: 41 }, [3, "d2e0858cc5df9c14"]],
];
it.each(POTS)("%s is the old one", (_, o, golden) => {
  const { things } = build(m => m.plant(o));
  expect(things).toHaveLength(1);
  expect(digest(things[0]!.prims.map(p => `${nums((p as BoxPrim).b)} | ${nums(p.c)}`).sort())).toEqual(golden);
});

describe("whose the leaves are", () => {
  const POT: PlantSpec = { x: 1, y: 1, kind: "lily", seed: 5, h: 0.6, p: 0.2, ph: 0.16 };
  it("a plant with its pot is a thing of its own", () => {
    const { things, leaves } = build(m => m.box(0, 0.5, 0, 0.5, 0, 1, [9, 9, 9]).plant(POT));
    expect(things).toHaveLength(2);
    expect(new Set(leaves.map(l => l.thing))).toEqual(new Set([1]));
    expect(leaves.every(l => l.rim === 0.76 * M && l.seed === 5)).toBe(true);
  });
  it("leaves only go with the pot they grow from, put before them or after", () => {
    const pot = (m: ModelBuilder): ModelBuilder => m.box(0.9, 1.1, 0.9, 1.1, 0.6, 0.76, [54, 56, 60]);
    for (const put of [(m: ModelBuilder) => pot(m).end().plant({ ...POT, w: 0 }), (m: ModelBuilder) => pot(m.plant({ ...POT, w: 0 }))]) {
      const { things, leaves } = build(put);
      expect(things).toHaveLength(1);
      expect(new Set(leaves.map(l => l.thing))).toEqual(new Set([0]));
    }
  });
});

describe("the bean bag", () => {
  it.each([[0, [1400, "0674cb5765040987"]], [2.1, [1400, "5ead32a0ee53ecbb"]]] as [number, [number, string]][])("turned %d is the old one", (rot, golden) => {
    const lines: string[] = [];
    for (let j = 0; j <= 24; j++)
      for (let k = 0; k < 56; k++) {
        const [x, y, z] = bagPoint((k / 56) * Math.PI * 2, j / 24, rot);
        lines.push(nums([3 + x, 2 + y, z]));
      }
    expect(digest(lines)).toEqual(golden);
  });
  it("closes round, its columns running to the right for who looks at it", () => {
    const { cols, rows, pos } = beanBagPrims(3, 2, () => [90, 90, 90])[0] as SheetPrim, at = (c: number, r: number): number[] => [...pos.slice((r * (cols + 1) + c) * 3, (r * (cols + 1) + c) * 3 + 3)];
    // (its top leans out over its foot: only below that is outward away from the middle)
    for (let r = 0; r < rows * 0.75; r++) {
      expect(at(cols, r)).toEqual(at(0, r));
      for (let c = 0; c < cols; c++) {
        const [a, b, d] = [at(c, r), at(c + 1, r), at(c, r + 1)] as [number[], number[], number[]], [ux, uy] = [b[0]! - a[0]!, b[1]! - a[1]!], vz = d[2]! - a[2]!;
        // (the plan is seen from above with y to the viewer: across x up points into the bag)
        expect(uy * vz * (a[0]! - 3 * M) - ux * vz * (a[1]! - 2 * M), `${c} ${r}`).toBeLessThan(0);
      }
    }
  });
  it("wears the print given: round it from 0 to 1, up it in metres", () => {
    const { cells } = beanBagPrims(0, 0, (a, h) => [a * 255, h * 200, 7])[0] as SheetPrim;
    // (columns go against the angle: the first cell is the last of the round)
    expect([...cells.slice(0, 3)]).toEqual([252, 4, 7]);
    expect(cells[3]).toBe(Math.round(255 * 0.82));
  });
});
