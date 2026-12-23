// For the tests of this folder: small floors, and what is asked of any mesh.
import type { Box6, FloorModel, FloorNo, Prim, Rgb, Rule, Thing, WallBox } from "../types";
import { foldTop, frontness, rise } from "../heights";
import { boxOf } from "../models/kit";
import { WALL_H } from "../storeys";
import { MODE, PANE_PART, RAISE, ROLE } from "./types";
import type { MeshBuffers, RisingBuffers } from "./types";

export const modelOf = (n: FloorNo, parts: Partial<FloorModel>): FloorModel => ({
  n, rooms: [], byId: new Map(), objects: [], seats: [], spots: [], places: [], benches: [], bySofa: null, walls: [], things: [], flats: [],
  laptops: [], leaves: [], steam: [], closed: [], signs: [], plates: [], bounds: [0, 0, 0, 0], centre: [0, 0], heightAt: () => 0, ...parts,
});
export const box = (b: Box6, c: Rgb = [200, 100, 50], more: Partial<Prim> = {}): Prim => ({ k: "box", b, c, ...more }) as Prim;
export const thing = (prims: readonly Prim[], more: Partial<Thing> = {}): Thing => {
  const b = boxOf(prims);
  return { prims, at: [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2, b[4]], box: b, grow: "thing", hops: true, layer: "both", room: null, itemId: null, casts: true, ...more };
};
export const wall = (b: readonly [number, number, number, number], more: Partial<WallBox> = {}): WallBox => ({
  b: [b[0], b[1], b[2], b[3], 0, WALL_H], c: [233, 237, 243], grain: false, n: null, n2: null, tall: false, raise: 0, cut: 0, itemId: null, ...more,
});
export const ruled = (r: Rule, more: Partial<Prim> = {}): Partial<Prim> => ({ rule: r, ...more });

export type V3 = readonly [number, number, number];
export const at = (m: MeshBuffers, v: number): V3 => [m.position[3 * v]!, m.position[3 * v + 1]!, m.position[3 * v + 2]!];
export const normalAt = (m: MeshBuffers, v: number): V3 => [m.normal[4 * v]! / 127, m.normal[4 * v + 1]! / 127, m.normal[4 * v + 2]! / 127];
/** Twice the area along the normal of a, b, c. */
export function across(a: V3, b: V3, c: V3): V3 {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as const;
  return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
}
export const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Under a tenth of a pixel: at a sheet's pole and in its creases such a triangle may lean any way. */
const SLIVER = 1e-4;
/** What can be wrong with a mesh, counted. turned: triangles whose winding is against their normals. */
export function faults(m: MeshBuffers): { notNumbers: number; outside: number; tiny: number; turned: number } {
  let notNumbers = 0, outside = 0, tiny = 0, turned = 0;
  for (const v of m.position) if (!Number.isFinite(v)) notNumbers++;
  for (let k = 0; k < m.index.length; k += 3) {
    const [p, q, r] = [m.index[k]!, m.index[k + 1]!, m.index[k + 2]!];
    if (p >= m.vertices || q >= m.vertices || r >= m.vertices) {
      outside++;
      continue;
    }
    const n = across(at(m, p), at(m, q), at(m, r));
    const area = Math.sqrt(dot(n, n)) / 2;
    if (area < 1e-10) tiny++;
    else if (area > SLIVER && dot(n, normalAt(m, p)) + dot(n, normalAt(m, q)) + dot(n, normalAt(m, r)) <= 0) turned++;
  }
  return { notNumbers, outside, tiny, turned };
}

/** A camera's turn, as the shader has it. lower: floor 1 is seen as the part under floor 2. */
export interface Turn { vc: number; vs: number; lower: boolean }
export const quarter = (k: number, lower = false): Turn => ({ vc: [1, 0, -1, 0][k]!, vs: [0, 1, 0, -1][k]!, lower });
/** types.ts MODE, done to one vertex: its height now, null: the shape is not there. What scene/solids/rule.ts does. */
export function heightNow(m: RisingBuffers, v: number, panes: Float32Array, { vc, vs, lower }: Turn): number | null {
  const y = m.position[3 * v + 1]!, foot = m.aZ[2 * v]!, top = m.aZ[2 * v + 1]!, upper = m.aLook[4 * v + 3] === ROLE.top;
  const n = [m.aWallN[4 * v]!, m.aWallN[4 * v + 1]!] as const, n2 = [m.aWallN[4 * v + 2]!, m.aWallN[4 * v + 3]!] as const;
  const [mode, part, raise, row] = [m.aRule[4 * v]!, m.aRule[4 * v + 1]!, m.aRule[4 * v + 2]!, m.aRule[4 * v + 3]!];
  const up = (a: readonly [number, number]): number => rise(a, vc, vs);
  if (mode === MODE.none) return y;
  if (mode === MODE.wall) {
    const own = n[0] || n[1] ? up(n) : top;
    const now = lower && raise === RAISE.always ? rise([-1, 0], 1, 0) : raise === RAISE.rises ? (lower ? up(n2) : own) : Math.max(own, up(n2));
    return now <= foot + 0.01 ? null : upper ? now + (y - top) : y;
  }
  if (mode === MODE.fold) {
    const now = foldTop(top, n, vc, vs);
    return now <= foot + 0.01 ? null : upper ? now + (y - top) : y;
  }
  if (mode === MODE.roof) return frontness(n, vc, vs) < 0.02 ? null : y;
  if (mode === MODE.cut) {
    const now = Math.max(up(n), up(n2));
    return foot >= now - 0.006 ? null : Math.min(y, now - 0.002);
  }
  const zMax = panes[4 * row]!, rail = panes[4 * row + 1]!, from = panes[4 * row + 2]!, now = Math.min(up(n), zMax), under = rail > 0 && now >= from ? now - rail : now;
  if (part === PANE_PART.text) return now >= top - 1e-4 ? y : null;
  const lo = part === PANE_PART.topRail ? under : foot, hi = part === PANE_PART.topRail ? now : Math.min(top, part === PANE_PART.post ? under : now);
  return hi <= lo + 1e-4 ? null : upper ? hi : lo;
}

