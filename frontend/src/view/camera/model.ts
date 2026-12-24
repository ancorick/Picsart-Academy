// Where the map's camera looks (cam: the screen's middle in camera space, the zoom, the turn) and how it moves: flights,
// smooth zoom round a point, turns by quarters, the hand's drag with its rubber edge and glide, the arrow keys, the
// whole floor kept in view while it turns, a person kept in view, room made for a phone's sheet. No three.js here:
// scene/camera puts the picture where `cam` says.
//
// Each frame: move(dt), then the people and the other floor are placed, then settle(dt). Between frames the hand's
// methods change `cam` at once.
import { FEATURES } from "../../config/features";
import type { Vec2 } from "../../config/types";
import { startPose, type Fit } from "../floorChange";
import { groundAt, project, setTurn } from "./projection";
import { ease, give, HUD, nearestQuarter, nextQuarter, past, Z_MAX, type Cam, type CameraEnv, type PanKey, type TrackPoint } from "./rules";

export { HUD, nearestQuarter, Z_MAX, type Cam, type CameraEnv, type PanKey, type TrackPoint } from "./rules";

/** seconds of a flight */
const FLIGHT = 0.55;
/** px a second on the screen: the arrow keys */
const KEY_SPEED = 700;

export class CameraModel {
  /** the arrows and WASD held now */
  readonly keys = new Set<PanKey>();

  private readonly bb = new Float64Array(4);
  private readonly p: Vec2 = [0, 0];

  // a flight: from -> to, t 0..1. Both ends are where the camera would look with no sheet
  private flying = false;
  private t = 0;
  private fromX = 0;
  private fromY = 0;
  private fromZ = 1;
  private toX = 0;
  private toY = 0;
  private toZ = 1;
  // a zoom on its way to goalZ: the point (atX, atY) of camera space stays under (sx, sy) of the screen
  private zooming = false;
  private goalZ = 1;
  private sx = 0;
  private sy = 0;
  private atX = 0;
  private atY = 0;
  // the glide after a throw, px a second on the screen
  private gliding = false;
  private vx = 0;
  private vy = 0;
  /** the whole floor kept in view while it turns */
  private follow = false;
  private twisting = false;
  private track: TrackPoint | null = null;
  /** the camera is past the edge, or may be: clampCam leaves it, comeBack brings it home */
  private slack = false;
  private held = false;
  /** px of the screen's foot under a sheet, and how far the view is up for it now (goes to half of that) */
  private under = 0;
  private lift = 0;

  /** rubber: the edge gives under the hand; false: it is a wall and a glide is shorter */
  constructor(
    readonly cam: Cam,
    readonly env: CameraEnv,
    private readonly rubber: boolean = FEATURES.rubberEdge,
  ) {}

  // ---------------------------------------------------------------- the zooms
  /** the box now into this.bb, the turn on cam.a; false: no floor */
  private measure(): boolean {
    const { env, cam } = this;
    setTurn(env.turn, cam.a, env.centre);
    return env.box(cam.a, this.bb);
  }
  /** the whole floor on the screen; 0: no floor */
  fitZ(): number {
    if (!this.measure()) return 0;
    const { bb, env } = this;
    const z = Math.min((env.W - 60) / (bb[2]! - bb[0]!), (env.H - HUD - 50) / (bb[3]! - bb[1]!));
    // (a window not laid out yet, or smaller than the margins: never a zoom of nothing or less)
    return Math.max(z, 1e-3);
  }
  minZ(): number {
    return (this.fitZ() || 0.2) * 0.6;
  }
  clampZ(z: number): number {
    return Math.max(this.minZ(), Math.min(Z_MAX, z));
  }
  /**
   * The zoom the map opens at and "the whole floor" brings: on an upright phone closer in, the floor filling most of
   * the height (fitted by its width it is a small strip in the middle); its sides are then a drag away.
   */
  homeZ(): number {
    const z = this.fitZ();
    const { W, H, whole } = this.env;
    if (!z || whole || !(W < 700 && H > W * 1.2)) return z;
    return Math.max(z, Math.min(z * 3.2, (1.8 * (H - HUD - 50)) / (this.bb[3]! - this.bb[1]!), Z_MAX));
  }
  /** The picture's size changed: what was fitted is fitted again, else the middle of the screen stays. */
  resize(W: number, H: number): void {
    const { env, cam } = this;
    if (W === env.W && H === env.H) return;
    const home = this.homeZ();
    const fitted = home > 0 && Math.abs(cam.z / home - 1) < 0.02;
    env.W = W;
    env.H = H;
    if (fitted) this.fitView(true);
  }

