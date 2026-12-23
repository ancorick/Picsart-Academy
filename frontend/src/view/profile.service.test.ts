import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Guest, OfficeSim, Own, Person } from "../sim/types";
import type { OfficeState } from "./store";

vi.mock("./session", () => ({ sessionNow: () => ({ sim }) }));
vi.mock("../config/backend", () => ({ BACKEND: "http://s", characterKey: () => "k" }));
const ANI = { first: "Ани", last: "Саргсян", wear: ["tee:pink"] },
  ASK = 60_000,
  /** one let in is asked after so often */
  SELDOM = 5 * ASK;
/** what the service tells everybody */
let all: { id: string; name: string; wear: string[] }[] = [];
type Answer = [status: number, body: object];
let kept: Map<string, string>, said: string[], me: Person | null, asked: string[], answer: (what: string) => Answer | null | Promise<Answer>, now: () => OfficeState, profile: typeof import("./profile"), guests: string[], elsewhere: (e: { key: string }) => void;
const sim = {
  people: [],
  me: () => me,
  putMe({ id = "", person, wear }: Own, atDoor: boolean) {
    said.push(me ? `dressed ${person} ${wear.join()}` : atDoor ? "door" : "inside");
    return (me = { me: true, guest: id } as Person);
  },
  removeMe: () => (said.push("removed"), (me = null)),
  freeMe: () => (said.push("freed"), (me = null)),
  setGuests: (list: readonly Guest[]) => void (guests = list.map((g) => g.person)),
} as unknown as OfficeSim;
const is = (status: string, more: object = {}): Answer => [200, { ...ANI, id: "1", status, ...more }];

beforeEach(async () => {
  vi.resetModules();
  vi.useFakeTimers();
  kept = new Map();
  said = [];
  asked = [];
  me = null;
  all = [];
  guests = [];
  vi.stubGlobal("addEventListener", (_: string, fn: typeof elsewhere) => void (elsewhere = fn));
  vi.stubGlobal("document", { hidden: false });
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k),
  });
  vi.stubGlobal("fetch", async (url: string, o: { method: string; headers: Record<string, string> }) => {
    const what = `${o.method} ${url.replace("http://s/api/", "")}`;
    if (what !== "GET character/all") asked.push(`${what} ${o.headers.authorization ?? ""}`.trim());
    const got = what === "GET character/all" ? ([200, { characters: all }] as Answer) : await answer(what);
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
    await vi.advanceTimersByTimeAsync(SELDOM);
    expect(said.at(-1)).toBe("dressed Ани Саргсян cap:red");
    answer = () => [410, { error: "gone" }];
    await vi.advanceTimersByTimeAsync(SELDOM);
    expect([said.slice(-2), now().profile, now().mine, kept.has("k")]).toEqual([["forget", "removed"], null, "removed", false]);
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
    expect([asked.at(-1), JSON.parse(kept.get("k")!), me]).toEqual(["POST character", { key: "N", id: "1", status: "pending" }, null]);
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
    await vi.advanceTimersByTimeAsync(SELDOM);
    expect(asked.at(-1)).toBe("GET character Bearer K");
    await profile.saveProfile({ ...ANI, wear: ["cap:red"] });
    free(is("approved")); // (as they were before the Save)
    await vi.advanceTimersByTimeAsync(0);
    expect(now().profile?.wear).toEqual(["cap:red"]);
  });
  it("everybody else's are on the map, asked for again; one's own is not there twice; opened again, they are there", async () => {
    all = [{ id: "1", name: "Ани С.", wear: [] }, { id: "7", name: "Нарек А.", wear: ["cap:red"] }];
    answer = () => is("approved", { key: "K" });
    await profile.saveProfile(ANI);
    profile.startProfile();
    await vi.advanceTimersByTimeAsync(0);
    expect(guests).toEqual(["Нарек А."]);
    all = [...all, { id: "8", name: "Лев Б.", wear: [] }];
    await vi.advanceTimersByTimeAsync(ASK);
    expect([guests, JSON.parse(kept.get("office-guests")!).length]).toEqual([["Нарек А.", "Лев Б."], 3]);
    guests = [];
    profile.startProfile();
    expect(guests).toEqual(["Нарек А.", "Лев Б."]);
  });
  it("another name is one more person: the first stays, either can be gone by and deleted", async () => {
    const TIM = { first: "Тигран", last: "Оганян", wear: [] };
    answer = () => is("approved", { key: "K" });
    await profile.saveProfile(ANI);
    answer = () => [201, { ...TIM, id: "2", status: "approved", key: "T" }];
    await profile.saveProfile(TIM);
    expect([asked.at(-1), said, guests, now().profile?.first]).toEqual(["POST character", ["door", "freed", "door"], ["Ани Саргсян"], "Тигран"]);
    profile.goBy("1");
    expect([guests, now().profile?.first, now().others.map((o) => [o.id, o.key])]).toEqual([["Тигран Оганян"], "Ани", [["2", "T"]]]);
    // (the same name typed again is the one of that name)
    answer = () => is("approved", { ...TIM, id: "2" });
    await profile.saveProfile({ ...TIM, first: "тигран" });
    expect([asked.at(-1), now().others.map((o) => o.id)]).toEqual(["PUT character Bearer T", ["1"]]);
    answer = () => [200, { ok: true }];
    await profile.removeProfile();
    expect([asked.at(-1), now().profile, guests]).toEqual(["DELETE character Bearer T", null, ["Ани Саргсян"]]);
  });
  it("the others wait too, are let in and deleted", async () => {
    kept.set("office-v2-me", JSON.stringify(ANI));
    kept.set("k", '{"key":"K","id":"1","status":"approved"}');
    kept.set("k-others", JSON.stringify([{ key: "T", id: "2", status: "pending", is: { ...ANI, first: "Лия" } }]));
    answer = () => null;
    profile.startProfile();
    await vi.advanceTimersByTimeAsync(0);
    expect(guests).toEqual([]);
    answer = () => is("approved", { id: "2", first: "Лия" });
    await vi.advanceTimersByTimeAsync(ASK);
    expect(guests).toEqual(["Лия Саргсян"]);
    answer = () => [410, {}];
    await vi.advanceTimersByTimeAsync(SELDOM);
    expect([guests, now().others.length]).toEqual([[], 0]);
  });
  it("changed in another page of the browser: the same here", async () => {
    answer = () => null;
    profile.startProfile();
    kept.set("office-v2-me", JSON.stringify(ANI));
    kept.set("k", '{"key":"K","id":"1","status":"approved"}');
    elsewhere({ key: "k" });
    await vi.advanceTimersByTimeAsync(60);
    expect([now().profile?.first, now().mine, me?.guest]).toEqual(["Ани", "approved", "1"]);
  });
  it("a declined one under another name is the same one, asked for again", async () => {
    answer = () => is("declined", { key: "K" });
    await profile.saveProfile(ANI);
    answer = () => is("pending", { first: "Анна" });
    await profile.saveProfile({ ...ANI, first: "Анна" });
    expect([asked.at(-1), now().others]).toEqual(["PUT character Bearer K", []]);
  });
});
