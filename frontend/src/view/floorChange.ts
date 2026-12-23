// A change of floors with the first floor staying where it is on the screen: nine points of it are looked up before and
// after, the camera starts where they do not move and glides to the new floor's fit; the frame of the floor left fades
// out over the new one meanwhile.
import { M, type Vec2 } from "../config/types";
import { LOWER_PART } from "../office/storeys";

/** ms the frame left takes to go: over a floor being built, and where one frame only fades into another */
export const LEFT_MS = 460;
export const CROSS_MS = 520;

/** a grid over the part of floor 1 seen from both: under the second it is stretched, so no two points say it all */
const AT = [0.1, 0.5, 0.9] as const;
export const MARKS = AT.length * AT.length;
/** project: a point of floor 1's floor (tiles) to CSS px, as the picture is now. out: x, y of each of the MARKS. */
export function marksOf<T extends Float32Array | Float64Array>(
  project: (i: number, j: number, out: Vec2) => void,
  out: T,
): T {
  const [x0, y0, x1, y1] = LOWER_PART[0]!,
    at: Vec2 = [0, 0];
  let k = 0;
  for (const u of AT)
    for (const v of AT) {
      project((x0 + (x1 - x0) * u) * M, (y0 + (y1 - y0) * v) * M, at);
      out[k++] = at[0];
      out[k++] = at[1];
    }
  return out;
}

/** b = s * a + (tx, ty) */
export interface Fit {
  s: number;
  tx: number;
  ty: number;
}
/** The scale and shift taking the points a nearest to b (pairs x, y; least squares, no turn). null: nothing to fit. */
export function fitOf(a: ArrayLike<number> | null, b: ArrayLike<number> | null): Fit | null {
  if (!a || !b || a.length !== b.length || a.length < 4) return null;
  const n = a.length / 2;
  let ax = 0,
    ay = 0,
    bx = 0,
    by = 0;
  for (let k = 0; k < a.length; k += 2) {
    ax += a[k]! / n;
    ay += a[k + 1]! / n;
    bx += b[k]! / n;
    by += b[k + 1]! / n;
  }
  let num = 0,
    den = 0;
  for (let k = 0; k < a.length; k += 2) {
    const dx = a[k]! - ax,
      dy = a[k + 1]! - ay;
    num += dx * (b[k]! - bx) + dy * (b[k + 1]! - by);
    den += dx * dx + dy * dy;
  }
  if (!(den > 1) || !(num > 0)) return null;
  const s = num / den;
  return { s, tx: bx - s * ax, ty: by - s * ay };
}

/** the camera, camera px and zoom */
export interface Pose {
  x: number;
  y: number;
  z: number;
}
/** Where the camera starts from: home is the new floor's fit, where it then flies to. W, H: the screen, CSS px. */
export const startPose = (fit: Fit, home: Pose, W: number, H: number): Pose => ({
  x: home.x + ((W / 2) * (fit.s - 1) + fit.tx) / home.z,
  y: home.y + ((H / 2) * (fit.s - 1) + fit.ty) / home.z,
  z: home.z / fit.s,
});

/** The alpha of the frame left, over the new ones, ms after the change. built: over a floor being built. */
export function leftAlpha(ms: number, built: boolean): number {
  const p = Math.max(0, Math.min(1, ms / (built ? LEFT_MS : CROSS_MS)));
  if (built) return 1 - p * p * (3 - 2 * p);
  const e = p < 0.5 ? 4 * p * p * p : 1 - (2 - 2 * p) ** 3 / 2;
  return 1 - Math.min(1, e * 1.15);
}
/**
 * Where the frame left lies over a floor being built: it goes with the camera (left: the camera as it was taken).
 * CSS px: x' = k * x + out.x. (Between both floors and one it stays where it is.)
 */
export function leftPlace(left: Pose, cam: Pose, W: number, H: number, out: { k: number; x: number; y: number }): void {
  out.k = cam.z / left.z;
  out.x = (W / 2) * (1 - out.k) + (left.x - cam.x) * cam.z;
  out.y = (H / 2) * (1 - out.k) + (left.y - cam.y) * cam.z;
}