  // ---------------------------------------------------------------- the edge
  /** Keeps some of the floor on the screen: its middle stays in the box (longer at the foot by what a sheet covers). */
  clampCam(): void {
    if (this.slack || !this.measure()) return;
    const { cam, bb } = this;
    cam.x = Math.max(bb[0]!, Math.min(bb[2]!, cam.x));
    cam.y = Math.max(bb[1]!, Math.min(bb[3]! + this.lift / cam.z, cam.y));
  }
  /** The hand moves the camera by this much of camera space: the edge gives. */
  pull(dx: number, dy: number): void {
    if (!this.measure()) return;
    const { cam, env, bb } = this;
    if (!this.rubber || env.calm) {
      cam.x += dx;
      cam.y += dy;
      this.clampCam();
      return;
    }
    const foot = bb[3]! + this.lift / cam.z;
    cam.x = give(cam.x, dx, bb[0]!, bb[2]!, env.W / cam.z);
    cam.y = give(cam.y, dy, bb[1]!, foot, env.H / cam.z);
    this.slack = past(cam.x, bb[0]!, bb[2]!) !== 0 || past(cam.y, bb[1]!, foot) !== 0;
  }
  /** Let go past the edge: each frame a part of what is left, so it slows as it arrives and stops on the edge. */
  private comeBack(dt: number): void {
    if (!this.slack || this.held || !this.measure()) return;
    const { cam, bb } = this;
    const ox = past(cam.x, bb[0]!, bb[2]!),
      oy = past(cam.y, bb[1]!, bb[3]! + this.lift / cam.z);
    if (Math.abs(ox) * cam.z < 0.5 && Math.abs(oy) * cam.z < 0.5 && !this.gliding) {
      this.slack = false;
      this.clampCam();
      return;
    }
    const k = 1 - Math.exp(-dt / 0.11);
    cam.x -= ox * k;
    cam.y -= oy * k;
  }

  // ---------------------------------------------------------------- flights
  private fly(x: number, y: number, z: number): void {
    const { cam } = this;
    this.fromX = cam.x;
    this.fromY = cam.y - this.lift / cam.z;
    this.fromZ = cam.z;
    this.toX = x;
    this.toY = y;
    this.toZ = z;
    this.t = 0;
    this.flying = true;
  }
  /** The whole floor; now: at once. */
  fitView(now = false): void {
    const z = this.homeZ();
    if (!z) return;
    const { cam, bb } = this;
    const x = (bb[0]! + bb[2]!) / 2,
      y = (bb[1]! + bb[3]!) / 2 + (HUD / 2 - 10) / z;
    this.zooming = false;
    this.gliding = false;
    this.follow = false;
    this.slack = false;
    if (!now) {
      this.fly(x, y, z);
      return;
    }
    this.flying = false;
    cam.x = x;
    cam.y = y + this.lift / z;
    cam.z = z;
  }
  /** To a point of camera space (as if there were no sheet) at a zoom; then kept on somebody. */
  flyTo(x: number, y: number, z: number, track: TrackPoint | null = null): void {
    this.zooming = false;
    this.gliding = false;
    this.follow = false;
    this.slack = false;
    this.track = track;
    this.fly(x, y, this.clampZ(z));
  }
  /**
   * The floor was changed and the camera stands where it is to end: it is put where what both pictures show has not
   * moved (fit: of its marks before and after) and flies back from there.
   */
  flyFrom(fit: Fit): void {
    const { cam, env } = this;
    const { x, y, z } = cam,
      from = startPose(fit, cam, env.W, env.H);
    cam.x = from.x;
    cam.y = from.y;
    cam.z = from.z;
    this.flyTo(x, y - this.lift / z, z);
  }
  /**
   * The shown floor was changed for the other with the picture staying as it is (bounds.ts swapShift): the camera and
   * whatever it is doing are given in the new floor's camera space. Whoever is followed stays followed. Called when
   * env.centre is the new floor's already.
   */
  shift(dx: number, dy: number): void {
    const { cam, env } = this;
    setTurn(env.turn, cam.a, env.centre);
    cam.x += dx;
    cam.y += dy;
    this.fromX += dx;
    this.fromY += dy;
    this.toX += dx;
    this.toY += dy;
    this.atX += dx;
    this.atY += dy;
  }

