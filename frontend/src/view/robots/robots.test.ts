// The sums of the robots' pictures on small made-up ones. Against the old site's own, pixel by pixel: compare.mjs.
import { describe, expect, it } from "vitest";
import { FRAMES, FRAME_COUNT, frameNo } from "../../config/robotFrames";
import { LOOKS, WEAR, partsOf, wearIndex } from "../../config/wear";
import { bare, dressed, frameOf, keepOf, plain, SOFT, type Laid, type Picture } from "./dress";
import { drawShelf, halved, levelsOf } from "./levels";
import { Pages, rectsOf, shelvesOf } from "./pack";
import { COLOURS, cellCorner, fitsCell, keepTable, liftOf, NO_THING, paintTable, thingsOf, writeOutfit } from "./tables";
import { LEVELS, OUTFIT_MAX, PAGE, RECT_TEXELS } from "./types";

const thing = (id: string) => WEAR[wearIndex(id)];
const robot: Picture = { w: 4, h: 4, px: new Uint8ClampedArray(64).fill(200) };
/** A thing over 2 x 2 px of it, of one shine, paint and depth. */
function laid(w: string, shine: number[], paint: number | null, depth: number, at = [1, 1]): Laid {
  return {
    worn: partsOf(w)!,
    f: { x: at[0], y: at[1], w: 2, h: 2, shine: Uint8ClampedArray.from([...shine, ...shine, ...shine, ...shine]),
      paint: paint === null ? null : new Uint8Array(4).fill(paint), second: null, depth: Uint8Array.of(depth) },
  };
}
const at = (p: Picture, x: number, y: number): number[] => [...p.px.subarray((y * p.w + x) * 4, (y * p.w + x) * 4 + 4)];

describe("dressed", () => {
  it("nothing on: the robot as it is", () => expect([...dressed(robot, [], false).px]).toEqual([...robot.px]));
  it("reaches as far as the things do", () => {
    const d = dressed(robot, [laid("cap:red", [9, 9, 9, 255], null, 90, [-2, 3])], false);
    expect([d.x0, d.y0, d.w, d.h]).toEqual([-2, 0, 6, 5]);
    expect(at(d, 0, 4)).toEqual([9, 9, 9, 255]);
  });
  it("a thing further away than what is there is hidden, a nearer one is not", () => {
    const hoodie = laid("hoodie:red", [10, 10, 10, 255], null, 100);
    expect(at(dressed(robot, [hoodie, laid("chain:gold", [99, 99, 99, 255], null, 60)], true), 1, 1)).toEqual([10, 10, 10, 255]);
    expect(at(dressed(robot, [hoodie, laid("chain:gold", [99, 99, 99, 255], null, 140)], true), 1, 1)).toEqual([99, 99, 99, 255]);
  });
  it("a chain is under a hood behind and over it before", () => {
    const [chain, hoodie] = [thing("chain"), thing("hoodie")];
    expect(keepOf(chain, hoodie, true)).toBeLessThan(-SOFT);
    expect(keepOf(chain, hoodie, false)).toBeGreaterThan(0);
  });
  it("a colour is laid as light: black paint leaves the lights", () => {
    const [r, g, b] = at(dressed(robot, [laid("hoodie:red", [40, 40, 40, 255], 180, 90)], false), 1, 1);
    expect(r).toBeGreaterThan(g);
    expect(Math.min(g, b)).toBeGreaterThanOrEqual(40);
  });
});

describe("pictures", () => {
  it("half the size: four px to one, the odd edge with nothing", () => {
    const b = bare(new Uint8ClampedArray(3 * 1 * 4).fill(200), 3, 1, true);
    expect([b.w, b.h, b.px[3], b.px[7]]).toEqual([2, 1, 100, 50]);
  });
  it("plain takes the alpha out", () => {
    const px = Uint8ClampedArray.of(50, 25, 0, 128, 7, 7, 7, 255, 0, 0, 0, 0);
    plain(px);
    expect([...px]).toEqual([100, 50, 0, 128, 7, 7, 7, 255, 0, 0, 0, 0]);
  });
  it("levels are halves of the one before", () => {
    expect([...halved(Uint8Array.of(0, 4, 8, 12), 2, 2, 1)]).toEqual([6]);
    expect(levelsOf(new Uint8Array(64), 8, 8, 1, 4, 1).map((l) => l.length)).toEqual([16, 4, 1]);
  });
});

