// How a face is shaded: the old map's own factors on the plain sRGB colour (01-solids.md 2.3). Its light belongs to the
// view: what looks to the right of the screen is lighter than what looks to the left, whatever the turn. The GLSL and
// the TypeScript say the same: change both (shade.test.ts holds them to the numbers of the old map).
import { SHADE } from "../../office/geom/types";
import type { VertexPart } from "../place";

/** (.45, -.55, 1) made one long */
const LONG = Math.sqrt(0.45 * 0.45 + 0.55 * 0.55 + 1);
/** the bean bag's shade goes in steps of a twelfth */
export const BAG_STEPS = 12;
/** aLook.y of what glows: gain = 1 + y / GLOW_UNIT */
export const GLOW_UNIT = 64;

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
/**
 * What the colour (0..1) is multiplied by, and what is added to it. (nu, nv): the normal on the plan turned with the
 * camera, +u down to the right on the screen, +v down to the left; up: its height; look: aLook.y, 0..255.
 */
export function shadeOf(model: number, nu: number, nv: number, up: number, look = 0): { k: number; add: number } {
  const lit = Math.max(0, (0.45 * nu - 0.55 * nv + up) / LONG),
    puff = look / 255;
  switch (model) {
    case SHADE.plain: {
      const l = Math.sqrt(nu * nu + nv * nv);
      return { k: 0.78 + (l > 1e-3 ? (0.14 * (0.55 * nu - 0.8 * nv)) / l : 0), add: 0 };
    }
    case SHADE.thing:
      return { k: 0.55 + 0.55 * lit, add: 0 };
    case SHADE.bag:
      return { k: Math.floor((0.58 + 0.5 * lit) * puff * BAG_STEPS + 0.5) / BAG_STEPS, add: 0 };
    case SHADE.velvet: {
      const k = 0.5 + 0.6 * lit;
      if (look < 0.5) return { k, add: 0 };
      return { k: k * puff, add: (34 / 255) * (1 - clamp01((nu + nv + 1.25 * up) / 1.8875)) ** 3 };
    }
    default:
      return { k: 1, add: 0 };
  }
}

/**
 * Needs objectNormal (the normal of the unscaled shape), color, and RULE before it (ruleFade).
 *   vColor   the shaded colour and the alpha
 *   vShade   x: the bag's shade before its steps, 0: not a bag; y: how dark, for marble; z: surface; w: gain
 */
export const SHADING: VertexPart = {
  name: "shade",
  head: /* glsl */ `
attribute vec4 aLook;
varying vec4 vShade;
varying vec3 vAt, vOut;
vec4 shaded(vec3 n, vec4 c, float fade) {
  vec2 t = vec2(n.x * uTurn.x - n.z * uTurn.y, n.x * uTurn.y + n.z * uTurn.x);
  float model = aLook.x, puff = aLook.y / 255., k = 1., add = 0., bag = 0., gain = 1. + aLook.y / ${GLOW_UNIT}.,
    lit = max(0., (t.x * .45 - t.y * .55 + n.y) / ${LONG.toFixed(7)});
  if (model < ${SHADE.plain}.5) {
    float l = length(t);
    k = .78 + (l > 1e-3 ? .14 * (t.x * .55 - t.y * .8) / l : 0.);
  } else if (model < ${SHADE.thing}.5) k = .55 + .55 * lit;
  else if (model > ${SHADE.asis}.5) {
    gain = 1.;
    if (model < ${SHADE.bag}.5) bag = (.58 + .5 * lit) * puff;
    else {
      k = .5 + .6 * lit;
      if (aLook.y > .5) {
        k *= puff;
        add = ${(34 / 255).toFixed(7)} * pow(1. - clamp((t.x + t.y + 1.25 * n.y) / 1.8875, 0., 1.), 3.);
      }
    }
  }
  vShade = vec4(bag, k, aLook.z, gain);
  return vec4(min(c.rgb * k + add, 1.), c.a * fade);
}
`,
  body: /* glsl */ `
vAt = transformed;
vOut = objectNormal;
vColor = shaded(objectNormal, color, RULE_FADE);
`,
};
