import { describe, expect, it, vi } from "vitest";
import type { WebGLRenderer } from "three";
import { FRAME_COUNT } from "../../config/robotFrames";
import { WEAR } from "../../config/wear";
import type { NearBoxes } from "../../office/seats";
import { POSE, type OfficeSim, type Person } from "../../sim/types";
import { NO_THING, thingsOf } from "../../view/robots/tables";
import { CELL_H, CELL_W, OUTFIT_MAX, RECT_TEXELS, THING } from "../../view/robots/types";
import { AHEAD, HALF, placeSeated, placeStanding, roofOver } from "./card";
import { CloseCells } from "./closeCells";
import { CrowdBuffer } from "./crowdBuffer";
import { Outfits } from "./outfits";
import { SIT, SOFA, Sides, STRIDE, sideOf } from "./pose";
import { RobotTextures } from "./textures";

const FRONT = { c: 1, s: 0 };
const boxes = (...b: number[]): NearBoxes => ({ boxes: Float32Array.from(b), walls: 0, start: Uint32Array.of(0, b.length / 6), list: Uint16Array.from({ length: b.length / 6 }, (_, k) => k), cols: 1, rows: 1, x0: 0, z0: 0 });
/** where the card's end e (world units to the right of the screen) stands on the plan, seen without a turn */
const end = (d: number, e: number): [number, number] => [(d + e) * Math.SQRT1_2, (d - e) * Math.SQRT1_2];

describe("the card", () => {
  const out = new Float32Array(2);
  it("stands a little towards the camera when nothing is near", () => {
    placeStanding(0.5, 0.5, 0, boxes(), FRONT, out, 0);
    expect([...out]).toEqual([Math.fround(AHEAD), Math.fround(AHEAD)]);
  });
  it("stays wholly before a wall behind them and behind a desk before them", () => {
    placeStanding(0.5, 0.5, 0, boxes(0, 0.9, 1, 1.5, 0, 1.2), FRONT, out, 0);
    for (const [k, e] of [[0, -HALF], [1, HALF]] as const) expect(0.5 + end(out[k]!, e)[1]).toBeLessThan(0.9);
    placeStanding(0.5, 0.5, 0, boxes(0, 0, 1, 0.3, 0, 3), FRONT, out, 0);
    for (const [k, e] of [[0, -HALF], [1, HALF]] as const) expect(0.5 + end(out[k]!, e)[1]).toBeGreaterThan(0.3);
  });
  it("is told nothing by what lies on the floor or hangs over their heads", () => {
    placeStanding(0.5, 0.5, 0, boxes(0, 0.9, 1, 1.5, 0, 0.05, 0, 0.9, 1, 1.5, 3.5, 4), FRONT, out, 0);
    expect(out[0]).toBeCloseTo(AHEAD, 6);
  });
  it("sitting is a plane along the seat's edge, or along its back seen from behind", () => {
    placeSeated({ dirX: 0, dirZ: 1, front: 0.2, back: -0.3 }, 0.5, 0.5, 0, boxes(), FRONT, out, 0);
    for (const [k, e] of [[0, -HALF], [1, HALF]] as const) expect(end(out[k]!, e)[1]).toBeCloseTo(0.216, 5);
    placeSeated({ dirX: 0, dirZ: -1, front: 0.2, back: -0.3 }, 0.5, 0.5, 0, boxes(), FRONT, out, 0);
    for (const [k, e] of [[0, -HALF], [1, HALF]] as const) expect(-end(out[k]!, e)[1]).toBeCloseTo(-0.304, 5);
  });
});

describe("sitting at the end of a row, under a roof", () => {
  it("stays behind the wall there, though the seat's plane goes through it", () => {
    const wall = { ...boxes(1, -3, 1.3, 3, 0, 1.7), walls: 1 },
      face = { dirX: 0, dirZ: 1, front: 0.4, back: -0.3 },
      out = new Float32Array(2),
      past = (): number => 0.5 + end(out[1]!, HALF)[0];
    placeSeated(face, 0.5, 0.5, 0, boxes(), FRONT, out, 0);
    expect(past()).toBeGreaterThan(1);
    placeSeated(face, 0.5, 0.5, 0, wall, FRONT, out, 0);
    expect(past()).toBeLessThan(1);
  });
  it("knows the roof over them, not a table", () => {
    expect(roofOver(0.5, 0.5, 0, boxes(0, 0, 1, 1, 0.9, 1, 0, 0, 1, 1, 3.17, 3.36))).toBeCloseTo(3.36, 5);
    expect(roofOver(0.5, 0.5, 0, boxes(0.6, 0, 1, 1, 3.17, 3.36))).toBe(Infinity);
  });
});

