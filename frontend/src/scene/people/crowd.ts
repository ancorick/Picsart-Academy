// Everybody of both floors and of the flight between them: three draw calls (their blots, the robots, their depth),
// filled once a frame from view/sampled.ts. Who is seen on which picture is pose.ts, before and behind what card.ts,
// in what outfits.ts, what of it is on the graphics card textures.ts.
import { Group, Mesh, type OrthographicCamera, type WebGLRenderer } from "three";
import { FIRST_SEATED } from "../../config/robotFrames";
import type { FloorNo } from "../../config/types";
import { nearBoxes, seatFaces, type NearBoxes, type SeatFace, type SeatFaces } from "../../office/seats";
import { HEIGHT_SCALE, STOREY } from "../../office/storeys";
import type { FloorModel } from "../../office/types";
import { POSE, type Person } from "../../sim/types";
import { WORLD_ZOOM } from "../../view/camera/projection";
import { intro, startAt } from "../../view/intro";
import { lessonWaves, tapHops } from "../../view/lessonWaves";
import { createFeed } from "../../view/robots/feed";
import type { RobotFeed } from "../../view/robots/types";
import { bodies } from "../../view/sampled";
import { screen } from "../../view/screen";
import type { Session } from "../../view/session";
import { inPart, isSeen, placeOf, type BuildingPoint } from "../../view/storeys";
import { grown } from "../../view/timeline";
import { hopClock } from "../effects/clock";
import { reachOf } from "../effects/things";
import { fitIs, modeNow } from "../place";
import { storeyU } from "../shared";
import { AHEAD, placeSeated, placeStanding, roofOver, type CardTurn } from "./card";
import { CloseCells } from "./closeCells";
import { CrowdBuffer } from "./crowdBuffer";
import { crowdMaterials, PP } from "./material";
import { Outfits } from "./outfits";
import { sideOf, Sides } from "./pose";
import { RobotTextures } from "./textures";

/** sitting: so large, and so much higher (tiles): 9 px of the map */
const SEAT = 0.84,
  SEAT_UP = 0.375;
/** nearer than this (device px for one of the half-size picture) their own cell is drawn */
const CLOSE = 0.8697;
/** how far a picture reaches from the feet, world units: to a side, up, down */
const REACH = { side: 1.5, up: 3.2, down: 0.6 };
/** what a head of floor 1's part stays under, world units */
/** under the second floor, wherever that stands now */
const underFloor = (): number => (STOREY + screen.gap) * HEIGHT_SCALE - 0.05,
  NO_CEILING = 1000;
/** bytes of pictures put on the graphics card in a frame: while people look, and behind the loading card */
const UPLOAD = 4 << 20,
  UPLOAD_HIDDEN = 32 << 20;

export interface CrowdOptions {
  /** 1: the finest level is left out (Low) */
  finest: 0 | 1;
  /** close cells, 0: none */
  cells: number;
  pages: number;
}
interface Plan {
  model: FloorModel;
  faces: SeatFaces;
  near: NearBoxes;
}

export class Crowd {
  readonly group = new Group();
  /** of the last frame: how many are drawn, how many wait for what they wear or for their own picture */
  drawn = 0;
  waiting = 0;
  readonly textures: RobotTextures;
  readonly outfits: Outfits;
  private readonly feed: RobotFeed;
  private readonly cells: CloseCells;
  private readonly close: boolean;
  private readonly buffer = new CrowdBuffer();
  private readonly materials;
  private readonly sides = new Sides();
  private readonly plans = new Map<FloorNo, Plan>();
  /** by uid: the seat they sit on, or rose from in this step */
  private readonly faces: (SeatFace | null)[] = [];
  /** by uid: when they come in the first moments; NaN: not asked yet */
  private comes = new Float64Array(256).fill(NaN);
  private introWas = -1;
  private readonly at: BuildingPoint = [0, 0, 0];
  private readonly turn: CardTurn = { c: 1, s: 0 };

