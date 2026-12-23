// For the tests only: gestures written down as data, and the new camera driven by them. golden.test.ts drives the old
// site's camera by the same ones.
import type { Vec2 } from "../../config/types";
import { BACK_H } from "../../office/storeys";
import { hullBox } from "./bounds";
import { CameraModel, type Cam, type CameraEnv, type PanKey } from "./model";
import { makeTurn, project, ROBOT_H } from "./projection";

export type Op =
  | ["run", frames: number, dt?: number]
  | ["pull" | "glide" | "lookAt" | "size", x: number, y: number]
  | ["zoomAt" | "zoomTo" | "twist", v: number, sx: number, sy: number]
  | ["fly", x: number, y: number, z: number]
  | ["pinch", z: number, mx: number, my: number, dx: number, dy: number]
  | ["turn", k: -1 | 1]
  | ["fit" | "hold" | "calm" | "whole", on: boolean]
  | ["cover", px: number]
  | ["key", key: PanKey, down: boolean]
  /** flown to and gone with: from (i, j), so many tiles a second */
  | ["track", i: number, j: number, vi: number, vj: number, z: number]
  | ["gone" | "stop" | "stopPan" | "untwist"];

export interface Script {
  name: string;
  W: number;
  H: number;
  centre: Vec2;
  /** a box that does not turn, or the corners of a floor (i, j pairs) */
  box?: readonly number[];
  hull?: readonly number[];
  rubber?: boolean;
  ops: readonly Op[];
}
/** The floors' corners as they were on the old site, tiles of their own plans, and their centres. */
export const HULL1 = [-0.11, -0.11, 49.232, -0.11, 49.232, 14.391, 40.09, 31.47, -0.11, 31.47] as const;
export const HULL2 = [-0.11, -0.11, 49.232, -0.11, 49.232, 14.391, 7.234, 29.055, -0.11, 29.055] as const;
export const CENTRE1: Vec2 = [24.5608, 15.68];
export const CENTRE2: Vec2 = [24.5608, 14.4727];
export const FRAME = 1 / 60;

/** the camera after each op: x, y, z, a, aTo and what it is doing; every: also at each so many frames of a run */
export type Trace = number[][];
export interface Rig {
  readonly cam: Cam;
  apply(op: Op): void;
  frame(dt: number): void;
  state(): number[];
}
export function traceOf(rig: Rig, ops: readonly Op[], every = 1): Trace {
  const out: Trace = [];
  for (const op of ops) {
    if (op[0] === "run")
      for (let k = 1; k <= op[1]; k++) {
        rig.frame(op[2] ?? FRAME);
        if (k % every === 0) out.push(rig.state());
      }
    else rig.apply(op);
    out.push(rig.state());
  }
  return out;
}

/** An env with the box of the script; its flags can be changed as it goes. */
export function envOf(s: Script): CameraEnv & { whole: boolean; calm: boolean } {
  const hull = s.hull && Float64Array.from(s.hull);
  return {
    W: s.W,
    H: s.H,
    whole: false,
    calm: false,
    turn: makeTurn(),
    centre: s.centre,
    box(_a, out) {
      if (hull) hullBox(this.turn, hull, BACK_H, out);
      else out.set(s.box ?? []);
      return true;
    },
  };
}
export function newRig(s: Script): Rig & { model: CameraModel } {
  const cam: Cam = { x: 0, y: 0, z: 1, a: 0, aTo: 0 },
    env = envOf(s),
    model = new CameraModel(cam, env, s.rubber ?? true),
    who = { i: 0, j: 0, vi: 0, vj: 0, here: false };
  return {
    cam,
    model,
    apply(op) {
      switch (op[0]) {
        case "pull": return model.pull(op[1], op[2]);
        case "glide": return model.glide(op[1], op[2]);
        case "lookAt": return model.lookAt(op[1], op[2]);
        case "size": return model.resize(op[1], op[2]);
        case "zoomAt": return model.zoomAt(op[1], op[2], op[3]);
        case "zoomTo": return model.setZoomAt(op[1], op[2], op[3]);
        case "twist": return model.twist(op[1], op[2], op[3]);
        case "fly": return model.flyTo(op[1], op[2], op[3]);
        case "pinch": return model.pinch(op[1], op[2], op[3], op[4], op[5]);
        case "turn": return model.turn(op[1]);
        case "fit": return model.fitView(op[1]);
        case "hold": return model.hold(op[1]);
        case "calm": return void (env.calm = op[1]);
        case "whole": return void (env.whole = op[1]);
        case "cover": return model.cover(op[1]);
        case "key": return void (op[2] ? (model.keys.add(op[1]), model.stopPan()) : model.keys.delete(op[1]));
        case "track": {
          Object.assign(who, { i: op[1], j: op[2], vi: op[3], vj: op[4], here: true });
          const at = (out: Vec2): boolean => {
            project(env.turn, who.i, who.j, 0, out);
            out[1] -= ROBOT_H * 0.45;
            return who.here;
          };
          const p: Vec2 = [0, 0];
          at(p);
          return model.flyTo(p[0], p[1], op[5], at);
        }
        case "gone": return void (who.here = false);
        case "stop": return model.stop();
        case "stopPan": return model.stopPan();
        case "untwist": return model.untwist();
      }
    },
    frame(dt) {
      model.move(dt);
      who.i += who.vi * dt;
      who.j += who.vj * dt;
      model.settle(dt);
    },
    state: () => [cam.x, cam.y, cam.z, cam.a, cam.aTo, +model.tracking, +model.following],
  };
}