/** A flat rectangle as it stands now: the way it looks (axis 0..2, sign), its plane, its bounds in it, colour, thing. */
interface Rect3 { key: number; plane: number; u0: number; u1: number; v0: number; v1: number; paint: string; thing: number }
/** Every quad of a mesh that lies across an axis, its heights as the turn has them. */
function rects(m: MeshBuffers, height: (v: number) => number | null): Rect3[] {
  const out: Rect3[] = [];
  for (let k = 0; k + 5 < m.index.length; k += 3) {
    const a = m.index[k]!;
    if (m.index[k + 3] !== a || m.index[k + 4] !== m.index[k + 2] || m.index[k + 1] !== a + 1 || m.index[k + 5] !== a + 3) continue;
    const n = [0, 1, 2].findIndex(x => Math.abs(m.normal[4 * a + x]!) === 127);
    const pts = [a, a + 1, a + 2, a + 3].map(v => [m.position[3 * v]!, height(v), m.position[3 * v + 2]!] as const);
    if (n < 0 || pts.some(p => p[1] === null)) continue;
    const of = (x: number): number[] => pts.map(p => p[x]!), [u, v] = [(n + 1) % 3, (n + 2) % 3], own = of(n);
    if (Math.max(...own) - Math.min(...own) > 1e-5) continue;
    const r = { u0: Math.min(...of(u)), u1: Math.max(...of(u)), v0: Math.min(...of(v)), v1: Math.max(...of(v)) };
    if (r.u1 - r.u0 < 1e-3 || r.v1 - r.v0 < 1e-3) continue;
    out.push({ ...r, key: 2 * n + (m.normal[4 * a + n]! > 0 ? 1 : 0), plane: own[0]!, paint: [...m.color.subarray(4 * a, 4 * a + 4), ...m.aLook.subarray(4 * a, 4 * a + 3)].join(), thing: m.aThing[a]! });
  }
  return out;
}
/** How much two faces in one plane have in common, tiles squared. */
export const common = ([a, b]: readonly [Rect3, Rect3]): number => (Math.min(a.u1, b.u1) - Math.max(a.u0, b.u0)) * (Math.min(a.v1, b.v1) - Math.max(a.v0, b.v0));
/** Pairs of faces of two looks that would flicker at this turn: in one plane, looking one way, over one another. */
export function flickers(still: MeshBuffers, rising: RisingBuffers, panes: Float32Array, turn: Turn): [Rect3, Rect3][] {
  const all = [...rects(still, v => still.position[3 * v + 1]!), ...rects(rising, v => heightNow(rising, v, panes, turn))].sort((a, b) => a.key - b.key || a.plane - b.plane);
  const out: [Rect3, Rect3][] = [];
  for (let i = 0; i < all.length; i++)
    for (let j = i + 1, a = all[i]!; j < all.length; j++) {
      const b = all[j]!;
      if (b.key !== a.key || b.plane - a.plane > 1.5e-4) break;
      if (a.paint !== b.paint && Math.min(a.u1, b.u1) - Math.max(a.u0, b.u0) > 2e-3 && Math.min(a.v1, b.v1) - Math.max(a.v0, b.v0) > 2e-3) out.push([a, b]);
    }
  return out;
}

/** Triangles whose other side is not there as well: what faults() calls turned is right for those that have it. */
export function lone(m: MeshBuffers): number {
  const seen = new Map<string, number>(), name = (k: number): string => [0, 1, 2].map(q => at(m, m.index[k + q]!).map(v => v.toFixed(4)).join()).sort().join(" ");
  for (let k = 0; k < m.index.length; k += 3) seen.set(name(k), (seen.get(name(k)) ?? 0) + 1);
  let n = 0;
  for (let k = 0; k < m.index.length; k += 3) {
    const c = across(at(m, m.index[k]!), at(m, m.index[k + 1]!), at(m, m.index[k + 2]!));
    if (dot(c, normalAt(m, m.index[k]!)) <= 0 && seen.get(name(k))! < 2) n++;
  }
  return n;
}
