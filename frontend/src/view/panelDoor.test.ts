import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { enterPanel, isLogin, isRefused } from "./panelDoor";
import { office, setOffice } from "./store";

vi.mock("../config/backend", () => ({ BACKEND: "http://s", SITE_ROOT: "http://site/", tokenKey: () => "panel", memberKey: () => "m" }));
let kept: Map<string, string>, asked: string[], went: string[], status: number;
beforeEach(() => {
  kept = new Map();
  asked = [];
  went = [];
  status = 200;
  vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) });
  vi.stubGlobal("location", { assign: (to: string) => void went.push(to) });
  vi.stubGlobal("fetch", async (url: string, o: { body: string }) => {
    asked.push(`${url} ${o.body}`);
    return Response.json(status === 200 ? { token: "T", account: { role: "admin" } } : { error: "Неверный логин или пароль" }, { status });
  });
  setOffice({ door: "login", member: null });
});
afterEach(() => vi.unstubAllGlobals());

it("a login of the panel: its session is kept, that page is opened, nobody is signed in on the map", async () => {
  await enterPanel(" boss ", "secret-pw");
  expect(asked).toEqual(['http://s/api/auth/login {"login":"boss","password":"secret-pw"}']);
  expect([...kept]).toEqual([["panel", "T"]]);
  expect(went).toEqual(["http://site/admin/"]);
  expect(office()).toMatchObject({ door: null, member: null });
});
it("refused: nothing is kept, the page stays", async () => {
  status = 401;
  const e = await enterPanel("boss", "no").catch((x: unknown) => x);
  expect(isRefused(e)).toBe(true);
  expect([kept.size, went.length, office().door]).toEqual([0, 0, "login"]);
});
it("a login is Latin and one word: a name in other letters is never asked about", () => {
  expect(["paoffice", "a.b@c", "Boss1"].every(isLogin)).toBe(true);
  expect(["Ани", "Ani Maria", "ab", ""].some(isLogin)).toBe(false);
});
