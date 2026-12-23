// The places of a floor: nobody has one of their own. Every chair, standing place and coffee point is anybody's; one who
// sets off to a place holds it until they set off elsewhere. Besides them the open floor of a room and the strip before
// a class; the main door and the stairs' end nobody holds.
import { type FloorNo, M } from "../config/types";
import { EXITS } from "../office/storeys";
import type { FloorModel, Place } from "../office/types";
import { CELL, type Grid, buildGrid, cellAt, cellI, cellJ, nearestFree, roomAt } from "./grid";
import { type Soul, type Spot, isClassroom, roomName } from "./state";
import { stairsEnd } from "./stairs";

/** one stands this far from any chair: nearer, seen from the side, they stand on it (tiles) */
const CLEAR = 1.5;
/** and a place moves no farther than this for it */
const MOVE = 6;

export class FloorPlaces {
  readonly grid: Grid;
  /** those people choose from */
  readonly list: Spot[] = [];
  /** by Place.id: every one of the plan, the shut ones too */
  readonly all: Spot[];
  /** the main door (the first floor's) */
  readonly door: Spot | null;
  readonly stairs: Spot | null;
  /** the names of all rooms one may walk about in */
  readonly rooms: readonly string[];
  /** rooms shut whole (an item across the door): their places stay for their lessons only */
  readonly shut = new Set<string>();

  private readonly size = new Map<string, number>();
  private readonly held = new Map<string, Spot[]>();
  private readonly floors = new Map<string, Spot[]>();
  private readonly fronts = new Map<string, Spot[]>();
  private readonly classes = new Set<string>();
  private readonly chairs: Float64Array;

  constructor(
    readonly L: FloorModel,
    n: FloorNo,
  ) {
    this.grid = buildGrid(L);
    const chairs: number[] = [];
    for (const o of L.objects) if (o.piece === "chair" && !o.flat && o.drawn) chairs.push(o.ci, o.cj);
    this.chairs = Float64Array.from(chairs);
    for (const r of L.rooms) if (isClassroom(r)) this.classes.add(r.id);
    this.rooms = [...new Set(L.rooms.map(r => r.name).filter(Boolean))];
    this.all = L.places.map(p => this.spotOf(p));
    const open = new Set<string>();
    for (const p of this.all) {
      this.size.set(p.name, (this.size.get(p.name) ?? 0) + 1);
      if (!p.shut) open.add(p.name);
    }
    // a place shut in by the furniture is nobody's; but a room shut whole keeps its places
    for (const p of this.all) {
      if (p.shut && open.has(p.name)) continue;
      this.list.push(p);
      if (p.shut) this.shut.add(p.name);
    }
    const out = EXITS[n]!,
      end = stairsEnd(n);
    this.door = n === 1 ? this.doorAt(out[0] * M, out[1] * M) : null;
    const r = roomAt(L, end.i, end.j);
    // (hemmed in by furniture the editor put there: they come to it over that, PathFinder.find)
    const reached = [this.grid, this.grid.loose!].some((g) => nearestFree(g, end.i, end.j) >= 0);
    this.stairs = r && reached ? this.make(end.i, end.j, r.id, { stairs: true }) : null;
  }

  /** A spot of the sim's own (not one of the plan's places). */
  make(i: number, j: number, room: string, o: Partial<Pick<Spot, "flip" | "back" | "front" | "exit" | "stairs" | "stay">> = {}, cell = nearestFree(this.grid, i, j)): Spot {
    return {
      id: -1,
      kind: "stand",
      room,
      i,
      j,
      flip: false,
      back: false,
      teacher: false,
      standing: true,
      sofa: false,
      laptops: NONE,
      name: roomName(this.L, room),
      cell,
      by: -1,
      shut: false,
      front: false,
      exit: false,
      stairs: false,
      stay: false,
      ...o,
    };
  }

