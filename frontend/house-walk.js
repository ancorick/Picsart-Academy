// @ts-nocheck  (not typed yet: 9 places the type checker cannot follow. To take it on: remove this line, npm run types)
import { inRoom, footprint, sidePoint } from "./house-layout.js";

const SOFT = new Set(["chair", "sofa", "armchair"]);
export const CELL = 0.5,
  SPEED = 1.3,
  BACK_IN = 1.8,
  MAX_AWAY = 1;
const REST = [15, 75],
  STAY = [5, 12],
  PATROL_PAUSE = [0.5, 3],
  PATROL_MIN = 7;
export const ACTS = [
  ["coffee", 6, 10],
  ["coffee", 6, 10],
  ["stretch", 3, 4],
  ["look", 2, 3],
];
const BREAK_FIRST = [8, 25],
  BREAK_GAP = [40, 90],
  ROAM_FIRST = [15, 25],
  ROAM_GAP = [50, 100];
const atSeat = rb => !rb.life && rb.i === rb.seat.i && rb.j === rb.seat.j;

export function walkGrid(L, roomId) {
  const r = L.byId[roomId];
  const busy = L.objects
    .filter(o => o.room === roomId && !o.flat)
    .map(o => {
      const [a, b, c, d] = footprint(o),
        m = o.piece === "chair" || o.code ? 0.22 : 0.3;
      return [a - m, b - m, c + m, d + m];
    });
  const hard = L.objects.filter(o => o.room === roomId && !o.flat && !SOFT.has(o.piece) && !o.code).map(footprint);
  const ni = Math.ceil(r.w / CELL),
    nj = Math.ceil(r.d / CELL),
    free = new Uint8Array(ni * nj);
  for (let x = 0; x < ni; x++)
    for (let y = 0; y < nj; y++) {
      const i = r.i0 + (x + 0.5) * CELL,
        j = r.j0 + (y + 0.5) * CELL;
      free[y * ni + x] =
        inRoom(r, i, j, 0.45) && !busy.some(([a, b, c, d]) => i > a && i < c && j > b && j < d) ? 1 : 0;
    }
  const part = new Int32Array(ni * nj).fill(-1);
  let n = 0;
  for (let c = 0; c < ni * nj; c++) {
    if (!free[c] || part[c] >= 0) continue;
    const todo = [c];
    part[c] = n;
    while (todo.length) {
      const k = todo.pop(),
        x = k % ni,
        y = (k - x) / ni;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx,
          ny = y + dy,
          nk = ny * ni + nx;
        if (nx >= 0 && ny >= 0 && nx < ni && ny < nj && free[nk] && part[nk] < 0) {
          part[nk] = n;
          todo.push(nk);
        }
      }
    }
    n++;
  }
  return { r, ni, nj, free, part, hard };
}

// The innermost room at a tile point (rooms can be nested, like the Aquarium inside the General zone).
export function roomAtPoint(L, i, j) {
  let best = null;
  for (const r of L.rooms)
    if (r.kind !== "coming" && inRoom(r, i, j) && (!best || r.w * r.d < best.w * best.d)) best = r;
  return best;
}

