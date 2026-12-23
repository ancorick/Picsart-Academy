// The light behind the house as every shader reads it: a small picture a storey (floorGlow.ts) says how strong it is at a
// point of the screen, 0..1. Whoever fades into the sky (floor 1's rest, going to floor 2) fades into skyHere(), the sky
// with its light, else it would stand in it as a dark patch.
import { DataTexture, LinearFilter, Vector4, type IUniform, type Texture } from "three";
import { FEATURES } from "../../config/features";
import type { FloorNo, Rgb } from "../../config/types";

/** its colour by the wall and far from it, and how much of the first there is by the wall */
const NEAR: Rgb = [132, 160, 222];
const FAR: Rgb = [84, 118, 196];
const STRENGTH = 0.24;

const black = (): Texture => {
  const t = new DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  t.minFilter = t.magFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
};
export interface GlowUniforms {
  map: IUniform<Texture>;
  /** gl_FragCoord.xy * xy + zw: the place in the picture. Its edge is dark: whatever is off it has no light */
  at: IUniform<Vector4>;
}
const storey = (): GlowUniforms => ({ map: { value: black() }, at: { value: new Vector4() } });
export const glowU: Readonly<Record<FloorNo, GlowUniforms>> = { 1: storey(), 2: storey() };
/** no picture any more (null), or this one */
export function showGlow(n: FloorNo, map: Texture | null): void {
  glowU[n].map.value = map ?? NONE;
}
const NONE = black();
/** the names the shaders know them by */
export const GLOW_UNIFORMS = { uGlow1: glowU[1].map, uGlow2: glowU[2].map, uGlowAt1: glowU[1].at, uGlowAt2: glowU[2].at };

const vec3 = (c: Rgb): string => `vec3(${c.map((v) => (v / 255).toFixed(6)).join(", ")})`;
/** For a fragment shader, after SKY (scene/place.ts GONE). */
export const SKY_HERE = FEATURES.backGlow
  ? /* glsl */ `
uniform sampler2D uGlow1, uGlow2;
uniform vec4 uGlowAt1, uGlowAt2;
float glowHere() {
  // both storeys' light as one: the stronger, with no crease where they are the same
  vec2 g = vec2(textureLod(uGlow1, gl_FragCoord.xy * uGlowAt1.xy + uGlowAt1.zw, 0.).r, textureLod(uGlow2, gl_FragCoord.xy * uGlowAt2.xy + uGlowAt2.zw, 0.).r);
  g *= g;
  return min(1., sqrt(sqrt(dot(g, g))));
}
vec3 litSky(float g) { return mix(SKY, mix(${vec3(FAR)}, ${vec3(NEAR)}, g), ${STRENGTH} * g); }
vec3 skyHere() { return litSky(glowHere()); }
`
  : "vec3 skyHere() { return SKY; }\n";
