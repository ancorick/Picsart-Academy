import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { counted, loading } from "./loading";
import { askedMode, autoStart, savedMode, setAutoQuality, setQualityMode, startQuality } from "./quality";
import { office } from "./store";

const DAY = 24 * 3600 * 1000;
let kept: Map<string, string>, address: string, coarse: boolean;

beforeEach(() => {
  kept = new Map();
  address = "https://office.test/";
  coarse = false;
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
    removeItem: (k: string) => void kept.delete(k),
  });
  vi.stubGlobal("navigator", { deviceMemory: 8, hardwareConcurrency: 8 });
  vi.stubGlobal("matchMedia", () => ({ matches: coarse }));
  vi.stubGlobal("location", {
    get href() {
      return address;
    },
  });
  vi.stubGlobal("history", {
    state: null,
    replaceState: (_: unknown, __: string, url: URL) => void (address = url.href),
  });
});
afterEach(() => vi.unstubAllGlobals());

const asks = (q: string) => askedMode(new URLSearchParams(q));

describe("the address", () => {
  it("asks for this visit; ?lq is heard before ?test", () => {
    expect(["", "?lq", "?lq=1", "?lq=0", "?lq=auto", "?test", "?test&lq", "?test&lq=auto"].map(asks)).toEqual([
      null,
      "low",
      "low",
      "high",
      "auto",
      "high",
      "low",
      "auto",
    ]);
  });
});

describe("the start", () => {
  it("goes by the address, then the choice, then the device", () => {
    kept.set("office-v2-quality", "low");
    startQuality("?lq=0");
    expect(office()).toMatchObject({ qualityMode: "low", qualityAsked: "high", quality: "high" });
    startQuality("");
    expect(office()).toMatchObject({ qualityMode: "low", qualityAsked: null, quality: "low" });
    kept.set("office-v2-quality", "best");
    startQuality("");
    expect(office()).toMatchObject({ qualityMode: "auto", quality: "high" });
  });
  it("Auto: low on a small device or one found slow this week, medium on a phone", () => {
    expect(autoStart()).toBe("high");
    coarse = true;
    expect(autoStart()).toBe("medium");
    kept.set("office-v2-light", String(Date.now() - 6 * DAY));
    expect(autoStart()).toBe("low");
    expect(autoStart(Date.now() + 2 * DAY)).toBe("medium");
    // (rubbish, a time to come)
    for (const odd of ["{", String(Date.now() + 9 * DAY)]) {
      kept.set("office-v2-light", odd);
      expect(autoStart()).toBe("medium");
    }
    kept.clear();
    vi.stubGlobal("navigator", { hardwareConcurrency: 2 });
    expect(autoStart()).toBe("low");
  });
});

describe("a change", () => {
  it("is kept, Auto as nothing, and takes ?lq off the address", () => {
    address = "https://office.test/?lq&room=Hopper";
    startQuality("?lq");
    setQualityMode("medium");
    expect(office()).toMatchObject({ qualityMode: "medium", qualityAsked: null, quality: "medium" });
    expect(savedMode()).toBe("medium");
    expect(address).toBe("https://office.test/?room=Hopper");
    setQualityMode("auto");
    expect(kept.size).toBe(0);
    expect(office().quality).toBe("medium"); // (from where it is)
  });
  it("High: the device is looked at again", () => {
    kept.set("office-v2-light", String(Date.now()));
    startQuality("");
    expect(office().quality).toBe("low");
    setQualityMode("high");
    expect(kept.has("office-v2-light")).toBe(false);
  });
  it("by Auto: only while it is Auto's to choose; low is remembered until it goes up", () => {
    startQuality("?lq=0");
    setAutoQuality("low");
    expect(office().quality).toBe("high");
    startQuality("");
    setAutoQuality("medium");
    expect(kept.has("office-v2-light")).toBe(false);
    setAutoQuality("low");
    expect(kept.has("office-v2-light")).toBe(true);
    setAutoQuality("medium");
    expect(kept.has("office-v2-light")).toBe(false);
  });
  it("lives without a storage", () => {
    vi.stubGlobal("localStorage", undefined);
    startQuality("");
    setQualityMode("low");
    expect(office().quality).toBe("low");
  });
});

it("counts what came and what failed the same", async () => {
  const { asked, done } = loading;
  await Promise.allSettled([counted(Promise.resolve(1)), counted(Promise.reject(new Error("no picture")))]);
  expect([loading.asked - asked, loading.done - done]).toEqual([2, 2]);
});
