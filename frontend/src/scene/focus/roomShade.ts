// The rest of the floor dimmed round the room looked at, and the thin line of the room's colour round it (outline.ts).
// Both lie over the finished picture (picture/overlay.ts), so the glow and the hour's light do not touch them. The
// outline is kept in camera px and the shader takes it to the screen: it is worked out anew only when the map turns.
//
// The room is spared without a stencil: its pieces are written into the depth, near, the rooms inside it over them, far,
// and the dark is drawn between the two depths.
import {
  AlwaysDepth,
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  LessDepth,
  Mesh,
  ShaderMaterial,
  Vector2,
  Vector4,
} from "three";
import { rgbOf } from "../../config/types";
import { DIM } from "../../view/focus";
import type { Turn } from "../../view/camera/projection";
import type { FloorModel } from "../../office/types";
import { screen } from "../../view/screen";
import { MAX_PIECES, RoomOutline } from "./outline";

/** points of all the outlines of one room */
const MAX_POINTS = 1024;
/** px of the screen the line keeps from the rooms inside */
const MARGIN = 2.5;

const TO_CLIP = /* glsl */ `
uniform vec4 uCam; // the camera: x, y, and what a camera px is of the screen's half
vec2 toClip(vec2 p) { return (p - uCam.xy) * uCam.zw; }
`;

/** The outlines as fans of triangles, wound any way. */
const shapeMaterial = (uCam: { value: Vector4 }): ShaderMaterial =>
  new ShaderMaterial({
    name: "room-spared",
    uniforms: { uCam },
    vertexShader: `${TO_CLIP} void main() { gl_Position = vec4(toClip(position.xy), position.z, 1.); }`,
    fragmentShader: "void main() { gl_FragColor = vec4(0.); }",
    colorWrite: false,
    depthFunc: AlwaysDepth,
    depthWrite: true,
    side: DoubleSide,
  });

const nightMaterial = (uDim: { value: number }): ShaderMaterial =>
  new ShaderMaterial({
    name: "room-dark",
    uniforms: { uDim },
    // (one triangle over all the screen)
    vertexShader: "void main() { gl_Position = vec4(position.xy, .5, 1.); }",
    fragmentShader: /* glsl */ `
uniform float uDim;
void main() { gl_FragColor = vec4(vec3(7., 12., 30.) / 255. * uDim, uDim); }
`,
    transparent: true,
    premultipliedAlpha: true,
    depthFunc: LessDepth,
    depthWrite: false,
  });

const lineMaterial = (uniforms: Record<"uCam" | "uHalf" | "uColour" | "uDpr", { value: unknown }>): ShaderMaterial =>
  new ShaderMaterial({
    name: "room-line",
    uniforms,
    vertexShader: /* glsl */ `
${TO_CLIP}
attribute vec2 aOff;
uniform vec2 uHalf;
uniform float uDpr;
varying float vFrom;
void main() {
  // half of the line's 2 px, and half a px more for its soft edge
  float reach = 1. + .5 / uDpr;
  vFrom = position.z * reach;
  gl_Position = vec4(toClip(position.xy) + aOff * reach * uHalf, 0., 1.);
}
`,
    fragmentShader: /* glsl */ `
uniform vec4 uColour;
uniform float uDpr;
varying float vFrom;
void main() {
  float a = uColour.a * clamp((1. - abs(vFrom)) * uDpr + .5, 0., 1.);
  gl_FragColor = vec4(uColour.rgb * a, a);
}
`,
    transparent: true,
    premultipliedAlpha: true,
    depthTest: false,
    depthWrite: false,
    side: DoubleSide,
  });

const dynamic = (array: Float32Array | Uint16Array, size: number): BufferAttribute => {
  const a = new BufferAttribute(array, size);
  a.setUsage(DynamicDrawUsage);
  return a;
};
/** Only the first n numbers of it go to the graphics card. */
function send(a: BufferAttribute, n: number): void {
  a.clearUpdateRanges();
  a.addUpdateRange(0, n);
  a.needsUpdate = true;
}

export class RoomShade {
  readonly group = new Group();
  private readonly uCam = { value: new Vector4() };
  private readonly uHalf = { value: new Vector2() };
  private readonly uDpr = { value: 1 };
  private readonly uDim = { value: 0 };
  private readonly uColour = { value: new Vector4(1, 1, 1, 0) };

  private readonly shapes = new BufferGeometry();
  private readonly lines = new BufferGeometry();
  private readonly dark = new BufferGeometry();
  private readonly points = dynamic(new Float32Array(MAX_POINTS * 3), 3);
  private readonly fans = dynamic(new Uint16Array(MAX_POINTS * 3), 1);
  private readonly ends = dynamic(new Float32Array(MAX_PIECES * 12), 3);
  private readonly offs = dynamic(new Float32Array(MAX_PIECES * 8), 2);