  // ---------------------------------------------------------------- zoom
  /** Smoothly, f times closer: the floor under the point (sx, sy) of the screen stays under it. */
  zoomAt(f: number, sx: number, sy: number): void {
    const { cam, env } = this;
    this.flying = false;
    this.follow = false;
    this.goalZ = this.clampZ((this.zooming ? this.goalZ : cam.z) * f);
    this.zooming = true;
    this.sx = sx;
    this.sy = sy;
    this.atX = cam.x + (sx - env.W / 2) / cam.z;
    this.atY = cam.y + (sy - env.H / 2) / cam.z;
  }
  /** At once, the same point staying: one finger's zoom. The edge is a wall to it. */
  setZoomAt(z: number, sx: number, sy: number): void {
    const { cam, env } = this;
    const to = this.clampZ(z),
      x = cam.x + (sx - env.W / 2) / cam.z,
      y = cam.y + (sy - env.H / 2) / cam.z;
    cam.z = to;
    cam.x = x - (sx - env.W / 2) / to;
    cam.y = y - (sy - env.H / 2) / to;
    this.clampCam();
  }
  /**
   * Two fingers, at once: the zoom z round the point (mx, my) between them, which has come by (dx, dy) px since the last
   * time. The edge gives to them as to one finger.
   */
  pinch(z: number, mx: number, my: number, dx: number, dy: number): void {
    const { cam, env } = this;
    const to = this.clampZ(z),
      x = cam.x + (mx - env.W / 2) / cam.z,
      y = cam.y + (my - env.H / 2) / cam.z;
    cam.z = to;
    this.pull(x - (mx - env.W / 2) / to - cam.x - dx / to, y - (my - env.H / 2) / to - cam.y - dy / to);
  }

  // ---------------------------------------------------------------- turns
  /** To the next quarter. The whole floor on the screen stays fitted as it turns; closer in the middle of the screen stays. */
  turn(k: -1 | 1): void {
    if (!this.follow) this.follow = !this.zooming && this.cam.z <= this.fitZ() * 1.1;
    this.cam.aTo = nextQuarter(this.cam.aTo, k);
    this.flying = false;
    this.gliding = false;
  }
  /**
   * The hand has the turn: it is `a`, the floor under (sx, sy) stays under it, and where it is going is the nearest
   * quarter; let go (untwist), it goes there as a turn by the buttons does. Turning freely it stays at `a`.
   */
  twist(a: number, sx: number, sy: number): void {
    const { cam, env, p } = this;
    this.twisting = true;
    this.stop();
    const dx = (sx - env.W / 2) / cam.z,
      dy = (sy - env.H / 2) / cam.z;
    this.turnRound(a, dx, dy);
    cam.aTo = env.free ? a : nearestQuarter(a);
    cam.x = p[0] - dx;
    cam.y = p[1] - dy;
  }
  untwist(): void {
    this.twisting = false;
  }
  /** Back to the nearest quarter, as a turn by the buttons goes: it turns freely no more. */
  straighten(): void {
    this.cam.aTo = nearestQuarter(this.cam.aTo);
  }
  /** The turn set to `a`; into p: where the floor point is now that was (dx, dy) from the camera. */
  private turnRound(a: number, dx: number, dy: number): void {
    const { cam, env, p } = this;
    setTurn(env.turn, cam.a, env.centre);
    groundAt(env.turn, cam.x + dx, cam.y + dy, 0, p);
    cam.a = a;
    setTurn(env.turn, a, env.centre);
    project(env.turn, p[0], p[1], 0, p);
  }

