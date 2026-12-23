// Finding a way over a floor's grid: A* over eight neighbours, then straight stretches where the floor is open. One
// finder serves both floors: its arrays are as large as the largest grid, and nothing is made anew for a search.
import { CELL, type Grid, cellI, cellJ, nearestFree } from "./grid";

/** a cell a chair stands on costs as much more as eight cells of floor */
const SOFT_COST = 8;
/** a straight stretch keeps this far from every hard thing */
const KEEP = 0.1;

export class PathFinder {
  /** The way found last: pairs i, j, `n` of them; the first is the middle of the cell it begins in, the last the goal itself. */
  pts = new Float64Array(128);
  n = 0;
  /** what the last way cost, in cells (chairs dearer) */
  cost = 0;

  private run = 0;
  private seen = new Int32Array(0);
  private shut = new Int32Array(0);
  private prev = new Int32Array(0);
  private g = new Float64Array(0);
  private cells = new Int32Array(0);
  private keys = new Float64Array(0);
  private heap = new Int32Array(0);
  private size = 0;
  private near = new Int32Array(0);

  /**
   * A way from a point to a point, into pts and n. from, to: their nearest free cells where known (-1: looked for).
   * false: there is none, and the last way is lost.
   */
  find(g: Grid, i: number, j: number, ti: number, tj: number, from = -1, to = -1): boolean {
    this.n = 0;
    const s = from >= 0 ? from : nearestFree(g, i, j),
      t = to >= 0 ? to : nearestFree(g, ti, tj);
    // (one of the two is shut off by the furniture: over it, where it stands in the way)
    if (s < 0 || t < 0 || g.part[s] !== g.part[t]) return g.loose !== null && this.find(g.loose, i, j, ti, tj);
    const count = this.search(g, s, t);
    if (!count) return false;
    this.straighten(g, count);
    this.push(ti, tj);
    return true;
  }

  private fit(cells: number, hard: number): void {
    if (this.seen.length < cells) {
      this.run = 0;
      this.seen = new Int32Array(cells);
      this.shut = new Int32Array(cells);
      this.prev = new Int32Array(cells);
      this.g = new Float64Array(cells);
      this.cells = new Int32Array(cells);
      this.keys = new Float64Array(cells * 8);
      this.heap = new Int32Array(cells * 8);
    }
    if (this.near.length < hard) this.near = new Int32Array(hard);
  }