  constructor({ finest, cells, pages }: CrowdOptions) {
    this.close = cells > 0;
    this.textures = new RobotTextures(pages, finest, cells, {
      thing: () => this.outfits.thing(),
      cell: (key, levels) => this.cells.come(key, levels),
    });
    this.feed = createFeed(this.textures, { pages, finest });
    this.outfits = new Outfits(this.textures, this.feed, (uid) => this.cells.forget(uid));
    this.cells = new CloseCells(Math.max(1, cells), this.feed, (levels, layer) => this.textures.putCell(levels, layer));
    this.materials = crowdMaterials(this.textures);
    const { blot, body, depth } = this.materials;
    [blot, body, depth].forEach((material, k) => {
      const mesh = new Mesh(this.buffer.geometry, material);
      mesh.name = material.name;
      mesh.renderOrder = 4 + k;
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      this.group.add(mesh);
    });
    this.group.name = "people";
    this.group.matrixAutoUpdate = false;
  }

  /** What the loading card waits for: the robot's own pictures and what the shown floor wears. */
  come(session: Session, shown: FloorNo): Promise<void> {
    const things = this.outfits.first(session.sim.people, shown);
    this.feed.need(things); // (first: else the feed takes them for nobody's and may give their room away)
    return this.feed.come(things);
  }
  /** Puts what has come on the graphics card. hidden: nobody looks yet, a long frame is no harm. */
  upload(gl: WebGLRenderer, hidden: boolean): boolean {
    return this.textures.upload(gl, hidden ? UPLOAD_HIDDEN : UPLOAD);
  }
  /** The graphics card forgot everything. */
  restored(): void {
    this.cells.clear();
    this.textures.forget();
    this.feed.again();
  }

  /** Once a frame, after the camera. ahead: what the other floor wears may be asked for too. */
  fill(session: Session, shown: FloorNo, camera: OrthographicCamera, ahead: boolean): void {
    const { sim } = session,
      { people } = sim,
      now = hopClock(),
      { buffer, turn } = this;
    turn.c = Math.cos(screen.a);
    turn.s = Math.sin(screen.a);
    this.outfits.tick(sim, shown, modeNow() !== "one", ahead);
    this.cells.begin();
    if (intro.clock < this.introWas || intro.clock < 0) this.comes.fill(NaN);
    this.introWas = intro.clock;
    buffer.roomFor(people.length);
    let n = 0;
    this.waiting = 0;
    for (let k = 0; k < people.length; k++) if (this.write(session, people[k]!, shown, camera, now, n)) n++;
    this.drawn = n;
    buffer.send(n);
  }