  private spotOf(p: Place): Spot {
    const g = this.grid,
      desk = p.kind === "desk" && !p.standing;
    let { i, j, room } = p;
    if (!desk && this.chairGap(i, j) < CLEAR) {
      // (the plan's place to stand, with a chair put there since: to the nearest clear floor of its room)
      const name = roomName(this.L, room),
        x0 = Math.max(0, Math.floor((p.i - MOVE - g.i0) / CELL)),
        x1 = Math.min(g.ni - 1, Math.ceil((p.i + MOVE - g.i0) / CELL)),
        y0 = Math.max(0, Math.floor((p.j - MOVE - g.j0) / CELL)),
        y1 = Math.min(g.nj - 1, Math.ceil((p.j + MOVE - g.j0) / CELL));
      let bd = Infinity;
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const k = y * g.ni + x;
          if (!g.free[k] || g.soft[k]) continue;
          const a = cellI(g, x),
            b = cellJ(g, y),
            d = Math.sqrt((a - p.i) * (a - p.i) + (b - p.j) * (b - p.j));
          if (d >= bd || d > MOVE || this.chairGap(a, b) < CLEAR) continue;
          const r = roomAt(this.L, a, b);
          if (r?.name !== name) continue;
          bd = d;
          i = a;
          j = b;
          room = r.id;
        }
    }
    const cell = nearestFree(g, i, j);
    return {
      ...p,
      i,
      j,
      room,
      kind: desk ? "desk" : p.kind === "coffee" ? "coffee" : "stand",
      teacher: p.teacher && !p.standing,
      name: roomName(this.L, room),
      cell,
      by: -1,
      shut: cell < 0 || g.part[cell] !== g.main,
      front: false,
      exit: false,
      stairs: false,
      stay: false,
    };
  }

  private chairGap(i: number, j: number): number {
    const c = this.chairs;
    let d = Infinity;
    for (let k = 0; k < c.length; k += 2) {
      const a = c[k]! - i,
        b = c[k + 1]! - j;
      d = Math.min(d, a * a + b * b);
    }
    return Math.sqrt(d);
  }

  /** the open cell nearest a point: anybody may stand there, it is nobody's */
  private doorAt(ti: number, tj: number): Spot | null {
    const g = this.grid;
    let bd = Infinity,
      bi = 0,
      bj = 0,
      room = "";
    for (let y = 0; y < g.nj; y++)
      for (let x = 0; x < g.ni; x++) {
        const k = y * g.ni + x;
        if (g.part[k] !== g.main || g.soft[k]) continue;
        const i = cellI(g, x),
          j = cellJ(g, y),
          d = (i - ti) * (i - ti) + (j - tj) * (j - tj);
        if (d >= bd) continue;
        const r = roomAt(this.L, i, j);
        if (!r) continue;
        bd = d;
        bi = i;
        bj = j;
        room = r.id;
      }
    return room ? this.make(bi, bj, room, { exit: true }) : null;
  }

  /** a room one is taught in: teachers go in for their own lesson only (the Kitchen of the first floor is one by its caption) */
  isClass(room: string): boolean {
    return this.classes.has(room);
  }
  sizeOf(name: string): number {
    return this.size.get(name) || 1;
  }
  /** the places of a room somebody sits at or walks to */
  heldIn(name: string): readonly Spot[] {
    return this.held.get(name) ?? NOBODY;
  }
  /** Is a place held closer than d? standing: by who does not sit */
  crowded(i: number, j: number, d: number, standing = false): boolean {
    for (const list of this.held.values())
      for (const q of list) if (!(standing && q.kind === "desk") && (q.i - i) * (q.i - i) + (q.j - j) * (q.j - j) < d * d) return true;
    return false;
  }
  /** Theirs now; the one they had is let go. */
  hold(p: Soul, spot: Spot): void {
    this.release(p);
    p.place = spot;
    if (spot.exit || spot.stairs) return;
    spot.by = p.uid;
    const list = this.held.get(spot.name);
    if (list) list.push(spot);
    else this.held.set(spot.name, [spot]);
  }
  release(p: Soul): void {
    const spot = p.place;
    p.place = p.sitAt = null;
    if (!spot || spot.by !== p.uid) return;
    spot.by = -1;
    const list = this.held.get(spot.name),
      k = list ? list.indexOf(spot) : -1;
    if (list && k >= 0) list.splice(k, 1);
  }

  /** A room's open floor, cell by cell: clear of the chairs where it has such floor, else as far from them as it goes. */
  roomFloor(name: string): readonly Spot[] {
    const kept = this.floors.get(name);
    if (kept) return kept;
    const g = this.grid,
      any = this.shut.has(name),
      cells: Spot[] = [];
    for (const r of this.L.rooms) {
      if (r.name !== name) continue;
      const x0 = Math.max(0, Math.floor((r.i0 - g.i0) / CELL)),
        x1 = Math.min(g.ni - 1, Math.ceil((r.i0 + r.w - g.i0) / CELL)),
        y0 = Math.max(0, Math.floor((r.j0 - g.j0) / CELL)),
        y1 = Math.min(g.nj - 1, Math.ceil((r.j0 + r.d - g.j0) / CELL));
      for (let y = y0; y <= y1; y++)
        for (let x = x0; x <= x1; x++) {
          const k = y * g.ni + x;
          if (!g.free[k] || g.soft[k] || !(any || g.part[k] === g.main)) continue;
          const i = cellI(g, x),
            j = cellJ(g, y);
          if (roomAt(this.L, i, j) === r) cells.push(this.make(i, j, r.id, {}, k));
        }
    }
    let out = cells;
    for (const c of [CLEAR, 1]) {
      const clear = cells.filter(p => this.chairGap(p.i, p.j) >= c);
      if (clear.length < 6) continue;
      out = clear;
      break;
    }
    this.floors.set(name, out);
    return out;
  }

  /**
   * The strip before a class, where its teacher walks about: across the way the students look, through the teacher's
   * standing place if the plan has one, else 1.2 m beyond the front row, at most 3 m to either side.
   */
  front(name: string): readonly Spot[] {
    const kept = this.fronts.get(name);
    if (kept) return kept;
    const desks = this.list.filter(p => p.kind === "desk" && !p.teacher && p.name === name);
    let cells: Spot[] = [];
    if (desks.length) {
      let fi = 0,
        fj = 0;
      for (const p of desks) {
        if (p.flip) fi += p.back ? -1 : 1;
        else fj += p.back ? -1 : 1;
      }
      const alongI = Math.abs(fi) >= Math.abs(fj),
        f0 = alongI ? Math.sign(fi) || 1 : 0,
        f1 = alongI ? 0 : Math.sign(fj) || 1,
        along = (q: { i: number; j: number }): number => q.i * f0 + q.j * f1,
        across = (q: { i: number; j: number }): number => q.j * f0 - q.i * f1,
        own = this.L.seats.find(s => s.teacher && s.standing && roomName(this.L, s.room) === name),
        at = own ? along(own) : Math.max(...desks.map(along)) + 1.2 * M,
        mid = own ? across(own) : desks.reduce((a, p) => a + across(p), 0) / desks.length,
        strip = (d: number): Spot[] =>
          this.roomFloor(name).filter(c => Math.abs(along(c) - at) <= d && Math.abs(across(c) - mid) <= 3 * M);
      cells = strip(0.4 * M);
      if (cells.length < 3) cells = strip(0.8 * M);
      // (they face the class: against the way it looks)
      cells = cells.map(c => ({ ...c, by: -1, front: true, flip: f0 !== 0, back: f0 + f1 > 0 }));
    }
    this.fronts.set(name, cells);
    return cells;
  }

  /** The same place on this floor of a place of the floor before it was changed; null: gone, or something stands there. */
  again(q: Spot): Spot | null {
    if (q.exit) return this.door;
    if (q.stairs) return this.stairs;
    const desk = q.kind === "desk";
    for (const p of this.all)
      if ((p.kind === "desk") === desk && (p.i - q.i) * (p.i - q.i) + (p.j - q.j) * (p.j - q.j) < 0.05 * 0.05) return p;
    if (desk) return null;
    const c = cellAt(this.grid, q.i, q.j);
    if (c < 0 || !this.grid.free[c]) return null;
    return this.make(q.i, q.j, q.room, { flip: q.flip, back: q.back, front: q.front, stay: q.stay });
  }
}
const NONE: readonly number[] = [];
const NOBODY: readonly Spot[] = [];
