// window.__office: what the site's checks, the comparison with the old site and the bench speak to (tools/*.mjs), by the
// contract of docs/port/17-checks.md 3.1. Loaded with ?test or ?perf only, in a chunk of its own. Nothing here runs in a
// frame: everything is made when it is asked for, else the bench would measure the hook.
// For the camera the hook speaks the old map's space only: `cam`, px at zoom 1.
import { M, type FloorNo, type Vec2 } from "../config/types";
import { EXITS } from "../office/storeys";
import type { FloorModel } from "../office/types";
import type { OfficeSim, Person } from "../sim/types";
import { both, bothShown, gapNow } from "../view/both";
import type { Cam } from "../view/camera/rules";
import { commands } from "../view/commands";
import { dim, focusedPerson } from "../view/focus";
import { frameStats } from "../view/frameStats";
import { intro } from "../view/intro";
import { setQualityMode, type QualityMode } from "../view/quality";
import { groundUnder, project, screen, tipAt } from "../view/screen";
import { theOffice } from "../view/session";
import { office } from "../view/store";
import { atLastStep, doorOf, give, keyOf, viewOf, type PersonView } from "./testPeople";
import { SceneProbe, type PersonSeen, type PlateSeen, type Shown } from "./testScene";

export type Pt = [number, number];
export type { PersonView } from "./testPeople";
export type { PersonSeen } from "./testScene";

export interface WorldView {
  readonly n: FloorNo;
  readonly L: FloorModel;
  /** made anew at each read: who is on this floor now, those gone included */
  readonly robots: PersonView[];
  readonly lessons: ReadonlyMap<string, { group: string; teacher: string; people: string[] }>;
  readonly solids: number;
  /** +1 each time the floor is made anew */
  readonly rev: number;
  /** the main door, tiles (floor 1) */
  readonly door: Pt | null;
}
export interface HookState {
  floor: FloorNo;
  W: number;
  H: number;
  hud: number;
  dpr: number;
  ready: boolean;
  boot: "on" | "fading" | "gone";
  intro: boolean;
  quality: "high" | "medium" | "low";
  auto: boolean;
  both: { on: boolean; shown: boolean; lift: number | null };
  /** the room looked at, the dimming 0..1, the key of who is followed */
  room: string | null;
  dim: number;
  person: string | null;
  tracking: boolean;
  following: boolean;
  moving: boolean;
  /** the open room card, the standing pointer, the tip's words */
  card: string | null;
  hoverAt: Pt | null;
  tip: string | null;
  /** the WebGL context */
  lost: boolean;
}
export interface OfficeHook {
  readonly v: 3;
  /** null until the map is drawn */
  readonly view: object | null;
  readonly M: number;
  readonly worlds: ReadonlyMap<FloorNo, WorldView>;
  readonly world: WorldView;
  /** those on the stairs */
  readonly flyers: PersonView[];
  /** live and writable */
  readonly cam: Cam;
  readonly camera: { stop(): void; fitView(now?: boolean): void; fitZ(): number; homeZ(): number; minZ(): number };
  setFloor(n: FloorNo): void;
  look(a: number, i: number, j: number, z: number, h?: number): void;
  project(i: number, j: number, h?: number, floor?: FloorNo): Pt;
  state(): HookState;
  plates(): PlateSeen[];
  people(): PersonSeen[];
  bothBoxes(): { b1: number[]; b2: number[] } | null;
  snow(ground?: boolean): Pt[];
  still(on: boolean): void;
  step(seconds: number): void;
  give(list: PersonView[]): void;
  moment(at: Date | null): void;
  quality(q: QualityMode): void;
  intro(): void;
  show(what: Shown): void;
  settled(): Promise<void>;
  shot(): HTMLCanvasElement;
  loseContext(): { restore(): void };
  stats(): {
    calls: number;
    triangles: number;
    programs: number;
    geometries: number;
    textures: number;
    cpuMs: number;
    gpuMs: number | null;
    stepMs: number;
    buffer: Pt;
  };
  /** the camera goes with them, as by a tap; false: nobody by the key */
  follow(key: string): boolean;
  /** so many seconds of the scene's own time gone by at once: the plants, the screens, the hops (not life). Gives back
   * how long the shaders' clock takes for its smallest step now, seconds */
  uptime(seconds: number): number;
  /** for looking about by hand; no tool may read it */
  readonly raw: object;
}
declare global {
  interface Window {
    __office?: OfficeHook;
  }
}

/** frames in a row in which nothing is on its way: one who stands turns round a side in 70 ms, three alike could be
 * between two sides */
const STILL_FRAMES = 8;

