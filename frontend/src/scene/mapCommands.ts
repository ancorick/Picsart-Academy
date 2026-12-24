// What the map can be asked for (view/commands.ts, its half): another floor, both floors, a room, a person, the zoom.
// A change of the whole picture is made between two frames: scene/picture/FrameKeeper copies the last one, runs the
// change, and lets the copy fade out over what comes. So a command given while a change waits for its frame waits too.
import { FEATURES } from "../config/features";
import type { FloorNo, Vec2 } from "../config/types";
import { nameKey } from "../config/words";
import type { Person } from "../sim/types";
import { both, bothShown, carryGap, endBoth, enterBoth, farOf, fitNow, gapPx, leaveBoth } from "../view/both";
import { swapShift } from "../view/camera/bounds";
import { CLOSE_FOUND, findRoom, floorOfPerson, personPoint, personZoom, roomGoal, type Goal } from "../view/camera/places";
import { setTurn } from "../view/camera/projection";
import { HUD, nearestQuarter } from "../view/camera/rules";
import { isCalm } from "../view/calm";
import { provide } from "../view/commands";
import { CROSS_MS, fitOf, LEFT_MS, MARKS, marksOf } from "../view/floorChange";
import { focusedPerson, followPerson, focusRoom, unfocus } from "../view/focus";
import { buildOf, byPieces, FIRST, intro } from "../view/intro";
import { turnsFreely } from "../view/freeTurn";
import { nameOfPerson } from "../view/people";
import { bodies } from "../view/sampled";
import { sessionNow } from "../view/session";
import { adminOpen, office, setOffice, useOffice } from "../view/store";
import { frameMode } from "../view/storeys";
import { cam, camera, floorsBoxes } from "./camera/mapCamera";
import { placeNow, seenAt } from "./camera/placeNow";
import { keeper, type LeftHow } from "./picture/FrameKeeper";
import { applyMode, modeNow } from "./place";

const { env } = camera;
const KEPT_FLOOR = "office-v2-floor";
const query = (): URLSearchParams => new URLSearchParams(location.search);

// ---------------------------------------------------------------- between two frames
const CROSS: LeftHow = { ms: CROSS_MS, ease: "cubic", follow: false };
/**
 * Floor 2 over floor 1's part, and both floors with no way between them yet: one picture but for small things (the flight
 * between the floors), so the frame left goes with the camera and soon. PART: they begin to part slowly,
 * the frame is gone before that is seen; MEET: they stand already.
 */
const PART: LeftHow = { ms: 180, ease: "smooth", follow: true },
  MEET: LeftHow = { ms: 300, ease: "smooth", follow: true };
let waiting = 0;
const after: (() => void)[] = [];

/** Runs `swap` once the frame on the screen is kept; at once where nothing is to fade: less motion, the loading card. */
function change(swap: () => void, how: LeftHow): void {
  const run = (): void => {
    swap();
    placeNow();
  };
  if (!FEATURES.floorFade || isCalm() || office().boot === "on") return run();
  waiting++;
  keeper.change(() => {
    waiting--;
    run();
    while (!waiting && after.length) after.shift()!();
  }, how);
}
/** After the changes asked for already. */
function then(fn: () => void): void {
  if (waiting) after.push(fn);
  else fn();
}
/** The scene follows what the store and view/both.ts say now. */
export function syncMode(): void {
  const shown = office().floor,
    mode = frameMode(shown, bothShown(both));
  applyMode(mode, shown);
}

// ---------------------------------------------------------------- the floor shown
/** where the first floor is on the screen now, seen by itself or under the second */
function marks(out: Float64Array): Float64Array {
  setTurn(env.turn, cam.a, env.centre);
  return marksOf((i, j, p) => {
    seenAt(1, i, j, 0, p);
    camera.toScreen(p[0], p[1], p);
  }, out);
}
const marksWere = new Float64Array(MARKS * 2),
  marksAre = new Float64Array(MARKS * 2);

