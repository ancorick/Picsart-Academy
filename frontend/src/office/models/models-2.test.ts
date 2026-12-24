// The rooms of the second half (kitchen to workspace2e) against the old site's. The counts and hashes are those of the
// OLD files, printed by
//   node tools/golden/models-2.mjs --golden      kitchen, knuth, lecture, shannon, the windows
//   node tools/golden/models-3.mjs --golden      the others
// which without --golden say box by box what differs when a hash here does not hold.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { M, NORMAL, SIDES } from "../../config/types";
import type { BoxPrim, Normal, Side } from "../types";
import type { BinOpts, CoolerOpts, HolderOpts } from "./cooler";
import type { GlassMark, PaneSpec } from "./glass";
import { ModelBuilder } from "./kit";
import type { Colour, PlaceSpec } from "./kit";
import { kitchen } from "./kitchen";
import { knuth } from "./knuth";
import { lecture, lectureRoom } from "./lecture";
import type { PlantSpec } from "./plants";
import { proxima } from "./proxima";
import { shannon, shannonRoom } from "./shannon";
import { SHOCKLEY, shockley } from "./shockley";
import { sirius } from "./sirius";
import { studio } from "./studio";
import { TECHSUPPORT, techsupport } from "./techsupport";
import { turing } from "./turing";
import { WINDOWS1, WINDOWS2, windows } from "./windows";
import { workspace2 } from "./workspace2";
import { workspace2e } from "./workspace2e";
import { workspace2w } from "./workspace2w";

// ---------------------------------------------------------------- written down the same way as in models-2.mjs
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

/** What other files draw (panes, plants, the bag, the coolers) is not looked into: only what they are asked for. */
class Recorder extends ModelBuilder {
  readonly said: string[] = [];
  private say(line: string): this {
    this.said.push(line);
    return this;
  }
  override pane(s: PaneSpec): this {
    return this.say(`pane ${plain(s)}`);
  }
  override mark(s: GlassMark): this {
    return this.say(`mark ${plain(s)}`);
  }
  override plant({ onTable, ...o }: PlantSpec): this {
    return this.say(`${onTable ? "leaves" : "stand"} ${plain(o)}`);
  }
  override cooler(x: number, y: number, { face = "s", ...o }: CoolerOpts = {}): this {
    return this.say(`cooler ${nums([x, y])} ${plain({ ...o, face })}`);
  }
  override cupHolder(x: number, y: number, o: HolderOpts = {}): this {
    return this.say(`cupHolder ${nums([x, y])} ${plain(o)}`);
  }
  override cupBin(x: number, y: number, o: BinOpts = {}): this {
    return this.say(`cupBin ${nums([x, y])} ${plain(o)}`);
  }
  override beanBag(x: number, y: number, print: (a: number, h: number) => Colour, rot = 0): this {
    let s = "";
    for (let j = 0; j < 24; j++)
      for (let k = 0; k < 56; k++) {
        const c = print((k + 0.5) / 56, ((j + 0.5) / 24) * 0.8);
        s += (typeof c === "string" ? c : nums(c)) + ";";
      }
    return this.say(`bag ${nums([x, y, rot])} ${sha1(s)}`);
  }
}

const BANDS = [0, 1.0, 1.35, 1.7, 2.05, 2.38].map(v => v * M);
function boxLines({ b, c, edge, surface, rule }: BoxPrim): string[] {
  const line = (box: readonly number[]): string => `${nums(box)} | ${nums(c)} | ${[edge ? `edge ${nums(edge.c)} ${edge.a}` : "", surface === "grain" ? "grain" : ""].filter(Boolean).join(",")}`;
  // (no height: a lining ends where its wall ends now)
  if (rule?.m === "wall") return [`lining ${sideOf(rule.n)} ${nums(b.slice(0, 5))} | ${nums(c)}`];
  if (rule?.m !== "cut") return [`box ${line(b)}`];
  // the old files cut what hangs on a wall into bands of height
  return BANDS.slice(1).flatMap((top, k) => {
    const lo = Math.max(b[4], BANDS[k]!), hi = Math.min(b[5], top);
    return hi > lo + 1e-6 ? [`hung ${sideOf(rule.n)} ${line([b[0], b[1], b[2], b[3], lo, hi])}`] : [];
  });
}

