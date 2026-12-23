// Everything the editor can put down, in rows on an empty floor 1 (the plan's own items left out where they stand).
import "../src/app/plainColours";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import { createRoot } from "react-dom/client";
import { Color, type OrthographicCamera } from "three";
import { ITEM_TYPES } from "../src/config/plan";
import type { FurnitureItem, ItemTypeId } from "../src/config/plan";
import { M } from "../src/config/types";
import { buildFloor } from "../src/office/floor";
import { HEIGHT_SCALE } from "../src/office/storeys";
import { applyMode, storeyGroups } from "../src/scene/place";
import { SHARED } from "../src/scene/shared";
import { FloorSolids, storeyMaterials } from "../src/scene/solids/floorSolids";

const q = new URLSearchParams(location.search),
  turn = (Number(q.get("turn") ?? 0) * Math.PI) / 2,
  z = Number(q.get("z") ?? 1.4);
const ids = (Object.keys(ITEM_TYPES) as ItemTypeId[]).filter((t) => !ITEM_TYPES[t].wall);
const items = ids.map((type, k): FurnitureItem => {
  const t = ITEM_TYPES[type];
  return { id: type, type, x: 11 + (k % 7) * 2.6, y: 4 + Math.floor(k / 7) * 2.6, L: Math.min(t.L ?? 0.6, 2.2), D: Math.min(t.D ?? 0.6, 2.2), flip: q.has("flip"), ...(q.has("green") ? { color: "green" as const } : {}) };
});
const floor = buildFloor(1, items);
const shown = { ...floor, walls: floor.walls.filter((w) => w.itemId), things: floor.things.map((t) => (t.itemId ? t : { ...t, prims: [] })), laptops: floor.laptops.filter((l) => floor.things[l.thing]?.itemId), leaves: floor.leaves.filter((l) => floor.things[l.thing]?.itemId), signs: [], closed: [] };

function Scene(): null {
  const camera = useThree((s) => s.camera) as OrthographicCamera,
    scene = useThree((s) => s.scene),
    built = useMemo(() => new FloorSolids(shown, storeyMaterials(1)), []);
  useLayoutEffect(() => {
    scene.background = new Color("rgb(200,206,216)");
    applyMode("one", 1);
    storeyGroups[2].visible = false;
    storeyGroups[1].scale.set(1, HEIGHT_SCALE, 1);
    scene.add(storeyGroups[1]);
    SHARED.uCalm.value = 1;
    SHARED.uSway.value = 0;
  }, [scene]);
  useFrame(() => {
    const c = Math.cos(turn),
      s = Math.sin(turn),
      side = Math.cos(Math.PI / 6) * 200,
      x = 18.8 * M,
      y = 8.5 * M;
    SHARED.uTurn.value.set(c, s);
    SHARED.uTurnV.value.set(c + s, c - s);
    SHARED.uRight.value.set(c - s, 0, -(c + s)).multiplyScalar(Math.SQRT1_2);
    SHARED.uPx.value = 1 / (42.4264 * z);
    SHARED.uCamPx.value = 1 / z;
    camera.position.set(x + ((c + s) * side) / Math.SQRT2, 100, y + ((c - s) * side) / Math.SQRT2);
    camera.lookAt(x, 0, y);
    camera.near = 0.1;
    camera.far = 500;
    camera.zoom = 42.4264 * z;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    built.update([]);
  });
  return null;
}
createRoot(document.getElementById("root")!).render(
  <Canvas legacy linear flat orthographic dpr={1} gl={{ antialias: true, preserveDrawingBuffer: true }}>
    <ambientLight intensity={0.55 * Math.PI} />
    <directionalLight intensity={0.55 * Math.PI} position={[-0.0968, 0.9064, -0.4112]} />
    <Scene />
  </Canvas>,
);
