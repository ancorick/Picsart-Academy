// The panels about people over the real building and its life, without a map: what they ask of the camera is written down
// in window.uiPeople.asked. The schedule: ?backend=ADDRESS.
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { startLessons } from "../src/app/lessons";
import { startMinute } from "../src/app/minute";
import { setPage } from "../src/config/backend";
import type { FloorNo } from "../src/config/types";
import { nameKey } from "../src/config/words";
import { buildFloor } from "../src/office/floor";
import { SimClock, STEP_MS } from "../src/sim/clock";
import { createOfficeSim } from "../src/sim/office";
import { Hud } from "../src/ui/Hud";
import { Logs } from "../src/ui/logs/Logs";
import { NowPanel } from "../src/ui/now/NowPanel";
import { listenForPanels, providePanels } from "../src/ui/panels";
import { Search } from "../src/ui/search/Search";
import { TimeBox } from "../src/ui/TimeBox";
import { provide } from "../src/view/commands";
import { find, findables } from "../src/view/find";
import { lifeLog } from "../src/view/lifeLog";
import { panelRect } from "../src/view/screen";
import { startSession } from "../src/view/session";
import { office, setOffice } from "../src/view/store";

setPage(window);
const floors = { 1: buildFloor(1), 2: buildFloor(2) },
  sim = createOfficeSim({ floors, seed: 7 }),
  clock = new SimClock(sim),
  asked: string[] = [];
startSession({ sim, clock, floors });
lifeLog.follow(sim);
const phone = matchMedia("(max-width: 600px)").matches;
let kept: string | null = null;
try {
  kept = localStorage.getItem("office-now-open");
} catch {
  // none
}
setOffice({ lessons: kept !== "0" && !phone, boot: "gone" });
startMinute();
startLessons();
sim.seen();
setInterval(() => clock.advance(STEP_MS / 1000), STEP_MS);

const roomNamed = (name: string, floor?: FloorNo): string | null =>
  find(findables(sim), name, 50).find((o) => "room" in o.go && nameKey(o.name) === nameKey(name) && (!floor || o.go.floor === floor))?.name ?? null;
provide({
  goRoom(name, floor) {
    asked.push(`room ${name} ${floor ?? "-"}`);
    return roomNamed(name, floor);
  },
  goPerson(name) {
    asked.push(`person ${name}`);
    return find(findables(sim), name, 50).find((o) => "person" in o.go && nameKey(o.name) === nameKey(name))?.name ?? null;
  },
  followPerson(p) {
    asked.push(`follow ${p.person || p.staff?.name}`);
    return true;
  },
  setFloor: (n) => setOffice({ floor: n }),
});
providePanels();
listenForPanels();
declare global {
  interface Window {
    uiPeople: object;
  }
}
window.uiPeople = { asked, office, setOffice, sim, lifeLog, panelRect };

const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <StrictMode>
      <Hud />
      <TimeBox />
      <Search />
      <Logs />
      <NowPanel />
    </StrictMode>,
  );
