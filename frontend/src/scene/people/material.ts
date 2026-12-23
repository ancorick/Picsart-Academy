// The three materials of the crowd over one set of instances: the blot under each of them, the robot dressed in the
// fragment shader, and once more its depth alone (their edges are soft: colour is blended, depth is written after it).
//   aA  x, y, z of the feet, world units (y with the seat's lift and the hop) | uid: the row of what they wear
//   aB  the frame | how large, 1: as it is | dL, dR (card.ts), tiles towards the camera
//   aC  the layer of their close cell, -1: none | how much higher they stand on their wheels | under what they stay, world units | how much of them is seen, 0..1
import { CustomBlending, OneFactor, OneMinusSrcAlphaFactor, ShaderMaterial } from "three";
import { FIRST_SEATED } from "../../config/robotFrames";
import { WEAR } from "../../config/wear";
import { HEIGHT_SCALE } from "../../office/storeys";
import { WORLD_ZOOM } from "../../view/camera/projection";
import { NO_THING, SOFT_UNIT } from "../../view/robots/tables";
import * as T from "../../view/robots/types";
import { SHARED } from "../shared";
import { HALF } from "./card";
import type { RobotTextures } from "./textures";

/** world units across the screen for a px of the robot's own pictures: 465 of them are 80.625 px of the map */
export const PP = 80.625 / 465 / WORLD_ZOOM;
/** the blot on the floor: over a rug, under a ring (tiles) */
const BLOT_UP = 0.014;
const f = (n: number): string => (Number.isInteger(n) ? `${n}.` : String(n));

const COMMON = /* glsl */ `
precision highp float; precision highp int; precision highp sampler2DArray; precision highp isampler2D; precision highp usampler2D;
#define THINGS ${WEAR.length}
#define MOST ${T.OUTFIT_MAX}
uniform isampler2D uFrames; uniform sampler2D uInfo; uniform usampler2D uOutfits;
int thingAt(int row, int k) { return int(texelFetch(uOutfits, ivec2(k >> 2, row), 0)[k & 3]); }
`;
const INSTANCE = /* glsl */ `
attribute vec4 aA, aB, aC;
// how much nearer than their feet a point so far (world units, on the screen) from them is: an upright card, moved
float ahead(vec2 off) { return off.y * .57735027 + mix(aB.z, aB.w, off.x / ${f(2 * HALF)} + .5) * 1.15470054; }
`;

const BLOT_V = /* glsl */ `
${COMMON}${INSTANCE}
varying vec2 vAt; flat varying float vSeen;
void main() {
  vSeen = aC.w;
  vec2 e = vec2(position.x * 2. - 1., position.y - 1.);
  vAt = e;
  bool seated = aB.x > ${f(FIRST_SEATED - 0.5)};
  float r = (seated ? ${f(9 / WORLD_ZOOM / 0.84)} : ${f(11.4 / WORLD_ZOOM)}) * aB.y;
  vec4 mv;
  if (seated) {
    // (on the seat: in the plane of the card itself, else the seat would hide it)
    vec2 off = e * vec2(r, r * .5);
    mv = viewMatrix * vec4(aA.xyz, 1.);
    mv.xyz += vec3(off, ahead(off) - .01);
  } else mv = viewMatrix * vec4(aA.xyz + vec3(e.x * r, ${f(BLOT_UP * HEIGHT_SCALE)}, e.y * r), 1.);
  gl_Position = projectionMatrix * mv;
}`;
const BLOT_F = /* glsl */ `
uniform vec3 uTint; varying vec2 vAt; flat varying float vSeen;
void main() {
  float r = length(vAt);
  if (r >= 1.) discard;
  float a = .2 * (r < .6 ? mix(1., .55, r / .6) : .55 * (1. - r) / .4);
  gl_FragColor = vec4(vec3(${f(30 / 255)}, ${f(40 / 255)}, ${f(70 / 255)}) * uTint * a, a) * vSeen;
}`;

// A picture's px here are those of the robot's half-size picture, from its top left corner.
const BODY_V = /* glsl */ `
${COMMON}${INSTANCE}
uniform float uCamPx;
varying vec2 vHp; flat varying ivec4 vWho; flat varying float vLod, vSeen;
invariant gl_Position;
void main() {
  int frame = int(aB.x + .5), row = int(aA.w + .5), n = 0;
  vec4 info = texelFetch(uInfo, ivec2(frame, 0), 0), box = vec4(0., 0., info.xy);
  for (; n < MOST; n++) {
    int t = thingAt(row, n);
    if (t == ${NO_THING}) break;
    vec4 b = vec4(texelFetch(uFrames, ivec2(frame * ${T.RECT_TEXELS}, t & 255), 0));
    if (b.z > 0.) { box.xy = min(box.xy, b.xy); box.zw = max(box.zw, b.xy + b.zw); }
  }
  float y = position.y < .5 ? box.y : position.y < 1.5 ? min(info.w, box.w) : box.w;
  vHp = vec2(mix(box.x, box.z, position.x), y);
  vec2 off = vec2(vHp.x - info.z, info.w - vHp.y) * ${f(PP * 2)} * aB.y;
  float z = ahead(off);
  // what is under the feet (soles, a shoe's shade) lies on the floor
  if (off.y < 0. && frame < ${FIRST_SEATED}) z = max(z, -off.y * 1.7320508 + .02);
  off.y += aC.y;
  // (moved towards the camera along the way of sight it rises: floor 1's people do not come through floor 2)
  z = min(z, (aC.z - aA.y - off.y * .8660254) * 2.);
  vec4 mv = viewMatrix * vec4(aA.xyz, 1.);
  mv.xyz += vec3(off, z);
  gl_Position = projectionMatrix * mv;
  vSeen = aC.w;
  vWho = ivec4(row, n, frame, int(floor(aC.x + .5)));
  // points of the screen for one px of the half-size picture; a little sharper than right, as a canvas draws it
  vLod = -log2(${f(PP * 2 * WORLD_ZOOM)} * aB.y / uCamPx) - .6;
}`;

