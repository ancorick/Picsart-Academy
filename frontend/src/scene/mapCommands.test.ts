import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { buildFloor } from "../office/floor";
import { SimClock } from "../sim/clock";
import { createOfficeSim } from "../sim/office";
import { POSE, type Person } from "../sim/types";
import { both, bothShown, endBoth, tickBoth } from "../view/both";
import { setTurn } from "../view/camera/projection";
import { commands } from "../view/commands";
import { focusCamera, focusedPerson, focusedRoom, unfocus } from "../view/focus";
import { intro } from "../view/intro";
import { bodies, sampleBodies } from "../view/sampled";
import { startSession } from "../view/session";
import { office, setOffice } from "../view/store";
import { cam, camera } from "./camera/mapCamera";
import { cameTogether, keepWithTracked, modeSettled, provideMap } from "./mapCommands";
import { keeper } from "./picture/FrameKeeper";
import { modeNow } from "./place";

const floors = { 1: buildFloor(1), 2: buildFloor(2) },
  sim = createOfficeSim({ floors, seed: 1 }),
  kept = new Map<string, string>();
/** Somebody standing on floor n. */
const on = (n: 1 | 2): Person => sim.people.find((p) => !p.gone && p.now.floor === n && p.now.pose !== POSE.out)!;
const frames = (seconds: number): void => {
  for (let t = 0; t < seconds; t += 0.05) {
    camera.move(0.05);
    if (tickBoth(both, 50) === "together") cameTogether();
    setTurn(camera.env.turn, cam.a, camera.env.centre);
    camera.settle(0.05);
    keepWithTracked();
  }
};
/** The changes asked for wait here, as for the frame's end; run gives them one. */
let swaps: (() => void)[] = [];
const waitForFrames = (): void => {
  setOffice({ boot: "gone" });
  vi.spyOn(keeper, "change").mockImplementation((swap) => void swaps.push(swap));
};
const run = (): void => swaps.splice(0).forEach((fn) => fn());

