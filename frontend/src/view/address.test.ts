import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { linkTo, openAsked, placeIn, remember } from "./address";
import { commands, provide } from "./commands";
import { startSession, type Session } from "./session";
import { setOffice } from "./store";

describe("linkTo", () => {
  const page = "https://office.test/?test&wear=hoodie%3Ared&room=Hall&who=X#top";
  it("puts the place in and leaves all else as it is", () => {
    expect(linkTo({ kind: "room", name: "Alan Turing" }, page).href).toBe("https://office.test/?test=&wear=hoodie%3Ared&room=Alan+Turing#top");
    expect(linkTo({ kind: "who", name: "Ани" }, page).searchParams.get("who")).toBe("Ани");
  });
  it("takes both out", () => {
    const u = linkTo(null, page);
    expect(u.searchParams.has("room") || u.searchParams.has("who")).toBe(false);
    expect(u.searchParams.get("wear")).toBe("hoodie:red");
  });
});

describe("placeIn", () => {
  it("reads a room or a person, the person first", () => {
    expect(placeIn("?room=Alan++Turing+")).toEqual({ kind: "room", name: "Alan Turing" });
    expect(placeIn("?room=Hall&who=%D0%90%D0%BD%D0%B8")).toEqual({ kind: "who", name: "Ани" });
    expect(placeIn("?test&room=")).toBeNull();
  });
});

describe("the page's address", () => {
  const replaceState = vi.fn();
  let how = "navigate",
    stop = (): void => {};
  const open = (search: string): void => {
    vi.stubGlobal("location", { href: `https://office.test/${search}`, search });
    vi.stubGlobal("history", { state: { wardrobe: true }, replaceState });
    vi.spyOn(performance, "getEntriesByType").mockImplementation(() => [{ type: how } as unknown as PerformanceEntry]);
    stop = openAsked();
  };
  const went = (some: Partial<typeof commands>): (() => void) => provide(some);
  let out = (): void => {};
  beforeEach(() => {
    vi.useFakeTimers();
    how = "navigate";
    replaceState.mockClear();
    startSession({} as Session);
    setOffice({ boot: "gone" });
  });
  afterEach(() => {
    stop();
    out();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("is written over with the page's state kept", () => {
    open("");
    remember({ kind: "room", name: "Hall" });
    expect(replaceState).toHaveBeenCalledWith({ wardrobe: true }, "", new URL("https://office.test/?room=Hall"));
  });
  it("takes the camera to the room once the loading card has gone, once only", () => {
    const goRoom = vi.fn(() => null);
    out = went({ goRoom });
    setOffice({ boot: "fading" });
    open("?room=Alan+Turing");
    vi.advanceTimersByTime(2000);
    expect(goRoom).not.toHaveBeenCalled();
    setOffice({ boot: "gone" });
    vi.advanceTimersByTime(3000);
    expect(goRoom).toHaveBeenCalledTimes(1);
    expect(goRoom).toHaveBeenCalledWith("Alan Turing");
    expect(replaceState).not.toHaveBeenCalled();
  });
  it("waits for a person's name, half a minute at most", () => {
    let known: string | null = null;
    const goPerson = vi.fn(() => known);
    out = went({ goPerson });
    open("?who=ani&room=Hall");
    vi.advanceTimersByTime(5000);
    expect(goPerson.mock.calls.length).toBeGreaterThan(5);
    known = "Ani";
    vi.advanceTimersByTime(600);
    const asked = goPerson.mock.calls.length;
    vi.advanceTimersByTime(60_000);
    expect(goPerson).toHaveBeenCalledTimes(asked);

    known = null;
    goPerson.mockClear();
    open("?who=ani");
    vi.advanceTimersByTime(120_000);
    expect(goPerson.mock.calls.length).toBeLessThanOrEqual(61);
  });
  it("opened again: the place leaves the address and nobody is looked for", () => {
    const goRoom = vi.fn(() => null);
    out = went({ goRoom });
    how = "reload";
    open("?test&room=Hall");
    vi.advanceTimersByTime(5000);
    expect(goRoom).not.toHaveBeenCalled();
    expect(replaceState).toHaveBeenCalledWith({ wardrobe: true }, "", new URL("https://office.test/?test="));
  });
});
