// @ts-nocheck
// The hall's staircase and the reception counter under it (docs/photo_2026-11-25_22-10-13 and 22-10-17), drawn in
// code for v2's first floor, along the Lecture hall's east wall:
// - a straight flight rising from the sofa's end of the hall to the column by the door: pale stone treads and risers
//   on a sloped waist, a thick dark steel stringer on the open side with a glass balustrade and a black handrail on it;
// - like v2's walls the flight is cut at 2.6 m (the floor is shown in section), so the counter under its high end shows;
// - the counter: a front of grey marble whose low end is slanted, a marble end, a white cap; behind it a white work
//   top with an old cream CRT monitor and computer cases on it (their tops show over the front);
// - a dark steel column at the top of the flight.
// Everything is built once as flat faces in the room (tiles; heights in tiles too); a camera's turn lights each face,
// drops those turned away and paints them far to near, in a few pieces along the wall so people sort right round it.

const CUT = 2.6; // m: the section height
const COL = {
  tread: [217, 211, 202],
  riser: [196, 189, 180],
  waist: [176, 170, 164],
  stringer: [62, 60, 62],
  rail: [30, 30, 33],
  cap: [242, 241, 237],
  work: [233, 231, 226],
  crt: [231, 225, 210],
  screen: [28, 33, 38],
  caseDark: [26, 27, 30],
  steel: [56, 56, 60],
};

// a face: its points (3D), outward normal, material, and optional alpha / marble
export function face(pts, n, mat, extra = {}) {
  return { pts, n, mat, ...extra };
}
// a box as faces (no bottom)
export function boxFaces(x0, y0, x1, y1, z0, z1, mat, extra = {}) {
  return [
    face(
      [
        [x0, y0, z1],
        [x1, y0, z1],
        [x1, y1, z1],
        [x0, y1, z1],
      ],
      [0, 0, 1],
      mat,
      extra,
    ),
    face(
      [
        [x0, y0, z0],
        [x1, y0, z0],
        [x1, y0, z1],
        [x0, y0, z1],
      ],
      [0, -1, 0],
      mat,
      extra,
    ),
    face(
      [
        [x1, y0, z0],
        [x1, y1, z0],
        [x1, y1, z1],
        [x1, y0, z1],
      ],
      [1, 0, 0],
      mat,
      extra,
    ),
    face(
      [
        [x1, y1, z0],
        [x0, y1, z0],
        [x0, y1, z1],
        [x1, y1, z1],
      ],
      [0, 1, 0],
      mat,
      extra,
    ),
    face(
      [
        [x0, y1, z0],
        [x0, y0, z0],
        [x0, y0, z1],
        [x0, y1, z1],
      ],
      [-1, 0, 0],
      mat,
      extra,
    ),
  ];
}
// a polygon in the (y, z) plane pushed out from x0 to x1 (the counter's front with its slanted end)
function prismX(poly, x0, x1, mat, extra = {}) {
  const out = [
    face(
      poly.map(([y, z]) => [x1, y, z]),
      [1, 0, 0],
      mat,
      extra,
    ),
    face(poly.map(([y, z]) => [x0, y, z]).reverse(), [-1, 0, 0], mat, extra),
  ];
  for (let k = 0; k < poly.length; k++) {
    const [ya, za] = poly[k],
      [yb, zb] = poly[(k + 1) % poly.length],
      dy = yb - ya,
      dz = zb - za,
      l = Math.hypot(dy, dz) || 1;
    // the outward normal of an edge of a polygon listed counter-clockwise in (y, z): (dz, -dy)
    out.push(
      face(
        [
          [x0, ya, za],
          [x1, ya, za],
          [x1, yb, zb],
          [x0, yb, zb],
        ],
        [0, dz / l, -dy / l],
        mat,
        extra,
      ),
    );
  }
  return out;
}

