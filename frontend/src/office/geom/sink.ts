// Arrays that grow, and the four places where vertices are written. A floor has 100 000 of them: no object a vertex.
import type { Rgb } from "../types";
import type { Moves } from "./rules";
import type { Blocks, LineBuffers, MeshBuffers, MeshName, RisingBuffers, Span } from "./types";

/** 0 A, 1 B, 2 C (types.ts, BLOCKS) */
export type Block = 0 | 1 | 2;

type Typed = Float32Array | Uint32Array | Uint16Array | Uint8Array | Int8Array;
function wider<T extends Typed>(a: T, length: number): T {
  const Kind = a.constructor as new (n: number) => T;
  const b = new Kind(Math.max(length, a.length * 2));
  b.set(a);
  return b;
}

/** Numbers put one after another. */
class Indices {
  data = new Uint32Array(1024);
  n = 0;
  room(k: number): void {
    if (this.n + k > this.data.length) this.data = wider(this.data, this.n + k);
  }
}

/** What a vertex is, besides its place: set once a shape, not passed with each corner. */
export interface Pen {
  shade: number;
  /** puff or glow */
  extra: number;
  surface: number;
  thing: number;
  moves: Moves;
}

/** Vertices and three lists of indices, one a block. rules: with the attributes of what follows the turn. */
export class MeshSink {
  n = 0;
  private position: Float32Array;
  private normal: Int8Array;
  private color: Uint8Array;
  private look: Uint8Array;
  private thing: Uint16Array;
  private wallN: Int8Array;
  private rule: Uint8Array;
  private z: Float32Array;
  readonly blocks: readonly [Indices, Indices, Indices] = [new Indices(), new Indices(), new Indices()];
  /** size: how many vertices to begin with: about a floor's, so that nothing is copied while it grows */
  constructor(
    readonly name: MeshName,
    private readonly rules: boolean,
    size = 4096,
  ) {
    const k = rules ? size : 0;
    this.position = new Float32Array(3 * size);
    this.normal = new Int8Array(4 * size);
    this.color = new Uint8Array(4 * size);
    this.look = new Uint8Array(4 * size);
    this.thing = new Uint16Array(size);
    this.wallN = new Int8Array(4 * k);
    this.rule = new Uint8Array(4 * k);
    this.z = new Float32Array(2 * k);
  }

  /** Before the corners of a shape: k more vertices are coming. */
  room(k: number): void {
    const need = this.n + k;
    if (need <= this.thing.length) return;
    this.thing = wider(this.thing, need);
    const N = this.thing.length;
    this.position = wider(this.position, 3 * N);
    this.normal = wider(this.normal, 4 * N);
    this.color = wider(this.color, 4 * N);
    this.look = wider(this.look, 4 * N);
    if (!this.rules) return;
    this.wallN = wider(this.wallN, 4 * N);
    this.rule = wider(this.rule, 4 * N);
    this.z = wider(this.z, 2 * N);
  }
  /** (i, j, height) in, (x, y, z) = (i, height, j) out; the normal the same. Returns the vertex's number. */
  vertex(pen: Pen, i: number, j: number, h: number, ni: number, nj: number, nh: number, c: Rgb, a: number, role: number): number {
    const n = this.n++, n3 = 3 * n, n4 = 4 * n, m = pen.moves;
    this.position[n3] = i;
    this.position[n3 + 1] = h;
    this.position[n3 + 2] = j;
    this.normal[n4] = Math.round(ni * 127);
    this.normal[n4 + 1] = Math.round(nh * 127);
    this.normal[n4 + 2] = Math.round(nj * 127);
    this.color[n4] = byte(c[0]);
    this.color[n4 + 1] = byte(c[1]);
    this.color[n4 + 2] = byte(c[2]);
    this.color[n4 + 3] = byte(a * 255);
    this.look[n4] = pen.shade;
    this.look[n4 + 1] = pen.extra;
    this.look[n4 + 2] = pen.surface;
    this.look[n4 + 3] = role;
    this.thing[n] = pen.thing;
    if (this.rules) {
      this.wallN[n4] = m.n[0];
      this.wallN[n4 + 1] = m.n[1];
      this.wallN[n4 + 2] = m.n[2];
      this.wallN[n4 + 3] = m.n[3];
      this.rule[n4] = m.mode;
      this.rule[n4 + 1] = m.part;
      this.rule[n4 + 2] = m.raise;
      this.rule[n4 + 3] = m.row;
      this.z[2 * n] = m.foot;
      this.z[2 * n + 1] = m.top;
    }
    return n;
  }
  triangle(block: Block, p: number, q: number, r: number): void {
    const I = this.blocks[block];
    I.room(3);
    I.data[I.n++] = p;
    I.data[I.n++] = q;
    I.data[I.n++] = r;
  }
  /** A convex polygon of vertices first .. first + k - 1, in their order. */
  fan(block: Block, first: number, k: number): void {
    for (let q = 1; q + 1 < k; q++) this.triangle(block, first, first + q, first + q + 1);
  }

