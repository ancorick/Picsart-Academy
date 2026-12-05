// The hall's serpentine sofa (docs/hall-sofa.jpg), drawn in code for v2's first floor: one long S of mustard velvet
// modules, seats on both sides back to back, and a narrow planter along the top of the backs full of silvery
// succulents, dusty miller and moss.
//
// Geometry: a spine (a smooth curve through points traced from the photo, in metres) is cut into thin slices; every
// slice carries the same cross-section (plinth, front, rounded seat edge, seat, crease, backrest, rounded top, the
// planter's black lips and soil, and the same mirrored). Neighbouring slices make quads; the ends are rounded by
// narrowing the cross-section along a quarter circle. Each quad is lit by its own normal (velvet: a soft sheen at
// grazing angles), back faces are skipped, and the quads and plants are painted far to near. The sofa is split into
// pieces along its length, so people walking round it sort right against each piece.

// the spine traced from the photo (pixels at 4 mm each), from the top end to the bottom end
const TRACE = [
  [225, 150],
  [330, 205],
  [398, 292],
  [370, 382],
  [242, 470],
  [180, 560],
  [190, 680],
  [240, 760],
  [330, 858],
  [430, 925],
  [505, 968],
];
const MM_PER_PX = 0.004;
const HALF = 0.72; // half the sofa's width, m
// the cross-section, left half from the outer bottom to the middle: [lateral m (minus is outward), height m, material]
// (the material is of the face from this point to the next)
// rounded edges are quarter circles, so the velvet turns smoothly from one face to the next
const arc = (cy, cz, r, a0, a1, m, n = 5) =>
  Array.from({ length: n }, (_, k) => {
    const a = a0 + ((a1 - a0) * k) / n;
    return [cy + r * Math.cos(a), cz + r * Math.sin(a), m];
  });
const PROFILE = [
  [-HALF + 0.05, 0.0, "plinth"],
  [-HALF, 0.07, "front"],
  [-HALF, 0.31, "front"],
  ...arc(-HALF + 0.1, 0.31, 0.1, Math.PI, Math.PI / 2, "front", 4), // the round front of the seat
  [-HALF + 0.1, 0.41, "seat"],
  [(-HALF + 0.1 - 0.4) / 2, 0.428, "seat"],
  [-0.4, 0.425, "seat"],
  ...arc(-0.36, 0.465, 0.04, -Math.PI / 2, -0.2, "back", 2), // the crease
  [-0.315, 0.5, "back"],
  [-0.29, 0.7, "back"],
  ...arc(-0.21, 0.72, 0.08, Math.PI - 0.25, Math.PI / 2, "back", 3), // the round top of the back
  [-0.21, 0.8, "top"],
  [-0.105, 0.8, "lip"],
  [-0.085, 0.812, "lip"],
  [-0.072, 0.77, "soil"],
];
const SECTION = (() => {
  const left = PROFILE.map(([y, z, m]) => ({ y, z, m }));
  const right = PROFILE.slice()
    .reverse()
    .map(([y, z], k, arr) => ({ y: -y, z, m: k + 1 < arr.length ? arr[k + 1][2] : null }));
  // the soil runs from the left lip to the right lip; the right half's materials are those of the mirrored faces
  return [...left, ...right];
})();
const VELVET = [221, 145, 38];
const MATERIAL = {
  plinth: [70, 44, 14],
  front: VELVET,
  seat: VELVET,
  back: VELVET,
  top: VELVET,
  lip: [28, 30, 33],
  soil: [46, 36, 30],
  seam: [120, 72, 14],
};