// One walking grid for the whole floor: rooms are walkable away from their walls, doors cut through
// the walls, and an open door (open: true) joins two pieces of one room along a whole edge.
export function walkGridAll(L) {
  const rooms = L.rooms.filter(r => r.kind !== "coming");
  const walled = rooms.filter(r => r.walls !== false);
  // the plan is packed tighter than the old house, so furniture keeps a smaller margin
  // chairs are not obstacles: a person standing up just pushes the chair aside
  // A thin piece (a glass wall is 0.16 tiles) could slip between two cell centres (0.5 apart) and be walked through, so every
  // piece blocks at least 0.6 tiles across.
  const busy = L.objects
    .filter(o => !o.flat && o.piece !== "chair" && !o.code && !o.passable)
    .map(o => {
      let [a, b, c, d] = footprint(o);
      const mg = 0.12,
        MIN = 0.6;
      if (c - a < MIN) {
        const k = (MIN - (c - a)) / 2;
        a -= k;
        c += k;
      }
      if (d - b < MIN) {
        const k = (MIN - (d - b)) / 2;
        b -= k;
        d += k;
      }
      return [a - mg, b - mg, c + mg, d + mg];
    });
  const hard = L.objects.filter(o => !o.flat && !SOFT.has(o.piece) && !o.code).map(footprint);
  const i0 = Math.floor(Math.min(...rooms.map(r => r.i0))) - 1,
    j0 = Math.floor(Math.min(...rooms.map(r => r.j0))) - 1;
  const i1 = Math.ceil(Math.max(...rooms.map(r => r.i0 + r.w))) + 1,
    j1 = Math.ceil(Math.max(...rooms.map(r => r.j0 + r.d))) + 1;
  const ni = Math.ceil((i1 - i0) / CELL),
    nj = Math.ceil((j1 - j0) / CELL),
    free = new Uint8Array(ni * nj);
  // the cells whose centre lies inside a piece of furniture, marked piece by piece (testing every piece for every
  // cell was most of the time this took)
  const taken = new Uint8Array(ni * nj);
  for (const [a, b, c, d] of busy) {
    const xa = Math.max(0, Math.floor((a - i0) / CELL - 0.5)),
      xb = Math.min(ni - 1, Math.ceil((c - i0) / CELL - 0.5));
    const ya = Math.max(0, Math.floor((b - j0) / CELL - 0.5)),
      yb = Math.min(nj - 1, Math.ceil((d - j0) / CELL - 0.5));
    for (let x = xa; x <= xb; x++)
      for (let y = ya; y <= yb; y++) {
        const i = i0 + (x + 0.5) * CELL,
          j = j0 + (y + 0.5) * CELL;
        if (i > a && i < c && j > b && j < d) taken[y * ni + x] = 1;
      }
  }
  for (let x = 0; x < ni; x++)
    for (let y = 0; y < nj; y++) {
      const i = i0 + (x + 0.5) * CELL,
        j = j0 + (y + 0.5) * CELL;
      if (taken[y * ni + x]) continue;
      const here = rooms.filter(r => inRoom(r, i, j));
      if (!here.length) continue;
      if (here.some(r => r.walls !== false && !inRoom(r, i, j, 0.45))) continue;
      if (walled.some(r => !here.includes(r) && inRoom(r, i, j, -0.7))) continue;
      free[y * ni + x] = 1;
    }
  // Is (i, j) within 0.45 tiles of a wall of a walled room, a stretch of its side that no door or open edge cuts?
  // A door band must not open the cells of the walls that meet the door's side (at the corners of an open edge
  // people used to walk through the end of the neighbouring wall).
  const PAD = 0.45;
  const nearWall = (i, j) =>
    walled.some(q => {
      if (!inRoom(q, i, j, -PAD)) return false;
      const sides = [
        ["j0", Math.abs(j - q.j0), i - q.i0, q.w],
        ["j1", Math.abs(j - q.j0 - q.d), i - q.i0, q.w],
        ["i0", Math.abs(i - q.i0), j - q.j0, q.d],
        ["i1", Math.abs(i - q.i0 - q.w), j - q.j0, q.d],
      ];
      return sides.some(
        ([side, dist, along, len]) =>
          dist < PAD &&
          along > -PAD &&
          along < len + PAD &&
          !q.doors.some(d => d.side === side && Math.abs(along - d.at) <= (d.w || 1) - (d.open ? 0 : 0.25)),
      ); // keep off a door's jambs
    });
  for (const r of walled)
    for (const d of r.doors) {
      const [ci, cj] = sidePoint(r, d.side, d.at),
        alongJ = d.side[0] === "i";
      const half = (d.w || 1) - (d.open ? 0 : 0.1);
      // only the cells round the door: |along| <= half, |across| <= 1
      const hi = alongJ ? 1.0 : half,
        hj = alongJ ? half : 1.0;
      const xa = Math.max(0, Math.floor((ci - hi - i0) / CELL)),
        xb = Math.min(ni - 1, Math.ceil((ci + hi - i0) / CELL));
      const ya = Math.max(0, Math.floor((cj - hj - j0) / CELL)),
        yb = Math.min(nj - 1, Math.ceil((cj + hj - j0) / CELL));
      for (let x = xa; x <= xb; x++)
        for (let y = ya; y <= yb; y++) {
          const i = i0 + (x + 0.5) * CELL,
            j = j0 + (y + 0.5) * CELL;
          const along = alongJ ? j - cj : i - ci,
            across = alongJ ? i - ci : j - cj;
          if (Math.abs(along) <= half && Math.abs(across) <= 1.0 && !taken[y * ni + x] && !nearWall(i, j))
            free[y * ni + x] = 1;
        }
    }
  const part = new Int32Array(ni * nj).fill(-1);
  let n = 0;
  for (let c = 0; c < ni * nj; c++) {
    if (!free[c] || part[c] >= 0) continue;
    const todo = [c];
    part[c] = n;
    while (todo.length) {
      const k = todo.pop(),
        x = k % ni,
        y = (k - x) / ni;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx,
          ny = y + dy,
          nk = ny * ni + nx;
        if (nx >= 0 && ny >= 0 && nx < ni && ny < nj && free[nk] && part[nk] < 0) {
          part[nk] = n;
          todo.push(nk);
        }
      }
    }
    n++;
  }
  // The chairs: free to step on (one's own chair is walked to and from, and in a tight row there is no other way), but
  // a way round them is taken where there is one, and nobody stops to stand on one: the cells a chair stands on cost
  // much more to cross (findPath), and are no standing room (crowd.js).
  const soft = new Uint8Array(ni * nj);
  for (const o of L.objects) {
    if (o.piece !== "chair" || o.flat || o.noDraw) continue;
    const [a, b, c, d] = footprint(o),
      mg = 0.14;
    const xa = Math.max(0, Math.floor((a - mg - i0) / CELL - 0.5)),
      xb = Math.min(ni - 1, Math.ceil((c + mg - i0) / CELL - 0.5));
    const ya = Math.max(0, Math.floor((b - mg - j0) / CELL - 0.5)),
      yb = Math.min(nj - 1, Math.ceil((d + mg - j0) / CELL - 0.5));
    for (let x = xa; x <= xb; x++)
      for (let y = ya; y <= yb; y++) {
        const i = i0 + (x + 0.5) * CELL,
          j = j0 + (y + 0.5) * CELL;
        if (i > a - mg && i < c + mg && j > b - mg && j < d + mg) soft[y * ni + x] = 1;
      }
  }
  return { r: { i0, j0, w: ni * CELL, d: nj * CELL }, ni, nj, free, part, hard, soft };
}

