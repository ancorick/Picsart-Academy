// @ts-nocheck
// The mobile acoustic pod in the hall and the recycling bin beside it (photos sent in chat, the hall by the water
// cooler), for v2's first floor:
// - in plan a square with rounded corners, on castors, open at the top: charcoal felt in vertical pleats (they catch
//   the light differently), turning round the corners, two panels meeting in a dark seam in each corner;
// - a large white board with rounded corners in the middle of each side, on two dark knob clamps;
// - marker slots in the felt beside each seam (markers in one of them: black, green, blue);
// - a white recycling bin against the column: a box with two square openings on top and their coloured labels;
// - the column itself, which the pod is wrapped round (the caller draws it: white, blue at the top).
import { face, boxFaces } from "./stairs";

const FELT = [80, 80, 84],
  RIM = [56, 56, 60],
  BOARD = [244, 245, 246],
  CLAMP = [70, 72, 76];

// One side of a felt screen from A to B (tiles, plan), its outward normal n: vertical pleats of ~12 cm in a continuous
// zigzag (neighbouring strips share their edge, so nothing shows between them; the folds go a little in from the line,
// which the top covers), each rib's flanks lit as if turned toward the fold they run into, a dark groove down each inner
// fold and a faint light line on each outer one. part(fr): the piece a point fr along the side belongs to; board: the
// half width (m) of a board hung in the middle of the side, behind which the lines show only above and below it.
function pleatEdge(A, B, n, z0, z1, M, push, part, board = 0) {
  const T = v => v * M,
    dx = B[0] - A[0],
    dy = B[1] - A[1],
    len = Math.hypot(dx, dy) || 1,
    t = [dx / len, dy / len],
    lenM = len / M;
  const m = Math.max(1, Math.round(lenM / 0.12));
  const fold = q => (q === 0 || q === m ? 0 : q % 2 ? -T(0.014) : 0);
  const at = q => [A[0] + (dx * q) / m + n[0] * fold(q), A[1] + (dy * q) / m + n[1] * fold(q)];
  for (let q = 0; q < m; q++) {
    const pa = at(q),
      pb = at(q + 1),
      s = q % 2 ? -0.6 : 0.6,
      ln = [n[0] + t[0] * s, n[1] + t[1] * s, 0];
    push(
      face(
        [
          [pa[0], pa[1], z0],
          [pb[0], pb[1], z0],
          [pb[0], pb[1], z1],
          [pa[0], pa[1], z1],
        ],
        [n[0], n[1], 0],
        "felt",
        { rgb: FELT, grain: true, ln, add: q % 2 ? 6 : -4 },
      ),
      part((q + 0.5) / m),
    );
  }
  for (let q = 1; q < m; q++) {
    const u = (q / m - 0.5) * lenM,
      behind = board > 0 && Math.abs(u) < board;
    const spans = behind
      ? [
          [z0, T(0.17)],
          [T(1.73), z1],
        ]
      : [[z0, z1]];
    const p = at(q),
      valley = q % 2 === 1,
      w = T(valley ? 0.007 : 0.004),
      o = T(0.003);
    const g = (sg, z) => [p[0] + t[0] * w * sg + n[0] * o, p[1] + t[1] * w * sg + n[1] * o, z];
    for (const [za, zb] of spans)
      push(
        face(
          [g(-1, za), g(1, za), g(1, zb), g(-1, zb)],
          [n[0], n[1], 0],
          "groove",
          valley ? { rgb: [26, 26, 29], bias: 0.3 } : { rgb: [104, 104, 108], bias: 0.3 },
        ),
        part(q / m),
      );
  }
}
// A white board with rounded corners hung on a side (centre C, along t, out along n; tiles), on two knob clamps.
function hangBoard(C, t, n, M, push, part, w = 0.43, zb = 0.16, zt = 1.74) {
  const T = v => v * M,
    rc = 0.09,
    pts = [];
  const at = (u, z, out) => [C[0] + t[0] * T(u) + n[0] * T(out), C[1] + t[1] * T(u) + n[1] * T(out), T(z)];
  const cnr = (cu, cz, d0) => {
    for (let q = 0; q <= 4; q++) {
      const g = ((d0 + q * 22.5) * Math.PI) / 180;
      pts.push([cu + Math.cos(g) * rc, cz + Math.sin(g) * rc]);
    }
  };
  cnr(w - rc, zb + rc, 270);
  cnr(w - rc, zt - rc, 0);
  cnr(-w + rc, zt - rc, 90);
  cnr(-w + rc, zb + rc, 180);
  push(
    face(
      pts.map(([u, z]) => at(u, z, 0.045)),
      [n[0], n[1], 0],
      "board",
      { rgb: BOARD, add: 70, edge: "rgba(150,155,162,.95)", bias: 0.6 },
    ),
    part,
  );
  push(
    face(
      [at(-w + 0.06, 1.42, 0.047), at(w - 0.12, 1.5, 0.047), at(w - 0.12, 1.53, 0.047), at(-w + 0.06, 1.45, 0.047)],
      [n[0], n[1], 0],
      "shine",
      { rgb: [255, 255, 255], add: 120, bias: 0.65 },
    ),
    part,
  );
  for (const u of [-w - 0.02, w + 0.02])
    push(
      face(
        [at(u - 0.035, 0.6, 0.075), at(u + 0.035, 0.6, 0.075), at(u + 0.035, 0.67, 0.075), at(u - 0.035, 0.67, 0.075)],
        [n[0], n[1], 0],
        "clamp",
        { rgb: CLAMP, bias: 0.7 },
      ),
      part,
    );
}

