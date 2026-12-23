// Rugs and mats of the editor (none on the standard floors): the old pictures were drawn from the map's own angle, as
// wide as the footprint's diagonal, their anchor on its lowest corner. Here the same picture is spread on the floor.
import { type FloorNo, type Vec2 } from "../../config/types";
import { PART } from "../../office/ground/surfaces";
import { Y } from "../../office/ground/types";
import type { Flat } from "../../office/types";
import { PX, WORLD_ZOOM } from "../../view/camera/projection";
import { quadIndex, type Arrays } from "./arrays";

export type RugKind = NonNullable<Flat["rug"]>;
/** the pictures (the old house-pieces.js): size, and the point that stands on the lowest corner */
export const RUG_PICTURES: Readonly<Record<RugKind, { file: string; w: number; h: number; anchor: Vec2 }>> = {
  round: { file: "rug-round.webp", w: 439, h: 273, anchor: [219, 272] },
  square: { file: "helper-mat.webp", w: 419, h: 262, anchor: [209, 261] },
};

/**
 * aOff: from the rug's middle to the corner, tiles of the floor along the screen's right and towards the camera (down the
 * screen the floor is seen half as long, hence the 2).
 */
export function rugArrays(rugs: readonly Flat[], kind: RugKind, n: FloorNo): Arrays {
  const p = RUG_PICTURES[kind], inPart = ({ rect: [x0, z0, x1, z1] }: Flat): boolean => {
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    return n === 1 && x > PART[0] && x < PART[2] && z > PART[1] && z < PART[3];
  };
  const mine = rugs.filter(r => r.rug === kind), list = [...mine.filter(r => !inPart(r)), ...mine.filter(inPart)], b = mine.filter(inPart).length;
  const position: number[] = [], off: number[] = [], uv: number[] = [];
  for (const { rect: [x0, z0, x1, z1] } of list) {
    const size = x1 - x0 + z1 - z0, k = (size * PX) / p.w, left = -p.anchor[0] * k, top = (size * PX) / 4 - p.anchor[1] * k;
    for (const [u, v] of [[0, 0], [0, 1], [1, 1], [1, 0]] as const) {
      position.push((x0 + x1) / 2, Y.rug, (z0 + z1) / 2);
      off.push((left + u * p.w * k) / WORLD_ZOOM, (2 * (top + v * p.h * k)) / WORLD_ZOOM);
      uv.push(u, v);
    }
  }
  return {
    attributes: { position: [3, new Float32Array(position), false], aOff: [2, new Float32Array(off), false], aUv: [2, new Float32Array(uv), false] },
    index: quadIndex(list.length),
    a: (list.length - b) * 6,
    b: b * 6,
  };
}
