// The hand and the keyboard on the map beside the old site's input.js, by the same events: the camera, who is looked at,
// the label, the open card, the cursor and what is asked of the rest of the page.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { FloorNo, Vec2 } from "../../config/types";
import { defaultItems } from "../../config/plan/items";
import { buildFloor } from "../../office/floor";
import { itemHeight } from "../../office/items";
import type { SimClock } from "../../sim/clock";
import { POSE, type OfficeSim, type Person, type Pose } from "../../sim/types";
import { both, endBoth } from "../../view/both";
import { bothBoxes, makeBothBoxes } from "../../view/camera/bounds";
import { makeTurn, nearness, setTurn } from "../../view/camera/projection";
import { cardSlots } from "../../view/cards";
import { provide } from "../../view/commands";
import { editor } from "../../view/editor";
import { focus, focusCamera, focusedPerson, focusedRoom, followPerson, focusRoom, tick, unfocus } from "../../view/focus";
import { tapHops } from "../../view/lessonWaves";
import { bodies } from "../../view/sampled";
import { emitFrame } from "../../view/screen";
import { startSession } from "../../view/session";
import { adminOpen, office, setOffice } from "../../view/store";
import { cam, camera, hullsOf } from "../camera/mapCamera";
import { addHit, clearHits } from "../labels/hits";
import { attachInput } from "./acts";
import { pointer } from "./hover";
import { FakeElement, oldIsThere, oldPage, type Ev, type XY } from "./input.testkit";
import { floorAt, itemAt, personAt } from "./pick";

const floors = { 1: buildFloor(1, defaultItems(1)), 2: buildFloor(2, defaultItems(2)) };
const model = floors[1],
  ROOMS = model.rooms.filter((r) => r.name).slice(0, 4);
const someone = (uid: number, i: number, j: number, pose: Pose, more: Partial<Person> = {}): Person => {
  bodies[uid] = { floor: 1, i, j, z: pose === POSE.sit ? 0.5 : 0, s: 0, way: 0, gone: 0, pose };
  return {
    uid, person: `p${uid}`, color: "#abcdef", worker: false, me: false, staff: null,
    room: ROOMS[uid % ROOMS.length]!.id, lesson: null, lessonTeacher: false, moving: false, gone: false, now: bodies[uid], ...more,
  } as Person;
};
const PEOPLE = [
  someone(0, 12, 9, POSE.stand),
  someone(1, 12.6, 9.4, POSE.sit, { lessonTeacher: true, person: "Ани" }),
  someone(2, 20, 12, POSE.walk, { moving: true, worker: true, person: "Клинер" }),
  someone(3, 30, 8, POSE.stand, { staff: { id: "s", name: "Нарек", role: "Админ" } as Person["staff"] }),
  someone(4, 25, 20, POSE.sofa, { lesson: "L", me: true }),
  someone(5, 26, 10, POSE.out),
];
let now = 5000;
let log: string[] = [];
const W = 1200,
  H = 800;

/** both sites as one page has them */
const page = { narrow: false, lessons: false, edTakes: false, edChosen: false };
const drop = [vi.spyOn(performance, "now").mockImplementation(() => now)];
const el = new FakeElement(),
  win = new FakeElement();