const cellOf = (g, i, j) => [Math.floor((i - g.r.i0) / CELL), Math.floor((j - g.r.j0) / CELL)];
const centre = (g, x, y) => [g.r.i0 + (x + 0.5) * CELL, g.r.j0 + (y + 0.5) * CELL];
const ok = (g, x, y) => x >= 0 && y >= 0 && x < g.ni && y < g.nj && g.free[y * g.ni + x] === 1;

// Does the straight step from (i, j) to the cell's centre stay clear of every piece? Tested exactly (the segment
// against each footprint, a hair smaller), not at sample points: a thin piece (a low partition 0.14 m thick) slipped
// between the points, and people stepped through it to the nearest free cell on its far side. (A piece the step starts
// inside does not count: the person is leaving it.)
function clearStep(g, i, j, x, y) {
  const [ci, cj] = centre(g, x, y),
    di = ci - i,
    dj = cj - j;
  for (const [p0, q0, u0, v0] of g.hard) {
    const p = p0 + 0.02,
      q = q0 + 0.02,
      u = u0 - 0.02,
      v = v0 - 0.02;
    if (u <= p || v <= q || (i > p && i < u && j > q && j < v)) continue;
    let t0 = 0,
      t1 = 1,
      hit = true;
    for (const [d, lo, hi, o] of [
      [di, p, u, i],
      [dj, q, v, j],
    ]) {
      if (Math.abs(d) < 1e-12) {
        if (o <= lo || o >= hi) {
          hit = false;
          break;
        }
        continue;
      }
      let ta = (lo - o) / d,
        tb = (hi - o) / d;
      if (ta > tb) [ta, tb] = [tb, ta];
      t0 = Math.max(t0, ta);
      t1 = Math.min(t1, tb);
      if (t0 >= t1) {
        hit = false;
        break;
      }
    }
    if (hit) return false;
  }
  return true;
}

export function nearestFree(g, i, j, part = -1) {
  const [cx, cy] = cellOf(g, i, j);
  for (let rad = 0; rad < 12; rad++) {
    let best = null;
    for (let x = cx - rad; x <= cx + rad; x++)
      for (let y = cy - rad; y <= cy + rad; y++) {
        if (
          Math.max(Math.abs(x - cx), Math.abs(y - cy)) !== rad ||
          !ok(g, x, y) ||
          (part >= 0 && g.part[y * g.ni + x] !== part) ||
          !clearStep(g, i, j, x, y)
        )
          continue;
        const [a, b] = centre(g, x, y),
          d = Math.hypot(a - i, b - j);
        if (!best || d < best[2]) best = [x, y, d];
      }
    if (best) return [best[0], best[1]];
  }
  return null;
}

const SOFT_COST = 8; // (a cell a chair stands on: as far as eight cells of floor)
export function findPath(g, from, to) {
  const s = nearestFree(g, ...from),
    t = s && nearestFree(g, ...to, g.part[s[1] * g.ni + s[0]]);
  if (!s || !t) return null;
  const key = (x, y) => y * g.ni + x,
    goal = key(...t);
  const open = heap(),
    gs = new Map([[key(...s), 0]]),
    prev = new Map(),
    shut = new Set();
  open.push([0, ...s]);
  const h = (x, y) => Math.hypot(x - t[0], y - t[1]);
  while (open.size()) {
    const [, x, y] = open.pop(),
      kc = key(x, y);
    if (shut.has(kc)) continue;
    shut.add(kc);
    if (kc === goal) {
      const cells = [[x, y]];
      for (let c = kc; prev.has(c);) {
        c = prev.get(c);
        cells.unshift([c % g.ni, Math.floor(c / g.ni)]);
      }
      return simplify(
        g,
        cells.map(([a, b]) => centre(g, a, b)),
      );
    }
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) {
        if ((!dx && !dy) || !ok(g, x + dx, y + dy) || (dx && dy && (!ok(g, x + dx, y) || !ok(g, x, y + dy)))) continue;
        const nk = key(x + dx, y + dy),
          cost = gs.get(kc) + (dx && dy ? Math.SQRT2 : 1) + (g.soft && g.soft[nk] ? SOFT_COST : 0);
        if (cost >= (gs.get(nk) ?? Infinity)) continue;
        gs.set(nk, cost);
        prev.set(nk, kc);
        open.push([cost + h(x + dx, y + dy), x + dx, y + dy]);
      }
  }
  return null;
}

