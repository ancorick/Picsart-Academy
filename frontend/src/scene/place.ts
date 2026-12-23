// The two storeys in the scene, and the one chain of vertex changes every material of the building goes through:
//   the camera's turn (walls rise and sink) -> the thing's own life (grows, hops, sways) -> its place in the building.
// The parts are written by their areas (solids/rule, effects/thingChunk), put together here, so that all meshes of a
// floor, their lines, glass and shadows move as one.
import { Group, type BufferGeometry, type Material, type Mesh, type WebGLProgramParametersWithUniforms } from "three";
import { M, type FloorNo } from "../config/types";
import { FIT_X, FLOOR2_AT, LOWER_PART, STOREY } from "../office/storeys";
import { goneBy } from "../view/both";
import { PART_TOL, type FrameMode } from "../view/storeys";
import { SHARED, SKY, storeyU, wallsEndUnder } from "./shared";

/** What stands on each storey: tiles inside, OfficeCanvas puts both into the group scaled (1, HEIGHT_SCALE, 1). */
export const storeyGroups: Readonly<Record<FloorNo, Group>> = { 1: new Group(), 2: new Group() };
storeyGroups[1].name = "floor-1";
storeyGroups[2].name = "floor-2";
storeyGroups[2].position.set(FLOOR2_AT[0], STOREY, FLOOR2_AT[1]);

/** Counts of the index's three blocks: A outside the part and only its own | B in the part | C only as the part. */
export interface Blocks {
  a: number;
  b: number;
  c: number;
}
const ranged = new Map<Mesh, { n: FloorNo; blocks: Blocks }>();
let mode: FrameMode = "one";
let shown: FloorNo = 1;

function range(geometry: BufferGeometry, n: FloorNo, { a, b, c }: Blocks): void {
  if (n === 1 && mode === "two") geometry.setDrawRange(a, b + c);
  else geometry.setDrawRange(0, a + b);
}
/** A merged mesh of a floor with its blocks: what of it is drawn follows the mode from now on. Gives the undo. */
export function followMode(n: FloorNo, mesh: Mesh, blocks: Blocks): () => void {
  ranged.set(mesh, { n, blocks });
  range(mesh.geometry, n, blocks);
  return () => ranged.delete(mesh);
}
type ModeListener = (mode: FrameMode, shown: FloorNo) => void;
const listeners = new Set<ModeListener>();
/** For what is not a range (rim sets, glass orders, instances): called after every change of the mode. */
export function onMode(fn: ModeListener): () => void {
  listeners.add(fn);
  fn(mode, shown);
  return () => listeners.delete(fn);
}
/** "one" floor 1 alone, "two" floor 2 over floor 1's part, "both" both whole. Between frames only (FrameKeeper). */
export function applyMode(next: FrameMode, floor: FloorNo): void {
  mode = next;
  shown = floor;
  storeyGroups[2].visible = mode !== "one";
  for (const [mesh, { n, blocks }] of ranged) range(mesh.geometry, n, blocks);
  listeners.forEach((fn) => fn(mode, shown));
}
export const modeNow = (): FrameMode => mode;
/** How much floor 1 is as it is seen under floor 2 now, 0 .. 1. */
export const fitIs = (): number => storeyU[1].uFit.value;
/** Every frame: floor 2 goes up with the gap, floor 1's walls end under it. between: fitNow of view/both.ts. */
export function setGap(gap: number, between: number): void {
  const fit = mode === "both" ? between : mode === "two" ? 1 : 0;
  storeyU[1].uFit.value = fit;
  storeyU[1].uGone.value = mode === "both" ? goneBy(fit) : 0;
  storeyGroups[2].position.y = STOREY + gap;
  storeyU[1].uTop.value = mode === "one" ? 1000 : wallsEndUnder(gap);
}

/** A part of the chain: GLSL. `body` changes `transformed` (tiles, y the height), may read `objectNormal`. */
export interface VertexPart {
  name: string;
  /** attributes, functions; the uniforms below are declared already */
  head: string;
  body: string;
}
const UNIFORMS = /* glsl */ `
uniform vec2 uTurn, uTurnV; uniform vec3 uRight; uniform float uPx, uCamPx, uTime, uCalm, uSway;
uniform float uFit, uGone, uTop, uIntro, uStand; uniform vec3 uAside; uniform sampler2D uThings, uLive;
`;
const f = (n: number): string => (Number.isInteger(n) ? `${n}.` : String(n));
/** fitX of office/storeys.ts for the graphics card, in tiles, its own numbers printed: a line of ? : by its points */
const FIT = /* glsl */ `
float fitX(float x) { return ${FIT_X.slice(0, -1)
  .map(([a, to], k) => {
    const [b, end] = FIT_X[k + 1]!,
      line = `${f(to * M)} + (x - ${f(a * M)}) * ${f((end - to) / (b - a))}`;
    return k < FIT_X.length - 2 ? `x <= ${f(b * M)} ? ${line}` : line;
  })
  .join(" : ")}; }
`;
/** the x of a point as floor 1 is stretched now */
const FITTED = /* glsl */ `
float fitted(float x) { return uFit > 0. ? mix(x, fitX(x), uFit) : x; }
`;
const PLACE = /* glsl */ `transformed.x = fitted(transformed.x);`;

const [PX0, PZ0, PX1, PZ1] = LOWER_PART[0]!.map((v, k) => v * M + (k < 2 ? -PART_TOL : PART_TOL)) as [number, number, number, number];
/** goneAt(a point of the plan): how much of what stands there has gone, for either shader (uniform float uGone) */
export const GONE = /* glsl */ `
float goneAt(vec2 at) { return uGone > 0. && (at.x < ${f(PX0)} || at.x > ${f(PX1)} || at.y < ${f(PZ0)} || at.y > ${f(PZ1)}) ? uGone : 0.; }
const vec3 SKY = vec3(${SKY.map((v) => (v / 255).toFixed(6)).join(", ")});
`;

export const vertexHead = (parts: readonly VertexPart[]): string => UNIFORMS + FIT + FITTED + GONE + parts.map((p) => p.head).join("\n");
export const vertexBody = (parts: readonly VertexPart[]): string => parts.map((p) => p.body).join("\n") + "\n" + PLACE;
/** All uniforms the chain reads, of storey n: for a ShaderMaterial of one's own. */
export const buildingUniforms = (n: FloorNo) => ({ ...SHARED, ...storeyU[n] });

type Shader = WebGLProgramParametersWithUniforms;
/**
 * Puts the chain into one of three's own materials. `then` changes the rest of the shader (the fragment). key: names the
 * program: the same for both storeys, another one for other parts or another `then`.
 */
export function patchBuilding(m: Material, n: FloorNo, parts: readonly VertexPart[], key: string, then?: (s: Shader) => void): void {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, SHARED, storeyU[n]);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\n${vertexHead(parts)}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${vertexBody(parts)}`);
    then?.(s);
  };
  m.customProgramCacheKey = () => `building:${parts.map((p) => p.name).join("+")}:${key}`;
}
/** The same chain for the shadow map: a depth material that also moves floor 2 aside. */
export function patchDepth(m: Material, n: FloorNo, parts: readonly VertexPart[]): void {
  patchBuilding(m, n, parts, "depth", (s) => {
    s.vertexShader = s.vertexShader.replace(
      "#include <project_vertex>",
      `vec4 mvPosition = vec4(transformed, 1.);
      gl_Position = projectionMatrix * viewMatrix * (modelMatrix * mvPosition + vec4(uAside, 0.));
      mvPosition = viewMatrix * modelMatrix * mvPosition;`,
    );
  });
}