const WORDS = ["hung", "lining", "flat", "pane", "mark", "stand", "leaves", "bag", "cooler", "cupHolder", "cupBin", "steam", "laptop", "chair", "block", "place"] as const;
/** hung: boxes on walls, in bands; stand: plants in their own pots; leaves: in a pot of the thing's; none of a kind: left out. */
type Golden = { things: number; boxes: number; hash: string } & Partial<Record<(typeof WORDS)[number], number>>;
function summary(build: (m: ModelBuilder) => void, seats: readonly PlaceSpec[]): Golden {
  const m = new Recorder();
  build(m);
  m.end();
  const { model } = m, prims = model.things.flatMap(t => t.prims);
  const lines = [
    ...prims.filter((p): p is BoxPrim => p.k === "box").flatMap(boxLines),
    ...m.said,
    ...model.laptops.map(l => `laptop ${l.lid} ${nums([l.i, l.j, l.z])} ${l.always ? "always" : nums(l.user)}`),
    ...model.steam.map(s => `steam ${nums(s.at.map(v => v / M))} ${s.seed}`),
    ...model.flats.map(f => `flat ${nums(f.rect)} | ${nums(f.c)} ${f.a}`),
    ...model.chairs.map(c => `chair ${nums([c.i, c.j, c.z, c.size])} ${c.dir ? nums(c.dir) : "to the table"} ${c.style} ${plain([c.tint, c.shell])} ${c.high} ${c.black}`),
    ...model.blocks.map(b => `block ${nums(b)}`),
    ...[...model.places, ...seats].map(p => `place ${p.kind} ${nums([p.i, p.j])} ${p.flip} ${p.back} ${p.teacher}`),
  ];
  expect(prims.every(p => p.k === "box")).toBe(true);
  const out: Golden = {
    things: model.things.filter(t => t.prims.some(p => p.rule?.m !== "wall" && p.rule?.m !== "cut")).length,
    boxes: lines.filter(l => l.startsWith("box ")).length,
    hash: sha1([...lines].sort().join("\n")).slice(0, 16),
  };
  for (const w of WORDS) {
    const n = lines.filter(l => l.startsWith(`${w} `)).length;
    if (n || w === "hung") out[w] = n;
  }
  return out;
}

// ---------------------------------------------------------------- seats: places a room gives apart from its model's own
const { teacherSeat, stands } = lectureRoom.extra;
const MODELS: readonly (readonly [name: string, build: (m: ModelBuilder) => void, golden: Golden, seats?: readonly PlaceSpec[]])[] = [
  ["kitchen", kitchen, { things: 18, boxes: 106, hung: 158, lining: 4, flat: 21, steam: 2, chair: 10, block: 10, place: 21, hash: "83f2ad2240cd2194" }],
  ["knuth", knuth, { things: 14, boxes: 187, hung: 2490, lining: 5, flat: 23, pane: 1, laptop: 25, chair: 25, block: 15, hash: "99d81a625710b9e1" }],
  ["lecture", lecture, { things: 26, boxes: 534, hung: 1239, lining: 12, flat: 35, pane: 1, cooler: 1, cupHolder: 1, cupBin: 1, laptop: 59, chair: 59, block: 19, place: 64, hash: "002aabd35e915496" }, [teacherSeat, ...stands]],
  ["shannon", shannon, { things: 19, boxes: 329, hung: 1942, lining: 6, flat: 85, pane: 1, laptop: 37, chair: 37, block: 20, place: 1, hash: "1208de3a869bd822" }, [shannonRoom.extra.teacherSeat]],
  ["windows1", m => windows(m, WINDOWS1), { things: 0, boxes: 0, hung: 290, hash: "4240a1b383f6bbe4" }],
  ["windows2", m => windows(m, WINDOWS2), { things: 0, boxes: 0, hung: 110, hash: "896dc13d0081f39b" }],
  ["turing", turing, { things: 11, boxes: 146, hung: 1581, lining: 5, flat: 62, laptop: 19, chair: 19, block: 11, hash: "6d45ac0fac268707" }],
  ["shockley", shockley, { things: 13, boxes: 131, hung: 2461, lining: 5, flat: 76, laptop: 23, chair: 23, block: 13, place: 23, hash: "df14c4c6b3ac5c68" }, [SHOCKLEY.teacherSeat]],
  ["proxima", proxima, { things: 2, boxes: 17, hung: 10, lining: 3, flat: 28, pane: 1, mark: 1, bag: 1, laptop: 2, chair: 2, block: 4, place: 3, hash: "91f2a44c2d988770" }],
  ["sirius", sirius, { things: 1, boxes: 10, hung: 50, lining: 1, flat: 28, pane: 1, mark: 1, chair: 6, block: 1, place: 6, hash: "df857eaeb87cb05a" }],
  // (not the old one's number in one line: the laptop stands where its sitter's place is counted from, 1 cm off the old picture's)
  ["studio", studio, { things: 5, boxes: 68, hung: 930, lining: 4, flat: 11, cupBin: 1, laptop: 1, chair: 2, block: 5, place: 6, hash: "68c4f5ad744839ce" }],
  ["techsupport", techsupport, { things: 6, boxes: 461, hung: 4, lining: 1, chair: 1, block: 6, place: 1, hash: "6f3d5f14bac14213" }, [TECHSUPPORT.seat]],
  ["workspace2", workspace2, { things: 3, boxes: 42, hung: 60, stand: 1, cooler: 1, block: 5, hash: "b4db3b8100c24437" }],
  ["workspace2w", workspace2w, { things: 5, boxes: 214, hung: 0, leaves: 6, laptop: 9, block: 3, hash: "60fa6aaf9ac169f8" }],
  ["workspace2e", workspace2e, { things: 12, boxes: 585, hung: 0, stand: 2, leaves: 4, bag: 2, laptop: 3, block: 14, place: 2, hash: "48079d24b8b4daea" }],
];

describe("the rooms are the old ones", () => {
  for (const [name, build, golden, seats = []] of MODELS) it(name, () => expect(summary(build, seats)).toEqual(golden));
});
