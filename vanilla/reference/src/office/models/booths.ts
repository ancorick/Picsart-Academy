// @ts-nocheck
// The three upholstered booths along the Lecture hall's north wall and the steel coat rack beside them
// (docs/photo_2026-11-25_21-43-52 … 21-44-01), built for v2's first floor from boxes (sizes in metres, as measured
// from the photos):
// - a shell of olive felt: the back, the posts between the booths and a roof with a deep front band;
// - inside each booth the back and both sides lined with pale pink-beige panels in two rows (the gaps between them
//   show the felt behind, as seams), and an olive band below them;
// - an olive seat cushion on a cream plinth with a grey skirting, and cream feet under the posts;
// - the coat rack: four parallel graphite steel profiles (a spine, arms on three levels with turned-up tips, a foot)
//   spread over the booths' whole depth, every other one a little lower, with a grey laptop bag and a black bag
//   hanging on the front one.
// Felt and fabric boxes carry `grain`, a fine speckle painted over their faces.

import { boxMesh } from "./stairs";
const OLIVE = "#5d6a30",
  OLIVE_DARK = "#4f5a28",
  OLIVE_SEAT = "#6a7838",
  PINK = "#d9cdc8",
  CREAM = "#ebe3d1",
  SKIRT = "#b6b0a5";
const STEEL = "#3a3d42",
  BAG = "#8e9196",
  BAG_BLACK = "#202226";

// x0..x1: where the row of booths runs along the wall (m), back: the wall's face (m). M: tiles per metre.
export function makeBooths(
  { x0 = 9.65, x1 = 14.75, back = 10.02, count = 3, depth = 1.05, rackSide = "right" } = {},
  M,
) {
  const out = [],
    T = v => v * M;
  const box = (a, b, c, d, z0, z1, col, extra = {}) =>
    out.push({ kind: "box", b: [T(a), T(c), T(b), T(d), T(z0), T(z1)], c: col, cut: 0, ...extra });
  // box(xFrom, xTo, yFrom, yTo, …) reads better here; the solids keep [x0, y0, x1, y1, z0, z1]
  const B = (xa, xb, ya, yb, z0, z1, col, extra) =>
    box(Math.min(xa, xb), Math.max(xa, xb), Math.min(ya, yb), Math.max(ya, yb), z0, z1, col, extra);
  const front = back - depth,
    H = 2.1,
    felt = { grain: true };
  // Seen from behind (their open fronts turned away from the camera) the booths are cut away like v2's near walls:
  // the tall parts sink to under a metre and the roof fades, so the seats and linings show; seen from the front they
  // stand whole. `fold` marks what sinks ("tall") and what fades ("roof"); `facing` is the way their fronts look.
  const facing = [0, -1],
    tall = { ...felt, fold: "tall", facing },
    roof = { ...felt, fold: "roof", facing };
  // the shell: back, roof (its front band is the roof's own thickness, deeper at the front edge)
  B(x0, x1, back - 0.06, back, 0.18, H, OLIVE_DARK, tall);
  B(x0, x1, front, back, H - 0.12, H, OLIVE, roof);
  B(x0, x1, front, front + 0.08, H - 0.2, H - 0.12, OLIVE, roof); // the band hangs a little lower at the front
  const pitch = (x1 - x0) / count,
    posts = [],
    seats = [];
  for (let k = 0; k <= count; k++) posts.push(k === 0 ? x0 + 0.05 : k === count ? x1 - 0.05 : x0 + k * pitch);
  for (const p of posts) {
    B(p - 0.05, p + 0.05, front, back - 0.06, 0.18, H - 0.12, OLIVE, tall); // the post
    B(p - 0.06, p + 0.06, front + 0.03, back - 0.06, 0, 0.18, CREAM); // its cream foot
  }
  for (let k = 0; k < count; k++) {
    const l = posts[k] + 0.05,
      r = posts[k + 1] - 0.05;
    // (the seat: two can sit on it, looking out; they are drawn after its parts, see seatPiece in app.js)
    B(l, r, front + 0.07, back - 0.06, 0.06, 0.4, CREAM, { seatPiece: true }); // plinth
    B(l, r, front + 0.11, back - 0.06, 0, 0.06, SKIRT, { seatPiece: true }); // skirting
    B(l + 0.01, r - 0.01, front + 0.03, back - 0.12, 0.4, 0.49, OLIVE_SEAT, { ...felt, seatPiece: true }); // seat cushion
    for (const u of [0.3, 0.7]) seats.push({ i: T(l + (r - l) * u), j: T(front + 0.42), flip: false, back: true });
    // the back lining: an olive band, then two rows of pale panels
    B(l, r, back - 0.12, back - 0.06, 0.49, 0.92, OLIVE, felt);
    B(l, r, back - 0.11, back - 0.06, 0.94, 1.43, PINK, tall);
    B(l, r, back - 0.11, back - 0.06, 1.45, H - 0.14, PINK, tall);
    // the side linings, on both posts
    for (const [a, b] of [
      [l, l + 0.05],
      [r - 0.05, r],
    ]) {
      B(a, b, front + 0.1, back - 0.12, 0.49, 0.92, OLIVE, felt);
      B(a, b, front + 0.1, back - 0.11, 0.94, 1.43, PINK, tall);
      B(a, b, front + 0.1, back - 0.11, 1.45, H - 0.22, PINK, tall);
    }
  }

  // the coat rack, against the wall beside the last (or first) booth, over the booths' whole depth
  const dir = rackSide === "right" ? 1 : -1,
    base = rackSide === "right" ? x1 + 0.02 : x0 - 0.02;
  const rack = coatRack({ base, dir, y0: front, y1: back, bags: "booths" }, M);
  out.push(rack.piece);
  const [ra, rb] = [base + dir * -0.02, base + dir * 0.62];

  // for walking round them (tiles): the booths whole, and the rack
  // (the booths' back and posts, not their seats: people walk in to sit down)
  const blockers = [
    { ci: T((x0 + x1) / 2), cj: T(back - 0.1), L: T(x1 - x0), D: T(0.2) },
    ...posts.map(p => ({ ci: T(p), cj: T((front + back) / 2), L: T(0.12), D: T(depth) })),
    { ci: T((ra + rb) / 2), cj: T(back - depth / 2), L: T(Math.abs(rb - ra)), D: T(depth) },
  ];
  return {
    solids: out,
    blockers,
    seats,
    area: [T(x0) - 0.2, T(front) - 0.2, T(Math.max(x1, ra, rb)) + 0.2, T(back) + 0.3],
  };
}

