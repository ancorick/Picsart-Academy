import { describe, expect, it, vi } from "vitest";
import { ApiError, createClient, SessionEnded } from "./client";
import { officeApi } from "./office";

const answer = (status: number, body: unknown): Response =>
  new Response(typeof body === "string" ? body : JSON.stringify(body), { status });

function made(reply: (url: string, init: RequestInit) => Promise<Response>, token: string | null = "t1") {
  const state = { token },
    onExpired = vi.fn(() => {
      state.token = null;
    }),
    ask = vi.fn((url: RequestInfo | URL, init?: RequestInit) => reply(String(url), init ?? {}));
  const call = createClient({ base: () => "http://s/backend", token: () => state.token, onExpired, fetch: ask });
  return { state, onExpired, ask, call, api: officeApi(call) };
}
const failure = async (work: Promise<unknown>): Promise<ApiError> => {
  const e: unknown = await work.then(
    () => null,
    (x: unknown) => x,
  );
  if (!(e instanceof ApiError)) throw new Error(`not an ApiError: ${String(e)}`);
  return e;
};

describe("the client", () => {
  it("sends JSON with the token and gives the answer", async () => {
    const c = made(async () => answer(200, { ok: 1 }));
    expect(await c.call("POST", "/api/x", { a: 1 })).toEqual({ ok: 1 });
    const [url, init] = c.ask.mock.calls[0];
    expect(url).toBe("http://s/backend/api/x");
    expect(init).toEqual({
      method: "POST",
      headers: { "content-type": "application/json", authorization: "Bearer t1" },
      body: '{"a":1}',
    });
  });
  it("no token: no header", async () => {
    const c = made(async () => answer(200, {}), null);
    await c.call("GET", "/api/meta");
    expect(c.ask.mock.calls[0][1]).toEqual({
      method: "GET",
      headers: { "content-type": "application/json" },
      body: undefined,
    });
  });
  it("no network", async () => {
    const e = await failure(made(() => Promise.reject(new TypeError("Failed to fetch"))).call("GET", "/x"));
    expect([e.message, e.status]).toEqual(["Сервис офиса не отвечает: проверьте связь и попробуйте ещё раз", 0]);
  });
  it("tells the service's own words, or the status when there are none", async () => {
    expect((await failure(made(async () => answer(400, { error: "Нужно имя" })).call("POST", "/x"))).message).toBe(
      "Нужно имя",
    );
    expect((await failure(made(async () => answer(502, "<html>")).call("GET", "/x"))).message).toBe("Ошибка 502");
  });
  it("a 401 at the login is a wrong password", async () => {
    const c = made(async () => answer(401, { error: "Неверный логин или пароль" }));
    expect((await failure(c.api.login("a", "b"))).message).toBe("Неверный логин или пароль");
    expect(c.onExpired).not.toHaveBeenCalled();
  });
  it("a 401 elsewhere ends the session, once for several at a time", async () => {
    const c = made(async () => answer(401, { error: "Нужно войти" }));
    const all = await Promise.all([failure(c.api.says()), failure(c.api.accounts()), failure(c.api.me())]);
    expect(all.map(e => e.message)).toEqual(Array(3).fill("Сессия закончилась, войдите снова"));
    expect(all.filter(e => e instanceof SessionEnded)).toHaveLength(1);
    expect(c.onExpired).toHaveBeenCalledTimes(1);
  });
  it("a late 401 of an old session leaves the new one alone", async () => {
    let reply = (_: Response): void => {};
    const c = made(() => new Promise(done => (reply = done)));
    const late = failure(c.api.says());
    c.state.token = "t2";
    reply(answer(401, {}));
    expect(await late).not.toBeInstanceOf(SessionEnded);
    expect(c.state.token).toBe("t2");
  });
});

describe("the addresses", () => {
  it("as the old page asked them", async () => {
    const c = made(async () => answer(200, {}), null);
    const key = "[1] AI-Native Product Engineering";
    await c.api.say("");
    await c.api.say("Ани К.");
    await c.api.people({ kind: "student" });
    await c.api.people({ all: true, q: "а&б" });
    await c.api.courses(true);
    await c.api.addStudent(key, { name: "x" });
    await c.api.mark(key, "2026-12-22");
    await c.api.putSay("привет");
    expect(c.ask.mock.calls.map(([u]) => String(u).replace("http://s/backend", ""))).toEqual([
      "/api/say",
      `/api/say?name=${encodeURIComponent("Ани К.")}`,
      "/api/people?kind=student&q=",
      `/api/people?kind=&q=${encodeURIComponent("а&б")}&all=1`,
      "/api/courses?all=1",
      `/api/courses/${encodeURIComponent(key)}/students`,
      `/api/attendance/${encodeURIComponent(key)}/2026-12-22`,
      "/api/say",
    ]);
    expect(c.ask.mock.calls[7][1]?.body).toBe('{"text":"привет"}'); // (a teacher sends no name)
  });
});
