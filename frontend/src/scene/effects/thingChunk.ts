// How the things of a floor move, for the vertex shaders: each grows into its place in the first moments (and while a
// floor is built), hops when a lesson begins, a plant sways. Every vertex knows its thing (aThing), every thing has a
// record in uThings, made once with the floor (things.ts): nothing here costs a list walked in a frame. Tiles, y the
// height. The sums are view/timeline.ts's: change both.
import { HEIGHT_SCALE } from "../../office/storeys";
import { PLAN, SHADE_PART, LAG, WAVE_AGAIN, WAVE_HIGH, WAVE_HOP, type GrowKind } from "../../view/timeline";
import type { VertexPart } from "../place";

/** things in a row of uThings, two points each: a thing's place and flags, then its start, time and spring */
export const THING_ROW = 1024;
/** things in a row of uLive, one point each */
export const LIVE_ROW = 2048;
/** the flags of a record, next to its grow (geom/types.ts GROW, 0..2) */
export const IN_PART = 4;
export const HOPS = 8;

const f = (n: number): string => (Number.isInteger(n) ? `${n}.` : String(n));
const at = (k: GrowKind): string => f(PLAN[k].at);
/** a lean of one radian at one tile over the pot, along the screen's right: a tile of height looks shorter than one across */
const LEAN = HEIGHT_SCALE * Math.cos(Math.PI / 6);

/** The spring of view/timeline.ts, for a shader of one's own too. At its end the cosine is 0: it stops by itself. */
export const POP = /* glsl */ `
float popOf(float p, float damp) {
  return p <= 0. ? 0. : p >= 1. ? 1. : 1. - exp(-damp * p) * cos(7.853981634 * p);
}
`;
// (guarded: more than one part of a shader may bring it)
const GROWTH = /* glsl */ `
#ifndef OFFICE_GROWTH
#define OFFICE_GROWTH
${POP}
float hopOf(float p) {
  return p <= 0. || p >= 1.5 ? 0. : p < 1. ? sin(3.141592654 * p) : ${f(WAVE_AGAIN)} * sin(6.283185307 * (p - 1.));
}
vec4 thingTexel(int id, int k) {
  return texelFetch(uThings, ivec2((id % ${THING_ROW}) * 2 + k, id / ${THING_ROW}), 0);
}
// the ms a thing has been coming; over the end: it stands. b: start, time, damp of it
float sinceOf(int flags, vec4 b) {
  return uIntro < 0. || (flags & 3) == 0 || (uStand > .5 && (flags & ${IN_PART}) != 0) ? 1e9 : uIntro - b.x;
}
// 0: the floor's middle .. 1: its furthest corner (kept in the record of nobody)
float farOf(vec2 at) {
  vec4 a = thingTexel(0, 0);
  return min(1., distance(at, a.xz) / thingTexel(0, 1).x);
}
// what lies on the floor and is the floor: grows from its middle, across the screen a moment ahead of down the screen.
// even: both as across (a rug, a picture on the floor)
vec3 floorGrown(vec3 p, bool even) {
  if (uIntro < 0. || uStand > .5) return p;
  float k = (uIntro - ${at("floor")}) / ${f(PLAN.floor.time)},
    sx = popOf(k, ${f(PLAN.floor.damp)}), sy = even ? sx : popOf(k - ${f(LAG)}, ${f(PLAN.floor.damp)});
  vec2 mid = thingTexel(0, 0).xz, d = p.xz - mid, r = uRight.xz, q = uTurnV * .7071067812;
  if (sx <= 0. || sy <= 0.) return vec3(mid.x, 0., mid.y);
  p.xz = mid + r * sx * dot(d, r) + q * sy * dot(d, q);
  return p;
}
// how much of a shade painted on the floor is there: it comes with the wall that throws it. part: it was seen from floor 2
float shadeGrown(vec2 at, bool part) {
  if (uIntro < 0. || (uStand > .5 && part)) return 1.;
  return clamp((uIntro - ${at("wall")} - ${f(PLAN.wall.spread)} * farOf(at)) / ${f(PLAN.wall.time * SHADE_PART)}, 0., 1.);
}
#endif
`;