describe("the picture", () => {
  const TO_CAMERA = Math.PI / 4;
  it("walks by the way gone, over eight moments", () => {
    const s = new Sides(),
      at = (gone: number): number => s.frame(0, POSE.walk, TO_CAMERA, gone, 0, 0);
    expect([0, 1, 2, 7].map((k) => at((k * STRIDE) / 8))).toEqual([1, 2, 3, 8]);
    expect(at(STRIDE * 5)).toBe(1);
  });
  it("keeps its side until the way is well over the edge, and turns standing one side in 70 ms", () => {
    const s = new Sides(),
      eighth = Math.PI / 4;
    expect(sideOf(s.frame(0, POSE.walk, TO_CAMERA, 0, 0, 0))).toBe(0);
    expect(sideOf(s.frame(0, POSE.walk, TO_CAMERA - 0.6 * eighth, 0, 0, 0))).toBe(0);
    expect(sideOf(s.frame(0, POSE.walk, TO_CAMERA - 0.75 * eighth, 0, 0, 0))).toBe(1);
    const turned = [100, 110, 180, 260].map((now) => sideOf(s.frame(0, POSE.stand, TO_CAMERA - 4 * eighth, 0, 0, now)));
    expect(turned).toEqual([2, 2, 3, 4]);
  });
  it("sits on one of the four slanting sides at every turn", () => {
    const s = new Sides();
    for (let q = 0; q < 40; q++) {
      expect(s.frame(0, POSE.sit, 0, 0, q * 0.17, 0)).toSatisfy((f: number) => f >= SIT && f < SOFA);
      expect(s.frame(0, POSE.sofa, 0, 0, q * 0.17, 0)).toBeGreaterThanOrEqual(SOFA);
    }
  });
});

describe("the instances", () => {
  it("are sent from the farthest to the nearest, and grow", () => {
    const b = new CrowdBuffer();
    b.roomFor(300);
    for (let k = 0; k < 300; k++) {
      b.depth[k] = (k * 7919) % 300;
      b.a[k * 4 + 3] = b.depth[k]!;
    }
    b.send(300);
    const sent = b.geometry.getAttribute("aA");
    expect(Array.from({ length: 300 }, (_, k) => sent.getW(k))).toEqual(Array.from({ length: 300 }, (_, k) => k));
    expect(b.geometry.instanceCount).toBe(300);
    b.send(0);
    expect(b.geometry.instanceCount).toBe(0);
  });
});

describe("close cells", () => {
  const all = new Uint16Array(OUTFIT_MAX * 4);
  it("asks for one, shows it when it is here, and never one of what they wore before", () => {
    const asked: number[] = [],
      put: number[] = [],
      c = new CloseCells(2, { cell: (key) => asked.push(key) > 0 }, (_, layer) => put.push(layer));
    c.begin();
    expect(c.layer(1, 5, all)).toBe(-1);
    c.come(asked[0]!, []);
    c.begin();
    expect(c.layer(1, 5, all)).toBe(put[0]);
    c.layer(2, 5, all);
    c.forget(2);
    c.come(asked[1]!, []);
    expect(put).toHaveLength(1);
    c.forget(1);
    expect(c.layer(1, 5, all)).toBe(-1);
  });
});

