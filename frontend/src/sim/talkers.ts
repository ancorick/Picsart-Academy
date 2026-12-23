// The small scenes: who stands talking with whom, which teacher writes. Who and when they are at it is drawn by the
// scene from the person's own number; here only what depends on where people are.
import { M } from "../config/types";
import { POSE, type Person } from "./types";

/** tiles: two people standing this close may talk */
export const TALK_NEAR = 1.4 * M;

/** A number of a person's own, 0..1, the same at every visit: when they talk or write. */
export function seedOf(p: { readonly id?: string; readonly person?: string }): number {
  const s = p.id || p.person || "";
  let h = 7;
  for (let k = 0; k < s.length; k++) h = (h * 31 + s.charCodeAt(k)) % 9973;
  return h / 9973;
}

const still = (p: Person): boolean =>
  !p.moving && !p.sitAt && !p.gone && p.now.pose !== POSE.out && p.now.floor !== 0;
/** A teacher standing at their lesson: a card with writing beside them now and then. */
export const writes = (p: Person): boolean => still(p) && !p.worker && p.lessonTeacher && p.lesson !== null;
const mayTalk = (p: Person): boolean => still(p) && !p.worker && !p.lesson && !p.lessonTeacher;

export interface Pair {
  /** the one whose number the talk goes by, and who speaks first */
  first: Person;
  second: Person;
}
// kept from call to call: who may talk now, by index, and who has somebody already
let free = new Int32Array(128);
let taken = new Uint8Array(128);

/**
 * Pairs of a floor's people standing together: each with the first one near who has nobody yet, in the list's order.
 * Fills out from its beginning and gives back how many there are (what is behind them is of before).
 */
export function talkers(people: readonly Person[], out: Pair[]): number {
  if (free.length < people.length) {
    free = new Int32Array(people.length * 2);
    taken = new Uint8Array(people.length * 2);
  }
  let n = 0,
    pairs = 0;
  for (let k = 0; k < people.length; k++)
    if (mayTalk(people[k]!)) {
      taken[n] = 0;
      free[n++] = k;
    }
  for (let a = 0; a < n; a++) {
    if (taken[a]) continue;
    const p = people[free[a]!]!;
    for (let b = a + 1; b < n; b++) {
      if (taken[b]) continue;
      const q = people[free[b]!]!,
        di = p.now.i - q.now.i,
        dj = p.now.j - q.now.j;
      if (di * di + dj * dj > TALK_NEAR * TALK_NEAR) continue;
      taken[b] = 1;
      const pair = out[pairs++];
      if (pair) {
        pair.first = p;
        pair.second = q;
      } else out.push({ first: p, second: q });
      break;
    }
  }
  return pairs;
}