// ---------------------------------------------------------------- the scripts
const FIXED = { centre: [20, 15] as Vec2, box: [-1000, -500, 1000, 500] },
  WIDE = { W: 1600, H: 900 },
  PHONE = { W: 440, H: 950 };
const MOVES: Script[] = [
  { name: "drag past the edge and home", ...WIDE, ...FIXED, ops: [["hold", true], ["pull", 990, 0], ["pull", 100, 0], ["pull", 300, 80], ["run", 5], ["pull", 900, 900], ["pull", -200, -40], ["hold", false], ["run", 90]] },
  { name: "thrown inside, thrown over the edge", ...WIDE, ...FIXED, ops: [["glide", 1000, 300], ["run", 200], ["pull", -700, 0], ["glide", 2500, -900], ["run", 250]] },
  { name: "zooms, one over another, with a sheet and a turn", ...WIDE, ...FIXED, ops: [["zoomAt", 1.5, 400, 300], ["run", 4], ["zoomAt", 1.5, 1200, 700], ["run", 30], ["cover", 300], ["zoomAt", 0.4, 300, 100], ["run", 3], ["turn", 1], ["run", 80], ["zoomAt", 0.01, 5, 5], ["run", 60]] },
  { name: "flights with a sheet over the foot", ...PHONE, centre: CENTRE1, hull: HULL1, ops: [["fit", true], ["cover", 520], ["run", 12], ["fly", 200, -100, 1.4], ["run", 20], ["cover", 0], ["run", 60], ["fit", false], ["run", 40]] },
  { name: "the whole floor turned both ways", ...WIDE, centre: CENTRE1, hull: HULL1, ops: [["fit", true], ["turn", 1], ["run", 20], ["turn", 1], ["run", 90], ["turn", -1], ["run", 3], ["fit", false], ["run", 80]] },
  { name: "close in, turned at the edge", ...WIDE, centre: CENTRE2, hull: HULL2, ops: [["fly", 900, 300, 2.5], ["run", 40], ["turn", 1], ["run", 60], ["turn", -1], ["turn", -1], ["run", 100]] },
  { name: "two fingers", ...PHONE, centre: CENTRE2, hull: HULL2, ops: [["fit", true], ["hold", true], ["pinch", 0.9, 200, 400, 0, 0], ["pinch", 1.1, 210, 420, 10, 20], ["run", 1], ["twist", 0.3, 210, 420], ["pinch", 1.2, 215, 430, 5, 10], ["twist", 0.9, 215, 430], ["run", 2], ["pinch", 9, 100, 100, -115, -330], ["untwist"], ["hold", false], ["run", 90]] },
  { name: "one finger's zoom", ...PHONE, centre: CENTRE1, hull: HULL1, ops: [["fit", true], ["zoomTo", 1.3, 60, 700], ["zoomTo", 4, 60, 700], ["zoomTo", 40, 60, 700], ["zoomTo", 0.02, 60, 700], ["run", 5]] },
  { name: "keys", ...WIDE, ...FIXED, ops: [["zoomAt", 1.5, 100, 100], ["run", 2], ["key", "right", true], ["key", "down", true], ["run", 60], ["key", "right", false], ["run", 60], ["key", "down", false], ["key", "left", true], ["key", "up", true], ["run", 200, 1 / 30], ["key", "left", false], ["key", "up", false]] },
  { name: "gone with somebody", ...WIDE, centre: CENTRE1, hull: HULL1, ops: [["fit", true], ["track", 20, 12, 2, 0.5, 2.2], ["run", 80], ["turn", 1], ["run", 60], ["zoomAt", 0.6, 800, 450], ["run", 60], ["cover", 200], ["run", 40], ["gone"], ["run", 10], ["track", 5, 5, 0, 1, 1.8], ["run", 50], ["stopPan"], ["run", 5]] },
  { name: "less motion", ...PHONE, centre: CENTRE1, hull: HULL1, ops: [["calm", true], ["fit", true], ["cover", 400], ["run", 1], ["pull", 5000, 40], ["glide", 900, 900], ["run", 20], ["turn", 1], ["run", 60], ["cover", 0], ["run", 2]] },
  { name: "a hard edge", ...WIDE, ...FIXED, rubber: false, ops: [["pull", 1500, 20], ["glide", 1000, 500], ["run", 120], ["calm", true], ["glide", 1000, 500], ["run", 60]] },
  { name: "the window changed", ...WIDE, centre: CENTRE1, hull: HULL1, ops: [["fit", true], ["size", 1200, 800], ["run", 1], ["size", 440, 950], ["zoomAt", 1.5, 200, 200], ["run", 40], ["size", 950, 440], ["run", 3], ["whole", true], ["fit", true], ["size", 440, 950], ["run", 3]] },
  { name: "the small map", ...WIDE, centre: CENTRE2, hull: HULL2, ops: [["fly", 0, 0, 3], ["run", 5], ["lookAt", 400, 200], ["run", 2], ["lookAt", 4000, -2000], ["run", 5]] },
];

