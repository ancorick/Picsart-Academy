// The small modules: profile, season, light, backend, stress, features.
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import * as services from "./backend";
import { type PageLike, servicesOf, setPage } from "./backend";
import { FEATURES } from "./features";
import { lightAt } from "./light";
import { fullName, isName, nameError, parseProfile, tidy } from "./profile";
import { inSeason, snowWanted } from "./season";
import { STAMP } from "./stamp";
import { stressOf } from "./stress";

describe("profile", () => {
  it("tidies a name", () => {
    expect(tidy("  Анна \n  Мария ")).toBe("Анна Мария");
    expect(tidy(null)).toBe("");
    expect(tidy("a".repeat(23) + " b")).toBe("a".repeat(23));
    expect(tidy("я".repeat(30))).toHaveLength(24);
  });
  it("knows a name", () => {
    for (const s of ["Ян", "Анна-Мария", "O’Neil", "D'Arc", "Արամ", "Jr. X", "Zoë"]) expect(isName(s), s).toBe(true);
    for (const s of ["", "Я", "Я.", "R2D2", "Анна!", "- -", "<b>"]) expect(isName(s), s).toBe(false);
  });
  it("says what is wrong", () => {
    expect(nameError("  ", "first")).toBe("Напишите имя");
    expect(nameError("", "last")).toBe("Напишите фамилию");
    expect(nameError("Анна1", "first")).toBe("Только буквы");
    expect(nameError("А", "first")).toBe("Хотя бы две буквы");
    expect(nameError(" Анна ", "first")).toBe("");
  });
  it("reads what the old site kept, and nothing else", () => {
    const p = parseProfile('{"first":"Арам","last":" Петросян ","wear":["hoodie:red","jeans:blue","tie:red","nothing:red",5]}');
    expect(p).toEqual({ first: "Арам", last: "Петросян", wear: ["jeans:blue", "hoodie:red", "tie:red"] });
    expect(p && fullName(p)).toBe("Арам Петросян");
    expect(parseProfile('{"first":"Арам","last":"Петросян"}')?.wear).toEqual([]);
    for (const s of [null, "", "null", "{", "5", '{"first":"Арам"}', '{"first":"Арам","last":"1"}']) expect(parseProfile(s), String(s)).toBeNull();
  });
});

describe("season", () => {
  const winter = new Date(2026, 11, 22),
    summer = new Date(2026, 6, 1);
  it("is from the 1st of December to the 15th of January", () => {
    const on = (m: number, d: number): boolean => inSeason(new Date(2026, m - 1, d, 12));
    expect([on(11, 30), on(12, 1), on(12, 31), on(1, 1), on(1, 15), on(1, 16)]).toEqual([false, true, true, true, true, false]);
  });
  it("snow: the address, then the season", () => {
    expect(snowWanted(null, false, "high", winter)).toBe(true);
    expect(snowWanted(null, false, "medium", summer)).toBe(false);
    expect(snowWanted(null, true, "high", winter)).toBe(false);
    expect(snowWanted("0", false, "high", winter)).toBe(false);
    expect(snowWanted("1", true, "high", summer)).toBe(true);
    expect(snowWanted("1", false, "low", winter)).toBe(false);
    for (const asked of ["", "2"]) expect([snowWanted(asked, false, "high", winter), snowWanted(asked, false, "high", summer)]).toEqual([true, false]);
  });
});

describe("light", () => {
  it("follows the hour", () => {
    expect(lightAt(0)).toEqual({ sun: 0, tint: [190, 200, 236] });
    expect(lightAt(480).sun).toBeCloseTo(0.775, 9);
    expect(lightAt(480).tint).toEqual([245, 246, 248]);
    expect(lightAt(720)).toEqual({ sun: 1, tint: [255, 255, 255] });
    expect(lightAt(1000).sun).toBeCloseTo(0.95, 9);
    expect(lightAt(1200)).toEqual({ sun: expect.closeTo(0.215, 9) as number, tint: [228, 232, 243] });
    expect(lightAt(1440)).toEqual({ sun: 0, tint: [190, 200, 236] });
  });
  it("has no step in it", () => {
    for (let m = 1; m <= 1440; m++) {
      const a = lightAt(m - 1),
        b = lightAt(m);
      expect(Math.abs(b.sun - a.sun)).toBeLessThan(0.01);
      // (from "nearly white" to none: 3)
      for (const k of [0, 1, 2] as const) expect(Math.abs(b.tint[k] - a.tint[k])).toBeLessThanOrEqual(4);
    }
  });
});