let takeBack = (): void => {};
beforeAll(() => {
  startSession({ sim, clock: new SimClock(sim), floors });
  camera.resize(1600, 900);
  focusCamera(camera);
});
beforeEach(() => {
  vi.stubGlobal("location", { search: "" });
  vi.stubGlobal("localStorage", { setItem: (k: string, v: string) => void kept.set(k, v) });
  kept.clear();
  swaps = [];
  sampleBodies(sim, 0);
  unfocus();
  endBoth(both);
  intro.tick(1e9);
  while (intro.clock >= 0) intro.tick(1e9);
  // (the loading card is up: changes are made at once)
  setOffice({ floor: 1, both: false, boot: "on", openRoom: null, tip: null });
  takeBack = provideMap();
  cam.a = cam.aTo = 0;
  camera.fitView(true);
});
afterEach(() => {
  takeBack();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("the floor shown", () => {
  it("is fitted at the nearest quarter, kept for the next visit, built piece by piece", () => {
    cam.a = 0.3;
    cam.aTo = Math.PI / 2;
    commands.setFloor(2);
    expect([office().floor, modeNow(), cam.a, cam.aTo]).toEqual([2, "two", Math.PI / 2, Math.PI / 2]);
    expect(kept.get("office-v2-floor")).toBe("2");
    expect(intro.clock).toBe(300);
    frames(1);
    expect(cam.z).toBeCloseTo(0.6096, 3);
    commands.setFloor(1);
    expect([office().floor, modeNow(), intro.clock]).toEqual([1, "one", 640]);
  });
  it("comes at once under ?test, with nothing built", () => {
    vi.stubGlobal("location", { search: "?test" });
    commands.setFloor(2);
    expect([office().floor, intro.clock]).toEqual([2, -1]);
  });
  it("changes between two frames, and what is asked meanwhile waits for it", () => {
    waitForFrames();
    commands.setFloor(2);
    const name = commands.goRoom("grace hopper");
    expect([name, office().floor, swaps.length, modeSettled()]).toEqual(["Grace Hopper", 1, 1, false]);
    run(); // floor 2, and then the room asks for floor 1
    expect([office().floor, swaps.length]).toEqual([2, 1]);
    run();
    expect([office().floor, focusedRoom(), modeSettled()]).toEqual([1, "Grace Hopper", true]);
  });
});

describe("both floors", () => {
  it("go apart from floor 1 and come together on the floor asked for, the picture going on from where it is", () => {
    commands.showBoth();
    expect([both.on, both.from, office().both, modeNow()]).toEqual([true, 1, true, "both"]);
    expect(both.far).toBeGreaterThan(900);
    frames(1.5);
    expect([both.e, +cam.z.toFixed(3)]).toEqual([1, 0.345]);
    const y = cam.y;
    commands.leaveBoth(2);
    expect([office().floor, office().both, kept.get("office-v2-floor"), modeNow()]).toEqual([2, false, "2", "both"]);
    expect(Math.abs(cam.y - y)).toBeGreaterThan(300); // (the same place in floor 2's own space)
    expect(intro.clock).toBe(-1); // nothing is built
    frames(1.5);
    expect([bothShown(both), modeNow(), +cam.z.toFixed(3)]).toEqual([false, "two", 0.654]);
  });
  it("the same command again is the way back to the floor it was entered from", () => {
    commands.setFloor(2);
    commands.showBoth();
    commands.showBoth();
    expect([both.on, office().floor]).toEqual([false, 2]);
  });
  it("are not opened with the editor open", () => {
    setOffice({ panel: "admin" });
    commands.showBoth(true);
    setOffice({ panel: null });
    expect(both.on).toBe(false);
  });
  it("end at once for a room", () => {
    commands.showBoth();
    frames(1);
    expect(commands.goRoom("kitchen")).toBe("Kitchen");
    expect([bothShown(both), office().both, office().floor, modeNow()]).toEqual([false, false, 1, "one"]);
  });
});

describe("a place, a person", () => {
  it("a room of either floor by its name however it is typed; its card opens, letGo shuts it", () => {
    expect(commands.goRoom("ALAN  turing".replace("  ", " "))).toBe("Alan Turing");
    expect([office().floor, office().openRoom, focusedRoom()]).toEqual([2, "Alan Turing", "Alan Turing"]);
    commands.letGo();
    expect([office().openRoom, focusedRoom()]).toEqual([null, null]);
    expect(commands.goRoom("no such")).toBeNull();
  });
  it("somebody is come to and gone with, on to the other floor at the zoom it had", () => {
    const p = on(2);
    expect(commands.followPerson(p, 1.8)).toBe(true);
    expect([office().floor, focusedPerson()?.uid]).toEqual([2, p.uid]);
    frames(1);
    expect(camera.tracking).toBe(true);
    expect(cam.z).toBeCloseTo(1.8, 9);
    // down the stairs: the first floor is shown and they are still in the middle
    const was = { ...bodies[p.uid]! };
    Object.assign(bodies[p.uid]!, { floor: 1, i: 30, j: 22, z: 0 });
    frames(3);
    expect([office().floor, modeNow(), camera.tracking, focusedPerson()?.uid]).toEqual([1, "one", true, p.uid]);
    expect(cam.z).toBeCloseTo(1.8, 9);
    Object.assign(bodies[p.uid]!, was);
    commands.forget(p);
    expect([focusedPerson()?.uid, camera.tracking]).toEqual([undefined, false]);
  });
  it("nobody by that name", () => {
    expect([commands.goPerson(""), commands.goPerson("nobody here")]).toEqual([null, null]);
  });
});

it("a sheet's height is the store's and the camera's", () => {
  commands.cover(240);
  expect([office().covered, camera.covered]).toEqual([240, 240]);
  commands.cover(0);
});
it("taken back, the commands do nothing", () => {
  takeBack();
  commands.setFloor(2);
  expect(office().floor).toBe(1);
});