describe("outfits", () => {
  const [one, two] = [WEAR[0]!, WEAR[1]!],
    setup = (wear: string[]) => {
      const person = { uid: 0, wear, now: { floor: 1 }, of: 1 } as unknown as Person,
        textures = {
          states: new Uint8Array(WEAR.length),
          outfits: new Uint16Array(OUTFIT_MAX).fill(NO_THING),
          roomFor: () => {},
          uniforms: { uOutfits: { value: { needsUpdate: false } } },
        },
        needs: number[][] = [],
        o = new Outfits(textures, { need: (t) => void needs.push([...t]) }, () => {}),
        sim = { people: [person], version: 1 } as unknown as OfficeSim;
      return { person, textures, needs, o, tick: () => (o.tick(sim, 1, false, false), o.ready[0]) };
    };
  it("nobody is seen before all they wear is here; what cannot be had is left out", () => {
    const { textures, needs, o, tick } = setup([`${one.id}:x`, `${two.id}:x`]);
    expect(tick()).toBe(0);
    expect(needs.at(-1)).toEqual(thingsOf([one.id, two.id]));
    textures.states[0] = THING.here;
    textures.states[1] = THING.asked;
    o.thing();
    expect(tick()).toBe(0);
    textures.states[1] = THING.gone;
    o.thing();
    expect(tick()).toBe(1);
    expect(textures.outfits[0]! & 255).toBe(0);
    expect(textures.outfits[1]).toBe(NO_THING);
  });
  it("what does not come is not waited for without end: they are seen without it, and put it on when it comes", () => {
    const clock = vi.spyOn(performance, "now").mockReturnValue(1000);
    const { textures, o, tick } = setup([`${one.id}:x`, `${two.id}:x`]);
    textures.states[0] = THING.here;
    textures.states[1] = THING.asked;
    expect(tick()).toBe(0);
    clock.mockReturnValue(7000);
    expect(tick()).toBe(1);
    expect([textures.outfits[0]! & 255, textures.outfits[1]]).toEqual([0, NO_THING]);
    textures.states[1] = THING.here;
    o.thing();
    expect(tick()).toBe(1);
    expect(textures.outfits[1]! & 255).toBe(1);
    clock.mockRestore();
  });
  it("changing clothes they stay in the old ones until the new ones are here", () => {
    const { person, textures, needs, o, tick } = setup([one.id]);
    textures.states[0] = THING.here;
    expect(tick()).toBe(1);
    Object.assign(person, { wear: [two.id] });
    expect(tick()).toBe(1);
    expect(textures.outfits[0]! & 255).toBe(0);
    expect(new Set(needs.at(-1))).toEqual(new Set([0, 1]));
    textures.states[1] = THING.here;
    o.thing();
    expect(tick()).toBe(1);
    expect(textures.outfits[0]! & 255).toBe(1);
  });
});

describe("the graphics card's memory", () => {
  const LEVEL = [new Uint8Array(CELL_W * CELL_H * 4), new Uint8Array(CELL_W * CELL_H)],
    copies: number[] = [],
    gl = { copyTextureToTexture: (...a: unknown[]) => void copies.push(a[5] as number) } as unknown as WebGLRenderer;

  it("after a lost context nobody is dressed until all of it was given again", () => {
    let told = 0;
    const t = new RobotTextures(1, 0, 4, { thing: () => void told++, cell: () => {} });
    t.thing(3, THING.here, new Int16Array(FRAME_COUNT * RECT_TEXELS * 4));
    t.thing(5, THING.gone, null);
    t.upload(gl, 1);
    expect([t.states[3], t.states[5]]).toEqual([THING.here, THING.gone]);
    told = 0;
    t.forget();
    expect([t.states[3], t.states[5], told]).toEqual([THING.asked, THING.gone, 1]);
    t.filled();
    t.upload(gl, 1);
    expect([t.states[3], t.states[5], told]).toEqual([THING.here, THING.gone, 2]);
    t.dispose();
  });
  it("takes the room for close cells with the first of them", () => {
    const t = new RobotTextures(1, 0, 4, { thing: () => {}, cell: (_, levels) => t.putCell(levels, 2) }),
      before = t.megabytes();
    t.cell(7, LEVEL);
    t.upload(gl, 1);
    expect(t.uniforms.uClose.value.image.depth).toBe(4);
    expect(copies).toEqual([0, 1]);
    expect(t.megabytes() - before).toBeCloseTo((3 * CELL_W * CELL_H * 5) / 2 ** 20);
    t.dispose();
  });
});