  // what the outline was made for
  private outline: RoomOutline | null = null;
  private plan: FloorModel | null = null;
  private name = "";
  private readonly turn: Turn = { c: NaN, s: NaN, cx: NaN, cy: NaN };
  private z = 0;

  constructor() {
    this.shapes.setAttribute("position", this.points);
    this.shapes.setIndex(this.fans);
    const quads = new Uint16Array(MAX_PIECES * 6);
    for (let k = 0; k < MAX_PIECES; k++) quads.set([0, 1, 2, 2, 1, 3].map((c) => k * 4 + c), k * 6);
    this.lines.setAttribute("position", this.ends);
    this.lines.setAttribute("aOff", this.offs);
    this.lines.setIndex(new BufferAttribute(quads, 1));
    this.dark.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));

    const { uCam, uHalf, uDpr, uDim, uColour } = this,
      line = lineMaterial({ uCam, uHalf, uColour, uDpr });
    for (const [geometry, material, order] of [
      [this.shapes, shapeMaterial(uCam), 0],
      [this.dark, nightMaterial(uDim), 2],
      [this.lines, line, 3],
    ] as const) {
      const mesh = new Mesh(geometry, material);
      mesh.renderOrder = order;
      mesh.frustumCulled = false;
      mesh.matrixAutoUpdate = false;
      this.group.add(mesh);
    }
    this.group.visible = false;
  }

  hide(): void {
    this.group.visible = false;
  }
  /** e: how far it is dimmed, 0..1. Gives the box round the room, camera px; null: the floor has no such room. */
  show(plan: FloorModel, name: string, turn: Turn, e: number): Float64Array | null {
    if (this.plan !== plan || this.name !== name) this.make(plan, name);
    const { outline, turn: t } = this;
    if (!outline || !outline.pieces) {
      this.group.visible = false;
      return null;
    }
    // (the line's distance from the rooms inside is told in px of the screen: near enough while the zoom is near)
    const near = screen.z < this.z * 1.25 && screen.z > this.z * 0.8;
    if (!near || t.c !== turn.c || t.s !== turn.s || t.cx !== turn.cx || t.cy !== turn.cy) {
      t.c = turn.c;
      t.s = turn.s;
      t.cx = turn.cx;
      t.cy = turn.cy;
      this.z = screen.z;
      outline.update(turn, MARGIN / screen.z);
      this.write(outline);
    }
    this.uCam.value.set(screen.x, screen.y, (2 * screen.z) / screen.W, (-2 * screen.z) / screen.H);
    this.uHalf.value.set(2 / screen.W, -2 / screen.H);
    this.uDpr.value = screen.dpr;
    this.uDim.value = DIM * e;
    this.uColour.value.w = 0.9 * e;
    this.group.visible = e > 0;
    return outline.box;
  }

  private make(plan: FloorModel, name: string): void {
    this.plan = plan;
    this.name = name;
    this.outline = new RoomOutline(plan, name);
    this.turn.c = NaN;
    // the room's colour, paler
    const hue = rgbOf(plan.rooms.find((r) => r.name === name)?.color ?? "#ffffff"),
      line = this.uColour.value;
    line.x = Math.round(hue[0] + (255 - hue[0]) * 0.35) / 255;
    line.y = Math.round(hue[1] + (255 - hue[1]) * 0.35) / 255;
    line.z = Math.round(hue[2] + (255 - hue[2]) * 0.35) / 255;
  }
  private write({ shapes, pieces, line }: RoomOutline): void {
    const at = this.points.array,
      fan = this.fans.array;
    let n = 0;
    for (let k = 0; k < shapes.n; k++) {
      const from = shapes.start[k]!,
        to = Math.min(shapes.start[k + 1]!, MAX_POINTS);
      for (let p = from; p < to; p++) {
        at[p * 3] = shapes.xy[p * 2]!;
        at[p * 3 + 1] = shapes.xy[p * 2 + 1]!;
        at[p * 3 + 2] = k < pieces ? 0 : 0.998;
        if (p < from + 2) continue;
        fan[n++] = from;
        fan[n++] = p - 1;
        fan[n++] = p;
      }
    }
    send(this.points, Math.min(shapes.start[shapes.n]!, MAX_POINTS) * 3);
    send(this.fans, n);
    this.shapes.setDrawRange(0, n);
    this.ends.array.set(line.at.subarray(0, line.n * 12));
    this.offs.array.set(line.off.subarray(0, line.n * 8));
    send(this.ends, line.n * 12);
    send(this.offs, line.n * 8);
    this.lines.setDrawRange(0, line.n * 6);
  }

  dispose(): void {
    this.group.removeFromParent();
    this.shapes.dispose();
    this.lines.dispose();
    this.dark.dispose();
    for (const mesh of this.group.children) ((mesh as Mesh).material as ShaderMaterial).dispose();
  }
}