// wall: the wall's face (tile i), top / bottom: where the flight ends at the top and starts at the bottom (tile j,
// top < bottom), width in metres. M: tiles per metre. fit: the counter under the flight drawn shorter along it (a
// shorter flight: its things closer together so they stay under the steps). section: the height it is cut at (m;
// over the top of the flight and its balustrade: drawn whole).
export function makeStairs(
  { wall = 26.36, top = 19.6, run = 5.3, width = 1.1, rise = 3.3, steps = 18, fit = 1, section = CUT } = {},
  M,
) {
  const T = v => v * M,
    i0 = wall,
    i1 = wall + T(width),
    bottom = top + T(run),
    cut = T(section);
  const H = j => (T(rise) * (bottom - j)) / (bottom - top); // the nosing line's height over the floor at j
  const waist = T(0.32);
  const stairFaces = [],
    frontFaces = [],
    capFaces = [],
    endFaces = [],
    deskFaces = [];
  const clampZ = z => Math.min(z, cut);
  // the steps, from the bottom up; each step's tread, riser, the waist under it and the stringer and glass beside it
  const go = (bottom - top) / steps,
    up = T(rise) / steps;
  for (let k = 0; k < steps; k++) {
    const jf = bottom - k * go,
      jb = jf - go,
      z0 = k * up,
      z1 = (k + 1) * up; // the riser at jf, the tread to jb
    if (z0 >= cut) break; // above the section: not drawn (the counter under it shows)
    const segment = [],
      last = z1 > cut;
    if (z1 <= cut) {
      segment.push(
        face(
          [
            [i0, jf, z1],
            [i1, jf, z1],
            [i1, jb, z1],
            [i0, jb, z1],
          ],
          [0, 0, 1],
          "tread",
        ),
      );
      segment.push(
        face(
          [
            [i0, jf, z0],
            [i1, jf, z0],
            [i1, jf, z1],
            [i0, jf, z1],
          ],
          [0, 1, 0],
          "riser",
        ),
      );
    } else {
      // the section: this step cut at the cut height, a dark face over its whole width
      segment.push(
        face(
          [
            [i0, jf, z0],
            [i1, jf, z0],
            [i1, jf, cut],
            [i0, jf, cut],
          ],
          [0, 1, 0],
          "riser",
        ),
      );
      segment.push(
        face(
          [
            [i0, jf, cut],
            [i1 + T(0.04), jf, cut],
            [i1 + T(0.04), jb, cut],
            [i0, jb, cut],
          ],
          [0, 0, 1],
          "stringer",
        ),
      );
      segment.push(
        face(
          [
            [i1 + T(0.04), jb, Math.max(0, H(jb) - waist)],
            [i0, jb, Math.max(0, H(jb) - waist)],
            [i0, jb, cut],
            [i1 + T(0.04), jb, cut],
          ],
          [0, -1, 0],
          "stringer",
        ),
      );
    }
    // the sloped waist underneath (between this step's front and back, following the nosing line)
    const ua = Math.max(0, H(jf) - waist),
      ub = H(jb) - waist;
    if (ub > 0.001)
      segment.push(
        face(
          [
            [i1, jf, ua],
            [i0, jf, ua],
            [i0, jb, clampZ(ub)],
            [i1, jb, clampZ(ub)],
          ],
          [0, -0.45, -1],
          "waist",
        ),
      );
    // the stringer on the open side: a dark plate from under the waist to a little over the nosings
    const s0a = Math.max(0, H(jf) - waist - T(0.06)),
      s0b = Math.max(0, H(jb) - waist - T(0.06)),
      s1a = clampZ(H(jf) + T(0.1)),
      s1b = clampZ(H(jb) + T(0.1));
    if (s0a < cut) {
      segment.push(
        face(
          [
            [i1 + T(0.04), jf, s0a],
            [i1 + T(0.04), jb, Math.min(s0b, cut)],
            [i1 + T(0.04), jb, s1b],
            [i1 + T(0.04), jf, s1a],
          ],
          [1, 0, 0],
          "stringer",
        ),
      );
      segment.push(
        face(
          [
            [i1, jf, s1a],
            [i1 + T(0.04), jf, s1a],
            [i1 + T(0.04), jb, s1b],
            [i1, jb, s1b],
          ],
          [0, 0.45, 1],
          "stringer",
        ),
      );
      segment.push(
        face(
          [
            [i1, jf, s0a],
            [i1 + T(0.04), jf, s0a],
            [i1 + T(0.04), jb, Math.min(s0b, cut)],
            [i1, jb, Math.min(s0b, cut)],
          ],
          [0, -0.45, -1],
          "stringer",
        ),
      );
    }
    // the stringer against the wall: closes the side the low wall does not hide
    if (s0a < cut)
      segment.push(
        face(
          [
            [i0 - T(0.03), jb, Math.min(s0b, cut)],
            [i0 - T(0.03), jf, s0a],
            [i0 - T(0.03), jf, s1a],
            [i0 - T(0.03), jb, s1b],
          ],
          [-1, 0, 0],
          "stringer",
        ),
      );
    // the glass and the handrail on top of the stringer
    const g0a = s1a,
      g0b = s1b,
      g1a = clampZ(H(jf) + T(0.95)),
      g1b = clampZ(H(jb) + T(0.95));
    if (g1a > g0a + 0.01 || g1b > g0b + 0.01) {
      const gi = i1 + T(0.02);
      segment.push(
        face(
          [
            [gi, jf, g0a],
            [gi, jb, g0b],
            [gi, jb, g1b],
            [gi, jf, g1a],
          ],
          [1, 0, 0],
          "glass",
          { alpha: 0.22, edge: true },
        ),
      );
      if (H(jf) + T(1.0) <= cut)
        segment.push(
          face(
            [
              [gi - T(0.025), jf, g1a],
              [gi + T(0.025), jf, g1a],
              [gi + T(0.025), jb, g1b],
              [gi - T(0.025), jb, g1b],
            ],
            [0, 0.45, 1],
            "rail",
          ),
        );
      if (H(jf) + T(1.0) <= cut)
        segment.push(
          face(
            [
              [gi + T(0.025), jf, g1a - T(0.05)],
              [gi + T(0.025), jb, g1b - T(0.05)],
              [gi + T(0.025), jb, g1b],
              [gi + T(0.025), jf, g1a],
            ],
            [1, 0, 0],
            "rail",
          ),
        );
    }
    stairFaces.push({ j0: jb, j1: jf, under: Math.max(0, H(jf) - waist), faces: segment });
    if (last) break;
  }

  // the counter under the high end: its front stands 0.82 m out from the wall, 1.05 m high, the low end slanted
  const fx0 = wall + T(0.82),
    fx1 = fx0 + T(0.045),
    hTop = T(1.05);
  const jA = top + T(0.15),
    jB = jA + T(2.0 * fit),
    jC = jB + T(0.9 * fit); // the high end, the slant's top and its foot
  const marble = { marble: true };
  // (in four whole parts apart from one another, the front, its cap, the end panel and what is inside, so that the
  // scene's order puts them right at every turn: as one mesh its faces sorted by their middles let the big marble front
  // fall behind the things inside it)
  frontFaces.push(
    ...prismX(
      [
        [jA, 0],
        [jC, 0],
        [jB, hTop],
        [jA, hTop],
      ],
      fx0,
      fx1,
      "marble",
      marble,
    ),
  ); // counter-clockwise in (j, z)
  endFaces.push(...boxFaces(wall, jA - T(0.045), fx0, jA, 0, hTop, "marble", marble)); // the end panel
  capFaces.push(...boxFaces(fx0 - T(0.03), jA - T(0.05), fx1 + T(0.02), jB, hTop, hTop + T(0.035), "cap"));
  deskFaces.push(...boxFaces(wall, jA, fx0 - T(0.035), jB - T(0.1), T(0.72), T(0.75), "work", { bias: -1e6 })); // the work top (first: all stands on it)
  // an old CRT monitor (screen to the wall), a cream computer case and a black one
  const crt = [wall + T(0.3), jA + T(0.9 * fit), wall + T(0.68), jA + T(0.9 * fit + 0.4)];
  deskFaces.push(...boxFaces(crt[0], crt[1], crt[2], crt[3], T(0.75), T(1.14), "crt"));
  deskFaces.push(
    face(
      [
        [crt[0] - 0.01, crt[3] - T(0.05), T(0.8)],
        [crt[0] - 0.01, crt[1] + T(0.05), T(0.8)],
        [crt[0] - 0.01, crt[1] + T(0.05), T(1.09)],
        [crt[0] - 0.01, crt[3] - T(0.05), T(1.09)],
      ],
      [-1, 0, 0],
      "screen",
    ),
  );
  deskFaces.push(
    ...boxFaces(wall + T(0.42), jA + T(1.42 * fit), wall + T(0.78), jA + T(1.42 * fit + 0.2), T(0.75), T(1.17), "crt"),
  );
  deskFaces.push(
    ...boxFaces(
      wall + T(0.08),
      jA + T(1.7 * fit),
      wall + T(0.5),
      jA + T(1.7 * fit + 0.22),
      T(0.75),
      T(1.03),
      "caseDark",
    ),
  );
  // the column at the top of the flight
  const colTop = Math.min(cut, T(rise)),
    column = boxFaces(i1 - T(0.02), top - T(0.02), i1 + T(0.12), top + T(0.12), 0, colTop, "steel");

  // pieces: the flight in parts of about four steps, the counter, the column (each a solid; app.js marks them further:
  // flight, under, lowerOnly)
  /** @type {any[]} */
  const pieces = [];
  for (let k = 0; k < stairFaces.length; k += 4) {
    const part = stairFaces.slice(k, k + 4),
      faces = part.flatMap(p => p.faces);
    const j0 = Math.min(...part.map(p => p.j0)),
      j1 = Math.max(...part.map(p => p.j1));
    // (its lowest point is the underside at its bottom step: over the counter the flight is wholly above it)
    // (the open side by itself: the stringer, the glass and the handrail on it. Somebody walking the flight is on its
    // steps and behind its glass, or in front of it, by where the camera stands)
    const side = faces.filter(f => f.pts.every(p => p[0] >= i1 - 1e-9)),
      steps = faces.filter(f => !side.includes(f));
    const lo = Math.min(...part.map(p => p.under)),
      hi = Math.min(cut, H(j0) + T(1));
    pieces.push({ kind: "mesh", faces: steps, fp: [i0 - T(0.03), i1, j0, j1, lo, hi] });
    if (side.length)
      pieces.push({
        kind: "mesh",
        side: true,
        faces: side,
        fp: [i1, i1 + T(0.06), j0, j1, Math.max(0, lo - T(0.06)), hi],
      });
  }
  const flight = pieces.length; // (the flight's own pieces come first)
  pieces.push(
    { kind: "mesh", faces: deskFaces, fp: [wall, fx0 - T(0.035), jA, jB - T(0.1), T(0.72), T(1.17)] },
    { kind: "mesh", faces: frontFaces, fp: [fx0, fx1, jA, jC, 0, hTop] },
    { kind: "mesh", faces: endFaces, fp: [wall, fx0, jA - T(0.045), jA, 0, hTop] },
    { kind: "mesh", faces: capFaces, fp: [fx0 - T(0.03), fx1 + T(0.02), jA - T(0.05), jB, hTop, hTop + T(0.035)] },
  );
  pieces.push({
    kind: "mesh",
    column: true,
    faces: column,
    fp: [i1 - T(0.02), i1 + T(0.12), top - T(0.02), top + T(0.12), 0, colTop],
  });
  const blockers = [
    { ci: (i0 + i1 + T(0.06)) / 2, cj: (top + bottom) / 2, L: i1 + T(0.06) - i0, D: bottom - top + T(0.1) },
  ];
  return { pieces, flight, blockers, area: [i0 - 1.2, top - 1.2, i1 + 2.2, bottom + 0.6] };
}

