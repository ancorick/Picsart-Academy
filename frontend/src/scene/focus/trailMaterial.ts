// How the marks of the one followed are drawn: each is a square on the screen, its round shape worked out in the
// fragment, so its edge is as sharp at any zoom. Twice: on the floor, behind whatever stands on it, and once more over
// everything, faint, so that what of them lies behind a desk or a wall shows through it a little.
import { ShaderMaterial, Vector3, type IUniform, type Matrix4 } from "three";
import { HEIGHT_SCALE } from "../../office/storeys";
import { WORLD_ZOOM } from "../../view/camera/projection";
import { SHARED } from "../shared";
import { KIND } from "./trail";

/** what shows through the things over it */
const THROUGH = 0.45;

/** Shared by the two, set in every frame. */
export const trailUniforms = {
  /** what the marks' places are added to: the storey's own place, tiles */
  uAt: { value: new Vector3() } as IUniform<Vector3>,
  /** the person's colour, and of the lines: 0..1 */
  uHue: { value: new Vector3() } as IUniform<Vector3>,
  uLine: { value: new Vector3() } as IUniform<Vector3>,
  /** camera px: how wide the line of the ring at the feet is */
  uWide: { value: 2.2 } as IUniform<number>,
};
export interface EyeUniforms {
  uEye: IUniform<Matrix4>;
  uLens: IUniform<Matrix4>;
}

/** eye: the map's camera (the overlay's own looks straight on, it cannot be asked). */
export function trailMaterial(over: boolean, eye: EyeUniforms): ShaderMaterial {
  return new ShaderMaterial({
    name: over ? "trail-over" : "trail",
    defines: over ? { OVER: 1 } : {},
    uniforms: { ...trailUniforms, ...eye, uCamPx: SHARED.uCamPx, uTint: SHARED.uTint },
    vertexShader: /* glsl */ `
attribute vec4 aMark;
uniform mat4 uEye, uLens;
uniform vec3 uAt;
uniform float uWide, uCamPx;
varying vec2 vAt;
flat varying vec3 vRound; // the radius across, how flat it lies, half its line
void main() {
  int kind = int(aMark.w + .5);
  vRound = kind == ${KIND.dot} ? vec3(1.6, 1., 0.) : kind == ${KIND.end} ? vec3(9., 2., 1.) : vec3(17., 2., .5 * uWide);
  float reach = vRound.x + vRound.z + uCamPx;
  vAt = position.xy * vec2(reach, vRound.y > 1.5 ? .5 * vRound.x + vRound.z + uCamPx : reach);
  vec4 at = uEye * vec4(aMark.x + uAt.x, (aMark.y + uAt.y) * ${HEIGHT_SCALE}, aMark.z + uAt.z, 1.);
  // a ring lies on the floor: what is higher on the screen is as much farther off. A dot is round on the screen, whole
  // over the floor
  at.xyz += vec3(vAt, vRound.y > 1.5 ? -vAt.y * 1.7320508 : 0.) / ${WORLD_ZOOM};
  at.z += vRound.y > 1.5 ? .03 : .1;
  gl_Position = uLens * at;
}
`,
    fragmentShader: /* glsl */ `
uniform vec3 uHue, uLine, uTint;
uniform float uCamPx;
varying vec2 vAt;
flat varying vec3 vRound;
void main() {
  // how far from the outline, camera px: an ellipse's own distance, near enough at so thin a line
  vec2 q = vAt * vec2(1., vRound.y);
  float r = max(length(q), .001), d = (r - vRound.x) / max(length(q * vec2(1., vRound.y)) / r, .001);
  float inside = clamp(.5 - d / uCamPx, 0., 1.);
  float line = vRound.z > 0. ? clamp(.5 + (vRound.z - abs(d)) / uCamPx, 0., 1.) * .95 : inside * .95;
  float fill = vRound.z <= 0. ? 0. : inside * (vRound.x > 10. ? .22 : .25);
#ifdef OVER
  line *= ${THROUGH}; fill *= ${THROUGH};
  vec3 light = vec3(1.);
#else
  vec3 light = uTint;
#endif
  gl_FragColor = vec4((uLine * line + uHue * fill * (1. - line)) * light, line + fill * (1. - line));
}
`,
    transparent: true,
    premultipliedAlpha: true,
    depthTest: !over,
    depthWrite: false,
  });
}