/** A hand that does anything at any time: the same one for the same seed. */
function wild(seed: number, base: Omit<Script, "name" | "ops">, n = 160): Script {
  let s = seed;
  const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647,
    by = (v: number): number => (r() * 2 - 1) * v,
    keys: PanKey[] = ["left", "right", "up", "down"],
    ops: Op[] = [["fit", true]];
  let a = 0;
  for (let k = 0; k < n; k++) {
    const x = r() * base.W,
      y = r() * base.H;
    const any: Op[][] = [
      [["hold", true], ["pull", by(600), by(400)], ["run", 1], ["pull", by(900), by(900)], ["hold", false], ["glide", by(2500), by(2500)]],
      [["zoomAt", Math.exp(by(1)), x, y]],
      [["zoomAt", Math.exp(by(0.3)), x, y], ["run", 1], ["zoomAt", Math.exp(by(0.3)), x, y]],
      [["turn", r() < 0.5 ? -1 : 1]],
      [["stop"], ["hold", true], ["pinch", r() * 4, x, y, 0, 0], ["pinch", r() * 4, x + 9, y - 5, 9, -5], ["twist", (a += by(1.2)), x, y], ["run", 2], ["twist", (a += by(0.4)), x, y], ["untwist"], ["hold", false]],
      [["fit", r() < 0.3]],
      [["fly", by(1200), by(700), r() * 6]],
      [["track", r() * 45, r() * 28, by(3), by(3), 2.2]],
      [["gone"]],
      [["key", keys[Math.floor(r() * 4)]!, true], ["run", 9], ["key", "left", false], ["key", "right", false], ["key", "up", false], ["key", "down", false]],
      [["cover", r() < 0.4 ? 0 : r() * 500]],
      [["zoomTo", r() * 5, x, y]],
      [["calm", r() < 0.3]],
      [["stopPan"]],
    ];
    ops.push(...any[Math.floor(r() * any.length)]!, ["run", Math.floor(r() * r() * 50), r() < 0.8 ? undefined : r() * 0.1]);
  }
  return { name: `anything ${seed}`, ...base, ops };
}
export const SCRIPTS: readonly Script[] = [
  ...MOVES,
  wild(11, { ...WIDE, centre: CENTRE1, hull: HULL1 }),
  wild(12, { ...WIDE, centre: CENTRE2, hull: HULL2 }),
  wild(13, { ...PHONE, centre: CENTRE1, hull: HULL1 }),
  wild(14, { ...PHONE, centre: CENTRE2, hull: HULL2 }),
];
