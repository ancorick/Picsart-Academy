// The people a floor begins with: the plan's (half its students, all its teachers), and the floor's workers.
import { WORKERS, WORKER_COLOR } from "../config/people";
import { STUDENT_BACK, STUDENT_FRONT } from "../config/plan/floors";
import { dressAll } from "../config/wear";
import type { FloorNo, FloorPlan } from "../office/types";
import type { Person } from "./types";

/** The floor's people, each at their seat of the plan, dressed. rng: random numbers, 0..1. */
export function peopleOf(L: FloorPlan, n: FloorNo, rng: () => number): Person[] {
  // half the students, every other seated one in the plan's order (the chairs of the others stay, free for anyone);
  // their pictures dealt anew in turn, so every kind is still among them
  let student = 0,
    front = 0,
    back = 0;
  const people: Person[] = L.seats
    .filter(s => s.teacher || s.standing || s.patrol || student++ % 2 === 0)
    .map(s => {
      const sprite =
        s.teacher || s.standing || s.patrol
          ? s.sprite
          : s.back
            ? STUDENT_BACK[back++ % STUDENT_BACK.length]!
            : STUDENT_FRONT[front++ % STUDENT_FRONT.length]!;
      return {
        ...s,
        seat: s,
        desk: sprite === s.sprite ? s.desk : { ...s.desk, gear: sprite },
        sprite,
        backSprite: s.backSprite ? sprite : null,
        look: "idle",
        rest: 2 + rng() * 20,
      };
    });
  // the floor's workers: nobody's chair theirs, never at a lesson, about the floor from room to room (crowd.ts); seven
  // in the building: on the first floor, the larger, a second cleaner
  const first = L.seats[0];
  if (people.length && first)
    (n === 1 ? [...WORKERS, WORKERS[0]!] : WORKERS).forEach(([sprite, label], k) => {
      const id = `worker-${k + 1}`;
      people.push({
        desk: { id, role: "worker", label, short: label, state: "idle", gear: sprite },
        id,
        room: first.room,
        i: first.i,
        j: first.j,
        flip: false,
        back: false,
        sprite,
        backSprite: null,
        color: WORKER_COLOR,
        tag: "",
        platform: "floor",
        person: label,
        teacher: false,
        worker: true,
        seat: null,
        look: "idle",
        rest: 0,
      });
    });
  dressAll(people, n);
  return people;
}