let detach = (): void => {};
beforeAll(() => {
  vi.stubGlobal("window", win);
  vi.stubGlobal("navigator", { vibrate: (ms: number) => log.push(`buzz ${ms}`) });
  startSession({ sim: { people: PEOPLE, floors: {} } as unknown as OfficeSim, clock: {} as SimClock, floors });
  focusCamera(camera);
  const say = (what: string) => () => void log.push(what);
  drop.push(
    vi.spyOn(editor, "down").mockImplementation(() => (log.push("ed down"), page.edTakes)) as never,
    vi.spyOn(editor, "move").mockImplementation(say("ed move")) as never,
    vi.spyOn(editor, "up").mockImplementation(say("ed up")) as never,
    vi.spyOn(editor, "cancel").mockImplementation(say("ed up")) as never,
    vi.spyOn(editor, "hover").mockImplementation((p) => void log.push(p ? "ed hover" : "ed leave")) as never,
    vi.spyOn(editor, "cursor").mockReturnValue("crosshair") as never,
    vi.spyOn(editor, "hasSelected").mockImplementation(() => adminOpen(office()) && page.edChosen) as never,
    vi.spyOn(tapHops, "start").mockImplementation((uid) => void log.push(`hop ${uid}`)) as never,
  );
  provide({
    turn: (k) => camera.turn(k),
    zoom: (by) => camera.zoomAt(by, W / 2, (H - 76) / 2),
    fit: () => camera.fitView(),
    // (the floor shown already is the map's to leave alone: mapCommands.ts)
    setFloor: (n) => void (n !== office().floor && log.push(`setFloor ${n}`)),
    showBoth: (on) => void log.push(on ? "both in" : "both out "),
    leaveBoth: (n) => void log.push(`both out ${n ?? ""}`),
    goRoom(key) {
      log.push(`room ${key}`);
      camera.flyTo(100, 50, 1.4);
      focusRoom(key, 1);
      setOffice({ openRoom: key });
      return key;
    },
    followPerson(p, close) {
      log.push(`person ${p.uid} ${close}`);
      camera.flyTo(40, -30, Math.max(cam.z, close ?? 0), (out) => ((out[0] = 40), (out[1] = -30), true));
      followPerson(p);
      return true;
    },
    // (ui/panels.ts)
    tapBeside(had) {
      const beside = page.narrow && ((office().panel !== null && !had) || page.lessons);
      if (beside) log.push("beside");
      return beside;
    },
  });
});
afterAll(() => {
  drop.forEach((s) => s.mockRestore());
  vi.unstubAllGlobals();
});
beforeEach(() => {
  detach();
  endBoth(both);
  unfocus();
  focus.room = "";
  focus.v = 0;
  Object.assign(page, { narrow: false, lessons: false, edTakes: false, edChosen: false });
  setOffice({ panel: null, openRoom: null, tip: null, floor: 1 });
  el.style.cursor = "";
  for (const c of cardSlots) c.on = false;
  clearHits();
  now += 5000;
  log = [];
  camera.stop();
  camera.hold(false);
  camera.resize(W, H);
  cam.a = cam.aTo = 0;
  camera.fitView(true);
  detach = attachInput(el as unknown as HTMLElement);
});

type Kind = "mouse" | "touch";
const at = (type: string, id: number, kind: Kind, x: number, y: number, more: object = {}): Ev => ({
  type, pointerId: id, pointerType: kind, button: 0, shiftKey: false, clientX: x, clientY: y, preventDefault() {}, ...more,
});
const key = (type: string, code: string, k = ""): Ev => ({ type, code, key: k, repeat: false, target: null, defaultPrevented: false, preventDefault() {} });
const t = makeTurn();
/** a point of the plan on the screen */
function seen(i: number, j: number, h: number): XY {
  setTurn(t, cam.a, model.centre);
  const u = (i - t.cx) * t.c - (j - t.cy) * t.s,
    v = (i - t.cx) * t.s + (j - t.cy) * t.c;
  return [W / 2 + ((u - v) * 30 - cam.x) * cam.z, H / 2 + ((u + v) * 15 - h * 24 - cam.y) * cam.z];
}
const middleOf = (uid: number): XY => seen(bodies[uid]!.i, bodies[uid]!.j, bodies[uid]!.z + 1.2);