function keepFloor(n: FloorNo): void {
  try {
    localStorage.setItem(KEPT_FLOOR, String(n));
  } catch {
    /* not kept */
  }
}
/** Floor n alone, fitted; what of floor 1 both pictures show stays where it was and the camera glides from there. */
function showFloor(n: FloorNo, built: boolean): void {
  const changing = n !== office().floor;
  endBoth(both);
  syncMode();
  if (changing) marks(marksWere);
  setOffice({ floor: n, both: false, tip: null });
  syncMode();
  cam.a = cam.aTo = env.free ? cam.aTo : nearestQuarter(cam.aTo);
  camera.fitView(true);
  if (changing && built) {
    const fit = fitOf(marksWere, marks(marksAre));
    if (fit) camera.flyFrom(fit);
    intro.start(buildOf(n));
  }
  keepFloor(n);
}
/** One floor, n, and then what is to be done on it, with nothing seen between the two. */
function onFloor(n: FloorNo, fn: () => void): void {
  const parted = bothShown(both);
  if (n === office().floor) {
    if (!parted) return fn();
    return change(() => {
      endedBoth();
      fn();
    }, CROSS);
  }
  const built = byPieces("floorBuild", query(), isCalm());
  // (a frame with both floors in it is no picture of the one left: it fades where it is)
  change(
    () => {
      showFloor(n, built);
      fn();
    },
    built ? { ms: LEFT_MS, ease: "smooth", follow: !parted } : CROSS,
  );
}
/** The other floor becomes the shown one, the picture staying as it is; whatever the camera is doing goes on. */
const shift: Vec2 = [0, 0];
function swapShown(n: FloorNo, lift: number): void {
  const to = sessionNow()?.floors[n].centre;
  if (!to || n === office().floor) return;
  setTurn(env.turn, cam.a, env.centre);
  swapShift(env.turn, n, to, lift, shift);
  setOffice({ floor: n });
  camera.shift(shift[0], shift[1]);
}

// ---------------------------------------------------------------- both floors
const fullNow = (): number => floorsBoxes(null)?.full ?? 0;
function farNow(): number {
  const home = camera.homeZ(), // (and the turn stands)
    b2 = floorsBoxes(null)?.b2;
  return b2 ? farOf(env.H, cam.z, home, b2[3]! - b2[1]!) : 0;
}
function endedBoth(): void {
  endBoth(both);
  setOffice({ both: false });
  syncMode();
}
function toBoth(): void {
  if (!FEATURES.both || both.on || !sessionNow() || adminOpen(office())) return;
  unfocus();
  const shown = office().floor,
    calm = isCalm();
  const enter = (): void => {
    const lift = gapPx(both, fullNow()),
      fit = fitNow(both);
    enterBoth(both, shown, shown === 1 ? farNow() : 0, calm);
    carryGap(both, lift, fullNow(), fit);
    setOffice({ both: true, tip: null, openRoom: null });
    syncMode();
    camera.fitView(calm);
  };
  // (from floor 2 the first was only its part seen through the void: the rest comes on the way, view/both.ts goneBy)
  if (shown === 2 && both.e <= 0) change(enter, PART);
  else enter();
}
function fromBoth(n?: FloorNo): void {
  if (!both.on) return;
  const calm = isCalm(),
    full = fullNow(),
    lift = gapPx(both, full),
    fit = fitNow(both),
    to = leaveBoth(both, calm, n);
  if (to !== office().floor) {
    swapShown(to, lift);
    keepFloor(to);
  }
  // (the way back is the floor it goes to: the second comes down on to the first, or rises away from over it)
  if (to === 1) both.far = farNow();
  carryGap(both, lift, full, fit);
  setOffice({ both: false });
  syncMode();
  camera.fitView(calm);
}
/**
 * The floors have come together (view/both.ts tickBoth, asked by FrameDriver). The first is stretched under the second and
 * its rest gone by now; the little that differs still (MEET) fades.
 */
export function cameTogether(): void {
  if (both.from === 2) change(syncMode, MEET);
  else syncMode();
}

// ---------------------------------------------------------------- a room, a person
const goal: Goal = { x: 0, y: 0, z: 1 };
function goRoom(name: string, floor?: FloorNo): string | null {
  const session = sessionNow();
  if (!session) return null;
  const look = () => findRoom(session.floors, floor ?? office().floor, name),
    known = look();
  if (!known) return null;
  then(() => {
    const room = look() ?? known;
    onFloor(room.floor, () => {
      if (!roomGoal(camera, session.floors[room.floor].rooms, room.name, goal)) return;
      camera.flyTo(goal.x, goal.y, goal.z);
      focusRoom(room.name, room.floor);
      setOffice({ openRoom: room.name });
    });
  });
  return known.name;
}

