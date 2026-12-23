// The hall by the water cooler, floor 1: the felt pod in an L round a column with a white board on each of its two outer
// faces, and the recycling bin on the column's third side. Floor 2: a straight screen of the same felt. Metres.
import type { Rect, Rgb, Vec2, Vec3 } from "../types";
import { COLUMN2 } from "../storeys";
import type { Look, ModelBuilder } from "./kit";

const FELT = [80, 80, 84] as const, RIM = [56, 56, 60] as const, BOARD = [244, 245, 246] as const, CLAMP = [70, 72, 76] as const;
const SLOT = [12, 12, 14] as const, CASTOR = [30, 30, 33] as const, VALLEY = [26, 26, 29] as const, RIDGE = [104, 104, 108] as const;
const MARKERS: readonly Rgb[] = [[20, 20, 22], [20, 20, 22], [30, 120, 80], [40, 80, 190]];
const FOOT = 0.1, TOP = 1.9;

/** The column the pod is wrapped round, white and blue at the top: walls of a constant height, the floor puts them. */
export const POD_COLUMN: { readonly rect: Rect; readonly parts: readonly { z0: number; z1: number; c: string }[] } = {
  rect: [18.4, 9.3, 19.4, 10],
  parts: [{ z0: 0, z1: 1.95, c: "#f3f0e9" }, { z0: 1.95, z1: 2.4, c: "#5aa8ea" }],
};
/** What people walk round, [x0, y0, x1, y1]; the models put it themselves. */
export const POD_BLOCKS: readonly Rect[] = [[17.88, 8.84, 19.785, 9.298], [19.402, 8.915, 19.86, 10.42]];
export const BIN_BLOCK: Rect = [18.645, 10.08, 19.395, 10.53];
export const SCREEN_RECT: Rect = [COLUMN2.x1 - 1.1, COLUMN2.y0 - 0.38, COLUMN2.x1, COLUMN2.y0];

/** One side of a felt screen from `a` to `b`: n its outward normal, t along it. */
interface Edge {
  a: Vec2;
  b: Vec2;
  n: Vec2;
  t: Vec2;
  len: number;
}
/** The sides of an outline, whichever way round it is listed. */
function edgesOf(outline: readonly Vec2[]): Edge[] {
  const next = (k: number): Vec2 => outline[(k + 1) % outline.length]!;
  const area = outline.reduce((s, p, k) => s + p[0] * next(k)[1] - next(k)[0] * p[1], 0), way = area > 0 ? 1 : -1;
  return outline.map((a, k) => {
    const b = next(k), dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy);
    return { a, b, n: [(way * dy) / len, (-way * dx) / len], t: [dx / len, dy / len], len };
  });
}
/** A rectangle standing on a side: u0..u1 along it from the point at fraction f, z0..z1, `out` of its face. */
function plate(m: ModelBuilder, e: Edge, f: number, u0: number, u1: number, z0: number, z1: number, out: number, c: Rgb, look?: Look): void {
  const at = spot(e, f);
  m.face([at(u0, z0, out), at(u1, z0, out), at(u1, z1, out), at(u0, z1, out)], [e.n[0], e.n[1], 0], c, look);
}
const spot = (e: Edge, f: number) => {
  const x = e.a[0] + (e.b[0] - e.a[0]) * f, y = e.a[1] + (e.b[1] - e.a[1]) * f;
  return (u: number, z: number, out: number): Vec3 => [x + e.t[0] * u + e.n[0] * out, y + e.t[1] * u + e.n[1] * out, z];
};

// The old map added a little to a rib's shade, +6 in the valleys' far flanks and -4 on the near ones; a face here has
// no such thing, so the felt's own colour carries it, over the .7 it is lit by on the average.
const felt = (add: number): Rgb => [FELT[0] + add / 0.7, FELT[1] + add / 0.7, FELT[2] + add / 0.7];
const FELT_EVEN = felt(-4), FELT_ODD = felt(6);

/**
 * The pleats of a side: ribs of about 12 cm in one zigzag, every other fold a little in from the line, each rib lit as
 * if turned towards the fold it runs into; a dark groove down the inner folds, a pale line on the outer ones. board: half
 * the width of a board hung in the middle, behind which the lines show only over and under it.
 */
