// What app/testHook.ts asks of the drawn map: the renderer, who is drawn where in the last frame, what is hidden for a
// comparison, whether anything is still on its way. All of it is read from what the scene has written for its frame, not
// worked out anew: else it would prove nothing. Two private lists of the crowd are read by name ("queue", "coming"):
// nothing but the checks needs them.
import "./plainColours"; // (first: this chunk may come before the map's)
import { _roots, addAfterEffect, addEffect, type RootState } from "@react-three/fiber";
import { DirectionalLight, Mesh, Vector3, type InstancedBufferGeometry, type Object3D } from "three";
import { FIRST_SEATED, FRAMES } from "../config/robotFrames";
import type { Vec2 } from "../config/types";
import type { Person } from "../sim/types";
import { both, bothShown, gapPx } from "../view/both";
import { project, ROBOT_H } from "../view/camera/projection";
import { cardSlots } from "../view/cards";
import { FIRST, intro } from "../view/intro";
import { loading } from "../view/loading";
import { sheets } from "../view/robots/sheets";
import { NO_THING, thingsOf } from "../view/robots/tables";
import { OUTFIT_MAX } from "../view/robots/types";
import { bodies } from "../view/sampled";
import { screen } from "../view/screen";
import { theOffice } from "../view/session";
import { focus } from "../view/focus";
import { office } from "../view/store";
import { plateTag } from "../view/texts";
import { camera, floorsBoxes } from "../scene/camera/mapCamera";
import { placeNow } from "../scene/camera/placeNow";
import { passTime } from "../scene/effects/clock";
import { pointer } from "../scene/input/hover";
import { plateHits } from "../scene/labels/hits";
import { TIGHT } from "../scene/labels/layout";
import { modeSettled } from "../scene/mapCommands";
import { crowdNow } from "../scene/people/People";
import { keeper } from "../scene/picture/FrameKeeper";
import { SHARED } from "../scene/shared";
import { overlay, renderOverlay } from "../scene/picture/overlay";
import { preloadPost } from "../scene/picture/Picture";
import { QUALITY } from "../scene/quality/levels";
import { keyOf } from "./testPeople";

/** Somebody drawn in the last frame, on the shown floor. */
export interface PersonSeen {
  key: string;
  /** feet, CSS px */
  x: number;
  y: number;
  /** the robot's height, px */
  h: number;
  /** "front-left-sit", "right-walk3", "back-coffee", "front-stand" */
  frame: string;
  /** what is really on the picture: a thing that is not loaded is missing here */
  worn: string[];
  hit: { x: number; y: number; r: number } | null;
}
export interface PlateSeen {
  key: string;
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
}
/** camera px a sitter's picture stands over their feet (scene/people/crowd.ts) */
const SEAT_LIFT = 9;
type Part = "people" | "labels" | "post" | "shadows" | "snow" | "effects";
export type Shown = Partial<Record<Part, boolean>>;
export interface Counts {
  calls: number;
  triangles: number;
  programs: number;
  geometries: number;
  textures: number;
  buffer: [number, number];
}

const FRAME_PREFIX = "master3d-";
const NOTHING: Counts = { calls: 0, triangles: 0, programs: 0, geometries: 0, textures: 0, buffer: [0, 0] };

const attribute = (g: InstancedBufferGeometry, name: string): ArrayLike<number> => g.getAttribute(name).array;
const onTheWay = (list: readonly ({ readonly state: string } | undefined)[]): boolean =>
  list.some((a) => a?.state === "asked" || a?.state === "late");

export class SceneProbe {
  /** the map's camera model: it works, with nothing to see, without a map too */
  readonly model = camera;
  private readonly hidden = new Set<Part>();
  private hiding = false;
  private before = "";

  private constructor(private readonly map: boolean) {}
  /** map: false: there is no WebGL 2. The glow's chunk is waited for, else "at rest" could come before it. */
  static async of(map: boolean): Promise<SceneProbe> {
    if (map && QUALITY[office().quality].glow !== "off") await preloadPost();
    return new SceneProbe(map);
  }

