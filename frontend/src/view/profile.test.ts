import { beforeEach, describe, expect, it, vi } from "vitest";
import type { OfficeSim, Person } from "../sim/types";
import { provide } from "./commands";
import { removeProfile, saveProfile, showMe, startProfile } from "./profile";
import { office, setOffice } from "./store";

// (the building itself is not made here)
vi.mock("./session", () => ({ sessionNow: () => ({ sim }) }));
const KEY = "office-v2-me";
let kept: Map<string, string>, said: string[], me: Person | null;
const sim = {
  me: () => me,
  putMe(own: { person: string; wear: readonly string[] }, atDoor: boolean) {
    said.push(`${atDoor ? "door" : "inside"} ${own.person} ${own.wear.join()}`);
    return (me = { me: true } as Person);
  },
  dressMe: (own: { person: string; wear: readonly string[] }) => void said.push(`dressed ${own.person} ${own.wear.join()}`),
  removeMe() {
    said.push("removed");
    me = null;
  },
} as unknown as OfficeSim;

beforeEach(() => {
  kept = new Map();
  said = [];
  me = null;
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k),
  });
  setOffice({ profile: null });
  provide({ forget: () => void said.push("forget"), followPerson: () => (said.push("follow"), true) });
});

describe("one's own person", () => {
  it("made by the old site, is on the map from the start", () => {
    kept.set(KEY, '{"first":"Арам","last":"Петросян","wear":["jeans:blue","hoodie:red"]}');
    startProfile();
    startProfile();
    expect(said).toEqual(["inside Арам Петросян jeans:blue,hoodie:red"]);
    expect(office().profile?.first).toBe("Арам");
  });
  it("comes in at the door the first time, then changes where they are", () => {
    startProfile();
    showMe();
    saveProfile({ first: "Ани", last: "Саргсян", wear: ["tee:pink"] });
    showMe();
    const wear = office().profile!.wear;
    saveProfile({ first: "Ани", last: "Петросян", wear: ["tee:pink"] });
    expect(said).toEqual(["door Ани Саргсян tee:pink", "follow", "dressed Ани Петросян tee:pink"]);
    expect(office().profile!.wear).not.toBe(wear);
    expect(JSON.parse(kept.get(KEY)!)).toEqual({ first: "Ани", last: "Петросян", wear: ["tee:pink"] });
  });
  it("is gone when deleted, the camera let go first", () => {
    saveProfile({ first: "Ани", last: "Саргсян", wear: [] });
    said = [];
    removeProfile();
    expect(said).toEqual(["forget", "removed"]);
    expect([kept.size, office().profile]).toEqual([0, null]);
  });
  it("lives till the page is shut where nothing can be kept", () => {
    const no = () => {
      throw new Error("shut");
    };
    vi.stubGlobal("localStorage", { getItem: no, setItem: no, removeItem: no });
    startProfile();
    saveProfile({ first: "Ани", last: "Саргсян", wear: [] });
    expect(office().profile?.last).toBe("Саргсян");
    removeProfile();
    expect(office().profile).toBeNull();
  });
});
