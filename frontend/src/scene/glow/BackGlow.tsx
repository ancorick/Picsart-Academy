// The soft light from behind the house, all round it, on each floor and on both: made of the storeys' outlines
// (floorGlow.ts), laid over the sky before anything else, so that whatever stands there covers it.
import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Mesh, OrthographicCamera } from "three";
import type { FloorNo } from "../../config/types";
import { theOffice } from "../../view/session";
import { useOffice } from "../../view/store";
import { FloorGlow, wholeScreen } from "./floorGlow";
import { backMaterial } from "./materials";

/** restores: how many times the lost context came back: the pictures went with it. */
export function BackGlow({ restores }: { restores: number }): React.JSX.Element {
  const back = useMemo(() => {
    const mesh = new Mesh(wholeScreen(), backMaterial());
    mesh.name = "back-glow";
    mesh.renderOrder = -100;
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    return mesh;
  }, []);
  useEffect(
    () => () => {
      back.geometry.dispose();
      back.material.dispose();
    },
    [back],
  );
  return (
    <>
      <Storey n={1} restores={restores} />
      <Storey n={2} restores={restores} />
      <primitive object={back} />
    </>
  );
}

function Storey({ n, restores }: { n: FloorNo; restores: number }): null {
  const rev = useOffice((s) => s.floorRev[n]),
    glow = useRef<FloorGlow | null>(null);
  useLayoutEffect(() => {
    const made = (glow.current = new FloorGlow(n, theOffice().floors[n]));
    return () => {
      made.dispose();
      glow.current = null;
    };
  }, [n, rev]);
  useLayoutEffect(() => glow.current?.forget(), [restores]);
  // (after the frame's camera and uniforms, before the picture)
  useFrame(({ gl, camera }) => {
    if (camera instanceof OrthographicCamera) glow.current?.update(gl, camera);
  }, -15);
  return null;
}
