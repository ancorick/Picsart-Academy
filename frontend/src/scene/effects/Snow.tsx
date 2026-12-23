// The New Year's snow: it falls onto the floor of the office all over it, whatever part is on the screen, and goes with
// the map as everything on it does. One draw call; a frame of it is a few uniforms (snowField.ts has the sums).
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useState } from "react";
import {
  DataTexture,
  DynamicDrawUsage,
  FloatType,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
  Float32BufferAttribute,
  Mesh,
  NearestFilter,
  RGBAFormat,
  ShaderMaterial,
  Vector3,
  type Camera,
} from "three";
import { snowWanted } from "../../config/season";
import type { FloorNo } from "../../config/types";
import { HEIGHT_SCALE } from "../../office/storeys";
import { isCalm } from "../../view/calm";
import { ELEVATION } from "../../view/camera/projection";
import { intro } from "../../view/intro";
import { screen } from "../../view/screen";
import { theOffice } from "../../view/session";
import { useOffice } from "../../view/store";
import type { FrameMode } from "../../view/storeys";
import { PLAN } from "../../view/timeline";
import { onMode } from "../place";
import { SHARED } from "../shared";
import { CELLS, MARGIN, snowSheet } from "./snowArt";
import * as S from "./snowField";
import { POP } from "./thingChunk";
import { reachOf } from "./things";

const f = (n: number): string => (Number.isInteger(n) ? `${n}.` : String(n));
const VERTEX = /* glsl */ `
attribute vec4 aFall, aSway, aTurn;
uniform sampler2D uLand;
uniform float uFall, uClock, uWind, uBig, uUpper, uPop, uPx;
uniform vec3 uRight; uniform vec2 uTurnV;
varying vec2 vUv; varying float vA;
${POP}
void main() {
  float k = aFall.x, from = aFall.z,
    gone = (${f(S.speedOf(0))} + ${f(S.speedOf(1) - S.speedOf(0))} * k) * uFall + aFall.w,
    turn = floor(gone / from), up = from - (gone - turn * from);
  bool far = k < ${f(S.FAR)};
  int row = (int(aSway.w) + int(turn) * ${S.NEXT}) % ${S.LAND};
  vec4 land = texelFetch(uLand, ivec2(row, 0), 0);
  // (out of the air at the top of its way, melting in the last of it)
  vA = min(1., far ? .5 + 1.2 * k : .55 + .55 * (k - .3)) * clamp(min((from - up) / 30. + .03, up / 12.), 0., 1.);
  float size = (far ? 2.4 + 8. * k : 3.6 + 11. * (k - .3)) * ${f(MARGIN)} * uBig;
  if (uPop >= 0.) size *= popOf((uPop - texelFetch(uLand, ivec2(row, 1), 0).x) / ${f(PLAN.snow.time)}, ${f(PLAN.snow.damp)});
  // across and down the screen, CSS px
  vec2 q = position.xy * size;
  if (!far) {
    // (turning in its plane, and tumbling: now seen flat, now nearly edge on)
    float a = aTurn.x + aTurn.y * uClock, c = cos(a), s = sin(a);
    q.y *= .45 + .55 * abs(cos(aTurn.z + aTurn.w * uClock));
    q = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
  }
  float side = (sin(uClock * aSway.z + aSway.y) * aSway.x + uWind * (.5 + .5 * k)) * min(1., up / ${f(S.STRAIGHT)});
  vec3 at = land.xyz + vec3(0., land.w * uUpper + up * ${f(S.UP)}, 0.) + uRight * (side * ${f(S.ACROSS)} + q.x * uPx);
  at.y -= q.y * uPx * ${f(S.UP / S.ACROSS)};
  // (towards the camera, where it stays on the same point of the screen: else the floor cuts its lower half)
  at += vec3(uTurnV.x * ${f(Math.cos(ELEVATION) * Math.SQRT1_2)}, ${f(Math.sin(ELEVATION))}, uTurnV.y * ${f(Math.cos(ELEVATION) * Math.SQRT1_2)})
    * (2. * size * uPx * ${f(S.UP / S.ACROSS)});
  vUv = vec2((aFall.y + .5 + .5 * position.x) / ${f(CELLS)}, .5 + .5 * position.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
}
`;
const FRAGMENT = /* glsl */ `
uniform sampler2D uSheet;
varying vec2 vUv; varying float vA;
void main() { gl_FragColor = texture2D(uSheet, vUv) * vA; }
`;

