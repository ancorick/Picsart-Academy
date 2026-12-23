import { beforeEach, describe, expect, it } from "vitest";
import { POSE, type Person } from "../sim/types";
import { dim, focus, focusCamera, focusedPerson, focusedRoom, focusRoom, followPerson, tick, unfocus } from "./focus";
import { office, setOffice } from "./store";

const person = (pose: number = POSE.stand, gone = false): Person => ({ uid: 1, gone, now: { pose } }) as unknown as Person;
const camera = { tracking: false, stopped: 0, stopPan() { this.stopped++; this.tracking = false; } };

beforeEach(() => {
  setOffice({ floor: 1, openRoom: null, focusRoom: null });
  unfocus();
  for (let k = 0; k < 20; k++) tick(0.1);
  camera.tracking = false;
  camera.stopped = 0;
  focusCamera(camera);
});

describe("a room looked at", () => {
  it("dims in .22 s and back, gently, and is forgotten at the end", () => {
    focusRoom("Hall", 1);
    expect([focusedRoom(), office().focusRoom, dim()]).toEqual(["Hall", "Hall", 0]);
    tick(0.055);
    expect(focus.v).toBeCloseTo(0.25);
    expect(dim()).toBeCloseTo(0.15625);
    tick(0.1);
    tick(0.1);
    expect(dim()).toBe(1);
    unfocus();
    expect([focusedRoom(), office().focusRoom, focus.room]).toEqual([null, null, "Hall"]);
    tick(0.1);
    expect(dim()).toBeGreaterThan(0);
    tick(0.1);
    tick(0.1);
    expect([dim(), focus.room]).toEqual([0, ""]);
  });
  it("again the same goes on, another begins anew", () => {
    focusRoom("Hall", 1);
    tick(0.1);
    const v = focus.v;
    focusRoom("Hall", 1);
    expect(focus.v).toBe(v);
    focusRoom("Kitchen", 1);
    expect(focus.v).toBe(0);
  });
  it("left, shuts its own card only", () => {
    setOffice({ openRoom: "Hall" });
    focusRoom("Hall", 1);
    unfocus();
    expect(office().openRoom).toBeNull();
    focusRoom("Hall", 1);
    setOffice({ openRoom: "Kitchen" });
    unfocus();
    expect(office().openRoom).toBe("Kitchen");
  });
  it("is left when another floor is shown", () => {
    focusRoom("Sirius", 2);
    setOffice({ floor: 2 });
    tick(0.01);
    expect(focusedRoom()).toBe("Sirius");
    setOffice({ floor: 1 });
    tick(0.01);
    expect(focusedRoom()).toBeNull();
  });
  it("no frame counts for more than a tenth of a second", () => {
    focusRoom("Hall", 1);
    tick(5);
    expect(focus.v).toBeCloseTo(0.1 / 0.22);
  });
});

describe("somebody followed", () => {
  it("takes the place of a room, and a room theirs", () => {
    const p = person();
    camera.tracking = true;
    focusRoom("Hall", 1);
    followPerson(p);
    expect([focusedRoom(), focusedPerson()]).toEqual([null, p]);
    focusRoom("Hall", 1);
    expect([focusedRoom(), focusedPerson()]).toEqual(["Hall", null]);
  });
  it("is let go when the camera no longer goes with them", () => {
    camera.tracking = true;
    followPerson(person());
    tick(0.01);
    expect(focusedPerson()).not.toBeNull();
    camera.tracking = false;
    tick(0.01);
    expect(focusedPerson()).toBeNull();
  });
  it("is let go when they leave the building", () => {
    camera.tracking = true;
    followPerson(person(POSE.out));
    tick(0.01);
    expect(focusedPerson()).toBeNull();
    followPerson(person(POSE.walk, true));
    tick(0.01);
    expect(focusedPerson()).toBeNull();
  });
  it("let go, the camera stops going with them; for a room it is not touched", () => {
    camera.tracking = true;
    followPerson(person());
    unfocus();
    expect(camera.stopped).toBe(1);
    camera.tracking = true;
    focusRoom("Hall", 1);
    unfocus();
    expect(camera.stopped).toBe(1);
  });
});