  // ---------------------------------------------------------------- the canvas
  private get root(): RootState | null {
    const canvas = document.getElementById("map-gl");
    return canvas instanceof HTMLCanvasElement ? (_roots.get(canvas)?.store.getState() ?? null) : null;
  }
  private get three(): RootState {
    const { root } = this;
    if (!root) throw new Error("window.__office: the map is not drawn");
    return root;
  }
  drawn(): boolean {
    return this.map && loading.frames > 0 && this.root !== null;
  }
  lost(): boolean {
    return this.root?.gl.getContext().isContextLost() ?? false;
  }
  loseContext(): { restore(): void } {
    const ext = this.three.gl.getContext().getExtension("WEBGL_lose_context");
    if (!ext) throw new Error("window.__office: this browser cannot lose a context");
    ext.loseContext();
    return { restore: () => ext.restoreContext() };
  }
  /** The camera's place as it is now, written by hand since the last frame perhaps. */
  pose(): void {
    placeNow();
  }
  /** One frame, now. */
  private frame(): void {
    const { advance } = this.three;
    this.hide();
    advance(performance.now(), false);
    this.plain();
  }
  /** A frame drawn now and copied in the same task: later the canvas is empty. */
  shot(): HTMLCanvasElement {
    this.frame();
    const from = this.three.gl.domElement,
      out = Object.assign(document.createElement("canvas"), { width: from.width, height: from.height });
    out.getContext("2d")?.drawImage(from, 0, 0);
    return out;
  }
  /** Of a whole frame, all its passes: one more is drawn for it. */
  counts(): Counts {
    if (!this.drawn()) return NOTHING;
    const { gl } = this.three,
      { info } = gl,
      context = gl.getContext();
    info.autoReset = false;
    info.reset();
    this.three.advance(performance.now(), false);
    const { calls, triangles } = info.render;
    info.autoReset = true;
    return {
      calls,
      triangles,
      programs: info.programs?.length ?? 0,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      buffer: [context.drawingBufferWidth, context.drawingBufferHeight],
    };
  }

  // ---------------------------------------------------------------- what is shown
  /** By the objects' layers: what is drawn sets `visible` by itself, and a layer needs no program made anew. */
  show(what: Shown): void {
    for (const [part, on] of Object.entries(what) as [Part, boolean][]) {
      if (on) this.hidden.delete(part);
      else this.hidden.add(part);
    }
    this.hide();
    if (this.hiding) return;
    this.hiding = true;
    // (what is made later is hidden too)
    addEffect(() => this.hide());
    addAfterEffect(() => this.plain());
  }
  private partOf(o: Object3D): Part | null {
    if (o.name === "people") return "people";
    if (o.name === "snow") return "snow";
    if (o.name === "small-scenes" || o.name === "trail") return "effects";
    return o.parent === overlay ? "labels" : null;
  }
  private hide(): void {
    const { root } = this;
    if (!root || (!this.hiding && !this.hidden.size)) return;
    const look = (o: Object3D): void => {
      const part = this.partOf(o);
      if (part) o.traverse((x) => void (x.layers.mask = this.hidden.has(part) ? 0 : 1));
      if (o instanceof DirectionalLight) o.shadow.intensity = this.hidden.has("shadows") ? 0 : 1;
    };
    root.scene.children.forEach(look);
    overlay.children.forEach(look);
  }
  /** post: false: the same scene once more, straight to the canvas. */
  private plain(): void {
    if (!this.hidden.has("post") || !this.root) return;
    const { gl, scene, camera: eye } = this.root;
    gl.setRenderTarget(null);
    gl.render(scene, eye);
    renderOverlay(gl);
  }
  intro(): void {
    intro.start(FIRST);
  }

  // ---------------------------------------------------------------- at rest
  /** Nothing asked for and not come, nothing on its way, and those drawn on the same pictures as when last asked. */
  quiet(stands: boolean): boolean {
    const now = stands ? this.picture() : "",
      same = now === this.before;
    this.before = now;
    return (
      same &&
      this.drawn() &&
      office().boot !== "on" &&
      loading.done === loading.asked &&
      modeSettled() &&
      !keeper.going &&
      !camera.moving &&
      (both.on ? both.e >= 1 : !bothShown(both)) &&
      focus.v === (focus.on ? 1 : 0) &&
      intro.clock < 0 &&
      this.peopleCame()
    );
  }
  private picture(): string {
    const g = this.crowdGeometry();
    if (!g) return "";
    const a = attribute(g, "aA"),
      b = attribute(g, "aB"),
      c = attribute(g, "aC");
    let out = "";
    for (let k = 0; k < g.instanceCount; k++) out += `${a[k * 4 + 3]}:${b[k * 4]}:${c[k * 3]} `;
    return out;
  }
  private peopleCame(): boolean {
    const crowd = crowdNow();
    if (!crowd || crowd.waiting || crowd.textures["queue"].length || crowd["cells"]["coming"].size) return false;
    // (another quality: two of them until the new one is dressed)
    if (this.three.scene.children.filter((o) => o.name === "people").length > 1) return false;
    return !(["robots", "lists", "smalls", "fulls"] as const).some((k) => onTheWay(sheets[k]));
  }

