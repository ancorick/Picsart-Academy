// The plates, names and bubbles without what is under them, to be compared with the old page's own canvas of them. In the
// address: floor=1|2, map (the whole map under them), life (people live), both, steps=200 (of life before the first look).
// window.__labels: look(a, x, y, z), lessons(rooms), people(list), says(pairs), room(name), hits(), slots(), info()
import "../src/app/plainColours";
import { Canvas, useThree } from "@react-three/fiber";
import { createRoot } from "react-dom/client";
import { setPage } from "../src/config/backend";
import type { FloorNo } from "../src/config/types";
import { nameKey } from "../src/config/words";
import { atLastStep } from "../src/app/testPeople";
import { buildFloor } from "../src/office/floor";
import { camera, cam } from "../src/scene/camera/mapCamera";
import { FrameDriver } from "../src/scene/FrameDriver";
import { LabelLayer } from "../src/scene/labels/LabelLayer";
import { plateHits } from "../src/scene/labels/hits";
import { OfficeCanvas } from "../src/scene/OfficeCanvas";
import { overlay } from "../src/scene/picture/overlay";
import { Picture } from "../src/scene/picture/Picture";
import { PixelFit } from "../src/scene/PixelFit";
import { QUALITY } from "../src/scene/quality/levels";
import { SHARED } from "../src/scene/shared";
import { SimClock } from "../src/sim/clock";
import { createOfficeSim } from "../src/sim/office";
import { POSE, type Lesson } from "../src/sim/types";
import { both } from "../src/view/both";
import { cardSlots } from "../src/view/cards";
import { focus, focusBox, focusRoom, unfocus } from "../src/view/focus";
import { FIRST, intro } from "../src/view/intro";
import { lessonWaves, waveOf } from "../src/view/lessonWaves";
import { onFrame, screen } from "../src/view/screen";
import { startSession } from "../src/view/session";
import { setOffice, useOffice } from "../src/view/store";
import { hopClock } from "../src/scene/effects/clock";
import type { InstancedBufferGeometry, Mesh } from "three";

setPage(window);
const q = new URLSearchParams(location.search),
  floor: FloorNo = q.get("floor") === "2" ? 2 : 1,
  floors = { 1: buildFloor(1), 2: buildFloor(2) },
  sim = createOfficeSim({ floors, seed: 20261215 }),
  clock = new SimClock(sim);
for (let k = Number(q.get("steps") ?? 200); k > 0; k--) sim.step();
sim.seen();
clock.speed = q.has("life") ? 1 : 0;
startSession({ sim, clock, floors });
setOffice({ floor, quality: "low", boot: "gone", minute: 850 });

interface Given {
  name: string;
  color: string;
  i: number;
  j: number;
  z: number;
  no: number;
  kind: "teacher" | "staff" | "me";
}
const shownMesh = (): Mesh<InstancedBufferGeometry> => overlay.getObjectByName("labels") as Mesh<InstancedBufferGeometry>;
const tools = {
  sim, clock, floors, cam, camera, screen, both, focus, intro, setOffice,
  look(a: number, x: number, y: number, z: number): number {
    camera.stop();
    Object.assign(cam, { a, aTo: a, x, y, z });
    return 1;
  },
  lessons(list: readonly Lesson[]): number {
    sim.setLessons(new Map(list.map((l) => [l.room, l])));
    // (the lessons are dealt at the next step)
    sim.step();
    atLastStep(sim.people);
    return 1;
  },
  /** These alone on the floor, there and so. */
  people(list: readonly Given[]): number {
    const here = sim.floors[floor].robots.filter((p) => !p.me && !p.worker);
    for (const p of sim.people) p.now.pose = POSE.out;
    list.forEach((v, k) => {
      const p = here[k]!;
      Object.assign(p, { person: v.name, realName: v.name, teacher: v.kind === "teacher", lessonTeacher: false, me: v.kind === "me", color: v.color, no: v.no, moving: false, gone: false });
      p.staff = v.kind === "staff" ? { id: "s", name: v.name, role: "" } : null;
      Object.assign(p.now, { floor, i: v.i, j: v.j, z: v.z, pose: POSE.stand });
    });
    atLastStep(sim.people);
    return here.length;
  },
  says(pairs: readonly (readonly [string, string])[]): number {
    setOffice({ says: new Map(pairs.map(([n, t]) => [nameKey(n), t])) });
    return 1;
  },
  room(name: string | null): number {
    if (name) {
      focusRoom(name, floor);
      setOffice({ openRoom: name });
    } else unfocus();
    return 1;
  },
  box: (x0: number, y0: number, x1: number, y1: number) => Object.assign(focusBox, { on: true, x0, y0, x1, y1 }) && 1,
  time: (s: number) => (SHARED.uTime.value = s),
  start: () => intro.start(FIRST),
  wave(room: string): number {
    const w = waveOf(floors[floor], room, hopClock());
    if (w) lessonWaves.start(w);
    return w ? 1 : 0;
  },
  hits: () => plateHits.hits.slice(0, plateHits.count).map((h) => ({ ...h })),
  slots: () => cardSlots.map((c) => ({ ...c })),
  info: () => ({ ...screen, bb: [...screen.bb], labels: shownMesh().geometry.instanceCount }),
};
declare global {
  interface Window { __labels: typeof tools }
}
window.__labels = tools;

function Cards(): React.JSX.Element {
  const cards = useOffice((s) => s.cards);
  return <>{cards.map((c) => <div key={c} className="card" data-room={c}>{c}</div>)}</>;
}
onFrame(() => {
  for (const c of cardSlots) {
    if (!c.room) continue;
    const el = document.querySelector<HTMLElement>(`[data-room="${c.room}"]`);
    if (!el) continue;
    if (!c.w) Object.assign(c, { w: el.offsetWidth, h: el.offsetHeight });
    el.style.opacity = c.on ? String(c.e) : "0";
    el.style.transform = `translate(${c.x}px, ${c.y}px)`;
  }
});
function Clear(): null {
  useThree((s) => s.gl).setClearColor(0x808890, 1);
  return null;
}
function Alone(): React.JSX.Element {
  return (
    <Canvas id="map" style={{ position: "fixed", inset: 0 }} legacy linear flat orthographic camera={{ manual: true } as never} dpr={[1, 3]}>
      <Clear />
      <FrameDriver />
      <LabelLayer />
      <Picture profile={QUALITY.low} restores={0} />
      <PixelFit />
    </Canvas>
  );
}
createRoot(document.getElementById("root")!).render(
  <>
    {q.has("map") ? <OfficeCanvas /> : <Alone />}
    <Cards />
  </>,
);
