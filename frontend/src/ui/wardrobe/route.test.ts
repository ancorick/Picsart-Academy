import { describe, expect, it } from "vitest";
import { addressOf, createRoute } from "./route";

/** A browser's history, its panel, and the words of both that come later: kept in `late` till they are let through. */
function browser(start = "https://x.am/?test&room=Ada%20Lovelace") {
  const steps: { state: unknown; url: string }[] = [{ state: null, url: start }];
  let at = 0,
    open = false,
    late: (() => void)[] = [],
    gone = false;
  const log: string[] = [];
  const now = () => steps[at]!;
  const go = (d: number): void => {
    late.push(() => {
      if (at + d < 0) return void (gone = true);
      if (at + d >= steps.length) return;
      at += d;
      route.popped();
    });
  };
  const shut = (): void => {
    if (!open) return;
    open = false;
    late.push(() => route.closed());
  };
  const route = createRoute({
    history: {
      get state() {
        return now().state;
      },
      pushState(state: unknown, _: string, url?: string | URL | null) {
        steps.splice(++at, Infinity, { state, url: String(url) });
      },
      replaceState(state: unknown, _: string, url?: string | URL | null) {
        steps[at] = { state, url: String(url) };
      },
      back: () => go(-1),
    },
    href: () => now().url,
    isOpen: () => open,
    open: () => void (open = true),
    shut,
  });
  return {
    route,
    shut,
    back: () => go(-1),
    forward: () => go(1),
    /** what was late comes, in its order */
    settle() {
      while (late.length) late.shift()!();
      log.push(this.is());
    },
    /** ... in the other order: the step before the word that it is shut */
    settleBackwards() {
      while (late.length) late.pop()!();
      log.push(this.is());
    },
    is: () => (open ? "open" : "shut") + (/[?&]wardrobe(&|$)/.test(new URL(now().url).search) ? "+" : "-"),
    log,
    left: () => gone,
    length: () => steps.length,
    url: () => now().url,
    again() {
      open = false;
      late = [];
    },
  };
}

describe("the wardrobe's address", () => {
  it("is written without an equals sign, and leaves the others as they are", () => {
    expect(addressOf("https://x.am/?test&room=Ada+Lovelace#a", true).href).toBe("https://x.am/?test&room=Ada+Lovelace&wardrobe#a");
    expect(addressOf("https://x.am/?test&wardrobe", false).href).toBe("https://x.am/?test");
    expect(addressOf("https://x.am/?wardrobe=", false).href).toBe("https://x.am/");
  });
  it("back shuts it, forward opens it, its own buttons make the step back", () => {
    const b = browser(),
      step = (f: () => void): void => {
        f();
        b.settle();
      };
    step(() => b.route.go());
    step(b.back);
    step(b.forward);
    step(b.shut);
    step(() => b.route.go());
    step(b.shut);
    expect(b.log).toEqual(["open+", "shut-", "open+", "shut-", "open+", "shut-"]);
    expect([b.length(), b.left()]).toEqual([2, false]);
  });
  it("holds when the word that it is shut comes late", () => {
    const b = browser();
    b.route.go();
    b.settle();
    b.back();
    b.forward();
    b.settle();
    expect(b.is()).toBe("open+");
    b.shut();
    b.settleBackwards();
    expect(b.is()).toBe("shut-");
    expect(b.left()).toBe(false);
  });
  it("shut and opened again at once: stays open, with its address", () => {
    const b = browser();
    b.route.go();
    b.settle();
    b.shut();
    b.route.go(); // before "close" has come
    b.settle();
    expect(b.is()).toBe("open+");
    b.shut();
    b.settle();
    expect(b.is()).toBe("shut-");
    // and after "close", before the step back it asked for
    b.route.go();
    b.settle();
    b.shut();
    b.route.closed();
    b.route.go();
    b.settle();
    expect(b.is()).toBe("open+");
    b.shut();
    b.settle();
    expect([b.is(), b.left()]).toEqual(["shut-", false]);
  });
  it("a link to it puts the map behind it; loaded anew it does so no more", () => {
    const b = browser("https://x.am/?test&wardrobe");
    expect(b.route.arrive()).toBe(true);
    b.route.up();
    expect([b.is(), b.length()]).toEqual(["open+", 2]);
    b.again();
    expect(b.route.arrive()).toBe(true);
    b.route.up();
    expect([b.is(), b.length()]).toEqual(["open+", 2]);
    b.back();
    b.settle();
    expect([b.is(), b.url(), b.left()]).toEqual(["shut-", "https://x.am/?test", false]);
    expect(browser().route.arrive()).toBe(false);
  });
  it("back pressed while the page still loads: it does not open", () => {
    const b = browser("https://x.am/?wardrobe");
    b.route.arrive();
    b.back();
    b.settle();
    b.route.up();
    expect(b.is()).toBe("shut-");
  });
});