// The pod as the user drew it from above: a thick felt screen in an L along two sides of a column of the building
// (white, painted blue at the top), a little off it; the outer corner cut at 45 degrees, one end pointed, the other
// cut slanting. The white boards hang on its two outer faces; the bin stands against the column's third side.
// The drawing is in its own frame: right, down; on the plan that is "right" = north (-j), "down" = east (+i).
// column: [ci, cj, along i, along j] (tiles; m).
export function makePod({ column = [30.24, 15.44, 1.0, 0.7], height = 1.9 } = {}, M) {
  const T = v => v * M,
    [ci, cj, ci_m, cj_m] = column;
  const hx = cj_m / 2,
    hy = ci_m / 2; // the column's half sizes in the drawing's frame
  const toPlan = /** @param {any[]} p0 */ ([sx, sy]) => [ci + T(sy), cj - T(sx)];
  // the L in the drawing's frame (m): a, b the arm by the column's right side; c, d the arm along its bottom
  // both ends come to a point in the middle of the screen's thickness (a rhombus end), 0.17 m long
  // (the screen stands right against the column)
  const a = hx + 0.005,
    b = a + 0.38,
    c = hy + 0.005,
    d = c + 0.38,
    ch = 0.25,
    topEnd = -hy - 0.35,
    tip = 0.17,
    leftEnd = -hx - 0.25;
  const outline = [
    [(a + b) / 2, topEnd - tip],
    [b, topEnd],
    [b, d - ch],
    [b - ch, d],
    [leftEnd, d],
    [leftEnd - tip, (c + d) / 2],
    [leftEnd, c],
    [a, c],
    [a, topEnd],
  ];
  const P = outline.map(toPlan);
  // outward normals: the outline's turning direction on the plan
  let area = 0;
  for (let k = 0; k < P.length; k++) {
    const [x0, y0] = P[k],
      [x1, y1] = P[(k + 1) % P.length];
    area += x0 * y1 - x1 * y0;
  }
  const sgn = area > 0 ? 1 : -1;
  const z0 = T(0.1),
    z1 = T(height);
  const pieceOf = /** @param {any[]} p0 */ ([sx, sy]) => (sy < c - 0.02 && sx > a - 0.02 ? "arm1" : "arm2"); // the right arm, or the bottom one
  const faces = [];
  const push = (f, part) => {
    f.part = part;
    faces.push(f);
  };
  // the side faces: each edge in pleats (pleatEdge)
  for (let k = 0; k < outline.length; k++) {
    const sa = outline[k],
      sb = outline[(k + 1) % outline.length],
      A = P[k],
      B = P[(k + 1) % P.length];
    const dx = B[0] - A[0],
      dy = B[1] - A[1],
      len = Math.hypot(dx, dy) || 1,
      n = [(sgn * dy) / len, (-sgn * dx) / len];
    pleatEdge(
      A,
      B,
      n,
      z0,
      z1,
      M,
      push,
      fr => pieceOf([sa[0] + (sb[0] - sa[0]) * fr, sa[1] + (sb[1] - sa[1]) * fr]),
      k === 1 || k === 3 ? 0.45 : 0,
    );
    // the seam on the cut corner, where the two arms' panels meet
    if (k === 2) {
      const C = [(A[0] + B[0]) / 2 + n[0] * T(0.016), (A[1] + B[1]) / 2 + n[1] * T(0.016)],
        w = T(0.012),
        t = [dx / len, dy / len];
      push(
        face(
          [
            [C[0] - t[0] * w, C[1] - t[1] * w, z0],
            [C[0] + t[0] * w, C[1] + t[1] * w, z0],
            [C[0] + t[0] * w, C[1] + t[1] * w, z1],
            [C[0] - t[0] * w, C[1] - t[1] * w, z1],
          ],
          [n[0], n[1], 0],
          "seam",
          { rgb: [38, 38, 41], bias: 0.5 },
        ),
        "arm2",
      );
    }
    // marker slots: on the cut corner and near both ends (markers in two of them)
    const slotAt = k === 2 ? [0.5] : k === 1 ? [0.06] : k === 3 ? [0.9] : [];
    for (const f of slotAt) {
      const C = [A[0] + dx * f, A[1] + dy * f],
        t = [dx / len, dy / len];
      const at = (u, z, out) => [C[0] + t[0] * T(u) + n[0] * T(out), C[1] + t[1] * T(u) + n[1] * T(out), T(z)];
      const part = pieceOf([sa[0] + (sb[0] - sa[0]) * f, sa[1] + (sb[1] - sa[1]) * f]);
      push(
        face(
          [at(-0.025, 1.0, 0.02), at(0.025, 1.0, 0.02), at(0.025, 1.2, 0.02), at(-0.025, 1.2, 0.02)],
          [n[0], n[1], 0],
          "slot",
          { rgb: [12, 12, 14], bias: 0.6 },
        ),
        part,
      );
      if (k !== 3)
        [
          [20, 20, 22],
          [20, 20, 22],
          [30, 120, 80],
          [40, 80, 190],
        ].forEach((col, i) => {
          const z = 1.02 + i * 0.045;
          push(
            face(
              [at(-0.05, z, 0.03), at(0.05, z, 0.03), at(0.05, z + 0.03, 0.03), at(-0.05, z + 0.03, 0.03)],
              [n[0], n[1], 0],
              "marker",
              { rgb: col, bias: 0.7 },
            ),
            part,
          );
        });
    }
    // the boards on the two long outer faces
    if (k === 1 || k === 3)
      hangBoard([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], [dx / len, dy / len], n, M, push, k === 1 ? "arm1" : "arm2");
  }
  // the top: the felt's upper edge, dark, in two parts (one per arm)
  const top1 = [
    [(a + b) / 2, topEnd - tip],
    [b, topEnd],
    [b, d - ch],
    [b - ch, d],
    [a, d],
    [a, topEnd],
  ].map(toPlan);
  const top2 = [
    [a, c],
    [a, d],
    [leftEnd, d],
    [leftEnd - tip, (c + d) / 2],
    [leftEnd, c],
  ].map(toPlan);
  push(
    face(
      top1.map(([x, y]) => [x, y, z1]),
      [0, 0, 1],
      "rim",
      { rgb: RIM, grain: true },
    ),
    "arm1",
  );
  push(
    face(
      top2.map(([x, y]) => [x, y, z1]),
      [0, 0, 1],
      "rim",
      { rgb: RIM, grain: true },
    ),
    "arm2",
  );
  // castors
  for (const [sp, part] of /** @type {[any[] | number[], string][]} */ ([
    [[(a + b) / 2, topEnd + 0.1], "arm1"],
    [[(a + b) / 2, d - 0.2], "arm2"],
    [[leftEnd + 0.05, (c + d) / 2], "arm2"],
  ])) {
    const [x, y] = toPlan(sp);
    push(
      boxFaces(x - T(0.04), y - T(0.04), x + T(0.04), y + T(0.04), 0, T(0.1), "rim", { rgb: [30, 30, 33] })[0],
      part,
    );
  }
  const pieces = ["arm1", "arm2"].map(t => {
    const fs = faces.filter(f => f.part === t),
      xs = fs.flatMap(f => f.pts.map(p => p[0])),
      ys = fs.flatMap(f => f.pts.map(p => p[1]));
    return {
      kind: "mesh",
      faces: fs,
      fp: [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys), 0, T(height + 0.05)],
      fpE: 0.03,
    };
  });
  // the bin: against the column's third side, its lower part (in the drawing), its long side along the column
  const binAt = toPlan([-hx - 0.08 - 0.225, 0.12]);
  const xs = P.map(p => p[0]),
    ys = P.map(p => p[1]);
  return {
    pieces,
    column: [ci - T(hy), cj - T(hx), ci + T(hy), cj + T(hx)],
    bin: { ci: binAt[0], cj: binAt[1], L: 0.75, D: 0.45 },
    blockers: pieces.map(p => ({
      ci: (p.fp[0] + p.fp[1]) / 2,
      cj: (p.fp[2] + p.fp[3]) / 2,
      L: p.fp[1] - p.fp[0],
      D: p.fp[3] - p.fp[2],
    })),
    area: [Math.min(...xs) - 0.4, Math.min(...ys) - 0.4, Math.max(...xs) + 0.4, Math.max(...ys) + 0.4],
  };
}

