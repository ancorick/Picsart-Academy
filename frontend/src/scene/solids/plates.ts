// The painted things of a floor in their places: the sign on the reception's wall, cut where the wall ends now, and the
// padlocks, flat to the screen on the lids of the closed rooms.
import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, type Texture } from "three";
import type { FloorNo, Vec3 } from "../../config/types";
import { inPart } from "../../office/geom/compile";
import type { ThingRecord } from "../../office/geom/types";
import { WALL_H } from "../../office/storeys";
import type { FloorModel, SignPlate } from "../../office/types";
import { THINGS } from "../effects/thingChunk";
import { buildingUniforms, onMode, vertexHead } from "../place";
import type { FloorOwn } from "./material";
import { LOCK, lockTexture, lockWidth, signTexture } from "./pictures";
import { RULE } from "./rule";

/** the sign shines a little over white: with the lines of light by it the only thing on the map that does */
const SHINE = 1.3;
/** a tile across in camera pixels, world units */
const TILE = Math.SQRT1_2;

const HEAD = /* glsl */ `
attribute vec4 aSpot;
uniform vec3 uTint;
varying vec2 vUv;
varying float vOver, vSeen;
${vertexHead([RULE, THINGS])}
vec4 seen(vec3 p) {
  vSeen = 1. - goneAt(p.xz);
  p = thingAt(p);
  p.x = fitted(p.x);
  return modelViewMatrix * vec4(p, 1.);
}`;
// over the wall's top now: vOver > 0
const SIGN = /* glsl */ `${HEAD}
void main() {
  vUv = uv;
  vOver = position.y - wallTop(aWallN, ${WALL_H}, 0.);
  gl_Position = projectionMatrix * seen(position);
}`;
// Flat to the screen round its place on the lid, as large as the lid is while it grows; below it the lid itself comes nearer to the eye, as the floor does
const PADLOCK = /* glsl */ `${HEAD}
void main() {
  vUv = uv;
  vOver = -1.;
  vec4 at = seen(position);
  vec2 s = aSpot.xy * thingSize();
  at.xy += s;
  at.z += .02 + 1.7320508 * max(0., -s.y);
  gl_Position = projectionMatrix * at;
}`;
const FRAGMENT = /* glsl */ `
uniform sampler2D uPicture;
uniform float uShine;
uniform vec3 uTint;
varying vec2 vUv;
varying float vOver, vSeen;
void main() {
  if (vOver > 0.) discard;
  vec4 c = texture2D(uPicture, vUv);
  gl_FragColor = vec4(c.rgb * uTint * uShine, c.a) * vSeen;
}`;

interface Quad {
  corners: readonly Vec3[];
  /** the corners' offsets in the screen's plane */
  spots: readonly (readonly [number, number])[];
  n: readonly [number, number];
  thing: number;
}
function quadGeometry(quads: readonly Quad[]): BufferGeometry {
  const N = 4 * quads.length,
    g = new BufferGeometry(),
    position = new Float32Array(3 * N),
    uv = new Float32Array(2 * N),
    spot = new Float32Array(4 * N),
    wall = new Int8Array(4 * N),
    thing = new Uint16Array(N),
    index: number[] = [];
  quads.forEach((q, k) => {
    for (let c = 0; c < 4; c++) {
      const v = 4 * k + c;
      position.set(q.corners[c]!, 3 * v);
      uv.set([c === 1 || c === 2 ? 1 : 0, c > 1 ? 1 : 0], 2 * v);
      spot.set(q.spots[c]!, 4 * v);
      wall.set(q.n, 4 * v);
      thing[v] = q.thing;
    }
    index.push(4 * k, 4 * k + 1, 4 * k + 2, 4 * k, 4 * k + 2, 4 * k + 3);
  });
  g.setAttribute("position", new BufferAttribute(position, 3));
  g.setAttribute("uv", new BufferAttribute(uv, 2));
  g.setAttribute("aSpot", new BufferAttribute(spot, 4));
  g.setAttribute("aWallN", new BufferAttribute(wall, 4));
  g.setAttribute("aThing", new BufferAttribute(thing, 1));
  g.setIndex(index);
  return g;
}
function plateMaterial(n: FloorNo, own: FloorOwn, vertexShader: string, picture: Texture, shine: number): ShaderMaterial {
  return new ShaderMaterial({
    name: "plate",
    uniforms: { ...buildingUniforms(n), ...own, uPicture: { value: picture }, uShine: { value: shine } },
    vertexShader,
    fragmentShader: FRAGMENT,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
  });
}

