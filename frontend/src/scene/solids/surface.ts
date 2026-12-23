// What a surface has on it, worked out by the fragment, no textures: felt's fine speckle and grey marble. The old map
// laid both by the screen (a dot a device pixel); here they lie on the thing and turn with it, a dot still is about a
// pixel large at any zoom.
import { SURFACE } from "../../office/geom/types";

/** a tile of the old marble's picture, tiles of the floor, and its pixels */
const STONE_TILE = 1.131,
  STONE_PX = 160;
/** the old speckle: 1400 dots thrown on 96 x 96 pixels */
const COVERED = 1 - Math.exp(-1400 / (96 * 96));

/** Fragment head. surfaced(rgb, dark): dark: SHADING's k, the stone goes darker as it turns from the light. */
export const SURFACES = /* glsl */ `
uniform float uDetail;
varying vec4 vShade;
varying vec3 vAt, vOut;
uint mixed(ivec2 at) {
  uvec2 v = uvec2(at + 32768) * uvec2(1597334677u, 3812015801u);
  uint h = (v.x ^ v.y) * 1597334677u;
  h ^= h >> 15;
  h *= 2246822519u;
  return h ^ (h >> 13);
}
float dice(ivec2 at) { return float(mixed(at) & 0xffffu) / 65535.; }
// a point of the surface in its own plane, and how much of it a pixel covers
vec4 onFace(vec3 width) {
  vec3 n = abs(vOut);
  return n.y >= n.x && n.y >= n.z ? vec4(vAt.xz, width.xz) : n.x > n.z ? vec4(vAt.zy, width.zy) : vec4(vAt.xy, width.xy);
}
// -: so much black over the colour, +: so much white
float grainAt(vec4 at) {
  vec2 cell = exp2(floor(log2(max(at.zw, vec2(1e-5)))));
  uint h = mixed(ivec2(floor(at.xy / cell)));
  float r = float(h & 0xffffu) / (65535. * ${COVERED.toFixed(4)}), s = float(h >> 16) / 65535.;
  return r > 1. ? 0. : r < .5 ? -.05 - .08 * s : .04 + .07 * s;
}
float cloud(vec2 p) {
  vec2 i = floor(p), k = p - i;
  k = k * k * (3. - 2. * k);
  ivec2 at = ivec2(i);
  return mix(mix(dice(at), dice(at + ivec2(1, 0)), k.x), mix(dice(at + ivec2(0, 1)), dice(at + ivec2(1, 1)), k.x), k.y);
}
// the veins lie where this is a half
float veined(vec2 p) { return .7 * cloud(p / 44. + 7.) + .3 * cloud(p / 17. + 90.); }
vec3 stoneAt(vec4 at) {
  vec2 p = at.xy * ${(STONE_PX / STONE_TILE).toFixed(3)};
  float wide = max(at.z, at.w) * ${(STONE_PX / STONE_TILE).toFixed(3)}, fine = clamp(1.6 - wide * .5, 0., 1.);
  vec3 c = vec3(207., 208., 206.) / 255.;
  float v = .75 * cloud(p / 40.) + .25 * cloud(p / 19. + 40.);
  c = mix(c, (v < .5 ? vec3(150., 152., 150.) : vec3(232., 232., 230.)) / 255., abs(v - .5) * .95);
  // (over its slope: a vein is as thin where the clouds are flat)
  float at0 = veined(p), slope = length(vec2(veined(p + vec2(1., 0.)), veined(p + vec2(0., 1.))) - at0),
    away = abs(at0 - .5) / max(slope, .004);
  c = mix(c, vec3(120., 122., 122.) / 255., clamp((.8 - away) / max(wide, .3) + .5, 0., 1.) * .65 * min(1., 1.3 / max(wide, .3)) * smoothstep(.35, .5, cloud(p / 60. + 13.)));
  float dot = dice(ivec2(floor(p / 1.6)));
  return mix(c, vec3(110., 112., 112.) / 255., dot > .955 ? (dot - .955) * 7.5 * fine : 0.);
}
vec3 surfaced(vec3 c, float dark, vec3 width) {
  if (uDetail < .5 || vShade.z < .5) return c;
  vec4 at = onFace(width);
  if (vShade.z > ${SURFACE.marble}. - .5) return mix(stoneAt(at), vec3(20., 22., 26.) / 255., max(0., .95 - dark) * .7);
  float g = grainAt(at);
  return g < 0. ? c * (1. + g) : c + g * (1. - c);
}
`;