// the recycling bin: a white box 0.75 x 0.45 x 0.8 m with two square openings on top (tiles in, faces out)
export function makeBin({ ci = 33.2, cj = 14.55, L = 0.75, D = 0.45, H = 0.8 } = {}, M) {
  const alongJ = D > L;
  const T = v => v * M,
    x0 = ci - T(L) / 2,
    x1 = ci + T(L) / 2,
    y0 = cj - T(D) / 2,
    y1 = cj + T(D) / 2,
    z = T(H);
  const faces = boxFaces(x0, y0, x1, y1, 0, z, "bin", { rgb: [236, 235, 231], edge: "rgba(170,170,165,.8)" });
  for (const [u, lab] of [
    [-0.19, [120, 190, 90]],
    [0.17, [90, 150, 220]],
  ]) {
    const ox = ci + (alongJ ? T(0.02) : T(u)),
      oy = cj + (alongJ ? T(u) : T(0.02)),
      h = T(0.075);
    faces.push(
      face(
        [
          [ox - h, oy - h, z + 0.004],
          [ox + h, oy - h, z + 0.004],
          [ox + h, oy + h, z + 0.004],
          [ox - h, oy + h, z + 0.004],
        ],
        [0, 0, 1],
        "hole",
        { rgb: [16, 16, 18], bias: 0.3 },
      ),
    );
    faces.push(
      face(
        [
          [ox - h, oy - h - T(0.07), z + 0.004],
          [ox + h * 0.6, oy - h - T(0.07), z + 0.004],
          [ox + h * 0.6, oy - h - T(0.045), z + 0.004],
          [ox - h, oy - h - T(0.045), z + 0.004],
        ],
        [0, 0, 1],
        "label",
        { rgb: lab, bias: 0.3 },
      ),
    );
  }
  return { piece: { kind: "mesh", faces, fp: [x0, x1, y0, y1, 0, z] }, blockers: [{ ci, cj, L: T(L), D: T(D) }] };
}

