// A page to try src/scene/effects by itself: the snow, the small scenes, the waves, things coming in. A made-up office:
// the plan's rooms as flat plates. In the address:
//   floor=1|2, both=1, z, a (quarters of a turn), i, j (the middle of the screen, tiles), snow=1
//   t=60 the shaders' clock stands at so many seconds; intro=1200 the intro's clock stands at so many ms
//   bare=1 no plates, back= the colour behind; how=up|down the intro of a floor change; people=1 two talking and a teacher writing, in the middle; real=1 the real building (office/floor.ts)
import "../src/app/plainColours";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo } from "react";
import { createRoot } from "react-dom/client";
import { BoxGeometry, Group, Mesh, MeshBasicMaterial, OrthographicCamera } from "three";
import { M, rgbOf, type FloorNo } from "../src/config/types";
import { PLANS } from "../src/config/plan";
import { buildFloor } from "../src/office/floor";
import { buildRooms } from "../src/office/rooms";
import { FLOOR2_AT, HEIGHT_SCALE } from "../src/office/storeys";
import type { FloorModel } from "../src/office/types";
import { POSE, type OfficeSim, type Person, type SimFloor } from "../src/sim/types";
import { SimClock } from "../src/sim/clock";
import { gapFull } from "../src/view/both";
import { ELEVATION, WORLD_ZOOM } from "../src/view/camera/projection";
import { DOWN, FIRST, intro, UP } from "../src/view/intro";
import { sampleBodies } from "../src/view/sampled";
import { screen } from "../src/view/screen";
import { startSession, theOffice } from "../src/view/session";
import { setOffice } from "../src/view/store";
import { frameMode } from "../src/view/storeys";
import { SmallScenes } from "../src/scene/effects/SmallScenes";
import { Snow } from "../src/scene/effects/Snow";
import { startWave, Waves } from "../src/scene/effects/Waves";
import { writeIntro } from "../src/scene/effects/introUniforms";
import { Ground } from "../src/scene/ground/Ground";
import { applyMode, setGap, storeyGroups } from "../src/scene/place";
import { Solids } from "../src/scene/solids/Solids";
import { SHARED, SUN_DIR } from "../src/scene/shared";

const q = new URLSearchParams(location.search),
  num = (k: string, or: number): number => (q.has(k) ? Number(q.get(k)) : or),
  floor: FloorNo = num("floor", 1) === 2 ? 2 : 1,
  both = q.has("both"),
  real = q.has("real");

function plain(n: FloorNo): FloorModel {
  const { rooms, byId } = buildRooms(PLANS[n]),
    xs = rooms.flatMap((r) => [r.i0, r.i0 + r.w]),
    ys = rooms.flatMap((r) => [r.j0, r.j0 + r.d]),
    b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as const;
  return {
    n, rooms, byId, objects: [], seats: [], spots: [], places: [], benches: [], bySofa: null, walls: [], things: [], flats: [], laptops: [], leaves: [],
    steam: n === 1 ? [[30.295, 4.95, 1.15, 1], [30.275, 3.96, 1.09, 2]].map(([x, y, z, seed]) => ({ at: [x! * M, y! * M, z! * M], h: 0.42 * M, seed: seed! })) : [],
    closed: [], signs: [], plates: [], bounds: [...b], centre: [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], heightAt: () => 0,
  };
}
const floors = real ? { 1: buildFloor(1), 2: buildFloor(2) } : { 1: plain(1), 2: plain(2) },
  middle = floors[floor].centre,
  at = [num("i", middle[0]), num("j", middle[1])] as const;

function person(uid: number, id: string, i: number, j: number, more: Partial<Person> = {}): Person {
  const body = () => ({ floor, i, j, z: 0, s: 0, way: 0, gone: 0, pose: POSE.stand });
  return {
    uid, id, born: floor, no: uid, person: id, color: "", wear: [], teacher: false, worker: false, me: false, of: floor, base: 0, realName: null, staff: null,
    post: null, was: body(), now: body(), room: "", place: null, sitAt: null, bench: -1, moving: false, path: new Float64Array(0), pathN: 0, pathAt: 0, pathRev: 0,
    speed: 1, why: "", wait: 0, cup: false, lesson: null, lessonId: "", lessonTeacher: false, absent: false, gone: false, leaving: false, trip: false,
    called: false, turnBack: false, fresh: false, ...more,
  };
}
const people = q.has("people")
  ? [
      person(0, q.get("one") ?? "a", at[0], at[1]),
      person(1, "b", at[0] + 1.2, at[1] - 1.2),
      person(2, q.get("teacher") ?? "t", at[0] + 3, at[1] + 3, { lesson: "x", lessonTeacher: true, color: q.get("ink") ?? "#d9480f" }),
    ]
  : [];