  // ---------------------------------------------------------------- the hand, the keys, the sheet
  /** The hand is on the map (true) or off it: while on, the camera past the edge stays where the hand has it. */
  hold(on: boolean): void {
    this.held = on;
  }
  /** Thrown: it goes on by itself, px a second on the screen. */
  glide(vx: number, vy: number): void {
    if (this.rubber && this.env.calm) return;
    this.gliding = true;
    this.vx = vx;
    this.vy = vy;
    if (this.rubber) this.slack = true;
  }
  /** The hand takes over: whatever the camera was doing stops. */
  stop(): void {
    this.stopPan();
    this.zooming = false;
  }
  /** The same, but a zoom going on goes on: the arrow keys, somebody let go. */
  stopPan(): void {
    this.flying = false;
    this.gliding = false;
    this.follow = false;
    this.track = null;
  }
  /** So much of the screen's foot is under a sheet (0: none): the view goes to the middle of what is left. */
  cover(px: number): void {
    this.under = Math.max(0, px);
  }
  /** At once to a point of camera space: the small map. */
  lookAt(X: number, Y: number): void {
    this.stop();
    this.cam.x = X;
    this.cam.y = Y;
    this.clampCam();
  }
  /** At once at the turn a, over the point (i, j, h) of the plan, at the zoom z: the checks. */
  stand(a: number, i: number, j: number, z: number, h = 0): void {
    const { cam, env, p } = this;
    this.stop();
    cam.a = cam.aTo = a;
    setTurn(env.turn, a, env.centre);
    project(env.turn, i, j, h, p);
    cam.x = p[0];
    cam.y = p[1];
    cam.z = z;
  }

  // ---------------------------------------------------------------- a frame
  /** The first half: before the people and the floors are placed. dt in seconds, at most 0.1. */
  move(dt: number): void {
    const { cam, env, keys } = this;
    this.moveLift(dt);
    this.moveTurn(dt);
    if (this.flying) {
      this.t = Math.min(1, this.t + dt / FLIGHT);
      const e = ease(this.t);
      cam.x = this.fromX + (this.toX - this.fromX) * e;
      cam.y = this.fromY + (this.toY - this.fromY) * e;
      cam.z = this.fromZ + (this.toZ - this.fromZ) * e;
      cam.y += this.lift / cam.z;
      if (this.t >= 1) this.flying = false;
      return;
    }
    if (this.zooming) {
      const k = 1 - Math.exp(-dt * 14);
      cam.z = Math.exp(Math.log(cam.z) + (Math.log(this.goalZ) - Math.log(cam.z)) * k);
      if (Math.abs(cam.z / this.goalZ - 1) < 0.002) cam.z = this.goalZ;
      cam.x = this.atX - (this.sx - env.W / 2) / cam.z;
      cam.y = this.atY - (this.sy - env.H / 2) / cam.z;
      if (cam.z === this.goalZ) this.zooming = false;
    }
    if (this.gliding) this.moveGlide(dt);
    if (keys.size) {
      const step = (KEY_SPEED * dt) / cam.z;
      if (keys.has("left")) cam.x -= step;
      if (keys.has("right")) cam.x += step;
      if (keys.has("up")) cam.y -= step;
      if (keys.has("down")) cam.y += step;
      this.zooming = false;
    }
    this.comeBack(dt);
    this.clampCam();
  }
  /** A sheet come or gone: the view goes up or down with it. */
  private moveLift(dt: number): void {
    const left = this.under / 2 - this.lift;
    if (!left) return;
    const step = this.env.calm || Math.abs(left) < 0.5 ? left : left * (1 - Math.exp(-dt / 0.09));
    this.lift += step;
    if (!this.flying) this.cam.y += step / this.cam.z;
    // (the point of the screen a zoom goes round is up with the view)
    if (this.zooming) this.sy -= step;
  }
  private moveTurn(dt: number): void {
    const { cam, env, p } = this;
    if (this.twisting || cam.a === cam.aTo) return;
    let a = cam.a + (cam.aTo - cam.a) * Math.min(1, dt * 8);
    if (Math.abs(cam.aTo - a) < 0.003) a = cam.aTo;
    if (this.follow) {
      cam.a = a;
      return;
    }
    this.turnRound(a, 0, 0);
    cam.x = p[0];
    cam.y = p[1];
    if (this.zooming) {
      this.atX = cam.x + (this.sx - env.W / 2) / cam.z;
      this.atY = cam.y + (this.sy - env.H / 2) / cam.z;
    }
  }
  private moveGlide(dt: number): void {
    const { cam, bb } = this;
    cam.x -= (this.vx * dt) / cam.z;
    cam.y -= (this.vy * dt) / cam.z;
    let time = this.rubber ? 0.4 : 0.25;
    // (what of it runs past the edge dies there at once: a little past, and home by comeBack)
    if (this.rubber && this.measure() && (past(cam.x, bb[0]!, bb[2]!) || past(cam.y, bb[1]!, bb[3]! + this.lift / cam.z)))
      time = 0.045;
    const k = Math.exp(-dt / time);
    this.vx *= k;
    this.vy *= k;
    if (this.vx * this.vx + this.vy * this.vy < 64) this.gliding = false;
  }

