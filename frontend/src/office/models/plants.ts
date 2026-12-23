// House plants: what grows in a pot is a list of leaves (their points and width; scene/ draws them turned to the camera
// and sways them), the pot and the tall black stand under it are boxes. The numbers of the old v2/plants.js, metres.
import { M } from "../../config/types";
import type { Leaf, Vec3 } from "../types";
import { seeded } from "../seeded";
import type { Colour, ModelBuilder } from "./kit";

export type PlantKind = "zz" | "pothos" | "spider" | "syngonium" | "snake" | "lily" | "yucca" | "dracaena";
/**
 * On a stand: h its height, w its side, p the pot's side, ph the pot's height. h 0: the pot stands on the floor. w 0:
 * the leaves only, the pot is a box of another thing, put just before or just after. onTable: a plant in a pot that is
 * there already: z the soil, r the pot's half side; it belongs to the thing being put.
 */
export interface PlantSpec { x: number; y: number; kind: PlantKind; seed: number; size?: number; h?: number; w?: number; p?: number; ph?: number; pot?: Colour; onTable?: boolean; z?: number; r?: number }
/** A leaf in metres. line: the pale stripe, the vein or the yellow edge. */
export interface LeafSpec { shape: Leaf["shape"]; base: Vec3; mid?: Vec3; tip: Vec3; w: number; c: string; line?: string; gloss?: boolean }

const STEEL = [26, 26, 29] as const, POT = [54, 56, 60] as const, SOIL = [52, 40, 30] as const;
const GREENS: Readonly<Record<PlantKind, readonly [string, string, string]>> = {
  zz: ["#1f4f2a", "#2f6b37", "#3f8a45"],
  pothos: ["#2f6a2e", "#4d8c3a", "#79b356"],
  spider: ["#4f8f3a", "#7fb85a", "#e8f0d0"],
  syngonium: ["#5e9a48", "#8cc06a", "#d9ecc4"],
  dracaena: ["#2c5a32", "#3f7a3f", "#6aa05a"],
  snake: ["#2f5a2c", "#4a7a3a", "#d8c44a"],
  lily: ["#1f4f2c", "#2b6a37", "#3b8044"],
  yucca: ["#2a5631", "#3b7340", "#5a9152"],
};

/** What grows: from the pot's middle, z the soil, r half the pot's side. */
export interface Growth { x: number; y: number; z: number; r: number; seed: number; size: number }
interface Grower extends Growth {
  rnd: () => number;
  greens: readonly [string, string, string];
  put: (l: LeafSpec) => void;
}
const TURN = Math.PI * 2;
/** one of the first n greens, by chance */
const pick = (g: Grower, n: number): string => g.greens[Math.floor(g.rnd() * n)]!;
const half = (g: Grower): string => g.greens[g.rnd() < 0.5 ? 0 : 1];