/** A frame of the new map: the camera, the plates and cards where they are, the look under the mouse. */
function frame(): void {
  camera.move(1 / 60);
  camera.settle(1 / 60);
  tick(1 / 60);
  clearHits();
  for (const r of ROOMS) addHit(r.name, ...plateBox(r.i0 + r.w / 2, r.j0 + r.d / 2));
  const open = office().openRoom,
    slot = cardSlots[0]!;
  slot.on = open !== null;
  if (open !== null) Object.assign(slot, { room: open, ...cardBox(open) });
  emitFrame(now, 1 / 60);
}
const plateBox = (i: number, j: number): [number, number, number, number] => {
  const [x, y] = seen(i, j, 4);
  return [x - 40, y - 12, 80, 24];
};
const cardBox = (name: string): { x: number; y: number; w: number; h: number } => {
  const r = ROOMS.find((q) => q.name === name)!,
    [x, y] = plateBox(r.i0 + r.w / 2, r.j0 + r.d / 2);
  // (beside it: over it the plate could not be pressed again)
  return { x: x + 85, y: y - 80, w: 220, h: 160 };
};

describe.runIf(oldIsThere)("beside the old input.js", () => {
  /** The same events to both, one after another; after each all that can be seen is compared. */
  async function pair() {
    const boxes = makeBothBoxes();
    const floors2 = (lift: number | null) => {
      setTurn(t, cam.a, model.centre);
      return bothBoxes(t, 1, hullsOf(1)!.own, hullsOf(2)!.own, lift, boxes);
    };
    let oldLog: string[] = [];
    const L = { byId: Object.fromEntries(model.rooms.map((r) => [r.id, { name: r.name }])) };
    const old = await oldPage({
      W, H, centre: model.centre, narrow: page.narrow,
      view(px) {
        if (both.on) {
          const { b1, b2 } = floors2(null);
          return { bb: [Math.min(b1[0]!, b2[0]!), Math.min(b1[1]!, b2[1]!), Math.max(b1[2]!, b2[2]!), Math.max(b1[3]!, b2[3]!)], whole: true };
        }
        const bb = [Infinity, Infinity, -Infinity, -Infinity],
          hull = hullsOf(1)!.own;
        for (let k = 0; k < hull.length; k += 2)
          for (const h of [0, 3.84]) {
            const [x, y] = px(hull[k]!, hull[k + 1]!, h);
            [bb[0], bb[1], bb[2], bb[3]] = [Math.min(bb[0]!, x), Math.min(bb[1]!, y), Math.max(bb[2]!, x), Math.max(bb[3]!, y)];
          }
        return { bb, whole: false };
      },
      world: { n: 1, robots: PEOPLE.map((p) => ({ ...p, hit: null, d: 0 })), L, vaseHit: null },
      adminOpen: () => adminOpen(office()),
      chosen: () => page.edChosen,
      panelOpen: () => office().panel !== null,
      lessonsBeside: () => page.lessons,
      bothOn: () => both.on,
      floorAt: (x, y) => (both.on ? floorAt(x, y) : 0),
      log: (s) => void oldLog.push(s),
      editorDown: () => page.edTakes,
    });
    const { app } = old;
    old.camera.fitView(true);
    const recent: string[] = [];
    const step = (e: Ev | "frame"): void => {
      if (e === "frame") {
        now += 16;
        old.camera.move(1 / 60);
        old.camera.settle(1 / 60);
        if (old.focus.person && !old.camera.tracking) old.focus.person = null;
        old.turnNow();
        for (const p of app.world.robots) {
          const b = bodies[p.uid]!,
            [x, y] = old.px(b.i, b.j, b.z),
            h = b.pose >= POSE.sit ? 0.84 * 80.625 : 80.625;
          p.hit = b.pose === POSE.out ? null : { x, y: y - h / 2, r: h / 2 };
          setTurn(t, cam.a, model.centre);
          p.d = nearness(t, b.i, b.j) + 0.25;
        }
        frame();
        app.plates = ROOMS.map((r) => {
          const [x, y, w, h] = plateBox(r.i0 + r.w / 2, r.j0 + r.d / 2);
          return { key: r.name, x, y, w, h };
        });
        app.cardBox = app.plateHover === null ? null : { key: app.plateHover, ...cardBox(app.plateHover) };
        old.look(now);
      } else {
        const keys = /^key|^blur/.test(e.type);
        (keys ? old.win : old.cv).give(e);
        (keys ? win : el).give(e);
      }
    };
    const check = (what: string): void => {
      const o = old.cam,
        off = Math.max(Math.abs(o.x - cam.x), Math.abs(o.y - cam.y), Math.abs(o.z - cam.z) * 1000, Math.abs(o.a - cam.a), Math.abs(o.aTo - cam.aTo));
      expect(off, what).toBeLessThan(1e-6);
      const tip = office().tip;
      expect(
        {
          log, tip: tip && [tip.title, tip.text], card: office().openRoom, room: focusedRoom(), person: focusedPerson()?.uid ?? null,
          cursor: el.style.cursor, held: el.classes.has("drag"), tracking: camera.tracking, mouse: pointer.on ? [pointer.x, pointer.y] : null,
        },
        what,
      ).toEqual({
        log: oldLog, tip: app.tip.hidden ? null : app.tip.words, card: app.plateHover, room: old.focus.room, person: old.focus.person?.uid ?? null,
        cursor: old.cv.style.cursor, held: old.cv.classes.has("drag"), tracking: old.camera.tracking, mouse: app.hoverAt,
      });
      log.length = 0;
      oldLog = [];
    };
    const go = (...all: (Ev | "frame" | number)[]): void =>
      all.forEach((e, k) => {
        if (typeof e === "number") return void (now += e);
        recent.push(typeof e === "string" ? e : `${e.type} ${String(e.pointerId ?? e.code)} @${String(e.clientX)},${String(e.clientY)}`);
        step(e);
        check(`${k}: ... ${recent.slice(-12).join(" | ")}`);
      });
    go("frame");
    return go;
  }
  const frames = (n: number): "frame"[] => Array<"frame">(n).fill("frame");
  const click = (x: number, y: number, kind: Kind = "mouse", id = 1): (Ev | number)[] => [
    at("pointermove", id, kind, x, y), at("pointerdown", id, kind, x, y), 30, at("pointerup", id, kind, x, y),
  ];

  it("a mouse: dragged, thrown, the wheel, a double click, the edge", async () => {
    const go = await pair();
    go(at("pointerdown", 1, "mouse", 500, 400));
    for (let k = 1; k <= 12; k++) go(8, at("pointermove", 1, "mouse", 500 + 14 * k, 400 - 9 * k), "frame");
    go(at("pointerup", 1, "mouse", 668, 292), ...frames(60));
    for (const dy of [-120, -120, -4, -4, 300]) go(at("wheel", 1, "mouse", 300, 600, { deltaY: dy, deltaMode: 0 }), ...frames(4));
    go(at("wheel", 1, "mouse", 300, 600, { deltaY: -3, deltaMode: 1 }), at("wheel", 1, "mouse", 300, 600, { deltaY: -30, deltaMode: 0, ctrlKey: true }), ...frames(40));
    go(at("dblclick", 1, "mouse", 700, 300), ...frames(40));
    go(at("pointerdown", 1, "mouse", 100, 400), at("pointermove", 1, "mouse", 1150, 420), "frame", at("pointermove", 1, "mouse", 2900, 430), "frame", 100, at("pointerup", 1, "mouse", 2900, 430), ...frames(60));
  });
  it("the wheel turned on out: both floors, and the same turn after is no zoom", async () => {
    const go = await pair();
    const out = at("wheel", 1, "mouse", 300, 600, { deltaY: 100, deltaMode: 0 });
    go(...frames(3), out, 100, out, 600, out, 100, out, 100, out, 50, out, 100, out, 900, out, ...frames(20));
  });
  it("clicks: a plate, its card, it again, a person, nothing; Escape with the mouse on the plate", async () => {
    const go = await pair(),
      r = ROOMS[1]!;
    const plate = (): XY => {
      const [x, y] = plateBox(r.i0 + r.w / 2, r.j0 + r.d / 2);
      return [x + 40, y + 12];
    };
    go(...click(...plate()), ...frames(70));
    expect(focusedRoom()).toBe(r.name);
    const { x, y } = cardBox(r.name);
    go(...click(x + 5, y + 5), ...frames(3), key("keydown", "Escape", "Escape"), ...frames(12));
    expect([focusedRoom(), office().openRoom]).toEqual([null, r.name]);
    go(at("pointermove", 1, "mouse", 5, 5), ...frames(9), ...click(...plate()), ...frames(70), ...click(...plate()), ...frames(30));
    expect(focusedRoom()).toBe(null);
    go(...click(...middleOf(2)), ...frames(80), ...click(3, 3), ...frames(3));
    go(at("pointermove", 1, "mouse", ...middleOf(3)), ...frames(10), at("pointerleave", 1, "mouse", 0, 0), ...frames(10));
  });
  it("a phone: taps, a panel beside, two fingers turned, one finger's zoom", async () => {
    page.narrow = true;
    const go = await pair();
    const tap = (x: number, y: number): (Ev | number)[] => click(x, y, "touch", 7).slice(1);
    go(...tap(...middleOf(4)), ...frames(50), ...tap(8, 8), ...frames(4));
    setOffice({ panel: "time" });
    go(...tap(...middleOf(3)), 400);
    setOffice({ panel: null });
    go(at("pointerdown", 2, "touch", 400, 300), at("pointerdown", 3, "touch", 600, 420));
    for (let k = 1; k <= 14; k++) {
      const a = 0.55 + k * 0.09;
      go(at("pointermove", 3, "touch", 400 + (230 + 3 * k) * Math.cos(a), 300 + 230 * Math.sin(a)), at("pointermove", 2, "touch", 400 - k, 300 + 2 * k), "frame");
    }
    go(at("pointerup", 3, "touch", 500, 500), at("pointermove", 2, "touch", 420, 380), 10, at("pointermove", 2, "touch", 460, 400), at("pointerup", 2, "touch", 460, 400), ...frames(80));
    go(400, ...tap(300, 700), 90, at("pointerdown", 9, "touch", 310, 690));
    for (let k = 1; k <= 10; k++) go(8, at("pointermove", 9, "touch", 310, 690 + 9 * k), "frame");
    go(at("pointerup", 9, "touch", 310, 780));
    // (too late, too far: a drag; just in time, just near enough: a zoom)
    for (const [ms, px] of [[289, 0], [291, 0], [60, 39.9], [60, 40.1]] as const)
      go(700, ...tap(300, 400), ms + 30, at("pointerdown", 8, "touch", 300 + px, 400), at("pointermove", 8, "touch", 300 + px, 425), 99, at("pointerup", 8, "touch", 300 + px, 425));
    go(at("dblclick", 9, "touch", 310, 780), ...frames(30), 700, at("dblclick", 9, "touch", 310, 780), ...frames(30));
  });
  it("the keys, in any layout", async () => {
    const go = await pair();
    go(key("keydown", "KeyD", "в"), ...frames(20), key("keydown", "ArrowUp", "ArrowUp"), ...frames(5), key("keyup", "KeyD", "в"), ...frames(5), key("blur", ""), ...frames(5));
    for (const [code, k] of [["KeyQ", "й"], ["KeyE", "у"], ["Equal", "="], ["NumpadSubtract", "-"], ["Minus", "_"], ["Digit2", "ե"], ["Numpad1", "1"], ["Digit0", "0"], ["KeyF", "а"], ["", "2"], ["KeyB", "и"], ["Digit3", "3"], ["Escape", "Escape"]] as const)
      go(key("keydown", code, k), ...frames(7));
    go({ ...key("keydown", "KeyE"), ctrlKey: true }, { ...key("keydown", "KeyE"), repeat: true }, { ...key("keydown", "ArrowLeft"), defaultPrevented: true }, ...frames(3));
    both.on = true;
    both.e = 1;
    for (const code of ["KeyB", "Digit1", "Digit2", "Escape", "Digit0"]) go(key("keydown", code, code), "frame");
  });
  it("both floors at once: the floor under the mouse, a click goes to it", async () => {
    const go = await pair();
    both.on = true;
    both.e = 1;
    go(...click(600, 700), ...click(600, 90), ...click(2, 2), at("dblclick", 1, "mouse", 600, 400), ...frames(3));
  });
  it("the editor: its press, the map's with Shift or the right button, a tap beside its item on a phone", async () => {
    page.narrow = true;
    const go = await pair();
    setOffice({ panel: "admin" });
    page.edTakes = true;
    go(at("pointerdown", 1, "mouse", 500, 400), at("pointermove", 1, "mouse", 540, 400), "frame", at("pointerup", 1, "mouse", 540, 400));
    for (const more of [{ shiftKey: true }, { button: 2 }])
      go(at("pointerdown", 1, "mouse", 500, 400, more), 9, at("pointermove", 1, "mouse", 560, 430), 90, at("pointerup", 1, "mouse", 560, 430), "frame");
    page.edTakes = false;
    page.edChosen = true;
    go(at("pointerdown", 5, "touch", 500, 400), at("pointerup", 5, "touch", 500, 400));
    page.edChosen = false;
    go(at("pointerdown", 5, "touch", 500, 400), at("pointerup", 5, "touch", 500, 400), at("dblclick", 5, "touch", 500, 400));
  });
  it.each([1, 2, 3, 4, 5, 6])("a hand that does anything, %i", async (seed) => {
    let s = seed * 7919;
    const r = (): number => (s = (s * 16807) % 2147483647) / 2147483647,
      any = <T,>(a: readonly T[]): T => a[Math.floor(r() * a.length)]!;
    page.narrow = seed % 2 === 0;
    const go = await pair();
    const spot = (): XY => {
      const q = r();
      if (q < 0.35) return middleOf(Math.floor(r() * 5));
      if (q > 0.7) return [r() * W, r() * H];
      const room = any(ROOMS),
        [x, y] = plateBox(room.i0 + room.w / 2, room.j0 + room.d / 2);
      return [x + 80 * r(), y + 24 * r()];
    };
    for (let k = 0; k < 400; k++) {
      const [x, y] = spot(),
        q = r();
      if (q < 0.2) go(...click(x, y));
      else if (q < 0.4) go(...click(x, y, "touch", 7).slice(1));
      else if (q < 0.55) {
        const kind = any(["mouse", "touch"] as const);
        go(at("pointerdown", 3, kind, x, y));
        for (let n = 1 + Math.floor(r() * 6), dx = r() * 40 - 20, dy = r() * 40 - 20, m = 1; m <= n; m++) go(Math.floor(r() * 25), at("pointermove", 3, kind, x + dx * m, y + dy * m), "frame");
        go(Math.floor(r() * 90), at(r() < 0.9 ? "pointerup" : "pointercancel", 3, kind, x, y));
      } else if (q < 0.7) {
        go(at("pointerdown", 4, "touch", x, y), at("pointerdown", 5, "touch", x + 90, y + 20));
        for (let n = 1 + Math.floor(r() * 9), da = r() * 0.3 - 0.15, m = 1; m <= n; m++)
          go(at("pointermove", 5, "touch", x + (90 + m * 9 * (r() - 0.3)) * Math.cos(da * m), y + 20 + 110 * Math.sin(da * m)), "frame");
        const [one, two] = r() < 0.5 ? [4, 5] : [5, 4];
        go(at("pointerup", one, "touch", x, y), at("pointermove", two, "touch", x + 9, y), 20, at("pointermove", two, "touch", x + 30, y), at("pointerup", two, "touch", x + 30, y));
      } else if (q < 0.8) go(at("wheel", 1, "mouse", x, y, { deltaY: r() * 400 - 200, deltaMode: 0, ctrlKey: r() < 0.2 }));
      else if (q < 0.86) go(at("dblclick", 1, "mouse", x, y));
      else if (q < 0.9) go(at("pointerleave", 1, "mouse", x, y));
      else go(key("keydown", any(["Escape", "KeyQ", "KeyE", "Digit0", "Digit1", "KeyF", "Digit2"]), "x"));
      go(...frames(Math.floor(r() * r() * 40)), Math.floor(r() * 300));
    }
  });
});

