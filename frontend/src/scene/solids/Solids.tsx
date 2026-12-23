// Both storeys' solids: furniture, walls and what hangs on them, glass, lines, leaves, laptops, the sign, the padlocks
// (01-solids.md). A floor is made of its model, and anew whenever the editor makes the model anew (floorRev).
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import type { FloorNo } from "../../config/types";
import type { Person } from "../../sim/types";
import { sessionNow } from "../../view/session";
import { useOffice } from "../../view/store";
import { FloorSolids, storeyMaterials, type StoreyMaterials } from "./floorSolids";
import { uDetail } from "./material";

const NOBODY: readonly Person[] = [];

function Floor({ n }: { n: FloorNo }): null {
  const rev = useOffice((s) => s.floorRev[n]);
  const materials = useRef<StoreyMaterials | null>(null),
    solids = useRef<FloorSolids | null>(null);
  useLayoutEffect(() => {
    const model = sessionNow()?.floors[n];
    if (!model) return;
    const made = new FloorSolids(model, (materials.current ??= storeyMaterials(n)));
    solids.current = made;
    return () => {
      made.dispose();
      solids.current = null;
    };
  }, [n, rev]);
  // (below the other effect: its cleaning up comes last, when the floor is gone)
  useLayoutEffect(
    () => () => {
      materials.current?.dispose();
      materials.current = null;
    },
    [],
  );
  useFrame(() => solids.current?.update(sessionNow()?.sim.people ?? NOBODY));
  return null;
}

export function Solids(): React.JSX.Element {
  const quality = useOffice((s) => s.quality);
  useLayoutEffect(() => {
    uDetail.value = quality === "low" ? 0 : 1;
  }, [quality]);
  return (
    <>
      <Floor n={1} />
      <Floor n={2} />
    </>
  );
}
