// @ts-nocheck
// Things put flat on a wall, drawn in code as one shape (see decal below). Sizes in tiles.
// What is put on a wall (a few hundred thin boxes: the graffiti's squares, the foam's bumps, the seams) as one shape
// drawn in code: the boxes stand apart on the wall face, so they need no sorting among themselves; each is painted
// as its face into the room, its top and the end the camera sees, layer by layer outwards (a mesh of boxes worked out
// their order afresh in every frame while the camera turned, and the room's walls slowed the turning down).
// n: the wall's outward normal; the shape shows while the wall stands up to its top (onWall)
const LU = 0.45,
  LV = -0.55,
  LZ = 1.0,
  LN = Math.hypot(LU, LV, LZ);
export function decal(list, n, flat) {
  const fp = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
  for (const { b } of list) {
    fp[0] = Math.min(fp[0], b[0]);
    fp[1] = Math.max(fp[1], b[2]);
    fp[2] = Math.min(fp[2], b[1]);
    fp[3] = Math.max(fp[3], b[3]);
    fp[4] = Math.min(fp[4], b[4]);
    fp[5] = Math.max(fp[5], b[5]);
  }
  // how far out of the wall each box stands (its face into the room): the ones nearer the wall first, the higher first
  const ax = n[0] ? 0 : 1,
    out = b => (n[0] ? (n[0] > 0 ? -b[0] : b[2]) : n[1] > 0 ? -b[1] : b[3]);
  const base = list.slice().sort((p, q) => out(p.b) - out(q.b) || q.b[4] - p.b[4]);
  // Thick things (a shelf, the mugs standing on it, a duct) are boxes with a top and an end, and those hide one
  // another. Of two boxes apart in height the lower may go first, apart in depth the one nearer the wall, apart along
  // the wall the one further from the camera; where only one of the two may go first, it does (where either may,
  // neither hides the other). (By depth out of the wall alone the mugs were painted before their shelf and sank under
  // its top, and a shelf's black underside lay over its board.) Two orders, for the camera on either side along the
  // wall; the flat ones keep their layers between them.
  const thickOf = b => (ax === 0 ? b[2] - b[0] : b[3] - b[1]);
  const orderFor = s => {
    const n = base.length,
      thick = base.map(it => thickOf(it.b) >= flat);
    if (!thick.some(Boolean)) return base;
    const e = 1e-6,
      U = b => (ax === 0 ? [b[1], b[3]] : [b[0], b[2]]);
    const after = base.map(() => []),
      need = new Array(n).fill(0);
    const edge = (a, b) => {
      after[a].push(b);
      need[b]++;
    }; // a before b
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        if (!thick[i] && !thick[j]) continue;
        const A = base[i].b,
          B = base[j].b,
          [a0, a1] = U(A),
          [b0, b1] = U(B),
          ao = out(A),
          bo = out(B),
          ai = ao - thickOf(A),
          bi = bo - thickOf(B);
        const aFirst = B[4] >= A[5] - e || bi >= ao - e || (s > 0 ? b0 >= a1 - e : a0 >= b1 - e);
        const bFirst = A[4] >= B[5] - e || ai >= bo - e || (s > 0 ? a0 >= b1 - e : b0 >= a1 - e);
        if (aFirst && !bFirst) edge(i, j);
        else if (bFirst && !aFirst) edge(j, i);
      }
    // (each in turn as soon as all that go before it are done, the earliest of the first order first; a ring of them,
    // if there is one, is broken at its earliest)
    const done = new Array(n).fill(false),
      res = [];
    for (let k = 0, from = 0; k < n; k++) {
      while (done[from]) from++;
      let pick = -1;
      for (let i = from; i < n; i++)
        if (!done[i] && need[i] === 0) {
          pick = i;
          break;
        }
      if (pick < 0) pick = from;
      done[pick] = true;
      res.push(base[pick]);
      for (const j of after[pick]) need[j]--;
    }
    return res;
  };
  const itemsP = orderFor(1),
    itemsM = itemsP === base ? base : orderFor(-1);
  const at = [(fp[0] + fp[1]) / 2, (fp[2] + fp[3]) / 2];
  // (its plane is the wall's face, whatever stands out of it: a wall's linings, one over another in bands of height,
  // are of one plane, and the map sorts them the lower first)
  const face = n[0] > 0 ? fp[1] : n[0] < 0 ? fp[0] : n[1] > 0 ? fp[3] : fp[2];
  const plane = ax === 0 ? { ax: 0, c: face, lo: fp[2], hi: fp[3] } : { ax: 1, c: face, lo: fp[0], hi: fp[1] };
  // The flat ones, made once as outlines in the wall's own plane (u along the wall, z up): a run of them at one depth
  // out of the wall (a layer), those of a colour in one outline; drawn through the wall plane's map on the screen, one
  // per layer (none worked out afresh per frame). The thick ones stay in between, in their order.
  const runsOf = items => {
    const runs = [];
    let layer = null,
      cur = null;
    for (const it of items) {
      const [x0, y0, x1, y1, z0, z1] = it.b,
        o = out(it.b),
        thick = ax === 0 ? x1 - x0 : y1 - y0;
      if (thick >= flat) {
        runs.push({ thick: it });
        layer = null;
        cur = null;
        continue;
      }
      if (!cur || Math.abs(o - layer) > 1e-6) {
        layer = o;
        cur = { f: n[0] > 0 ? x0 : n[0] < 0 ? x1 : n[1] > 0 ? y0 : y1, groups: new Map() };
        runs.push(cur);
      }
      const key = it.rgb.join(",");
      let g = cur.groups.get(key);
      if (!g) cur.groups.set(key, (g = { rgb: it.rgb, path: new Path2D() }));
      const [u0, u1] = ax === 0 ? [y0, y1] : [x0, x1];
      g.path.rect(u0, z0, u1 - u0, z1 - z0);
    }
    return runs;
  };
  const runsP = runsOf(itemsP),
    runsM = itemsM === itemsP ? runsP : runsOf(itemsM);
  return {
    kind: "custom",
    fp,
    at,
    onWall: n,
    bakeable: true,
    build(V) {
      const { px, depth, VC, VS } = V;
      const lit = (nx, ny) => {
        const nu = nx * VC - ny * VS,
          nv = nx * VS + ny * VC;
        return { show: nu + nv > 1e-9, k: 0.55 + 0.55 * Math.max(0, (nu * LU + nv * LV) / LN) };
      };
      const front = lit(-n[0], -n[1]),
        top = 0.55 + 0.55 * (LZ / LN);
      // the ends along the wall: the one turned to the camera
      const ends =
          ax === 0
            ? [
                [0, -1],
                [0, 1],
              ]
            : [
                [-1, 0],
                [1, 0],
              ],
        end = ends.map(([x, y]) => ({ x, y, ...lit(x, y) })).find(e => e.show);
      // (the camera on the +u side of the wall or the other: the order of the thick things along it)
      const plus = !end || (ax === 0 ? end.y > 0 : end.x > 0),
        items = plus ? itemsP : itemsM,
        runs = plus ? runsP : runsM;
      const col = (c, k) =>
        `rgb(${Math.min(255, c[0] * k) | 0},${Math.min(255, c[1] * k) | 0},${Math.min(255, c[2] * k) | 0})`;
      const bb = [Infinity, Infinity, -Infinity, -Infinity];
      for (const x of [fp[0], fp[1]])
        for (const y of [fp[2], fp[3]])
          for (const z of [fp[4], fp[5]]) {
            const [sx, sy] = px(x, y, z);
            bb[0] = Math.min(bb[0], sx - 1);
            bb[1] = Math.min(bb[1], sy - 1);
            bb[2] = Math.max(bb[2], sx + 1);
            bb[3] = Math.max(bb[3], sy + 1);
          }
      const quad = (g, pts, c) => {
        g.beginPath();
        g.moveTo(pts[0][0], pts[0][1]);
        for (let k = 1; k < 4; k++) g.lineTo(pts[k][0], pts[k][1]);
        g.closePath();
        g.fillStyle = c;
        g.fill();
      };
      // (the flat faces of one layer never overlap: those of a colour go into one path and are filled at once, a few
      // fills for the hundreds of a brick wall)
      // the wall plane's map (u, z) -> screen at the face coordinate f, read off px (and checked: the first floor seen
      // from the second is spread unevenly, then the old way)
      const u0 = ax === 0 ? fp[2] : fp[0],
        f0 = ax === 0 ? fp[0] : fp[2];
      const P0 = ax === 0 ? (f, u, z) => px(f, u, z) : (f, u, z) => px(u, f, z);
      const o = P0(f0, u0, 0),
        pu = P0(f0, u0 + 1, 0),
        pz = P0(f0, u0, 1),
        pf = P0(f0 + 1, u0, 0);
      const U = [pu[0] - o[0], pu[1] - o[1]],
        Z = [pz[0] - o[0], pz[1] - o[1]],
        F = [pf[0] - o[0], pf[1] - o[1]];
      const u1 = ax === 0 ? fp[3] : fp[1],
        f1 = ax === 0 ? fp[1] : fp[3];
      let affine = true;
      for (const [ff, uu, zz] of [
        [f1, u1, fp[5]],
        [f0, u1, fp[4]],
        [f1, u0, fp[5]],
      ]) {
        const q = P0(ff, uu, zz),
          x = o[0] + U[0] * (uu - u0) + Z[0] * zz + F[0] * (ff - f0),
          y = o[1] + U[1] * (uu - u0) + Z[1] * zz + F[1] * (ff - f0);
        if (Math.abs(q[0] - x) > 0.05 || Math.abs(q[1] - y) > 0.05) {
          affine = false;
          break;
        }
      }
      const fast = g => {
        for (const r of runs) {
          if (r.thick) {
            slow(g, [r.thick]);
            continue;
          }
          if (!front.show) continue;
          // (u, z) of the layer at f -> screen: o + U (u - u0) + Z z + F (f - f0)
          const df = r.f - f0;
          g.save();
          g.transform(U[0], U[1], Z[0], Z[1], o[0] - U[0] * u0 + F[0] * df, o[1] - U[1] * u0 + F[1] * df);
          for (const gr of r.groups.values()) {
            g.fillStyle = col(gr.rgb, front.k);
            g.fill(gr.path);
          }
          g.restore();
        }
      };
      const draw = g => (affine ? fast(g) : slow(g, items));
      const slow = (g, items) => {
        let layer = null,
          batch = new Map();
        const flush = () => {
          for (const [c, p] of batch) {
            g.fillStyle = c;
            g.fill(p);
          }
          batch = new Map();
        };
        for (const { b, rgb } of items) {
          const [x0, y0, x1, y1, z0, z1] = b,
            o = out(b),
            thick = ax === 0 ? x1 - x0 : y1 - y0;
          if (layer === null || Math.abs(o - layer) > 1e-6) {
            flush();
            layer = o;
          }
          // the face into the room (x or y where the box stands out of the wall the most)
          const f = n[0] > 0 ? x0 : n[0] < 0 ? x1 : n[1] > 0 ? y0 : y1;
          const P = ax === 0 ? (u, z) => px(f, u, z) : (u, z) => px(u, f, z);
          const [u0, u1] = ax === 0 ? [y0, y1] : [x0, x1];
          if (thick < flat) {
            // flat on the wall: its face is all
            if (!front.show) continue;
            const c = col(rgb, front.k);
            let p = batch.get(c);
            if (!p) batch.set(c, (p = new Path2D()));
            const q = [P(u0, z0), P(u1, z0), P(u1, z1), P(u0, z1)];
            p.moveTo(q[0][0], q[0][1]);
            p.lineTo(q[1][0], q[1][1]);
            p.lineTo(q[2][0], q[2][1]);
            p.lineTo(q[3][0], q[3][1]);
            p.closePath();
            continue;
          }
          flush();
          if (front.show) quad(g, [P(u0, z0), P(u1, z0), P(u1, z1), P(u0, z1)], col(rgb, front.k));
          quad(g, [px(x0, y0, z1), px(x1, y0, z1), px(x1, y1, z1), px(x0, y1, z1)], col(rgb, top));
          if (end) {
            const e = ax === 0 ? (end.y > 0 ? y1 : y0) : end.x > 0 ? x1 : x0;
            const E = ax === 0 ? (w, z) => px(w, e, z) : (w, z) => px(e, w, z),
              [w0, w1] = ax === 0 ? [x0, x1] : [y0, y1];
            quad(g, [E(w0, z0), E(w1, z0), E(w1, z1), E(w0, z1)], col(rgb, end.k));
          }
        }
        flush();
      };
      return { d: depth(at[0], at[1]), bb, fp, plane, parts: [{ draw }] };
    },
  };
}