describe("picking", () => {
  it("of two people at one place the nearer; nobody of the other floor or outside", () => {
    expect(personAt(...middleOf(1))?.uid).toBe(1);
    expect(personAt(...middleOf(2))?.uid).toBe(2);
    expect(personAt(...middleOf(5))).toBe(null);
    bodies[2]!.floor = 2;
    expect(personAt(...middleOf(2))).toBe(null);
    bodies[2]!.floor = 1;
  });
  it("the editor's items: each is met at the middle of its top, unless something nearer stands before it", () => {
    const items = model.objects.filter((o) => o.custom && o.id && !o.flat),
      front = (o: (typeof items)[number]): number => nearness(t, o.ci, o.cj) + (o.L + o.D) / 2;
    for (const a of [0, 1, 2, 3]) {
      cam.a = cam.aTo = (a * Math.PI) / 2;
      let met = 0;
      for (const o of items) {
        const id = itemAt(...seen(o.ci, o.cj, itemHeight(o) - 0.02));
        if (id === o.id) met++;
        else expect(front(items.find((q) => q.id === id)!)).toBeGreaterThan(front(o) - (o.L + o.D) / 2);
      }
      expect(met / items.length).toBeGreaterThan(0.7);
    }
    expect(itemAt(...seen(-20, -20, 0))).toBe(null);
  });
  it("one floor of the two at a point; none when one is shown", () => {
    const n: FloorNo[] = [];
    expect(floorAt(600, 400)).toBe(0);
    both.on = true;
    both.e = 1;
    camera.fitView(true);
    for (let y = 0; y < H; y += 10) {
      const f = floorAt(W / 2, y);
      if (f && n.at(-1) !== f) n.push(f);
    }
    expect(n).toEqual([2, 1]);
  });
});

