// What is in front of what on v2's map (app.js): the still shapes in order (orderShapes, once a turn of the camera),
// and the people of a frame slipped in among them (order).
import { VC, VS, PX, ROBOT_H, px, depth } from "./projection.js";

// Every shape has its footprint on the floor (a box along the room's own axes, in tiles) and its heights:
// fp = [x0, x1, y0, y1, z0, z1]. Sorting by the middles alone fails for long things next to short ones (a long table
// beside a wall came over the wall), so the order is worked out pair by pair for the shapes that overlap on screen,
// in every frame of a turn as well: two footprints apart along x (or y) have a wall between them, and the one on the
// far side of it, seen from the camera at its angle now, is drawn first; if the footprints overlap, the lower one
// first; if they overlap in height too, the one whose middle is farther. The pairs are then put in an order that keeps
// every one of them (a topological sort, nearest-middle-first among the ready ones).
export const fpOf = (x0, y0, x1, y1, z0, z1) => [x0, x1, y0, y1, z0, z1];
// What is in front of what, for two shapes: -2 / 2 sure (a first / b first), -1 / 1 a guess (the two cut into each
// other, so the farther middle goes first).
// - A building plane (a wall, glass, what hangs on a wall: `plane` {ax: 0 along x / 1 along y, c: where, lo..hi: its
//   length}) and furniture: the furniture is on the side its middle is on, even pushed into the wall.
// - Two walls at a corner or a T: the one whose face the other's end meets stands behind it, seen from that side; at
//   an L corner the taller goes first. Two parallel planes: by where they stand.
// - Else the axis the two are most clearly apart along (each may be pushed into the other a little, fpE); along it
//   the one on the camera's side is in front (any such axis gives the same answer wherever the two overlap on screen).
function guess(a, b) {
  const A = a.fp,
    B = b.fp;
  if (!A || !B) return a.d <= b.d ? -1 : 1;
  const cl = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const ax = (B[0] + B[1]) / 2,
    ay = (B[2] + B[3]) / 2,
    bx = (A[0] + A[1]) / 2,
    by = (A[2] + A[3]) / 2;
  const da = depth(cl(ax, A[0], A[1]), cl(ay, A[2], A[3])),
    db = depth(cl(bx, B[0], B[1]), cl(by, B[2], B[3]));
  if (Math.abs(da - db) > 1e-6) return da < db ? -1 : 1;
  return A[4] + A[5] <= B[4] + B[5] ? -1 : 1;
}
function rel(a, b) {
  // (what stands under a flight of stairs, the counter, is behind all of that flight, however the camera turns: their
  // boxes overlap in height, the slope between them is not a box)
  const sa = a.src,
    sb = b.src;
  if (sa && sb) {
    if (sa.under && sa.under === sb.flight) return -2;
    if (sb.under && sb.under === sa.flight) return 2;
  }
  const A = a.fp,
    B = b.fp;
  if (A && B) {
    const DX = VC + VS,
      DY = VC - VS;
    let best = -Infinity,
      dir = 0,
      apart = 0,
      split = false;
    const axis = (a0, a1, b0, b1, D) => {
      const g1 = b0 - a1,
        g2 = a0 - b1; // a below b / b below a along this axis
      const g = Math.max(g1, g2),
        d = g1 >= g2 ? (D > 0 ? -1 : 1) : D > 0 ? 1 : -1;
      if (g > best) {
        best = g;
        dir = d;
      }
      if (g >= 0.02) {
        if (apart && apart !== d) split = true;
        apart = d;
      }
    };
    if (Math.abs(DX) > 1e-3) axis(A[0], A[1], B[0], B[1], DX);
    if (Math.abs(DY) > 1e-3) axis(A[2], A[3], B[2], B[3], DY);
    axis(A[4], A[5], B[4], B[5], 1);
    // apart along two axes that disagree: the two do not overlap on screen at all (pictures wider than their place
    // on the floor may still touch): no sure order
    if (split) return dir;
    if (best >= 0.02) return 2 * dir; // clearly apart
    // touching or cut into each other: a building plane decides first, then the axis within what may be pushed in
    if (a.plane || b.plane) {
      const r = planeRel(a, b, DX, DY);
      if (r) return r;
    }
    if (best >= -Math.max(0.01, a.fpE || 0, b.fpE || 0)) return 2 * dir;
    // cut into each other: a guess, along the axis they go into each other least (a chair pushed under a table is on
    // the side of the table it stands out of)
    return dir;
  }
  return guess(a, b);
}
const before = (a, b) => (rel(a, b) < 0 ? -1 : 1);
// p: a plane shape, o: the other; from p's side: -2 p first, 2 o first, 0 not decided here
function planeSide(p, o, DX, DY) {
  const P = p.plane,
    d = P.ax === 0 ? DX : DY;
  if (Math.abs(d) < 1e-3) return 0;
  const f = o.fp,
    mid = P.ax === 0 ? (f[0] + f[1]) / 2 : (f[2] + f[3]) / 2;
  const lo = P.ax === 0 ? f[2] : f[0],
    hi = P.ax === 0 ? f[3] : f[1];
  if (Math.abs(mid - P.c) < 0.02 || hi < P.lo - 0.05 || lo > P.hi + 0.05) return 0; // on the plane, or beside its end
  const near = mid > P.c === d > 0 ? -1 : 1;
  // going right through the plane (a column a wall runs into): no sure side, the side of its middle is a guess
  const a0 = P.ax === 0 ? f[0] : f[2],
    a1 = P.ax === 0 ? f[1] : f[3];
  if (Math.min(a1 - P.c, P.c - a0) > 0.1) return near;
  return 2 * near;
}
function planeRel(a, b, DX, DY) {
  const pa = a.plane,
    pb = b.plane;
  if (pa && pb) {
    if (pa.ax === pb.ax) {
      const along = Math.min(pa.hi, pb.hi) - Math.max(pa.lo, pb.lo);
      if (Math.abs(pa.c - pb.c) < 0.004) {
        // one plane: overlapping, or apart along it
        if (along <= 0.02) return 0;
        // (one over the other on a wall: the lower first, what stands out of the wall above hangs over what is below)
        if (a.fp[5] <= b.fp[4] + 0.02) return -2;
        if (b.fp[5] <= a.fp[4] + 0.02) return 2;
        return guess(a, b);
      }
      if (along < -0.2) return 0;
      const d = pa.ax === 0 ? DX : DY;
      if (Math.abs(d) < 1e-3) return 0;
      return pa.c < pb.c === d > 0 ? -2 : 2;
    }
    const inA = pb.c > pa.lo + 0.15 && pb.c < pa.hi - 0.15,
      inB = pa.c > pb.lo + 0.15 && pa.c < pb.hi - 0.15;
    if (inA && !inB) return planeSide(a, b, DX, DY);
    if (inB && !inA) return -planeSide(b, a, DX, DY);
    // an L corner: the two cut into each other where they meet, no sure answer; the taller first is the better guess
    if (Math.abs(a.fp[5] - b.fp[5]) > 0.05) return a.fp[5] > b.fp[5] ? -1 : 1;
    return guess(a, b);
  }
  return pa ? planeSide(a, b, DX, DY) : -planeSide(b, a, DX, DY);
}
const CELL = 48;
const cellKey = (cx, cy) => (cx + 4096) * 8192 + (cy + 4096);
function eachCell(bb, f) {
  const x0 = Math.floor(bb[0] / CELL),
    x1 = Math.floor(bb[2] / CELL),
    y0 = Math.floor(bb[1] / CELL),
    y1 = Math.floor(bb[3] / CELL);
  for (let cx = x0; cx <= x1; cx++) for (let cy = y0; cy <= y1; cy++) f(cellKey(cx, cy));
}
const overlaps = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
export function orderShapes(shapes) {
  const n = shapes.length,
    grid = new Map();
  shapes.forEach((s, k) =>
    eachCell(s.bb, key => {
      let a = grid.get(key);
      if (!a) grid.set(key, (a = []));
      a.push(k);
    }),
  );
  // sure relations are kept always; guesses (two shapes cutting into each other) where they do not clash with sure ones
  const succ = Array.from({ length: n }, () => []),
    weak = Array.from({ length: n }, () => []);
  const indeg = new Int32Array(n),
    wdeg = new Int32Array(n),
    mark = new Int32Array(n).fill(-1);
  // A box on the floor shows on screen as a six-sided outline whose sides run along the screen directions of x, y and
  // z, the same for every box: two such outlines overlap only if their spans across those three directions all do.
  // Only shapes overlapping that way are put in order between them (two shapes merely near each other could tie the
  // order into rings for nothing). Pictures may stand out of their box a little: a wider margin for them.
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
  const span = shapes.map(sh => {
    const f = sh.fp;
    if (!f) return null;
    const r = [Infinity, -Infinity, Infinity, -Infinity, Infinity, -Infinity];
    for (const x of [f[0], f[1]])
      for (const y of [f[2], f[3]])
        for (const z of [f[4], f[5]]) {
          const [sx, sy] = px(x, y, z);
          for (let k = 0; k < 3; k++) {
            const d = sx * NS[k][0] + sy * NS[k][1];
            if (d < r[2 * k]) r[2 * k] = d;
            if (d > r[2 * k + 1]) r[2 * k + 1] = d;
          }
        }
    return r;
  });
  const touch = (i, j) => {
    const a = span[i],
      b = span[j];
    if (!a || !b) return true;
    const m = shapes[i].sprite || shapes[j].sprite ? 3 : 1.5;
    for (let k = 0; k < 6; k += 2) if (a[k + 1] < b[k] - m || b[k + 1] < a[k] - m) return false;
    return true;
  };
  for (let k = 0; k < n; k++) {
    const A = shapes[k];
    eachCell(A.bb, key => {
      for (const j of grid.get(key)) {
        if (j === k || mark[j] === k) continue;
        mark[j] = k;
        if (j < k) continue; // each pair once
        const B = shapes[j];
        if (!overlaps(A.bb, B.bb) || !touch(k, j)) continue;
        const r = rel(A, B);
        if (r === -2) {
          succ[k].push(j);
          indeg[j]++;
        } else if (r === 2) {
          succ[j].push(k);
          indeg[k]++;
        } else if (r < 0) {
          weak[k].push(j);
          wdeg[j]++;
        } else {
          weak[j].push(k);
          wdeg[k]++;
        }
      }
    });
  }
  // Kahn's sort on the sure relations; among the ready shapes first those no guess makes wait, the farthest first.
  // A cycle of sure relations (rare: three boxes overlapping round in a ring) is broken at the shape with the fewest
  // still to wait for.
  const d = k => shapes[k].d;
  const heap = () => {
    const h = [];
    return {
      h,
      push(k) {
        h.push(k);
        let i = h.length - 1;
        while (i > 0) {
          const p = (i - 1) >> 1;
          if (d(h[p]) <= d(h[i])) break;
          [h[p], h[i]] = [h[i], h[p]];
          i = p;
        }
      },
      pop() {
        const top = h[0],
          last = h.pop();
        if (h.length) {
          h[0] = last;
          let i = 0;
          for (;;) {
            const l = 2 * i + 1,
              r = l + 1;
            let m = i;
            if (l < h.length && d(h[l]) < d(h[m])) m = l;
            if (r < h.length && d(h[r]) < d(h[m])) m = r;
            if (m === i) break;
            [h[m], h[i]] = [h[i], h[m]];
            i = m;
          }
        }
        return top;
      },
    };
  };
  const clean = heap(),
    waiting = heap(),
    done = new Uint8Array(n),
    inClean = new Uint8Array(n),
    list = [],
    pos = new Int32Array(n);
  const ready = k => {
    if (wdeg[k] === 0) {
      clean.push(k);
      inClean[k] = 1;
    } else waiting.push(k);
  };
  for (let k = 0; k < n; k++) if (!indeg[k]) ready(k);
  while (list.length < n) {
    let k = -1;
    while (clean.h.length && k < 0) {
      const c = clean.pop();
      if (!done[c]) k = c;
    }
    while (k < 0 && waiting.h.length) {
      const c = waiting.pop();
      if (!done[c]) k = c;
    }
    if (k < 0) {
      let best = -1;
      for (let q = 0; q < n; q++)
        if (!done[q] && (best < 0 || indeg[q] < indeg[best] || (indeg[q] === indeg[best] && d(q) < d(best)))) best = q;
      k = best;
    }
    done[k] = 1;
    pos[k] = list.length;
    list.push(shapes[k]);
    for (const j of succ[k]) if (!done[j] && --indeg[j] === 0) ready(j);
    for (const j of weak[k])
      if (!done[j] && --wdeg[j] === 0 && indeg[j] === 0 && !inClean[j]) {
        clean.push(j);
        inClean[j] = 1;
      }
  }
  // the cells again, now by place in the order, for slipping people in; and what must stay after each shape
  const byCell = new Map();
  list.forEach((s, k) =>
    eachCell(s.bb, key => {
      let a = byCell.get(key);
      if (!a) byCell.set(key, (a = []));
      a.push(k);
    }),
  );
  const after = list.map(() => []);
  for (let k = 0; k < n; k++) for (const j of succ[k]) after[pos[k]].push(pos[j]);
  return { list, grid: byCell, after };
}
// The people of a frame go into the order of the shapes by a sort of their own, made afresh each frame: the shapes'
// sure relations (from the shapes' order, view.after), each person after every shape surely behind them and before
// every shape surely in front of them, of two people overlapping on screen the farther first; among what is ready,
// the shapes in their own order and each person at their place in it (just after the last shape behind them). So a
// person far behind a row of booths and a wall, with a shape behind them that the order put late, no longer drags
// the booths and the wall after them over the people in front of the wall.
// Returns the steps of the frame: [0, shape index] or [1, person].
export function order(people, view) {
  const shapes = view.shapes,
    n = shapes.length,
    P = people.length,
    N = n + P;
  const indeg = new Int32Array(N),
    extra = new Map(),
    pri = new Float64Array(N);
  for (let k = 0; k < n; k++) {
    pri[k] = k;
    for (const j of view.after[k]) indeg[j]++;
  }
  const edge = (a, b) => {
    let l = extra.get(a);
    if (!l) extra.set(a, (l = []));
    l.push(b);
    indeg[b]++;
  };
  people.forEach((rb, m) => {
    // (most people sit or stand still most of the time: a person's relations to the shapes are worked out when they
    // move or the view changes, and kept meanwhile)
    const sit = !!((rb.sitAt && !rb.moving) || rb.scoot),
      z = rb.z || 0,
      id = n + m;
    let c = rb.ord;
    if (!c || c.view !== view || c.i !== rb.i || c.j !== rb.j || c.z !== z || c.sit !== sit) {
      // (a person sitting: a thin column, so that a table or a panel right in front of their seat is clearly in front)
      const r = sit ? 0.06 : 0.22,
        me = { fp: fpOf(rb.i - r, rb.j - r, rb.i + r, rb.j + r, z, z + 3.2), d: rb.d };
      const [x, y] = rb.at,
        bb = [x - 30, y - ROBOT_H - 12, x + 30, y + 4],
        before = [],
        after = [];
      let lo = 0;
      const seen = new Set();
      eachCell(bb, key => {
        for (const k of view.grid.get(key) || []) {
          if (seen.has(k)) continue;
          seen.add(k);
          const s = shapes[k];
          if (!overlaps(bb, s.bb)) continue;
          // (the seat of the chair a person sits on: under them, whatever the boxes say)
          if (
            sit &&
            s.src &&
            s.src.seatPiece &&
            rb.i >= s.fp[0] &&
            rb.i <= s.fp[1] &&
            rb.j >= s.fp[2] &&
            rb.j <= s.fp[3]
          ) {
            before.push(k);
            if (k + 1 > lo) lo = k + 1;
            continue;
          }
          // (somebody on the flight between the floors: on its steps, over what stands under it)
          // (and behind the glass of its open side, the east one, when that side is the nearer to the camera)
          if (rb.onFlight && s.src && s.src.flight && s.src.side && depth(rb.i + 1, rb.j) > depth(rb.i, rb.j)) {
            after.push(k);
            continue;
          }
          if (rb.onFlight && s.src && (s.src.flight || s.src.under)) {
            before.push(k);
            if (k + 1 > lo) lo = k + 1;
            continue;
          }
          const q = rel(s, me);
          if (q < 0 && k + 1 > lo) lo = k + 1;
          if (q === -2) before.push(k);
          else if (q === 2) after.push(k);
        }
      });
      c = rb.ord = { view, i: rb.i, j: rb.j, z, sit, lo, before, after };
    }
    for (const k of c.before) edge(k, id);
    for (const k of c.after) edge(id, k);
    pri[id] = c.lo - 0.5;
  });
  // people among themselves: of two overlapping on screen, the farther first
  for (let a = 0; a < P; a++)
    for (let b = a + 1; b < P; b++) {
      const A = people[a].at,
        B = people[b].at;
      if (Math.abs(A[0] - B[0]) >= 60 || Math.abs(A[1] - B[1]) >= ROBOT_H) continue;
      if (people[a].d <= people[b].d) edge(n + a, n + b);
      else edge(n + b, n + a);
    }
  // Kahn's sort, the smallest place first among the ready; a ring (rare) broken at the waiting one with the smallest place
  const heap = [],
    done = new Uint8Array(N),
    out = [];
  const push = k => {
    heap.push(k);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (pri[heap[p]] <= pri[heap[i]]) break;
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
        if (l < heap.length && pri[heap[l]] < pri[heap[m]]) m = l;
        if (r < heap.length && pri[heap[r]] < pri[heap[m]]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  for (let k = 0; k < N; k++) if (!indeg[k]) push(k);
  let left = N,
    scan = 0;
  while (left) {
    if (!heap.length) {
      while (done[scan]) scan++;
      let best = -1;
      for (let k = scan; k < N; k++) if (!done[k] && (best < 0 || pri[k] < pri[best])) best = k;
      indeg[best] = 0;
      push(best);
    }
    const k = pop();
    if (done[k]) continue;
    done[k] = 1;
    left--;
    out.push(k < n ? [0, k] : [1, people[k - n]]);
    if (k < n) for (const j of view.after[k]) if (!done[j] && --indeg[j] === 0) push(j);
    const ex = extra.get(k);
    if (ex) for (const j of ex) if (!done[j] && --indeg[j] === 0) push(j);
  }
  return out;
}