const BODY_F = /* glsl */ `
${COMMON}
uniform sampler2DArray uBase, uShine, uAux, uClose; uniform sampler2D uPaint, uKeep;
uniform vec2 uLevels; uniform vec3 uTint;
varying vec2 vHp; flat varying ivec4 vWho; flat varying float vLod, vSeen;
vec3 toLinear(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 toScreen(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec4 closely(int frame) {
  vec2 uv = (vHp + texelFetch(uInfo, ivec2(frame, 1), 0).xy) * 2. / vec2(${f(T.CELL_W)}, ${f(T.CELL_H)});
  if (any(lessThan(uv, vec2(0.))) || any(greaterThan(uv, vec2(1.)))) return vec4(0.);
  return textureLod(uClose, vec3(uv, float(vWho.w)), clamp(vLod + 1., 0., ${f(T.CELL_LEVELS - 1)}));
}
vec4 dressed(int frame) {
  // (the levels' own numbers: 0 is the half size, the finest there is may be a coarser one)
  float lod = clamp(vLod - uLevels.x, 0., uLevels.y), m = .5 * exp2(ceil(lod + uLevels.x));
  vec2 size = texelFetch(uInfo, ivec2(frame, 0), 0).xy;
  // (cut tight: beyond its edge the last row would go on)
  bool own = all(greaterThanEqual(vHp, vec2(0.))) && all(lessThanEqual(vHp, size));
  vec4 o = own ? textureLod(uBase, vec3(vHp / vec2(${f(T.BASE_W)}, ${f(T.BASE_H)}), float(frame)), lod) : vec4(0.);
#ifndef DEPTH_ONLY
  int behind = texelFetch(uInfo, ivec2(frame, 1), 0).z > .5 ? THINGS : 0, whose = -1;
  float near = 0.;
#endif
  for (int k = 0; k < vWho.y; k++) {
    int worn = thingAt(vWho.x, k), t = worn & 255;
    vec4 b = vec4(texelFetch(uFrames, ivec2(frame * ${T.RECT_TEXELS}, t), 0));
    vec2 q = vHp - b.xy;
    if (b.z < .5 || q.x < 0. || q.y < 0. || q.x > b.z || q.y > b.w) continue;
    ivec4 p = texelFetch(uFrames, ivec2(frame * ${T.RECT_TEXELS} + 1, t), 0);
    q = clamp(q, vec2(m), ceil(b.zw / 8.) * 8. - m);
    vec3 uv = vec3((q + vec2(p.yz)) / ${f(T.PAGE)}, float(p.x));
    vec4 s = textureLod(uShine, uv, lod);
    if (s.a < .004) continue;
#ifdef DEPTH_ONLY
    o.a = s.a + o.a * (1. - s.a);
#else
    vec2 x = textureLod(uAux, uv, lod).rg;
    float a = s.a;
    if (whose >= 0) {
      float v = (x.g - near + texelFetch(uKeep, ivec2(t, whose + behind), 0).r) / ${f(SOFT_UNIT)};
      if (v <= 0.) continue;
      a *= min(v, 1.);
    }
    vec3 rgb = s.rgb / s.a;
    int c = (worn >> 8) * 2;
    vec3 light = 2. * x.r * x.r * texelFetch(uPaint, ivec2(c, t), 0).rgb;
    ivec4 p2 = texelFetch(uFrames, ivec2(frame * ${T.RECT_TEXELS} + 2, t), 0);
    if (p2.w > 0) {
      float e = textureLod(uAux, vec3((q + vec2(p2.yz)) / ${f(T.PAGE)}, float(p2.x)), lod).r;
      light += 2. * e * e * texelFetch(uPaint, ivec2(c + 1, t), 0).rgb;
    }
    if (light.r + light.g + light.b > 0.) rgb = toScreen(min(vec3(1.), toLinear(rgb) + light));
    o = vec4(rgb * a, a) + o * (1. - a);
    if (a > .5) { whose = t; near = max(near, x.g); }
#endif
  }
  return o;
}
void main() {
  vec4 o = vWho.w >= 0 ? closely(vWho.z) : dressed(vWho.z);
#ifdef DEPTH_ONLY
  if (o.a * vSeen < .5) discard;
  gl_FragColor = vec4(0.);
#else
  if (o.a < .02) discard;
  gl_FragColor = vec4(o.rgb * uTint, o.a) * vSeen;
#endif
}`;

export interface CrowdMaterials {
  readonly blot: ShaderMaterial;
  readonly body: ShaderMaterial;
  readonly depth: ShaderMaterial;
}
export function crowdMaterials(textures: RobotTextures): CrowdMaterials {
  const uniforms = { ...textures.uniforms, uTint: SHARED.uTint, uCamPx: SHARED.uCamPx };
  const blended = (name: string, vertexShader: string, fragmentShader: string): ShaderMaterial =>
    new ShaderMaterial({
      name,
      uniforms,
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      blending: CustomBlending,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      premultipliedAlpha: true,
    });
  const depth = blended("people-depth", BODY_V, BODY_F);
  depth.defines = { DEPTH_ONLY: "" };
  depth.colorWrite = false;
  depth.depthWrite = true;
  return { blot: blended("people-blots", BLOT_V, BLOT_F), body: blended("people", BODY_V, BODY_F), depth };
}
