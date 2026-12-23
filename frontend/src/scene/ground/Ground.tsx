// Both storeys' floors with all that lies on them and the light line round the house (02-ground.md). Draws nothing by
// React: its meshes stand in storeyGroups, made of the session's models and laid anew when the editor changes a floor.
import { useLayoutEffect, useMemo } from "react";
import type { FloorNo } from "../../config/types";
import { theOffice } from "../../view/session";
import { useOffice } from "../../view/store";
import { groundMaterials, laidGround, loadOak, standingGround } from "./meshes";

export function Ground(): null {
  useLayoutEffect(loadOak, []);
  useStorey(1);
  useStorey(2);
  return null;
}
function useStorey(n: FloorNo): void {
  const rev = useOffice((s) => s.floorRev[n]),
    // (Low takes no shadow map: there the old painted spots stand in for it)
    spots = useOffice((s) => s.quality === "low"),
    materials = useMemo(() => groundMaterials(n), [n]);
  useLayoutEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials]);
  // the rooms are the plan's: no change of the editor moves the house's edge
  useLayoutEffect(() => {
    const { floors } = theOffice();
    return standingGround(floors[n], floors[2], materials);
  }, [n, materials]);
  useLayoutEffect(() => laidGround(theOffice().floors[n], spots, materials), [n, rev, spots, materials]);
}
