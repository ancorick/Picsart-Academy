// The light line round the house: strokes as wide on the screen as the old canvas drew them (they grow with the zoom),
// laid over the sky's colour here and put into the picture by the greater value: pieces that meet or lie over one another
// join without a knot. Drawn before everything, at no depth: whatever stands there covers it, its inner half always.
import { CustomBlending, DoubleSide, MaxEquation, OneFactor, ShaderMaterial } from "three";
import type { FloorNo } from "../../config/types";
import { RIM_LOOK } from "../../office/ground/rim";
import { PART } from "../../office/ground/surfaces";
import { PLAN } from "../../view/timeline";
import { WORLD_ZOOM } from "../../view/camera/projection";
import { FLOOR } from "../effects/thingChunk";
import { buildingUniforms, GONE, vertexHead } from "../place";
import { SKY } from "../shared";
import { f, vec3 } from "./groundMaterial";

/** half the widest stroke and a little for its smooth edge, camera px */
const HALF = Math.max(...RIM_LOOK.map((s) => s.w)) / 2 + 1.5;

/** of floor 1's part seen under floor 2: its own line lies a little out of it, and stays with it */
const MIDDLE = `vec2(${f((PART[0] + PART[2]) / 2)}, ${f((PART[1] + PART[3]) / 2)})`;

const VERTEX = /* glsl */ `
attribute vec3 aTo;
attribute vec2 aCorner, aJoin;
varying vec2 vAt, vPlan;
flat varying float vLong;
flat varying vec2 vJoin;
${vertexHead([FLOOR])}
vec2 onScreen(vec3 p) {
  p = floorGrown(p, false);
  p.x = fitted(p.x);
  return (modelViewMatrix * vec4(p, 1.)).xy * ${f(WORLD_ZOOM)};
}
void main() {
  vec2 a = onScreen(position), b = onScreen(aTo), d = b - a;
  float len = length(d);
  // (the first moments: the line is as thin as the floor is small)
  float grown = uIntro < 0. || uStand > .5 ? 1. : max(popOf((uIntro - ${f(PLAN.floor.at)}) / ${f(PLAN.floor.time)}, ${f(PLAN.floor.damp)}), 0.);
  vec2 u = len > 1e-4 ? d / len : vec2(1., 0.), n = vec2(-u.y, u.x);
  float along = aCorner.x > .5 ? len + ${f(HALF)} * grown : -${f(HALF)} * grown, across = aCorner.y * ${f(HALF)} * grown;
  vAt = vec2(along, across) / max(grown, 1e-4);
  vLong = len / max(grown, 1e-4);
  vJoin = aJoin;
  vPlan = mix(position.xz, aTo.xz, aCorner.x);
  vec2 at = (a + u * along + n * across) / ${f(WORLD_ZOOM)};
  gl_Position = projectionMatrix * vec4(at, (modelViewMatrix * vec4(position, 1.)).z, 1.);
}
`;
const FRAGMENT = /* glsl */ `
uniform vec3 uTint;
uniform float uCamPx;
uniform float uGone;
varying vec2 vAt, vPlan;
flat varying float vLong;
flat varying vec2 vJoin;
${GONE}
float cover(float x, float a, float b) { return clamp((min(x + .5 * uCamPx, b) - max(x - .5 * uCamPx, a)) / uCamPx, 0., 1.); }
void main() {
  // cut straight at an end, round where another stroke goes on from it
  float past = vAt.x < 0. ? -vAt.x : max(vAt.x - vLong, 0.);
  bool joined = vAt.x < 0. ? vJoin.x > .5 : vJoin.y > .5;
  float d = joined ? length(vec2(past, vAt.y)) : abs(vAt.y), whole = joined ? 1. : cover(vAt.x, 0., vLong);
  vec3 c = ${vec3(SKY)};
${RIM_LOOK.map((s) => `  c = mix(c, ${vec3(s.c)}, ${f(s.a)} * whole * cover(d, ${f(-s.w / 2)}, ${f(s.w / 2)}));`).join("\n")}
  gl_FragColor = vec4(mix(c, SKY, goneAt(vPlan + sign(${MIDDLE} - vPlan) * .3)) * uTint, 1.);
}
`;

export function rimMaterial(n: FloorNo): ShaderMaterial {
  return new ShaderMaterial({
    name: "rim",
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { ...buildingUniforms(n) },
    // (not transparent: it would be drawn after the floors)
    blending: CustomBlending,
    blendEquation: MaxEquation,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    side: DoubleSide,
    depthTest: false,
    depthWrite: false,
  });
}
