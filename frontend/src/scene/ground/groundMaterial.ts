// The floors' own shader: one mesh a storey, everything mixed for each pixel in the order the old canvas painted it:
// boards, the room's colour, seams, the walls' shade, the windows' light, the platform; then what is new, the cast
// shadows. Numbers and alphas are the old ones, colours plain sRGB (90-gaps-contradictions.md 1.1).
import { ShaderMaterial, UniformsLib, UniformsUtils, Vector3, type IUniform, type Texture } from "three";
import type { FloorNo, Rgb } from "../../config/types";
import { SEAM_STEP, SEAM_W } from "../../office/ground/coverings";
import { SHADE_STOPS } from "../../office/ground/shade";
import { SUN, SUN_LIGHT, SUN_STOPS, windowSpans } from "../../office/ground/windows";
import { FLOOR } from "../effects/thingChunk";
import { SKY_HERE } from "../glow/chunk";
import { buildingUniforms, GONE, vertexBody, vertexHead } from "../place";
import { blank } from "./textures";

/** a printed number for GLSL: always with its point */
export const f = (n: number): string => (Number.isInteger(n) ? `${n}.` : String(n));
export const vec3 = (c: Rgb | readonly [number, number, number]): string => `vec3(${c.map((v) => (v / 255).toFixed(6)).join(", ")})`;

/** the boards' picture lies once in this many tiles, from the plan's corner */
const OAK_TILES = 4;
/** what the cast shadows take of the floor's light (90-gaps-contradictions.md 2.2) */
const CAST = 0.22;
/** spans of windows the shader has room for: floor 1 has the most */
const SPANS = 6;
/** below this the windows' light is not drawn at all, as on the old map */
const DIM = 0.02;

/** Both storeys' materials hold it: the picture arrives once. */
export const uOak: IUniform<Texture> = { value: blank([74, 65, 61]) };

const [S0, S1, S2] = SHADE_STOPS as readonly [(typeof SHADE_STOPS)[number], (typeof SHADE_STOPS)[number], (typeof SHADE_STOPS)[number]];
const [L0, L1, L2] = SUN_STOPS as readonly [(typeof SUN_STOPS)[number], (typeof SUN_STOPS)[number], (typeof SUN_STOPS)[number]];
const stop = (s: (typeof SHADE_STOPS)[number]): string => `vec4(${vec3(s.c)}, ${f(s.a)})`;

/** Cast shadows for what lies on the floor: the vertex's part (after `transformed` is whole), the fragment's, the factor. */
export const SHADOWED = {
  vertexHead: `#include <common>\n#include <shadowmap_pars_vertex>`,
  vertex: /* glsl */ `
  vec3 objectNormal = vec3(0., 1., 0.);
  #include <defaultnormal_vertex>
  #include <project_vertex>
  vec4 worldPosition = modelMatrix * vec4(transformed, 1.);
  worldPosition.xyz += uAside;
  #include <shadowmap_vertex>`,
  fragmentHead: `#include <common>\n#include <packing>\n#include <lights_pars_begin>\n#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>\nuniform float uShade;`,
  factor: `(1. - ${f(CAST)} * uShade * (1. - getShadowMask()))`,
  /** (merged = copied: three's own only. Shared objects are put in after) */
  uniforms: () => UniformsUtils.merge([UniformsLib.lights]) as Record<string, IUniform>,
};

