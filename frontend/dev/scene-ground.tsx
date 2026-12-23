// The ground alone, at a camera given by hand: window.__set({ floor, a, x, y, z, minute, mode, clock, how, boxes, low }).
// x, y, z, a are the old map's __office.cam. To be laid beside the old map's own #map-ground.
import "../src/app/plainColours";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useMemo } from "react";
import { createRoot } from "react-dom/client";
import { BasicShadowMap, Color, DirectionalLight, type OrthographicCamera } from "three";
import { setPage } from "../src/config/backend";
import { lightAt } from "../src/config/light";
import type { FloorNo } from "../src/config/types";
import { buildFloor } from "../src/office/floor";
import { FLOOR2_AT, HEIGHT_SCALE, STOREY } from "../src/office/storeys";
import type { FloorModel, Flat } from "../src/office/types";
import { writeIntro } from "../src/scene/effects/introUniforms";
import { putThings } from "../src/scene/effects/things";
import { Ground } from "../src/scene/ground/Ground";
import { SKY } from "../src/scene/ground/rimMaterial";
import { applyMode, setGap, storeyGroups } from "../src/scene/place";
import { SHARED } from "../src/scene/shared";
import { groundAt, makeTurn, setTurn, WORLD_ZOOM } from "../src/view/camera/projection";
import { startSession, type Session } from "../src/view/session";
import { setOffice } from "../src/view/store";
import type { FrameMode } from "../src/view/storeys";

setPage(window);
const rugs: Flat[] = [
  { rect: [30 - 2.24, 22 - 2.24, 30 + 2.24, 22 + 2.24], c: [0, 0, 0], a: 1, room: null, rug: "round", itemId: "a" },
  { rect: [36 - 0.6, 20 - 0.6, 36 + 0.6, 20 + 0.6], c: [0, 0, 0], a: 1, room: null, rug: "square", itemId: "b" },
];
const floorOf = (n: FloorNo): FloorModel => {
  const f = buildFloor(n);
  return location.search.includes("rugs") && n === 1 ? { ...f, flats: [...f.flats, ...rugs] } : f;
};
const floors = { 1: floorOf(1), 2: floorOf(2) };
startSession({ floors } as Partial<Session> as Session);
for (const n of [1, 2] as const) putThings(n, [{ x: 0, y: 0, z: 0, grow: 0, inPart: false, hops: false }], floors[n]);

const S = { floor: 1 as FloorNo, a: 0, x: 0, y: 0, z: 0.6, minute: 720, mode: "one" as FrameMode, gap: 0, clock: -1, lower: true, stand: false, boxes: false, low: false };
declare global {
  interface Window { __set(s: Partial<typeof S>): number }
}
window.__set = (s) => {
  Object.assign(S, s);
  setOffice({ quality: S.low ? "low" : "high" });
  applyMode(S.mode, S.floor);
  return 1;
};
window.__set({});
const turn = makeTurn(), at: [number, number] = [0, 0], LIGHT = [-0.0968, 0.9064, -0.4112] as const;

function Rig(): null {
  const { camera, gl, scene, size } = useThree();
  const sun = useMemo(() => {
    const l = new DirectionalLight(0xffffff, 1);
    l.castShadow = true;
    l.shadow.mapSize.set(4096, 4096);
    Object.assign(l.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 200 });
    l.position.set(25 + LIGHT[0] * 100, LIGHT[1] * 100, 18 + LIGHT[2] * 100);
    l.target.position.set(25, 0, 18);
    scene.add(l, l.target);
    return l;
  }, [scene]);
  useFrame(() => {
    const cam = camera as OrthographicCamera, up = S.floor === 2 ? 1 : 0;
    sun.visible = S.boxes;
    setGap(S.gap);
    setTurn(turn, S.a, floors[S.floor].centre);
    groundAt(turn, S.x, S.y, 0, at);
    const x = at[0] + up * FLOOR2_AT[0], y = up * (STOREY + S.gap) * HEIGHT_SCALE, z = at[1] + up * FLOOR2_AT[1], c = turn.c, s = turn.s;
    const flat = 200 * Math.cos(Math.PI / 6) * Math.SQRT1_2;
    cam.position.set(x + flat * (c + s), y + 100, z + flat * (c - s));
    cam.lookAt(x, y, z);
    cam.zoom = S.z * WORLD_ZOOM;
    cam.near = 1;
    cam.far = 400;
    cam.updateProjectionMatrix();
    SHARED.uTurn.value.set(c, s);
    SHARED.uTurnV.value.set(c + s, c - s);
    SHARED.uRight.value.set((c - s) * Math.SQRT1_2, 0, -(c + s) * Math.SQRT1_2);
    SHARED.uCamPx.value = 1 / (S.z * gl.getPixelRatio());
    const h = lightAt(S.minute);
    SHARED.uSun.value = h.sun;
    SHARED.uTint.value.setRGB(h.tint[0] / 255, h.tint[1] / 255, h.tint[2] / 255);
    scene.background = new Color((SKY[0] * h.tint[0]) / 65025, (SKY[1] * h.tint[1]) / 65025, (SKY[2] * h.tint[2]) / 65025);
    writeIntro(S.clock, { floor: !S.stand, lower: S.lower, standPart: S.stand } as Parameters<typeof writeIntro>[1], S.floor);
    void size;
  }, -100);
  return null;
}
const BOXES = [[20, 26], [30, 22], [24, 3], [40, 22]] as const;
createRoot(document.getElementById("root")!).render(
  <Canvas legacy linear flat orthographic dpr={window.devicePixelRatio} shadows={{ type: BasicShadowMap }} gl={{ antialias: true }}>
    <Rig />
    <group scale={[1, HEIGHT_SCALE, 1]}>
      <primitive object={storeyGroups[1]} />
      <primitive object={storeyGroups[2]} />
    </group>
    {location.search.includes("boxes") && BOXES.map(([i, j]) => (
      <mesh key={i} position={[i, 0.6 * HEIGHT_SCALE, j]} castShadow>
        <boxGeometry args={[1.5, 1.2 * HEIGHT_SCALE, 1.5]} />
        <meshBasicMaterial color="#99aabb" />
      </mesh>
    ))}
    <Ground />
  </Canvas>,
);
