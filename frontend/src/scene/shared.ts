// The uniforms more than one material reads. Every material holds the SAME objects: written once a frame by
// FrameDriver, before anything is drawn. World units: x = tiles, y = tiles * HEIGHT_SCALE, z = tiles.
import { Color, DataTexture, FloatType, NearestFilter, RGBAFormat, Vector2, Vector3, type IUniform } from "three";
import type { FloorNo, Rgb } from "../config/types";
import { STOREY } from "../office/storeys";
import { GLOW_UNIFORMS } from "./glow/chunk";

const uniform = <T>(value: T): IUniform<T> => ({ value });

/** What is round the house. The scene's background is this times the hour's tint. */
export const SKY: Rgb = [22, 35, 59];

const LOW = 1 / Math.tan((65 * Math.PI) / 180);
/** Towards the light: from a little west of north, as the sun's patches lie on the floor, 65 degrees high. It stands
 * still in the world: the shadow map is taken once. */
export const SUN_DIR = new Vector3(-0.229 * LOW, 1, -0.973 * LOW).normalize();

export const SHARED = {
  /** (VC, VS) = (cos a, sin a), a: the camera's turn */
  uTurn: uniform(new Vector2(1, 0)),
  /** (VC + VS, VC - VS): towards the camera on the plan, length sqrt 2 */
  uTurnV: uniform(new Vector2(1, 1)),
  /** the screen's right in the world: (VC - VS, 0, -(VC + VS)) / sqrt 2 */
  uRight: uniform(new Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2)),
  /** world units across for one CSS px */
  uPx: uniform(1 / 42.4264),
  /** camera px in one device px: 1 / (z * dpr) */
  uCamPx: uniform(1),
  /** seconds; stands while the page is hidden; begun anew every ten minutes (effects/clock.ts) */
  uTime: uniform(0),
  /** 1: reduced motion */
  uCalm: uniform(0),
  /** 0 on Low: plants, screens and steam are still */
  uSway: uniform(1),
  /** the hour's colour: materials without lights multiply by it, the lights and the background have it too */
  uTint: uniform(new Color(1, 1, 1)),
  /** the sun's patches on the floor: how strong, from where */
  uSun: uniform(0),
  uSunDir: uniform(SUN_DIR),
  /** the light behind the house: skyHere() of glow/chunk.ts reads it */
  ...GLOW_UNIFORMS,
};

/** One set for each storey: its own materials, the same programs. */
export interface StoreyUniforms {
  /** 1: this is floor 1's part under floor 2, stretched, its walls raised; between: on the way there (view/both.ts) */
  uFit: IUniform<number>;
  /** floor 1, on that way: how much all that is not in the part has gone into the sky's colour, 0..1 */
  uGone: IUniform<number>;
  /** walls end under this height, tiles: STOREY + gap - .04 while floor 2 stands over; 1000 else */
  uTop: IUniform<number>;
  /** where this storey was moved while the shadow map was taken, world units */
  uAside: IUniform<Vector3>;
  /** ms of the intro's clock; -1: stands as it is */
  uIntro: IUniform<number>;
  /** 1: things of the part stand from the start (going down) */
  uStand: IUniform<number>;
  /** 0..1: this storey's cast shadows during its intro */
  uShade: IUniform<number>;
  /** a record a thing (scene/effects/things.ts), made with the floor's buffers */
  uThings: IUniform<DataTexture>;
  /** hops and lit screens, written when something begins */
  uLive: IUniform<DataTexture>;
}
/** One black point: until the floor's own table is made. */
const empty = (): DataTexture => {
  const t = new DataTexture(new Float32Array(4), 1, 1, RGBAFormat, FloatType);
  t.minFilter = t.magFilter = NearestFilter;
  t.needsUpdate = true;
  return t;
};
const storey = (): StoreyUniforms => ({
  uFit: uniform(0),
  uGone: uniform(0),
  uTop: uniform(1000),
  uAside: uniform(new Vector3()),
  uIntro: uniform(-1),
  uStand: uniform(0),
  uShade: uniform(1),
  uThings: uniform(empty()),
  uLive: uniform(empty()),
});
export const storeyU: Readonly<Record<FloorNo, StoreyUniforms>> = { 1: storey(), 2: storey() };
/** Floor 2 moved aside while the shadow map is taken, else its floor would shade all of floor 1. */
export const ASIDE_Z = 36;
/** floor 1's walls end so much under floor 2's floor, tiles */
export const WALLS_UNDER = 0.04;
export const wallsEndUnder = (gap: number): number => STOREY + gap - WALLS_UNDER;