// THE ORDER OF THE rnd() CALLS IS THE PLANT: a call moved a line earlier is another plant. (An object's fields are worked
// out in the order they are written.)
const GROW: Readonly<Record<PlantKind, (g: Grower) => void>> = {
  // stiff stems rising and leaning out, glossy oval leaflets in pairs along them
  zz(g) {
    const { x, y, z, r, rnd, size, greens } = g;
    for (let k = 0; k < 8; k++) {
      const phi = rnd() * TURN, lean = 0.12 + rnd() * 0.22, len = (0.45 + rnd() * 0.45) * size;
      const s0: Vec3 = [x + Math.cos(phi) * r * 0.3, y + Math.sin(phi) * r * 0.3, z];
      const s1: Vec3 = [s0[0] + Math.cos(phi) * lean * len, s0[1] + Math.sin(phi) * lean * len, z + len];
      g.put({ shape: "stem", base: s0, tip: s1, w: 0.012, c: "#3c5a2a" });
      for (let i = 3; i <= 10; i++) {
        const f = i / 10, at: Vec3 = [s0[0] + (s1[0] - s0[0]) * f, s0[1] + (s1[1] - s0[1]) * f, s0[2] + (s1[2] - s0[2]) * f];
        for (const side of [-1, 1]) {
          const a = phi + side * (1.2 + rnd() * 0.3), l = 0.1 * (1.15 - f * 0.4);
          g.put({ shape: "oval", base: at, tip: [at[0] + Math.cos(a) * l, at[1] + Math.sin(a) * l, at[2] + 0.02 + l * 0.3], w: 0.05, c: greens[k % 3 === 0 ? 0 : 1], gloss: true });
        }
      }
    }
  },
  // a mound of heart-shaped leaves over the pot, vines hanging down beside the stand
  pothos(g) {
    const { x, y, z, r, rnd, size } = g;
    for (let k = 0; k < 34; k++) {
      const phi = rnd() * TURN, s = rnd() * r * 1.1, b: Vec3 = [x + Math.cos(phi) * s * 0.5, y + Math.sin(phi) * s * 0.5, z + 0.03 + rnd() * 0.08];
      g.put({ shape: "heart", base: b, tip: [b[0] + Math.cos(phi) * 0.09, b[1] + Math.sin(phi) * 0.09, b[2] + 0.05 + rnd() * 0.06], w: 0.085, c: pick(g, 3) });
    }
    for (let v = 0; v < 10; v++) {
      const phi = rnd() * TURN, drop = (0.35 + rnd() * 0.55) * size, out = r + 0.03 + rnd() * 0.06;
      const ox = x + Math.cos(phi) * out, oy = y + Math.sin(phi) * out;
      g.put({ shape: "stem", base: [x + Math.cos(phi) * r * 0.8, y + Math.sin(phi) * r * 0.8, z + 0.02], tip: [ox, oy, z - drop], w: 0.006, c: "#4b6a33" });
      for (let i = 0; i < 9; i++) {
        const f = i / 9, b: Vec3 = [ox + (rnd() - 0.5) * 0.03, oy + (rnd() - 0.5) * 0.03, z - drop * f], a = phi + (rnd() - 0.5) * 2;
        g.put({ shape: "heart", base: b, tip: [b[0] + Math.cos(a) * 0.06, b[1] + Math.sin(a) * 0.06, b[2] - 0.04], w: 0.065, c: pick(g, 3) });
      }
    }
  },
  // arching thin blades, green with a pale stripe
  spider(g) {
    const { x, y, z, rnd, size, greens } = g;
    for (let k = 0; k < 38; k++) {
      const phi = rnd() * TURN, len = (0.22 + rnd() * 0.2) * size, up = 0.08 + rnd() * 0.22;
      g.put({ shape: "blade", base: [x, y, z + 0.01], mid: [x + Math.cos(phi) * len * 0.5, y + Math.sin(phi) * len * 0.5, z + up], tip: [x + Math.cos(phi) * len, y + Math.sin(phi) * len, z + up - 0.12 - rnd() * 0.1], w: 0.024, c: half(g), line: greens[2] });
    }
  },
  // arrow-shaped light leaves on stalks, pale veins
  syngonium(g) {
    const { x, y, z, rnd, size, greens } = g;
    for (let k = 0; k < 12; k++) {
      const phi = rnd() * TURN, out = 0.05 + rnd() * 0.12, tall = (0.15 + rnd() * 0.22) * size;
      const s: Vec3 = [x + Math.cos(phi) * out, y + Math.sin(phi) * out, z + tall];
      g.put({ shape: "stem", base: [x, y, z], tip: s, w: 0.008, c: "#6f9a4a" });
      g.put({ shape: "arrow", base: s, tip: [s[0] + Math.cos(phi) * 0.17, s[1] + Math.sin(phi) * 0.17, s[2] + 0.04 + rnd() * 0.06], w: 0.13, c: pick(g, 2), line: greens[2] });
    }
  },
  // stiff upright sword-like leaves, yellow at the edges
  snake(g) {
    const { x, y, z, r, rnd, size, greens } = g;
    for (let k = 0; k < 22; k++) {
      const phi = rnd() * TURN, s = rnd() * r * 0.7, len = (0.55 + rnd() * 0.45) * size, lean = 0.05 + rnd() * 0.18;
      const b: Vec3 = [x + Math.cos(phi) * s, y + Math.sin(phi) * s, z];
      g.put({ shape: "sword", base: b, tip: [b[0] + Math.cos(phi) * lean * len, b[1] + Math.sin(phi) * lean * len, z + len], w: 0.055, c: half(g), line: greens[2] });
    }
  },
  // stalks leaning out of the middle, a broad glossy leaf on each drooping at its tip; three white flowers over them
  lily(g) {
    const { x, y, z, rnd, size } = g;
    for (let k = 0; k < 20; k++) {
      const phi = (k / 20) * TURN + rnd() * 0.5, out = (0.06 + rnd() * 0.16) * size, tall = (0.16 + rnd() * 0.26) * size, len = (0.2 + rnd() * 0.12) * size;
      const s: Vec3 = [x + Math.cos(phi) * out, y + Math.sin(phi) * out, z + tall];
      g.put({ shape: "stem", base: [x, y, z], tip: s, w: 0.008, c: "#2f5a30" });
      g.put({ shape: "oval", base: s, tip: [s[0] + Math.cos(phi) * len, s[1] + Math.sin(phi) * len, s[2] + 0.05 - rnd() * 0.12], w: 0.12 * size, c: pick(g, 3), gloss: true });
    }
    for (let k = 0; k < 3; k++) {
      const phi = rnd() * TURN, s: Vec3 = [x + Math.cos(phi) * 0.05, y + Math.sin(phi) * 0.05, z + (0.46 + rnd() * 0.14) * size];
      g.put({ shape: "stem", base: [x, y, z], tip: s, w: 0.006, c: "#4f7f45" });
      g.put({ shape: "oval", base: s, tip: [s[0] + Math.cos(phi) * 0.02, s[1] + Math.sin(phi) * 0.02, s[2] + 0.11 * size], w: 0.05 * size, c: "#f1f0e6" });
    }
  },
  // a bare trunk, long thin leaves arching out and down from its upper half
  yucca(g) {
    const { x, y, z, rnd, size } = g;
    g.put({ shape: "stem", base: [x, y, z], tip: [x + 0.02, y, z + 1.05 * size], w: 0.05, c: "#7a6a52" });
    for (let k = 0; k < 64; k++) {
      const f = 0.45 + rnd() * 0.55, at: Vec3 = [x + 0.02 * f, y, z + 1.05 * size * f];
      const phi = rnd() * TURN, len = (0.45 + rnd() * 0.3) * size, up = 0.25 + f * 0.5 - rnd() * 0.25;
      g.put({ shape: "blade", base: at, mid: [at[0] + Math.cos(phi) * len * 0.5, at[1] + Math.sin(phi) * len * 0.5, at[2] + up * len], tip: [at[0] + Math.cos(phi) * len, at[1] + Math.sin(phi) * len, at[2] + (up - 0.55) * len], w: 0.026, c: pick(g, 3) });
    }
  },
  // a bare trunk and a spiky head
  dracaena(g) {
    const { x, y, z, rnd, size } = g, top: Vec3 = [x + 0.03, y, z + 0.85 * size];
    g.put({ shape: "stem", base: [x, y, z], tip: top, w: 0.03, c: "#6b5a44" });
    for (let k = 0; k < 40; k++) {
      const phi = rnd() * TURN, up = (rnd() - 0.35) * 0.9, len = 0.28 + rnd() * 0.18;
      g.put({ shape: "blade", base: top, mid: [top[0] + Math.cos(phi) * len * 0.5, top[1] + Math.sin(phi) * len * 0.5, top[2] + up * len * 0.6], tip: [top[0] + Math.cos(phi) * len, top[1] + Math.sin(phi) * len, top[2] + up * len], w: 0.02, c: pick(g, 3) });
    }
  },
};
export function leavesOf(kind: PlantKind, o: Growth): LeafSpec[] {
  const out: LeafSpec[] = [];
  GROW[kind]({ ...o, rnd: seeded(o.seed * 7919 + 17), greens: GREENS[kind], put: l => void out.push(l) });
  return out;
}

