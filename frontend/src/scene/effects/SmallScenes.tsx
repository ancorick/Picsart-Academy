// The small scenes, calm and now and then: a bubble with three dots by one of two people standing together, then by the
// other; a card written on beside a teacher at their lesson; steam over the kitchen's kettle and coffee press. All of
// them one mesh of upright cards facing the camera, drawn as shapes, not pictures; no draw call while nothing goes on.
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  Color,
  DynamicDrawUsage,
  Float32BufferAttribute,
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
  Mesh,
  ShaderMaterial,
} from "three";
import { FEATURES } from "../../config/features";
import type { FloorNo } from "../../config/types";
import { HEIGHT_SCALE } from "../../office/storeys";
import type { Steam } from "../../office/types";
import { seedOf, talkers, writes, type Pair } from "../../sim/talkers";
import type { OfficeSim, Person } from "../../sim/types";
import { ELEVATION, ROBOT_H, WORLD_ZOOM, ZPX } from "../../view/camera/projection";
import { intro, startAt } from "../../view/intro";
import { lessonWaves, tapHops } from "../../view/lessonWaves";
import { bodies } from "../../view/sampled";
import { screen } from "../../view/screen";
import { theOffice, type Session } from "../../view/session";
import { useOffice } from "../../view/store";
import { placeOf, type BuildingPoint } from "../../view/storeys";
import { grown, PLAN } from "../../view/timeline";
import { AHEAD } from "../people/card";
import { fitIs, modeNow } from "../place";
import { SHARED } from "../shared";
import { hopClock, PUFFS, WRAP } from "./clock";
import { talkNow, writingCycle, writingNow } from "./sceneTimes";
import { reachOf } from "./things";

/** the zoom from which people's scenes are seen */
const CLOSE = 0.75;
/** more at once than ever are: one in four of 40 pairs talks */
const MOST = 64;
const TALK = 0,
  WRITING = 1,
  STEAM = 2;
/** numbers a card: x, y, z of the feet (world), what | how much of it, side / cycle, rise, ahead | its colour */
const STRIDE = 11;
/** tiles along the floor before a person's own card; before the middle of a kettle: clear of its front */
const OVER_CARD = AHEAD + 0.02,
  OVER_KETTLE = 0.3;