  /** The second half: the whole floor kept in view while it turns, somebody kept in view where they are now. */
  settle(dt: number): void {
    const { cam, env, bb, p } = this;
    if (this.follow) {
      const z = this.fitZ(),
        k = Math.min(1, dt * 10);
      if (z) {
        cam.z += (z - cam.z) * k;
        cam.x += ((bb[0]! + bb[2]!) / 2 - cam.x) * k;
        cam.y += ((bb[1]! + bb[3]!) / 2 + (HUD / 2 - 10 + this.lift) / z - cam.y) * k;
      }
      if (cam.a === cam.aTo && Math.abs(cam.z / z - 1) < 0.002) this.follow = false;
    } else setTurn(env.turn, cam.a, env.centre);
    if (!this.track || this.flying) return;
    if (!this.track(p)) {
      this.track = null;
      return;
    }
    const k = Math.min(1, dt * 4);
    cam.x += (p[0] - cam.x) * k;
    cam.y += (p[1] + this.lift / cam.z - cam.y) * k;
  }

  // ---------------------------------------------------------------- what it is doing
  /** px under a sheet */
  get covered(): number {
    return this.under;
  }
  get tracking(): boolean {
    return this.track !== null;
  }
  /** the whole floor is kept in view while it turns */
  get following(): boolean {
    return this.follow;
  }
  /** on its way somewhere by itself or by the hand; going with somebody is not counted (tracking) */
  get moving(): boolean {
    return (
      this.flying ||
      this.zooming ||
      this.gliding ||
      this.follow ||
      this.twisting ||
      this.held ||
      this.keys.size > 0 ||
      this.slack ||
      this.cam.a !== this.cam.aTo ||
      this.lift !== this.under / 2
    );
  }

  // ---------------------------------------------------------------- the screen
  /** camera space -> CSS px */
  toScreen(X: number, Y: number, out: Vec2): Vec2 {
    const { cam, env } = this;
    out[0] = env.W / 2 + (X - cam.x) * cam.z;
    out[1] = env.H / 2 + (Y - cam.y) * cam.z;
    return out;
  }
  /** CSS px -> camera space */
  toCamera(sx: number, sy: number, out: Vec2): Vec2 {
    const { cam, env } = this;
    out[0] = cam.x + (sx - env.W / 2) / cam.z;
    out[1] = cam.y + (sy - env.H / 2) / cam.z;
    return out;
  }
}
