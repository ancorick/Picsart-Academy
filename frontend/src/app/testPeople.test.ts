import { beforeAll, describe, expect, it } from "vitest";
import { buildFloor } from "../office/floor";
import { createOfficeSim } from "../sim/office";
import type { OfficeSim } from "../sim/types";
import { give, keyOf, viewOf, type PersonView } from "./testPeople";

const L = (sim: OfficeSim, v: Pick<PersonView, "floor">) => (v.floor ? sim.floors[v.floor].L : null);
const views = (sim: OfficeSim): PersonView[] => sim.people.map((p) => viewOf(p, L(sim, p.now)));
const make = (seconds: number): OfficeSim => {
  const sim = createOfficeSim({ floors: { 1: buildFloor(1), 2: buildFloor(2) }, seed: 7, wearAll: null, times: 1 });
  sim.seen();
  for (let k = 0; k < seconds * 10; k++) sim.step();
  return sim;
};

describe("people put onto the map by hand", () => {
  let from: OfficeSim, to: OfficeSim;
  beforeAll(() => {
    from = make(90);
    to = make(0);
  });

  it("stand as they were read, on another life of the same building", () => {
    const list = views(from);
    expect(give(to, list)).toEqual([]);
    // (names are the building's own, not given)
    expect(views(to).map((v) => ({ ...v, name: "" }))).toEqual(list.map((v) => ({ ...v, name: "" })));
    expect(to.floors[1].robots.length + to.floors[2].robots.length + to.flyers.length).toBe(list.length);
  });

  it("come back who had left the building; who is not given is not seen; who is not known is told of", () => {
    const [first, ...rest] = views(to);
    to.people[0]!.gone = true;
    to.people[1]!.gone = false;
    expect(give(to, [first!, { ...rest[1]!, key: "9/nobody" }])).toEqual(["9/nobody"]);
    const now = new Map(to.people.map((p) => [keyOf(p), viewOf(p, L(to, p.now)).out]));
    expect(now.get(first!.key)).toBe(first!.out);
    expect([...now.values()].filter((out) => !out)).toHaveLength(first!.out ? 0 : 1);
  });
});
