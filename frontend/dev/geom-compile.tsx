// The arrays of office/geom as they come, with nothing of the scene's: heights and shades are worked out here on the
// processor, by the test's twin of the shader. ?n=1&turn=0&zoom=0.6&i=24&j=15&lower=1&flat=1 (flat: no lines)
import { BufferAttribute, BufferGeometry, Color, ColorManagement, DoubleSide, LineBasicMaterial, LineSegments, LinearSRGBColorSpace, Mesh, MeshBasicMaterial, OrthographicCamera, Scene, WebGLRenderer } from "three";
import { buildFloor } from "../src/office/floor";
import { HEIGHT_SCALE } from "../src/office/storeys";
import { compile } from "../src/office/geom/compile";
import { heightNow } from "../src/office/geom/testkit";
import { drawRange } from "../src/office/geom/types";
import type { LineBuffers, MeshBuffers, RisingBuffers } from "../src/office/geom/types";
import { shadeOf } from "../src/scene/solids/shade";

ColorManagement.enabled = false;
const q = new URLSearchParams(location.search), num = (k: string, or: number): number => Number(q.get(k) ?? or);
const n = num("n", 1) === 2 ? 2 : 1, turn = num("turn", 0), lower = q.has("lower"), zoom = num("zoom", 0.6), a = (turn * Math.PI) / 2, vc = Math.cos(a), vs = Math.sin(a);
const floor = compile(buildFloor(n)), scene = new Scene();
scene.background = new Color(0.86, 0.88, 0.9);

function heights(m: MeshBuffers | RisingBuffers): { pos: Float32Array; gone: Uint8Array } {
  const pos = m.position.slice(), gone = new Uint8Array(m.vertices);
  if ("aRule" in m)
    for (let v = 0; v < m.vertices; v++) {
      const h = heightNow(m, v, floor.panes, { vc, vs, lower });
      if (h === null) gone[v] = 1;
      else pos[3 * v + 1] = h;
    }
  return { pos, gone };
}
function mesh(m: MeshBuffers | RisingBuffers, index: Uint32Array, clear: boolean, order: number): void {
  const { pos, gone } = heights(m), colour = new Float32Array(4 * m.vertices);
  for (let v = 0; v < m.vertices; v++) {
    const x = m.normal[4 * v]! / 127, y = m.normal[4 * v + 1]! / 127, z = m.normal[4 * v + 2]! / 127;
    const { k, add } = shadeOf(m.aLook[4 * v]!, x * vc - z * vs, x * vs + z * vc, y, m.aLook[4 * v + 1]);
    for (let c = 0; c < 3; c++) colour[4 * v + c] = Math.min(1, (m.color[4 * v + c]! / 255) * k + add);
    colour[4 * v + 3] = m.color[4 * v + 3]! / 255;
  }
  const { start, count } = drawRange(m, lower), g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("color", new BufferAttribute(colour, 4));
  g.setIndex(new BufferAttribute(index.subarray(start, start + count).filter((_, k, list) => !gone[list[k - (k % 3)]!]), 1));
  const it = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, transparent: clear, depthWrite: !clear, ...(q.has("inside") ? { side: DoubleSide } : {}) }));
  it.renderOrder = order;
  it.scale.y = HEIGHT_SCALE;
  scene.add(it);
}
function lines(m: LineBuffers, order: number): void {
  const { pos, gone } = heights(m), { start, count } = drawRange(m, lower), at: number[] = [], colour: number[] = [];
  for (let k = start; k < start + count; k += 6) {
    const v = m.index[k]!, w = v + 1, nx = m.normal[4 * v]!, ny = m.normal[4 * v + 1]!, nz = m.normal[4 * v + 2]!;
    if (gone[v] || ((nx || ny || nz) && nx * (vc + vs) + nz * (vc - vs) + 1.25 * ny <= 0)) continue;
    // nearer by a hair, as the scene's lines are
    for (const e of [v, w]) at.push(pos[3 * e]! + 0.01 * (vc + vs), pos[3 * e + 1]! + 0.01, pos[3 * e + 2]! + 0.01 * (vc - vs)), colour.push(...[0, 1, 2, 3].map(c => m.color[4 * e + c]! / 255));
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(at), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(colour), 4));
  const it = new LineSegments(g, new LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
  it.renderOrder = order;
  it.scale.y = HEIGHT_SCALE;
  scene.add(it);
}
mesh(floor.still, floor.still.index, false, 1);
mesh(floor.rising, floor.rising.index, false, 1);
if (!q.has("flat")) lines(floor.lines, 2);
mesh(floor.glass, floor.glass.orders[(((turn % 4) + 4) % 4) as 0 | 1 | 2 | 3], true, 8);
if (!q.has("flat")) lines(floor.glassLines, 9);

const renderer = new WebGLRenderer({ antialias: true });
// colours go through as they are (90-gaps-contradictions.md 1.1)
renderer.outputColorSpace = LinearSRGBColorSpace;
renderer.setSize(innerWidth, innerHeight);
document.body.append(renderer.domElement);
// 42.43 CSS pixels a tile at zoom 1, seen from 30 degrees above
const half = 1 / (2 * 42.4264 * zoom), camera = new OrthographicCamera(-innerWidth * half, innerWidth * half, innerHeight * half, -innerHeight * half, 1, 400);
const i = num("i", 24.56), j = num("j", n === 1 ? 15.68 : 14.47), far = 150, flat = Math.cos(Math.PI / 6) / Math.SQRT2;
camera.position.set(i + far * flat * (vc + vs), far / 2, j + far * flat * (vc - vs));
camera.lookAt(i, 0, j);
renderer.render(scene, camera);
