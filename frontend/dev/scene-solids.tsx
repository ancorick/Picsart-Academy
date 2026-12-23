// The solids alone, for looking at them and comparing with the old map: a camera by the address, no people, no ground.
import "../src/app/plainColours";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import { createRoot } from "react-dom/client";
import { Color, type OrthographicCamera } from "three";
import type { FloorNo } from "../src/config/types";
import type { FloorModel } from "../src/office/types";
import { HEIGHT_SCALE } from "../src/office/storeys";
import { applyMode, setGap, storeyGroups } from "../src/scene/place";
import { SHARED } from "../src/scene/shared";
import { FloorSolids, storeyMaterials } from "../src/scene/solids/floorSolids";
import { hideItem } from "../src/scene/solids/hide";
import { Solids } from "../src/scene/solids/Solids";
import { remakeFloor, startSession, type Session } from "../src/view/session";
import { setOffice } from "../src/view/store";
import { uDetail } from "../src/scene/solids/material";
import { testFloor } from "./solids-floor";

const q = new URLSearchParams(location.search),
  num = (k: string, or: number): number => Number(q.get(k) ?? or);
const n = num("floor", 1) as FloorNo,
  look = { a: num("turn", 0) * (Math.PI / 2), z: num("z", 0.6), i: num("i", NaN), j: num("j", NaN) },
  gap = num("gap", 0),
  mode = q.has("both") ? "both" : q.has("two") ? "two" : "one";

/** ?live: by the site's own component, as on the map */
const LIVE = q.has("live");

function Scene({ floors }: { floors: Readonly<Record<FloorNo, FloorModel>> }): React.JSX.Element {
  const camera = useThree((s) => s.camera) as OrthographicCamera,
    gl = useThree((s) => s.gl),
    scene = useThree((s) => s.scene);
  const built = useMemo(() => (LIVE ? [] : ([1, 2] as const).map((k) => new FloorSolids(floors[k], storeyMaterials(k)))), [floors]);
  useLayoutEffect(() => {
    scene.background = q.has("bare") ? null : new Color("rgb(200,206,216)");
    applyMode(mode, n);
    storeyGroups[1].visible = n === 1 || mode !== "one";
    storeyGroups[2].visible = n === 2 || mode === "both";
    setGap(gap);
    uDetail.value = q.has("low") ? 0 : 1;
    SHARED.uCalm.value = 1;
    SHARED.uSway.value = 0;
    Object.assign(window, { __solids: { gl, look, floors, hideItem, built, SHARED, storeyGroups, remakeFloor, setOffice } });
  }, [gl, scene, floors]);
  useFrame(() => {
    const c = Math.cos(look.a),
      s = Math.sin(look.a),
      at = floors[n].centre,
      home = storeyGroups[n].position,
      x = (Number.isNaN(look.i) ? at[0] : look.i) + home.x,
      y = home.y * HEIGHT_SCALE,
      z = (Number.isNaN(look.j) ? at[1] : look.j) + home.z,
      side = Math.cos(Math.PI / 6) * 200;
    SHARED.uTurn.value.set(c, s);
    SHARED.uTurnV.value.set(c + s, c - s);
    SHARED.uRight.value.set(c - s, 0, -(c + s)).multiplyScalar(Math.SQRT1_2);
    SHARED.uPx.value = 1 / (42.4264 * look.z);
    SHARED.uCamPx.value = 1 / look.z;
    camera.position.set(x + ((c + s) * side) / Math.SQRT2, y + 100, z + ((c - s) * side) / Math.SQRT2);
    camera.up.set(0, 1, 0);
    camera.lookAt(x, y, z);
    camera.near = 0.1;
    camera.far = 500;
    camera.zoom = 42.4264 * look.z;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    built.forEach((f) => f.update(q.has("open") ? sitters(floors) : []));
  });
  return (
    <>
      <ambientLight intensity={0.55 * Math.PI} />
      <directionalLight intensity={0.55 * Math.PI} position={[-0.0968 * 60 + 20, 0.9064 * 60, -0.4112 * 60 + 16]} target-position={[20, 0, 16]} castShadow={q.has("shadow")}
        shadow-mapSize={[4096, 4096]} shadow-camera-left={-40} shadow-camera-right={40} shadow-camera-top={40} shadow-camera-bottom={-40} />
      {q.has("shadow") && (
        <mesh rotation-x={-Math.PI / 2} position={[20, 0, 16]} receiveShadow>
          <planeGeometry args={[60, 50]} />
          <shadowMaterial opacity={0.4} />
        </mesh>
      )}
      {LIVE && <Solids />}
      <group scale={[1, HEIGHT_SCALE, 1]}>
        <primitive object={storeyGroups[1]} />
        <primitive object={storeyGroups[2]} />
      </group>
    </>
  );
}
/** nobody: people made only of the laptops they open */
type People = Parameters<FloorSolids["update"]>[0];
let all: People | null = null;
const sitters = (floors: Readonly<Record<FloorNo, FloorModel>>): People =>
  (all ??= ([1, 2] as const).map((k) => ({ sitAt: { laptops: floors[k].laptops.map((_, i) => i) }, moving: false, gone: false, now: { floor: k } })) as unknown as People);

const floors = { 1: await testFloor(1), 2: await testFloor(2) };
startSession({ floors, sim: { people: [], setFloor: () => {} } } as unknown as Session);
createRoot(document.getElementById("root")!).render(
  <Canvas shadows legacy linear flat orthographic dpr={1} gl={{ antialias: true, preserveDrawingBuffer: true }}>
    <Scene floors={floors} />
  </Canvas>,
);
