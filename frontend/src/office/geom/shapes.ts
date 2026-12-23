// The shapes that are not boxes: polygons, lathes, sheets. Each writer works its own normals and winding out.
import type { FacePrim, LathePrim, Rgb, SheetPrim } from "../types";
import type { Block, MeshSink, Pen } from "./sink";
import { ROLE, SHADE } from "./types";

type P3 = readonly [number, number, number];
const NOBODY: readonly number[] = [];

/**
 * The camera looks down at 30 degrees: a face turned further down than this shows itself to nobody at any turn
 * (facing + 1.25 * up > 0 is what is seen; sqrt 2 * sin + 1.25 * cos = 0).
 */
export const NEVER_SEEN = -0.76;

/** The turn of a flat polygon against a normal, in the world's axes (i, height, j): > 0 counter-clockwise. */
export function turnOf(pts: readonly P3[], n: P3): number {
  // Newell: the sum over the edges, so a corner on a straight line does no harm
  let x = 0, y = 0, z = 0;
  for (let k = 0; k < pts.length; k++) {
    const a = pts[k]!, b = pts[(k + 1) % pts.length]!;
    x += (a[2] - b[2]) * (a[1] + b[1]);
    y += (a[1] - b[1]) * (a[0] + b[0]);
    z += (a[0] - b[0]) * (a[2] + b[2]);
  }
  return x * n[0] + y * n[2] + z * n[1];
}

/** out: how far it is moved along its normal (boxes.ts coplanar). */
export function writeFace(S: MeshSink, block: Block, pen: Pen, p: FacePrim, out: number, foot: number, top: number): void {
  const k = p.pts.length, [ni, nj, nh] = p.n, ccw = turnOf(p.pts, p.n) >= 0, lit = p.ln ?? p.n;
  const len = Math.sqrt(lit[0] * lit[0] + lit[1] * lit[1] + lit[2] * lit[2]) || 1, mid = (foot + top) / 2;
  const alphas = p.alphas ?? NOBODY, a = p.a ?? 1;
  for (let side = 0; side < (p.both ? 2 : 1); side++) {
    S.room(k);
    const first = S.n, along = ccw === (side === 0);
    for (let q = 0; q < k; q++) {
      const at = along ? q : (k - q) % k, v = p.pts[at]!;
      // (seen from behind it keeps the shade of its front, as the old map had it)
      S.vertex(pen, v[0] + ni * out, v[1] + nj * out, v[2] + nh * out, lit[0] / len, lit[1] / len, lit[2] / len, p.c, alphas[at] ?? a, v[2] > mid ? ROLE.top : ROLE.foot);
    }
    S.fan(block, first, k);
  }
}

