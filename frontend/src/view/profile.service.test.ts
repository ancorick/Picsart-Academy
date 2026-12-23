import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { OfficeSim, Person } from "../sim/types";
import type { OfficeState } from "./store";

vi.mock("./session", () => ({ sessionNow: () => ({ sim }) }));
vi.mock("../config/backend", () => ({ BACKEND: "http://s", characterKey: () => "k" }));
const ANI = { first: "Ани", last: "Саргсян", wear: ["tee:pink"] },
  ASK = 20_000;
type Answer = [status: number, body: object];
let kept: Map<string, string>, said: string[], me: Person | null, asked: string[], answer: (what: string) => Answer | null | Promise<Answer>, now: () => OfficeState, profile: typeof import("./profile");
const sim = {
  me: () => me,
  putMe: (_: unknown, atDoor: boolean) => (said.push(atDoor ? "door" : "inside"), (me = { me: true } as Person)),
  dressMe: ({ person, wear }: { person: string; wear: readonly string[] }) => void said.push(`dressed ${person} ${wear.join()}`),
  removeMe: () => (said.push("removed"), (me = null)),
} as unknown as OfficeSim;
const is = (status: string, more: object = {}): Answer => [200, { ...ANI, id: "1", status, ...more }];

beforeEach(async () => {
  vi.resetModules();
  vi.useFakeTimers();
  kept = new Map();
  said = [];
  asked = [];
  me = null;
  vi.stubGlobal("document", { hidden: false });
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k),
  });
  vi.stubGlobal("fetch", async (url: string, o: { method: string; headers: Record<string, string> }) => {
    const what = `${o.method} ${url.replace("http://s/api/", "")}`;
    asked.push(`${what} ${o.headers.authorization ?? ""}`.trim());
    const got = await answer(what);
    if (!got) throw new TypeError("no answer");
    return new Response(JSON.stringify(got[1]), { status: got[0] });
  });
  profile = await import("./profile");
  // (the module's own store: it was made anew with it)
  const store = await import("./store");
  now = store.office;
  store.setOffice({ profile: null, mine: null });
  (await import("./commands")).provide({ forget: () => void said.push("forget"), followPerson: () => true });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("one's own person with the service", () => {
  it("waits off the map, comes in at the door when let in, is dressed by the admin, is gone when deleted", async () => {
    answer = () => is("pending", { key: "K" });
    profile.startProfile();
    expect((await profile.saveProfile(ANI)).mine).toBe("pending");
    expect([said, now().profile?.first]).toEqual([[], "Ани"]);
    answer = () => is("approved");
    await vi.advanceTimersByTimeAsync(ASK);
    expect([said, now().mine, asked.at(-1)]).toEqual([["door"], "approved", "GET character Bearer K"]);
    answer = () => is("approved", { wear: ["cap:red"] });
    await vi.advanceTimersByTimeAsync(3 * ASK);
    expect(said.at(-1)).toBe("dressed Ани Саргсян cap:red");
    answer = () => [410, { error: "gone" }];
    await vi.advanceTimersByTimeAsync(3 * ASK);
    expect([said.slice(-2), now().profile, now().mine, kept.size]).toEqual([["forget", "removed"], null, "removed", 0]);
  });
  it("opened again: waiting they are not there, let in they are inside, no answer changes nothing", () => {
    answer = () => null;
    kept.set("office-v2-me", JSON.stringify(ANI));
    kept.set("k", '{"key":"K","status":"pending"}');
    profile.startProfile();
    expect(said).toEqual([]);
    kept.set("k", '{"key":"K","status":"approved"}');
    profile.startProfile();
    expect(said).toEqual(["inside"]);
  });
  it("is sent again to a service that began anew", async () => {
    kept.set("office-v2-me", JSON.stringify(ANI));
    kept.set("k", '{"key":"K","status":"approved"}');
    answer = what => (what.startsWith("GET") ? [404, {}] : is("pending", { key: "N" }));
    profile.startProfile();
    await vi.advanceTimersByTimeAsync(0);
    expect([asked.at(-1), JSON.parse(kept.get("k")!), me]).toEqual(["POST character Bearer K", { key: "N", status: "pending" }, null]);
  });
  it("not taken by the service: told, all as it was", async () => {
    answer = () => null;
    await expect(profile.saveProfile(ANI)).rejects.toThrow("не отвечает");
    expect([said, now().profile, kept.size]).toEqual([[], null, 0]);
    answer = () => is("approved", { key: "K" });
    await profile.saveProfile(ANI);
    answer = () => null;
    await expect(profile.removeProfile()).rejects.toThrow("не отвечает");
    expect(now().profile?.first).toBe("Ани");
  });
  it("an answer asked for before a Save does not undo it", async () => {
    answer = () => is("approved", { key: "K" });
    profile.startProfile();
    await profile.saveProfile(ANI);
    let free = (_: Answer): void => {};
    answer = what => (what.startsWith("GET") ? new Promise<Answer>(r => (free = r)) : is("approved", { wear: ["cap:red"] }));
    await vi.advanceTimersByTimeAsync(3 * ASK);
    expect(asked.at(-1)).toBe("GET character Bearer K");
    await profile.saveProfile({ ...ANI, wear: ["cap:red"] });
    free(is("approved")); // (as they were before the Save)
    await vi.advanceTimersByTimeAsync(0);
    expect(now().profile?.wear).toEqual(["cap:red"]);
  });
});