let tracked: Person | null = null;
const bodyOf = (p: Person) => bodies[p.uid] ?? p.now;
function follow(p: Person, close = CLOSE_FOUND): boolean {
  if (!sessionNow() || !floorOfPerson(p, p.now)) return false;
  const point = (out: Vec2): boolean => {
    const body = bodyOf(p);
    if (!floorOfPerson(p, body)) return false;
    personPoint(env.turn, office().floor, body, out);
    return true;
  };
  then(() => {
    const n = floorOfPerson(p, p.now);
    if (!n) return;
    onFloor(n, () => {
      const at: Vec2 = [0, 0];
      setTurn(env.turn, cam.a, env.centre);
      if (!point(at)) return;
      camera.flyTo(at[0], at[1], personZoom(cam.z, close), point);
      followPerson(p);
      tracked = p;
    });
  });
  return true;
}
/**
 * The other floor becomes the shown one, and they and the steps under them stay where they are on the screen: under floor
 * 2 the first is stretched, by the building's own place (swapShown) they would be 1.6 tiles off at once.
 */
const wasAt: Vec2 = [0, 0],
  isAt: Vec2 = [0, 0];
function swapUnder(p: Person, n: FloorNo): void {
  setTurn(env.turn, cam.a, env.centre);
  personPoint(env.turn, office().floor, bodyOf(p), wasAt);
  setOffice({ floor: n });
  setTurn(env.turn, cam.a, env.centre);
  personPoint(env.turn, n, bodyOf(p), isAt);
  camera.shift(isAt[0] - wasAt[0], isAt[1] - wasAt[1]);
}
/** Once a frame: whoever the camera goes with has taken the stairs, so the other floor is shown, and it goes on with them. */
export function keepWithTracked(): void {
  if (!tracked) return;
  if (!camera.tracking || focusedPerson() !== tracked) {
    tracked = null;
    return;
  }
  const n = floorOfPerson(tracked, bodyOf(tracked));
  if (!n || n === office().floor || waiting || bothShown(both)) return;
  const who = tracked;
  change(() => {
    // (another floor may have been asked for before the frame was over)
    if (n === office().floor) return;
    swapUnder(who, n);
    syncMode();
    setOffice({ tip: null });
    keepFloor(n);
  }, CROSS);
}
function goPerson(name: string): string | null {
  const sim = sessionNow()?.sim;
  if (!sim) return null;
  const key = nameKey(name),
    shown = office().floor,
    named = (p: Person): boolean => !p.gone && nameKey(nameOfPerson(p)) === key;
  const p =
    key === ""
      ? undefined
      : (sim.floors[shown].robots.find(named) ?? sim.floors[shown === 1 ? 2 : 1].robots.find(named) ?? sim.flyers.find(named));
  if (!p || !follow(p)) return null;
  then(() => setOffice({ openRoom: null }));
  return nameOfPerson(p);
}

// ---------------------------------------------------------------- given to the page
/** Gives the map's half of the commands; the function given back takes it away. */
export function provideMap(): () => void {
  syncMode();
  // (the switch is off, or the admin is out: the map stands by quarters again)
  const straight = useOffice.subscribe((s, was) => {
    if (turnsFreely(was) && !turnsFreely(s)) camera.straighten();
  });
  const back = provide({
    setFloor: (n) =>
      then(() => {
        // (asked here and not by the keys and the buttons: another floor pressed just before is shown by now)
        if (n !== office().floor) onFloor(n, () => {});
      }),
    leaveBoth: (n) => then(() => fromBoth(n)),
    endBoth: () => then(() => bothShown(both) && change(endedBoth, CROSS)),
    showBoth: (on) => then(() => (on ?? !both.on ? toBoth() : fromBoth())),
    turn: (k) => camera.turn(k),
    zoom: (by) => camera.zoomAt(by, env.W / 2, (env.H - Math.max(HUD, camera.covered)) / 2),
    fit: () => camera.fitView(),
    letGo: () => then(unfocus),
    goRoom,
    goPerson,
    followPerson: follow,
    forget(p) {
      if (focusedPerson() === p) unfocus();
    },
    lookAt: (X, Y) => camera.lookAt(X, Y),
    cover(px) {
      camera.cover(px);
      if (office().covered !== px) setOffice({ covered: px });
    },
    reveal() {
      if (byPieces("intro", query(), isCalm())) intro.start(FIRST);
    },
  });
  return () => {
    straight();
    back();
  };
}
export const modeSettled = (): boolean => !waiting && modeNow() === frameMode(office().floor, bothShown(both));
