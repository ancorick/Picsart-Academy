// The old site's camera and this one, by the same gestures: the same numbers. golden.json is what the old one gave
// (GOLDEN=write npx vitest run src/view/camera writes it anew); while the old site is there it is also driven beside.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { OLD_V2 as OLD } from "../../config/oldSite.testkit";
import type { Cam, PanKey } from "./model";
import { newRig, SCRIPTS, traceOf, type Op, type Rig, type Script, type Trace } from "./gestures.testkit";

type XY = [number, number];
type To = { x: number; y: number; z: number };
interface OldCamera {
  clampZ(z: number): number;
  homeZ(): number;
  clampCam(): void;
  fitView(now?: boolean): void;
  zoomAt(f: number, sx: number, sy: number): void;
  turn(k: number): void;
  keys: Set<PanKey>;
  settle(dt: number): void;
  flyTo(to: To, keep?: () => XY | null): void;
  move(dt: number): void;
  stop(): void;
  stopPan(): void;
  hold(on: boolean): void;
  pull(dx: number, dy: number): void;
  twist(a: number, sx: number, sy: number): void;
  untwist(): void;
  cover(px: number): void;
  glide(vx: number, vy: number): void;
  readonly following: boolean;
  readonly tracking: boolean;
}
interface OldProjection {
  px(i: number, j: number, h?: number): XY;
  unproject(X: number, Y: number): XY;
  setTurn(a: number, centre: readonly number[]): void;
  ROBOT_H: number;
}
type CreateCamera = (cam: Cam, env: object, how: object) => OldCamera;

const FILE = resolve(import.meta.dirname, "golden.json"),
  there = existsSync(resolve(OLD, "camera.js"));
const old = async <T>(file: string): Promise<T> => (await import(/* @vite-ignore */ pathToFileURL(resolve(OLD, file)).href)) as T;

/** The old camera with what app.js, input.js and minimap.js did round it. lagging: the box as app.js had it, of the
 * frame before while the turn goes; else the box of the turn now. */