const f = (n: number): string => (Number.isInteger(n) ? `${n}.` : String(n));
// Everything below is in camera px from the person's feet (or the kettle's top), y down, as the old map drew it.
const BUBBLE = { w: 19, h: 10, x: ROBOT_H * 0.3 + 19 / 2 - 6, foot: -0.82 * ROBOT_H };
const CARD = { w: 26, h: 18, x: ROBOT_H * 0.34 + 26 / 2, top: -0.95 * ROBOT_H };
const VERTEX = /* glsl */ `
attribute vec4 aAt, aHow; attribute vec3 aInk;
uniform vec3 uRight; uniform vec2 uTurnV; uniform float uCamPx;
varying vec2 vP; varying vec4 vHow; varying vec3 vInk; flat varying int vWhat;
void main() {
  vWhat = int(aAt.w + .5); vHow = aHow; vInk = aInk;
  // the box of the shape: x0, y0, x1, y1
  vec4 b;
  if (vWhat == ${TALK}) {
    float x = aHow.y * ${f(BUBBLE.x)};
    b = vec4(x - ${f(BUBBLE.w / 2)}, ${f(BUBBLE.foot - BUBBLE.h)}, x + ${f(BUBBLE.w / 2)}, ${f(BUBBLE.foot + 4)});
  } else if (vWhat == ${WRITING}) b = vec4(${[CARD.x - CARD.w / 2, CARD.top, CARD.x + CARD.w / 2, CARD.top + CARD.h].map(f).join(", ")});
  else { float w = .22 * aHow.z; b = vec4(-2. * w, -aHow.z - w, 2. * w, w); }
  b += vec4(-1., -1., 1., 1.) * (1. + uCamPx);
  vP = mix(b.xy, b.zw, .5 + .5 * position.xy);
  vec3 at = aAt.xyz + uRight * (vP.x / ${f(WORLD_ZOOM)}) - vec3(0., vP.y * ${f(HEIGHT_SCALE / ZPX)}, 0.);
  // (towards the camera along the way of sight: over its own person, on the same point of the screen)
  at += vec3(uTurnV.x * ${f(Math.SQRT1_2)}, ${f(Math.tan(ELEVATION))}, uTurnV.y * ${f(Math.SQRT1_2)}) * aHow.w;
  gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.);
}
`;
const FRAGMENT = /* glsl */ `
uniform float uCamPx, uTime; uniform vec3 uTint;
varying vec2 vP; varying vec4 vHow; varying vec3 vInk; flat varying int vWhat;
vec4 done = vec4(0.);
// how much of a pixel lies inside, by the distance to the edge
float inside(float d) { return clamp(.5 - d / uCamPx, 0., 1.); }
void paint(vec3 c, float a) { done = vec4(c * a, a) + done * (1. - a); }
float box(vec2 p, vec2 half_, float r) {
  vec2 q = abs(p) - half_ + r;
  return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
}
float line(vec2 p, vec2 a, vec2 b) {
  vec2 d = b - a, q = p - a;
  return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.));
}
float across(vec2 p, vec2 a, vec2 b) { vec2 d = normalize(b - a); return d.x * (p.y - a.y) - d.y * (p.x - a.x); }

void talk() {
  float a = vHow.x, side = vHow.y;
  vec2 mid = vec2(side * ${f(BUBBLE.x)}, ${f(BUBBLE.foot - BUBBLE.h / 2)});
  float pill = box(vP - mid, vec2(${f(BUBBLE.w / 2)}, ${f(BUBBLE.h / 2)}), ${f(BUBBLE.h / 2)});
  // its tail, down towards the face
  float x = mid.x - side * ${f(BUBBLE.w / 2 - 5)};
  vec2 l = vec2(x - 2.5, ${f(BUBBLE.foot - 0.5)}), t = vec2(x - side * 3., ${f(BUBBLE.foot + 4)}), r = vec2(x + 2.5, l.y);
  float tail = max(max(across(vP, l, t), across(vP, t, r)), l.y - vP.y);
  paint(vec3(1.), .95 * a * inside(min(pill, tail)));
  float rim = min(abs(pill), min(line(vP, l, t), line(vP, t, r)));
  paint(vec3(${[100, 116, 139].map((v) => f(v / 255)).join(", ")}), .45 * a * inside(rim - .4));
  for (int k = 0; k < 3; k++)
    paint(vec3(${[100, 116, 139].map((v) => f(v / 255)).join(", ")}),
      a * (.35 + .65 * max(0., sin(uTime * 2.4 - float(k) * .7))) * inside(distance(vP, mid + vec2(float(k) * 5. - 5., 0.)) - 1.3));
}

// a hand's line, not a ruler's: in steps of 2 px
float wavy(float u, float k) { return u < 1. ? 0. : .6 * sin(.9 * u + k); }
void writing() {
  float a = vHow.x;
  vec2 mid = vec2(${f(CARD.x)}, ${f(CARD.top + CARD.h / 2)});
  float card = box(vP - mid, vec2(${f(CARD.w / 2)}, ${f(CARD.h / 2)}), 2.5);
  paint(vec3(${[248, 250, 252].map((v) => f(v / 255)).join(", ")}), .96 * a * inside(card));
  paint(vec3(${[71, 85, 105].map((v) => f(v / 255)).join(", ")}), .55 * a * inside(abs(card) - .45));
  vec2 p = vP - vec2(${f(CARD.x - CARD.w / 2 + 4)}, ${f(CARD.top + 5)});
  for (int n = 0; n < 3; n++) {
    float k = float(n), whole = n == 0 ? .8 : n == 1 ? .6 : .7,
      len = 2. * floor(${f((CARD.w - 8) / 2)} * whole * clamp((vHow.y - .22 * k) / .2, 0., 1.));
    if (len < 2.) continue;
    float x = clamp(p.x, 0., len), u = min(2. * floor(x / 2.), len - 2.), y0 = wavy(u, k), y1 = wavy(u + 2., k);
    vec2 d = p - vec2(x, 4.5 * k + mix(y0, y1, (x - u) / 2.));
    paint(vInk, a * inside(length(vec2(d.x, d.y * 2. / length(vec2(2., y1 - y0)))) - .55));
  }
}

// white puffs with a faint grey rim: plain white was lost on the pale floor behind them
void steam() {
  float seed = vHow.y, rise = vHow.z, w = .22 * rise, on = clamp(2. * sin(.13 * uTime + 2.4 * seed) + 1.3, 0., 1.);
  for (int n = 0; n < 4; n++) {
    float k = float(n), p = fract(${f(PUFFS / WRAP)} * uTime + k / 4. + .13 * seed), a = .6 * on * vHow.x * sin(${f(Math.PI)} * p),
      d = distance(vP, vec2(sin(1.7 * uTime + 2.1 * k + seed) * w * p, -rise * p)) - w * (.3 + .7 * p);
    paint(vec3(1.), a * inside(d));
    paint(vec3(${[143, 155, 176].map((v) => f(v / 255)).join(", ")}), .45 * a * inside(abs(d) - max(.075, .06 * w)));
  }
}
void main() {
  if (vWhat == ${TALK}) talk();
  else if (vWhat == ${WRITING}) writing();
  else steam();
  if (done.a < .002) discard;
  gl_FragColor = vec4(done.rgb * uTint, done.a);
}
`;

