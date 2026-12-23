import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
// The old site's own answers (../vanilla/frontend/v2/wear.js run in node): the look of everybody of both floors, the pools, and
// sums over what is too long to write out.
import golden from "./golden/wear.json";
import { isHerName } from "./names";
import {
  askedWear, asWorn, colorIndex, COLORS, goTogether, isOffered, linearOf, LOOKS, lookOf, partsOf, poolOf, putOn, secondOf, shadeOf, SHELVES, teacherLook, WEAR, wearIndex,
} from "./wear";

const sum = (s: string): number => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};
const sumOf = (v: unknown): number => sum(JSON.stringify(v));

describe("the things", () => {
  it("are the old site's, word for word", () => {
    expect([WEAR.length, Object.keys(COLORS).length, LOOKS.length]).toEqual([53, 23, 21]);
    expect([sumOf(WEAR), sumOf(COLORS), sumOf(SHELVES), sumOf(LOOKS)]).toEqual([golden.wear, golden.colors, golden.shelves, golden.whole]);
  });
  it("have five colours each, black and white among them, and a shade for each", () => {
    const shades: string[] = [];
    for (const t of WEAR) {
      expect(new Set(t.colors).size).toBe(5);
      expect(t.colors).toEqual(expect.arrayContaining(["black", "white"]));
      for (const c of t.colors) shades.push(`${t.id}:${c} ${shadeOf(t, c)} ${secondOf(t, c)}`);
    }
    expect(sum(shades.join("|"))).toBe(golden.shades);
  });
  it("have their numbers", () => {
    expect(new Set(WEAR.map((t) => t.id)).size).toBe(WEAR.length);
    WEAR.forEach((t, k) => expect(wearIndex(t.id)).toBe(k));
    expect(wearIndex("nothing")).toBe(-1);
    expect(colorIndex(WEAR[0], "violet")).toBe(2);
    expect(colorIndex(WEAR[0], "nothing")).toBe(0);
  });
  it("lie on a shelf of the wardrobe, each on one", () => {
    const places = SHELVES.flatMap(([, , on]) => on.map(([p]) => p));
    expect(new Set(places).size).toBe(places.length);
    for (const t of WEAR) expect(places).toContain(t.on);
  });
  it("have their pictures", () => {
    const dir = fileURLToPath(new URL("../../public/piecesV2/wear/", import.meta.url));
    for (const t of WEAR) {
      const at = JSON.parse(readFileSync(`${dir}${t.id}.json`, "utf8")) as Record<"s" | "f", Record<string, number[]>>;
      // (not all 88: a watch is not seen from everywhere)
      expect(Object.keys(at.s).length, t.id).toBeGreaterThanOrEqual(60);
      expect(at.f[`${t.seen ?? "front"}-stand`], t.id).toBeDefined();
      // the small sheet, the standing one, one for each side it is seen from
      const sheets = new Set(["s", ...Object.keys(at.f).map((k) => (k.endsWith("-stand") ? "stand" : k.replace(/-\w+$/, "")))]);
      for (const s of sheets) expect(existsSync(`${dir}${t.id}-${s}.webp`), `${t.id}-${s}`).toBe(true);
    }
  });
  it("have shades as light", () => {
    expect(linearOf("#ffffff")).toEqual([1, 1, 1]);
    expect(linearOf("#ffffff*1.15")).toEqual([1.15, 1.15, 1.15]);
    const [r, g, b] = linearOf("#804020");
    expect(r).toBeCloseTo(0.21586, 5);
    expect(g).toBeCloseTo(0.05127, 5);
    expect(b).toBeCloseTo(0.01444, 5);
  });
});