/** What falls, and all it is drawn with. */
class Snowfall {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  readonly sky = { fall: 0, clock: 0, wind: 0, upper: 0, right: SHARED.uRight.value };
  /** all there may be, as they were made; and those that fall now, the far ones first */
  private readonly all = S.makeFlakes(S.MOST, Math.random);
  readonly sorted = new Float32Array(this.all.length);
  readonly land = new Float32Array(S.LAND * 8);
  private readonly flakes = new InstancedInterleavedBuffer(this.sorted, S.STRIDE);
  private readonly table = new DataTexture(this.land, S.LAND, 2, RGBAFormat, FloatType);
  /** seconds of snow, for the wind: it is not begun anew */
  private wind = 0;
  private over = "";
  n = 0;
  private readonly u = {
    uLand: { value: this.table },
    uSheet: { value: snowSheet() },
    uFall: { value: 0 },
    uClock: { value: 0 },
    uWind: { value: 0 },
    uBig: { value: 1 },
    uUpper: { value: 0 },
    uPop: { value: -1 },
    uPx: SHARED.uPx,
    uRight: SHARED.uRight,
    uTurnV: SHARED.uTurnV,
  };
  constructor() {
    this.table.minFilter = this.table.magFilter = NearestFilter;
    this.flakes.setUsage(DynamicDrawUsage);
    const g = new InstancedBufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute([-1, 1, 0, 1, 1, 0, 1, -1, 0, -1, -1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.instanceCount = 0;
    ["aFall", "aSway", "aTurn"].forEach((name, k) => g.setAttribute(name, new InterleavedBufferAttribute(this.flakes, 4, k * 4)));
    const m = new ShaderMaterial({
      uniforms: this.u,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
    });
    this.mesh = new Mesh(g, m);
    this.mesh.name = "snow";
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
    // (after the glass: its panes would cut the flakes out)
    this.mesh.renderOrder = 10;
  }
  private sort(): void {
    S.farFirst(this.all, this.n, this.sorted);
    this.flakes.needsUpdate = true;
  }
  /** for a screen of so many CSS px */
  fill(W: number, H: number): void {
    this.n = this.mesh.geometry.instanceCount = S.flakesFor(W, H);
    this.sort();
  }
  /** Onto what is shown now: another floor, or both, and it is spread anew. */
  spread(mode: FrameMode, shown: FloorNo): void {
    if (this.over === mode + shown) return;
    this.over = mode + shown;
    const { floors } = theOffice(),
      floor = (n: FloorNo): S.SnowFloor => ({ rooms: floors[n].rooms, reach: reachOf(floors[n]) });
    S.landing(mode, shown, { 1: floor(1), 2: floor(2) }, Math.random, this.land);
    this.table.needsUpdate = true;
  }
  step(seconds: number): void {
    const { sky, u } = this,
      // (after a pause, a hidden page, it goes on from where it was)
      dt = Math.min(0.05, seconds);
    this.wind += dt;
    sky.clock += dt;
    sky.fall += dt * S.gustAt(this.wind);
    if (sky.clock > S.REBASE) {
      S.rebase(this.all, sky.fall, sky.clock);
      sky.fall = sky.clock = 0;
      this.sort();
    }
    sky.wind = S.windAt(this.wind);
    sky.upper = screen.gap * HEIGHT_SCALE;
    u.uFall.value = sky.fall;
    u.uClock.value = sky.clock;
    u.uWind.value = sky.wind;
    u.uUpper.value = sky.upper;
    u.uBig.value = S.bigAt(screen.z);
    // (a floor built while the other one goes keeps its snow)
    u.uPop.value = intro.how.snow ? intro.clock : -1;
  }
  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.table.dispose();
    this.u.uSheet.value.dispose();
  }
}

declare global {
  /** for the site's checks (?test): where on the screen every flake is now; ground: where it will land */
  var __snow: ((ground?: boolean) => [number, number][]) | undefined;
}
function tell(snow: Snowfall, camera: Camera, size: { readonly width: number; readonly height: number }): () => void {
  const at = [0, 0, 0, 0],
    v = new Vector3();
  const where = (ground = false): [number, number][] =>
    Array.from({ length: snow.n }, (_, i) => {
      S.flakeAt(snow.sorted, i, snow.sky, snow.land, ground, at);
      v.set(at[0]!, at[1]!, at[2]!).project(camera);
      return [((v.x + 1) / 2) * size.width, ((1 - v.y) / 2) * size.height];
    });
  globalThis.__snow = where;
  return () => {
    if (globalThis.__snow === where) globalThis.__snow = undefined;
  };
}

function Falling() {
  const snow = useMemo(() => new Snowfall(), []),
    size = useThree((s) => s.size),
    camera = useThree((s) => s.camera);
  useEffect(() => () => snow.dispose(), [snow]);
  useEffect(() => onMode((mode, shown) => snow.spread(mode, shown)), [snow]);
  useEffect(() => snow.fill(size.width, size.height), [snow, size.width, size.height]);
  useEffect(() => (new URLSearchParams(location.search).has("test") ? tell(snow, camera, size) : undefined), [snow, camera, size]);
  useFrame((_, dt) => snow.step(dt), -10);
  return <primitive object={snow.mesh} />;
}

/** Asked once, as the page opens: over midnight it neither begins nor stops. Only the quality changes with the page open. */
const ask = () => ({ snow: new URLSearchParams(location.search).get("snow"), calm: isCalm(), day: new Date() });
export function Snow() {
  const [asked] = useState(ask),
    quality = useOffice((s) => s.quality);
  return snowWanted(asked.snow, asked.calm, quality, asked.day) ? <Falling /> : null;
}
