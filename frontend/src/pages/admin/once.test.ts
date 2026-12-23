import { describe, expect, it, vi } from "vitest";
import { ApiError, SessionEnded } from "../../events/api/client";
import { makeOnce } from "./once";
import { tellIn } from "./tell";

describe("once", () => {
  it("a double press sends one, another key goes along with it, a later press is sent", async () => {
    const once = makeOnce(),
      sent: string[] = [];
    let answer = (): void => {};
    const work = (what: string) => (): Promise<void> => {
      sent.push(what);
      return new Promise(r => (answer = r));
    };
    const first = once("a", work("a1"));
    await once("a", work("a2"));
    const done = answer;
    void once("b", work("b"));
    done();
    await first;
    void once("a", work("a3"));
    expect(sent).toEqual(["a1", "b", "a3"]);
  });
  it("after a failure it may be tried again", async () => {
    const once = makeOnce(),
      again = vi.fn(async () => {});
    await expect(once("a", () => Promise.reject(new Error("no")))).rejects.toThrow("no");
    await once("a", again);
    expect(again).toHaveBeenCalledOnce();
  });
});

it("a form's error is told in it, the session's end and what the form no longer shows in a window", () => {
  const alert = vi.fn(),
    show = vi.fn();
  vi.stubGlobal("alert", alert);
  tellIn(show, new ApiError("Нужно имя", 400));
  tellIn(show, new SessionEnded("Сессия закончилась", 401));
  tellIn(show, new ApiError("Такая запись уже есть", 409), false);
  vi.unstubAllGlobals();
  expect(show.mock.calls).toEqual([["Нужно имя"]]);
  expect(alert.mock.calls).toEqual([["Сессия закончилась"], ["Такая запись уже есть"]]);
});