function heap() {
  const a = [];
  const up = k => {
    while (k) {
      const p = (k - 1) >> 1;
      if (a[p][0] <= a[k][0]) break;
      [a[p], a[k]] = [a[k], a[p]];
      k = p;
    }
  };
  const down = k => {
    for (;;) {
      let m = k;
      const l = 2 * k + 1,
        r = l + 1;
      if (l < a.length && a[l][0] < a[m][0]) m = l;
      if (r < a.length && a[r][0] < a[m][0]) m = r;
      if (m === k) return;
      [a[m], a[k]] = [a[k], a[m]];
      k = m;
    }
  };
  return {
    size: () => a.length,
    push: v => {
      a.push(v);
      up(a.length - 1);
    },
    pop: () => {
      const top = a[0],
        end = a.pop();
      if (a.length) {
        a[0] = end;
        down(0);
      }
      return top;
    },
  };
}

function simplify(g, pts) {
  if (pts.length < 3) return pts;
  // A straight stretch may replace several grid steps only if every point on it is on a free cell and keeps clear of
  // furniture and walls (a long diagonal used to clip the end of a thin wall between two free cells).
  const M = 0.1;
  const clear = (a, b) => {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (CELL / 3));
    const lo0 = Math.min(a[0], b[0]) - M,
      hi0 = Math.max(a[0], b[0]) + M,
      lo1 = Math.min(a[1], b[1]) - M,
      hi1 = Math.max(a[1], b[1]) + M;
    const near = g.hard.filter(([p, q, u, v]) => u > lo0 && p < hi0 && v > lo1 && q < hi1);
    for (let k = 1; k < n; k++) {
      const i = a[0] + ((b[0] - a[0]) * k) / n,
        j = a[1] + ((b[1] - a[1]) * k) / n,
        [x, y] = cellOf(g, i, j);
      if (!ok(g, x, y) || (g.soft && g.soft[y * g.ni + x])) return false; // (no straight cut over a chair)
      if (near.some(([p, q, u, v]) => i > p - M && i < u + M && j > q - M && j < v + M)) return false;
    }
    return true;
  };
  const out = [pts[0]];
  let at = 0;
  while (at < pts.length - 1) {
    let next = pts.length - 1;
    while (next > at + 1 && !clear(pts[at], pts[next])) next--;
    out.push(pts[next]);
    at = next;
  }
  return out;
}

export const pathLength = pts =>
  pts.reduce((n, p, k) => (k ? n + Math.hypot(p[0] - pts[k - 1][0], p[1] - pts[k - 1][1]) : 0), 0);

// Floor plan only: how people visit other rooms.
const VISIT_STAY = [25, 60];
const CALM = { visitP: 0.5, maxVisitors: 8, floorAway: 3 };

