// The walking grid of a floor: rooms are walkable away from their walls, doors cut through the walls, an open edge joins
// two pieces of one room. Cells of half a tile. Made once for a floor (and again when the editor changes it).
import type { FloorModel, PlanObject, Room, RoomSide } from "../office/types";

export const CELL = 0.5;
/** what one sits on: stands in the way, but a step off it or on to it is no step through a thing */
const SEATS = new Set(["chair", "sofa", "armchair"]);

export interface Grid {
  /** the corner of cell 0 */
  readonly i0: number;
  readonly j0: number;
  readonly ni: number;
  readonly nj: number;
  /** 1: the cell's middle can be walked on */
  readonly free: Uint8Array;
  /** the connected piece of floor the cell is of, -1: none */
  readonly part: Int32Array;
  /** 1: a chair stands there: walked over when there is no other way, never stood on */
  readonly soft: Uint8Array;
  /** footprints no straight step may cross, four numbers each: x0, y0, x1, y1 */
  readonly hard: Float64Array;
  /** the walls of the rooms between their doors, a line each: x0, y0, x1, y1 */
  readonly walls: Float64Array;
  /** the largest part: the floor one can walk all over */
  readonly main: number;
  /**
   * The same floor as if the furniture could be stepped over, at a high price (soft): for who is shut in or out by a
   * thing the editor put across a door. They pass it there, never a wall.
   */
  readonly loose: Grid | null;
}
/** what a cell under furniture costs in `loose`, in chairs */
const OVER = 8;

/** Is the point in the room, `pad` inside its walls (or that much outside them, when negative)? */
export function inRoom(r: Room, i: number, j: number, pad = 0): boolean {
  const u = i - r.i0,
    v = j - r.j0;
  return u >= pad && v >= pad && u <= r.w - pad && v <= r.d - pad && u + v >= pad && u + v <= r.w + r.d - pad;
}

/** The innermost room at a point (rooms can be nested), or null. */
export function roomAt(L: Pick<FloorModel, "rooms">, i: number, j: number): Room | null {
  let best: Room | null = null;
  for (const r of L.rooms) if (inRoom(r, i, j) && (!best || r.w * r.d < best.w * best.d)) best = r;
  return best;
}

export const cellI = (g: Grid, x: number): number => g.i0 + (x + 0.5) * CELL;
export const cellJ = (g: Grid, y: number): number => g.j0 + (y + 0.5) * CELL;
/** the cell a point is in, -1 outside the grid */
export function cellAt(g: Grid, i: number, j: number): number {
  const x = Math.floor((i - g.i0) / CELL),
    y = Math.floor((j - g.j0) / CELL);
  return x < 0 || y < 0 || x >= g.ni || y >= g.nj ? -1 : y * g.ni + x;
}

/** People walk through it, though it is no chair, rug or door (a model's own chair). */
const through = (o: PlanObject): boolean => !o.solid && !o.flat && !o.passable && o.piece !== "chair";

const PAD = 0.45;
/** A side of a room: how far the point is from its line, how far along it, how long it is. */
function alongSide(r: Room, side: RoomSide, i: number, j: number): [away: number, along: number, len: number] {
  if (side === "j0") return [Math.abs(j - r.j0), i - r.i0, r.w];
  if (side === "j1") return [Math.abs(j - r.j0 - r.d), i - r.i0, r.w];
  if (side === "i0") return [Math.abs(i - r.i0), j - r.j0, r.d];
  return [Math.abs(i - r.i0 - r.w), j - r.j0, r.d];
}
const ROOM_SIDES: readonly RoomSide[] = ["j0", "j1", "i0", "i1"];
/** Is the point by a wall no door cuts there? A door's band must not open the cells of the walls that meet its side. */
function nearWall(walled: readonly Room[], i: number, j: number): boolean {
  for (const q of walled) {
    if (!inRoom(q, i, j, -PAD)) continue;
    for (const side of ROOM_SIDES) {
      const [away, along, len] = alongSide(q, side, i, j);
      if (away >= PAD || along <= -PAD || along >= len + PAD) continue;
      if (!q.doors.some(d => d.side === side && Math.abs(along - d.at) <= d.half - (d.open ? 0 : 0.25))) return true;
    }
  }
  return false;
}