// The 2nd floor's felt screen by the column at the stairs (photo sent in chat): the pod's felt and pleats, but one
// straight panel on castors, its narrow ends chamfered, a white board on its long face; it stands against the column's
// face. x0..x1 along i, y0..y1 along j (m); board: the side the board hangs on ("n", "s", "w", "e").
/** @param {{ x0?: number, x1?: number, y0?: number, y1?: number, board?: string, height?: number }} [screen]  @param {number} [M] */
export function makeScreen({ x0, x1, y0, y1, board = "n", height = 1.9 } = {}, M) {
  const T = v => v * M,
    ch = 0.07,
    z0 = T(0.1),
    z1 = T(height),
    faces = [],
    push = f => faces.push(f);
  // the outline, clockwise on the plan (i right, j down): each edge's outward normal is (dy, -dx) / len
  const O = [
    [x0 + ch, y0],
    [x1 - ch, y0],
    [x1, y0 + ch],
    [x1, y1 - ch],
    [x1 - ch, y1],
    [x0 + ch, y1],
    [x0, y1 - ch],
    [x0, y0 + ch],
  ].map(([x, y]) => [T(x), T(y)]);
  const side = { n: 0, e: 2, s: 4, w: 6 }[board];
  for (let k = 0; k < O.length; k++) {
    const A = O[k],
      B = O[(k + 1) % O.length],
      dx = B[0] - A[0],
      dy = B[1] - A[1],
      len = Math.hypot(dx, dy) || 1,
      n = [dy / len, -dx / len];
    pleatEdge(A, B, n, z0, z1, M, push, () => 0, k === side ? 0.45 : 0);
    if (k === side) hangBoard([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], [dx / len, dy / len], n, M, push, 0, 0.42);
    // a marker slot near the far end of the board's side
    if (k === side) {
      const t = [dx / len, dy / len],
        C = [A[0] + dx * 0.93, A[1] + dy * 0.93];
      const at = (u, z, out) => [C[0] + t[0] * T(u) + n[0] * T(out), C[1] + t[1] * T(u) + n[1] * T(out), T(z)];
      push(
        face(
          [at(-0.02, 1.0, 0.02), at(0.02, 1.0, 0.02), at(0.02, 1.18, 0.02), at(-0.02, 1.18, 0.02)],
          n.concat(0),
          "slot",
          { rgb: [12, 12, 14], bias: 0.6 },
        ),
      );
    }
  }
  push(
    face(
      O.map(([x, y]) => [x, y, z1]),
      [0, 0, 1],
      "rim",
      { rgb: RIM, grain: true },
    ),
  );
  for (const [x, y] of [
    [x0 + 0.12, (y0 + y1) / 2],
    [x1 - 0.12, (y0 + y1) / 2],
  ])
    push(boxFaces(T(x - 0.04), T(y - 0.04), T(x + 0.04), T(y + 0.04), 0, T(0.1), "rim", { rgb: [30, 30, 33] })[0]);
  return {
    piece: { kind: "mesh", faces, fp: [T(x0), T(x1), T(y0), T(y1), 0, T(height + 0.05)], fpE: 0.03 },
    blockers: [{ ci: T((x0 + x1) / 2), cj: T((y0 + y1) / 2), L: T(x1 - x0), D: T(y1 - y0) }],
  };
}