  // ---------------------------------------------------------------- who and what is seen
  private crowdGeometry(): InstancedBufferGeometry | null {
    const mesh = crowdNow()?.group.children[0];
    return mesh instanceof Mesh ? (mesh as Mesh<InstancedBufferGeometry>).geometry : null;
  }
  people(): PersonSeen[] {
    const crowd = crowdNow(),
      g = this.crowdGeometry();
    if (!crowd || !g) return [];
    const by = new Map(theOffice().sim.people.map((p) => [p.uid, p])),
      eye = this.three.camera,
      a = attribute(g, "aA"),
      b = attribute(g, "aB"),
      out: PersonSeen[] = [],
      at = new Vector3();
    for (let k = 0; k < g.instanceCount; k++) {
      const p = by.get(a[k * 4 + 3]!),
        frame = b[k * 4]!;
      if (!p || bodies[p.uid]?.floor !== screen.floor) continue;
      at.set(a[k * 4]!, a[k * 4 + 1]!, a[k * 4 + 2]!).project(eye);
      const seated = frame >= FIRST_SEATED;
      out.push({
        key: keyOf(p),
        x: ((at.x + 1) / 2) * screen.W,
        y: ((1 - at.y) / 2) * screen.H + (seated ? SEAT_LIFT * screen.z : 0),
        h: ROBOT_H * b[k * 4 + 1]! * screen.z,
        frame: FRAMES[frame]!.name.slice(FRAME_PREFIX.length),
        worn: this.worn(p, crowd.textures.outfits),
        hit: this.hit(p, seated),
      });
    }
    return out;
  }
  private worn({ uid, wear }: Person, outfits: Uint16Array): string[] {
    const on = new Set<number>();
    for (let k = uid * OUTFIT_MAX; k < (uid + 1) * OUTFIT_MAX && outfits[k] !== NO_THING; k++) on.add(outfits[k]! & 255);
    return wear.filter((w) => thingsOf([w]).some((t) => on.has(t)));
  }
  /** The circle scene/input/pick.ts finds them by. */
  private hit({ uid }: Person, seated: boolean): PersonSeen["hit"] {
    const o = bodies[uid],
      p: Vec2 = [0, 0];
    if (!o) return null;
    const r = (ROBOT_H * (seated ? 0.84 : 1)) / 2;
    project(camera.env.turn, o.i, o.j, o.z, p);
    camera.toScreen(p[0], p[1] - r, p);
    return { x: p[0], y: p[1], r: r * screen.z };
  }
  /** Those that open: the pointer finds no others. */
  plates(): PlateSeen[] {
    const { sim, floors } = theOffice(),
      names = new Map(floors[screen.floor].plates.map((p) => [p.key, p.name])),
      { live } = sim.floors[screen.floor];
    return plateHits.hits.slice(0, plateHits.count).map(({ key, x, y, w, h }) => {
      const tag = screen.z < TIGHT ? "" : plateTag(live.get(key)?.lesson);
      return { key, text: [names.get(key) ?? key, tag].filter(Boolean).join(" "), x, y, w, h };
    });
  }
  bothBoxes(): { b1: number[]; b2: number[] } | null {
    if (!bothShown(both)) return null;
    placeNow();
    const full = floorsBoxes(null)?.full,
      boxes = full === undefined ? null : floorsBoxes(gapPx(both, full));
    if (!boxes) return null;
    const box = (b: ArrayLike<number>): number[] => [
      ...camera.toScreen(b[0]!, b[1]!, [0, 0]),
      ...camera.toScreen(b[2]!, b[3]!, [0, 0]),
    ];
    return { b1: box(boxes.b1), b2: box(boxes.b2) };
  }
  snow(ground: boolean): [number, number][] {
    return globalThis.__snow?.(ground) ?? [];
  }
  uptime(seconds: number): number {
    passTime(seconds);
    const now = Math.fround(SHARED.uTime.value),
      e = Math.floor(Math.log2(Math.max(now, 1)));
    return 2 ** (e - 23);
  }
  card(): string | null {
    return cardSlots.find((c) => c.on)?.room ?? null;
  }
  hoverAt(): [number, number] | null {
    return pointer.on ? [pointer.x, pointer.y] : null;
  }
}