/** Corners of the profile flatter than this (cosine) are rounded. */
const SOFT = 0.6;
export function writeLathe(S: MeshSink, block: Block, pen: Pen, p: LathePrim): void {
  const seg = p.seg ?? 24, a = p.a ?? 1, P = p.profile;
  const ax = p.axis ?? [0, 0, 1], al = Math.sqrt(ax[0] * ax[0] + ax[1] * ax[1] + ax[2] * ax[2]) || 1, d: P3 = [ax[0] / al, ax[1] / al, ax[2] / al];
  // two directions across the axis; (u, v, d) right-handed in the world's axes, so the rings run counter-clockwise
  const u: P3 = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : unit(cross(d, [0, 0, 1])), v = unit(cross(d, u));
  // each stretch of the profile looks (along, out)
  const looks: [number, number][] = [];
  for (let k = 0; k + 1 < P.length; k++) {
    const dh = P[k + 1]![0] - P[k]![0], dr = P[k + 1]![1] - P[k]![1], l = Math.sqrt(dh * dh + dr * dr) || 1;
    looks.push([-dr / l, dh / l]);
  }
  const soft = (k: number, by: number): [number, number] => {
    const m = looks[k]!, o = looks[k + by];
    if (!o || m[0] * o[0] + m[1] * o[1] < SOFT) return m;
    const x = m[0] + o[0], y = m[1] + o[1], l = Math.sqrt(x * x + y * y) || 1;
    return [x / l, y / l];
  };
  const ring = (h: number, r: number, look: readonly [number, number]): number => {
    const first = S.n;
    for (let s = 0; s <= seg; s++) {
      const t = (2 * Math.PI * (s % seg)) / seg, c = Math.cos(t), q = Math.sin(t);
      const x = u[0] * c + v[0] * q, y = u[1] * c + v[1] * q, z = u[2] * c + v[2] * q;
      S.vertex(pen, p.at[0] + d[0] * h + x * r, p.at[1] + d[1] * h + y * r, p.at[2] + d[2] * h + z * r, d[0] * look[0] + x * look[1], d[1] * look[0] + y * look[1], d[2] * look[0] + z * look[1], p.c, a, ROLE.foot);
    }
    return first;
  };
  for (let k = 0; k < looks.length; k++) {
    const [h0, r0] = P[k]!, [h1, r1] = P[k + 1]!, up = soft(k, -1), down = soft(k, 1);
    if (r0 < 1e-6 && r1 < 1e-6) continue;
    if (d[2] > 0.99 && up[0] < NEVER_SEEN && down[0] < NEVER_SEEN) continue;
    S.room(2 * (seg + 1));
    const A = ring(h0, r0, up), B = ring(h1, r1, down);
    for (let s = 0; s < seg; s++) {
      if (r0 > 1e-6) S.triangle(block, A + s, A + s + 1, B + s + 1);
      if (r1 > 1e-6) S.triangle(block, A + s, B + s + 1, B + s);
    }
  }
  if (!p.cap) return;
  // the end it grows to; lying, it has two ends to see
  const ends: [number, number, number][] = [[P[P.length - 1]![0], P[P.length - 1]![1], 1]];
  if (Math.abs(d[2]) < 0.9) ends.push([P[0]![0], P[0]![1], -1]);
  for (const [h, r, s] of ends) if (r > 1e-6) disc(S, block, pen, p, p.cap, u, v, d, h, r, s, seg, a);
}
function disc(S: MeshSink, block: Block, pen: Pen, p: LathePrim, c: Rgb, u: P3, v: P3, d: P3, h: number, r: number, s: number, seg: number, a: number): void {
  // (a top is painted as it is, an end standing upright takes the light)
  const cap: Pen = Math.abs(d[2]) > 0.9 ? { ...pen, shade: SHADE.asis } : pen;
  S.room(seg);
  const first = S.n;
  for (let k = 0; k < seg; k++) {
    const t = (2 * Math.PI * k * s) / seg, co = Math.cos(t) * r, si = Math.sin(t) * r;
    S.vertex(cap, p.at[0] + d[0] * h + u[0] * co + v[0] * si, p.at[1] + d[1] * h + u[1] * co + v[1] * si, p.at[2] + d[2] * h + u[2] * co + v[2] * si, d[0] * s, d[1] * s, d[2] * s, c, a, ROLE.foot);
  }
  S.fan(block, first, seg);
}
/** In the world's axes (i, height, j), given and returned as (i, j, height). */
function cross(a: P3, b: P3): P3 {
  return [a[2] * b[1] - a[1] * b[2], a[0] * b[2] - a[2] * b[0], a[1] * b[0] - a[0] * b[1]];
}
function unit(a: P3): P3 {
  const l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}

/** Cells that turn away from one another more than this (cosine) keep an edge between them. */
const CREASE = 0.75;
/**
 * A sheet: a colour a cell, so each cell has corners of its own; their normals are the cells' round them. A bean bag
 * keeps the flat ones: its shade goes in steps, which would smear.
 * Which side is its front: the one that looks up, or away from its middle when closed; else columns run to the right
 * and rows up as seen from the front.
 */
