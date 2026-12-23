// Thin lines round walls' tops, glass and boards: strips a CSS pixel wide at any zoom, laid along their edges in the
// picture's plane. Both ends go through all that moves the building, each by itself, then the strip is spread.
import { ShaderMaterial } from "three";
import type { FloorNo } from "../../config/types";
import { THINGS } from "../effects/thingChunk";
import { RAISE } from "../../office/geom/types";
import { buildingUniforms, vertexHead } from "../place";
import type { FloorOwn } from "./material";
import { NOWHERE, RULE } from "./rule";

/** so much nearer to the eye than its face, world units: the old map's .02 of its depth */
const NEARER = 0.0122;

const VERTEX = /* glsl */ `
attribute vec4 aLook, aSide, aNbN, aNb;
attribute vec3 aTo;
attribute float aNbTop;
uniform vec3 uTint;
varying vec4 vLine;
${vertexHead([RULE, THINGS])}
vec4 seen(vec3 p) {
  p = thingAt(p);
  p.x = fitted(p.x);
  return modelViewMatrix * vec4(p, 1.);
}
void main() {
  vec3 a = ruled(position, aLook.w), b = ruled(aTo, aSide.z);
  bool there = !ruleGone;
  float seenBy = 1. - goneAt(position.xz);
  // (with a wall of floor 2 on it, it has no top edge)
  if (abs(aRule.z - ${RAISE.always}.) < .5) seenBy *= 1. - uFit;
  if (dot(normal, normal) > .1 && dot(normal.xz, uTurnV) + 1.25 * normal.y <= 1e-4) there = false;
  if (there && aNb.x > .5) {
    float nb = wallTop(aNbN, aNbTop, aNb.z);
    // (seen a storey down the old map drew no line along a neighbour at all)
    if (uFit >= 1. || nb >= a.y + (aNb.y > .5 ? .01 : -.01)) there = false;
    seenBy *= 1. - uFit;
  }
  vLine = vec4(color.rgb * uTint, color.a * ruleFade * seenBy);
  vec4 at = seen(there ? a : ${NOWHERE}), to = seen(there ? b : ${NOWHERE});
  vec2 d = to.xy - at.xy;
  float l = length(d);
  d = l > 1e-6 ? d / l : vec2(1., 0.);
  at.xy += .5 * uPx * (vec2(-d.y, d.x) * aSide.x - d * aSide.y);
  at.z += ${NEARER};
  gl_Position = projectionMatrix * at;
}`;
const FRAGMENT = /* glsl */ `
varying vec4 vLine;
void main() { gl_FragColor = vLine; }`;

export function lineMaterial(n: FloorNo, own: FloorOwn): ShaderMaterial {
  return new ShaderMaterial({
    name: "building-lines",
    uniforms: { ...buildingUniforms(n), ...own },
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  });
}