describe("pages", () => {
  const places = Object.fromEntries(FRAMES.map((f, k) => [f.name.slice("master3d-".length), [0, 0, 60 + (k % 9) * 8, 30 + (k % 5) * 8, 0, 0, 0, 0, 0, 0, ...(k % 2 ? [] : [0, 0])]]));
  const shelves = shelvesOf(places);
  it("every rectangle has a place of its own, at multiples of 8", () => {
    const items = shelves.flatMap((s) => s.items);
    expect(items).toHaveLength(FRAME_COUNT * 1.5);
    for (const s of shelves) {
      let x = 0;
      for (const it of s.items) {
        expect([it.x, it.x % 8, it.at[3] <= s.h]).toEqual([x, 0, true]);
        x += Math.ceil(it.at[2] / 8) * 8;
      }
      expect(x).toBeLessThanOrEqual(PAGE);
    }
  });
  it("rows given back are one gap again", () => {
    const p = new Pages(1),
      [a, b, c] = [p.take([256])!, p.take([256])!, p.take([512])!];
    expect(p.take([8])).toBeNull();
    p.give(b);
    p.give(a);
    expect(p.take([600])).toBeNull();
    p.give(c);
    expect(p.take([PAGE])).toEqual([{ page: 0, y: 0, h: PAGE }]);
  });
  it("what does not go in whole takes nothing", () => {
    const p = new Pages(1);
    expect(p.take([1000, 1000])).toBeNull();
    expect(p.take([PAGE])).not.toBeNull();
  });
  it("a row of uFrames: the box, its corner, its second paint's", () => {
    const rows = shelves.map((s, k) => ({ page: k, y: 8 * k, h: s.h })),
      o = rectsOf(shelves, rows),
      k = shelves.findIndex((s) => s.items.some((i) => i.second)),
      it2 = shelves[k].items.find((i) => i.second)!,
      q = it2.frame * RECT_TEXELS * 4;
    expect([...o.subarray(q, q + 4)]).toEqual(it2.at.slice(0, 4));
    expect([...o.subarray(q + 8, q + 12)]).toEqual([k, it2.x, 8 * k, 1]);
  });
  it("at no level does a rectangle take anything of its neighbour's", () => {
    // two neighbours, one with nothing in it, the other full
    const box = (sx: number): number[] => [0, 0, 6, 6, sx, 0, sx, 0, sx, 0],
      shelf = { h: 8, items: [0, 1].map((k) => ({ frame: k, at: box(k), second: false, x: k * 8 })) },
      { shine, aux } = drawShelf(shelf, (sx, _y, w, h) => new Uint8ClampedArray(w * h * 4).fill(sx ? 255 : 0), LEVELS, 0);
    shine.forEach((l, k) => expect(Math.max(...l.subarray(0, (8 >> k) * 4))).toBe(0));
    expect(shine[3][4]).toBeGreaterThan(100);
    aux.forEach((l, k) => expect([l[0], l[(8 >> k) * 2], l[(8 >> k) * 2 + 1]]).toEqual([0, 255, 255]));
  });
});

describe("the shader's tables", () => {
  it("an outfit's row: things with their colours in the list's order, then the end", () => {
    const row = new Uint16Array(OUTFIT_MAX * 2).fill(7);
    writeOutfit(["jeans:blue", "hoodie:red"], () => true, row, OUTFIT_MAX);
    expect(row[0]).toBe(7);
    expect([...row.subarray(OUTFIT_MAX, OUTFIT_MAX + 3)].map((v) => v & 255)).toEqual([wearIndex("jeans"), wearIndex("hoodie"), 255]);
    expect(thing("hoodie").colors[row[OUTFIT_MAX + 1] >> 8]).toBe("red");
    writeOutfit(["jeans:blue", "hoodie:red"], (t) => t !== wearIndex("jeans"), row);
    expect([row[0] & 255, row[1]]).toEqual([wearIndex("hoodie"), NO_THING]);
  });
  it("whole looks go into a row", () => {
    for (const [, wear] of LOOKS) expect(thingsOf(wear).length).toBeLessThanOrEqual(OUTFIT_MAX);
    expect(WEAR.every((t) => t.colors.length <= COLOURS)).toBe(true);
    expect(WEAR.length).toBeLessThan(255);
  });
  it("no number is missing", () => {
    expect(keepTable().every(Number.isFinite)).toBe(true);
    expect(paintTable().every((v) => v >= 0 && v < 2)).toBe(true); // (over 1: "#rrggbb*1.15")
  });
  it("wheels lift", () => expect([liftOf(["hoodie:red"]), liftOf(["rollers:red"])]).toEqual([0, thing("rollers").lift]));
  it("the robot fits a close cell in every frame, its point where the cell says", () => {
    FRAMES.forEach(({ w, h }, f) => expect(fitsCell(f, 0, 0, w, h)).toBe(true));
    expect(cellCorner(frameNo(0, "stand")).every(Number.isInteger)).toBe(true);
  });
});

it("frameOf cuts what the box says", () => {
  const asked: number[][] = [];
  const f = frameOf((...a) => (asked.push(a), new Uint8ClampedArray(a[2] * a[3] * 4).fill(5)), [-3, 2, 4, 6, 10, 11, -1, -1, 30, 31]);
  expect(asked).toEqual([[10, 11, 4, 6], [30, 31, 2, 3]]);
  expect([f.x, f.y, f.paint, f.second, f.depth.length, f.depth[0]]).toEqual([-3, 2, null, null, 6, 5]);
});
