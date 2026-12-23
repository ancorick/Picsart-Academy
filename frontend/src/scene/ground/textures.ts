// The pictures laid on the floors: the boards everywhere, a rug where the editor has put one.
import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RepeatWrapping,
  TextureLoader,
  type Texture,
} from "three";
import { SITE_ROOT } from "../../config/backend";
import { STAMP } from "../../config/stamp";
import type { Rgb } from "../../config/types";

/** One point of a colour: what stands in for a picture until it is here. */
export function blank(c: Rgb): Texture {
  const t = new DataTexture(new Uint8Array([...c, 255]), 1, 1);
  t.needsUpdate = true;
  return t;
}
/** A picture of public/piecesV2, its top row first as the plan's north is. Nothing is said when it does not come. */
export function picture(file: string, repeat: boolean, ready: (t: Texture) => void): void {
  new TextureLoader().load(`${SITE_ROOT}piecesV2/${file}${STAMP}`, (t) => {
    t.colorSpace = NoColorSpace;
    t.flipY = false;
    if (repeat) t.wrapS = t.wrapT = RepeatWrapping;
    t.minFilter = LinearMipmapLinearFilter;
    t.magFilter = LinearFilter;
    // (the floor is looked at from 30 degrees: twice as many of its points down the screen as across)
    t.anisotropy = 8;
    t.needsUpdate = true;
    ready(t);
  });
}
