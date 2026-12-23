// Whose names people bear: the office's staff.
import { tr } from "../config/lang";
import type { FloorNo } from "../config/types";
import { stay } from "./giveWay";
import { hashString } from "./rng";
import { type FloorState, type Soul, type World, isVisitors, mayTravel, rename } from "./state";
import type { StaffMember } from "./types";
import { meet } from "./visitors";

/** The staff there always is at least, and who makes it up when the list is short: nobody's name, their work instead. */
const STAFF_MIN = 4;
const OFFICE_STAFF: readonly StaffMember[] = [
  { id: "office:admin", name: tr("Администратор"), role: tr("Персонал"), floor: 1 },
  { id: "office:coordinator", name: tr("Координатор"), role: tr("Персонал"), floor: 2 },
  { id: "office:manager", name: tr("Менеджер по обучению"), role: tr("Персонал"), floor: 1 },
  { id: "office:methodist", name: tr("Методист"), role: tr("Персонал"), floor: 2 },
];
const floorOf = (p: StaffMember): FloorNo => p.floor ?? ([...p.id].reduce((a, c) => a + c.charCodeAt(0), 0) % 2 ? 2 : 1);

/** The office's staff, each one of their floor's people for good; those no longer listed are plain people again. */
export function placeStaff(w: World): void {
  const all: StaffMember[] = [...w.staff];
  all.push(...OFFICE_STAFF.slice(0, Math.max(0, STAFF_MIN - all.length)));
  const key = (n: FloorNo, id: string): string => `${n}|${id}`,
    want = new Map(all.map((p) => [key(floorOf(p), p.id), p]));
  let changed = false;
  for (const p of w.people) {
    if (!p.staff) continue;
    const s = want.get(key(p.of, p.staff.id));
    if (s) {
      want.delete(key(p.of, s.id));
      if (s.name === p.staff.name && s.role === p.staff.role) continue;
      p.staff = { id: s.id, name: s.name, role: s.role };
    } else p.staff = null;
    rename(p);
    changed = true;
  }
  w.staffShort = false;
  for (const s of want.values()) {
    const p = freeFor(w.floors[floorOf(s)], s.id);
    if (!p) {
      w.staffShort = true;
      continue;
    }
    if (p.yields) stay(w, p);
    p.staff = { id: s.id, name: s.name, role: s.role };
    rename(p);
    changed = true;
  }
  if (!changed) return;
  meet(w);
  w.dirty = true;
  w.version++;
}
/** more than any hash */
const LAST = 2 ** 40;
/** Somebody free of the floor: by the id. Last those who left it to a real one. */
function freeFor(f: FloorState, id: string): Soul | null {
  let best: Soul | null = null,
    least = Infinity;
  for (const p of f.robots) {
    if (isVisitors(p) || p.next || !(p.yields || mayTravel(p))) continue;
    const s = hashString(id + p.id) + (p.yields ? LAST : 0);
    if (s >= least) continue;
    least = s;
    best = p;
  }
  return best;
}