/** The thing a point is on, a row of FloorBuffers.things: it comes in with it. The smallest one that has it. */
export function thingUnder(things: readonly ThingRecord[], x: number, y: number, z: number, near = 0.12): number {
  let best = 0,
    size = Infinity;
  for (let k = 1; k < things.length; k++) {
    const t = things[k]!,
      s = t.hx * t.hz * t.h;
    if (Math.abs(x - t.x) > t.hx + near || Math.abs(z - t.z) > t.hz + near || y < t.y - near || y > t.y + t.h + near || s >= size) continue;
    best = k;
    size = s;
  }
  return best;
}

// a reader's right hand along a wall of that side, as they face it (outward normals, the reader is inside)
const ALONG = { n: [1, 0], e: [0, 1], s: [-1, 0], w: [0, -1] } as const;
const OUT = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] } as const;

function signQuad(s: SignPlate, things: readonly ThingRecord[]): Quad {
  const [rx, rz] = ALONG[s.wall],
    [i, j, h] = s.at,
    corner = (u: number, v: number): Vec3 => [i + rx * u, h + v, j + rz * u];
  return {
    corners: [corner(0, 0), corner(s.w, 0), corner(s.w, s.h), corner(0, s.h)],
    spots: [[0, 0], [0, 0], [0, 0], [0, 0]],
    n: OUT[s.wall],
    thing: thingUnder(things, i + (rx * s.w) / 2, h + s.h / 2, j + (rz * s.w) / 2),
  };
}
function lockQuad(c: FloorModel["closed"][number], side: number, things: readonly ThingRecord[]): Quad {
  const { i, j, z } = c.lock,
    w = lockWidth(side) * TILE,
    at: Vec3 = [i, z, j];
  return {
    corners: [at, at, at, at],
    spots: [[LOCK.x0 * w, -LOCK.y1 * w], [LOCK.x1 * w, -LOCK.y1 * w], [LOCK.x1 * w, -LOCK.y0 * w], [LOCK.x0 * w, -LOCK.y0 * w]],
    n: [0, 0],
    thing: thingUnder(things, i, z, j),
  };
}

/** The floor's plates as meshes, two at most, and what takes them away. */
export function platesOf(model: FloorModel, things: readonly ThingRecord[], own: FloorOwn): { meshes: Mesh[]; dispose(): void } {
  const { n } = model,
    meshes: Mesh[] = [],
    undo: (() => void)[] = [];
  const add = (name: string, quads: readonly Quad[], vertex: string, picture: Texture, shine: number): void => {
    const mesh = new Mesh(quadGeometry(quads), plateMaterial(n, own, vertex, picture, shine)),
      [x, , z] = quads[0]!.corners[0]!,
      seenBelow = n === 1 && inPart(x, z);
    mesh.name = name;
    mesh.renderOrder = 7;
    meshes.push(mesh);
    undo.push(
      onMode((mode) => {
        mesh.visible = mode !== "two" || n !== 1 || seenBelow;
      }),
      () => {
        mesh.geometry.dispose();
        mesh.material.dispose();
        picture.dispose();
      },
    );
  };
  for (const s of model.signs) add(`sign-${n}`, [signQuad(s, things)], SIGN, signTexture(s.text, s.w, s.h), SHINE);
  if (model.closed.length) {
    const sideOf = (id: string): number => {
      const r = model.byId.get(id);
      return r ? Math.min(r.w, r.d) : 4;
    };
    add(`padlocks-${n}`, model.closed.map((c) => lockQuad(c, sideOf(c.room), things)), PADLOCK, lockTexture(), 1);
  }
  return { meshes, dispose: () => undo.forEach((f) => f()) };
}
