// @ts-nocheck
// The windows of the first floor's north wall, where the user marked them (in the stretches of the wall between its
// bays), for v2. Sizes in metres; the wall's face towards the rooms at y 0.11.
// Each goes from the floor to the ceiling: glass in a black frame with uprights every metre or so, a light grey cassette
// along its top and the grey roller blinds down over the glass (closed, as in the photos), a strip of it showing under
// them; all of it on the
// wall's face (decal.js: shown while the wall stands up to it, as what hangs on the walls).
import { decal } from "./decal";

const FACE = 0.11,
  SILL = 0,
  HEAD = 2.38,
  FRAME = [24, 24, 27],
  GLASS = [150, 176, 190],
  BLIND = [172, 174, 178],
  CASSETTE = [214, 216, 220];
// the stretches (x from, to) the user marked; by Grace Hopper two windows, one in the classroom (from its bay to its
// east wall, x 9.28) and one outside it in Green Space (from that wall to the next bay)
// the second floor's Work Space: between its two wall columns (x 7.15..7.55 and 12.63..13.03) and from the second to
// the room's east end (its north wall's face at y 0.11)
export const WINDOWS2 = [
  [7.65, 12.53],
  [13.13, 17.6],
];
export const WINDOWS1 = [
  [1.2, 4.6],
  [8.2, 9.15],
  [9.5, 11.6],
  [14.3, 17.5],
  [20.3, 23.6],
  [25.6, 29.6],
];

// One window from x a to b on a north wall: at(x0, x1, z0, z1, d0, d1, rgb) puts a box d0..d1 out from the wall's face
// into the room; d: how far out the glass starts (over a painted wall's skin).
export function windowParts(at, a, b, d = 0) {
  const fr = 0.05,
    n = Math.max(1, Math.round((b - a) / 1.1)),
    w = (b - a) / n;
  const A = (x0, x1, z0, z1, d0, d1, rgb) => at(x0, x1, z0, z1, d + d0, d + d1, rgb);
  A(a, b, SILL, HEAD, 0, 0.002, GLASS); // the glass
  A(a + fr, b - fr, SILL + fr + 0.12, HEAD - fr - 0.1, 0.002, 0.006, BLIND); // the blinds, down to just over the sill
  // the blinds' slats: thin lighter lines across, and the bottom bar
  for (let z = HEAD - fr - 0.2; z > SILL + fr + 0.2; z -= 0.12)
    A(a + fr, b - fr, z, z + 0.006, 0.006, 0.007, [188, 190, 194]);
  A(a + fr, b - fr, SILL + fr + 0.12, SILL + fr + 0.15, 0.006, 0.012, [128, 130, 134]);
  A(a + fr, b - fr, HEAD - fr - 0.1, HEAD - fr, 0.002, 0.05, CASSETTE); // the cassette the blinds roll into
  // the frame round it and the uprights between the panes (over the blinds)
  A(a, b, SILL, SILL + fr, 0.002, 0.04, FRAME);
  A(a, b, HEAD - fr, HEAD, 0.002, 0.04, FRAME);
  A(a, a + fr, SILL + fr, HEAD - fr, 0.002, 0.04, FRAME);
  A(b - fr, b, SILL + fr, HEAD - fr, 0.002, 0.04, FRAME);
  for (let k = 1; k < n; k++) {
    const x = a + k * w;
    A(x - 0.02, x + 0.02, SILL + fr, HEAD - fr - 0.1, 0.012, 0.03, FRAME);
  }
}

export function makeWindows(M, spans = WINDOWS1, face = FACE) {
  const T = v => v * M,
    solids = [];
  for (const [a, b] of spans) {
    const boxes = [];
    windowParts(
      (x0, x1, z0, z1, d0, d1, rgb) => boxes.push({ b: [T(x0), T(face + d0), T(x1), T(face + d1), T(z0), T(z1)], rgb }),
      a,
      b,
    );
    solids.push(decal(boxes, [0, -1], T(0.004)));
  }
  return solids;
}