/** a teacher without a colour of their own writes in this one */
const BLUE = "#2563eb";
const inks = new Map<string, Color>();
function inkOf(p: Person): Color {
  const css = p.color || BLUE;
  let ink = inks.get(css);
  if (!ink) inks.set(css, (ink = new Color(css)));
  return ink;
}
const WHITE = new Color(1, 1, 1);

class Cards {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  private readonly data = new Float32Array(MOST * STRIDE);
  private readonly buffer = new InstancedInterleavedBuffer(this.data, STRIDE);
  private n = 0;
  private changed = false;
  /** who may talk with whom, who writes: looked up with every step of the life */
  private looked = -1;
  private readonly pairs: Record<FloorNo, Pair[]> = { 1: [], 2: [] };
  private readonly pairsN: Record<FloorNo, number> = { 1: 0, 2: 0 };
  private readonly at: BuildingPoint = [0, 0, 0];

  constructor() {
    this.buffer.setUsage(DynamicDrawUsage);
    const g = new InstancedBufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute([-1, 1, 0, 1, 1, 0, 1, -1, 0, -1, -1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute("aAt", new InterleavedBufferAttribute(this.buffer, 4, 0));
    g.setAttribute("aHow", new InterleavedBufferAttribute(this.buffer, 4, 4));
    g.setAttribute("aInk", new InterleavedBufferAttribute(this.buffer, 3, 8));
    const m = new ShaderMaterial({
      uniforms: {
        uRight: SHARED.uRight,
        uTurnV: SHARED.uTurnV,
        uCamPx: SHARED.uCamPx,
        uTime: SHARED.uTime,
        uTint: SHARED.uTint,
      },
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      transparent: true,
      premultipliedAlpha: true,
      depthWrite: false,
    });
    this.mesh = new Mesh(g, m);
    this.mesh.name = "small-scenes";
    this.mesh.visible = false;
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
    this.mesh.renderOrder = 7;
  }

  /** Once a frame, after everybody is placed. */
  fill(office: Session): void {
    const mode = modeNow(),
      t = hopClock() / 1000,
      people = FEATURES.scenes && SHARED.uCalm.value < 0.5 && screen.z >= CLOSE;
    this.n = 0;
    if (people && office.sim.time !== this.looked) this.look(office.sim);
    // (floor 1 as the part under floor 2 has none: it is seen from too far)
    if (mode !== "two") this.floor(office, 1, t, people);
    if (mode !== "one") this.floor(office, 2, t, people);
    this.mesh.geometry.instanceCount = this.n;
    this.mesh.visible = this.n > 0;
    if (this.changed) this.buffer.needsUpdate = true;
    this.changed = false;
  }
  private look(sim: OfficeSim): void {
    this.looked = sim.time;
    this.pairsN[1] = talkers(sim.floors[1].robots, this.pairs[1]);
    this.pairsN[2] = talkers(sim.floors[2].robots, this.pairs[2]);
  }
  private floor(office: Session, n: FloorNo, t: number, people: boolean): void {
    if (people) {
      for (let k = 0; k < this.pairsN[n]; k++) {
        const { first, second } = this.pairs[n][k]!,
          a = talkNow(t, seedOf(first));
        if (a > 0) this.talk(office, first, second, a);
        else if (a < 0) this.talk(office, second, first, -a);
      }
      const { robots } = office.sim.floors[n];
      for (let k = 0; k < robots.length; k++) {
        const p = robots[k]!;
        if (!writes(p)) continue;
        const s = seedOf(p),
          a = writingNow(t, s);
        if (a > 0 && this.feet(office, p)) this.put(WRITING, a, writingCycle(t, s), 0, OVER_CARD, inkOf(p));
      }
    }
    if (!FEATURES.life) return;
    const { steam } = office.floors[n];
    for (let k = 0; k < steam.length; k++) this.steam(office, n, steam[k]!);
  }
  /** Where somebody's feet are in this frame, in `at`; false: they are only just coming, in the first moments. */
  private feet(office: Session, p: Person): boolean {
    const b = bodies[p.uid];
    if (!b || b.floor === 0) return false;
    if (intro.clock >= 0) {
      const from = startAt(intro.how, "person", b.i, b.j, reachOf(office.floors[b.floor]));
      if (intro.clock < from + PLAN.person.time) return false;
    }
    const now = hopClock(),
      up = lessonWaves.lift(b.floor, b.i, b.j, now) + tapHops.lift(p.uid, now);
    placeOf(b.floor, b.i, b.j, b.z + up, fitIs(), screen.gap, this.at);
    return true;
  }
  private talk(office: Session, who: Person, other: Person, a: number): void {
    const p = bodies[who.uid],
      q = bodies[other.uid];
    if (!p || !q || !this.feet(office, who)) return;
    // (towards the other one)
    const right = SHARED.uRight.value,
      side = (q.i - p.i) * right.x + (q.j - p.j) * right.z < 0 ? -1 : 1;
    this.put(TALK, a, side, 0, OVER_CARD, WHITE);
  }
  private steam(office: Session, n: FloorNo, s: Steam): void {
    let k = 1;
    if (intro.clock >= 0) k = grown("thing", intro.clock, startAt(intro.how, "thing", s.at[0], s.at[1], reachOf(office.floors[n])));
    if (k <= 0) return;
    placeOf(n, s.at[0], s.at[1], s.at[2] * k, fitIs(), screen.gap, this.at);
    this.put(STEAM, 1, s.seed, s.h * ZPX * k, OVER_KETTLE, WHITE);
  }
  private put(what: number, a: number, b: number, rise: number, ahead: number, ink: Color): void {
    if (this.n === MOST) return;
    const o = this.n++ * STRIDE,
      { at } = this;
    this.set(o, at[0]);
    this.set(o + 1, at[1] * HEIGHT_SCALE);
    this.set(o + 2, at[2]);
    this.set(o + 3, what);
    this.set(o + 4, a);
    this.set(o + 5, b);
    this.set(o + 6, rise);
    this.set(o + 7, ahead);
    this.set(o + 8, ink.r);
    this.set(o + 9, ink.g);
    this.set(o + 10, ink.b);
  }
  /** (nothing is sent to the card while nothing changes: the steam by itself, everybody walking) */
  private set(k: number, v: number): void {
    const was = this.data[k];
    this.data[k] = v;
    if (this.data[k] !== was) this.changed = true;
  }
  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

function Scenes() {
  const cards = useMemo(() => new Cards(), []);
  useEffect(() => () => cards.dispose(), [cards]);
  useFrame(() => cards.fill(theOffice()), -10);
  return <primitive object={cards.mesh} />;
}
/** None on Low. */
export function SmallScenes() {
  const low = useOffice((s) => s.quality === "low");
  return low ? null : <Scenes />;
}
