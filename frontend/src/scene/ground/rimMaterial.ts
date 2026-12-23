// The light line round the house: strokes as wide on the screen as the old canvas drew them (they grow with the zoom),
// laid over the sky's colour here, by the distance from the outline of all that stands now. Each piece of the house (a
// floor, a wall as high as it is, a pane) is a six-sided shape on the screen and draws the light round itself; where the
// light of several falls, the nearest piece has it: the depth test chooses, the distance written as the depth, behind
// all else in the picture. So the pieces of both floors have one outline between them, whole in every corner, and what
// is inside it has no light. Drawn before everything: whatever stands there covers it.
import { DoubleSide, NoBlending, ShaderMaterial } from "three";
import type { FloorNo } from "../../config/types";
import { RIM_KIND, RIM_LOOK, RIM_OUT } from "../../office/ground/rim";
import { NOTHING } from "../../office/heights";
import { PLAN } from "../../view/timeline";
import { WORLD_ZOOM } from "../../view/camera/projection";
import { FLOOR, THINGS } from "../effects/thingChunk";
import { buildingUniforms, vertexHead } from "../place";
import { SKY } from "../shared";
import { WALL_TOP } from "../solids/rule";
import { f, vec3 } from "./groundMaterial";

/** as far as the light goes from the outline, and a little for its smooth edge, camera px */
const REACH = RIM_OUT + Math.max(...RIM_LOOK.map((s) => s.w)) / 2 + 1.5;
/** the depths the distances are written into, behind all that stands (it is about the middle of what the camera sees) */
const BEHIND = 0.99;

const VERTEX = /* glsl */ `
attribute vec3 aSize, aGoes;
attribute vec2 aCorner;
attribute vec4 aWallN;
varying vec2 vAt;
// the three pairs of sides: half a side's way, and the middle of the one of the two on its left
flat varying vec4 vSide0, vSide1, vSide2;
flat varying float vGone, vGrown;
${vertexHead([FLOOR, THINGS])}
${WALL_TOP}
vec2 onScreen(vec3 p) {
  p = aGoes.x < ${f(RIM_KIND.floor + 0.5)} ? floorGrown(p, false) : thingAt(p);
  p.x = fitted(p.x);
  return (modelViewMatrix * vec4(p, 1.)).xy * ${f(WORLD_ZOOM)};
}
// two sides may lie along one line, or one be nothing: one order of every two, else a side would be lost
float leftOf(vec2 a, vec2 b) { return a.x * b.y - a.y * b.x >= 0. ? 1. : -1.; }
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  // (the first moments: the line is as thin as the floor is small)
  vGrown = uIntro < 0. || uStand > .5 ? 1. : popOf((uIntro - ${f(PLAN.floor.at)}) / ${f(PLAN.floor.time)}, ${f(PLAN.floor.damp)});
  if (vGrown < .001) return;
  float high = aSize.y;
  if (aGoes.x > ${f(RIM_KIND.wall - 0.5)}) {
    high = min(wallTop(aWallN, position.y + aSize.y, aGoes.y), aGoes.z) - position.y;
    if (high < ${f(NOTHING)}) return;
  }
  vec2 o = onScreen(position),
    a = .5 * (onScreen(position + vec3(aSize.x, 0., 0.)) - o),
    b = .5 * (onScreen(position + vec3(0., 0., aSize.z)) - o),
    c = .5 * (onScreen(position + vec3(0., high, 0.)) - o),
    mid = o + a + b + c;
  // (a wall that has not come yet is a point)
  if (dot(a, a) + dot(b, b) < 1e-4) return;
  float ab = leftOf(a, b), ac = leftOf(a, c), bc = leftOf(b, c);
  vSide0 = vec4(a, ab * b + ac * c);
  vSide1 = vec4(b, -ab * a + bc * c);
  vSide2 = dot(c, c) < 1e-4 ? vSide0 : vec4(c, -ac * a - bc * b);
  vec2 u = normalize(dot(a, a) > dot(b, b) ? a : b), n = vec2(-u.y, u.x);
  float reach = ${f(REACH)} * vGrown;
  vAt = u * aCorner.x * (abs(dot(a, u)) + abs(dot(b, u)) + abs(dot(c, u)) + reach) + n * aCorner.y * (abs(dot(a, n)) + abs(dot(b, n)) + abs(dot(c, n)) + reach);
  vGone = goneAt(position.xz + .5 * aSize.xz);
  gl_Position = projectionMatrix * vec4((mid + vAt) / ${f(WORLD_ZOOM)}, 0., 1.);
  gl_Position.z = 0.;
}
`;
const FRAGMENT = /* glsl */ `
uniform vec3 uTint;
uniform float uCamPx;
varying vec2 vAt;
flat varying vec4 vSide0, vSide1, vSide2;
flat varying float vGone, vGrown;
float cover(float x, float a, float b) { return clamp((min(x + .5 * uCamPx, b) - max(x - .5 * uCamPx, a)) / uCamPx, 0., 1.); }
// x: how far from the nearer of two sides, y: how far out of the line it lies on
vec2 from(vec4 side) {
  vec2 g = side.xy, n = normalize(vec2(-g.y, g.x)), p = dot(vAt, n) < 0. ? -vAt : vAt, v = p - side.zw;
  return vec2(length(v - g * clamp(dot(v, g) / dot(g, g), -1., 1.)), dot(v, n));
}
void main() {
  vec2 s0 = from(vSide0), s1 = from(vSide1), s2 = from(vSide2);
  float out_ = max(s0.y, max(s1.y, s2.y)), d = (out_ > 0. ? min(s0.x, min(s1.x, s2.x)) : out_) / vGrown;
  if (d > ${f(REACH)}) discard;
  float x = abs(d - ${f(RIM_OUT)});
  vec3 c = ${vec3(SKY)};
${RIM_LOOK.map((s) => `  c = mix(c, ${vec3(s.c)}, ${f(s.a)} * cover(x, ${f(-s.w / 2)}, ${f(s.w / 2)}));`).join("\n")}
  // (inside there is none: seen through glass that stands before the sky)
  c = mix(${vec3(SKY)}, c, clamp(d / uCamPx + 1.5, 0., 1.) * (1. - vGone));
  gl_FragColor = vec4(c * uTint, 1.);
  // (what goes gives way to what stays)
  float near = clamp(d, ${f(-REACH)}, ${f(REACH)}) + 2. * vGone * ${f(REACH)};
  gl_FragDepth = ${f(BEHIND)} + ${f((1 - BEHIND) / (4 * REACH))} * (near + ${f(REACH)}) * .999;
}
`;

export function rimMaterial(n: FloorNo): ShaderMaterial {
  return new ShaderMaterial({
    name: "rim",
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    uniforms: { ...buildingUniforms(n) },
    // (not transparent: it would be drawn after the floors)
    blending: NoBlending,
    side: DoubleSide,
  });
}