export function createLife(rng = Math.random, onMove = null) {
  const grids = new Map(),
    breaks = new Map();
  let layout = null,
    clock = 0,
    roamAt = null,
    roamed = false,
    all = null;
  const mood = { ...CALM }; // how much people roam: see `tune`
  const between = ([a, b]) => a + rng() * (b - a);
  const grid = room => {
    if (!grids.has(room)) grids.set(room, walkGrid(layout, room));
    return grids.get(room);
  };
  // the floor plan walks on one grid for the whole floor, the old house on one grid per room
  const gridFor = rb => (layout.floor ? all || (all = walkGridAll(layout)) : grid(rb.room));
  const groupOf = id => (layout.byId[id] || {}).group || id;

  // Keeps rb.room in step with where the person stands and reports every change of room.
  function track(rb) {
    let r = roomAtPoint(layout, rb.i, rb.j);
    if (!r) {
      rb.out = true;
      return;
    }
    // an open zone without walls (Managers) only counts once the person stops there, not on the way through
    if (r.walls === false && rb.moving && r.nested) r = layout.byId[r.nested];
    rb.out = false;
    if (r.id === rb.room) return;
    const from = rb.room;
    rb.room = r.id;
    if (onMove) onMove(rb, from, r.id);
  }

  function visitTarget(rb, robots, spots) {
    const taken = new Set(robots.filter(x => x !== rb && x.life && x.life.spot).map(x => x.life.spot));
    const mine = groupOf(rb.room);
    const free = spots.filter(s => s.kind !== "door" && groupOf(s.room) !== mine && !taken.has(s));
    if (!free.length) return null;
    // pick the room first, so a room with many free chairs does not take every trip
    const rooms = [...new Set(free.map(s => groupOf(s.room)))];
    const g = rooms[Math.floor(rng() * rooms.length)];
    const list = free.filter(s => groupOf(s.room) === g);
    const s = list[Math.floor(rng() * list.length)];
    return { spot: s, at: [s.i, s.j], pose: s.kind, exact: s.kind === "sofa" || s.kind === "desk", visit: true };
  }

  function trip(rb, target, then, exact = false) {
    const g = gridFor(rb);
    const path = findPath(g, [rb.i, rb.j], target);
    if (!path) return false;
    rb.life = {
      ...(rb.life || {}),
      path: exact ? [...path, target] : path,
      at: 0,
      speed: SPEED,
      then,
      pose: null,
      t: 0,
    };
    return true;
  }

  function goBack(rb, fast) {
    const seat = [rb.seat.i, rb.seat.j];
    const g = gridFor(rb),
      path = findPath(g, [rb.i, rb.j], seat);
    if (!path) {
      home(rb);
      return;
    }
    const full = [...path, seat],
      len = pathLength([[rb.i, rb.j], ...full]);
    rb.life = {
      path: full,
      at: 0,
      speed: fast ? Math.max(SPEED, len / BACK_IN) : SPEED,
      then: "seat",
      pose: null,
      fast,
      t: 0,
    };
  }

  function home(rb) {
    rb.i = rb.seat.i;
    rb.j = rb.seat.j;
    rb.life = null;
    rb.moving = false;
    rb.pose = null;
    rb.rest = between(REST);
    if (layout && layout.floor && !rb.helper) track(rb);
  }

  function pickTarget(rb, robots, spots) {
    const taken = new Set(robots.filter(x => x !== rb && x.life && x.life.spot).map(x => x.life.spot));
    const sitting = robots.filter(x => x.waiting);
    const mine = spots.filter(
      s =>
        s.room === rb.room &&
        (s.kind === "coffee" || s.kind === "sofa") &&
        !taken.has(s) &&
        !sitting.some(x => Math.hypot(x.spot.i - s.i, x.spot.j - s.j) < 0.9),
    );
    const mates = robots.filter(
      x => x !== rb && x.room === rb.room && !x.helper && !x.life && x.look === "idle" && x.seat,
    );
    const g = gridFor(rb),
      here = nearestFree(g, rb.i, rb.j),
      part = here ? g.part[here[1] * g.ni + here[0]] : -1;
    const chat = m => {
      const c = nearestFree(g, m.i, m.j, part);
      return c && [g.r.i0 + (c[0] + 0.5) * CELL, g.r.j0 + (c[1] + 0.5) * CELL];
    };
    const choices = [
      ...mine.map(s => ({ spot: s, at: [s.i, s.j], pose: s.kind, exact: s.kind === "sofa" })),
      ...mates
        .slice(0, 2)
        .map(m => ({ at: chat(m), pose: "chat", mate: m }))
        .filter(c => c.at),
    ];
    return choices.length ? choices[Math.floor(rng() * choices.length)] : null;
  }

  function takeBreaks(robots) {
    const rooms = new Set(robots.filter(r => r.seat).map(r => r.room));
    for (const room of rooms) {
      const b =
        breaks.get(room) ||
        (breaks.set(room, { next: clock + between(BREAK_FIRST), actor: null, until: 0 }), breaks.get(room));
      if (b.actor) {
        const a = b.actor,
          busy = !["idle", "report"].includes(a.look) || !!a.life || !robots.includes(a);
        if (clock < b.until && !busy) continue;
        a.act = null;
        b.actor = null;
        b.next = clock + between(BREAK_GAP);
      }
      if (clock < b.next) continue;
      const pool = robots.filter(
        r =>
          r.room === room &&
          r.seat &&
          !r.seat.standing &&
          !r.back &&
          !r.helper &&
          atSeat(r) &&
          ["idle", "report"].includes(r.look),
      );
      if (!pool.length) {
        b.next = clock + 10;
        continue;
      }
      const [act, lo, hi] = ACTS[Math.floor(rng() * ACTS.length)];
      b.actor = pool[Math.floor(rng() * pool.length)];
      b.actor.act = act;
      b.until = clock + between([lo, hi]);
    }
  }

  function roam(robots, rests) {
    const waiting = robots.filter(r => r.waiting);
    if (!waiting.length || !rests.length) return;
    if (waiting.some(r => r.life || !r.arrived)) {
      roamAt = null;
      return;
    }
    if (roamAt === null) {
      roamAt = clock + between(roamed ? ROAM_GAP : ROAM_FIRST);
      return;
    }
    if (clock < roamAt) return;
    roamAt = null;
    roamed = true;
    const free = freeRests(robots, rests);
    if (!free.length) return;
    sendTo(waiting[Math.floor(rng() * waiting.length)], free[Math.floor(rng() * free.length)]);
  }

  // A walker goes to a far free point of the floor, waits a moment and goes on, so he passes through every corridor and room.
  function patrol(rb, dt) {
    if (rb.life && rb.life.then === "patrol" && !rb.moving && rb.life.path && rb.life.at >= rb.life.path.length) {
      rb.life = null;
      rb.pose = null;
      rb.rest = between(PATROL_PAUSE);
    }
    if (rb.life) return;
    rb.rest = (rb.rest ?? 0) - dt;
    if (rb.rest > 0) return;
    const g = gridFor(rb),
      here = nearestFree(g, rb.i, rb.j);
    if (!here) {
      rb.rest = 2;
      return;
    }
    const part = g.part[here[1] * g.ni + here[0]];
    for (let k = 0; k < 40; k++) {
      const x = Math.floor(rng() * g.ni),
        y = Math.floor(rng() * g.nj);
      if (!ok(g, x, y) || g.part[y * g.ni + x] !== part) continue;
      const [ti, tj] = centre(g, x, y);
      if (Math.hypot(ti - rb.i, tj - rb.j) < PATROL_MIN) continue;
      if (trip(rb, [ti, tj], "patrol")) return;
    }
    rb.rest = 2;
  }

  function step(dt, robots, L, spots) {
    if (L !== layout) {
      layout = L;
      grids.clear();
      breaks.clear();
      all = null;
    }
    clock += dt;
    takeBreaks(robots);
    roam(robots, L.rests || []);
    const away = new Map(),
      maxAway = L.floor ? mood.floorAway : MAX_AWAY;
    let starts = 1,
      visitors = 0;
    for (const rb of robots)
      if (rb.life && !rb.helper && !(rb.seat && rb.seat.patrol)) away.set(rb.room, (away.get(rb.room) || 0) + 1);
    for (const rb of robots) if (rb.life && rb.life.visit) visitors++;
    for (const rb of robots) {
      if (rb.helper) {
        walkHelper(rb, dt);
        continue;
      }
      if (!rb.seat) continue;
      if (rb.seat.patrol) {
        patrol(rb, dt);
        move(rb, dt);
        continue;
      }
      const off = rb.life || rb.i !== rb.seat.i || rb.j !== rb.seat.j;
      if (rb.look === "working") {
        if (off && !(rb.life && rb.life.fast)) goBack(rb, true);
      } else if (rb.look === "error" || rb.look === "stopped" || rb.look === "paused") {
        if (rb.life) {
          rb.life.path = null;
          rb.life.pose = null;
          rb.life.held = true;
        }
        rb.moving = false;
        continue;
      } else if (rb.look === "idle" && rb.life && rb.life.held) {
        goBack(rb, false);
      } else if (rb.look === "idle" && !rb.life && !rb.act) {
        rb.rest = (rb.rest ?? between(REST)) - dt;
        if (rb.rest <= 0 && starts > 0 && (away.get(rb.room) || 0) < maxAway) {
          starts--;
          const visit = L.floor && !rb.seat.stay && visitors < mood.maxVisitors && rng() < mood.visitP;
          const t = (visit && visitTarget(rb, robots, spots)) || pickTarget(rb, robots, spots);
          if (t && trip(rb, t.at, "stay", t.exact)) {
            rb.life.spot = t.spot || null;
            rb.life.stay = between(t.visit ? VISIT_STAY : STAY);
            rb.life.goal = t.pose;
            rb.life.visit = !!t.visit;
            if (t.visit) visitors++;
            away.set(rb.room, (away.get(rb.room) || 0) + 1);
          } else rb.rest = between(REST);
        } else if (rb.rest <= 0) rb.rest = between(REST);
      } else if (rb.look !== "idle" && rb.life && rb.life.then !== "seat") goBack(rb, true);
      move(rb, dt);
    }
  }

  function move(rb, dt) {
    const lf = rb.life;
    if (!lf) {
      rb.moving = false;
      return;
    }
    lf.t = (lf.t || 0) + dt;
    if (lf.fast && lf.t >= BACK_IN) return home(rb);
    if (lf.path && lf.at < lf.path.length) {
      let left = lf.speed * dt;
      while (left > 0 && lf.at < lf.path.length) {
        const [ti, tj] = lf.path[lf.at],
          di = ti - rb.i,
          dj = tj - rb.j,
          d = Math.hypot(di, dj);
        if (d <= left) {
          rb.i = ti;
          rb.j = tj;
          lf.at++;
          left -= d;
          continue;
        }
        rb.i += (di / d) * left;
        rb.j += (dj / d) * left;
        const sx = di - dj,
          sy = di + dj;
        rb.away = sy < 0;
        rb.awayFlip = sx > 0;
        rb.walkFlip = sx > 0;
        left = 0;
      }
      rb.moving = lf.at < lf.path.length;
      if (layout && layout.floor && !rb.helper) track(rb);
      if (!rb.moving) {
        if (lf.then === "seat") return home(rb);
        lf.pose = lf.goal === "sofa" ? "sofa" : lf.goal === "coffee" ? "coffee" : lf.goal === "desk" ? "desk" : "idle";
      }
      rb.pose = lf.pose;
      return;
    }
    rb.moving = false;
    rb.pose = lf.pose;
    if (lf.then === "stay") {
      lf.stay -= dt;
      if (lf.stay <= 0) goBack(rb, false);
    }
  }

  function walkHelper(rb, dt) {
    if (!rb.spot) return;
    if (!rb.life && !rb.arrived && rb.entry) {
      rb.i = rb.entry[0];
      rb.j = rb.entry[1];
      const g = grid(rb.room),
        path = findPath(g, rb.entry, [rb.spot.i, rb.spot.j]);
      if (path)
        rb.life = { path: [...path, [rb.spot.i, rb.spot.j]], at: 0, speed: SPEED * 1.4, then: "here", pose: null };
      else arrive(rb);
    }
    if (rb.life) {
      move(rb, dt);
      if (!rb.moving) arrive(rb);
    }
  }
  function arrive(rb) {
    rb.life = null;
    rb.arrived = true;
    rb.moving = false;
    rb.i = rb.spot.i;
    rb.j = rb.spot.j;
    rb.pose = rb.spot.pose || null;
    if (rb.spot.flip !== undefined) rb.flip = !!rb.spot.flip;
  }

  function sendTo(rb, spot) {
    rb.spot = spot;
    rb.entry = [rb.i, rb.j];
    rb.arrived = false;
    rb.life = null;
    rb.pose = null;
  }

  function still(robots) {
    for (const rb of robots) {
      if (rb.helper) {
        if (rb.spot) arrive(rb);
        continue;
      }
      rb.act = null;
      if (rb.seat) home(rb);
    }
  }

  function send(robots, L, n) {
    if (L !== layout) {
      layout = L;
      grids.clear();
      all = null;
    }
    const spots = L.spots;
    let sent = 0;
    const away = new Map();
    for (const rb of robots)
      if (rb.life && !rb.helper && !(rb.seat && rb.seat.patrol)) away.set(rb.room, (away.get(rb.room) || 0) + 1);
    for (const rb of robots) {
      if (sent >= n) break;
      if (rb.helper || !rb.seat || rb.life || rb.look !== "idle" || (away.get(rb.room) || 0) >= MAX_AWAY) continue;
      const t = pickTarget(rb, robots, spots);
      if (t && trip(rb, t.at, "stay", t.exact)) {
        rb.life.spot = t.spot || null;
        rb.life.stay = 1e9;
        rb.life.goal = t.pose;
        away.set(rb.room, (away.get(rb.room) || 0) + 1);
        sent++;
      }
    }
    return sent;
  }

  // A lesson: the person walks to a free desk of the room it is held in and stays there until `dismiss` (the schedule
  // ends the lesson), then walks back to their own seat. Returns false if there is no way there.
  function attend(rb, spot) {
    if (!rb.seat || rb.helper || rb.life || !layout) return false;
    if (!trip(rb, [spot.i, spot.j], "stay", true)) return false;
    Object.assign(rb.life, { spot, stay: Infinity, goal: "desk", lesson: true });
    return true;
  }
  function dismiss(rb) {
    if (rb.life && rb.life.lesson) {
      rb.life.lesson = false;
      rb.life.stay = 0;
      if (!rb.moving && rb.life.path && rb.life.at >= rb.life.path.length) goBack(rb, false);
    }
  }

  // A person sent out of the room (a lesson takes the room): walks to the spot and waits there until `recall`.
  function leave(rb, spot) {
    if (!rb.seat || rb.helper || rb.life || !layout) return false;
    if (!trip(rb, [spot.i, spot.j], "stay", true)) return false;
    Object.assign(rb.life, { spot: null, stay: Infinity, goal: "stand", away: true });
    return true;
  }
  // ...and walks back to their own seat from wherever they stand (the caller puts them at the spot first)
  function recall(rb) {
    rb.life = null;
    rb.moving = false;
    goBack(rb, false);
  }

  // How much people wander (visitP: the chance a trip goes to another room, maxVisitors: how many at once, floorAway: how
  // many of a room are away at once); without arguments the usual calm.
  const tune = (o = {}) => Object.assign(mood, CALM, o);

  // the furniture changed (admin editor): walking grids are rebuilt on the next trip
  const invalidate = () => {
    grids.clear();
    all = null;
  };

  return { step, still, send, sendTo, attend, dismiss, leave, recall, tune, invalidate, grid: room => grid(room) };
}