// The coat rack (docs/photo_2026-11-25_21-43-52 … 21-44-01): four parallel flat profiles spread from y0 to y1 (m, along
// j), every other one a little lower; each a spine against the wall (at i = base, m), arms at four heights reaching
// along i (dir: +1 or -1) with turned-up tips, and a foot. Steel on the first floor, wood on the second (`color`).
// t: the profiles' thickness (m). bags: "booths" (a grey laptop bag and a black bag on the front profile), "backpack"
// (a black backpack hanging beside the second profile), or none.
// The rack is one whole object (boxMesh, stairs.js): its bars and bags never cut into one another, so it is drawn right
// from every side and while the camera turns.
const rgbOf = c => (Array.isArray(c) ? c : [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16)));
export function coatRack({ base, dir = 1, y0, y1, color = STEEL, bags = null, t = 0.014 }, M) {
  const boxes = [],
    T = v => v * M;
  const B = (xa, xb, ya, yb, z0, z1, col, extra = {}) =>
    boxes.push({
      b: [T(Math.min(xa, xb)), T(Math.min(ya, yb)), T(Math.max(xa, xb)), T(Math.max(ya, yb)), T(z0), T(z1)],
      rgb: rgbOf(col),
      ...extra,
    });
  const fins = Array.from({ length: 4 }, (_, k) => y1 - 0.05 - (k * (y1 - y0 - 0.1)) / 3);
  const U = (u0, u1) => [base + dir * u0, base + dir * u1];
  fins.forEach((y, f) => {
    const st = (f % 2) * 0.04,
      bar = (ua, ub, z0, z1) => {
        const [a, b] = U(ua, ub);
        B(a, b, y - t / 2, y + t / 2, z0, z1, color);
      };
    bar(0, 0.06, 0.04, 1.88 - st); // the spine (on the foot)
    bar(0.06, 0.62, 1.6 - st, 1.66 - st); // top arm …
    bar(0.58, 0.62, 1.66 - st, 1.74 - st); // … and its turned-up tip
    bar(0.06, 0.55, 0.98 - st, 1.03 - st); // middle arm
    bar(0.51, 0.55, 1.03 - st, 1.09 - st);
    bar(0.06, 0.45, 0.62 - st, 0.66 - st); // lower arms
    bar(0.41, 0.45, 0.66 - st, 0.71 - st);
    bar(0.06, 0.38, 0.4 - st, 0.44 - st);
    bar(-0.02, 0.56, 0, 0.04); // the foot
    bar(0.52, 0.56, 0.04, 0.08);
  });
  const yf = fins[fins.length - 1],
    felt = { grain: true };
  if (bags === "booths") {
    // a grey laptop bag on the middle arm, a black one on the lower arm, both on the front profile
    {
      const [a, b] = U(0.13, 0.47);
      B(a, b, yf - 0.1, yf - 0.018, 0.6, 0.9, BAG, felt);
    }
    for (const u of [0.18, 0.42]) {
      const [a, b] = U(u, u + 0.02);
      B(a, b, yf - 0.03, yf - 0.018, 0.9, 0.99, "#2a2c30");
    }
    {
      const [a, b] = U(0.14, 0.4);
      B(a, b, yf - 0.13, yf - 0.025, 0.36, 0.58, BAG_BLACK, felt);
    }
    for (const u of [0.17, 0.35]) {
      const [a, b] = U(u, u + 0.018);
      B(a, b, yf - 0.03, yf - 0.018, 0.58, 0.6, BAG_BLACK);
    }
  } else if (bags === "backpack") {
    // a black backpack hanging from the second profile's middle arm, beside the profile
    const y = fins[1] + t / 2 + 0.004;
    {
      const [a, b] = U(0.24, 0.5);
      B(a, b, y, y + 0.25, 0.45, 0.93, BAG_BLACK, felt);
    }
    {
      const [a, b] = U(0.28, 0.46);
      B(a, b, y + 0.25, y + 0.28, 0.5, 0.76, "#2a2c30", felt);
    } // its front pocket
    {
      const [a, b] = U(0.33, 0.41);
      B(a, b, y, y + 0.04, 0.93, 1.0, BAG_BLACK);
    } // the loop over the arm
  }
  const piece = boxMesh(boxes),
    [ra, rb] = U(-0.02, 0.62);
  return { piece, blockers: [{ ci: T((ra + rb) / 2), cj: T((y0 + y1) / 2), L: T(Math.abs(rb - ra)), D: T(y1 - y0) }] };
}
