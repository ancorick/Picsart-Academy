// The materials of a floor's solids: Lambert's, lit by the scene's own lights, but with the old map's shades. What the
// lights are about to multiply a colour with is taken out of it first, so the picture is the old one to the last unit at
// every turn, wherever the lights stand; what they add of their own (a shadow, should solids ever receive them) stays.
import { FrontSide, MeshDepthMaterial, MeshLambertMaterial, RGBADepthPacking, type IUniform } from "three";
import type { FloorNo } from "../../config/types";
import { THINGS } from "../effects/thingChunk";
import { SKY_HERE } from "../glow/chunk";
import { GONE, patchBuilding, patchDepth, type VertexPart } from "../place";
import { NO_RULE, RULE } from "./rule";
import { BAG_STEPS, SHADING } from "./shade";
import { SURFACES } from "./surface";

/** What is a floor's own and not of its storey: the panes' table goes with the floor's buffers. */
export interface FloorOwn {
  uPanes: IUniform<Float32Array>;
}
/** 1: speckle and marble; 0 on Low */
export const uDetail: IUniform<number> = { value: 1 };

const COLOUR = /* glsl */ `
diffuseColor = vColor;
if (vShade.x > 0.) diffuseColor.rgb *= min(floor(vShade.x * ${BAG_STEPS}. + .5) / ${BAG_STEPS}., 1.);
diffuseColor.rgb = surfaced(diffuseColor.rgb, vShade.y, fwidth(vAt)) * vShade.w;
float gone = goneAt(vAt.xz);
#ifdef OPAQUE
if (gone > 0.) diffuseColor.rgb = mix(diffuseColor.rgb, skyHere(), gone);
#else
diffuseColor.a *= 1. - gone;
#endif
`;
const UNLIGHT = /* glsl */ `
vec3 lamps = ambientLightColor;
#if NUM_DIR_LIGHTS > 0
lamps += directionalLights[0].color * max(dot(normal, directionalLights[0].direction), 0.);
#endif
diffuseColor.rgb *= uTint * PI / max(lamps, vec3(1e-3));
`;
type Shader = Parameters<MeshLambertMaterial["onBeforeCompile"]>[0];
/** The fragment's half of the shades, for every Lambert material of the building. */
export function litAsOld(s: Shader): void {
  s.uniforms.uDetail = uDetail;
  s.fragmentShader = s.fragmentShader
    .replace("#include <common>", `#include <common>\nuniform vec3 uTint;\nuniform float uGone;\n${GONE}${SKY_HERE}${SURFACES}`)
    .replace("#include <color_fragment>", COLOUR)
    .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${UNLIGHT}`);
}

export const STILL_PARTS: readonly VertexPart[] = [NO_RULE, SHADING, THINGS];
export const RISING_PARTS: readonly VertexPart[] = [RULE, SHADING, THINGS];

export function stillMaterial(n: FloorNo): MeshLambertMaterial {
  // (the models have no undersides: the shadow map is given their upper faces, else a table top throws no shade)
  const m = new MeshLambertMaterial({ vertexColors: true, side: FrontSide, shadowSide: FrontSide });
  patchBuilding(m, n, STILL_PARTS, "solid", litAsOld);
  return m;
}
export function risingMaterial(n: FloorNo, own: FloorOwn, clear: boolean): MeshLambertMaterial {
  const m = new MeshLambertMaterial({ vertexColors: true, side: FrontSide, transparent: clear, depthWrite: !clear });
  patchBuilding(m, n, RISING_PARTS, "solid", (s) => {
    s.uniforms.uPanes = own.uPanes;
    litAsOld(s);
  });
  return m;
}
/**
 * For the shadow map: where things stand, never how they come in or hop: the map is taken once, maybe in the very
 * moment they are all still a point.
 */
export function depthMaterial(n: FloorNo): MeshDepthMaterial {
  const m = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: FrontSide });
  patchDepth(m, n, []);
  return m;
}