describe("what can be worn together", () => {
  it.each([
    [["tuxedo:black", "jeans:blue", "hoodie:violet"], ["jeans:blue", "hoodie:violet"]],
    [["overalls:blue", "tuxedo:black"], ["tuxedo:black"]],
    [["hoops:gold", "headphones:black"], ["headphones:black"]],
    [["crown:gold", "cap:red"], ["cap:red"]],
    [["bad:1", "tee:nocolour"], ["tee:violet"]],
    [["hoodie:red", "jeans", "sneakers:"], ["sneakers:red", "jeans:blue", "hoodie:red"]],
  ])("%j -> %j", (list, worn) => expect(asWorn(list)).toEqual(worn));
  it("is as it was for every two things", () => {
    const pairs = WEAR.flatMap((a) => WEAR.map((b) => asWorn([`${a.id}:${a.colors[1]}`, `${b.id}:x`, "nothing:red"]).join(",")));
    expect(sum(pairs.join("|"))).toBe(golden.pairs);
    for (const a of WEAR) for (const b of WEAR) expect(goTogether(a, b)).toBe(goTogether(b, a));
  });
  it("leaves the list given as it is", () => {
    const worn = Object.freeze(["jeans:blue"]);
    expect(putOn(worn, "hoodie:red")).toEqual(["jeans:blue", "hoodie:red"]);
    const same = putOn(worn, "nothing:red");
    expect(same).toEqual(worn);
    expect(same).not.toBe(worn);
  });
  it("every whole look goes on whole", () => {
    for (const [name, wear] of LOOKS) {
      const again = asWorn(wear);
      expect(again, name).toEqual(wear);
      for (const w of wear) expect(partsOf(w)?.color, w).toBe(w.split(":")[1]);
    }
    expect(LOOKS.map(([, wear]) => wear.length)).toEqual([0, 3, 4, 6, 5, 2, 5, 5, 4, 5, 5, 6, 3, 5, 5, 6, 6, 5, 4, 4, 4]);
  });
  it("?wear=: null is not the same as nothing", () => {
    expect(askedWear(null)).toBeNull();
    expect(askedWear("")).toEqual([]);
    expect(askedWear("foo")).toEqual([]);
    expect(askedWear("hoodie:red,jeans:blue")).toEqual(["jeans:blue", "hoodie:red"]);
  });
});

it("the wings and the halo are offered to their one account, and to whom an admin gave them", () => {
  expect(isOffered("wings", "Rafayel Zakharyan", [])).toBe(true);
  expect(isOffered("halo", "Anna Petrosyan", [])).toBe(false);
  expect(isOffered("halo", "Anna Petrosyan", ["halo:gold"])).toBe(true);
  expect(isOffered("wings", "Anna Petrosyan", ["halo:gold"])).toBe(false);
  expect(isOffered("crown", "", [])).toBe(true);
});

describe("a teacher's look", () => {
  const looks = (name: string): string[][] => [1, 2].flatMap((n) => Array.from({ length: 300 }, (_, k) => [...teacherLook(n, `teacher-${k}`, name)]));
  it("has a top always, and nothing of a woman's under any name but a woman's", () => {
    const hers = /^(skirt|bunnies|cat-ears|bangs|wings|necklace|heart|pearls|hoops|bracelets):|:(pink|rose)$/;
    for (const name of ["Hayk Darbinyan", "Sasha Hovsepyan", "Учитель", ""])
      for (const wear of looks(name)) {
        expect(wear.some((w) => partsOf(w)?.t.on === "top")).toBe(true);
        expect(wear.filter((w) => hers.test(w))).toEqual([]);
        expect(asWorn(wear)).toEqual(wear);
      }
    expect(looks("Tamara Babayan").flat().some((w) => hers.test(w))).toBe(true);
    expect(looks("Tamara Babayan").flat().some((w) => /^(wings|halo):/.test(w))).toBe(false);
  });
  it("is the same list each time", () => expect(teacherLook(1, "teacher-1", "Hayk")).toBe(teacherLook(1, "teacher-1", "Armen")));
  it("knows the schedule's names", () => {
    const her = "Anna Armine Edith Haykuhi Kristine Lida Maria Nuard Syunik Syuniq Tamara",
      not = "Arman Armen Arthur Artur Ashot Bagrat Edgar Gurgen Hayk Hovhannes Hrachya John Levon Narek Sargis Sasha Vardan Yenok Rafayel Students";
    expect(her.split(" ").filter((n) => !isHerName(`${n} X`))).toEqual([]);
    expect(not.split(" ").filter((n) => isHerName(`${n} X`))).toEqual([]);
  });
});

describe("a look as it is dealt", () => {
  it("is dealt from the floor's own seventeen things", () => {
    expect(poolOf(1).map((t) => t.id)).toEqual(golden.pools[1]);
    expect(poolOf(2).map((t) => t.id)).toEqual(golden.pools[2]);
  });
  it.each([1, 2] as const)("of floor %i is the old one", (n) => {
    const pool = poolOf(n),
      old = Object.entries(golden.looks[n]);
    expect(old.length).toBeGreaterThan(80);
    for (const [id, wear] of old) expect(lookOf(`${n}/${id}`, pool).join(","), id).toBe(wear);
  });
  it("dealt from all the things too", () => {
    const whole = Object.fromEntries(Array.from({ length: 200 }, (_, k) => [`seed ${k}`, lookOf(`seed ${k}`).join(",")]));
    expect(sumOf(whole)).toBe(golden.dealtWhole);
  });
  it("is one to four things that go together", () => {
    for (let k = 0; k < 500; k++) {
      const wear = lookOf(`1/copy*${k}`, poolOf(1));
      expect(wear.length).toBeGreaterThanOrEqual(1);
      expect(wear.length).toBeLessThanOrEqual(4);
      expect(asWorn(wear)).toEqual(wear);
    }
  });
});