async function oldRig(s: Script, lagging = false): Promise<Rig> {
  const { createCamera } = await old<{ createCamera: CreateCamera }>("camera.js"),
    { px, unproject, setTurn, ROBOT_H } = await old<OldProjection>("projection.js"),
    cam: Cam = { x: 0, y: 0, z: 1, a: 0, aTo: 0 },
    size = { W: s.W, H: s.H },
    flags = { whole: false, calm: false },
    who = { i: 0, j: 0, vi: 0, vj: 0, here: false },
    turnTo = (a: number): void => setTurn(a, s.centre);
  const view = (): { bb: readonly number[]; whole: boolean } => {
    turnTo(cam.a);
    if (!s.hull) return { bb: s.box ?? [], whole: flags.whole };
    const bb = [Infinity, Infinity, -Infinity, -Infinity];
    for (let k = 0; k < s.hull.length; k += 2)
      for (const h of [0, 2.4 * 1.6]) {
        const [x, y] = px(s.hull[k]!, s.hull[k + 1]!, h);
        bb[0] = Math.min(bb[0]!, x);
        bb[1] = Math.min(bb[1]!, y);
        bb[2] = Math.max(bb[2]!, x);
        bb[3] = Math.max(bb[3]!, y);
      }
    return { bb, whole: flags.whole };
  };
  let kept = view();
  const env = { get W() { return size.W; }, get H() { return size.H; }, get view() { return lagging ? kept : view(); } };
  const camera = createCamera(cam, env, { HUD: 76, Z_MAX: 5, px, unproject, setTurn: turnTo, rubber: s.rubber ?? true, calm: () => flags.calm });
  const apply = (op: Op): void => {
    const { W, H } = size;
    switch (op[0]) {
      case "pull": return camera.pull(op[1], op[2]);
      case "glide": return camera.glide(op[1], op[2]);
      case "lookAt": // minimap.js go()
        camera.stop();
        cam.x = op[1];
        cam.y = op[2];
        return camera.clampCam();
      case "size": { // app.js resize()
        const fitted = Math.abs(cam.z / camera.homeZ() - 1) < 0.02;
        size.W = op[1];
        size.H = op[2];
        return fitted ? camera.fitView(true) : undefined;
      }
      case "zoomAt": return camera.zoomAt(op[1], op[2], op[3]);
      case "zoomTo": { // input.js, one finger's zoom
        const [, v, sx, sy] = op,
          z = camera.clampZ(v),
          wx = cam.x + (sx - W / 2) / cam.z,
          wy = cam.y + (sy - H / 2) / cam.z;
        cam.z = z;
        cam.x = wx - (sx - W / 2) / z;
        cam.y = wy - (sy - H / 2) / z;
        return camera.clampCam();
      }
      case "twist": return camera.twist(op[1], op[2], op[3]);
      case "fly": return camera.flyTo({ x: op[1], y: op[2], z: op[3] });
      case "pinch": { // input.js, two fingers
        const [, v, mx, my, dx, dy] = op,
          z = camera.clampZ(v),
          wx = cam.x + (mx - W / 2) / cam.z,
          wy = cam.y + (my - H / 2) / cam.z;
        cam.z = z;
        return camera.pull(wx - (mx - W / 2) / z - cam.x - dx / z, wy - (my - H / 2) / z - cam.y - dy / z);
      }
      case "turn": return camera.turn(op[1]);
      case "fit": return camera.fitView(op[1]);
      case "hold": return camera.hold(op[1]);
      case "calm": return void (flags.calm = op[1]);
      case "whole":
        flags.whole = op[1];
        return void (kept = view());
      case "cover": return camera.cover(op[1]);
      case "key": return void (op[2] ? (camera.keys.add(op[1]), camera.stopPan()) : camera.keys.delete(op[1]));
      case "track": { // names.js trackPerson()
        Object.assign(who, { i: op[1], j: op[2], vi: op[3], vj: op[4], here: true });
        const point = (): XY | null => {
          const [x, y] = px(who.i, who.j, 0);
          return who.here ? [x, y - ROBOT_H * 0.45] : null;
        };
        turnTo(cam.a);
        const p = point()!;
        return camera.flyTo({ x: p[0], y: p[1], z: op[5] }, point);
      }
      case "gone": return void (who.here = false);
      case "stop": return camera.stop();
      case "stopPan": return camera.stopPan();
      case "untwist": return camera.untwist();
    }
  };
  return {
    cam,
    apply,
    frame(dt) {
      camera.move(dt);
      who.i += who.vi * dt;
      who.j += who.vj * dt;
      kept = view();
      camera.settle(dt);
    },
    state: () => [cam.x, cam.y, cam.z, cam.a, cam.aTo, +camera.tracking, +camera.following],
  };
}

/** the largest difference of two traces, and where */
function apart(a: Trace, b: Trace): { most: number; at: number } {
  let most = 0,
    at = -1;
  expect(a.length).toBe(b.length);
  a.forEach((row, k) =>
    row.forEach((v, n) => {
      const d = Math.abs(v - b[k]![n]!);
      if (!(d <= most)) [most, at] = [d, k];
    }),
  );
  return { most, at };
}

/** of a run every so many frames are kept in the file */
const EVERY = 15;
const thin = (s: Script, rig: Rig): Trace => traceOf(rig, s.ops, EVERY).filter((_, k) => !s.name.startsWith("anything") || k % 6 === 0);

if (there && process.env.GOLDEN === "write")
  it("golden.json is written", async () => {
    const all: Record<string, Trace> = {};
    for (const s of SCRIPTS) all[s.name] = thin(s, await oldRig(s));
    writeFileSync(FILE, `{\n${Object.entries(all).map(([k, t]) => `${JSON.stringify(k)}: ${JSON.stringify(t)}`).join(",\n")}\n}\n`);
  });

describe("the numbers kept of the old camera", () => {
  const golden = JSON.parse(readFileSync(FILE, "utf8")) as Record<string, Trace>;
  for (const s of SCRIPTS)
    it(s.name, () => {
      expect(apart(thin(s, newRig(s)), golden[s.name]!).most).toBeLessThan(1e-9);
    });
});

describe.runIf(there)("side by side with the old camera", () => {
  for (const s of SCRIPTS)
    it(s.name, async () => {
      expect(apart(traceOf(newRig(s), s.ops), traceOf(await oldRig(s), s.ops)).most).toBeLessThan(1e-9);
    });
});
