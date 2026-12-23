// The open laptops of a floor, as instances of one shape: a laptop is there only while somebody sits at it (or always,
// a few). The screen breathes with a pale light in the shader, each in its own time (01-solids.md 2.7).
import { InstancedBufferAttribute, InstancedBufferGeometry, MeshLambertMaterial, type BufferAttribute } from "three";
import type { FloorNo } from "../../config/types";
import { compile } from "../../office/geom/compile";
import { ROLE, type FloorBuffers, type MeshBuffers } from "../../office/geom/types";
import { LAPTOP_SCREEN, laptopPrims } from "../../office/models/laptop";
import type { FloorModel } from "../../office/types";
import type { Person } from "../../sim/types";
import { THINGS } from "../effects/thingChunk";
import { patchBuilding, type VertexPart } from "../place";
import { stillGeometry } from "./geometries";
import { litAsOld } from "./material";
import { NO_RULE } from "./rule";
import { SHADING } from "./shade";

/** Puts the shape in its place BEFORE it is shaded: the light belongs to the view, not to the laptop. */
const STAND: VertexPart = {
  name: "laptop",
  head: /* glsl */ `
attribute vec4 aSpot;
attribute float aPhase;
vec3 turned(vec3 p) {
  int q = int(aSpot.w + .5);
  return q == 0 ? p : q == 1 ? vec3(p.z, p.y, -p.x) : q == 2 ? vec3(-p.x, p.y, -p.z) : vec3(-p.z, p.y, p.x);
}`,
  body: /* glsl */ `
objectNormal = turned(objectNormal);
transformed = turned(transformed) + aSpot.xyz;`,
};
const GLOW: VertexPart = {
  name: "glow",
  head: "",
  body: /* glsl */ `
if (aLook.w > ${ROLE.screen}. - .5) {
  float lit = .4 + .12 * sin(1.7 * uTime * uSway + aPhase) + (sin(.9 * uTime * uSway + 3. * aPhase) > .985 ? .25 : 0.);
  vColor.rgb = mix(vColor.rgb, vec3(170., 210., 255.) / 255., lit);
}`,
};

let shape: MeshBuffers | null = null;
/** The one shape, its lid towards +x, the middle of its base at 0. */
function laptopShape(): MeshBuffers {
  if (shape) return shape;
  const prims = laptopPrims(),
    alone = { prims, at: [0, 0, 0], box: [0, 0, 0, 0, 0, 0], grow: "never", hops: false, layer: "own", room: null, itemId: null, casts: true };
  const m = compile({ n: 2, walls: [], things: [alone], leaves: [], laptops: [] } as unknown as FloorModel).still,
    [r, g, b] = prims[LAPTOP_SCREEN]!.c;
  for (let v = 0; v < m.vertices; v++) {
    const k = 4 * v;
    if (m.normal[k]! < -100 && m.color[k] === r && m.color[k + 1] === g && m.color[k + 2] === b) m.aLook[k + 3] = ROLE.screen;
  }
  return (shape = m);
}

export function laptopMaterial(n: FloorNo): MeshLambertMaterial {
  const m = new MeshLambertMaterial({ vertexColors: true });
  patchBuilding(m, n, [NO_RULE, STAND, SHADING, GLOW, THINGS], "solid", litAsOld);
  return m;
}

/** (every 110 ms: nobody sees a laptop open a tenth of a second late) */
const EVERY = 0.11;

export class Laptops {
  readonly geometry = new InstancedBufferGeometry();
  private readonly spot: InstancedBufferAttribute;
  private readonly phase: InstancedBufferAttribute;
  private readonly thing: InstancedBufferAttribute;
  /** by laptop: 1 open now; was: as the instances have it */
  private readonly open: Uint8Array;
  private readonly was: Uint8Array;
  private next = -1;
  private stale = true;
  /** only those in the part under floor 2 */
  private part = false;
  private readonly off = new Set<number>();

  constructor(
    private readonly n: FloorNo,
    private readonly list: FloorBuffers["laptops"],
  ) {
    const g = stillGeometry(laptopShape()),
      N = Math.max(1, list.length);
    this.geometry.copy(g as InstancedBufferGeometry);
    g.dispose();
    this.spot = new InstancedBufferAttribute(new Float32Array(4 * N), 4);
    this.phase = new InstancedBufferAttribute(new Float32Array(N), 1);
    this.thing = new InstancedBufferAttribute(new Uint16Array(N), 1);
    this.geometry.setAttribute("aSpot", this.spot);
    this.geometry.setAttribute("aPhase", this.phase);
    this.geometry.setAttribute("aThing", this.thing);
    this.geometry.instanceCount = 0;
    this.open = new Uint8Array(list.length);
    this.was = new Uint8Array(list.length);
  }
  setPart(part: boolean): void {
    this.stale ||= part !== this.part;
    this.part = part;
  }
  /** What stands on a thing the editor carries goes with it. */
  hideOn(thing: number, hidden: boolean): void {
    if (hidden) this.off.add(thing);
    else this.off.delete(thing);
    this.stale = true;
  }
  /** Called every frame; time: seconds. Writes the instances only when another laptop is open. */
  update(people: readonly Person[], time: number): void {
    if (!this.stale && time >= this.next - EVERY && time < this.next) return;
    this.next = time + EVERY;
    const { list, open, was } = this;
    for (let k = 0; k < list.length; k++) open[k] = list[k]!.always ? 1 : 0;
    for (let p = 0; p < people.length; p++) {
      const who = people[p]!,
        at = who.sitAt;
      if (!at || who.moving || who.gone || who.now.floor !== this.n) continue;
      for (let k = 0; k < at.laptops.length; k++) open[at.laptops[k]!] = 1;
    }
    let same = !this.stale;
    for (let k = 0; same && k < list.length; k++) same = open[k] === was[k];
    if (same) return;
    this.stale = false;
    was.set(open);
    let i = 0;
    for (let k = 0; k < list.length; k++) {
      const l = list[k]!;
      if (!open[k] || (this.part && !l.inPart) || this.off.has(l.thing)) continue;
      this.spot.setXYZW(i, l.x, l.y, l.z, l.turn);
      this.phase.setX(i, l.phase);
      this.thing.setX(i++, l.thing);
    }
    this.geometry.instanceCount = i;
    send(this.spot);
    send(this.phase);
    send(this.thing);
  }
}
const send = (a: BufferAttribute): void => {
  a.needsUpdate = true;
};
