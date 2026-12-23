// One item of a floor as a floor of its own: what the editor carries is drawn by the same meshes and materials as all
// the rest, only alone. Nothing of three.js here.
import { compile } from "../../office/geom/compile";
import type { FloorBuffers, LaptopPlace } from "../../office/geom/types";
import type { FloorModel } from "../../office/types";

/** LaptopPlace.thing of the laptops that stand on something else: they keep their places in the list, by which people know them */
export const ELSEWHERE = -1;

export interface OneItem {
  buffers: FloorBuffers;
  laptops: readonly LaptopPlace[];
}
/** null: nothing of it stands on the floor (a room's own model has its place, or it hangs on a wall, or lies flat). */
export function oneItem(floor: FloorModel, id: string): OneItem | null {
  const own = new Map<number, number>(),
    things = floor.things.filter((t, k) => t.itemId === id && own.set(k, own.size)),
    walls = floor.walls.filter((w) => w.itemId === id);
  if (!things.length && !walls.length) return null;
  const leaves = floor.leaves.flatMap((l) => {
      const thing = own.get(l.thing);
      return thing === undefined ? [] : [{ ...l, thing }];
    }),
    laptops = floor.laptops.map((l) => ({ ...l, thing: own.get(l.thing) ?? -1 })),
    buffers = compile({ ...floor, things, walls, leaves, laptops });
  // (nobody's: it stands as it is, and is not in the floor's table of things)
  for (const m of [buffers.still, buffers.rising, buffers.glass, buffers.lines, buffers.glassLines, buffers.leaves]) m.aThing.fill(0);
  return {
    buffers,
    laptops: buffers.laptops.map((l, k) => ({ ...l, thing: own.has(floor.laptops[k]!.thing) ? 0 : ELSEWHERE })),
  };
}