  /** The cells of the cheapest way, goal first, into `cells`; how many. */
  private search(g: Grid, s: number, t: number): number {
    this.fit(g.ni * g.nj, g.hard.length);
    const { ni, nj, free, soft } = g,
      run = ++this.run,
      tx = t % ni,
      ty = (t - tx) / ni;
    this.size = 0;
    this.g[s] = 0;
    this.seen[s] = run;
    this.prev[s] = -1;
    this.add(0, s);
    while (this.size) {
      const c = this.take();
      if (this.shut[c] === run) continue;
      this.shut[c] = run;
      if (c === t) {
        this.cost = this.g[c]!;
        let n = 0;
        for (let k = c; k >= 0; k = this.prev[k]!) this.cells[n++] = k;
        return n;
      }
      const x = c % ni,
        y = (c - x) / ni,
        gc = this.g[c]!;
      for (let dy = -1; dy <= 1; dy++) {
        const ny = y + dy;
        if (ny < 0 || ny >= nj) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx,
            k = ny * ni + nx;
          if ((!dx && !dy) || nx < 0 || nx >= ni || !free[k] || this.shut[k] === run) continue;
          // (a corner is not cut)
          if (dx && dy && (!free[y * ni + nx] || !free[ny * ni + x])) continue;
          const cost = gc + (dx && dy ? Math.SQRT2 : 1) + soft[k]! * SOFT_COST;
          if (this.seen[k] === run && cost >= this.g[k]!) continue;
          this.seen[k] = run;
          this.g[k] = cost;
          this.prev[k] = c;
          const ax = Math.abs(nx - tx),
            ay = Math.abs(ny - ty);
          this.add(cost + Math.max(ax, ay) + (Math.SQRT2 - 1) * Math.min(ax, ay), k);
        }
      }
    }
    return 0;
  }

  /** From each corner on to the farthest cell with an open line to it. */
  private straighten(g: Grid, count: number): void {
    const cells = this.cells;
    let at = count - 1;
    this.corner(g, cells[at]!);
    while (at > 0) {
      let next = 0;
      while (next < at - 1 && !this.open(g, cells[at]!, cells[next]!)) next++;
      this.corner(g, cells[next]!);
      at = next;
    }
  }
  private corner(g: Grid, c: number): void {
    const x = c % g.ni;
    this.push(cellI(g, x), cellJ(g, (c - x) / g.ni));
  }
  private push(i: number, j: number): void {
    if (this.pts.length < this.n * 2 + 2) {
      const more = new Float64Array(this.pts.length * 2);
      more.set(this.pts);
      this.pts = more;
    }
    this.pts[this.n * 2] = i;
    this.pts[this.n * 2 + 1] = j;
    this.n++;
  }

  /** Is every point of the line on open floor, over no chair and clear of all hard things? */
  private open(g: Grid, a: number, b: number): boolean {
    const { ni, free, soft, hard } = g,
      ax = a % ni,
      bx = b % ni,
      i0 = cellI(g, ax),
      j0 = cellJ(g, (a - ax) / ni),
      di = cellI(g, bx) - i0,
      dj = cellJ(g, (b - bx) / ni) - j0,
      n = Math.ceil(Math.sqrt(di * di + dj * dj) / (CELL / 3));
    for (let k = 1; k < n; k++) {
      const c =
        Math.floor((j0 + (dj * k) / n - g.j0) / CELL) * ni + Math.floor((i0 + (di * k) / n - g.i0) / CELL);
      if (!free[c] || soft[c]) return false;
    }
    const lo0 = Math.min(i0, i0 + di) - KEEP,
      hi0 = Math.max(i0, i0 + di) + KEEP,
      lo1 = Math.min(j0, j0 + dj) - KEEP,
      hi1 = Math.max(j0, j0 + dj) + KEEP;
    let near = 0;
    for (let h = 0; h < hard.length; h += 4)
      if (hard[h + 2]! > lo0 && hard[h]! < hi0 && hard[h + 3]! > lo1 && hard[h + 1]! < hi1) this.near[near++] = h;
    if (!near) return true;
    for (let k = 1; k < n; k++) {
      const i = i0 + (di * k) / n,
        j = j0 + (dj * k) / n;
      for (let q = 0; q < near; q++) {
        const h = this.near[q]!;
        if (i > hard[h]! - KEEP && i < hard[h + 2]! + KEEP && j > hard[h + 1]! - KEEP && j < hard[h + 3]! + KEEP)
          return false;
      }
    }
    return true;
  }

  // (a binary heap in two arrays; a cell found cheaper is put in again, the old one is passed over when it comes up)
  private add(key: number, cell: number): void {
    const { keys, heap } = this;
    let k = this.size++;
    while (k) {
      const p = (k - 1) >> 1;
      if (keys[p]! <= key) break;
      keys[k] = keys[p]!;
      heap[k] = heap[p]!;
      k = p;
    }
    keys[k] = key;
    heap[k] = cell;
  }
  private take(): number {
    const { keys, heap } = this,
      top = heap[0]!,
      n = --this.size,
      key = keys[n]!,
      cell = heap[n]!;
    let k = 0;
    for (;;) {
      let m = 2 * k + 1;
      if (m >= n) break;
      if (m + 1 < n && keys[m + 1]! < keys[m]!) m++;
      if (keys[m]! >= key) break;
      keys[k] = keys[m]!;
      heap[k] = heap[m]!;
      k = m;
    }
    keys[k] = key;
    heap[k] = cell;
    return top;
  }
}