export function buildGrid(L: Pick<FloorModel, "rooms" | "objects">): Grid {
  const rooms = L.rooms,
    walled = rooms.filter(r => r.walls);
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (const r of rooms) {
    x0 = Math.min(x0, r.i0);
    y0 = Math.min(y0, r.j0);
    x1 = Math.max(x1, r.i0 + r.w);
    y1 = Math.max(y1, r.j0 + r.d);
  }
  const i0 = Math.floor(x0) - 1,
    j0 = Math.floor(y0) - 1,
    ni = Math.ceil((Math.ceil(x1) + 1 - i0) / CELL),
    nj = Math.ceil((Math.ceil(y1) + 1 - j0) / CELL),
    free = new Uint8Array(ni * nj),
    taken = new Uint8Array(ni * nj),
    bare = new Uint8Array(ni * nj),
    soft = new Uint8Array(ni * nj);
  // the cells whose middle lies inside a box
  const mark = (into: Uint8Array, a: number, b: number, c: number, d: number): void => {
    const xa = Math.max(0, Math.floor((a - i0) / CELL - 0.5)),
      xb = Math.min(ni - 1, Math.ceil((c - i0) / CELL - 0.5)),
      ya = Math.max(0, Math.floor((b - j0) / CELL - 0.5)),
      yb = Math.min(nj - 1, Math.ceil((d - j0) / CELL - 0.5));
    for (let y = ya; y <= yb; y++)
      for (let x = xa; x <= xb; x++) {
        const i = i0 + (x + 0.5) * CELL,
          j = j0 + (y + 0.5) * CELL;
        if (i > a && i < c && j > b && j < d) into[y * ni + x] = 1;
      }
  };
  const hard: number[] = [];
  for (const o of L.objects) {
    if (o.flat) continue;
    const chair = o.piece === "chair",
      a = o.ci - o.L / 2,
      b = o.cj - o.D / 2,
      c = o.ci + o.L / 2,
      d = o.cj + o.D / 2;
    // (a chair is no obstacle: who stands up pushes it aside; but a way round it is taken where there is one)
    if (chair && o.drawn) mark(soft, a - 0.14, b - 0.14, c + 0.14, d + 0.14);
    if (chair || through(o)) continue;
    // (a passable door too: a straight cut never goes through its glass at a slant)
    if (!SEATS.has(o.piece)) hard.push(a, b, c, d);
    if (o.passable) continue;
    // a thin piece (a glass wall) could slip between two middles: everything blocks at least 0.6 across
    const ki = Math.max(0, (0.6 - (c - a)) / 2) + 0.12,
      kj = Math.max(0, (0.6 - (d - b)) / 2) + 0.12;
    mark(taken, a - ki, b - kj, c + ki, d + kj);
  }
  for (let y = 0; y < nj; y++)
    for (let x = 0; x < ni; x++) {
      const i = i0 + (x + 0.5) * CELL,
        j = j0 + (y + 0.5) * CELL;
      let inside = false,
        ok = true;
      for (const r of rooms) {
        const here = inRoom(r, i, j);
        if (here) inside = true;
        if (r.walls && (here ? !inRoom(r, i, j, PAD) : inRoom(r, i, j, -0.7))) {
          ok = false;
          break;
        }
      }
      if (inside && ok) bare[y * ni + x] = 1;
    }
  for (const r of walled)
    for (const d of r.doors) {
      const alongJ = d.side === "i0" || d.side === "i1",
        ci = d.side === "i0" ? r.i0 : d.side === "i1" ? r.i0 + r.w : r.i0 + d.at,
        cj = d.side === "j0" ? r.j0 : d.side === "j1" ? r.j0 + r.d : r.j0 + d.at,
        half = d.half - (d.open ? 0 : 0.1),
        hi = alongJ ? 1 : half,
        hj = alongJ ? half : 1,
        xa = Math.max(0, Math.floor((ci - hi - i0) / CELL)),
        xb = Math.min(ni - 1, Math.ceil((ci + hi - i0) / CELL)),
        ya = Math.max(0, Math.floor((cj - hj - j0) / CELL)),
        yb = Math.min(nj - 1, Math.ceil((cj + hj - j0) / CELL));
      for (let y = ya; y <= yb; y++)
        for (let x = xa; x <= xb; x++) {
          const i = i0 + (x + 0.5) * CELL,
            j = j0 + (y + 0.5) * CELL;
          if (Math.abs(i - ci) <= hi && Math.abs(j - cj) <= hj && !nearWall(walled, i, j)) bare[y * ni + x] = 1;
        }
    }
  const dear = Uint8Array.from(soft);
  for (let k = 0; k < bare.length; k++) {
    if (!taken[k]) free[k] = bare[k]!;
    else dear[k] = OVER;
  }
  const size = { i0, j0, ni, nj, walls: wallsOf(walled) },
    loose: Grid = { ...size, free: bare, soft: dear, ...partsOf(bare, ni, nj), hard: new Float64Array(0), loose: null };
  return { ...size, free, soft, ...partsOf(free, ni, nj), hard: Float64Array.from(hard), loose };
}

