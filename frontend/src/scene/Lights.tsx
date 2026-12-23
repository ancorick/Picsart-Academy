// The scene's light: one ambient, one directional, standing still in the world. The old shades are in the vertex colours
// (solids/material.ts), so all it adds is the furniture's shadow on the ground. That map is taken once and kept: anew only
// when what casts, or how large the map is, has changed; never for a turn, the gap, people, the intro.
// And the hour: how strong the sun's patches are, and the one tint everything drawn here is multiplied by.
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { Color, Vector3, type AmbientLight, type DirectionalLight } from "three";
import { lightAt } from "../config/light";
import type { FloorNo } from "../config/types";
import { BACK_H, HEIGHT_SCALE } from "../office/storeys";
import { useOffice } from "../view/store";
import { hullsOf } from "./camera/mapCamera";
import { SKY } from "./ground/rimMaterial";
import { onMode } from "./place";
import type { QualityProfile } from "./quality/levels";
import { ASIDE_Z, SHARED, SUN_DIR } from "./shared";

/** of each of the two lights: with white they make a face turned to the light its own colour */
const INTENSITY = 0.55 * Math.PI;
/** how far off the light's camera stands, world units, and the room left round the floors: the stretch moves things by 1.64 */
const AWAY = 120,
  ROOM = 2;
const TOP = BACK_H * HEIGHT_SCALE;

let asked = 0;
/** The shadow map is taken anew in the next frame. */
export function askShadow(times = 1): void {
  asked = Math.max(asked, times);
}

const at = new Vector3(),
  mid = new Vector3();
/** The box of the light's camera round both floors, the second moved aside as the depth material moves it (uAside). */
function fit(light: DirectionalLight): boolean {
  const one = hullsOf(1),
    two = hullsOf(2);
  if (!one || !two) return false;
  const { camera } = light.shadow,
    each = (fn: (p: Vector3) => void): void => {
      for (const n of [1, 2] as const satisfies readonly FloorNo[]) {
        const h = n === 1 ? one.building : two.building,
          aside = n === 1 ? 0 : ASIDE_Z;
        for (let k = 0; k < h.length; k += 2) for (const y of [0, TOP]) fn(at.set(h[k]!, y, h[k + 1]! + aside));
      }
    };
  let x0 = Infinity,
    y0 = Infinity,
    z0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity,
    z1 = -Infinity;
  const grow = (p: Vector3): void => {
    x0 = Math.min(x0, p.x);
    x1 = Math.max(x1, p.x);
    y0 = Math.min(y0, p.y);
    y1 = Math.max(y1, p.y);
    z0 = Math.min(z0, p.z);
    z1 = Math.max(z1, p.z);
  };
  each(grow);
  mid.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
  light.target.position.copy(mid);
  light.position.copy(SUN_DIR).multiplyScalar(AWAY).add(mid);
  light.updateMatrixWorld();
  light.target.updateMatrixWorld(); // (it is in no scene)

  camera.position.copy(light.position);
  camera.lookAt(mid);
  camera.updateMatrixWorld();
  x0 = y0 = z0 = Infinity;
  x1 = y1 = z1 = -Infinity;
  each((p) => grow(p.applyMatrix4(camera.matrixWorldInverse)));
  camera.left = x0 - ROOM;
  camera.right = x1 + ROOM;
  camera.bottom = y0 - ROOM;
  camera.top = y1 + ROOM;
  camera.near = -z1 - ROOM;
  camera.far = -z0 + ROOM;
  camera.updateProjectionMatrix();
  return true;
}

/** restores: how many times the lost context came back: the map went with it. */
export function Lights({ profile, restores }: { profile: QualityProfile; restores: number }): React.JSX.Element {
  const ambient = useRef<AmbientLight>(null),
    sun = useRef<DirectionalLight>(null),
    scene = useThree((s) => s.scene),
    minute = useOffice((s) => s.minute),
    rev1 = useOffice((s) => s.floorRev[1]),
    rev2 = useOffice((s) => s.floorRev[2]),
    { shadowMap, shadowRadius } = profile;

  useLayoutEffect(() => {
    const { sun: patches, tint } = lightAt(minute),
      { uTint, uSun } = SHARED;
    uSun.value = patches;
    uTint.value.setRGB(tint[0] / 255, tint[1] / 255, tint[2] / 255);
    ambient.current?.color.copy(uTint.value);
    sun.current?.color.copy(uTint.value);
    const sky = scene.background instanceof Color ? scene.background : (scene.background = new Color());
    sky.setRGB(SKY[0] / 255, SKY[1] / 255, SKY[2] / 255).multiply(uTint.value);
  }, [minute, scene]);

  useLayoutEffect(() => {
    const shadow = sun.current?.shadow;
    if (!shadow) return;
    shadow.autoUpdate = false;
    shadow.bias = -0.0006;
    shadow.normalBias = 0.02;
    shadow.radius = shadowRadius;
    if (shadow.mapSize.x !== shadowMap) {
      shadow.map?.dispose();
      shadow.map = null;
      if (shadowMap) shadow.mapSize.set(shadowMap, shadowMap);
    }
  }, [shadowMap, shadowRadius]);

  // (twice: on some cards the very first map comes out empty)
  useLayoutEffect(() => askShadow(2), [shadowMap, restores]);
  useLayoutEffect(() => askShadow(), [rev1, rev2]);
  // (the part of floor 1 under floor 2 is stretched, and what of it is drawn differs)
  useLayoutEffect(() => onMode(() => askShadow()), []);

  useFrame(() => {
    const light = sun.current;
    if (!asked || !light || !light.castShadow || !fit(light)) return;
    asked--;
    light.shadow.needsUpdate = true;
  }, -20);

  return (
    <>
      <ambientLight ref={ambient} intensity={INTENSITY} />
      <directionalLight ref={sun} intensity={INTENSITY} castShadow={shadowMap > 0} />
    </>
  );
}