/** A stand of black square tube, a ring at its foot and at its top, four uprights; a dark square pot on it. */
function standAndPot(m: ModelBuilder, { x, y, h = 0, w = 0.3, p = 0.26, ph = 0.24, pot = POT }: PlantSpec): void {
  const a = w / 2, t = 0.026, q = p / 2;
  if (h > 0) {
    for (const [z0, z1] of [[0, t], [h - t, h]] as const) {
      m.box(x - a, x + a, y - a, y - a + t, z0, z1, STEEL);
      m.box(x - a, x + a, y + a - t, y + a, z0, z1, STEEL);
      m.box(x - a, x - a + t, y - a + t, y + a - t, z0, z1, STEEL);
      m.box(x + a - t, x + a, y - a + t, y + a - t, z0, z1, STEEL);
    }
    for (const cx of [x - a, x + a - t]) for (const cy of [y - a, y + a - t]) m.box(cx, cx + t, cy, cy + t, t, h - t, STEEL);
  }
  // (a little narrower at the foot; the soil in it)
  m.box(x - q * 0.9, x + q * 0.9, y - q * 0.9, y + q * 0.9, h, h + ph * 0.3, pot);
  m.box(x - q, x + q, y - q, y + q, h + ph * 0.3, h + ph, pot);
  m.box(x - q + 0.015, x + q - 0.015, y - q + 0.015, y + q - 0.015, h + ph, h + ph + 0.003, SOIL);
}
/** The thing already put that has a pot there, its rim at the soil: its number, -1 if there is none. */
function potUnder(m: ModelBuilder, x: number, y: number, soil: number): number {
  const i = x * M, j = y * M, z = soil * M;
  return m.model.things.findLastIndex(t => t.prims.some(p => p.k === "box" && Math.abs(p.b[5] - z) < 0.01 && p.b[0] < i && p.b[2] > i && p.b[1] < j && p.b[3] > j));
}

/** A plant with its pot is a whole thing of its own; leaves only (w 0, onTable) belong to the thing their pot is in. */
export function plantOn(m: ModelBuilder, o: PlantSpec): void {
  const { x, y, kind, seed, size = 1, h = 0, w = 0.3, p = 0.26, ph = 0.24, onTable = false } = o;
  const z = onTable ? (o.z ?? 0) : h + ph, r = onTable ? (o.r ?? p / 2) : p / 2, stands = !onTable && w > 0;
  if (stands) {
    m.end();
    standAndPot(m, o);
  }
  const from = m.model.leaves.length;
  for (const l of leavesOf(kind, { x, y, z, r, seed, size })) m.leaf({ ...l, seed, rim: z });
  if (stands) m.end();
  else if (!onTable) {
    // (put after its pot: the leaves go with the pot's thing, not with the next one)
    const pot = potUnder(m, x, y, z);
    if (pot < 0) return;
    for (const l of m.model.leaves.slice(from)) l.thing = pot;
    m.end();
  }
}
