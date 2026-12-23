import type { Material } from "three";

/** longer than the scene takes to make the new ones and draw them once */
const RELEASE_MS = 1500;

/**
 * For materials made anew while the map runs. Were the old one let go first, three would delete its program and build the
 * same one again in that very frame. Geometries and textures have no such trouble: dispose() them at once.
 */
export function releaseLater(material: Material): void {
  setTimeout(() => material.dispose(), RELEASE_MS);
}
