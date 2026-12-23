// What the address asks for this visit, read once as the page opens. What a part asks by itself at the moment of need
// (?room, ?who, ?open, ?wardrobe, ?hello, ?snow, ?intro, ?backend, ?lq) stays with that part.
import { stressOf } from "../config/stress";
import { askedWear } from "../config/wear";

export interface Asked {
  /** ?test: the site's checks look at the page: the same life at every visit, and window.__office */
  readonly test: boolean;
  /** ?perf: the frames' counter; window.__office too, tools/bench.mjs reads it */
  readonly perf: boolean;
  /** ?wear=hoodie:red,jeans:blue: everyone dressed so; []: ?wear= alone, in nothing; null: the teachers in their own looks */
  readonly wearAll: readonly string[] | null;
  /** ?stress: how many times the building's people */
  readonly times: number;
}

export function readAsked(search: string): Asked {
  const q = new URLSearchParams(search);
  return {
    test: q.has("test"),
    perf: q.has("perf"),
    wearAll: askedWear(q.get("wear")),
    times: stressOf(search) ?? 1,
  };
}

/** Under ?test the building lives the same life at every visit; else each visit its own. */
export const TEST_SEED = 20261215;
export const seedOf = (asked: Asked): number => (asked.test ? TEST_SEED : Math.floor(Math.random() * 2 ** 32));
