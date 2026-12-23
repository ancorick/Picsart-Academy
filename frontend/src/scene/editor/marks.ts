// The editor's marks over the finished picture (picture/overlay.ts, order 6): a white dashed box round the item chosen,
// the same with pale blue sides where the next one will stand. Worked out in CSS px each frame, a dozen lines each: so
// the dashes keep their size at any zoom, and white stays white whatever the hour.
import { BufferAttribute, BufferGeometry, DoubleSide, DynamicDrawUsage, Mesh, ShaderMaterial } from "three";
import type { FloorNo, Vec2 } from "../../config/types";
import { project, screen } from "../../view/screen";

/** A box on a floor's plan, tiles: its middle, its size, how high it stands. */
export interface MarkBox {
  ci: number;
  cj: number;
  L: number;
  D: number;
  h: number;
}
/** CSS px: half the line's width, a dash, a dash with the gap after it */
const HALF = 1,
  DASH = 6,
  PERIOD = 10;
/** two boxes: 12 edges each, and the four sides and the top of the one to be */
const QUADS = 2 * 12 + 5;
const FILL = -1;

const material = (): ShaderMaterial =>
  new ShaderMaterial({
    name: "editor-marks",
    vertexShader: /* glsl */ `
attribute float aAlong;
varying float vAlong;
void main() { vAlong = aAlong; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: /* glsl */ `
varying float vAlong;
void main() {
  if (vAlong < -.5) { gl_FragColor = vec4(56., 189., 248., 89.25) / 255.; return; }
  if (mod(vAlong, ${PERIOD}.) > ${DASH}.) discard;
  gl_FragColor = vec4(1.);
}`,
    transparent: true,
    side: DoubleSide,
    forceSinglePass: true,
    depthTest: false,
    depthWrite: false,
  });

export class EditorMarks {
  readonly mesh: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly at = new BufferAttribute(new Float32Array(QUADS * 12), 3).setUsage(DynamicDrawUsage);
  /** px along the line from where its dashes begin; FILL: a side */
  private readonly along = new BufferAttribute(new Float32Array(QUADS * 4), 1).setUsage(DynamicDrawUsage);
  private quads = 0;
  /** the box's corners on the screen, x and y: four at the foot, the four over them */
  private readonly c = new Float64Array(16);

  constructor() {
    const g = new BufferGeometry(),
      index = new Uint16Array(QUADS * 6);
    for (let q = 0; q < QUADS; q++) index.set([4 * q, 4 * q + 1, 4 * q + 2, 4 * q, 4 * q + 2, 4 * q + 3], 6 * q);
    g.setAttribute("position", this.at);
    g.setAttribute("aAlong", this.along);
    g.setIndex(new BufferAttribute(index, 1));
    this.mesh = new Mesh(g, material());
    this.mesh.name = "editor-marks";
    this.mesh.renderOrder = 6;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }
  /** Every frame. null: no such mark. */
  show(floor: FloorNo, chosen: MarkBox | null, ghost: MarkBox | null): void {
    this.quads = 0;
    if (chosen && this.corners(chosen, floor)) this.edges();
    if (ghost && this.corners(ghost, floor)) {
      for (let k = 0; k < 4; k++) this.side(k, (k + 1) % 4, ((k + 1) % 4) + 4, k + 4);
      this.side(4, 5, 6, 7);
      this.edges();
    }
    this.mesh.visible = this.quads > 0;
    if (!this.quads) return;
    this.mesh.geometry.setDrawRange(0, this.quads * 6);
    this.at.needsUpdate = this.along.needsUpdate = true;
  }
  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }

  private corners(b: MarkBox, floor: FloorNo): boolean {
    for (let k = 0; k < 8; k++) {
      const east = k % 4 === 1 || k % 4 === 2,
        south = k % 4 > 1;
      if (!project(b.ci + (east ? b.L : -b.L) / 2, b.cj + (south ? b.D : -b.D) / 2, k < 4 ? 0 : b.h, floor, p)) return false;
      this.c[2 * k] = p[0];
      this.c[2 * k + 1] = p[1];
    }
    return true;
  }
  private side(a: number, b: number, c: number, d: number): void {
    const q = this.quads++;
    this.point(4 * q, this.c[2 * a]!, this.c[2 * a + 1]!, FILL);
    this.point(4 * q + 1, this.c[2 * b]!, this.c[2 * b + 1]!, FILL);
    this.point(4 * q + 2, this.c[2 * c]!, this.c[2 * c + 1]!, FILL);
    this.point(4 * q + 3, this.c[2 * d]!, this.c[2 * d + 1]!, FILL);
  }
  /** Round the foot, round the top (the dashes run on over the corners), then the four uprights. */
  private edges(): void {
    for (const from of RINGS) {
      let gone = 0;
      for (let k = 0; k < 4; k++) gone = this.line(from + k, from + ((k + 1) % 4), gone);
    }
    for (let k = 0; k < 4; k++) this.line(k, k + 4, 0);
  }
  private line(a: number, b: number, from: number): number {
    const x0 = this.c[2 * a]!,
      y0 = this.c[2 * a + 1]!,
      x1 = this.c[2 * b]!,
      y1 = this.c[2 * b + 1]!,
      dx = x1 - x0,
      dy = y1 - y0,
      l = Math.sqrt(dx * dx + dy * dy);
    if (l < 1e-6) return from;
    const nx = (-dy / l) * HALF,
      ny = (dx / l) * HALF,
      q = 4 * this.quads++;
    this.point(q, x0 + nx, y0 + ny, from);
    this.point(q + 1, x1 + nx, y1 + ny, from + l);
    this.point(q + 2, x1 - nx, y1 - ny, from + l);
    this.point(q + 3, x0 - nx, y0 - ny, from);
    return from + l;
  }
  private point(v: number, x: number, y: number, along: number): void {
    this.at.setXYZ(v, (x / screen.W) * 2 - 1, 1 - (y / screen.H) * 2, 0);
    this.along.setX(v, along);
  }
}
const RINGS = [0, 4] as const;
const p: Vec2 = [0, 0];