const simFloor = (n: FloorNo): SimFloor => ({ n, L: floors[n], robots: n === floor ? people : [], live: new Map(), roomAt: () => null });
const nothing = (): void => {};
const sim: OfficeSim = {
  time: 0, people, floors: { 1: simFloor(1), 2: simFloor(2) }, flyers: [], version: 0, step: nothing, seen: nothing, setFloor: nothing, setLessons: nothing,
  setTeachers: nothing, setStaff: nothing, me: () => null, putMe: () => people[0]!, dressMe: nothing, removeMe: nothing, onEvent: () => nothing,
};
startSession({ sim, clock: new SimClock(sim), floors });
setOffice({ floor, both, schedule: [], boot: "gone" });
sampleBodies(sim, 1);
applyMode(frameMode(floor, both), floor);

/** Each room a plate, .1 thick, in its colour. */
function plates(n: FloorNo): Group {
  const g = new Group();
  for (const r of floors[n].rooms) {
    const [R, G, B] = rgbOf(r.color),
      m = new Mesh(new BoxGeometry(r.w - 0.1, 0.1, r.d - 0.1), new MeshBasicMaterial());
    m.material.color.setRGB(0.75 + (0.25 * R) / 255, 0.75 + (0.25 * G) / 255, 0.75 + (0.25 * B) / 255);
    m.position.set(r.i0 + r.w / 2, -0.05, r.j0 + r.d / 2);
    g.add(m);
  }
  return g;
}

/** the clock when it stands: moved from outside (__stand.t) to look at a wave step by step */
const stand = { t: num("t", 0) };
/** What FrameDriver will do: the camera as the old one stands, and the shared numbers. */
function Driver() {
  const camera = useThree((s) => s.camera),
    size = useThree((s) => s.size),
    dpr = useThree((s) => s.viewport.dpr);
  useFrame((_, dt) => {
    const a = (num("a", 0) * Math.PI) / 2,
      c = Math.cos(a),
      s = Math.sin(a),
      z = num("z", 1);
    screen.z = z;
    screen.gap = both ? gapFull(corners(1), corners(2), c, s) : 0;
    setGap(screen.gap);
    const x = at[0] + (floor === 2 ? FLOOR2_AT[0] : 0),
      zz = at[1] + (floor === 2 ? FLOOR2_AT[1] : 0),
      y = floor === 2 ? storeyGroups[2].position.y * HEIGHT_SCALE : 0,
      flat = Math.cos(ELEVATION) * 200;
    camera.position.set(x + ((c + s) / Math.SQRT2) * flat, y + Math.sin(ELEVATION) * 200, zz + ((c - s) / Math.SQRT2) * flat);
    camera.lookAt(x, y, zz);
    if (camera instanceof OrthographicCamera) {
      camera.zoom = WORLD_ZOOM * z;
      camera.near = 1;
      camera.far = 500;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
    SHARED.uTurn.value.set(c, s);
    SHARED.uTurnV.value.set(c + s, c - s);
    SHARED.uRight.value.set((c - s) / Math.SQRT2, 0, -(c + s) / Math.SQRT2);
    SHARED.uPx.value = 1 / (WORLD_ZOOM * z);
    SHARED.uCamPx.value = 1 / (z * dpr);
    SHARED.uSun.value = num("sun", 1);
    SHARED.uTime.value = q.has("t") ? stand.t : SHARED.uTime.value + dt;
    if (!q.has("intro")) intro.tick(dt * 1000);
    writeIntro(q.has("intro") ? num("intro", 0) : intro.clock, q.get("how") === "up" ? UP : q.get("how") === "down" ? DOWN : FIRST, floor);
  }, -100);
  void size;
  return null;
}
function corners(n: FloorNo): Float64Array {
  const [x0, y0, x1, y1] = floors[n].bounds,
    [dx, dy] = n === 2 ? FLOOR2_AT : [0, 0];
  return Float64Array.of(x0 + dx, y0 + dy, x1 + dx, y0 + dy, x1 + dx, y1 + dy, x0 + dx, y1 + dy);
}

function Page() {
  useMemo(() => {
    if (real || q.has("bare")) return;
    storeyGroups[1].add(plates(1));
    storeyGroups[2].add(plates(2));
  }, []);
  return (
    <Canvas orthographic legacy linear flat dpr={num("dpr", devicePixelRatio)} gl={{ antialias: true }}>
      <color attach="background" args={[q.get("back") ?? "#16233b"]} />
      <Driver />
      <group scale={[1, HEIGHT_SCALE, 1]}>
        <primitive object={storeyGroups[1]} />
        <primitive object={storeyGroups[2]} />
      </group>
      {real && (
        <>
          <ambientLight intensity={0.55 * Math.PI} />
          <directionalLight intensity={0.55 * Math.PI} position={SUN_DIR} />
          <Solids />
          <Ground />
        </>
      )}
      <SmallScenes />
      <Snow />
      <Waves />
    </Canvas>
  );
}
Object.assign(globalThis, { __intro: intro, __stand: stand, __wave: (room: string) => startWave(theOffice(), floor, room) });
createRoot(document.getElementById("root")!).render(<Page />);
