// The arrays of office/geom as three's geometries. The arrays are taken as they are, nothing is copied: the numbers and
// what they mean are in office/geom/types.ts. aThing stays whole numbers (a float in the shader, not normalized).
import { BufferAttribute, BufferGeometry } from "three";
import type { GlassBuffers, LineBuffers, MeshBuffers, RisingBuffers } from "../../office/geom/types";

export function stillGeometry(m: MeshBuffers): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(m.position, 3));
  g.setAttribute("normal", new BufferAttribute(m.normal, 4, true));
  g.setAttribute("color", new BufferAttribute(m.color, 4, true));
  g.setAttribute("aLook", new BufferAttribute(m.aLook, 4));
  g.setAttribute("aThing", new BufferAttribute(m.aThing, 1));
  g.setIndex(new BufferAttribute(m.index, 1));
  return g;
}
export function risingGeometry(m: RisingBuffers): BufferGeometry {
  const g = stillGeometry(m);
  g.setAttribute("aWallN", new BufferAttribute(m.aWallN, 4));
  g.setAttribute("aRule", new BufferAttribute(m.aRule, 4));
  g.setAttribute("aZ", new BufferAttribute(m.aZ, 2));
  return g;
}
export function lineGeometry(m: LineBuffers): BufferGeometry {
  const g = risingGeometry(m);
  g.setAttribute("aTo", new BufferAttribute(m.aTo, 3));
  g.setAttribute("aSide", new BufferAttribute(m.aSide, 4));
  g.setAttribute("aNbN", new BufferAttribute(m.aNbN, 4));
  g.setAttribute("aNb", new BufferAttribute(m.aNb, 4));
  g.setAttribute("aNbTop", new BufferAttribute(m.aNbTop, 1));
  return g;
}
/** The glass's four indices, far to near for each quarter turn; one of them is the geometry's at a time. */
export const glassOrders = (m: GlassBuffers): readonly BufferAttribute[] => m.orders.map((o) => new BufferAttribute(o, 1));
/** The quarter turn (0..3) nearest to the camera's: vc, vs its cos and sin. */
export const quarterOf = (vc: number, vs: number): number => Math.round(Math.atan2(vs, vc) / (Math.PI / 2)) & 3;