export function freeRests(robots, rests) {
  const near = (x, r) =>
    Math.hypot(x.i - r.i, x.j - r.j) < 0.9 ||
    (x.life && x.life.spot && Math.hypot(x.life.spot.i - r.i, x.life.spot.j - r.j) < 0.9);
  return rests.filter(
    r => !robots.some(x => (x.helper && x.spot === r) || (!x.helper && x.room === r.room && near(x, r))),
  );
}

const perch = x =>
  x.pose === "sofa" && !x.moving && ((x.life && x.life.spot && x.life.spot.on) || (x.arrived && x.spot && x.spot.on));
const box = x => (x.piece ? footprint(x) : [x.i - 0.05, x.j - 0.05, x.i + 0.05, x.j + 0.05]);
const mid = x => {
  if (x.piece) return x.ci + x.cj;
  const on = perch(x);
  return on ? on[0] + on[1] + 0.05 : x.i + x.j + (x.pose === "sofa" ? 0.6 : 0);
};

// Must A be drawn before C (1), after it (-1), or does it not matter (0)? Two things whose screen spans do not overlap
// never touch; otherwise the one wholly in front (south or east) of the other goes later.
function relation(A, C) {
  if (A.l >= C.r || C.l >= A.r) return 0;
  const [ai0, aj0, ai1, aj1] = A.b,
    [ci0, cj0, ci1, cj1] = C.b;
  const cFront = ci0 >= ai1 - 0.05 || cj0 >= aj1 - 0.05,
    aFront = ai0 >= ci1 - 0.05 || aj0 >= cj1 - 0.05;
  return cFront && !aFront ? 1 : aFront && !cFront ? -1 : 0;
}
const entry = x => {
  const b = box(x),
    d = x.i - x.j;
  return { x, b, m: mid(x), l: x.piece ? b[0] - b[3] : d - 0.7, r: x.piece ? b[2] - b[1] : d + 0.7 };
};

