// Where people sit: a laptop on the table before every chair, places for chairs and benches the plan has none for, which
// way a chair is turned, which laptops a place opens (10-floor-plan.md 2.9). Tiles.
import type { Normal } from "../config/types";
import { M, NORMAL } from "../config/types";
import { footprint, roomAt } from "./geometry";
import { isBench, isSeat, isTable } from "./items";
import type { DraftObject } from "./items";
import type { ChairSpec } from "./models/kit";
import { sitAhead } from "./people";
import type { Draft } from "./setups";
import type { Bench, Laptop, Place, Side } from "./types";

const dist = (x: number, y: number): number => Math.sqrt(x * x + y * y);
const wayOf = (p: Pick<Place, "flip" | "back">): Normal => (p.flip ? [p.back ? -1 : 1, 0] : [0, p.back ? -1 : 1]);
const newPlace = (room: string, x: number, y: number, flip: boolean, back: boolean): Place => {
  const k = sitAhead(back) * M;
  return { id: -1, kind: "desk", room, i: flip ? x + k : x, j: flip ? y : y + k, flip, back, teacher: false, standing: false, sofa: false, laptops: [] };
};
/** The side of a table its user sits at, by the way they look. */
const sideOf = ([x, y]: Normal): Side => (x > 0 ? "w" : x < 0 ? "e" : y > 0 ? "n" : "s");

/** A laptop on the table just before every place that has none: a student's or a free one, not in Ada Lovelace (her rows bring theirs). */
export function layLaptops(f: Draft): void {
  const tables = f.objects.filter(o => o.piece === "box" && o.legs && o.drawn && roomAt(f.rooms, o.ci, o.cj)?.id !== "lecture");
  const edge = 0.2 * M, inwards = 0.28 * M;
  for (const p of [...f.seats, ...f.spots]) {
    if (p.kind !== "desk" || p.teacher || p.room === "lecture") continue;
    const d = wayOf(p);
    // (a desk for two is only 0.4 m deep)
    let t: DraftObject | undefined;
    for (const ahead of [0.3, 0.45, 0.6]) {
      const x = p.i + d[0] * ahead * M, y = p.j + d[1] * ahead * M;
      t = tables.find(o => Math.abs(x - o.ci) <= o.L / 2 && Math.abs(y - o.cj) <= o.D / 2);
      if (t) break;
    }
    if (!t) continue;
    // near its edge on the sitter's side, not over the edge of the top
    const [x0, y0, x1, y1] = footprint(t);
    const i = Math.max(x0 + edge, Math.min(x1 - edge, d[0] ? (d[0] > 0 ? x0 + inwards : x1 - inwards) : p.i));
    const j = Math.max(y0 + edge, Math.min(y1 - edge, d[1] ? (d[1] > 0 ? y0 + inwards : y1 - inwards) : p.j));
    if (!t.laptops.some(l => dist(l.i - i, l.j - j) < 0.35 * M)) t.laptops.push({ i, j, user: sideOf(d) });
  }
}

/** The standard chairs and benches where the plan has them, and the ids of those the editor has moved from there. */
export interface Standing {
  stood: readonly DraftObject[];
  moved: ReadonlySet<string>;
}
/**
 * Places go with their chair or bench: taken away in the editor its places are gone, moved it gets them anew. Then a bench
 * by a table has a place every 0.6 m, and every chair at least one. Returns the benches: people slide along them.
 */