  private write(session: Session, p: Person, shown: FloorNo, camera: OrthographicCamera, now: number, slot: number): boolean {
    const { uid } = p,
      o = bodies[uid];
    if (!o || o.pose === POSE.out) return false;
    // (asked of those not seen too: when they are, they stand as they turned meanwhile)
    let frame = this.sides.frame(uid, o.pose, o.way, o.gone, screen.a, now);
    const mode = modeNow(),
      floor = o.floor;
    if (!isSeen(floor, o.i, o.j, mode)) return false;
    const large = this.large(session, p, shown);
    if (large <= 0) return false;
    if (!this.outfits.ready[uid]) {
      this.waiting++;
      return false;
    }
    if (!this.textures.bases[frame]) {
      this.waiting++;
      frame = sideOf(frame) * 10;
      if (!this.textures.bases[frame]) return false;
    }
    const seated = frame >= FIRST_SEATED,
      { a, b, c } = this.buffer,
      at = this.at,
      s4 = slot * 4;
    let z = o.z;
    if (seated) z += SEAT_UP * large;
    if (intro.clock < 0) {
      if (floor !== 0 && floor === shown) z += lessonWaves.lift(floor, o.i, o.j, now);
      z += tapHops.lift(uid, now);
    }
    placeOf(floor, o.i, o.j, z, fitIs(), screen.gap, at);
    const x = at[0],
      y = at[1] * HEIGHT_SCALE,
      w = at[2],
      m = camera.matrixWorldInverse.elements,
      vx = m[0]! * x + m[4]! * y + m[8]! * w + m[12]!,
      vy = m[1]! * x + m[5]! * y + m[9]! * w + m[13]!,
      half = camera.right / camera.zoom,
      high = camera.top / camera.zoom,
      size = seated ? SEAT * large : large;
    if (vx < -half - REACH.side || vx > half + REACH.side || vy > high + REACH.down || vy < -high - REACH.up) return false;

    a[s4] = x;
    a[s4 + 1] = y;
    a[s4 + 2] = w;
    a[s4 + 3] = uid;
    b[s4] = frame;
    b[s4 + 1] = size;
    this.before(session, p, floor, o.pose, o.i, o.j, o.z, b, s4 + 2);
    c[s4] = this.close && PP * 2 * WORLD_ZOOM * size * screen.z * screen.dpr > CLOSE ? this.cells.layer(uid, frame, this.textures.outfits) : -1;
    c[s4 + 1] = seated ? 0 : this.outfits.lift[uid]! * PP * large;
    const roof = floor === 0 ? Infinity : roofOver(o.i, o.j, o.z, this.planOf(session.floors[floor]).near);
    c[s4 + 2] =
      roof < Infinity ? y + (roof - z - 0.02) * HEIGHT_SCALE : floor === 1 && mode !== "one" ? underFloor() : NO_CEILING;
    // (on the way under floor 2: the rest of floor 1 goes, and whoever is there with it)
    c[s4 + 3] = floor === 1 && !inPart(o.i, o.j, 0) ? 1 - storeyU[1].uGone.value : 1;
    this.buffer.depth[slot] = m[2]! * x + m[6]! * y + m[10]! * w + m[14]!;
    return true;
  }

  /** How far towards the camera their card is moved: two numbers into out. */
  private before(session: Session, p: Person, floor: 0 | FloorNo, pose: number, i: number, j: number, z: number, out: Float32Array, at: number): void {
    if (floor === 0) {
      out[at] = out[at + 1] = AHEAD;
      return;
    }
    const plan = this.planOf(session.floors[floor]);
    if (pose >= POSE.sit) {
      const own = pose === POSE.slide ? plan.faces.benches[p.bench] : p.sitAt && plan.faces.places[p.sitAt.id];
      // (the picture is of the step before: they may have risen in the sim already)
      if (own) this.faces[p.uid] = own;
      const face = this.faces[p.uid];
      if (face) return placeSeated(face, i, j, z, plan.near, this.turn, out, at);
    }
    placeStanding(i, j, z, plan.near, this.turn, out, at);
  }
  private planOf(model: FloorModel): Plan {
    let plan = this.plans.get(model.n);
    if (plan?.model !== model) {
      plan = { model, faces: seatFaces(model), near: nearBoxes(model) };
      this.plans.set(model.n, plan);
    }
    return plan;
  }
  /** 1: as they are; less or a little more in the first moments, as a floor is built. */
  private large(session: Session, { uid }: Person, shown: FloorNo): number {
    const { clock, how } = intro,
      o = bodies[uid]!,
      floor = o.floor || shown;
    if (clock < 0 || (floor !== shown && !how.lower)) return 1;
    if (uid >= this.comes.length) {
      const more = new Float64Array(uid * 2).fill(NaN);
      more.set(this.comes);
      this.comes = more;
    }
    // (kept: they walk, and the moment is by the place)
    if (Number.isNaN(this.comes[uid]!)) this.comes[uid] = startAt(how, "person", o.i, o.j, reachOf(session.floors[floor]));
    return grown("person", clock, this.comes[uid]!);
  }

  /** Is somebody drawn now, or would be, were they on the screen? For what goes with them: names, the pointer. */
  isThere(uid: number): boolean {
    return this.outfits.ready[uid] === 1;
  }
  dispose(): void {
    this.group.removeFromParent();
    this.feed.dispose();
    this.textures.dispose();
    this.buffer.dispose();
    for (const m of Object.values(this.materials)) m.dispose();
  }
}
