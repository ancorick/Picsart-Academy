// For the tests only: an element without a browser, and the old site's input.js (its own text, nothing changed but the
// imports) on it, with the old camera under it. input.test.ts gives the same events to it and to scene/input.
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { OLD_V2 as OLD } from "../../config/oldSite.testkit";
import type { Cam, PanKey } from "../../view/camera/model";

export const oldIsThere = existsSync(resolve(OLD, "input.js"));

export type XY = [number, number];
export type Ev = Readonly<Record<string, unknown>> & { readonly type: string };
export class FakeElement {
  readonly style = { cursor: "", setProperty(): void {} };
  readonly classes = new Set<string>();
  readonly classList = { add: (c: string) => this.classes.add(c), remove: (c: string) => this.classes.delete(c) };
  private readonly on = new Map<string, Set<(e: Ev) => void>>();
  addEventListener(type: string, fn: (e: Ev) => void): void {
    if (!this.on.has(type)) this.on.set(type, new Set());
    this.on.get(type)!.add(fn);
  }
  removeEventListener(type: string, fn: (e: Ev) => void): void {
    this.on.get(type)?.delete(fn);
  }
  setPointerCapture(): void {}
  give(e: Ev): void {
    this.on.get(e.type)?.forEach((fn) => fn(e));
  }
  get listening(): number {
    return [...this.on.values()].reduce((n, s) => n + s.size, 0);
  }
}
/** Somebody as input.js asks of them. */
export interface OldPerson {
  uid: number;
  room: string;
  hit: { x: number; y: number; r: number } | null;
  d: number;
}
interface OldCamera {
  clampZ(z: number): number;
  homeZ(): number;
  minZ(): number;
  clampCam(): void;
  fitView(now?: boolean): void;
  zoomAt(f: number, sx: number, sy: number): void;
  turn(k: number): void;
  keys: Set<PanKey>;
  settle(dt: number): void;
  flyTo(to: { x: number; y: number; z: number }, keep?: () => XY | null): void;
  move(dt: number): void;
  readonly tracking: boolean;
  stopPan(): void;
}
export interface OldStage {
  W: number;
  H: number;
  centre: readonly number[];
  view(px: (i: number, j: number, h?: number) => XY): { bb: readonly number[]; whole: boolean };
  world: { n: number; robots: OldPerson[]; L: { byId: Record<string, { name: string }> }; vaseHit: null };
  adminOpen(): boolean;
  chosen(): boolean;
  /** of the phone's panels */
  narrow: boolean;
  panelOpen(): boolean;
  lessonsBeside(): boolean;
  bothOn(): boolean;
  floorAt(sx: number, sy: number): number;
  log(what: string): void;
  editorDown(): boolean;
}
/** The old page round its map: only what input.js touches. */
export async function oldPage(stage: OldStage) {
  const load = async <T,>(f: string): Promise<T> => (await import(/* @vite-ignore */ pathToFileURL(resolve(OLD, f)).href)) as T,
    { createCamera } = await load<{ createCamera(cam: Cam, env: object, how: object): OldCamera }>("camera.js"),
    P = await load<{ px(i: number, j: number, h?: number): XY; unproject(X: number, Y: number): XY; setTurn(a: number, c: readonly number[]): void }>("projection.js");
  const { log } = stage,
    cam: Cam = { x: 0, y: 0, z: 1, a: 0, aTo: 0 },
    setTurn = (a: number): void => P.setTurn(a, stage.centre),
    env = {
      W: stage.W,
      H: stage.H,
      get view() {
        setTurn(cam.a);
        return stage.view(P.px);
      },
    },
    camera = createCamera(cam, env, { HUD: 76, Z_MAX: 5, px: P.px, unproject: P.unproject, setTurn, rubber: true });
  const cv = new FakeElement(),
    win = new FakeElement(),
    tip = {
      hidden: true,
      offsetWidth: 100,
      offsetHeight: 30,
      style: { setProperty(): void {} },
      words: [] as string[],
      replaceChildren(...all: { textContent: string }[]) {
        this.words = all.map((c) => c.textContent);
      },
    };
  const focus = { room: null as string | null, person: null as OldPerson | null };
  const app = {
    ...stage,
    cam,
    camera,
    cv,
    tip,
    HUD: 76,
    keys: camera.keys,
    SHOW_TEACHER_NAMES: true,
    editing: false,
    hoverAt: null as XY | null,
    plateHover: null as string | null,
    cardBox: null as object | null,
    plates: [] as object[],
    clampZ: camera.clampZ,
    clampCam: camera.clampCam,
    zoomAt: camera.zoomAt,
    turn: camera.turn,
    fitView: camera.fitView,
    setFloor: (n: number) => log(`setFloor ${n}`),
  };
  // focus.js, names.js
  const unfocus = (): void => {
    if (focus.room !== null && app.plateHover === focus.room) app.plateHover = null;
    focus.room = null;
    if (focus.person && camera.tracking) camera.stopPan();
    focus.person = null;
  };
  const names: Record<string, unknown> = {
    app,
    edHook: {
      down: () => (log("ed down"), stage.editorDown()),
      move: () => log("ed move"),
      up: () => log("ed up"),
      hover: (e: unknown) => log(e ? "ed hover" : "ed leave"),
      cursor: () => "crosshair",
    },
    adminOpen: stage.adminOpen,
    editEvent: (e: unknown) => e,
    NARROW: { matches: stage.narrow },
    panelOpen: stage.panelOpen,
    shutPanels: () => log("beside"),
    tapBeside: () => stage.narrow && stage.lessonsBeside() && (log("beside"), true),
    tapHop: (p: OldPerson) => log(`hop ${p.uid}`),
    FOCUS: true,
    focusedRoom: () => focus.room,
    focusedPerson: () => focus.person,
    unfocus,
    followPerson(p: OldPerson) {
      if (focus.room !== null && app.plateHover === focus.room) app.plateHover = null;
      focus.room = null;
      focus.person = p;
    },
    goRoom(key: string) {
      log(`room ${key}`);
      camera.flyTo({ x: 100, y: 50, z: 1.4 });
      focus.person = null;
      app.plateHover = focus.room = key;
    },
    trackPerson(p: OldPerson, close: number) {
      log(`person ${p.uid} ${close}`);
      camera.flyTo({ x: 40, y: -30, z: Math.max(cam.z, close) }, () => [40, -30]);
      return true;
    },
    BOTH: true,
    bothOn: stage.bothOn,
    bothHover: (sx: number, sy: number) => void (cv.style.cursor = stage.floorAt(sx, sy) ? "pointer" : ""),
    floorAt: stage.floorAt,
    enterBoth: () => log("both in"),
    leaveBoth: (n?: number) => log(`both out ${n ?? ""}`),
    toggleBoth: () => log(stage.bothOn() ? "both out " : "both in"),
    FEATURES: { twist: true },
    document: { querySelector: () => win, createElement: () => ({ textContent: "" }) },
    // (the keys ask whether they were pressed in a field: never here)
    Element: class {},
    navigator: { vibrate: (ms: number) => log(`buzz ${ms}`) },
    addEventListener: win.addEventListener.bind(win),
  };
  const source = readFileSync(resolve(OLD, "input.js"), "utf8")
    .replace(/^import [^;]*;$/gm, "")
    .replace(/^export /gm, "")
    .replace("!!selId", "!!selId()");
  const made = new Function(...Object.keys(names), "selId", `${source}\nreturn { setupInput, hover };`)(...Object.values(names), stage.chosen) as {
    setupInput(): void;
    hover(sx: number, sy: number): void;
  };
  made.setupInput();
  let looked = 0;
  return {
    app,
    cam,
    camera,
    cv,
    win,
    focus,
    px: P.px,
    /** what app.js did at the end of a frame */
    look(now: number) {
      if (!app.hoverAt || now - looked <= 120) return;
      looked = now;
      made.hover(...app.hoverAt);
    },
    turnNow: () => setTurn(cam.a),
  };
}
