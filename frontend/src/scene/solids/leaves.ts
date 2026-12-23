// The plants' leaves: one strip an instance, bent and widened in the picture's plane as the old map painted them
// (plants.js), each with a stripe, a vein, a gloss or an edge of its own as the strip's second layer.
import { BufferAttribute, DoubleSide, InstancedBufferAttribute, InstancedBufferGeometry, ShaderMaterial } from "three";
import type { FloorNo } from "../../config/types";
import { LEAF, type LeafBuffers } from "../../office/geom/types";
import { SWAY, THINGS } from "../effects/thingChunk";
import { SKY_HERE } from "../glow/chunk";
import { buildingUniforms, GONE, vertexHead } from "../place";
import { NOWHERE } from "./rule";

/** where along a leaf the pairs of points are: one of them a third of the way, where a sword is widest */
const ALONG = [0, 0.17, 0.33, 0.5, 0.67, 0.84, 1] as const;
/** a camera pixel, world units */
const PX = 1 / 42.4264;
/** half the width of a leaf w tiles wide: it was w * 30 camera pixels across, whatever way it lay */
const HALF = 15 * PX;
/**
 * The old map drew a plant as a sheet through its pot's nearest corner: before the pot, with what hangs behind it, and
 * not past a wall it leans on. So far is the sheet from the pot's middle, tiles, and so much of a leaf's own depth goes.
 */
const SHEET = 0.34,
  FLAT = 0.85;
/** a pot is a thing of its own, its leaves begin no further from its middle; what grows in a sofa or on a desk stays as it is */
const OWN_POT = 0.4;
/** aSize.w of a leaf that is not to be seen (an item the editor carries) */
export const LEAF_OFF = -1;

export function leafGeometry(b: LeafBuffers): InstancedBufferGeometry {
  const g = new InstancedBufferGeometry(),
    N = ALONG.length,
    strip = new Float32Array(2 * N * 2 * 3),
    index: number[] = [];
  for (let layer = 0, v = 0; layer < 2; layer++)
    for (let k = 0; k < N; k++)
      for (const side of [-1, 1]) {
        if (k + 1 < N && side < 0) index.push(v, v + 1, v + 2, v + 2, v + 1, v + 3);
        strip.set([ALONG[k]!, side, layer], 3 * v++);
      }
  g.setAttribute("position", new BufferAttribute(strip, 3));
  g.setIndex(index);
  const each = (name: string, data: Float32Array | Uint8Array | Uint16Array, size: number, unit = false): void => {
    g.setAttribute(name, new InstancedBufferAttribute(data, size, unit));
  };
  each("aBase", b.base, 3);
  each("aMid", b.mid, 3);
  each("aTip", b.tip, 3);
  each("aSize", b.size, 4);
  each("aFill", b.color, 4, true);
  each("aLine", b.line, 4, true);
  each("aShape", b.shape, 2);
  each("aThing", b.aThing, 1);
  g.instanceCount = b.count;
  return g;
}

const is = (code: number): string => `(aShape.x > ${code - 0.5} && aShape.x < ${code + 0.5})`;
const VERTEX = /* glsl */ `
attribute vec3 aBase, aMid, aTip;
attribute vec4 aSize, aFill, aLine;
attribute vec2 aShape;
varying vec3 vLeaf;
flat varying float vGone;
${vertexHead([THINGS, SWAY])}
vec3 seen(vec3 p) {
  p = thingAt(swayed(p, aSize.y, aSize.z));
  p.x = fitted(p.x);
  return (modelViewMatrix * vec4(p, 1.)).xyz;
}
// how much nearer to the eye than it stands a point of a leaf is drawn
float onSheet(vec2 p, vec2 pot) {
  vec2 eye = vec2(modelViewMatrix[0].z, modelViewMatrix[2].z);
  float l = max(length(eye), .2);
  return distance(aBase.xz, pot) > ${OWN_POT} ? 0. : (${SHEET} - dot(p - pot, eye) / l) / l * ${FLAT};
}
void main() {
  float s = position.x, side = position.y, w = aSize.x * ${HALF.toFixed(6)}, half_ = w, nearer = 0.;
  bool second = position.z > .5, there = aSize.w > -.5;
  vec3 a = seen(aBase), t = seen(aTip), m = seen(aMid);
  vec2 d = t.xy - a.xy, pot = thingTexel(int(aThing + .5), 0).xz;
  a.z += onSheet(aBase.xz, pot);
  t.z += onSheet(aTip.xz, pot);
  float l = length(d);
  vec2 n = l > 1e-6 ? vec2(-d.y, d.x) / l : vec2(1., 0.), p = a.xy + d * s;
  float px = ${PX.toFixed(6)};
  vLeaf = aFill.rgb;
  if ${is(LEAF.stem)} {
    half_ = max(.3 * px, w);
    there = there && !second;
  } else if ${is(LEAF.blade)} {
    p = mix(mix(a.xy, m.xy, s), mix(m.xy, t.xy, s), s);
    // (across the bent strip, not across its chord)
    vec2 way = mix(m.xy - a.xy, t.xy - m.xy, s);
    n = dot(way, way) > 1e-12 ? normalize(vec2(-way.y, way.x)) : n;
    half_ = second ? max(.15 * px, w * .35) : max(.3 * px, w);
  } else if ${is(LEAF.sword)} {
    // its edge is a line round it: the wider leaf behind, in the line's colour
    float W = max(.8 * px, w), edge = max(.2 * px, .14 * W);
    half_ = (s < .33 ? mix(.5, 1., s / .33) : (1. - s) / .67) * W + (second ? edge : -edge);
    half_ = max(half_, 0.);
    nearer = second ? -.004 : 0.;
  } else if (second) {
    p = a.xy + d * .85 * s;
    half_ = max(.15 * px, w * .18 * .5);
  } else {
    float W = w * (${is(LEAF.heart)} ? 1.25 : ${is(LEAF.arrow)} ? 1.1 : 1.), k = 2. * s * (1. - s);
    vec2 mid = aSize.w > .5 ? m.xy : a.xy + d * .45;
    p = (1. - s) * (1. - s) * a.xy + k * mid + s * s * t.xy;
    half_ = k * W;
    if ${is(LEAF.arrow)} {
      // from its two barbs behind the stalk's end
      half_ += (1. - s) * (1. - s) * .9 * W;
      p -= (1. - s) * (1. - s) * .12 * d;
    }
  }
  if (second) {
    if (aLine.a > .5) vLeaf = aLine.rgb;
    else if (aShape.y > .5) vLeaf = mix(aFill.rgb, vec3(1.), .28);
    else there = false;
    if (nearer == 0.) nearer = .004;
  }
  vGone = goneAt(pot);
  if (!there) {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(${NOWHERE}, 1.);
    return;
  }
  gl_Position = projectionMatrix * vec4(p + n * side * half_, mix(a.z, t.z, s) + nearer, 1.);
}`;
const FRAGMENT = /* glsl */ `
uniform vec3 uTint;
uniform float uGone;
varying vec3 vLeaf;
flat varying float vGone;
${GONE}
${SKY_HERE}
void main() { gl_FragColor = vec4((vGone > 0. ? mix(vLeaf, skyHere(), vGone) : vLeaf) * uTint, 1.); }`;

export function leafMaterial(n: FloorNo): ShaderMaterial {
  return new ShaderMaterial({ name: "leaves", uniforms: buildingUniforms(n), vertexShader: VERTEX, fragmentShader: FRAGMENT, side: DoubleSide });
}