  get counts(): Blocks {
    return { a: this.blocks[0].n, b: this.blocks[1].n, c: this.blocks[2].n };
  }
  mesh(): MeshBuffers {
    const { n } = this, [A, B, C] = this.blocks;
    const index = new Uint32Array(A.n + B.n + C.n);
    index.set(A.data.subarray(0, A.n));
    index.set(B.data.subarray(0, B.n), A.n);
    index.set(C.data.subarray(0, C.n), A.n + B.n);
    return {
      ...this.counts,
      vertices: n,
      position: this.position.slice(0, 3 * n),
      normal: this.normal.slice(0, 4 * n),
      color: this.color.slice(0, 4 * n),
      aLook: this.look.slice(0, 4 * n),
      aThing: this.thing.slice(0, n),
      index,
    };
  }
  rising(): RisingBuffers {
    const { n } = this;
    return { ...this.mesh(), aWallN: this.wallN.slice(0, 4 * n), aRule: this.rule.slice(0, 4 * n), aZ: this.z.slice(0, 2 * n) };
  }
}
const byte = (v: number): number => (v <= 0 ? 0 : v >= 255 ? 255 : Math.round(v));

/** A wall along a line's edge: its rule and whether its colour is another one. */
export interface Neighbour {
  moves: Moves;
  other: boolean;
}
type P3 = readonly [number, number, number];

/** Lines: a MeshSink and what only lines have. */
export class LineSink {
  readonly mesh: MeshSink;
  private to = new Float32Array(3 * 1024);
  private side = new Int8Array(4 * 1024);
  private nbN = new Int8Array(4 * 1024);
  private nb = new Uint8Array(4 * 1024);
  private nbTop = new Float32Array(1024);
  constructor(name: MeshName) {
    this.mesh = new MeshSink(name, true);
  }
  /** From p to q (i, j, height), of a face looking along n (null: seen from everywhere). */
  line(block: Block, pen: Pen, p: P3, q: P3, roleP: number, roleQ: number, n: P3 | null, c: Rgb, a: number, nb: Neighbour | null = null): void {
    const M = this.mesh, base = M.n;
    M.room(4);
    if (base + 4 > this.nbTop.length) {
      this.nbTop = wider(this.nbTop, base + 4);
      const N = this.nbTop.length;
      this.to = wider(this.to, 3 * N);
      this.side = wider(this.side, 4 * N);
      this.nbN = wider(this.nbN, 4 * N);
      this.nb = wider(this.nb, 4 * N);
    }
    // (seen from its own end the other end lies the other way, so the sides change places)
    for (let k = 0; k < 4; k++) {
      const far = k === 1 || k === 2, own = far ? q : p, other = far ? p : q, v = 4 * (base + k);
      M.vertex(pen, own[0], own[1], own[2], n ? n[0] : 0, n ? n[1] : 0, n ? n[2] : 0, c, a, far ? roleQ : roleP);
      this.to[3 * (base + k)] = other[0];
      this.to[3 * (base + k) + 1] = other[2];
      this.to[3 * (base + k) + 2] = other[1];
      this.side[v] = (k < 2 ? -1 : 1) * (far ? -1 : 1);
      this.side[v + 1] = 1;
      this.side[v + 2] = far ? roleP : roleQ;
      if (!nb) continue;
      for (let d = 0; d < 4; d++) this.nbN[v + d] = nb.moves.n[d as 0 | 1 | 2 | 3];
      this.nb[v] = 1;
      this.nb[v + 1] = nb.other ? 1 : 0;
      this.nb[v + 2] = nb.moves.raise;
      this.nbTop[base + k] = nb.moves.top;
    }
    M.triangle(block, base, base + 1, base + 2);
    M.triangle(block, base, base + 2, base + 3);
  }
  buffers(): LineBuffers {
    const n = this.mesh.n;
    return { ...this.mesh.rising(), aTo: this.to.slice(0, 3 * n), aSide: this.side.slice(0, 4 * n), aNbN: this.nbN.slice(0, 4 * n), aNb: this.nb.slice(0, 4 * n), aNbTop: this.nbTop.slice(0, n) };
  }
}

/** Where a thing begins in a sink; span() then says what it became. The index's start is within the block. */
export class Mark {
  private readonly v: number;
  private readonly i: number;
  constructor(
    private readonly sink: MeshSink,
    private readonly block: Block,
  ) {
    this.v = sink.n;
    this.i = sink.blocks[block].n;
  }
  /** Call when all is written: the blocks' places in the index are known only then. null: nothing was put. */
  end(): (() => Span) | null {
    const { sink, block, v, i } = this, vertices = sink.n - v, count = sink.blocks[block].n - i;
    if (!vertices) return null;
    return () => {
      const { a, b } = sink.counts, start = i + (block > 0 ? a : 0) + (block > 1 ? b : 0);
      return sink.name === "glass" ? { mesh: "glass", vertex: v, vertices, start: 0, count: 0 } : { mesh: sink.name, vertex: v, vertices, start, count };
    };
  }
}
