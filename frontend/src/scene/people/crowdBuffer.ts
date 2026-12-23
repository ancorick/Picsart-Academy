// The instances of the crowd: eleven numbers a person, written anew every frame from the farthest to the nearest.
import { DynamicDrawUsage, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry } from "three";

/** a card is three rows of two points: its middle row is the line of the feet, where it bends onto the floor */
const CORNERS = [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0, 0, 2, 0, 1, 2, 0],
  FACES = [0, 2, 1, 1, 2, 3, 2, 4, 3, 3, 4, 5];
const ROOM = 128;

export class CrowdBuffer {
  readonly geometry = new InstancedBufferGeometry();
  /** as written: 4, 4, 3 numbers a person, by their slot */
  a = new Float32Array(0);
  b = new Float32Array(0);
  c = new Float32Array(0);
  /** the slot's place among those from far to near */
  depth = new Float32Array(0);
  private order = new Int32Array(0);
  private room = 0;
  private parts: InstancedBufferAttribute[] = [];

  constructor() {
    this.geometry.setAttribute("position", new Float32BufferAttribute(CORNERS, 3));
    this.geometry.setIndex(FACES);
    this.geometry.instanceCount = 0;
    this.roomFor(ROOM);
  }
  /** Room for n people; what was written before is lost. */
  roomFor(n: number): void {
    if (n <= this.room) return;
    while (this.room < n) this.room = this.room ? this.room * 2 : ROOM;
    this.a = new Float32Array(this.room * 4);
    this.b = new Float32Array(this.room * 4);
    this.c = new Float32Array(this.room * 3);
    this.depth = new Float32Array(this.room);
    this.order = Int32Array.from({ length: this.room }, (_, k) => k);
    // (the buffers of the graphics card go with the geometry, it makes new ones at the next frame)
    this.geometry.dispose();
    this.parts = [4, 4, 3].map((size) => new InstancedBufferAttribute(new Float32Array(this.room * size), size).setUsage(DynamicDrawUsage));
    ["aA", "aB", "aC"].forEach((name, k) => this.geometry.setAttribute(name, this.parts[k]!));
  }
  /** The first n slots are written: sorts them and hands them to the graphics card. */
  send(n: number): void {
    const { order, depth, a, b, c } = this,
      [pa, pb, pc] = this.parts as [InstancedBufferAttribute, InstancedBufferAttribute, InstancedBufferAttribute];
    if (n !== this.sent) for (let k = 0; k < n; k++) order[k] = k;
    // (nearly in order from the frame before: about n steps)
    for (let k = 1; k < n; k++) {
      const slot = order[k]!,
        d = depth[slot]!;
      let at = k - 1;
      for (; at >= 0 && depth[order[at]!]! > d; at--) order[at + 1] = order[at]!;
      order[at + 1] = slot;
    }
    for (let k = 0; k < n; k++) {
      const s = order[k]!;
      for (let q = 0; q < 4; q++) {
        pa.array[k * 4 + q] = a[s * 4 + q]!;
        pb.array[k * 4 + q] = b[s * 4 + q]!;
      }
      for (let q = 0; q < 3; q++) pc.array[k * 3 + q] = c[s * 3 + q]!;
    }
    this.sent = this.geometry.instanceCount = n;
    for (const p of this.parts) {
      p.clearUpdateRanges();
      if (!n) continue;
      p.addUpdateRange(0, n * p.itemSize);
      p.needsUpdate = true;
    }
  }
  private sent = 0;
  dispose(): void {
    this.geometry.dispose();
  }
}
