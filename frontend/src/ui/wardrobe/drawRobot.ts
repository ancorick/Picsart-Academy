// The robots of the wardrobe drawn on their canvases, as soon as their pictures are here. The large one at once, the tiles
// a few milliseconds of a frame: all of them in one go made the panel's opening jerk.
import { FRAMES, frameNamed, type RobotSide } from "../../config/robotFrames";
import { robotPicture } from "../../view/robots/picture";
import type { Wear } from "./draft";
import { TALL, shotOf, type Close } from "./shot";

export interface RobotShot {
  side: RobotSide;
  wear: Wear;
  /** CSS px */
  w: number;
  h: number;
  /** its feet over the canvas's edge, CSS px */
  foot: number;
  close: Close | null;
}
interface Job extends RobotShot {
  key: string;
  /** not tried again before */
  at: number;
}
/** ms of a frame */
const SPARE = 6,
  /** ms till a picture that is not here is asked for again */
  AGAIN = 100;
const waiting = new Map<HTMLCanvasElement, Job>();
/** what is on a canvas already, sharp */
const drawn = new WeakMap<HTMLCanvasElement, string>();
let stop: (() => void) | null = null;

/** at once: it is not put off to the next frame when its picture is here. */
export function drawRobot(c: HTMLCanvasElement, shot: RobotShot, atOnce = false): void {
  if (!shot.w || !shot.h) return;
  const key = `${shot.side}|${shot.wear.join()}|${shot.w}x${shot.h}|${devicePixelRatio}`;
  if (drawn.get(c) === key) return void waiting.delete(c);
  const job: Job = { ...shot, key, at: 0 };
  if (atOnce && paint(c, job)) return void waiting.delete(c);
  waiting.set(c, job);
  plan(0);
}
/** The canvas is gone from the page. */
export const dropRobot = (c: HTMLCanvasElement): void => void waiting.delete(c);
/** The panel is shut: nothing is drawn till it opens again. */
export function stopDrawing(): void {
  waiting.clear();
  stop?.();
  stop = null;
}

function plan(wait: number): void {
  stop?.();
  if (wait > 0) {
    const id = setTimeout(pump, wait);
    stop = () => clearTimeout(id);
  } else {
    const id = requestAnimationFrame(pump);
    stop = () => cancelAnimationFrame(id);
  }
}
function pump(): void {
  stop = null;
  const from = performance.now();
  let next = Infinity;
  for (const [c, job] of waiting) {
    if (job.at <= from) {
      if (performance.now() - from > SPARE) {
        next = 0;
        break;
      }
      if (paint(c, job)) {
        waiting.delete(c);
        continue;
      }
      job.at = from + AGAIN;
    }
    next = Math.min(next, job.at - from);
  }
  if (waiting.size) plan(next);
}

/** true: nothing more to do; false: its picture is not here yet, or a sharper one is on its way. */
function paint(c: HTMLCanvasElement, { side, wear, w, h, foot, close, key }: Job): boolean {
  const name = `master3d-${side}-stand`,
    frame = FRAMES[frameNamed(name)],
    g = c.getContext("2d");
  if (!frame || !g) return true;
  const a = shotOf(w, h, Math.min(3, devicePixelRatio || 1), frame.ay, foot, close),
    pic = robotPicture(name, wear, TALL * a.s, true);
  if (!pic) return false;
  c.width = a.w;
  c.height = a.h;
  // (a soft shadow at its feet)
  const r = 105 * a.s,
    shade = g.createRadialGradient(0, 0, r * 0.3, 0, 0, r);
  shade.addColorStop(0, "rgb(4 8 20 / 0.5)");
  shade.addColorStop(1, "rgb(4 8 20 / 0)");
  g.save();
  g.translate(a.x, a.y - 3 * a.s);
  g.scale(1, 0.24);
  g.fillStyle = shade;
  g.fillRect(-r, -r, 2 * r, 2 * r);
  g.restore();
  g.imageSmoothingQuality = "high";
  g.drawImage(pic.canvas, a.x - pic.anchor[0] * a.s, a.y - pic.anchor[1] * a.s, pic.w * a.s, pic.h * a.s);
  if (pic.rough) return false;
  drawn.set(c, key);
  return true;
}