function seeded(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
// Catmull-Rom through the points, sampled every `step` metres along the way
function spine(points, step) {
  const dense = [];
  for (let k = 0; k + 1 < points.length; k++) {
    const p0 = points[Math.max(0, k - 1)],
      p1 = points[k],
      p2 = points[k + 1],
      p3 = points[Math.min(points.length - 1, k + 2)];
    for (let n = 0; n < 24; n++) {
      const t = n / 24,
        t2 = t * t,
        t3 = t2 * t;
      dense.push(
        [0, 1].map(
          i =>
            0.5 *
            (2 * p1[i] +
              (-p0[i] + p2[i]) * t +
              (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 +
              (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3),
        ),
      );
    }
  }
  dense.push(points[points.length - 1]);
  const out = [{ p: dense[0], s: 0 }];
  let s = 0,
    next = step;
  for (let k = 1; k < dense.length; k++) {
    const seg = Math.hypot(dense[k][0] - dense[k - 1][0], dense[k][1] - dense[k - 1][1]);
    while (s + seg >= next) {
      const f = (next - s) / seg;
      out.push({
        p: [
          dense[k - 1][0] + (dense[k][0] - dense[k - 1][0]) * f,
          dense[k - 1][1] + (dense[k][1] - dense[k - 1][1]) * f,
        ],
        s: next,
      });
      next += step;
    }
    s += seg;
  }
  out.push({ p: dense[dense.length - 1], s });
  return out;
}

// The sofa centred at (ci, cj) on the floor (tiles), its length along j. `lateral` squeezes the S sideways to fit.
export function makeSofa(ci, cj, M, lateral = 0.7) {
  const pts = TRACE.map(([x, y]) => [x * MM_PER_PX, y * MM_PER_PX]);
  const xs = pts.map(p => p[0]),
    ys = pts.map(p => p[1]);
  const mx = (Math.min(...xs) + Math.max(...xs)) / 2,
    my = (Math.min(...ys) + Math.max(...ys)) / 2;
  const local = pts.map(([x, y]) => [(x - mx) * lateral, y - my]);
  const raw = spine(local, 0.045),
    L = raw[raw.length - 1].s;
  // smoothed a little more (a moving average), so the velvet bends without kinks
  // smoothed (moving averages) until no bend is tighter than the sofa is wide, so the inside of a bend never folds
  let line = raw;
  const tightest = ln => {
    let r = Infinity;
    for (let k = 3; k < ln.length - 3; k++) {
      const a = ln[Math.max(0, k - 6)].p,
        b = ln[k].p,
        c = ln[Math.min(ln.length - 1, k + 6)].p;
      const ab = Math.hypot(b[0] - a[0], b[1] - a[1]),
        bc = Math.hypot(c[0] - b[0], c[1] - b[1]),
        ca = Math.hypot(a[0] - c[0], a[1] - c[1]);
      const area2 = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
      if (area2 > 1e-9) r = Math.min(r, (ab * bc * ca) / (2 * area2));
    }
    return r;
  };
  // (the ends are padded by running straight on, so they straighten out rather than stay hooked)
  const ext = (ln, k) => {
    if (k >= 0 && k < ln.length) return ln[k].p;
    const [a, b] = k < 0 ? [ln[0].p, ln[1].p] : [ln[ln.length - 1].p, ln[ln.length - 2].p],
      n = k < 0 ? -k : k - ln.length + 1;
    return [a[0] + (a[0] - b[0]) * n, a[1] + (a[1] - b[1]) * n];
  };
  for (let it = 0; it < 80 && tightest(line) < HALF * 1.1; it++)
    line = line.map((l, k) => {
      if (k === 0 || k === line.length - 1) return l;
      let x = 0,
        y = 0;
      for (let d = -3; d <= 3; d++) {
        const p = ext(line, k + d);
        x += p[0];
        y += p[1];
      }
      return { p: [x / 7, y / 7], s: l.s };
    });
  // module joints (the photo shows six modules), each a narrow groove
  const joints = [1, 2, 3, 4, 5].map(k => (k / 6) * L);
  // slices: tangent, normal, how wide (1, narrowing at the rounded ends), whether it is a joint's groove
  const slices = [];
  const at = s => {
    let k = 1;
    while (k < line.length - 1 && line[k].s < s) k++;
    const a = line[k - 1],
      b = line[k],
      f = (s - a.s) / (b.s - a.s || 1);
    return [a.p[0] + (b.p[0] - a.p[0]) * f, a.p[1] + (b.p[1] - a.p[1]) * f];
  };
  const tangent = s => {
    const a = at(Math.max(0, s - 0.05)),
      b = at(Math.min(L, s + 0.05)),
      d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
  };
  // the bend at s (1/m, plus: turning towards +n): on the inside of a tight bend the section is squeezed to fit
  const bend = s => {
    const a = tangent(Math.max(0, s - 0.08)),
      b = tangent(Math.min(L, s + 0.08));
    return (a[0] * b[1] - a[1] * b[0]) / 0.16;
  };
  const put = (s, w, groove, beyond = 0) => {
    const c = Math.max(0, Math.min(L, s)),
      t = tangent(c),
      p0 = at(c),
      k = beyond ? 0 : bend(c);
    const p = [p0[0] + t[0] * beyond, p0[1] + t[1] * beyond];
    slices.push({
      p,
      t,
      n: [-t[1], t[0]],
      w,
      groove,
      s: s + beyond,
      inner: Math.sign(k),
      room: Math.abs(k) > 1e-3 ? 0.92 / Math.abs(k) : Infinity,
    });
  };
  const CAP = 9;
  for (let k = CAP; k >= 1; k--) {
    const a = (k / CAP) * (Math.PI / 2);
    put(0, Math.cos(a), false, -HALF * Math.sin(a));
  }
  const marks = [
    ...line.filter((l, k) => k % 1 === 0).map(l => l.s),
    ...joints.flatMap(j => [j - 0.012, j + 0.012]),
  ].sort((a, b) => a - b);
  for (const s of marks)
    put(
      s,
      1,
      joints.some(j => s > j - 0.02 && s < j + 0.001 && s >= j - 0.013),
    );
  for (let k = 1; k <= CAP; k++) {
    const a = (k / CAP) * (Math.PI / 2);
    put(L, Math.cos(a), false, HALF * Math.sin(a));
  }
  // the slice after a joint's first mark closes its groove: mark the pair
  for (let k = 0; k + 1 < slices.length; k++)
    slices[k].grooveNext = joints.some(j => Math.abs((slices[k].s + slices[k + 1].s) / 2 - j) < 0.004);
  // to the floor: metres to tiles, local (x across, y along) to (i, j)
  /** @param {number[]} p  [x, y] in the sofa's own metres */
  const toFloor = ([x, y]) => [ci + x * M, cj + y * M];
  for (const sl of slices) {
    sl.P = toFloor(sl.p);
  }

  // plants along the planter: silvery spiky rosettes, dusty miller, dark moss
  const rnd = seeded(7031);
  const plants = [];
  // lush, as in the photo: the planter is hidden under silvery rosettes (air plants, agave-like), dusty miller with
  // its broad pale leaves, and dark moss between them
  for (let s = 0.1; s < L - 0.25; s += 0.04 + rnd() * 0.035) {
    const c = at(s),
      t = tangent(s),
      side = (rnd() - 0.5) * 0.09;
    const base = [c[0] - t[1] * side, c[1] + t[0] * side];
    const r = rnd(),
      kind = r < 0.55 ? "spiky" : r < 0.78 ? "dusty" : "moss";
    const leaves = [];
    const n = kind === "spiky" ? 11 + Math.floor(rnd() * 7) : kind === "dusty" ? 7 + Math.floor(rnd() * 5) : 18;
    const size = 0.75 + rnd() * 0.5;
    for (let k = 0; k < n; k++) {
      const phi = (k / n) * Math.PI * 2 + rnd() * 0.7;
      if (kind === "spiky")
        leaves.push({
          phi,
          up: 0.2 + rnd() * 1.15,
          len: (0.12 + rnd() * 0.16) * size,
          wid: 0.011 + rnd() * 0.007,
          bend: (rnd() - 0.5) * 0.8,
          tone: rnd(),
        });
      else if (kind === "dusty")
        leaves.push({
          phi,
          up: 0.15 + rnd() * 0.7,
          len: (0.07 + rnd() * 0.07) * size,
          wid: 0.026 + rnd() * 0.014,
          bend: (rnd() - 0.5) * 0.4,
          tone: rnd(),
        });
      else
        leaves.push({
          phi,
          up: 0.1 + rnd() * 1.0,
          len: (0.02 + rnd() * 0.04) * size,
          wid: 0.011 + rnd() * 0.006,
          bend: 0,
          tone: rnd(),
        });
    }
    plants.push({ P: toFloor(base), s, kind, leaves });
  }

  // pieces of about 0.6 m for the painter's order; each also has the plants that grow on it
  const pieces = [];
  let k0 = 0;
  while (k0 < slices.length - 1) {
    let k1 = k0 + 1;
    while (k1 < slices.length - 1 && slices[k1].s - slices[k0].s < 0.6) k1++;
    if (slices.length - 1 - k1 < 4) k1 = slices.length - 1;
    const s0 = slices[k0].s,
      s1 = slices[k1].s;
    pieces.push({
      kind: "sofa",
      M,
      L,
      slices: slices.slice(k0, k1 + 1),
      plants: plants.filter(p => p.s >= s0 && p.s < s1),
      first: k0 === 0,
      last: k1 === slices.length - 1,
    });
    k0 = k1;
  }
  // footprint boxes along the way, for walking round it (tiles)
  const blockers = [];
  for (let s = 0; s <= L + 0.01; s += 0.35) {
    const [x, y] = toFloor(at(Math.min(L, s)));
    blockers.push({ ci: x, cj: y, L: HALF * 2 * M * 0.72, D: HALF * 2 * M * 0.72 });
  }
  for (const [s, b] of [
    [0, -1],
    [L, 1],
  ]) {
    const c = at(s),
      t = tangent(s);
    const [x, y] = toFloor([c[0] + t[0] * b * HALF * 0.6, c[1] + t[1] * b * HALF * 0.6]);
    blockers.push({ ci: x, cj: y, L: HALF * 1.4 * M, D: HALF * 1.4 * M });
  }
  // where it stands on the floor (tiles): the spine's points pushed out by half the width either way
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (const sl of slices)
    for (const sg of [-1, 1]) {
      const x = sl.P[0] + sl.n[0] * sg * HALF * M * sl.w,
        y = sl.P[1] + sl.n[1] * sg * HALF * M * sl.w;
      box[0] = Math.min(box[0], x);
      box[1] = Math.min(box[1], y);
      box[2] = Math.max(box[2], x);
      box[3] = Math.max(box[3], y);
    }
  // a place by it: `f` of the way along (0..1), on the side `side` (-1: the spine's left, 1: its right), `d` metres out
  // from the middle (0.5: on the seat, in the middle of its depth; past 1.1: on the floor in front of it); facing out
  // from the back (a unit vector on the floor)
  const seat = (f, side, d = 0.5) => {
    const s = Math.max(0.3, Math.min(L - 0.3, f * L)),
      c = at(s),
      t = tangent(s),
      n = [-t[1], t[0]];
    const [i, j] = toFloor([c[0] + n[0] * side * d, c[1] + n[1] * side * d]);
    return { i, j, face: [n[0] * side, n[1] * side] };
  };
  return { pieces, blockers, box, seat };
}

// ---------- drawing ----------
const rgb = ([r, g, b], k, add = 0) =>
  `rgb(${Math.max(0, Math.min(255, Math.round(r * k + add)))},${Math.max(0, Math.min(255, Math.round(g * k + add)))},${Math.max(0, Math.min(255, Math.round(b * k + add)))})`;

// Everything about a piece that does not depend on the camera, worked out once: its points in the room, its quads
// with their outward normals, materials and quilting, and its leaves' feet and tips.
function geometry(piece) {
  if (piece.geo) return piece.geo;
  const M = piece.M,
    slices = piece.slices,
    W = SECTION.length;
  // the planter stops short of the ends: there the back's top is closed in velvet
  const closed = sl => sl.w < 1 || sl.s < 0.16 || sl.s > piece.L - 0.3;
  const P = new Float64Array(slices.length * W * 3);
  slices.forEach((sl, k) =>
    SECTION.forEach((c, m) => {
      const z =
        closed(sl) &&
        (c.m === "soil" || c.m === "lip" || (c.m === null && c.z > 0.7) || (c.y > 0 && Math.abs(c.y) < 0.11))
          ? 0.8
          : c.z;
      // on the inside of a tight bend the section is squeezed so it does not fold over itself
      let y = c.y * sl.w;
      if (sl.inner && y * sl.inner > 0 && Math.abs(y) > sl.room * 0.5) {
        const r = sl.room;
        y =
          Math.sign(y) *
          (r * 0.5 + (Math.abs(y) - r * 0.5) * Math.max(0.2, Math.min(1, (r * 0.5) / Math.max(1e-6, HALF - r * 0.5))));
      }
      const o = (k * W + m) * 3;
      P[o] = sl.P[0] + sl.n[0] * y * M;
      P[o + 1] = sl.P[1] + sl.n[1] * y * M;
      P[o + 2] = z * M;
    }),
  );
  const quads = [];
  for (let k = 0; k + 1 < slices.length; k++) {
    const groove = slices[k].grooveNext,
      sl = slices[k];
    for (let m = 0; m + 1 < W; m++) {
      const shut = closed(slices[k]) && closed(slices[k + 1]) && (SECTION[m].m === "soil" || SECTION[m].m === "lip");
      const mat =
        groove && SECTION[m].m !== "soil" && SECTION[m].m !== "lip" && SECTION[m].m !== "plinth"
          ? "seam"
          : shut
            ? "top"
            : SECTION[m].m;
      if (!mat) continue;
      const ids = [k * W + m, k * W + m + 1, (k + 1) * W + m + 1, (k + 1) * W + m];
      const q = ids.map(i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]);
      // the normal from the quad (two diagonals), turned outward by the section's own direction
      const d1 = [q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]],
        d2 = [q[3][0] - q[1][0], q[3][1] - q[1][1], q[3][2] - q[1][2]];
      let n = [d1[1] * d2[2] - d1[2] * d2[1], d1[2] * d2[0] - d1[0] * d2[2], d1[0] * d2[1] - d1[1] * d2[0]];
      const sy = -(SECTION[m + 1].z - SECTION[m].z),
        sz = SECTION[m + 1].y - SECTION[m].y;
      if (n[0] * sl.n[0] * sy + n[1] * sl.n[1] * sy + n[2] * sz < 0) n = n.map(v => -v);
      const len = Math.hypot(...n);
      if (len < 1e-9) continue;
      // a quilted look: each module a little darker towards its joints
      const sMid = (sl.s + slices[k + 1].s) / 2;
      const puff =
        mat === "seat" || mat === "back" || mat === "top"
          ? 1 - 0.08 * Math.pow(Math.cos((sMid * Math.PI * 6) / piece.L), 2)
          : 1;
      quads.push({
        ids,
        mat,
        n: [n[0] / len, n[1] / len, n[2] / len],
        c: [0, 1, 2].map(i => (q[0][i] + q[1][i] + q[2][i] + q[3][i]) / 4),
        puff,
      });
    }
  }
  const plants = piece.plants.map(pl => {
    const [bx, by] = pl.P,
      bz = 0.77 * M;
    return {
      kind: pl.kind,
      base: [bx, by, bz],
      leaves: pl.leaves.map(l => {
        const ce = Math.cos(l.up),
          len = l.len * M;
        return {
          l,
          tip: [bx + Math.cos(l.phi) * ce * len, by + Math.sin(l.phi) * ce * len, bz + Math.sin(l.up) * len],
        };
      }),
    };
  });
  return (piece.geo = { P, quads, plants, n: slices.length * W });
}
// the velvet's colours, quantised so a turn reuses the same strings
const colours = new Map();
function colour(mat, k2, add) {
  const q = Math.round(k2 * 80),
    a = Math.round(add / 2),
    key = `${mat}|${q}|${a}`;
  let c = colours.get(key);
  if (!c) colours.set(key, (c = rgb(MATERIAL[mat], q / 80, a * 2)));
  return c;
}
const LEAF_FLAT = { spiky: ["#5f7a71", "#6f8a80"], dusty: ["#8a9b96", "#97a7a1"] };

// The shape of one piece for the camera's current turn. V: { px, depth, VC, VS, PX, ZPX, ctx, exact }.
// (exact: the camera stands, the piece is painted once into a picture, so leaves get their gradients; while it turns
// the shape is made every frame, and the leaves are flat in their middle colour.)
export function sofaShape(piece, V) {
  const { px, depth, VC, VS, PX, ZPX, ctx } = V,
    M = piece.M,
    K = ZPX ? PX / ZPX : 1.25;
  // light from the upper left and above, in the turned axes (u, v, z), and the direction to the viewer
  const LU = 0.45,
    LV = -0.55,
    LZ = 1.0,
    LN = Math.hypot(LU, LV, LZ);
  const CN = Math.hypot(1, 1, K);
  const items = [],
    bb = [Infinity, Infinity, -Infinity, -Infinity];
  const grow = ([x, y]) => {
    if (x < bb[0]) bb[0] = x;
    if (y < bb[1]) bb[1] = y;
    if (x > bb[2]) bb[2] = x;
    if (y > bb[3]) bb[3] = y;
  };
  const key = (x, y, z) => depth(x, y) + K * z;
  const G = geometry(piece),
    slices = piece.slices;
  // every point on screen once
  const SX = new Float64Array(G.n),
    SY = new Float64Array(G.n);
  for (let i = 0; i < G.n; i++) {
    const [x, y] = px(G.P[i * 3], G.P[i * 3 + 1], G.P[i * 3 + 2]);
    SX[i] = x;
    SY[i] = y;
    if (x < bb[0]) bb[0] = x;
    if (y < bb[1]) bb[1] = y;
    if (x > bb[2]) bb[2] = x;
    if (y > bb[3]) bb[3] = y;
  }
  const E = 0.32; // each quad a hair larger than itself, so no hairline shows between neighbours
  for (const Q of G.quads) {
    const [nx, ny, nz] = Q.n,
      nu = nx * VC - ny * VS,
      nv = nx * VS + ny * VC;
    const facing = (nu + nv + K * nz) / CN;
    if (facing <= 0.005) continue; // turned away from the viewer
    const lit = Math.max(0, (nu * LU + nv * LV + nz * LZ) / LN);
    let k2 = 0.5 + 0.6 * lit,
      add = 0;
    if (Q.mat !== "lip" && Q.mat !== "soil" && Q.mat !== "plinth") {
      add = 34 * Math.pow(1 - facing, 3);
      k2 *= Q.puff;
    } // velvet sheen at grazing angles
    const [a, b, c, d] = Q.ids,
      mx = (SX[a] + SX[b] + SX[c] + SX[d]) / 4,
      my = (SY[a] + SY[b] + SY[c] + SY[d]) / 4;
    // (the corners all one way round on screen, so quads of a colour can be filled together without holes where they
    // overlap)
    const area = (SX[c] - SX[a]) * (SY[d] - SY[b]) - (SY[c] - SY[a]) * (SX[d] - SX[b]);
    const pts = new Float64Array(8),
      ids = area >= 0 ? [a, b, c, d] : [d, c, b, a];
    for (let k = 0; k < 4; k++) {
      const i = ids[k],
        dx = SX[i] - mx,
        dy = SY[i] - my,
        l = Math.hypot(dx, dy) || 1;
      pts[2 * k] = SX[i] + (dx / l) * E;
      pts[2 * k + 1] = SY[i] + (dy / l) * E;
    }
    items.push({ key: key(Q.c[0], Q.c[1], Q.c[2]), quad: pts, fill: colour(Q.mat, k2, add) });
  }
  // the plants
  for (const pl of G.plants) {
    const [bx, by, bz] = pl.base;
    const leaves = pl.leaves
      .map(({ l, tip }) => ({ l, tip, k: key(tip[0], tip[1], tip[2]) }))
      .sort((p, q) => p.k - q.k);
    const parts = [];
    const B = px(bx, by, bz);
    grow(B);
    for (const { l, tip } of leaves) {
      const T = px(tip[0], tip[1], tip[2]);
      grow(T);
      const dx = T[0] - B[0],
        dy = T[1] - B[1],
        d = Math.hypot(dx, dy) || 1,
        nx = -dy / d,
        ny = dx / d;
      const w = l.wid * M * PX * 0.9,
        mx = B[0] + dx * 0.45 + nx * l.bend * d * 0.3,
        my = B[1] + dy * 0.45 + ny * l.bend * d * 0.3;
      const path = new Path2D();
      if (pl.kind === "moss") {
        path.arc(T[0], T[1], w * 0.9, 0, Math.PI * 2);
        parts.push({ path, fill: l.tone < 0.33 ? "#3f5730" : l.tone < 0.66 ? "#557040" : "#6b8a4c" });
        continue;
      }
      path.moveTo(B[0], B[1]);
      if (pl.kind === "spiky") {
        path.quadraticCurveTo(mx + nx * w, my + ny * w, T[0], T[1]);
        path.quadraticCurveTo(mx - nx * w, my - ny * w, B[0], B[1]);
      } else {
        // dusty miller: a broad leaf with a wavy edge
        const W2 = w * 1.2;
        path.bezierCurveTo(
          B[0] + dx * 0.2 + nx * W2,
          B[1] + dy * 0.2 + ny * W2,
          T[0] - dx * 0.25 + nx * W2 * 0.9,
          T[1] - dy * 0.25 + ny * W2 * 0.9,
          T[0],
          T[1],
        );
        path.bezierCurveTo(
          T[0] - dx * 0.25 - nx * W2 * 0.9,
          T[1] - dy * 0.25 - ny * W2 * 0.9,
          B[0] + dx * 0.2 - nx * W2,
          B[1] + dy * 0.2 - ny * W2,
          B[0],
          B[1],
        );
      }
      let fill;
      if (V.exact) {
        fill = ctx.createLinearGradient(B[0], B[1], T[0], T[1]);
        if (pl.kind === "spiky") {
          fill.addColorStop(0, l.tone < 0.5 ? "#3f5a52" : "#4d665c");
          fill.addColorStop(0.5, l.tone < 0.5 ? "#7f9a92" : "#8aa39a");
          fill.addColorStop(1, l.tone < 0.4 ? "#bccbc6" : "#a9bdb5");
        } else {
          fill.addColorStop(0, "#5f716b");
          fill.addColorStop(0.55, l.tone < 0.5 ? "#8fa19b" : "#9aaba5");
          fill.addColorStop(1, "#bcc8c4");
        }
      } else fill = LEAF_FLAT[pl.kind][l.tone < 0.5 ? 0 : 1];
      parts.push({
        path,
        fill,
        stroke: V.exact ? (pl.kind === "spiky" ? "rgba(40,60,52,.35)" : "rgba(110,125,120,.45)") : null,
      });
    }
    items.push({ key: key(bx, by, bz) + 0.01, parts });
  }
  items.sort((a, b) => a.key - b.key);
  // the quads in order, those next to each other in it of one colour in one path, filled once
  const parts = [];
  let run = null;
  for (const it of items) {
    if (!it.quad) {
      run = null;
      parts.push(...it.parts);
      continue;
    }
    if (!run || run.fill !== it.fill) {
      run = { path: new Path2D(), fill: it.fill };
      parts.push(run);
    }
    const q = it.quad,
      p = run.path;
    p.moveTo(q[0], q[1]);
    p.lineTo(q[2], q[3]);
    p.lineTo(q[4], q[5]);
    p.lineTo(q[6], q[7]);
    p.closePath();
  }
  // the footprint, for sorting against other things and people (tiles, turned axes), and the shadow on the floor
  // (the footprint: the box round the piece on the floor, tiles)
  let x0 = Infinity,
    x1 = -Infinity,
    y0 = Infinity,
    y1 = -Infinity;
  const outline = [];
  for (const sl of piece.slices) {
    for (const sgn of [-1, 1]) {
      const x = sl.P[0] + sl.n[0] * sgn * HALF * M * sl.w,
        y = sl.P[1] + sl.n[1] * sgn * HALF * M * sl.w;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  for (const sl of piece.slices)
    outline.push([sl.P[0] + sl.n[0] * HALF * M * sl.w * 1.06, sl.P[1] + sl.n[1] * HALF * M * sl.w * 1.06]);
  for (const sl of [...piece.slices].reverse())
    outline.push([sl.P[0] - sl.n[0] * HALF * M * sl.w * 1.06, sl.P[1] - sl.n[1] * HALF * M * sl.w * 1.06]);
  const shadow = new Path2D();
  outline.forEach(([x, y], i) => {
    const [sx, sy] = px(x + 0.06, y + 0.06, 0);
    i ? shadow.lineTo(sx, sy) : shadow.moveTo(sx, sy);
  });
  shadow.closePath();
  const mid = piece.slices[piece.slices.length >> 1].P;
  return {
    d: depth(mid[0], mid[1]),
    bb,
    parts,
    fp: [x0, x1, y0, y1, 0, 0.82 * M + 0.3 * M],
    ground: [{ path: shadow, fill: "rgba(12,8,4,.32)", stroke: "rgba(12,8,4,.12)" }],
  };
}
