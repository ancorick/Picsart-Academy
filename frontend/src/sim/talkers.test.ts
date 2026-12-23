import { describe, expect, it } from "vitest";
import { type Pair, seedOf, TALK_NEAR, talkers, writes } from "./talkers";
import { type Body, type Person, POSE } from "./types";

const body = (i: number, j: number): Body => ({ floor: 1, i, j, z: 0, s: 0, way: 0, gone: 0, pose: POSE.stand });
function person(uid: number, i: number, j: number, more: Partial<Person> = {}): Person {
  return {
    uid, id: `p${uid}`, born: 1, no: uid, person: "", color: "", wear: [], teacher: false, worker: false, me: false, guest: "", of: 1, base: 0,
    realName: null, staff: null, post: null, was: body(i, j), now: body(i, j), room: "", place: null, sitAt: null, bench: -1,
    moving: false, path: new Float64Array(0), pathN: 0, pathAt: 0, pathRev: 0, speed: 0, why: "", wait: 0, cup: false, lesson: null,
    lessonId: "", lessonTeacher: false, absent: false, gone: false, yields: false, leaving: false, trip: false, called: false, turnBack: false,
    fresh: false, ...more,
  };
}
const uids = (people: Person[], out: Pair[] = []): [number, number][] =>
  out.slice(0, talkers(people, out)).map((p) => [p.first.uid, p.second.uid]);

describe("who stands talking with whom", () => {
  it("takes the first one near, nobody twice", () => {
    expect(uids([person(0, 0, 0), person(1, 1, 0), person(2, 0.5, 0), person(3, 2.5, 0)])).toEqual([[0, 1], [2, 3]]);
    expect(uids([person(0, 0, 0), person(1, 1, 0), person(2, 2, 0)])).toEqual([[0, 1]]);
  });
  it("up to 1.4 m apart", () => {
    expect(TALK_NEAR).toBeCloseTo(2.24, 9);
    expect(uids([person(0, 0, 0), person(1, 0, 2.23)])).toEqual([[0, 1]]);
    expect(uids([person(0, 0, 0), person(1, 0, 2.25)])).toEqual([]);
  });
  it("only those standing free", () => {
    const busy: Partial<Person>[] = [
      { moving: true }, { gone: true }, { worker: true }, { lesson: "A" }, { lessonTeacher: true },
      { now: { ...body(1, 0), pose: POSE.out } }, { now: { ...body(1, 0), floor: 0 } },
    ];
    for (const b of busy) expect(uids([person(0, 0, 0), person(1, 1, 0, b)])).toEqual([]);
    expect(uids([person(0, 0, 0), person(1, 1, 0, { staff: { id: "s", name: "S", role: "" } })])).toEqual([[0, 1]]);
  });
  it("uses the pairs given again", () => {
    const out: Pair[] = [];
    uids([person(0, 0, 0), person(1, 1, 0), person(2, 9, 9), person(3, 9, 8)], out);
    const kept = [...out];
    expect(uids([person(4, 0, 0), person(5, 1, 0)], out)).toEqual([[4, 5]]);
    expect([out.length, out[0] === kept[0], out[1] === kept[1]]).toEqual([2, true, true]);
  });
  it("knows a teacher at their lesson", () => {
    expect(writes(person(0, 0, 0, { lesson: "A", lessonTeacher: true }))).toBe(true);
    expect(writes(person(0, 0, 0, { lesson: "A" }))).toBe(false);
    expect(writes(person(0, 0, 0, { lesson: "A", lessonTeacher: true, moving: true }))).toBe(false);
  });
  it("gives everybody a number of their own", () => {
    expect(seedOf({ id: "a" })).toBeCloseTo((7 * 31 + 97) / 9973, 12);
    expect(seedOf({ id: "", person: "a" })).toBe(seedOf({ id: "a" }));
    expect(seedOf({})).toBeCloseTo(7 / 9973, 12);
  });
});
