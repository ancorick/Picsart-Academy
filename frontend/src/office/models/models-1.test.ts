// The first nine models against the old site's. The counts and hashes are those of the OLD files, printed by
//   node tools/golden/models-1.mjs --golden
// which also says box by box what differs when a hash here does not hold.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { M, NORMAL, SIDES } from "../../config/types";
import type { BoxPrim, Normal, Side, Thing } from "../types";
import { BAY, bay } from "./bay";
import { BOOTHS, booths, coatRack, RACK1, RACK2 } from "./booths";
import { CEO, ceo } from "./ceo";
import { DARTHVADER, darthvader } from "./darthvader";
import { ENTRANCE, entrance } from "./entrance";
import { glassBoard } from "./glassBoard";
import { lectureCooler } from "./lectureCooler";
import { fence } from "./fence";
import type { GlassMark, PaneSpec } from "./glass";
import { HACK, hack } from "./hack";
import { HOPPER, hopper } from "./hopper";
import { makeRoom, ModelBuilder } from "./kit";
import type { Colour } from "./kit";
import { LIBRARY, library } from "./library";
import type { PlantSpec } from "./plants";

// ---------------------------------------------------------------- written down the same way as in models-1.mjs
const num = (v: number): string => String(Number(v.toFixed(4)) || 0);
const nums = (a: readonly number[]): string => a.map(num).join(" ");
const sha1 = (s: string): string => createHash("sha1").update(s).digest("hex");
/** Keys in order, numbers to a millionth: one text for what is the same. */
const plain = (v: unknown): string =>
  JSON.stringify(v, (_, x: unknown) => {
    if (typeof x === "number") return Number(x.toFixed(6));
    return x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x;
  });
const sideOf = (n: Normal): Side | undefined => SIDES.find(s => NORMAL[s][0] === n[0] && NORMAL[s][1] === n[1]);

/** Panes, plants and the bag are other files' work: only what they are asked for is looked at. */
class Recorder extends ModelBuilder {
  readonly said: string[] = [];
  override pane(s: PaneSpec): this {
    this.said.push(`pane ${plain(s)}`);
    return this;
  }
  override mark(s: GlassMark): this {
    this.said.push(`mark ${plain(s)}`);
    return this;
  }
  override plant({ onTable, ...o }: PlantSpec): this {
    this.said.push(`${onTable ? "leaves" : "plant"} ${plain(o)}`);
    return this;
  }
  override beanBag(x: number, y: number, print: (a: number, h: number) => Colour): this {
    let s = "";
    for (let j = 0; j < 24; j++)
      for (let k = 0; k < 56; k++) {
        const c = print((k + 0.5) / 56, ((j + 0.5) / 24) * 0.8);
        s += (typeof c === "string" ? c : nums(c)) + ";";
      }
    this.said.push(`bag ${nums([x, y])} ${sha1(s)}`);
    return this;
  }
}
const record = (build: (m: ModelBuilder) => void): Recorder => {
  const m = new Recorder();
  build(m);
  m.end();
  return m;
};
const boxesOf = (t: Thing): BoxPrim[] => t.prims.filter((p): p is BoxPrim => p.k === "box");
function boxLine(p: BoxPrim): string {
  const r = p.rule;
  if (r?.m === "wall") return `lining ${sideOf(r.n)} ${nums(p.b)} | ${nums(p.c)} | `;
  if (r?.m === "cut") return `hung ${sideOf(r.n)} ${nums(p.b)} | ${nums(p.c)} | `;
  const fold = r?.m === "fold" ? `tall ${nums(r.facing)}` : r?.m === "roof" ? `roof ${nums(r.facing)}` : "";
  const look = [p.edge ? `edge ${nums(p.edge.c)} ${p.edge.a}` : "", p.surface === "grain" ? "grain" : "", fold].filter(Boolean).join(",");
  return `box ${nums(p.b)} | ${nums(p.c)} | ${look}`;
}
function summary({ model, said }: Recorder): Golden {
  const lines = [
    ...model.things.flatMap(boxesOf).map(boxLine),
    ...model.flats.map(f => `flat ${nums(f.rect)} | ${nums(f.c)}`),
    ...said,
    ...model.laptops.map(l => `laptop ${nums([l.i, l.j, l.z])} ${l.lid} ${nums(l.user)}`),
    ...model.chairs.map(c => `chair ${nums([c.i, c.j, c.size])} ${c.style}`),
    ...model.blocks.map(b => `block ${nums(b)}`),
    ...model.places.map(p => `place ${p.kind} ${nums([p.i, p.j])} ${p.flip} ${p.back} ${p.teacher}`),
  ];
  const count = (...words: string[]): number => lines.filter(l => words.some(w => l.startsWith(`${w} `))).length;
  const lead = (t: Thing): string => t.prims[0]?.rule?.m ?? "";
  const thin = model.things.flatMap(boxesOf).filter(({ b, rule }) => rule?.m === "cut" && (rule.n[0] ? b[2] - b[0] : b[3] - b[1]) < 0.01 * M);
  return {
    boxes: count("box", "hung"),
    thin: thin.length,
    wholes: model.things.filter(t => !["wall", "cut"].includes(lead(t))).length,
    walls: model.things.filter(t => lead(t) === "cut").length,
    linings: count("lining"),
    flats: count("flat"),
    panes: count("pane"),
    plants: count("plant", "leaves"),
    chairs: count("chair"),
    laptops: count("laptop"),
    blocks: count("block"),
    places: count("place"),
    hash: sha1([...lines].sort().join("\n")).slice(0, 16),
  };
}