// The furniture of a room never moves, so its sorted list and the order between every two pieces are worked out once
// per objects array (the caller keeps the same array while the layout stays the same); each frame only the people
// are placed among them. Before, every frame compared every pair, a few milliseconds per frame on the first floor.
const staticOrder = new WeakMap();
function prepare(objects) {
  let c = staticOrder.get(objects);
  if (c) return c;
  const flat = objects.filter(o => o.flat).sort((a, b) => mid(a) - mid(b));
  const items = objects
    .filter(o => !o.flat)
    .map(entry)
    .sort((a, b) => a.m - b.m);
  const before = items.map(() => []);
  for (let a = 0; a < items.length; a++)
    for (let k = a + 1; k < items.length; k++) {
      const r = relation(items[a], items[k]);
      if (r > 0) before[k].push(a);
      else if (r < 0) before[a].push(k);
    }
  c = { flat: flat.map(o => ({ o })), items, before };
  staticOrder.set(objects, c);
  return c;
}

export function drawOrder(objects, bots) {
  const st = prepare(objects);
  const people = bots.map(entry).sort((a, b) => a.m - b.m);
  // merge people into the sorted furniture (furniture first on a tie, as a stable sort of [furniture, people] did)
  const items = [],
    at = new Int32Array(st.items.length);
  let p = 0;
  st.items.forEach((it, k) => {
    while (p < people.length && people[p].m < it.m) items.push(people[p++]);
    at[k] = items.length;
    items.push(it);
  });
  while (p < people.length) items.push(people[p++]);
  const n = items.length,
    before = items.map(() => []);
  st.before.forEach((list, k) => {
    for (const q of list) before[at[k]].push(at[q]);
  });
  const obj = [];
  items.forEach((it, k) => {
    if (it.x.piece) obj.push(k);
  });
  items.forEach((B, bi) => {
    if (B.x.piece) return;
    for (const ci of obj) {
      const C = items[ci];
      // A person sitting on a chair is always drawn after that chair. The chair picture always faces the viewer, so
      // for a person who sits with their back to the viewer the depth sort alone would put the chair on top and hide them.
      if (C.x.piece === "chair") {
        const [a, b, c, d] = C.b;
        if (!(B.x.i < a - 0.2 || B.x.i > c + 0.2 || B.x.j < b - 0.2 || B.x.j > d + 0.2)) {
          before[bi].push(ci);
          continue;
        }
      }
      const r = ci < bi ? relation(C, B) : relation(B, C);
      if (r === 0) continue;
      const [first, last] = ci < bi ? (r > 0 ? [ci, bi] : [bi, ci]) : r > 0 ? [bi, ci] : [ci, bi];
      before[last].push(first);
    }
  });
  const out = [],
    mark = new Uint8Array(n);
  const visit = k => {
    if (mark[k]) return;
    mark[k] = 1;
    for (const q of before[k]) visit(q);
    out.push(items[k].x);
  };
  for (let k = 0; k < n; k++) visit(k);
  return [...st.flat, ...out.map(x => (x.piece ? { o: x } : { b: x }))];
}