/**
 * A thing's own life. Attribute aThing: its row (floats or whole numbers, not normalized), 0: it never moves. thingAt(p)
 * is there for a second point of a vertex too (a line's other end, a leaf's three points): each goes through it alone.
 * thingSize() for a picture put round one point: thingAt() alone would leave it as large as ever.
 */
export const THINGS: VertexPart = {
  name: "things",
  head: /* glsl */ `${GROWTH}
attribute float aThing;
// how large the thing is now, 1: as it is. For what is not a point: a picture turned to the camera, a line's width
float thingSize() {
  int id = int(aThing + .5);
  if (id == 0 || uIntro < 0.) return 1.;
  vec4 b = thingTexel(id, 1);
  return popOf(sinceOf(int(thingTexel(id, 0).w + .5), b) / b.y, b.z);
}
vec3 thingAt(vec3 p) {
  int id = int(aThing + .5);
  if (id == 0) return p;
  vec4 a = thingTexel(id, 0);
  int flags = int(a.w + .5);
  if (uIntro >= 0.) {
    vec4 b = thingTexel(id, 1);
    float v = popOf(sinceOf(flags, b) / b.y, b.z);
    // not there yet: all of it in one point, a wall too (its top would lie on the floor)
    if (v <= 0.) p = a.xyz;
    else if ((flags & 3) == 1) p.y = a.y + (p.y - a.y) * v;
    else p = a.xyz + (p - a.xyz) * v;
  } else if ((flags & ${HOPS}) != 0) {
    float since = uTime - texelFetch(uLive, ivec2(id % ${LIVE_ROW}, id / ${LIVE_ROW}), 0).r;
    p.y += ${f(WAVE_HIGH)} * hopOf(since / ${f(WAVE_HOP / 1000)});
  }
  return p;
}
`,
  body: /* glsl */ `transformed = thingAt(transformed);`,
};

/** The floor itself and what is painted on it: vertices in tiles of the plan. */
export const FLOOR: VertexPart = {
  name: "floor",
  head: GROWTH,
  body: /* glsl */ `transformed = floorGrown(transformed, false);`,
};
/** Rugs, mats, pictures laid on the floor. */
export const RUGS: VertexPart = {
  name: "rugs",
  head: GROWTH,
  body: /* glsl */ `transformed = floorGrown(transformed, true);`,
};
/**
 * The shade under a thing: it does not grow, it comes in with its thing. aThing as in THINGS; the fragment multiplies
 * its alpha by vShade.
 */
export const SHADES: VertexPart = {
  name: "shades",
  head: /* glsl */ `${GROWTH}
attribute float aThing;
varying float vShade;
`,
  body: /* glsl */ `{
  int id = int(aThing + .5);
  vec4 b = thingTexel(id, 1);
  vShade = id == 0 || uIntro < 0. ? 1. : clamp(sinceOf(int(thingTexel(id, 0).w + .5), b) / (b.y * ${f(SHADE_PART)}), 0., 1.);
}`,
};

/**
 * vec3 swayed(vec3 p, float seed, float rim): a point of a plant in the air of the room. rim: the height of its pot's
 * edge, under it nothing moves. BEFORE thingAt: a plant still growing does not swing wider. One part of a shader's
 * head, it changes nothing by itself.
 */
export const SWAY: VertexPart = {
  name: "sway",
  head: /* glsl */ `
vec3 swayed(vec3 p, float seed, float rim) {
  if (uSway <= 0. || p.y <= rim) return p;
  float q = 1.7 * seed, lean = .028 * sin(1.25 * uTime + q) + .01 * sin(2.9 * uTime + 2.3 * q);
  p.xz += uRight.xz * (${f(LEAN)} * (p.y - rim) * lean);
  return p;
}
`,
  body: "",
};
