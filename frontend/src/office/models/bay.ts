// The bay of floor 2 by the void over the first floor: the glass railing, two pine tables with eight chairs, the
// bookshelf by Shannon's door. The numbers of the old v2/bay.js, metres.
import { M } from "../../config/types";
import { seeded } from "../seeded";
import type { Rect, Rgb } from "../types";
import type { PaneSpec } from "./glass";
import type { ModelBuilder } from "./kit";

const X0 = 16.85, X1 = 24.9, Y0 = 6.13, Y1 = 10.3;
const XW = X1 - 0.069; // the face of the bay's east wall (half the plan's wall thickness)
const RAIL = [17.86, XW] as const; // the railing along y 10.3, from the stairs on
const TABLES = [20.25, 22.8], TY = 9.1, TW = 1.3, TD = 2.0, CHAIR_Y = [8.6, 9.6];
const SHELF = [9.0, 9.64, 10.28] as const, SHELF_D = 0.36;
const PINE: Rgb = [214, 170, 112], PINE_D: Rgb = [184, 136, 80], LEGC: Rgb = [204, 158, 100], KNOT: Rgb = [150, 100, 54], STRIP: Rgb = [238, 238, 234];
const BOOKS: readonly Rgb[] = [
  [184, 52, 44], [46, 84, 150], [232, 228, 214], [70, 130, 96], [216, 170, 60], [92, 60, 110], [40, 40, 44], [222, 110, 60], [150, 170, 190],
];

/**
 * What the floor needs of it, TILES. area (x0, y0, x1, y1): the plan's furniture in it gives way to this; railLine
 * (x from, x to, y): the glass railing stands there, no wall is built.
 */
export const BAY: { readonly area: Rect; readonly railLine: readonly [number, number, number] } = {
  area: [19.2 * M, (Y0 + 1.8) * M, X1 * M, Y1 * M],
  railLine: [RAIL[0] * M, X1 * M, Y1 * M],
};
/** The make of the railings over the void (metres): the same glass stands at the landing of the stairs. */
export const GLITTER_RAIL: Omit<PaneSpec, "ax" | "c" | "lo" | "hi"> = {
  t: 0.02, z1: 1.03, tint: "#b9bcc2", alpha: 0.3,
  bands: [{ z0: 0.05, z1: 0.98, c: [185, 188, 194], a: 0.55, grain: true }],
  bottom: 0.05, topRail: 0.05, topFrom: 0.5, topW: 0.015,
};

/** Its places: two on each long side of each table, looking at it. */
export function bay(m: ModelBuilder): void {
  ground(m);
  const [a, b] = RAIL;
  m.pane({ ...GLITTER_RAIL, ax: 1, c: Y1 - 0.01, lo: a, hi: b });
  m.block(a, b, Y1 - 0.06, Y1);
  for (const tx of TABLES) table(m, tx);
  bookshelf(m);
}

/** Big grey tiles, a little mottled, their seams darker. */
function ground(m: ModelBuilder): void {
  const fr = seeded(611), fx0 = X0, fx1 = XW, fy0 = Y0 + 0.04, fy1 = Y1;
  m.flat(fx0, fy0, fx1, fy1, "#5b5652");
  for (let x = fx0; x < fx1 - 0.05; x += 0.6)
    for (let y = fy0; y < fy1 - 0.05; y += 0.6) {
      if (fr() < 0.5)
        m.flat(
          x + 0.08 + fr() * 0.2,
          y + 0.06 + fr() * 0.2,
          Math.min(fx1, x + 0.33 + fr() * 0.22),
          Math.min(fy1, y + 0.3 + fr() * 0.2),
          fr() < 0.5 ? "#615b56" : "#55504c",
        );
    }
  for (let x = fx0 + 0.6; x < fx1; x += 0.6) m.flat(x, fy0, x + 0.012, fy1, "#4b4643");
  for (let y = fy0 + 0.6; y < fy1; y += 0.6) m.flat(fx0, y, fx1, y + 0.012, "#4b4643");
}

/** A thick top of rough pine, four square legs with a white strip down the outer face of each, the rails between them. */
function table(m: ModelBuilder, tx: number): void {
  const x0 = tx - TW / 2, x1 = tx + TW / 2, y0 = TY - TD / 2, y1 = TY + TD / 2, h = 0.76, th = 0.05, lg = 0.09, ins = 0.04;
  m.box(x0, x1, y0, y1, h - th, h, PINE, { grain: true, edge: "rgba(150,104,56,.9)" });
  // knots and darker streaks of the grain, none over another
  const kr = seeded(Math.round(tx * 100)), marks: (readonly [number, number, number, number])[] = [];
  for (let k = 0; k < 9; k++) {
    const kx = x0 + 0.1 + kr() * (TW - 0.3), ky = y0 + 0.1 + kr() * (TD - 0.5), long = kr() < 0.5;
    const mark = [kx, kx + (long ? 0.03 : 0.05), ky, ky + (long ? 0.25 + kr() * 0.2 : 0.035)] as const;
    if (marks.some(o => o[0] < mark[1] + 0.02 && mark[0] < o[1] + 0.02 && o[2] < mark[3] + 0.02 && mark[2] < o[3] + 0.02)) continue;
    marks.push(mark);
    m.box(...mark, h, h + 0.001, long ? PINE_D : KNOT);
  }
  for (const lx of [x0 + ins, x1 - ins - lg])
    for (const ly of [y0 + ins, y1 - ins - lg]) {
      m.box(lx, lx + lg, ly, ly + lg, 0, h - th, LEGC, { grain: true });
      const out = lx < tx ? lx - 0.003 : lx + lg; // the white strip
      m.box(out, out + 0.003, ly + 0.035, ly + 0.055, 0.02, h - th - 0.02, STRIP);
    }
  for (const ly of [y0 + ins, y1 - ins - 0.025]) m.box(x0 + ins + lg, x1 - ins - lg, ly, ly + 0.025, h - th - 0.1, h - th, PINE_D); // the rails across
  for (const lx of [x0 + ins, x1 - ins - 0.025]) m.box(lx, lx + 0.025, y0 + ins + lg, y1 - ins - lg, h - th - 0.1, h - th, PINE_D); // along
  m.end();
  m.block(x0, x1, y0, y1);
  for (const cy of CHAIR_Y)
    for (const s of [-1, 1]) {
      const cx = tx + s * 0.86;
      m.chair(cx, cy, { size: 0.42, style: "aframe" });
      m.place("desk", cx + (s < 0 ? 0.15 : -0.04), cy, { flip: true, back: s > 0 });
    }
}