// The flight from the second floor down to the first, as v2 shows it from the second floor: its top at the opening's
// north edge (j `top`, floor level), going down to the south across the opening (x0..x1, metres): the pale stone treads
// and risers, a dark steel stringer on each side (a little over the nosings, deep under them) with the glass balustrade
// and the black handrail on it, shown down to `deep`
// metres under the floor, where it is cut (a dark section, as the flight up on the first floor is cut at 2.6 m).
/** @param {{ x0?: number, x1?: number, top?: number, run?: number, rise?: number, steps?: number, deep?: number }} [flight]  @param {number} [M] */
export function makeStairsDown({ x0, x1, top, run, rise = 3.3, steps = 18, deep = 2.2 } = {}, M) {
  const T = v => v * M,
    i0 = T(x0),
    i1 = T(x1),
    j0 = T(top),
    go = T(run) / steps,
    up = T(rise) / steps,
    cut = -T(deep),
    sw = T(0.04);
  const N = j => (-(j - j0) / go) * up; // the nosing line's height at j (0 at the top)
  const stairFaces = [];
  for (let k = 0; k < steps; k++) {
    const jb = j0 + k * go,
      jf = jb + go,
      zt = -k * up,
      zb = -(k + 1) * up; // the riser at jb (facing north), the tread to jf
    if (zt <= cut) break;
    const seg = [],
      last = zb <= cut;
    if (!last) {
      seg.push(
        face(
          [
            [i0, jb, zb],
            [i1, jb, zb],
            [i1, jf, zb],
            [i0, jf, zb],
          ],
          [0, 0, 1],
          "tread",
        ),
      );
      seg.push(
        face(
          [
            [i0, jb, zt],
            [i1, jb, zt],
            [i1, jb, zb],
            [i0, jb, zb],
          ],
          [0, -1, 0],
          "riser",
        ),
      );
      // (its back, seen from the south between the treads going down)
      seg.push(
        face(
          [
            [i1, jb, zt],
            [i0, jb, zt],
            [i0, jb, zb],
            [i1, jb, zb],
          ],
          [0, 1, 0],
          "waist",
        ),
      );
    } else {
      // the section: the flight cut through at `deep`, a dark face across it
      seg.push(
        face(
          [
            [i0, jb, zt],
            [i1, jb, zt],
            [i1, jb, cut],
            [i0, jb, cut],
          ],
          [0, -1, 0],
          "riser",
        ),
      );
      seg.push(
        face(
          [
            [i0 - sw, jb, cut],
            [i1 + sw, jb, cut],
            [i1 + sw, jf, cut],
            [i0 - sw, jf, cut],
          ],
          [0, 0, -1],
          "stringer",
        ),
      );
    }
    // the stringers: a plate each side from the cut up to a little over the nosings, its top following them
    const ja = jb,
      jz = last ? jb : jf,
      ta = Math.min(T(0.1), N(ja) + T(0.1)),
      tz = N(jz) + T(0.1);
    for (const [a, b, nx] of [
      [i0 - sw, i0, -1],
      [i1, i1 + sw, 1],
    ]) {
      const out = nx < 0 ? a : b,
        inn = nx < 0 ? b : a;
      seg.push(
        face(
          [
            [out, ja, cut],
            [out, jz, cut],
            [out, jz, tz],
            [out, ja, ta],
          ],
          [nx, 0, 0],
          "stringer",
        ),
      );
      seg.push(
        face(
          [
            [a, ja, ta],
            [b, ja, ta],
            [b, jz, tz],
            [a, jz, tz],
          ],
          [0, -0.55, 1],
          "stringer",
        ),
      );
      // (its face to the steps shows over the treads)
      seg.push(
        face(
          [
            [inn, ja, Math.max(cut, N(ja) - up)],
            [inn, jz, Math.max(cut, N(jz) - up)],
            [inn, jz, tz],
            [inn, ja, ta],
          ],
          [-nx, 0, 0],
          "stringer",
        ),
      );
    }
    // the glass balustrade on each stringer and the black handrail on it, following the flight down (as on the first floor)
    const ga = ta + T(0.85),
      gz = tz + T(0.85);
    for (const gi of [i0 - sw / 2, i1 + sw / 2]) {
      seg.push(
        face(
          [
            [gi, ja, ta],
            [gi, jz, tz],
            [gi, jz, gz],
            [gi, ja, ga],
          ],
          [gi < i0 ? -1 : 1, 0, 0],
          "glass",
          { alpha: 0.22, edge: true },
        ),
      );
      seg.push(
        face(
          [
            [gi - T(0.025), ja, ga],
            [gi + T(0.025), ja, ga],
            [gi + T(0.025), jz, gz],
            [gi - T(0.025), jz, gz],
          ],
          [0, -0.55, 1],
          "rail",
        ),
      );
      const o = gi < i0 ? gi - T(0.025) : gi + T(0.025);
      seg.push(
        face(
          [
            [o, ja, ga - T(0.05)],
            [o, jz, gz - T(0.05)],
            [o, jz, gz],
            [o, ja, ga],
          ],
          [gi < i0 ? -1 : 1, 0, 0],
          "rail",
        ),
      );
    }
    stairFaces.push({ j0: jb, j1: jz, under: cut, top: ga, faces: seg });
    if (last) break;
  }
  /** @type {any[]} */
  const pieces = [];
  for (let k = 0; k < stairFaces.length; k += 3) {
    const part = stairFaces.slice(k, k + 3),
      faces = part.flatMap(p => p.faces);
    pieces.push({
      kind: "mesh",
      faces,
      fp: [
        i0 - sw,
        i1 + sw,
        Math.min(...part.map(p => p.j0)),
        Math.max(...part.map(p => p.j1)),
        cut,
        Math.max(...part.map(p => p.top)),
      ],
    });
  }
  const end = stairFaces.length ? stairFaces[stairFaces.length - 1].j1 : j0;
  return { pieces, blockers: [{ ci: (i0 + i1) / 2, cj: (j0 + end) / 2, L: i1 - i0 + 2 * sw, D: end - j0 }] };
}

