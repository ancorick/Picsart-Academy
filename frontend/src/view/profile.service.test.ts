import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Guest, OfficeSim, Own, Person } from "../sim/types";
import type { OfficeState } from "./store";

vi.mock("./session", () => ({ sessionNow: () => ({ sim }) }));
vi.mock("../config/backend", () => ({ BACKEND: "http://s", characterKey: () => "k", memberKey: () => "m" }));
const ANI = { first: "Ани", last: "Саргсян", wear: ["tee:pink"] },
  MEMBER = { id: "m1", first: "Ани", last: "Саргсян" },
  ASK = 60_000,
  /** one let in is asked after so often */
  SELDOM = 5 * ASK;
/** what the service tells everybody */
let all: { id: string; name: string; wear: string[] }[] = [];
type Answer = [status: number, body: object];
let kept: Map<string, string>, said: string[], me: Person | null, asked: string[], sent: unknown, answer: (what: string) => Answer | null | Promise<Answer>, now: () => OfficeState, profile: typeof import("./profile"), guests: string[], elsewhere: (e: { key: string }) => void;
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
const is = (status: string, more: object = {}): Answer => [200, { ...ANI, id: "1", status, ...more }],
  /** what the account has */
  has = (characters: Answer[], ...removed: string[]): Answer => [200, { token: "T", member: MEMBER, characters: characters.map((c) => c[1]), removed }],
  signedIn = (): void => void kept.set("m", JSON.stringify({ token: "T", ...MEMBER }));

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
  vi.stubGlobal("fetch", async (url: string, o: { method: string; headers: Record<string, string>; body?: string }) => {
    if (o.body) sent = JSON.parse(o.body);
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
  store.setOffice({ profile: null, mine: null, member: null });
  (await import("./commands")).provide({ forget: () => void said.push("forget"), followPerson: () => true });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("one's own person with the service", () => {
  it("waits off the map, comes in at the door when let in, is dressed by the admin, is gone when deleted", async () => {
    signedIn();
    answer = () => has([]);
    profile.startProfile();
    answer = () => is("pending");
    expect((await profile.saveProfile(ANI)).mine).toBe("pending");
    expect([said, now().profile?.first]).toEqual([[], "Ани"]);
    answer = () => has([is("approved")]);
    await vi.advanceTimersByTimeAsync(ASK);
    expect([said, now().mine, asked.at(-1)]).toEqual([["door"], "approved", "GET member Bearer T"]);
    answer = () => has([is("approved", { wear: ["cap:red"] })]);
    await vi.advanceTimersByTimeAsync(SELDOM);
    expect(said.at(-1)).toBe("dressed Ани Саргсян cap:red");
    answer = () => has([], "1");
    await vi.advanceTimersByTimeAsync(SELDOM);
    expect([said.slice(-2), now().profile, now().mine, kept.has("k")]).toEqual([["forget", "removed"], null, "removed", false]);
  });
  it("opened again: waiting they are not there, let in they are inside, no answer changes nothing", async () => {
    signedIn();
    answer = () => null;
    kept.set("office-v2-me", JSON.stringify(ANI));
    kept.set("k", '{"id":"1","status":"pending"}');
    profile.startProfile();
    expect(said).toEqual([]);
    kept.set("k", '{"id":"1","status":"approved"}');
    profile.startProfile();
    await vi.advanceTimersByTimeAsync(0);
    expect([said, now().member?.first]).toEqual([["inside"], "Ани"]);
  });
  it("not taken by the service: told, all as it was", async () => {
    signedIn();
    answer = () => null;
    profile.startProfile();
    await expect(profile.saveProfile(ANI)).rejects.toThrow("не отвечает");
    expect([said, now().profile, kept.has("k")]).toEqual([[], null, false]);
    answer = () => is("approved");
    await profile.saveProfile(ANI);
    answer = () => null;
    await expect(profile.removeProfile()).rejects.toThrow("не отвечает");
    expect(now().profile?.first).toBe("Ани");
  });
  it("an answer asked for before a Save does not undo it", async () => {
    signedIn();
    answer = () => has([is("approved")]);
    profile.startProfile();
    await vi.advanceTimersByTimeAsync(0);
    let free = (_: Answer): void => {};
    answer = (what) => (what.startsWith("GET") ? new Promise<Answer>((r) => (free = r)) : is("approved", { wear: ["cap:red"] }));
    await vi.advanceTimersByTimeAsync(SELDOM);
    expect(asked.at(-1)).toBe("GET member Bearer T");
    await profile.saveProfile({ ...ANI, wear: ["cap:red"] });
    free(has([is("approved")])); // (as they were before the Save)
    await vi.advanceTimersByTimeAsync(0);
    expect(now().profile?.wear).toEqual(["cap:red"]);
  });
  it("everybody else's are on the map, asked for again; one's own is not there twice; opened again, they are there", async () => {
    signedIn();
    all = [{ id: "1", name: "Ани С.", wear: [] }, { id: "7", name: "Нарек А.", wear: ["cap:red"] }];
    answer = () => has([is("approved")]);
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
    signedIn();
    answer = () => has([is("approved")]);
    profile.startProfile();
    await vi.advanceTimersByTimeAsync(0);
    said = [];
    answer = () => [201, { ...TIM, id: "2", status: "approved" }];
    await profile.saveProfile(TIM);
    expect([asked.at(-1), said, guests, now().profile?.first]).toEqual(["POST character Bearer T", ["freed", "door"], ["Ани Саргсян"], "Тигран"]);
    profile.goBy("1");
    expect([guests, now().profile?.first, now().others.map((o) => o.id)]).toEqual([["Тигран Оганян"], "Ани", ["2"]]);
    // (the same name typed again is the one of that name)
    answer = () => is("approved", { ...TIM, id: "2" });
    await profile.saveProfile({ ...TIM, first: "тигран" });
    expect([asked.at(-1), now().others.map((o) => o.id)]).toEqual(["PUT character/2 Bearer T", ["1"]]);
    answer = () => [200, { ok: true }];
    await profile.removeProfile();
    expect([asked.at(-1), now().profile, guests]).toEqual(["DELETE character/2 Bearer T", null, ["Ани Саргсян"]]);
  });
  it("a declined one under another name is the same one, asked for again", async () => {
    signedIn();
    answer = () => has([is("declined")]);
    profile.startProfile();
    await vi.advanceTimersByTimeAsync(0);
    answer = () => is("pending", { first: "Анна" });
    await profile.saveProfile({ ...ANI, first: "Анна" });
    expect([asked.at(-1), now().others]).toEqual(["PUT character/1 Bearer T", []]);
  });
  it("changed in another page of the browser: the same here", async () => {
    answer = () => null;
    profile.startProfile();
    signedIn();
    kept.set("office-v2-me", JSON.stringify(ANI));
    kept.set("k", '{"id":"1","status":"approved"}');
    elsewhere({ key: "m" });
    await vi.advanceTimersByTimeAsync(60);
    expect([now().profile?.first, now().mine, me?.guest, now().member?.id]).toEqual(["Ани", "approved", "1", "m1"]);
  });
});

describe("the account", () => {
  const WHO = { first: "Ани", last: "Саргсян", password: "1234" };
  it("signed in on another device: all it has is here; signed out: nothing of it, their person is everybody's", async () => {
    answer = () => null;
    profile.startProfile();
    expect(profile.isNewcomer()).toBe(true);
    answer = () => has([is("approved"), is("approved", { id: "2", first: "Лия" })]);
    await profile.enter("login", WHO);
    expect([asked.at(-1), now().member?.first, now().profile?.first, guests, said, profile.isNewcomer()]).toEqual(["POST member/login", "Ани", "Ани", ["Лия Саргсян"], ["door"], false]);
    answer = () => [200, { ok: true }];
    profile.leaveAccount();
    expect([asked.at(-1), said.at(-1), now().member, now().profile, now().others, kept.has("m"), kept.has("k")]).toEqual(["POST member/logout Bearer T", "freed", null, null, [], false, false]);
  });
  it("a wrong password: told, nothing changes", async () => {
    answer = () => [401, { error: "Неверное имя, фамилия или пароль" }];
    await expect(profile.enter("login", WHO)).rejects.toThrow("Неверное имя");
    expect([now().member, kept.size]).toEqual([null, 0]);
  });
  it("its session over: signed out here", async () => {
    signedIn();
    kept.set("office-v2-me", JSON.stringify(ANI));
    kept.set("k", '{"id":"1","status":"approved"}');
    answer = () => [401, {}];
    profile.startProfile();
    await vi.advanceTimersByTimeAsync(0);
    expect([now().member, now().profile, kept.has("m")]).toEqual([null, null, false]);
  });
  it("one made before there were accounts is there with none, and is the account's once signed up", async () => {
    kept.set("office-v2-me", JSON.stringify(ANI));
    kept.set("k", '{"key":"K","status":"approved"}');
    answer = () => is("approved");
    profile.startProfile();
    await vi.advanceTimersByTimeAsync(0);
    expect([asked.at(-1), me?.guest, profile.isNewcomer()]).toEqual(["GET character Bearer K", "1", false]);
    answer = () => has([is("approved")]);
    await profile.enter("register", WHO);
    expect([sent, JSON.parse(kept.get("k")!), said.filter((s) => s !== "inside").length]).toEqual([{ ...WHO, keys: ["K"] }, { id: "1", status: "approved" }, 1]);
  });
  it("one the service never knew stays in the browser, and Save makes them in the account", async () => {
    kept.set("office-v2-me", JSON.stringify(ANI));
    kept.set("k", '{"key":"K","status":"approved"}');
    answer = () => [404, {}];
    profile.startProfile();
    await vi.advanceTimersByTimeAsync(0);
    expect([now().profile?.first, now().mine, me?.guest, profile.isNewcomer()]).toEqual(["Ани", null, "", true]);
    answer = () => has([]);
    await profile.enter("register", WHO);
    expect(now().profile?.wear).toEqual(ANI.wear);
    answer = () => is("pending");
    await profile.saveProfile(ANI);
    expect([asked.at(-1), now().mine, me]).toEqual(["POST character Bearer T", "pending", null]);
  });
});