describe("an admin's free turn", () => {
  const drag = (button: number): void => {
    el.give(at("pointerdown", 1, "mouse", 600, 400, { button }));
    for (let k = 1; k <= 5; k++) el.give(at("pointermove", 1, "mouse", 600 - k * 20, 400));
    el.give(at("pointerup", 1, "mouse", 500, 400, { button }));
    for (let k = 0; k < 200; k++) emitFrame((now += 16), 0.016);
  };
  const off = (): void => setOffice({ admin: false, freeTurn: true });
  beforeEach(off);
  afterAll(off);
  it("the right button held turns the map, and it stays at that angle", () => {
    setOffice({ admin: true });
    drag(2);
    expect(cam.a).toBeCloseTo((100 * Math.PI) / 520);
    expect(cam.aTo).toBe(cam.a);
    camera.turn(1);
    expect(cam.aTo).toBeCloseTo(Math.PI / 2);
    camera.turn(-1);
    expect(cam.aTo).toBeCloseTo(0);
  });
  it("switched off, or nobody signed in: it moves the map as before", () => {
    for (const s of [{ admin: true, freeTurn: false }, { admin: false, freeTurn: true }]) {
      setOffice(s);
      drag(2);
      expect(cam.a).toBe(0);
    }
  });
  it("the left button moves the map; straightened, it goes to the nearest quarter", () => {
    setOffice({ admin: true });
    drag(0);
    expect(cam.a).toBe(0);
    cam.a = cam.aTo = 1;
    camera.straighten();
    expect(cam.aTo).toBeCloseTo(Math.PI / 2);
  });
});

it("taken off, nothing listens any more", () => {
  detach();
  expect([el.listening, win.listening]).toEqual([0, 0]);
  detach = () => {};
  const p: Vec2 = [cam.x, cam.y];
  el.give(at("pointerdown", 1, "mouse", 5, 5));
  expect([cam.x, cam.y]).toEqual(p);
});
