// ?stress: the building with many times its people, to measure the page by (tools/bench.mjs). sim/people.ts makes the
// copies, each where the one it is a copy of stands; here they are let go their ways before anybody looks, so that what
// is measured is the usual life of a full building and not a crowd coming apart.
import { STEP_MS } from "../sim/clock";
import type { OfficeSim } from "../sim/types";

/** seconds: the first of them set off within twelve */
const SETTLED_AFTER = 40;

export function scatter(sim: Pick<OfficeSim, "step">, seconds = SETTLED_AFTER): void {
  for (let k = Math.round((seconds * 1000) / STEP_MS); k > 0; k--) sim.step();
}
