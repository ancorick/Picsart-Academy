// Plain furniture for what can be put down in the editor and has no model of its own: the old site had pictures of it.
// None of it is on the standard floors. Metres; heights and colours are the old stand-ins' (90-gaps-files.md E).
import type { ModelBuilder } from "./kit";
import type { PlantKind } from "./plants";

type Kind = "soft" | "shelf" | "case" | "fridge" | "cooler" | "panel" | "ring" | "round" | "desk" | "plant" | "box";
interface Piece {
  kind: Kind;
  h: number;
  c: string;
  /** the top of its back */
  back?: number;
}
const PIECES: Readonly<Record<string, Piece>> = {
  chair: { kind: "box", h: 0.45, c: "#3d4350", back: 0.95 },
  armchair: { kind: "soft", h: 0.45, c: "#d9c6a5", back: 0.8 },
  sofa: { kind: "soft", h: 0.42, c: "#e8833a", back: 0.8 },
  bookshelf: { kind: "shelf", h: 1.9, c: "#b9773d" },
  sideboard: { kind: "case", h: 0.8, c: "#c58a4a" },
  kitchen: { kind: "case", h: 0.9, c: "#f4f4f4" },
  fridge: { kind: "fridge", h: 1.8, c: "#f4f6f8" },
  "water-cooler": { kind: "cooler", h: 1.15, c: "#7cc4ef" },
  whiteboard: { kind: "panel", h: 1.6, c: "#ffffff" },
  "photo-backdrop": { kind: "panel", h: 2, c: "#f4a6c6" },
  "ring-light": { kind: "ring", h: 1.5, c: "#cfd3da" },
  "coffee-table": { kind: "round", h: 0.4, c: "#c99a5b" },
  "meeting-table": { kind: "round", h: 0.74, c: "#d8b682" },
  "work-desk": { kind: "desk", h: 0.74, c: "#f1f2f5" },
  "work-desk-front": { kind: "desk", h: 0.74, c: "#f1f2f5" },
  "ceo-desk": { kind: "desk", h: 0.76, c: "#8a5a34" },
  "platform-pod": { kind: "desk", h: 0.74, c: "#f1f2f5" },
  "plant-small": { kind: "plant", h: 0.5, c: "#3fa65a" },
  "plant-medium": { kind: "plant", h: 0.8, c: "#3fa65a" },
  "plant-tall": { kind: "plant", h: 1.3, c: "#2f9450" },
};
const OTHER: Piece = { kind: "box", h: 0.8, c: "#b8bfcc" };
const DARK = "#2a2e37", STEEL = "#8d95a3", GREEN = "#39b26b";
const PLANTS: Readonly<Record<string, { kind: PlantKind; size: number; p: number; ph: number }>> = {
  "plant-small": { kind: "spider", size: 0.75, p: 0.2, ph: 0.18 },
  "plant-medium": { kind: "zz", size: 0.75, p: 0.26, ph: 0.24 },
  "plant-tall": { kind: "dracaena", size: 0.8, p: 0.3, ph: 0.28 },
};
const BOOKS = ["#c8553d", "#3f6fa8", "#e2b04a", "#4d8c57", "#8a5fa8", "#d8d3c4"];

/** How high it is for the pointer and the outline, metres: a seat without its back, as the old editor had it. */
export const simpleHeight = (piece: string): number => PIECES[piece]?.h ?? 0.9;

/** x, y: its middle; L along x, D along y. flip: it looks east, else south; one longer than deep looks across its long side. */
export interface SimpleSpec {
  piece: string;
  x: number;
  y: number;
  L: number;
  D: number;
  flip: boolean;
  green: boolean;
  seed: number;
}
/** In the piece's own frame: u along its front from the left, v from its back to its front, z up. */
type Put = (u0: number, u1: number, v0: number, v1: number, z0: number, z1: number, c: string) => void;

/** One whole thing, left open for end(). */
export function simple(m: ModelBuilder, o: SimpleSpec): void {
  const p = PIECES[o.piece] ?? OTHER, x0 = o.x - o.L / 2, y0 = o.y - o.D / 2;
  const east = o.L > o.D * 1.15 ? false : o.D > o.L * 1.15 ? true : o.flip, w = east ? o.D : o.L, d = east ? o.L : o.D, r = Math.min(o.L, o.D) / 2;
  const put: Put = (u0, u1, v0, v1, z0, z1, c) => {
    if (east) m.box(x0 + v0, x0 + v1, y0 + u0, y0 + u1, z0, z1, c, { shade: "plain" });
    else m.box(x0 + u0, x0 + u1, y0 + v0, y0 + v1, z0, z1, c, { shade: "plain" });
  };
  switch (p.kind) {
    case "soft":
      return soft(put, w, d, p, o.green ? GREEN : p.c);
    case "shelf":
      return shelf(put, w, d, p, o.seed);
    case "case":
      return chest(put, w, d, p);
    case "fridge":
      put(0, w, 0, d - 0.01, 0, p.h, p.c);
      put(0.01, w - 0.01, d - 0.01, d, 0.05, 1.18, "#e4e8ec");
      put(0.01, w - 0.01, d - 0.01, d, 1.2, p.h - 0.02, "#e4e8ec");
      put(0.05, 0.08, d, d + 0.03, 0.7, 1.12, STEEL);
      return put(0.05, 0.08, d, d + 0.03, 1.26, 1.6, STEEL);
    case "cooler":
      m.cooler(o.x - (east ? 0.33 : 0.31) / 2, o.y - (east ? 0.31 : 0.33) / 2, { white: true, face: east ? "e" : "s" });
      return;
    case "panel":
      put(0.02, w - 0.02, d / 2 - 0.02, d / 2 + 0.02, o.piece === "whiteboard" ? 0.7 : 0.25, p.h, p.c);
      if (o.piece === "whiteboard") put(0.1, w - 0.1, d / 2 + 0.02, d / 2 + 0.07, 0.68, 0.7, STEEL);
      for (const u of [0, w - 0.03]) {
        put(u, u + 0.03, d / 2 - 0.02, d / 2 + 0.02, 0.04, p.h, DARK);
        put(u, u + 0.03, Math.max(0, d / 2 - 0.25), Math.min(d, d / 2 + 0.25), 0, 0.04, DARK);
      }
      return;
    case "ring":
      m.cylinder(o.x, o.y, 0, 0.03, r * 0.7, DARK).cylinder(o.x, o.y, 0.03, 1.2, 0.012, DARK);
      m.lathe({ at: [o.x, o.y, p.h - 0.17], axis: east ? [1, 0, 0] : [0, 1, 0], profile: [[-0.015, 0.17], [0.015, 0.17]], rgb: p.c, cap: "#fff6e2" });
      return;
    case "round":
      m.cylinder(o.x, o.y, 0, 0.03, r * 0.5, DARK).cylinder(o.x, o.y, 0.03, p.h - 0.04, 0.035, DARK).cylinder(o.x, o.y, p.h - 0.04, p.h, r * 0.9, p.c);
      return;
    case "desk":
      return desk(put, w, d, p, o.piece);
    case "plant": {
      const { kind, size, p: pot, ph } = PLANTS[o.piece] ?? PLANTS["plant-small"]!;
      m.plant({ x: o.x, y: o.y, kind, seed: o.seed, size, p: Math.min(pot, r * 2), ph, pot: "#e2d6c3" });
      return;
    }
    case "box":
      return put(0, w, 0, d, 0, p.h, p.c);
  }
}