export function writeSheet(S: MeshSink, block: Block, pen: Pen, p: SheetPrim): void {
  const { cols, rows, pos, cells } = p, C1 = cols + 1, flat = pen.shade === SHADE.bag, a = p.a ?? 1;
  const N = new Float32Array(cols * rows * 3), there = (c: number, r: number): boolean => cells[(r * cols + c) * 4 + 3]! > 0;
  const closed = isClosed(p), mid = closed ? middle(pos) : null;
  let up = 0, away = 0, total = 0;
  for (let r = 0, k = 0; r < rows; r++)
    for (let c = 0; c < cols; c++, k += 3) {
      const A = 3 * (r * C1 + c), B = A + 3, D = A + 3 * C1, E = D + 3;
      // the diagonals' cross product, in the world's axes, kept as (i, j, height)
      const e: P3 = [pos[E]! - pos[A]!, pos[E + 1]! - pos[A + 1]!, pos[E + 2]! - pos[A + 2]!], f: P3 = [pos[D]! - pos[B]!, pos[D + 1]! - pos[B + 1]!, pos[D + 2]! - pos[B + 2]!];
      const n = cross(e, f), l = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]);
      if (!there(c, r) || l < 1e-9) continue;
      up += n[2];
      total += l;
      if (mid) away += n[0] * (pos[A]! - mid[0]) + n[1] * (pos[A + 1]! - mid[1]) + n[2] * (pos[A + 2]! - mid[2]);
      N[k] = n[0] / l;
      N[k + 1] = n[1] / l;
      N[k + 2] = n[2] / l;
    }
  const front = mid ? (away < 0 ? -1 : 1) : Math.abs(up) > 0.05 * total && up < 0 ? -1 : 1;
  const colour: [number, number, number] = [0, 0, 0], own: Pen = { ...pen }, sum: [number, number, number] = [0, 0, 0];
  const corner = (c: number, r: number, dc: number, dr: number): number => {
    const k = 3 * (r * cols + c);
    let x = N[k]!, y = N[k + 1]!, z = N[k + 2]!;
    if (!flat) {
      sum[0] = sum[1] = sum[2] = 0;
      for (let q = 0; q < 4; q++) {
        let cc = c + (q & 1 ? dc : 0);
        const rr = r + (q & 2 ? dr : 0);
        if (closed) cc = (cc + cols) % cols;
        if (cc < 0 || cc >= cols || rr < 0 || rr >= rows || !there(cc, rr)) continue;
        const o = 3 * (rr * cols + cc);
        if (N[o]! * N[k]! + N[o + 1]! * N[k + 1]! + N[o + 2]! * N[k + 2]! < CREASE) continue;
        sum[0] += N[o]!;
        sum[1] += N[o + 1]!;
        sum[2] += N[o + 2]!;
      }
      const l = Math.sqrt(sum[0] * sum[0] + sum[1] * sum[1] + sum[2] * sum[2]) || 1;
      x = sum[0] / l;
      y = sum[1] / l;
      z = sum[2] / l;
    }
    const v = 3 * ((r + (dr > 0 ? 1 : 0)) * C1 + c + (dc > 0 ? 1 : 0));
    return S.vertex(own, pos[v]!, pos[v + 1]!, pos[v + 2]!, x * front, y * front, z * front, colour, a, ROLE.foot);
  };
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const k = r * cols + c;
      if (!there(c, r) || (N[3 * k] === 0 && N[3 * k + 1] === 0 && N[3 * k + 2] === 0)) continue;
      if (N[3 * k + 2]! * front < NEVER_SEEN) continue;
      colour[0] = cells[4 * k]!;
      colour[1] = cells[4 * k + 1]!;
      colour[2] = cells[4 * k + 2]!;
      if (pen.shade === SHADE.bag || pen.shade === SHADE.velvet) own.extra = cells[4 * k + 3]!;
      S.room(4);
      const w = corner(c, r, -1, -1), x = corner(c, r, 1, -1), y = corner(c, r, 1, 1), z = corner(c, r, -1, 1);
      // (at a pole two corners are one: half of the cell is no triangle)
      const same = (p1: number, q1: number): boolean => Math.abs(pos[p1]! - pos[q1]!) + Math.abs(pos[p1 + 1]! - pos[q1 + 1]!) + Math.abs(pos[p1 + 2]! - pos[q1 + 2]!) < 1e-7;
      const A = 3 * (r * C1 + c), D = A + 3 * C1;
      if (front > 0) {
        if (!same(A, A + 3)) S.triangle(block, w, x, y);
        if (!same(D, D + 3)) S.triangle(block, w, y, z);
      } else {
        if (!same(A, A + 3)) S.triangle(block, w, y, x);
        if (!same(D, D + 3)) S.triangle(block, w, z, y);
      }
    }
}
function isClosed(p: SheetPrim): boolean {
  const { pos, cols, rows } = p;
  for (let r = 0; r <= rows; r++) {
    const a = 3 * r * (cols + 1), b = a + 3 * cols;
    if (Math.abs(pos[a]! - pos[b]!) + Math.abs(pos[a + 1]! - pos[b + 1]!) + Math.abs(pos[a + 2]! - pos[b + 2]!) > 1e-5) return false;
  }
  return true;
}
function middle(pos: Float32Array): P3 {
  let x = 0, y = 0, z = 0;
  for (let k = 0; k < pos.length; k += 3) {
    x += pos[k]!;
    y += pos[k + 1]!;
    z += pos[k + 2]!;
  }
  const n = pos.length / 3;
  return [x / n, y / n, z / n];
}
