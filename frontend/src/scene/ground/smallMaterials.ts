// The shaders of what is not the floor itself: dark spots and the strip of light, rugs.
import { DoubleSide, ShaderMaterial, type Texture } from "three";
import type { FloorNo } from "../../config/types";
import { SLANT } from "../../office/ground/contact";
import { PART } from "../../office/ground/surfaces";
import { PLAN, SHADE_PART } from "../../view/timeline";
import { FLOOR, RUGS } from "../effects/thingChunk";
import { buildingUniforms, vertexBody, vertexHead } from "../place";
import { f, SHADOWED } from "./groundMaterial";

const THING = PLAN.thing;

/** Colours of the vertices. A spot comes in with the things of its place, the strip of light is there with the floor. */
export function marksMaterial(n: FloorNo): ShaderMaterial {
  return new ShaderMaterial({
    name: "marks",
    uniforms: { ...buildingUniforms(n) },
    vertexShader: /* glsl */ `
attribute vec4 aColour;
attribute float aSpot, aAcross;
varying vec4 vColour;
${vertexHead([FLOOR])}
void main() {
  vColour = aColour;
  bool stands = uStand > .5 && position.x > ${f(PART[0])} && position.x < ${f(PART[2])} && position.z > ${f(PART[1])} && position.z < ${f(PART[3])};
  vColour.a *= 1. - goneAt(position.xz);
  if (aSpot > .5 && uIntro >= 0. && !stands)
    vColour.a *= clamp((uIntro - ${f(THING.at)} - ${f(THING.spread)} * farOf(position.xz)) / ${f(THING.time * SHADE_PART)}, 0., 1.);
  vec3 transformed = position;
  // the strip runs along the plan's z, as wide as at a quarter of the turn: how long a tile of z is on the screen says how much
  transformed.x += aAcross * (length(vec2(uTurnV.x, .5 * uTurnV.y)) / ${f(SLANT)} - 1.);
  ${vertexBody([FLOOR])}
  gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.);
}
`,
    fragmentShader: /* glsl */ `
uniform vec3 uTint;
varying vec4 vColour;
void main() { gl_FragColor = vec4(vColour.rgb * uTint, vColour.a); }
`,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    forceSinglePass: true,
  });
}

/** A rug: the old picture, drawn as it is seen from any side, spread on the floor facing the screen at every turn. */
export function rugMaterial(n: FloorNo, map: Texture): ShaderMaterial {
  const m = new ShaderMaterial({
    name: "rug",
    lights: true,
    uniforms: SHADOWED.uniforms(),
    vertexShader: /* glsl */ `
${SHADOWED.vertexHead}
attribute vec2 aOff, aUv;
varying vec2 vUv;
varying float vSeen;
${vertexHead([RUGS])}
void main() {
  vUv = aUv;
  vSeen = 1. - goneAt(position.xz);
  vec3 transformed = position;
  transformed.xz += uRight.xz * aOff.x + uTurnV * (aOff.y * .7071067812);
  ${vertexBody([RUGS])}
  ${SHADOWED.vertex}
}
`,
    fragmentShader: /* glsl */ `
${SHADOWED.fragmentHead}
uniform vec3 uTint;
uniform sampler2D uMap;
varying vec2 vUv;
varying float vSeen;
void main() {
  vec4 c = texture2D(uMap, vUv);
  gl_FragColor = vec4(c.rgb * uTint * ${SHADOWED.factor}, c.a * vSeen);
}
`,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    forceSinglePass: true,
  });
  Object.assign(m.uniforms, buildingUniforms(n), { uMap: { value: map } });
  return m;
}
