// The nameless students are there only until the real ones are: for each person a visitor made one of them goes for good,
// so the building stays as full as it began and in the end has none of them left. Before anybody looks they are not there
// at all; seen, they walk out of the main door as the absent do. Who is at a lesson stays to its end.
import type { FloorNo } from "../config/types";
import { wanderPlace } from "./choose";
import { vanish } from "./flight";
import { hashString } from "./rng";
import { type Soul, type World, isVisitors, mayTravel } from "./state";
import { put } from "./walk";

const isNameless = (p: Soul): boolean => !p.teacher && !p.staff && !p.worker && !isVisitors(p);
/** of all the numbers a hash may be the next one */
const LAST = 2 ** 32;
const orderOf = (p: Soul): number => hashString(`${p.born}/${p.id}`);

function go(w: World, p: Soul): void {
  p.yields = p.absent = true;
  if (p.lessonId) w.dirty = true; // (another in their place, if there is one)
  w.version++;
  if (!w.seen) {
    if (!p.gone) vanish(w, p);
    return;
  }
  p.wait = Math.min(p.wait, w.rng() * 1.5);
  if (p.moving) p.turnBack = true;
}
/** Wanted again: whoever is out comes in at the main door. */
export function stay(w: World, p: Soul): void {
  p.yields = p.absent = false;
  w.version++;
  if (p.gone && !w.seen) {
    const f = w.floors[p.of],
      to = wanderPlace(w, f, p);
    if (to) put(w, f, p, to);
  } else if (p.moving) p.turnBack = true;
}

/** Who may go now, those of the fuller floor first, then by an order of their own: the same ones at every visit. */
function nextToGo(w: World, nameless: readonly Soul[]): Soul | null {
  const left: Record<FloorNo, number> = { 1: 0, 2: 0 };
  for (const p of nameless) if (!p.yields) left[p.of]++;
  const fuller = left[2] > left[1] ? 2 : 1;
  let best: Soul | null = null,
    least = Infinity;
  for (const p of nameless) {
    if (p.yields || p.lessonTeacher) continue;
    if (w.seen && (!mayTravel(p) || p.lessonId || p.trip || p.next)) continue;
    const s = orderOf(p) + (p.of === fuller ? 0 : LAST) + (p.lessonId ? 2 * LAST : 0);
    if (s >= least) continue;
    least = s;
    best = p;
  }
  return best;
}

/** As many gone as there are people made by visitors. Whoever cannot go yet is asked again: this is called every so often. */
export function giveWay(w: World): void {
  let real = 0;
  for (const p of w.people) if (isVisitors(p)) real++;
  const nameless = w.people.filter(isNameless),
    going = nameless.filter((p) => p.yields);
  let more = Math.min(real, nameless.length) - going.length;
  for (; more > 0; more--) {
    const p = nextToGo(w, nameless);
    if (!p) return;
    go(w, p);
  }
  if (more === 0) return;
  // (fewer real ones than there were: first those not out of the door yet)
  going.sort((a, b) => +a.gone - +b.gone || orderOf(b) - orderOf(a));
  for (const p of going.slice(0, -more)) stay(w, p);
}