// ----------------------------------------------------------------
/** thin: boxes under a centimetre on walls; wholes: whole things standing; walls: things hung on a wall. */
interface Golden {
  boxes: number; thin: number; wholes: number; walls: number; linings: number; flats: number; panes: number; plants: number;
  chairs: number; laptops: number; blocks: number; places: number; hash: string;
}
const NONE = { thin: 0, walls: 0, linings: 0, flats: 0, panes: 0, plants: 0, chairs: 0, laptops: 0, blocks: 0, places: 0 };
const FENCES: readonly (readonly [x0: number, y0: number, x1: number, y1: number, face: 1 | -1])[] = [[16.7, 7.2, 21.45, 7.3, 1], [2, 1, 4.1, 1.2, -1], [0, 5, 11.3, 5.1, 1]];
const MODELS: readonly (readonly [name: string, build: (m: ModelBuilder) => void, golden: Golden])[] = [
  ["bay", bay, { ...NONE, boxes: 148, wholes: 3, flats: 62, panes: 1, chairs: 8, blocks: 4, places: 8, hash: "4ee38f4e266620a4" }],
  ["booths and their rack", m => (booths(m), coatRack(m, RACK1)), { ...NONE, boxes: 93, wholes: 2, blocks: 6, places: 6, hash: "400e293ae481930d" }],
  ["the wooden rack", m => coatRack(m, RACK2), { ...NONE, boxes: 40, wholes: 1, blocks: 1, hash: "ef9af0b4c726ba1d" }],
  ["a rack with a backpack", m => coatRack(m, { base: 3, y0: 1, y1: 2.2, bags: "backpack", t: 0.02 }), { ...NONE, boxes: 43, wholes: 1, blocks: 1, hash: "75fc67f586510a52" }],
  ["ceo", ceo, { ...NONE, boxes: 25, wholes: 3, plants: 9, blocks: 10, hash: "b6e2580c760eb323" }],
  ["darthvader", darthvader, { ...NONE, boxes: 47, thin: 27, wholes: 1, walls: 2, linings: 3, flats: 36, panes: 1, chairs: 10, laptops: 10, blocks: 2, hash: "3e453149a0450c3f" }],
  ["entrance", entrance, { ...NONE, boxes: 0, wholes: 0, panes: 1, hash: "f853f9c363124673" }],
  // (as it was by the entrance; in the lecture room it is longer)
  ["the glass board", m => glassBoard(m, { x: 20.775, y: 19.04 }), { ...NONE, boxes: 8, wholes: 2, panes: 1, blocks: 1, hash: "3354f14fc759bd40" }],
  // (put away: it stands on no floor now, but is kept as it was)
  ["the lecture room's cooler", m => lectureCooler(m, { x: 11.43, y: 10.185 }), { ...NONE, boxes: 28, wholes: 3, blocks: 2, hash: "283cf394b3d88842" }],
  ["fence", m => FENCES.forEach(f => fence(m, ...f)), { ...NONE, boxes: 42, wholes: 3, hash: "4630859cd3a6a13a" }],
  ["hack", hack, { ...NONE, boxes: 296, thin: 267, wholes: 2, walls: 1, linings: 2, chairs: 5, laptops: 5, blocks: 2, places: 5, hash: "a049816de4911445" }],
  // (hopper's and library's are not the old ones' on the west wall alone: the duct lies where the old picture showed it, behind
  // the pilasters, and hopper's light bars, never seen under it, are gone: ductBehind() in kit.ts)
  ["hopper", hopper, { ...NONE, boxes: 1145, thin: 975, wholes: 11, walls: 5, linings: 13, flats: 17, panes: 1, chairs: 17, laptops: 17, blocks: 14, hash: "89bbfd4056a7b0a7" }],
  ["library", library, { ...NONE, boxes: 1035, thin: 795, wholes: 17, walls: 4, linings: 6, flats: 19, chairs: 31, laptops: 31, blocks: 19, places: 1, hash: "15939ed61b95c8b2" }],
];

