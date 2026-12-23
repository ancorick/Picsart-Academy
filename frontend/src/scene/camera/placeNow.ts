// Everything that follows from where the camera is now, written in one go: floor 2's height, the uniforms, the three.js
// camera, view/screen.ts. Once a frame by FrameDriver, and by a change between two frames, so that whoever asks after it
// is told the new places.
import type { OrthographicCamera, Vector3, WebGLRenderer } from "three";
import type { FloorNo, Vec2 } from "../../config/types";
import { HEIGHT_SCALE, STOREY } from "../../office/storeys";
import { both, bothShown, fitNow, gapNow } from "../../view/both";
import { pointOn } from "../../view/camera/places";
import { groundAt, setTurn, WORLD_ZOOM } from "../../view/camera/projection";
import { HUD } from "../../view/camera/rules";
import { isCalm } from "../../view/calm";
import { provideProjector, screen, type Projector } from "../../view/screen";
import { sessionNow } from "../../view/session";
import { office } from "../../view/store";
import { askShadow } from "../Lights";
import { fitIs, modeNow, setGap } from "../place";
import { ASIDE_Z, SHARED, storeyU } from "../shared";
import { cam, camera, gapWhole, shownBox } from "./mapCamera";
import { applyPose } from "./pose";

/** What the canvas gives (FrameDriver): null while there is none. */
export interface Eye {
  readonly gl: WebGLRenderer;
  readonly three: OrthographicCamera;
  /** what the camera looks at: MapControls holds it */
  readonly target: Vector3;
}
let eye: Eye | null = null;
export function lookThrough(e: Eye | null): void {
  eye = e;
  provideProjector(e && projector);
}

/** The picture's size in CSS px by its buffer: at 125 % the window's own is up to a pixel off. */
export function sizeNow(): void {
  if (!eye) return;
  const dpr = eye.gl.getPixelRatio(),
    canvas = eye.gl.domElement;
  camera.resize(canvas.width / dpr, canvas.height / dpr);
}

const box = new Float64Array(4);
type Place = "x" | "y" | "z" | "a" | "aTo" | "W" | "H" | "dpr" | "hud" | "gap";
let changed = false;
function tell(key: Place, v: number): void {
  if (screen[key] === v) return;
  screen[key] = v;
  changed = true;
}

export function placeNow(): void {
  if (!eye || !sessionNow()) return;
  const { env } = camera,
    { turn } = env,
    shown = office().floor,
    apart = bothShown(both);
  setTurn(turn, cam.a, env.centre);
  const gap = apart ? gapNow(both, gapWhole()) : 0,
    dpr = eye.gl.getPixelRatio();
  const fitWas = fitIs();
  setGap(gap, fitNow(both));
  if (fitIs() !== fitWas) askShadow(); // (the map is of the stretched floor)
  // (the shift that takes floor 2 aside takes its height back too: its shades stay its own however high it stands)
  storeyU[2].uAside.value.set(0, -(STOREY + gap) * HEIGHT_SCALE, ASIDE_Z);
  applyPose(cam, turn, env.W, env.H, shown, gap, eye.three, eye.target);

  const { c, s } = turn;
  SHARED.uTurn.value.set(c, s);
  SHARED.uTurnV.value.set(c + s, c - s);
  SHARED.uRight.value.set((c - s) * Math.SQRT1_2, 0, -(c + s) * Math.SQRT1_2);
  SHARED.uPx.value = 1 / (WORLD_ZOOM * cam.z);
  SHARED.uCamPx.value = 1 / (cam.z * dpr);
  SHARED.uCalm.value = isCalm() ? 1 : 0;

  tell("x", cam.x);
  tell("y", cam.y);
  tell("z", cam.z);
  tell("a", cam.a);
  tell("aTo", cam.aTo);
  tell("W", env.W);
  tell("H", env.H);
  tell("dpr", dpr);
  tell("hud", Math.max(HUD, camera.covered));
  tell("gap", gap);
  if (screen.floor !== shown || screen.both !== apart) {
    screen.floor = shown;
    screen.both = apart;
    changed = true;
  }
  if (shownBox(box))
    for (let k = 0; k < 4; k++)
      if (screen.bb[k] !== box[k]) {
        screen.bb[k] = box[k]!;
        changed = true;
      }
  if (changed) screen.version++;
  changed = false;
}

/** A point of a floor as it is seen now, camera px. The turn has to stand: placeNow, or a frame, was before. */
export const seenAt = (n: 0 | FloorNo, i: number, j: number, h: number, out: Vec2): Vec2 =>
  pointOn(camera.env.turn, office().floor, n, i, j, h, fitIs(), screen.gap, out);

const projector: Projector = {
  project(i, j, h, floor, out) {
    if (floor === 2 && modeNow() === "one") return false;
    seenAt(floor, i, j, h, out);
    camera.toScreen(out[0], out[1], out);
    return true;
  },
  groundUnder(sx, sy, out) {
    if (!sessionNow()) return false;
    camera.toCamera(sx, sy, out);
    groundAt(camera.env.turn, out[0], out[1], 0, out);
    return true;
  },
};
