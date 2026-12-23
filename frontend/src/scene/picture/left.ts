// The frame left behind when the picture changes at once (another floor, both floors): how much of it is still seen, and
// where the camera has it now.
export type LeftEase = "smooth" | "cubic";
/** p: 0 the change .. 1 gone. smooth: over a floor being built; cubic: one picture into another, the new one a little sooner. */
export function leftAlpha(p: number, ease: LeftEase): number {
  if (p >= 1) return 0;
  if (ease === "smooth") return 1 - p * p * (3 - 2 * p);
  const e = p < 0.5 ? 4 * p * p * p : 1 - (2 - 2 * p) ** 3 / 2;
  return 1 - Math.min(1, 1.15 * e);
}

/** the camera, camera px (view/screen.ts) */
export interface LeftCam {
  x: number;
  y: number;
  z: number;
}
/** Where the frame taken with the camera at `was` lies now: scale and shift of the screen's own coordinates (-1..1, y up). */
export function leftPlace(was: LeftCam, now: LeftCam & { W: number; H: number }, out: { x: number; y: number; z: number }): void {
  out.x = (2 * (was.x - now.x) * now.z) / now.W;
  out.y = (-2 * (was.y - now.y) * now.z) / now.H;
  out.z = now.z / was.z;
}