// ---------- drawing ----------
let marblePattern = null;
function marble(ctx) {
  if (marblePattern) return marblePattern;
  const c = document.createElement("canvas");
  c.width = c.height = 160;
  const g = c.getContext("2d");
  g.fillStyle = "#cfd0ce";
  g.fillRect(0, 0, 160, 160);
  let s = 4111;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // soft clouds, then grey veins and speckles, as in the photo's pale grey stone
  for (let k = 0; k < 70; k++) {
    const x = r() * 160,
      y = r() * 160,
      rad = 6 + r() * 22,
      gr = g.createRadialGradient(x, y, 0, x, y, rad);
    const tone = r() < 0.5 ? "150,152,150" : "232,232,230";
    gr.addColorStop(0, `rgba(${tone},${0.18 + r() * 0.2})`);
    gr.addColorStop(1, `rgba(${tone},0)`);
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  g.lineCap = "round";
  for (let k = 0; k < 9; k++) {
    let x = r() * 160,
      y = r() * 160;
    g.beginPath();
    g.moveTo(x, y);
    for (let n = 0; n < 6; n++) {
      x += (r() - 0.5) * 50;
      y += (r() - 0.3) * 30;
      g.lineTo(x, y);
    }
    g.strokeStyle = `rgba(120,122,122,${0.25 + r() * 0.3})`;
    g.lineWidth = 0.6 + r() * 1.4;
    g.stroke();
  }
  for (let k = 0; k < 500; k++) {
    g.fillStyle = `rgba(110,112,112,${r() * 0.35})`;
    g.fillRect(r() * 160, r() * 160, 1 + r() * 1.5, 1 + r());
  }
  marblePattern = ctx.createPattern(c, "repeat");
  marblePattern.setTransform(new DOMMatrix([0.3, 0, 0, 0.3, 0, 0]));
  return marblePattern;
}
// (the colours of a turning camera's frames, kept: the shading in steps of 1/1024, too fine to see)
const rgbKept = new Map();
const rgbOf = (c, k, add = 0) => {
  const kq = Math.round(k * 1024),
    key = (((kq * 256 + (c[0] | 0)) * 256 + (c[1] | 0)) * 256 + (c[2] | 0)) * 1024 + Math.round(add) + 512;
  let v = rgbKept.get(key);
  if (v === undefined) {
    v = rgb(c, kq / 1024, add);
    if (rgbKept.size > 100000) rgbKept.clear();
    rgbKept.set(key, v);
  }
  return v;
};
const rgb = ([r, g, b], k, add = 0) =>
  `rgb(${Math.max(0, Math.min(255, Math.round(r * k + add)))},${Math.max(0, Math.min(255, Math.round(g * k + add)))},${Math.max(0, Math.min(255, Math.round(b * k + add)))})`;

// A whole object made of boxes (a desk with what stands on it, a rack of laptops, a bookcase with its books, a coat
// rack): one shape in the scene's order, its boxes painted inside it far to near, exactly at every angle of the camera.
// piece.boxes: [{ b: [x0, y0, x1, y1, z0, z1] (tiles), rgb, edge?, add?, grain? }]; the boxes must not cut into one another
// (a box with `rider`, a shape drawn in code with build(V): a plant in a pot that is part of the piece; it takes the
// box's place in the piece's order and is drawn there in place of the box's faces, so what stands in front of it on
// the same table hides it and what stands behind it does not)
// (touching is fine). Two boxes apart are always apart along x, y or z; along that axis the one on the camera's side
// is in front (any such axis gives the same answer whenever the two overlap on screen), so the pairs that overlap on
// screen are put in order and the order is made from them (a topological sort, the farthest first among the ready).
export function boxMesh(boxes) {
  const fp = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
  for (const { b } of boxes) {
    fp[0] = Math.min(fp[0], b[0]);
    fp[1] = Math.max(fp[1], b[2]);
    fp[2] = Math.min(fp[2], b[1]);
    fp[3] = Math.max(fp[3], b[3]);
    fp[4] = Math.min(fp[4], b[4]);
    fp[5] = Math.max(fp[5], b[5]);
  }
  return { kind: "mesh", boxes, fp };
}
const SIDES = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
]; // the faces of a box: y0, x1, y1, x0
// The faces of a piece's boxes that lie flat against another box of it, wholly covered (the top of a leg under the
// top, a book under the next in a stack, a shelf's end against the side): never seen from anywhere, left out. Worked
// out once per piece: hid[k * 5 + s], s the side (as SIDES) or 4 the top.
function hiddenFaces(piece) {
  if (piece.hid) return piece.hid;
  const B = piece.boxes.map(x => x.b),
    R = piece.boxes.map(x => !!x.rider),
    n = B.length,
    hid = new Uint8Array(n * 5),
    e = 1e-6;
  const near = (a, b) => Math.abs(a - b) < e;
  const covers = (lo0, hi0, lo1, hi1, LO0, HI0, LO1, HI1) =>
    LO0 <= lo0 + e && HI0 >= hi0 - e && LO1 <= lo1 + e && HI1 >= hi1 - e;
  if (n > 1 && n < 3000)
    for (let i = 0; i < n; i++) {
      if (R[i]) continue; // (a rider is no box: it has no faces, and covers none)
      const [x0, y0, x1, y1, z0, z1] = B[i];
      for (let j = 0; j < n; j++) {
        if (i === j || R[j]) continue;
        const [X0, Y0, X1, Y1, Z0, Z1] = B[j];
        if (near(Z0, z1) && covers(x0, x1, y0, y1, X0, X1, Y0, Y1)) hid[i * 5 + 4] = 1;
        if (near(Y1, y0) && covers(x0, x1, z0, z1, X0, X1, Z0, Z1)) hid[i * 5 + 0] = 1;
        if (near(X0, x1) && covers(y0, y1, z0, z1, Y0, Y1, Z0, Z1)) hid[i * 5 + 1] = 1;
        if (near(Y0, y1) && covers(x0, x1, z0, z1, X0, X1, Z0, Z1)) hid[i * 5 + 2] = 1;
        if (near(X1, x0) && covers(y0, y1, z0, z1, Y0, Y1, Z0, Z1)) hid[i * 5 + 3] = 1;
      }
    }
  return (piece.hid = hid);
}
function boxesShape(piece, V) {
  const { px, depth, VC, VS, PX, ZPX } = V,
    K = PX / ZPX;
  const LU = 0.45,
    LV = -0.55,
    LZ = 1.0,
    LN = Math.hypot(LU, LV, LZ);
  const DX = VC + VS,
    DY = VC - VS,
    e = 1e-4; // how fast the depth grows along x and y now
  const show = SIDES.map(([nx, ny]) => nx * VC - ny * VS + (nx * VS + ny * VC) > 1e-9);
  const light = SIDES.map(([nx, ny]) => {
    const nu = nx * VC - ny * VS,
      nv = nx * VS + ny * VC;
    return 0.55 + 0.55 * Math.max(0, (nu * LU + nv * LV) / LN);
  });
  const topLight = 0.55 + 0.55 * Math.max(0, LZ / LN);
  // each box's corners on screen, once (its four at the foot, its four at the top); while the camera turns (V.lod) a
  // box smaller on screen than about a pixel is left out: too small to see, the turn's frames are made faster so
  const lod = V.lod || 0,
    all = piece.boxes,
    list = [],
    corners = [],
    bb = [Infinity, Infinity, -Infinity, -Infinity];
  // While the camera turns, the view of the whole piece is one straight (affine) map of x, y, z: each face of a box is
  // a rectangle in its own plane, drawn through that map (no outline made afresh for it in every frame); the map is read
  // off px at the piece's middle, and checked at its corners (the first floor seen from the second is spread unevenly)
  /** @type {any} */
  let J = null;
  if (lod) {
    const f = piece.fp,
      cx = (f[0] + f[1]) / 2,
      cy = (f[2] + f[3]) / 2,
      h = 0.5,
      o = px(cx, cy, 0),
      ex = px(cx + h, cy, 0),
      ey = px(cx, cy + h, 0),
      ez = px(cx, cy, h);
    J = {
      cx,
      cy,
      o,
      x: [(ex[0] - o[0]) / h, (ex[1] - o[1]) / h],
      y: [(ey[0] - o[0]) / h, (ey[1] - o[1]) / h],
      z: [(ez[0] - o[0]) / h, (ez[1] - o[1]) / h],
    };
    const at = (x, y, z) => [
      o[0] + J.x[0] * (x - cx) + J.y[0] * (y - cy) + J.z[0] * z,
      o[1] + J.x[1] * (x - cx) + J.y[1] * (y - cy) + J.z[1] * z,
    ];
    for (const [x, y, z] of [
      [f[0], f[2], f[4]],
      [f[1], f[3], f[5]],
      [f[0], f[3], f[5]],
      [f[1], f[2], f[4]],
    ]) {
      const a = at(x, y, z),
        b = px(x, y, z);
      if (Math.abs(a[0] - b[0]) > 0.05 || Math.abs(a[1] - b[1]) > 0.05) {
        J = null;
        break;
      }
    }
    if (J) J.at = at;
  }
  const P = J ? J.at : px;
  const hid = hiddenFaces(piece),
    idx = [];
  // A box shows on screen as a six-sided outline with its sides along the screen directions of x, y and z (the same
  // for every box): two outlines overlap only if their spans across those three directions all overlap. Only such pairs
  // are put in order (two boxes merely near each other, compared along an axis that does not part them on screen, gave
  // orders that went round in rings: a shelf board came over the laptops on one half of a tier only).
  const ex = [(VC - VS) * PX, ((VC + VS) * PX) / 2],
    ey = [(-VS - VC) * PX, ((VC - VS) * PX) / 2];
  const NS = [
    [-ex[1], ex[0]],
    [-ey[1], ey[0]],
    [1, 0],
  ].map(([u, v]) => {
    const l = Math.hypot(u, v) || 1;
    return [u / l, v / l];
  });
  // each box's reach on screen (SB: x0, y0, x1, y1) and its spans across those directions (SP: lo, hi of each)
  const SB = new Float64Array(all.length * 4),
    SP = new Float64Array(all.length * 6);
  if (J) {
    // While the camera turns the map is straight (affine): a box's reach along any direction on screen is the sum of
    // its reaches along x, y and z, read off its sides with no corners made; the corners only for a grained box, whose
    // faces are drawn as outlines
    const { x: jx, y: jy, z: jz, o, cx, cy } = J,
      // the screen's x, y and the three directions, each as base + a·x + b·y + c·z
      L = [[1, 0], [0, 1], ...NS].map(([u, v]) => [
        u * o[0] + v * o[1],
        u * jx[0] + v * jx[1],
        u * jy[0] + v * jy[1],
        u * jz[0] + v * jz[1],
      ]);
    const reach = new Float64Array(10);
    for (let bi = 0; bi < all.length; bi++) {
      const box = all[bi],
        b = box.b,
        X0 = b[0] - cx,
        X1 = b[2] - cx,
        Y0 = b[1] - cy,
        Y1 = b[3] - cy,
        Z0 = b[4],
        Z1 = b[5];
      for (let k = 0; k < 5; k++) {
        const [base, a, c, d] = L[k],
          ax0 = a * X0,
          ax1 = a * X1,
          cy0 = c * Y0,
          cy1 = c * Y1,
          dz0 = d * Z0,
          dz1 = d * Z1;
        reach[2 * k] = base + (ax0 < ax1 ? ax0 : ax1) + (cy0 < cy1 ? cy0 : cy1) + (dz0 < dz1 ? dz0 : dz1);
        reach[2 * k + 1] = base + (ax0 > ax1 ? ax0 : ax1) + (cy0 > cy1 ? cy0 : cy1) + (dz0 > dz1 ? dz0 : dz1);
      }
      const r0 = reach[0],
        r2 = reach[1],
        r1 = reach[2],
        r3 = reach[3];
      if (lod && r2 - r0 < lod && r3 - r1 < lod) continue;
      const n = list.length;
      SB[n * 4] = r0;
      SB[n * 4 + 1] = r1;
      SB[n * 4 + 2] = r2;
      SB[n * 4 + 3] = r3;
      for (let k = 0; k < 6; k++) SP[n * 6 + k] = reach[4 + k];
      list.push(box);
      if (box.grain && V.grain) {
        const [x0, y0, x1, y1, z0, z1] = b;
        corners.push([
          P(x0, y0, z0),
          P(x1, y0, z0),
          P(x1, y1, z0),
          P(x0, y1, z0),
          P(x0, y0, z1),
          P(x1, y0, z1),
          P(x1, y1, z1),
          P(x0, y1, z1),
        ]);
      } else corners.push(null);
      idx.push(bi * 5);
      if (r0 < bb[0]) bb[0] = r0;
      if (r1 < bb[1]) bb[1] = r1;
      if (r2 > bb[2]) bb[2] = r2;
      if (r3 > bb[3]) bb[3] = r3;
    }
  } else
    for (let bi = 0; bi < all.length; bi++) {
      const box = all[bi];
      const [x0, y0, x1, y1, z0, z1] = box.b;
      const cs = [
        P(x0, y0, z0),
        P(x1, y0, z0),
        P(x1, y1, z0),
        P(x0, y1, z0),
        P(x0, y0, z1),
        P(x1, y0, z1),
        P(x1, y1, z1),
        P(x0, y1, z1),
      ];
      let r0 = Infinity,
        r1 = Infinity,
        r2 = -Infinity,
        r3 = -Infinity;
      for (let k = 0; k < 8; k++) {
        const p = cs[k];
        if (p[0] < r0) r0 = p[0];
        if (p[1] < r1) r1 = p[1];
        if (p[0] > r2) r2 = p[0];
        if (p[1] > r3) r3 = p[1];
      }
      if (lod && r2 - r0 < lod && r3 - r1 < lod) continue;
      const m = list.length;
      SB[m * 4] = r0;
      SB[m * 4 + 1] = r1;
      SB[m * 4 + 2] = r2;
      SB[m * 4 + 3] = r3;
      for (let k = 0; k < 3; k++) {
        let lo = Infinity,
          hi = -Infinity;
        for (const [sx, sy] of cs) {
          const dd = sx * NS[k][0] + sy * NS[k][1];
          if (dd < lo) lo = dd;
          if (dd > hi) hi = dd;
        }
        SP[m * 6 + 2 * k] = lo;
        SP[m * 6 + 2 * k + 1] = hi;
      }
      list.push(box);
      corners.push(cs);
      idx.push(bi * 5);
      if (r0 < bb[0]) bb[0] = r0;
      if (r1 < bb[1]) bb[1] = r1;
      if (r2 > bb[2]) bb[2] = r2;
      if (r3 > bb[3]) bb[3] = r3;
    }
  const n = list.length,
    topK = topLight * 0.98;
  const items = list.map(({ b, rgb: c, edge, add = 0, grain, lap, rider }, k) => {
    const cs = corners[k],
      parts = [],
      h5 = idx[k];
    if (rider) {
      // (its own drawing, the canvas left as it was for the faces after it)
      const sh = rider.build(V),
        own = sh.parts.map(p =>
          p.draw
            ? {
                draw: g => {
                  g.save();
                  p.draw(g);
                  g.restore();
                },
              }
            : p,
        );
      if (sh.bb[0] < bb[0]) bb[0] = sh.bb[0];
      if (sh.bb[1] < bb[1]) bb[1] = sh.bb[1];
      if (sh.bb[2] > bb[2]) bb[2] = sh.bb[2];
      if (sh.bb[3] > bb[3]) bb[3] = sh.bb[3];
      return { b, parts: own, rider: true, d: depth((b[0] + b[2]) / 2, (b[1] + b[3]) / 2) + (K * (b[4] + b[5])) / 2 };
    }
    if (J) return { b, parts: null, d: depth((b[0] + b[2]) / 2, (b[1] + b[3]) / 2) + (K * (b[4] + b[5])) / 2 };
    for (let s = 0; s < 4; s++) {
      if (!show[s] || hid[h5 + s]) continue;
      const q = (s + 1) % 4,
        a = cs[s],
        bq = cs[q],
        c1 = cs[q + 4],
        c0 = cs[s + 4],
        path = new Path2D();
      path.moveTo(a[0], a[1]);
      path.lineTo(bq[0], bq[1]);
      path.lineTo(c1[0], c1[1]);
      path.lineTo(c0[0], c0[1]);
      path.closePath();
      const f = rgbOf(c, light[s], add);
      parts.push({ path, fill: f, stroke: edge || (piece.noStroke ? null : f), grain, lap });
    }
    if (hid[h5 + 4]) return { b, parts, d: depth((b[0] + b[2]) / 2, (b[1] + b[3]) / 2) + (K * (b[4] + b[5])) / 2 };
    const top = new Path2D();
    top.moveTo(cs[4][0], cs[4][1]);
    top.lineTo(cs[5][0], cs[5][1]);
    top.lineTo(cs[6][0], cs[6][1]);
    top.lineTo(cs[7][0], cs[7][1]);
    top.closePath();
    const f = rgbOf(c, topK, add);
    parts.push({ path: top, fill: f, stroke: edge || (piece.noStroke ? null : f), grain, lap });
    return { b, parts, d: depth((b[0] + b[2]) / 2, (b[1] + b[3]) / 2) + (K * (b[4] + b[5])) / 2 };
  });
  // which of two boxes is drawn first: -1 a, 1 b
  const first = (A, B) => {
    if (Math.abs(DX) > 1e-6) {
      if (A[2] <= B[0] + e) return DX > 0 ? -1 : 1;
      if (B[2] <= A[0] + e) return DX > 0 ? 1 : -1;
    }
    if (Math.abs(DY) > 1e-6) {
      if (A[3] <= B[1] + e) return DY > 0 ? -1 : 1;
      if (B[3] <= A[1] + e) return DY > 0 ? 1 : -1;
    }
    if (A[5] <= B[4] + e) return -1;
    if (B[5] <= A[4] + e) return 1;
    return 0;
  };
  const touch = (i, j) => {
    const a = i * 6,
      b = j * 6;
    for (let k = 0; k < 6; k += 2)
      if (SP[a + k + 1] <= SP[b + k] + 0.01 || SP[b + k + 1] <= SP[a + k] + 0.01) return false;
    return true;
  };
  const succ = Array.from({ length: n }, () => []),
    indeg = new Int32Array(n);
  // the pairs that overlap on screen: boxes sorted by their left edge, each compared with those starting before its right
  const byX = [...Array(n).keys()].sort((a, b) => SB[a * 4] - SB[b * 4]);
  for (let p = 0; p < n; p++) {
    const i = byX[p],
      i4 = i * 4,
      ri1 = SB[i4 + 1],
      ri2 = SB[i4 + 2],
      ri3 = SB[i4 + 3];
    for (let q = p + 1; q < n; q++) {
      const j = byX[q],
        j4 = j * 4;
      if (SB[j4] >= ri2 - 0.01) break;
      if (SB[j4 + 1] >= ri3 - 0.01 || ri1 >= SB[j4 + 3] - 0.01 || !touch(i, j)) continue;
      let o = first(items[i].b, items[j].b);
      if (!o) o = items[i].d <= items[j].d ? -1 : 1;
      if (o < 0) {
        succ[i].push(j);
        indeg[j]++;
      } else {
        succ[j].push(i);
        indeg[i]++;
      }
    }
  }
  const heap = [],
    d = k => items[k].d;
  const push = k => {
    heap.push(k);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (d(heap[p]) <= d(heap[i])) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const pop = () => {
    const top = heap[0],
      last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1,
          r = l + 1;
        let m = i;
        if (l < heap.length && d(heap[l]) < d(heap[m])) m = l;
        if (r < heap.length && d(heap[r]) < d(heap[m])) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  const done = new Uint8Array(n),
    parts = [];
  // (while the camera turns the boxes are drawn straight from their order, a run of them at a time: a rider between
  // two runs is drawn between them)
  let order = [];
  const run = last => {
    if (!order.length && !(last && !parts.length)) return;
    const o = order;
    order = [];
    parts.push({
      draw: g =>
        drawTurning(g, piece, list, idx, hid, o, J, show, light, topLight * 0.98, V.hair || 0, V.grain, corners),
    });
  };
  for (let k = 0; k < n; k++) if (!indeg[k]) push(k);
  let left = n;
  while (left) {
    if (!heap.length) {
      // a cycle (three boxes can overlap round in a ring): broken at the one with the fewest still to wait for
      let best = -1;
      for (let k = 0; k < n; k++)
        if (!done[k] && (best < 0 || indeg[k] < indeg[best] || (indeg[k] === indeg[best] && d(k) < d(best)))) best = k;
      indeg[best] = 0;
      push(best);
    }
    const k = pop();
    if (done[k]) continue;
    done[k] = 1;
    left--;
    if (!J) parts.push(...items[k].parts);
    else if (items[k].rider) {
      run();
      parts.push(...items[k].parts);
    } else order.push(k);
    for (const j of succ[k]) if (!done[j] && --indeg[j] === 0) push(j);
  }
  if (J) run(true);
  const [x0, x1, y0, y1] = piece.fp;
  return {
    d: depth((x0 + x1) / 2, (y0 + y1) / 2),
    bb: bb[0] < Infinity ? bb : [0, 0, 0.01, 0.01],
    parts,
    fp: piece.fp,
  };
}
// The boxes of a piece while the camera turns, drawn straight from their order (no part made per face): each face a
// rectangle in its plane through the piece's map J; in its own colour it is made half a hairline larger all round (no
// stroke over the seams); a grained box is drawn as outlines on screen (the grain's pattern lies in screen pixels).
function drawTurning(g, piece, list, idx, hid, order, J, show, light, topK, hair, grain, corners) {
  const m = g.getTransform(),
    k = m.a,
    e = m.e,
    f = m.f,
    lw0 = g.lineWidth;
  const { o, x: jx, y: jy, z: jz, cx, cy } = J;
  const nx = Math.hypot(jx[0], jx[1]),
    ny = Math.hypot(jy[0], jy[1]),
    nz = Math.hypot(jz[0], jz[1]),
    half = hair / 2;
  const noStroke = !!piece.noStroke;
  let fs = null,
    ss = null,
    screen = true;
  const face = (a, b, c, d, ex, ey, u0, v0, w, h, nu, nv, col, edge) => {
    g.setTransform(k * a, k * b, k * c, k * d, k * ex + e, k * ey + f);
    screen = false;
    if (col !== fs) g.fillStyle = fs = col;
    if (edge) {
      g.fillRect(u0, v0, w, h);
      if (edge !== ss) g.strokeStyle = ss = edge;
      g.lineWidth = lw0 / Math.max(1e-6, nu, nv);
      g.strokeRect(u0, v0, w, h);
    } else if (noStroke) g.fillRect(u0, v0, w, h);
    else {
      const eu = half / Math.max(1e-6, nu),
        ev = half / Math.max(1e-6, nv);
      g.fillRect(u0 - eu, v0 - ev, w + 2 * eu, h + 2 * ev);
    }
  };
  for (const kk of order) {
    const box = list[kk];
    if (box.lap && !box.lap.on) continue;
    const [x0, y0, x1, y1, z0, z1] = box.b,
      c = box.rgb,
      add = box.add || 0,
      h5 = idx[kk];
    if (box.grain && grain) {
      // on screen: each face its outline, its colour, the grain over it, its hairline
      if (!screen) {
        g.setTransform(k, 0, 0, k, e, f);
        g.lineWidth = lw0;
        screen = true;
      }
      const cs = corners[kk];
      const out = (pts, col) => {
        g.beginPath();
        g.moveTo(pts[0][0], pts[0][1]);
        for (let q = 1; q < 4; q++) g.lineTo(pts[q][0], pts[q][1]);
        g.closePath();
        g.fillStyle = fs = col;
        g.fill();
        g.fillStyle = fs = grain;
        g.fill();
        if (box.edge || !noStroke) {
          g.strokeStyle = ss = box.edge || col;
          g.stroke();
        }
      };
      for (let s = 0; s < 4; s++)
        if (show[s] && !hid[h5 + s]) {
          const q = (s + 1) % 4;
          out([cs[s], cs[q], cs[q + 4], cs[s + 4]], rgbOf(c, light[s], add));
        }
      if (!hid[h5 + 4]) out([cs[4], cs[5], cs[6], cs[7]], rgbOf(c, topK, add));
      continue;
    }
    const edge = box.edge || null;
    for (let s = 0; s < 4; s++) {
      if (!show[s] || hid[h5 + s]) continue;
      const col = rgbOf(c, light[s], add);
      if (s === 0 || s === 2) {
        const yc = s === 0 ? y0 : y1;
        face(
          jx[0],
          jx[1],
          jz[0],
          jz[1],
          o[0] - jx[0] * cx + jy[0] * (yc - cy),
          o[1] - jx[1] * cx + jy[1] * (yc - cy),
          x0,
          z0,
          x1 - x0,
          z1 - z0,
          nx,
          nz,
          col,
          edge,
        );
      } else {
        const xc = s === 1 ? x1 : x0;
        face(
          jy[0],
          jy[1],
          jz[0],
          jz[1],
          o[0] + jx[0] * (xc - cx) - jy[0] * cy,
          o[1] + jx[1] * (xc - cx) - jy[1] * cy,
          y0,
          z0,
          y1 - y0,
          z1 - z0,
          ny,
          nz,
          col,
          edge,
        );
      }
    }
    if (!hid[h5 + 4])
      face(
        jx[0],
        jx[1],
        jy[0],
        jy[1],
        o[0] - jx[0] * cx - jy[0] * cy + jz[0] * z1,
        o[1] - jx[1] * cx - jy[1] * cy + jz[1] * z1,
        x0,
        y0,
        x1 - x0,
        y1 - y0,
        nx,
        ny,
        rgbOf(c, topK, add),
        edge,
      );
  }
  g.setTransform(k, 0, 0, k, e, f);
  g.lineWidth = lw0;
}

// the shape of one piece at the camera's turn now (also used by other code-drawn things built from faces).
// V: { px, depth, VC, VS, PX, ZPX, ctx }
export function meshShape(piece, V) {
  if (piece.boxes) return boxesShape(piece, V);
  const { px, depth, VC, VS, PX, ZPX, ctx } = V,
    K = PX / ZPX;
  const LU = 0.45,
    LV = -0.55,
    LZ = 1.0,
    LN = Math.hypot(LU, LV, LZ),
    CN = Math.hypot(1, 1, K);
  const items = [],
    bb = [Infinity, Infinity, -Infinity, -Infinity];
  for (const f of piece.faces) {
    const [nx, ny, nz] = f.n,
      l = Math.hypot(nx, ny, nz) || 1;
    const nu = (nx * VC - ny * VS) / l,
      nv = (nx * VS + ny * VC) / l,
      wz = nz / l;
    const facing = (nu + nv + K * wz) / CN;
    if (facing <= 0.003 && !f.alpha) continue; // turned away (glass shows from both sides)
    // (a face may be lit as if turned another way, `ln`: felt pleats too shallow to cull or sort apart)
    let lu = nu,
      lv = nv,
      lz = wz;
    if (f.ln) {
      const [ax, ay, az] = f.ln,
        al = Math.hypot(ax, ay, az) || 1;
      lu = (ax * VC - ay * VS) / al;
      lv = (ax * VS + ay * VC) / al;
      lz = az / al;
    }
    const lit = Math.max(0, (lu * LU + lv * LV + lz * LZ) / LN),
      k2 = 0.55 + 0.55 * lit;
    const path = new Path2D();
    let cx = 0,
      cy = 0,
      cz = 0;
    f.pts.forEach(([x, y, z], i) => {
      const [sx, sy] = px(x, y, z);
      i ? path.lineTo(sx, sy) : path.moveTo(sx, sy);
      if (sx < bb[0]) bb[0] = sx;
      if (sy < bb[1]) bb[1] = sy;
      if (sx > bb[2]) bb[2] = sx;
      if (sy > bb[3]) bb[3] = sy;
      cx += x;
      cy += y;
      cz += z;
    });
    path.closePath();
    // (bias: what is mounted on a face, a board or a clamp, comes after the face it hangs on)
    const n = f.pts.length,
      key = depth(cx / n, cy / n) + K * (cz / n) + (f.alpha ? 0.002 : 0) + (f.bias || 0);
    let part;
    if (f.mat === "marble")
      part = {
        path,
        fill: marble(ctx),
        over: `rgba(20,22,26,${Math.max(0, 0.95 - k2) * 0.7})`,
        stroke: "rgba(80,82,84,.35)",
      };
    else if (f.mat === "glass")
      part = { path, fill: "rgba(205,232,240,1)", alpha: f.alpha, stroke: "rgba(150,190,205,.9)" };
    else {
      // (a face may bring its own colour, felt grain, an edge line; else the material's colour, edged in itself so
      // no hairline shows between neighbours)
      const c = rgb(f.rgb || COL[f.mat], k2, f.add || 0);
      part = { path, fill: c, stroke: f.edge || c, grain: f.grain };
    }
    items.push({ key, part });
  }
  items.sort((a, b) => a.key - b.key);
  const [x0, x1, y0, y1] = piece.fp;
  return {
    d: depth((x0 + x1) / 2, (y0 + y1) / 2),
    bb: bb[0] < Infinity ? bb : [0, 0, 0.01, 0.01],
    parts: items.map(it => it.part),
    fp: piece.fp,
  };
}