describe("where the services are", () => {
  const PUBLISHED = "https://office.example/service";
  const page = (href: string, kept: Record<string, string> = {}, root?: string): PageLike => ({
    location: { href, hostname: new URL(href).hostname },
    document: { documentElement: { dataset: root === undefined ? {} : { root } } },
    localStorage: {
      getItem: (k) => kept[k] ?? null,
      setItem: (k, v) => void (kept[k] = v),
      removeItem: (k) => void delete kept[k],
    },
  });
  it("on this computer", () => {
    for (const host of ["localhost:5173", "127.0.0.1:5173", "[::1]:5173"])
      expect(servicesOf(page(`http://${host}/?room=x`))).toEqual({
        siteRoot: `http://${host}/`,
        backend: "http://localhost:3001",
        backendChosen: false,
        classrooms: "https://classrooms.picsartacademy.am/api/schedules",
      });
  });
  it("published, at a root and in a folder", () => {
    expect(servicesOf(page("https://office.example/"))).toEqual({
      siteRoot: "https://office.example/",
      backend: PUBLISHED,
      backendChosen: false,
      classrooms: "https://office.example/api/schedules",
    });
    const admin = servicesOf(page("https://host.example/office/admin/?x#y", {}, "../"));
    expect([admin.siteRoot, admin.classrooms]).toEqual(["https://host.example/office/", "https://host.example/office/api/schedules"]);
    expect(admin.backend).toBe("https://host.example/office/service");
  });
  it("?backend= is remembered, default forgets it", () => {
    const kept: Record<string, string> = {};
    const asked = servicesOf(page("https://office.example/?backend=http://127.0.0.1:99/backend//", kept));
    expect([asked.backend, asked.backendChosen]).toEqual(["http://127.0.0.1:99/backend", true]);
    expect(kept).toEqual({ "office-backend": "http://127.0.0.1:99/backend//" });
    expect(servicesOf(page("https://office.example/", kept)).backendChosen).toBe(true);
    expect(servicesOf(page("https://office.example/?backend=default", kept))).toMatchObject({ backend: PUBLISHED, backendChosen: false });
    expect(kept).toEqual({});
    expect(servicesOf(page(`https://office.example/?backend=${PUBLISHED}/`, kept)).backendChosen).toBe(false);
  });
  it("a build may be given another published service, with a slash at its end or without", async () => {
    vi.stubEnv("VITE_BACKEND_URL", "https://other.example/office/");
    vi.resetModules();
    const other = await import("./backend");
    vi.unstubAllEnvs();
    expect(other.servicesOf(page("https://office.example/"))).toMatchObject({ backend: "https://other.example/office", backendChosen: false });
    expect(other.servicesOf(page("http://localhost:5173/")).backend).toBe("http://localhost:3001");
  });
  it("storage blocked: the site's own service", () => {
    const blocked = { ...page("https://office.example/?backend=https://x.example") };
    Object.defineProperty(blocked, "localStorage", { get: () => { throw new Error("denied"); } });
    expect(servicesOf(blocked)).toMatchObject({ backend: PUBLISHED, backendChosen: false });
  });
  it("nothing is asked of anybody until the page has said where it is", () => {
    expect([services.BACKEND, services.SITE_ROOT, services.CLASSROOMS]).toEqual(["", "/", "/api/schedules"]);
    setPage(page("https://office.example/"));
    expect([services.BACKEND, services.SITE_ROOT]).toEqual([PUBLISHED, "https://office.example/"]);
  });
});

it("?stress: how many times the people", () => {
  const asked = ["", "?stress", "?stress=", "?stress=5", "?a=1&stress=3.6", "?stress=0", "?stress=99", "?stress=many"].map(stressOf);
  expect(asked).toEqual([null, 10, 10, 5, 4, 2, 10, 10]);
});
it("the stamp ends an address as a query, or is nothing", () => expect(STAMP).toMatch(/^$|^\?v=.+/));
it("every extra is on", () => expect(Object.values(FEATURES).every(Boolean)).toBe(true));

it("config/ asks nothing of the page, the clock or chance", () => {
  const dir = fileURLToPath(new URL("./", import.meta.url));
  for (const f of readdirSync(dir)) {
    if (!f.endsWith(".ts") || f.endsWith(".test.ts")) continue;
    const code = readFileSync(dir + f, "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
    expect(code.match(/\bDate\.now|\bnew Date\(\)|\bperformance\.|\bMath\.random|\bwindow\.|(?<!\.)\b(document|location|localStorage)\./g), f).toBeNull();
    expect(code.match(/from "\.\.\//g), f).toBeNull();
  }
});