function pleats(m: ModelBuilder, e: Edge, board = 0): void {
  const { a, n, t, len } = e, count = Math.max(1, Math.round(len / 0.12));
  const fold = (q: number): Vec2 => {
    const d = (len * q) / count, into = q === 0 || q === count || q % 2 === 0 ? 0 : -0.014;
    return [a[0] + t[0] * d + n[0] * into, a[1] + t[1] * d + n[1] * into];
  };
  for (let q = 0; q < count; q++) {
    const p = fold(q), r = fold(q + 1), lean = q % 2 ? -0.6 : 0.6;
    m.face([[p[0], p[1], FOOT], [r[0], r[1], FOOT], [r[0], r[1], TOP], [p[0], p[1], TOP]], [n[0], n[1], 0], q % 2 ? FELT_ODD : FELT_EVEN, {
      grain: true,
      ln: [n[0] + t[0] * lean, n[1] + t[1] * lean, 0],
    });
  }
  for (let q = 1; q < count; q++) {
    const valley = q % 2 === 1, w = valley ? 0.007 : 0.004, into = valley ? -0.014 : 0;
    const spans = Math.abs((q / count - 0.5) * len) < board ? [[FOOT, 0.17], [1.73, TOP]] as const : [[FOOT, TOP]] as const;
    for (const [z0, z1] of spans) plate(m, e, q / count, -w, w, z0, z1, into + 0.003, valley ? VALLEY : RIDGE);
  }
}
/** A white board with round corners in the middle of a side, on two dark clamps. */
function hangBoard(m: ModelBuilder, e: Edge, w = 0.43): void {
  const at = spot(e, 0.5), z0 = 0.16, z1 = 1.74, r = 0.09, n: Vec3 = [e.n[0], e.n[1], 0], pts: Vec3[] = [];
  for (const [u, z, from] of [[w - r, z0 + r, 270], [w - r, z1 - r, 0], [-w + r, z1 - r, 90], [-w + r, z0 + r, 180]] as const)
    for (let q = 0; q <= 4; q++) {
      const g = ((from + q * 22.5) * Math.PI) / 180;
      pts.push(at(u + Math.cos(g) * r, z + Math.sin(g) * r, 0.045));
    }
  // Lit as if it leaned back: this gives the near white of the old one (its shade + 70 of 255), 254 on the lit side and
  // 201 on the other (they were 254 and 204), where an upright face of the same colour would be a grey 183 and 134.
  m.face(pts, n, BOARD, { ln: [n[0] * 0.478, n[1] * 0.478, 0.878], edge: "rgba(150,155,162,.95)" });
  m.face([at(-w + 0.06, 1.42, 0.047), at(w - 0.12, 1.5, 0.047), at(w - 0.12, 1.53, 0.047), at(-w + 0.06, 1.45, 0.047)], n, [255, 255, 255], { shade: "asis" });
  for (const u of [-w - 0.02, w + 0.02]) plate(m, e, 0.5, u - 0.035, u + 0.035, 0.6, 0.67, 0.075, CLAMP);
}
const castor = (m: ModelBuilder, x: number, y: number): void => {
  m.face([[x - 0.04, y - 0.04, FOOT], [x + 0.04, y - 0.04, FOOT], [x + 0.04, y + 0.04, FOOT], [x - 0.04, y + 0.04, FOOT]], [0, 0, 1], CASTOR);
};
const rim = (m: ModelBuilder, outline: readonly Vec2[]): void => {
  m.face(outline.map(([x, y]): Vec3 => [x, y, TOP]), [0, 0, 1], RIM, { grain: true });
};
const block = (m: ModelBuilder, [x0, y0, x1, y1]: Rect): ModelBuilder => m.block(x0, x1, y0, y1);