export function placeSeats(f: Draft, { stood, moved }: Standing): Bench[] {
  const past = (o: DraftObject, p: Place): number => Math.max(0, Math.abs(p.i - o.ci) - o.L / 2, Math.abs(p.j - o.cj) - o.D / 2);
  const middle = (o: DraftObject, p: Place): number => dist(p.i - o.ci, p.j - o.cj), seats = f.objects.filter(isSeat), near = 0.3;
  const stays = (p: Place): boolean => {
    if (p.kind !== "desk") return true;
    let own: DraftObject | null = null;
    for (const o of seats) if (past(o, p) < near && (!own || (past(o, p) - past(own, p) || middle(o, p) - middle(own, p)) < 0)) own = o;
    return own ? !(own.id && moved.has(own.id)) : !stood.some(o => past(o, p) < near);
  };
  f.seats = f.seats.filter(stays);
  f.spots = f.spots.filter(stays);
  const places: Place[] = [...f.seats, ...f.spots], tables = f.objects.filter(o => isTable(o) && o.drawn);
  const add = (p: Place): void => void (f.spots.push(p), places.push(p));
  const gap = (t: DraftObject, o: DraftObject): number => Math.max(0, Math.abs(o.ci - t.ci) - t.L / 2) + Math.max(0, Math.abs(o.cj - t.cj) - t.D / 2);
  const nearest = (o: DraftObject, within: number): DraftObject | null => {
    let t: DraftObject | null = null;
    for (const q of tables) if (gap(q, o) < within && (!t || gap(q, o) < gap(t, o))) t = q;
    return t;
  };

  const benches: Bench[] = [], lapped = new Set<DraftObject>(); // (a table between two benches gets both sides' laptops)
  for (const o of f.objects) {
    if (!isBench(o) || !o.drawn) continue;
    const flip = o.L < o.D, len = flip ? o.D : o.L, n = Math.max(1, Math.floor(len / (0.6 * M))), t = nearest(o, 0.6 * M);
    const back = !!t && (flip ? t.ci < o.ci : t.cj < o.cj);
    benches.push({ rect: footprint(o), flip, back });
    if (!t) continue;
    const s = Math.sign(flip ? o.ci - t.ci : o.cj - t.cj), user: Side = flip ? (s > 0 ? "e" : "w") : s > 0 ? "s" : "n", lays = !t.laptops.length || lapped.has(t);
    if (lays) lapped.add(t);
    for (let a = 0; a < n; a++) {
      const u = ((a + 0.5) * len) / n - len / 2, x = flip ? o.ci : o.ci + u, y = flip ? o.cj + u : o.cj;
      if (lays) t.laptops.push(flip ? { i: t.ci + s * (t.L / 2 - 0.3), j: y, user } : { i: x, j: t.cj + s * (t.D / 2 - 0.3), user });
      if (!places.some(p => dist(p.i - x, p.j - y) < 0.35 * M)) add(newPlace(o.room, x, y, flip, back));
    }
  }
  for (const o of f.objects) {
    if (o.piece !== "chair" || places.some(p => dist(p.i - o.ci, p.j - o.cj) < 0.45 * M)) continue;
    const t = nearest(o, 1.0 * M), flip = !!t && Math.abs(o.ci - t.ci) - t.L / 2 > Math.abs(o.cj - t.cj) - t.D / 2;
    add(newPlace(o.room, o.ci, o.cj, flip, !!t && (flip ? t.ci < o.ci : t.cj < o.cj)));
  }
  return benches;
}

/** Every chair is turned as who sits on it looks, else to the nearest table, else south; those of a model that say so themselves are not. */
export function turnChairs(f: Draft): void {
  const sitters: Place[] = [...f.seats, ...f.spots].filter(p => p.kind === "desk"), tables = f.objects.filter(o => isTable(o) || isBench(o));
  const plain = (o: DraftObject): ChairSpec => ({ i: o.ci, j: o.cj, z: 0, size: o.L, style: null, tint: null, shell: null, high: false, black: false, dir: null });
  for (const o of f.objects) {
    if (o.piece !== "chair" || o.chair?.dir) continue;
    // (a chair of a row that moved stands where its object does now)
    o.chair = { ...(o.chair ?? plain(o)), i: o.ci, j: o.cj, dir: facing(o, sitters, tables) };
  }
}
function facing(o: DraftObject, sitters: readonly Place[], tables: readonly DraftObject[]): Normal {
  let best: Place | null = null, least = 0.4 * M;
  for (const p of sitters) {
    const d = dist(p.i - o.ci, p.j - o.cj);
    if (d < least) [best, least] = [p, d];
  }
  if (best) return wayOf(best);
  let t: DraftObject | null = null;
  least = 1.2 * M;
  for (const q of tables) {
    const d = dist(q.ci - o.ci, q.cj - o.cj);
    if (d < least) [t, least] = [q, d];
  }
  if (!t) return NORMAL.s;
  const x = t.ci - o.ci, y = t.cj - o.cj;
  return Math.abs(x) > Math.abs(y) ? [x < 0 ? -1 : 1, 0] : [0, y < 0 ? -1 : 1];
}

/** how far a laptop is from who works at it, at most */
const REACH = 0.95;
/** The laptops open while somebody sits at p: near it, and p on their user's side. */
export function laptopsOf(p: Place, laptops: readonly Laptop[]): number[] {
  if (p.kind !== "desk") return [];
  return laptops.flatMap((l, k) => {
    const x = p.i - l.i, y = p.j - l.j;
    return !l.always && dist(x, y) < REACH && x * (l.user[0] - l.i) + y * (l.user[1] - l.j) > 0.1 ? [k] : [];
  });
}