class World implements WorldView {
  constructor(
    readonly n: FloorNo,
    private readonly sim: OfficeSim,
  ) {}
  get L(): FloorModel {
    return this.sim.floors[this.n].L;
  }
  get robots(): PersonView[] {
    return this.sim.floors[this.n].robots.map((p) => viewOf(p, this.L));
  }
  get lessons(): WorldView["lessons"] {
    const keys = (list: readonly (Person | null)[]): string[] => list.filter((p) => p !== null).map(keyOf);
    return new Map(
      [...this.sim.floors[this.n].live].map(([room, l]) => [
        room,
        { group: l.lesson.group, teacher: l.lesson.teacher, people: keys([...l.students, l.teacher]) },
      ]),
    );
  }
  get solids(): number {
    return this.L.things.length + this.L.walls.length;
  }
  get rev(): number {
    return office().floorRev[this.n];
  }
  get door(): Pt | null {
    return this.n === 1 ? doorOf(EXITS, M) : null;
  }
}

/** Puts window.__office in. map: false: there is no WebGL 2, the map's half of it answers with nothing. */
export async function startHook(map: boolean): Promise<void> {
  const { sim, clock } = theOffice(),
    scene = await SceneProbe.of(map),
    model = scene.model,
    worlds = new Map(([1, 2] as const).map((n) => [n, new World(n, sim)]));
  let stands = false;

  /** life runs by the clock again when it is told to; the clock stopped, a frame makes no step */
  const still = (on: boolean): void => {
    stands = on;
    clock.speed = on ? 0 : 1;
    if (on) atLastStep(sim.people);
  };
  const frames = (n: number): Promise<void> =>
    new Promise((ok) => {
      const next = (): void => void (n-- > 0 ? requestAnimationFrame(next) : ok());
      next();
    });

  window.__office = {
    v: 3,
    M,
    worlds,
    get view() {
      return scene.drawn() ? scene : null;
    },
    get world() {
      return worlds.get(office().floor)!;
    },
    get flyers() {
      return sim.flyers.map((p) => viewOf(p, null));
    },
    cam: model.cam,
    camera: {
      stop: () => model.stop(),
      fitView: (now) => model.fitView(now),
      fitZ: () => model.fitZ(),
      homeZ: () => model.homeZ(),
      minZ: () => model.minZ(),
    },
    setFloor(n) {
      commands.letGo();
      if (both.on) commands.leaveBoth(n);
      else if (n !== office().floor) commands.setFloor(n);
    },
    look(a, i, j, z, h = 0) {
      model.stand(a, i, j, z, h);
    },
    project(i, j, h = 0, floor = office().floor) {
      const out: Vec2 = [NaN, NaN];
      scene.pose();
      project(i, j, h, floor, out);
      return out;
    },
    state() {
      const s = office(),
        shown = bothShown(both),
        who = focusedPerson(),
        tip = s.tip;
      return {
        floor: s.floor,
        W: screen.W,
        H: screen.H,
        hud: screen.hud,
        dpr: screen.dpr,
        ready: s.boot !== "on" && scene.drawn(),
        boot: s.boot,
        intro: intro.clock >= 0,
        quality: s.quality,
        auto: (s.qualityAsked ?? s.qualityMode) === "auto",
        both: { on: both.on, shown, lift: shown ? screen.gap * 24 : null },
        room: s.focusRoom,
        dim: dim(),
        person: who && keyOf(who),
        tracking: model.tracking,
        following: model.following,
        moving: model.moving,
        card: scene.card(),
        hoverAt: scene.hoverAt(),
        tip: tip && `${tip.title}${tip.text}`,
        lost: scene.lost(),
      };
    },
    plates: () => scene.plates(),
    people: () => scene.people(),
    bothBoxes: () => scene.bothBoxes(),
    snow: (ground = false) => scene.snow(ground),
    still,
    step(seconds) {
      for (let k = Math.round(seconds * 10); k > 0; k--) sim.step();
      if (stands) atLastStep(sim.people);
    },
    give(list) {
      if (!stands) still(true);
      const unknown = give(sim, list);
      if (unknown.length) console.warn(`[give] nobody by the key ${unknown.join(", ")}`);
    },
    moment: (at) => commands.setMoment(at),
    quality: (q) => setQualityMode(q),
    intro: () => scene.intro(),
    show: (what) => scene.show(what),
    async settled() {
      for (let quiet = 0; quiet < STILL_FRAMES; ) {
        await frames(1);
        quiet = scene.quiet(stands) ? quiet + 1 : 0;
      }
    },
    shot: () => scene.shot(),
    loseContext: () => scene.loseContext(),
    stats: () => ({ ...scene.counts(), cpuMs: frameStats.cpuMs, gpuMs: frameStats.gpuMs, stepMs: frameStats.stepMs }),
    follow(key) {
      const p = sim.people.find((one) => keyOf(one) === key);
      return p !== undefined && commands.followPerson(p);
    },
    uptime: (seconds) => scene.uptime(seconds),
    raw: { sim, clock, model, commands, office, screen, tipAt, groundUnder, gapNow, scene },
  };
}