const VARYINGS = /* glsl */ `
varying vec4 vBase, vTint, vOver, vSeam, vWall;
varying vec2 vPlan, vOak, vGrid;
varying float vCome, vSunny;
flat varying vec4 vBack;
flat varying float vLean;
`;
const VERTEX = /* glsl */ `
${SHADOWED.vertexHead}
attribute vec4 aBase, aTint, aOver, aSeam, aWall, aAlong;
attribute vec2 aGrid, aLies;
${VARYINGS}
${vertexHead([FLOOR])}
float ease01(float k) { k = clamp(k, 0., 1.); return k * k * (3. - 2. * k); }
void main() {
  vBase = aBase; vTint = aTint; vOver = aOver; vSeam = aSeam;
  vPlan = position.xz;
  // (the boards are not stretched with the part under floor 2)
  vOak = vec2(fitted(position.x) - fitted(0.), position.z);
  vGrid = aGrid;
  vSunny = aLies.x;
  vCome = shadeGrown(position.xz, aLies.y > .5);
  // as much as the wall of that side has risen: the shade and its wall are there together (n e s w)
  vBack = vec4(ease01(uTurnV.y / .7), ease01(-uTurnV.x / .7), ease01(-uTurnV.y / .7), ease01(uTurnV.x / .7));
  // The old canvas ran its fades along the screen, square to it, not to the wall: they lean the more the further from the
  // wall's middle. One half of a long wall has its strip dark all over, the other none: the known look, kept.
  // I, J: a tile of the plan's axes on the screen; ij: how far they are from square
  vec2 I = vec2(uTurn.x - uTurn.y, .5 * (uTurn.x + uTurn.y)), J = vec2(-uTurn.x - uTurn.y, .5 * (uTurn.x - uTurn.y));
  float ij = dot(I, J), ni = ij / dot(J, J), ei = ij / dot(I, I);
  vWall = aWall + aAlong * vec4(ni, -ei, -ni, ei);
  vec2 D = ${f(SUN.slant)} * I + ${f(SUN.long)} * J;
  vLean = dot(I, D) / dot(D, D);
  vec3 transformed = position;
  ${vertexBody([FLOOR])}
  ${SHADOWED.vertex}
}
`;
const FRAGMENT = /* glsl */ `
${SHADOWED.fragmentHead}
uniform sampler2D uOak;
uniform vec3 uTint, uWin[${SPANS}];
uniform float uSun, uGone;
${VARYINGS}
${GONE}
${SKY_HERE}
// how much of a stripe a..b lies in a pixel w wide round x: an edge as a canvas smooths it
float cover(float x, float a, float b, float w) { return clamp((min(x + .5 * w, b) - max(x - .5 * w, a)) / w, 0., 1.); }
void main() {
  // (asked for before any branch: inside one they are not defined)
  vec2 gridW = max(fwidth(vGrid), 1e-6);
  float planW = max(fwidth(vPlan.x), 1e-6);
  vec3 c = mix(vBase.rgb, texture2D(uOak, vOak / ${f(OAK_TILES)}).rgb, vBase.a);
  c = mix(c, vTint.rgb, vTint.a);
  if (vSeam.a > .5) {
    // the nearest seam each way; the first is a tile from the edge
    vec2 k = floor(vGrid / ${f(SEAM_STEP)} + .5), g = vGrid - k * ${f(SEAM_STEP)};
    float x = k.x > .5 ? cover(g.x, 0., ${f(SEAM_W)}, gridW.x) : 0., y = k.y > .5 ? cover(g.y, 0., ${f(SEAM_W)}, gridW.y) : 0.;
    c = mix(c, vSeam.rgb, max(x, y));
  }
  for (int i = 0; i < 4; i++) {
    float t = vWall[i];
    if (t >= 1. || vBack[i] <= 0.) continue;
    vec4 s = t < ${f(S1.t)} ? mix(${stop(S0)}, ${stop(S1)}, max(t, 0.) / ${f(S1.t)}) : mix(${stop(S1)}, ${stop(S2)}, (t - ${f(S1.t)}) / ${f(S2.t - S1.t)});
    c = mix(c, s.rgb, s.a * vBack[i] * vCome);
  }
  float sun = uSun * vCome;
  if (vSunny > .5 && sun >= ${f(DIM)}) {
    float t = (vPlan.y - ${f(SUN.y)}) / ${f(SUN.long)}, x = vPlan.x - ${f(SUN.slant)} * t, on = 0., lean = 0.;
    if (t > 0. && t < 1.) {
      for (int i = 0; i < ${SPANS}; i++) {
        float from = x - uWin[i].x, wide = uWin[i].y - uWin[i].x, pane = wide / max(uWin[i].z, 1.), at = mod(from, pane);
        if (from > 0. && from < wide) { lean = (at - .5 * pane) * vLean; on = cover(at, ${f(SUN.frame)}, pane - ${f(SUN.frame)}, planW); }
      }
      t = clamp(t + lean, 0., 1.);
      float h = t < ${f(L1.t)} ? t / ${f(L1.t)} : (t - ${f(L1.t)}) / ${f(L2.t - L1.t)};
      vec2 a = (t < ${f(L1.t)} ? mix(vec2(${f(L0.grey)}, ${f(L0.light)}), vec2(${f(L1.grey)}, ${f(L1.light)}), h)
        : mix(vec2(${f(L1.grey)}, ${f(L1.light)}), vec2(${f(L2.grey)}, ${f(L2.light)}), h)) * on * sun;
      // the boards' own colour goes first ("saturation" with a grey), then white light on them ("screen"): yellow else
      c = mix(c, vec3(dot(c, vec3(.3, .59, .11))), a.x);
      c = mix(c, 1. - (1. - c) * (1. - ${vec3(SUN_LIGHT)}), a.y);
    }
  }
  c = mix(c, vOver.rgb, vOver.a);
  c = c * ${SHADOWED.factor};
  float gone = goneAt(vPlan);
  if (gone > 0.) c = mix(c, skyHere(), gone);
  gl_FragColor = vec4(c * uTint, 1.);
}
`;

export function groundMaterial(n: FloorNo): ShaderMaterial {
  const windows = windowSpans(n), own = buildingUniforms(n);
  const m = new ShaderMaterial({
    name: "ground",
    vertexShader: VERTEX,
    fragmentShader: FRAGMENT,
    lights: true,
    uniforms: SHADOWED.uniforms(),
  });
  Object.assign(m.uniforms, own, {
    uOak,
    uWin: { value: Array.from({ length: SPANS }, (_, k) => new Vector3(...(windows[k] ?? [0, 0, 1]))) },
  });
  return m;
}
