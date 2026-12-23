// The shell over a map that is not there: what a button asks of the map is written into the store, so the panels can be
// looked at and pressed before the scene works. ?nogl, ?lost: the card that says so. window.__shell: the store, by hand.
import "../src/pages/admin/page"; // (first: the service is known before any module asks for it)
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { startLessons } from "../src/app/lessons";
import { startMinute } from "../src/app/minute";
import { buildFloor } from "../src/office/floor";
import { SimClock } from "../src/sim/clock";
import { createOfficeSim } from "../src/sim/office";
import { Shell } from "../src/ui/Shell";
import { commands, provide } from "../src/view/commands";
import { loading } from "../src/view/loading";
import { startProfile } from "../src/view/profile";
import { startQuality } from "../src/view/quality";
import { emitFrame, screen, tipAt } from "../src/view/screen";
import { startSession } from "../src/view/session";
import { office, setOffice } from "../src/view/store";

const asked = new URLSearchParams(location.search),
  said: string[] = [];
startQuality();
const floors = { 1: buildFloor(1), 2: buildFloor(2) },
  sim = createOfficeSim({ floors, seed: 1, wearAll: null, times: 1 }),
  clock = new SimClock(sim);
startSession({ sim, floors, clock });
setOffice({ nogl: asked.has("nogl") ? "none" : asked.has("lost") ? "lost" : null });
startProfile();
startMinute();
startLessons();
const say = (what: string): void => void said.push(what);
provide({
  setFloor: (floor) => (say(`floor ${floor}`), setOffice({ floor })),
  leaveBoth: (n) => (say("leave"), setOffice((s) => ({ both: false, floor: n ?? s.floor }))),
  showBoth: () => (say("both"), setOffice({ both: true })),
  endBoth: () => setOffice({ both: false }),
  turn: (k) => say(`turn ${k}`),
  zoom: (by) => say(`zoom ${by.toFixed(2)}`),
  fit: () => say("fit"),
  letGo: () => say("let go"),
  reveal: () => say("reveal"),
  cover: (covered) => (say(`cover ${Math.round(covered)}`), setOffice({ covered })),
});
loading.asked = loading.done = 1;
const frame = (now: number): void => {
  requestAnimationFrame(frame);
  loading.frames++;
  clock.advance(1 / 60);
  screen.W = innerWidth;
  screen.H = innerHeight;
  screen.hud = Math.max(76, office().covered);
  screen.version++;
  emitFrame(now, 1 / 60);
};
requestAnimationFrame(frame);
// (a press on the empty map, as the scene's input tells of it)
document.addEventListener("click", (e) => {
  if (e.target instanceof Element && e.target.closest("#map")) commands.tapBeside(false);
});
Object.assign(window, { __shell: { office, setOffice, said, tipAt, commands } });

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <StrictMode>
      <div id="map" />
      <Shell />
    </StrictMode>,
  );
