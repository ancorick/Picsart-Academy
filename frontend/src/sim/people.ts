// The people the building begins with: of the plan every teacher, everybody standing and every other seated student (the
// chairs of the others stay, free for anyone), and each floor's workers. The visitors' own come and go (visitors.ts).
import { GUEST_COLOR, ME_COLOR, WORKERS, WORKER_COLOR } from "../config/people";
import type { FloorNo } from "../config/types";
import { type FloorState, type Soul, facing, newBody, rename, snap } from "./state";
import type { Rng } from "./rng";
import type { Own } from "./types";
import { poseOf } from "./walk";

/** Everybody waits less than this before they first get up, seconds: some do at once. */
const FIRST_WAIT = 90;
/** the copies of a crowd many times over, all on the spots of those they copy, come apart sooner */
const COPY_WAIT = 12;

interface Start {
  uid: number;
  id: string;
  born: FloorNo;
  person: string;
  color: string;
  /** what they have on for good; null: by who they are, rename() */
  wear: readonly string[] | null;
  teacher?: boolean;
  worker?: boolean;
  me?: boolean;
  guest?: string;
  own?: Own;
}
export function newSoul(o: Start): Soul {
  const p: Soul = {
    uid: o.uid,
    id: o.id,
    born: o.born,
    no: o.uid + 1,
    person: o.person,
    plain: o.person,
    color: o.color,
    own: o.own ?? null,
    hue: o.color,
    wear: o.wear ?? [],
    dressed: !!o.wear,
    teacher: !!o.teacher,
    worker: !!o.worker,
    me: !!o.me,
    guest: o.guest ?? "",
    of: o.born,
    base: 0,
    realName: null,
    staff: null,
    post: null,
    was: newBody(),
    now: newBody(),
    room: "",
    place: null,
    sitAt: null,
    bench: -1,
    moving: false,
    path: new Float64Array(128),
    pathN: 0,
    pathAt: 0,
    pathRev: 0,
    speed: 0,
    why: "",
    wait: 0,
    cup: false,
    lesson: null,
    lessonId: "",
    lessonTeacher: false,
    lead: "",
    absent: false,
    gone: false,
    yields: false,
    leaving: false,
    trip: false,
    called: false,
    turnBack: false,
    next: "",
    dir: 1,
    rate: 0,
    hurry: false,
    moves: false,
  };
  rename(p);
  return p;
}

export interface Crowd {
  rng: Rng;
  /** everybody dressed so; null: the teachers in their own looks, the others in nothing */
  wearAll: readonly string[] | null;
  /** the crowd this many times over */
  times: number;
}
/** Adds a floor's people to all and to the floor's own list, each at their seat; the workers have no place yet. */
export function populate(f: FloorState, all: Soul[], { rng, wearAll, times }: Crowd): void {
  const { L, n } = f;
  const add = (id: string, o: Pick<Start, "person" | "color" | "teacher" | "worker">): Soul => {
    const p = newSoul({ ...o, uid: all.length, id, born: n, wear: wearAll });
    all.push(p);
    f.robots.push(p);
    p.now.floor = n;
    return p;
  };
  for (let copy = 0; copy < times; copy++) {
    const mark = copy ? `.${copy}` : "";
    let student = 0;
    for (const s of L.seats) {
      const who = s.person;
      if (!(who.teacher || who.standing || who.patrol || student++ % 2 === 0)) continue;
      const p = add(who.id + mark, { person: who.label, color: who.color, teacher: who.teacher }),
        at = f.places.all[s.id]!;
      p.now.i = at.i;
      p.now.j = at.j;
      p.now.z = L.heightAt(at.i, at.j);
      p.now.way = facing(at);
      p.room = at.room;
      if (copy) p.wait = rng() * COPY_WAIT;
      else {
        f.places.hold(p, at);
        p.sitAt = at.kind === "desk" ? at : null;
        p.wait = rng() * FIRST_WAIT;
      }
      p.now.pose = poseOf(p);
      snap(p);
    }
    // (seven in the building: on the first floor, the larger, a second cleaner)
    const workers = n === 1 ? [...WORKERS, WORKERS[0]!] : WORKERS;
    workers.forEach(([, trade], k) => add(`worker-${k + 1}${mark}`, { person: trade, color: WORKER_COLOR, worker: true }));
  }
  f.began = f.robots.length;
}

/** A visitor's: one's own, or of those the others made. */
export const newVisitor = (uid: number, own: Own, me: boolean): Soul => {
  const { id: guest = "", person, wear } = own;
  return newSoul({ uid, own, id: guest ? `visitor-${guest}` : "me", born: 1, person, color: me ? ME_COLOR : GUEST_COLOR, wear: [...wear], me, guest });
};