describe("the models are the old ones", () => {
  it.each(MODELS)("%s", (_, build, golden) => expect(summary(record(build))).toEqual(golden));
  it("come out the same every time", () => {
    for (const [, build] of MODELS) expect(plain(record(build).model)).toBe(plain(record(build).model));
  });
});

it("a laptop stands on the top of the thing it belongs to", () => {
  for (const [name, build] of MODELS) {
    const { things, laptops } = record(build).model;
    for (const l of laptops) {
      const under = boxesOf(things[l.thing]!).filter(({ b }) => l.i > b[0] && l.i < b[2] && l.j > b[1] && l.j < b[3] && Math.abs(b[5] - l.z) < 1e-9);
      expect(under.length, `${name} ${l.i} ${l.j}`).toBeGreaterThan(0);
    }
  }
});

it("what the floor needs of them is in tiles, as the old floor had it", () => {
  const near = (a: readonly number[], metres: readonly number[]): void => a.forEach((v, k) => expect(v).toBeCloseTo(metres[k]! * M, 9));
  near(BAY.area, [19.2, 7.93, 24.9, 10.3]);
  near(BAY.railLine, [17.86, 24.9, 10.3]);
  near(BOOTHS.area, [9.65 - 0.125, 8.97 - 0.125, 15.39 + 0.125, 10.02 + 0.1875]);
  near(CEO.area, [18.5, 0.2, 22.95, 2.75]);
  near(DARTHVADER.area, [7.4, 7.7, 12.7, 11.1]);
  near(DARTHVADER.glassLine, [7.47, 12.63, 11.1]);
  near(DARTHVADER.column, [12.25, 8.8, 9.8]);
  near(ENTRANCE.column, [18.83, 18.99, 19.49, 19.49]);
  near(ENTRANCE.doorLine, [17.9, 18.75, 19.6]);
  near(ENTRANCE.lintel, [17.9, 18.75, 2.12]);
  near(HACK.area, [5.1, 9.41, 9.65, 10.1]);
  near(HACK.niche, [5.28, 5.73, 10.1]);
  near(HOPPER.area, [5.36, 0, 9.28, 6.65]);
  near(HOPPER.glassLine, [5.36, 9.28, 6.65]);
  near(LIBRARY.area, [0, 0, 5.36, 6.65]);
});

it("a pane rises with the walls, as in the old intro", () => {
  const m = makeRoom(hopper), panes = m.things.filter(t => t.prims.some(p => p.rule?.m !== "wall" && p.a !== undefined));
  expect(panes.length).toBeGreaterThan(0);
  expect(panes.every(t => t.grow === "wall")).toBe(true);
});
