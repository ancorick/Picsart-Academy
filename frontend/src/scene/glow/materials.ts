// The three programs of the light behind the house. FIELD: every piece of a storey (a floor, a wall as high as it is now)
// is a six-sided shape on the screen and lights what is round it by how far that is; of several the strongest counts
// (MaxEquation), so the storey has one light, as strong in a corner as along a wall. BLUR takes the creases out of it in
// the inner corners. BACK lays it over the sky, behind everything.
// The picture is in camera px round the floor's middle: the pan, the zoom and the gap between the floors leave it as it is.
import { CustomBlending, DoubleSide, MaxEquation, NoBlending, OneFactor, ShaderMaterial, Vector2, type IUniform, type Texture } from "three";
import type { FloorNo } from "../../config/types";
import { PIECE } from "../../office/ground/silhouette";
import { NOTHING } from "../../office/heights";
import { PX, ZPX } from "../../view/camera/projection";
import { PLAN } from "../../view/timeline";
import { FLOOR, THINGS } from "../effects/thingChunk";
import { buildingUniforms, GONE, vertexHead } from "../place";
import { SHARED } from "../shared";
import { WALL_TOP } from "../solids/rule";
import { GLOW_UNIFORMS, SKY_HERE } from "./chunk";

const f = (n: number): string => (Number.isInteger(n) ? `${n}.` : String(n));

/** how far from the house the light is gone, camera px */
export const REACH = 200;
/** how it falls: gently, most of it near the wall, with no edge where it ends */
const FALL = 2.2;

const FIELD_VERTEX = /* glsl */ `
attribute vec3 aSize, aGoes;
attribute vec2 aCorner;
attribute vec4 aWallN;
uniform vec2 uMid, uHalf;
varying vec2 vAt;
// the three pairs of sides: half a side's way, and the middle of the one of the two on its left
flat varying vec4 vSide0, vSide1, vSide2;
flat varying float vThere, vGrown;
${vertexHead([FLOOR, THINGS])}
${WALL_TOP}
vec2 onScreen(vec3 p) {
  p = aGoes.x < ${f(PIECE.floor + 0.5)} ? floorGrown(p, false) : thingAt(p);
  p.x = fitted(p.x);
  return vec2(dot(p.xz, uRight.xz) * ${f(PX * Math.SQRT2)}, p.y * ${f(ZPX)} - dot(p.xz, uTurnV) * ${f(PX / 2)});
}
// two sides may lie along one line, or one be nothing: one order of every two, else a side would be lost
float leftOf(vec2 a, vec2 b) { return a.x * b.y - a.y * b.x >= 0. ? 1. : -1.; }
void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  // (the first moments: the light comes with the floor)
  vGrown = uIntro < 0. || uStand > .5 ? 1. : popOf((uIntro - ${f(PLAN.floor.at)}) / ${f(PLAN.floor.time)}, ${f(PLAN.floor.damp)});
  if (vGrown < .001) return;
  float high = aSize.y;
  if (aGoes.x > ${f(PIECE.wall - 0.5)}) {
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
  vThere = min(vGrown, 1.) * (1. - goneAt(position.xz + .5 * aSize.xz));
  gl_Position = vec4((mid + vAt - uMid) / uHalf, 0., 1.);
}
`;
const FIELD_FRAGMENT = /* glsl */ `
varying vec2 vAt;
flat varying vec4 vSide0, vSide1, vSide2;
flat varying float vThere, vGrown;
// x: how far from the nearer of two sides, y: how far out of the line it lies on
vec2 from(vec4 side) {
  vec2 g = side.xy, n = normalize(vec2(-g.y, g.x)), p = dot(vAt, n) < 0. ? -vAt : vAt, v = p - side.zw;
  return vec2(length(v - g * clamp(dot(v, g) / max(dot(g, g), 1e-6), -1., 1.)), dot(v, n));
}
void main() {
  vec2 s0 = from(vSide0), s1 = from(vSide1), s2 = from(vSide2);
  float d = max(s0.y, max(s1.y, s2.y)) > 0. ? min(s0.x, min(s1.x, s2.x)) / vGrown : 0.;
  if (d >= ${f(REACH)}) discard;
  gl_FragColor = vec4(vec3(vThere * pow(1. - d / ${f(REACH)}, ${f(FALL)})), 1.);
}
`;
export interface FieldUniforms {
  /** the picture's middle and half its size, camera px, y up */
  uMid: IUniform<Vector2>;
  uHalf: IUniform<Vector2>;
}
export function fieldMaterial(n: FloorNo): ShaderMaterial & { uniforms: FieldUniforms } {
  const own: FieldUniforms = { uMid: { value: new Vector2() }, uHalf: { value: new Vector2(1, 1) } };
  return new ShaderMaterial({
    name: "glow-field",
    vertexShader: FIELD_VERTEX,
    fragmentShader: FIELD_FRAGMENT,
    uniforms: { ...buildingUniforms(n), ...own },
    transparent: true,
    blending: CustomBlending,
    blendEquation: MaxEquation,
    blendSrc: OneFactor,
    blendDst: OneFactor,
    depthTest: false,
    depthWrite: false,
    side: DoubleSide,
  }) as ShaderMaterial & { uniforms: FieldUniforms };
}