/** The pod: both arms are one thing. */
export function pod(m: ModelBuilder): void {
  // as the user drew it from above, in the frame of the column's middle: right is north on the plan, down is east
  const plan = ([right, down]: Vec2): Vec2 => [18.9 + down, 9.65 - right];
  // a..b the arm by the column's side, c..d the one along its bottom; both end in a point
  const a = 0.355, b = 0.735, c = 0.505, d = 0.885, cut = 0.25, end1 = -0.85, end2 = -0.6, tip = 0.17;
  const tip1: Vec2 = [(a + b) / 2, end1 - tip], tip2: Vec2 = [end2 - tip, (c + d) / 2];
  const outline: Vec2[] = [tip1, [b, end1], [b, d - cut], [b - cut, d], [end2, d], tip2, [end2, c], [a, c], [a, end1]];
  edgesOf(outline.map(plan)).forEach((e, k) => {
    const long = k === 1 || k === 3; // the two outer faces, with the boards
    pleats(m, e, long ? 0.45 : 0);
    if (k === 2) plate(m, e, 0.5, -0.012, 0.012, FOOT, TOP, 0.016, [38, 38, 41]); // the seam where the arms' panels meet
    // marker slots: on the cut corner and near both ends, markers in two of them
    const slot = k === 1 ? 0.06 : k === 2 ? 0.5 : k === 3 ? 0.9 : null;
    if (slot !== null) plate(m, e, slot, -0.025, 0.025, 1, 1.2, 0.02, SLOT);
    if (slot !== null && k !== 3) MARKERS.forEach((ink, i) => plate(m, e, slot, -0.05, 0.05, 1.02 + i * 0.045, 1.05 + i * 0.045, 0.03, ink));
    if (long) hangBoard(m, e);
  });
  rim(m, ([tip1, [b, end1], [b, d - cut], [b - cut, d], [a, d], [a, end1]] satisfies Vec2[]).map(plan));
  rim(m, ([[a, c], [a, d], [end2, d], tip2, [end2, c]] satisfies Vec2[]).map(plan));
  for (const p of [[(a + b) / 2, end1 + 0.1], [(a + b) / 2, d - 0.2], [end2 + 0.05, (c + d) / 2]] satisfies Vec2[]) castor(m, ...plan(p));
  m.end();
  for (const r of POD_BLOCKS) block(m, r);
}

/** The bin: white, two square openings on top with their coloured labels. */
export function podBin(m: ModelBuilder): void {
  const [x0, y0, x1, y1] = BIN_BLOCK, cx = (x0 + x1) / 2, y = (y0 + y1) / 2 + 0.02, z = 0.8, h = 0.075;
  const lid = (u0: number, u1: number, v0: number, v1: number, c: Rgb, up = z + 0.0025): void => {
    m.face([[u0, v0, up], [u1, v0, up], [u1, v1, up], [u0, v1, up]], [0, 0, 1], c);
  };
  m.box(x0, x1, y0, y1, 0, z, [236, 235, 231], { edge: "rgba(170,170,165,.8)" });
  lid(x0, x1, y0, y1, [236, 235, 231], z + 0.001); // (lit as a face: a box's own top is darker)
  for (const [u, label] of [[-0.19, [120, 190, 90]], [0.17, [90, 150, 220]]] as const) {
    const x = cx + u;
    lid(x - h, x + h, y - h, y + h, [16, 16, 18]);
    lid(x - h, x + h * 0.6, y - h - 0.07, y - h - 0.045, label);
  }
  m.end();
  block(m, BIN_BLOCK);
}

/** Floor 2, against the column by the stairs: one straight panel, its board looking north into the hallway. */
export function feltScreen(m: ModelBuilder): void {
  const [x0, y0, x1, y1] = SCREEN_RECT, c = 0.07;
  const outline: Vec2[] = [[x0 + c, y0], [x1 - c, y0], [x1, y0 + c], [x1, y1 - c], [x1 - c, y1], [x0 + c, y1], [x0, y1 - c], [x0, y0 + c]];
  edgesOf(outline).forEach((e, k) => {
    pleats(m, e, k === 0 ? 0.45 : 0);
    if (k !== 0) return;
    hangBoard(m, e, 0.42);
    plate(m, e, 0.93, -0.02, 0.02, 1, 1.18, 0.02, SLOT);
  });
  rim(m, outline);
  for (const x of [x0 + 0.12, x1 - 0.12]) castor(m, x, (y0 + y1) / 2);
  m.end();
  block(m, SCREEN_RECT);
}
