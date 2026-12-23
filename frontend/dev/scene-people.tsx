// The whole map with the real people and none of the panels. In the address: floor=1|2, both, wear=, low, steps=200 (of
// life before the first look), times=5, life (they go on living), clean (people alone, no building).
// window.__people: look(quarters, i, j, z), step(n), give(list of testPeople.ts), crowd(), show(on), quality("low")
import "../src/app/plainColours";
import { createRoot } from "react-dom/client";
import { setPage } from "../src/config/backend";
import type { FloorNo } from "../src/config/types";
import { atLastStep, give, viewOf, type PersonView } from "../src/app/testPeople";
import { buildFloor } from "../src/office/floor";
import { OfficeCanvas } from "../src/scene/OfficeCanvas";
import { camera, cam } from "../src/scene/camera/mapCamera";
import { applyMode } from "../src/scene/place";
import { crowdNow } from "../src/scene/people/People";
import { SimClock } from "../src/sim/clock";
import { createOfficeSim } from "../src/sim/office";
import type { Vec2 } from "../src/config/types";
import { project, setTurn } from "../src/view/camera/projection";
import { startSession } from "../src/view/session";
import { setOffice } from "../src/view/store";
import { frameMode } from "../src/view/storeys";

setPage(window);
const q = new URLSearchParams(location.search),
  floor: FloorNo = q.get("floor") === "2" ? 2 : 1,
  floors = { 1: buildFloor(1), 2: buildFloor(2) },
  sim = createOfficeSim({ floors, seed: 20261215, times: Number(q.get("times") ?? 1), wearAll: q.has("wear") ? q.get("wear")!.split(",").filter(Boolean) : null }),
  clock = new SimClock(sim),
  at: Vec2 = [0, 0];
for (let k = Number(q.get("steps") ?? 200); k > 0; k--) sim.step();
sim.seen();
clock.speed = q.has("life") ? 1 : 0;
startSession({ sim, clock, floors });
setOffice({ floor, both: q.has("both"), quality: q.has("low") ? "low" : "high", boot: "gone", minute: Number(q.get("minute") ?? 720) });

const tools = {
  sim, clock, floors, cam,
  crowd: crowdNow,
  look(quarters: number, i: number, j: number, z: number): number {
    camera.stop();
    cam.a = cam.aTo = (quarters * Math.PI) / 2;
    setTurn(camera.env.turn, cam.a, camera.env.centre);
    project(camera.env.turn, i, j, 0, at);
    [cam.x, cam.y] = at;
    cam.z = z;
    return 1;
  },
  step(n: number): number {
    while (n-- > 0) sim.step();
    atLastStep(sim.people);
    return 1;
  },
  give: (list: readonly PersonView[]) => give(sim, list),
  floor(n: FloorNo): number {
    setOffice({ floor: n });
    applyMode(frameMode(n, false), n);
    return 1;
  },
  show(on: boolean): number {
    const crowd = crowdNow();
    if (crowd) crowd.group.visible = on;
    return 1;
  },
  quality(quality: "high" | "low"): number {
    setOffice({ quality });
    return 1;
  },
  both(on: boolean): number {
    setOffice({ both: on });
    applyMode(frameMode(floor, on), floor);
    return 1;
  },
  views: () => sim.people.map((p) => viewOf(p, floors[p.of])),
};
declare global {
  interface Window { __people: typeof tools }
}
window.__people = tools;
createRoot(document.getElementById("root")!).render(<OfficeCanvas />);