/** A sofa or an armchair: the seat's cushions, a back along its back edge, an arm at each end. */
function soft(put: Put, w: number, d: number, p: Piece, c: string): void {
  const arm = Math.min(0.14, w * 0.18), back = Math.min(0.2, d * 0.3), n = Math.max(1, Math.round((w - 2 * arm) / 0.65)), step = (w - 2 * arm) / n;
  for (const [u, v] of [[0.04, 0.04], [w - 0.08, 0.04], [0.04, d - 0.08], [w - 0.08, d - 0.08]] as const) put(u, u + 0.04, v, v + 0.04, 0, 0.1, DARK);
  put(0, w, 0, d, 0.1, 0.26, c);
  put(0, w, 0, back, 0.26, p.back ?? p.h, c);
  for (const u of [0, w - arm]) put(u, u + arm, back, d, 0.26, 0.58, c);
  for (let k = 0; k < n; k++) put(arm + k * step + 0.006, arm + (k + 1) * step - 0.006, back, d - 0.01, 0.26, p.h, c);
}
/** A bookshelf: open to its front, books on every shelf. */
function shelf(put: Put, w: number, d: number, p: Piece, seed: number): void {
  const t = 0.03, rows = 5, high = (p.h - t) / rows;
  put(0, w, 0, t, 0, p.h, p.c);
  for (const u of [0, w - t]) put(u, u + t, t, d, 0, p.h, p.c);
  for (let k = 0; k <= rows; k++) put(t, w - t, t, d, k * high, k * high + t, p.c);
  for (let k = 0; k < rows; k++)
    for (let u = t + 0.02, b = seed + k * 7; u < w - t - 0.1; b++) {
      const wide = 0.05 + ((b * 13) % 5) * 0.02;
      if (b % 6) put(u, Math.min(u + wide, w - t - 0.02), t, d * 0.7, k * high + t, k * high + t + 0.2 + ((b * 7) % 4) * 0.02, BOOKS[b % BOOKS.length]!);
      u += wide + 0.004;
    }
}
/** A sideboard or a kitchen block: doors with handles under one top. */
function chest(put: Put, w: number, d: number, p: Piece): void {
  const n = Math.max(1, Math.round(w / 0.55)), step = w / n;
  put(0.02, w - 0.02, 0, d - 0.05, 0, 0.08, DARK);
  put(0, w, 0, d - 0.02, 0.08, p.h - 0.04, p.c);
  put(0, w, 0, d, p.h - 0.04, p.h, p.c);
  for (let k = 0; k < n; k++) {
    put(k * step + 0.005, (k + 1) * step - 0.005, d - 0.02, d - 0.005, 0.09, p.h - 0.05, p.c);
    put(k * step + 0.08, (k + 1) * step - 0.08, d - 0.005, d + 0.01, p.h - 0.13, p.h - 0.11, STEEL);
  }
}
/** A desk with a monitor on it, the pod for two with one each side of a low screen. */
function desk(put: Put, w: number, d: number, p: Piece, piece: string): void {
  put(0, w, 0, d, p.h - 0.04, p.h, p.c);
  for (const u of [0, w - 0.04]) put(u, u + 0.04, 0.03, d - 0.03, 0, p.h - 0.04, p.c);
  put(0.04, w - 0.04, 0.05, 0.08, 0.3, p.h - 0.04, p.c);
  const two = piece === "platform-pod", mw = Math.min(0.5, w * 0.4);
  if (two) put(w / 2 - 0.02, w / 2 + 0.02, 0, d, p.h, p.h + 0.35, "#b4bac4");
  for (const u of two ? [w / 4, (w * 3) / 4] : [w / 2]) {
    put(u - 0.08, u + 0.08, 0.06, 0.2, p.h, p.h + 0.012, DARK);
    put(u - 0.02, u + 0.02, 0.1, 0.13, p.h + 0.012, p.h + 0.15, DARK);
    put(u - mw / 2, u + mw / 2, 0.13, 0.16, p.h + 0.1, p.h + 0.4, DARK);
  }
}