/** Two pine units open to the west, a cabinet with two doors at the foot of each, books on the shelves over it. */
function bookshelf(m: ModelBuilder): void {
  const xb = XW - SHELF_D, r = seeded(88), H = 2.1, t = 0.025, levels = [0.55, 0.92, 1.29, 1.66];
  for (let k = 0; k < 2; k++) {
    const y0 = SHELF[k]!, y1 = SHELF[k + 1]!;
    m.box(xb, XW, y0, y0 + t, 0, H, PINE, { grain: true }); // the sides
    m.box(xb, XW, y1 - t, y1, 0, H, PINE, { grain: true });
    m.box(xb, XW, y0 + t, y1 - t, H - t, H, PINE, { grain: true }); // the top
    m.box(xb + 0.02, XW, y0 + t, y1 - t, 0, 0.04, PINE_D); // the plinth
    const ym = (y0 + y1) / 2; // the doors
    m.box(xb, xb + 0.02, y0 + t, ym - 0.002, 0.04, levels[0]!, PINE, { grain: true });
    m.box(xb, xb + 0.02, ym + 0.002, y1 - t, 0.04, levels[0]!, PINE, { grain: true });
    m.box(xb + 0.02, XW, ym - 0.002, ym + 0.002, 0.04, levels[0]!, PINE_D);
    for (const ky of [ym - 0.04, ym + 0.03]) m.box(xb - 0.012, xb, ky, ky + 0.01, 0.42, 0.48, [60, 56, 52]); // the knobs
    for (const lz of levels) m.box(xb, XW, y0 + t, y1 - t, lz, lz + t, PINE, { grain: true }); // the shelves
    for (let s = 0; s < levels.length; s++) {
      const z0 = levels[s]! + t, zTop = (levels[s + 1] ?? H - t) - 0.02;
      let y = y0 + t + 0.02;
      const end = y1 - t - 0.02;
      if (k === 0 && s === 0) {
        // the trailing plant: its pot, three tiers of leaves
        m.box(xb + 0.08, xb + 0.22, y, y + 0.14, z0, z0 + 0.1, [176, 120, 80]);
        for (const [dx0, dw, za, zb] of [[0, 0.16, 0.1, 0.2], [0.02, 0.14, 0.2, 0.27], [-0.02, 0.18, 0.27, 0.33]] as const)
          m.box(xb + 0.04 + dx0, xb + 0.04 + dx0 + dw + 0.08, y - 0.02, y + 0.2, z0 + za, z0 + zb, [74, 128, 70]);
        m.box(xb + 0.01, xb + 0.04, y + 0.02, y + 0.16, z0 + 0.02, z0 + 0.2, [62, 112, 60]); // a stem hanging over
        y += 0.26;
      }
      while (y < end - 0.06) {
        const kind = r();
        if (kind < 0.25) {
          y += 0.06 + r() * 0.12; // a gap
        } else if (kind < 0.62) {
          // a stack lying flat
          const w = Math.min(end - y, 0.16 + r() * 0.08), n = 2 + Math.floor(r() * 5);
          let z = z0;
          for (let q = 0; q < n && z < zTop - 0.05; q++) {
            const bh = 0.025 + r() * 0.025, inset = r() * 0.03;
            m.box(xb + 0.04 + inset, XW - 0.03, y + inset * 0.5, y + w - inset * 0.5, z, Math.min(zTop, z + bh), BOOKS[Math.floor(r() * BOOKS.length)]!);
            z += bh;
          }
          y += w + 0.02;
        } else {
          // books standing side by side
          const n = 2 + Math.floor(r() * 6);
          for (let q = 0; q < n && y < end - 0.03; q++) {
            const bw = 0.022 + r() * 0.025, bh = Math.min(zTop - z0, 0.18 + r() * 0.08);
            m.box(xb + 0.05 + r() * 0.03, XW - 0.03, y, y + bw, z0, z0 + bh, BOOKS[Math.floor(r() * BOOKS.length)]!);
            y += bw + 0.002;
          }
          y += 0.03;
        }
      }
    }
  }
  m.end();
  m.block(xb - 0.02, XW, SHELF[0], SHELF[2]);
}