/** Each side of a walled room, cut at its doors. */
function wallsOf(walled: readonly Room[]): Float64Array {
  const out: number[] = [];
  for (const r of walled)
    for (const side of ROOM_SIDES) {
      const alongI = side === "j0" || side === "j1",
        line = side === "j0" ? r.j0 : side === "j1" ? r.j0 + r.d : side === "i0" ? r.i0 : r.i0 + r.w,
        from = alongI ? r.i0 : r.j0,
        end = alongI ? r.w : r.d,
        doors = r.doors.filter((d) => d.side === side).sort((a, b) => a.at - b.at);
      let at = 0;
      for (const [a, b] of [...doors.map((d) => [d.at - d.half, d.at + d.half] as const), [end, end] as const]) {
        if (a > at) out.push(...(alongI ? [from + at, line, from + a, line] : [line, from + at, line, from + a]));
        at = Math.max(at, b);
      }
    }
  return Float64Array.from(out);
}
/** Does the straight step from one point to another go through a wall? */
function throughWall(g: Grid, i: number, j: number, ti: number, tj: number): boolean {
  const w = g.walls;
  for (let k = 0; k < w.length; k += 4) {
    const x = w[k]!,
      y = w[k + 1]!;
    if (y === w[k + 3]!) {
      if ((j - y) * (tj - y) >= 0) continue;
      const at = i + ((ti - i) * (y - j)) / (tj - j);
      if (at > x && at < w[k + 2]!) return true;
    } else {
      if ((i - x) * (ti - x) >= 0) continue;
      const at = j + ((tj - j) * (x - i)) / (ti - i);
      if (at > y && at < w[k + 3]!) return true;
    }
  }
  return false;
}

/** The connected pieces of the free floor (over the cells' sides), and the largest of them. */
function partsOf(free: Uint8Array, ni: number, nj: number): { part: Int32Array; main: number } {
  const part = new Int32Array(ni * nj).fill(-1),
    todo: number[] = [];
  let n = 0,
    main = -1,
    most = 0;
  for (let c = 0; c < ni * nj; c++) {
    if (!free[c] || part[c]! >= 0) continue;
    let size = 0;
    part[c] = n;
    todo.push(c);
    for (let k = todo.pop(); k !== undefined; k = todo.pop()) {
      size++;
      const x = k % ni;
      for (let side = 0; side < 4; side++) {
        if ((side === 0 && x === ni - 1) || (side === 1 && x === 0)) continue;
        const nk = k + (side === 0 ? 1 : side === 1 ? -1 : side === 2 ? ni : -ni);
        if (nk < 0 || nk >= ni * nj || !free[nk] || part[nk]! >= 0) continue;
        part[nk] = n;
        todo.push(nk);
      }
    }
    if (size > most) {
      most = size;
      main = n;
    }
    n++;
  }
  return { part, main };
}

/**
 * Does the straight step from one point to another keep clear of every hard thing? The segment against each footprint, a
 * hair smaller (sample points let thin glass through). One the step begins inside does not count: it is being left.
 */
export function clearStep(g: Grid, i: number, j: number, ti: number, tj: number): boolean {
  const di = ti - i,
    dj = tj - j,
    h = g.hard;
  for (let k = 0; k < h.length; k += 4) {
    const p = h[k]! + 0.02,
      q = h[k + 1]! + 0.02,
      u = h[k + 2]! - 0.02,
      v = h[k + 3]! - 0.02;
    if ((i <= p && ti <= p) || (i >= u && ti >= u) || (j <= q && tj <= q) || (j >= v && tj >= v)) continue;
    if (u <= p || v <= q || (i > p && i < u && j > q && j < v)) continue;
    let t0 = 0,
      t1 = 1;
    if (Math.abs(di) >= 1e-12) {
      const a = (p - i) / di,
        b = (u - i) / di;
      t0 = Math.max(t0, Math.min(a, b));
      t1 = Math.min(t1, Math.max(a, b));
    }
    if (Math.abs(dj) >= 1e-12) {
      const a = (q - j) / dj,
        b = (v - j) / dj;
      t0 = Math.max(t0, Math.min(a, b));
      t1 = Math.min(t1, Math.max(a, b));
    }
    if (t0 < t1) return false;
  }
  return true;
}

/**
 * The nearest cell one can walk on and get to from the point in a straight step, or -1: rings of cells round the point's
 * own, the first ring that has any. part: only of this piece of the floor.
 */
export function nearestFree(g: Grid, i: number, j: number, part = -1): number {
  const cx = Math.floor((i - g.i0) / CELL),
    cy = Math.floor((j - g.j0) / CELL);
  for (let rad = 0; rad < 28; rad++) {
    let best = -1,
      bd = Infinity;
    for (let x = cx - rad; x <= cx + rad; x++) {
      if (x < 0 || x >= g.ni) continue;
      const edge = x === cx - rad || x === cx + rad;
      for (let y = cy - rad; y <= cy + rad; y += edge || rad === 0 ? 1 : 2 * rad) {
        if (y < 0 || y >= g.nj) continue;
        const k = y * g.ni + x;
        if (!g.free[k] || (part >= 0 && g.part[k] !== part)) continue;
        const a = cellI(g, x),
          b = cellJ(g, y),
          d = Math.sqrt((a - i) * (a - i) + (b - j) * (b - j));
        if (d < bd && clearStep(g, i, j, a, b) && !throughWall(g, i, j, a, b)) {
          bd = d;
          best = k;
        }
      }
    }
    if (best >= 0) return best;
  }
  return -1;
}