/** one triangle over all of what is drawn into */
const ALL = "void main() { gl_Position = vec4(position.xy, 0., 1.); }";
export interface BlurUniforms {
  uFrom: IUniform<Texture | null>;
  /** one point of the picture, along or down */
  uStep: IUniform<Vector2>;
}
/** 13 points by a bell of 2.6, two and two taken at once between them */
const BELL = ((): string => {
  const w = Array.from({ length: 7 }, (_, k) => Math.exp((-k * k) / (2 * 2.6 * 2.6))),
    sum = w.reduce((s, v, k) => s + (k ? 2 * v : v), 0);
  const pairs = [1, 3, 5].map((k) => {
    const both = w[k]! + w[k + 1]!;
    return `c += ${(both / sum).toFixed(6)} * at(${(k + w[k + 1]! / both).toFixed(6)});`;
  });
  return `float c = ${(w[0]! / sum).toFixed(6)} * textureLod(uFrom, vUv, 0.).r; ${pairs.join(" ")}`;
})();
export function blurMaterial(): ShaderMaterial & { uniforms: BlurUniforms } {
  return new ShaderMaterial({
    name: "glow-blur",
    vertexShader: "varying vec2 vUv; void main() { vUv = .5 * position.xy + .5; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: /* glsl */ `
uniform sampler2D uFrom;
uniform vec2 uStep;
varying vec2 vUv;
float at(float k) { return textureLod(uFrom, vUv + k * uStep, 0.).r + textureLod(uFrom, vUv - k * uStep, 0.).r; }
void main() { ${BELL} gl_FragColor = vec4(vec3(c), 1.); }
`,
    uniforms: { uFrom: { value: null }, uStep: { value: new Vector2() } } satisfies BlurUniforms,
    blending: NoBlending,
    depthTest: false,
    depthWrite: false,
  }) as unknown as ShaderMaterial & { uniforms: BlurUniforms };
}

/** Over the sky before anything else is drawn. The noise of half a step keeps so slow a fall from lying in bands. */
export function backMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    name: "glow-back",
    vertexShader: ALL,
    fragmentShader: /* glsl */ `
uniform vec3 uTint;
uniform float uGone;
${GONE}
${SKY_HERE}
void main() {
  float g = glowHere();
  if (g <= 0.) discard;
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5;
  gl_FragColor = vec4(litSky(g) * uTint + noise / 255., 1.);
}
`,
    uniforms: { uTint: SHARED.uTint, uGone: { value: 0 }, ...GLOW_UNIFORMS },
    blending: NoBlending,
    depthTest: false,
    depthWrite: false,
  });
}
