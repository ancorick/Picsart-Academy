// The page's start, before React: the address read once, the building made, its life begun, what the visitor's browser
// keeps put into the store. After it everything is asked of view/session.ts and view/store.ts.
import { FLOORS, type FloorNo } from "../config/types";
import { buildFloor } from "../office/floor";
import { SimClock, STEP_MS } from "../sim/clock";
import { createOfficeSim } from "../sim/office";
import type { OfficeSim } from "../sim/types";
import { freeTurnKept } from "../view/freeTurn";
import { intro } from "../view/intro";
import { lifeLog } from "../view/lifeLog";
import { startProfile } from "../view/profile";
import { startQuality } from "../view/quality";
import { onFrame } from "../view/screen";
import { startSession, type Session } from "../view/session";
import { office, setOffice } from "../view/store";
import { hasWebgl2 } from "../view/webgl";
import { askScene } from "./App";
import { startAppMode } from "./appmode";
import { readAsked, seedOf, type Asked } from "./features";
import { startLessons } from "./lessons";
import { startLive } from "./live";
import { startMinute } from "./minute";
import { startSignedIn } from "./signedIn";
import { scatter } from "./stressRun";

const kept = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null; // (the storage is shut to us)
  }
};
const PHONE = "(max-width: 600px)";

export interface Started {
  readonly asked: Asked;
  /** there is WebGL 2: the map is drawn */
  readonly map: boolean;
}
export function start(): Started {
  const asked = readAsked(location.search),
    map = hasWebgl2();
  // (on its way while the floors are made here)
  if (map) askScene();
  startAppMode();
  startQuality();
  startMinute();
  setOffice({
    floor: kept("office-v2-floor") === "2" ? 2 : 1,
    // (a phone: folded at first, the map first)
    lessons: kept("office-now-open") !== "0" && !matchMedia(PHONE).matches,
    nogl: map ? null : "none",
    freeTurn: freeTurnKept(),
  });
  const session = building(asked);
  startSession(session);
  lifeLog.follow(session.sim);
  startProfile();
  if (asked.times > 1) scatter(session.sim);
  startLessons();
  startLive();
  startSignedIn();
  if (map) whenSeen(session.sim);
  else liveUnseen(session);
  if (asked.test || asked.perf) void import("./testHook").then((m) => m.startHook(map));
  return { asked, map };
}

function building(asked: Asked): Session {
  const floors = Object.fromEntries(FLOORS.map((n) => [n, buildFloor(n)])) as Record<FloorNo, ReturnType<typeof buildFloor>>,
    sim = createOfficeSim({ floors, seed: seedOf(asked), wearAll: asked.wearAll, times: asked.times });
  return { sim, clock: new SimClock(sim), floors };
}

/**
 * From when people are looked at nobody is put anywhere any more: they walk. That is when the card has gone and, with the
 * first moments shown, when the people come in them.
 */
function whenSeen(sim: OfficeSim): void {
  const stop = onFrame(() => {
    if (office().boot === "on" || intro.nobodyYet()) return;
    sim.seen();
    stop();
  });
}
/** No map to step it (scene/FrameDriver): the logs, the search and the lessons still have a life to tell of. */
function liveUnseen({ sim, clock }: Session): void {
  sim.seen();
  let last = performance.now();
  setInterval(() => {
    const now = performance.now();
    clock.advance((now - last) / 1000);
    last = now;
  }, STEP_MS);
}
