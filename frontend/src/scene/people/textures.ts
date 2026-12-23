// The robots' pictures on the graphics card: array textures filled piece by piece as view/robots gives them (it makes
// them in a worker), and the small tables the shader dresses the robots by. What comes is kept in a queue in the order it
// came and put on the card a few MB a frame: a page of clothes at once would stop the picture for a moment.
import {
  DataArrayTexture,
  DataTexture,
  FloatType,
  LinearFilter,
  LinearMipmapLinearFilter,
  NearestFilter,
  RedFormat,
  RGBAFormat,
  RGBAIntegerFormat,
  RGFormat,
  ShortType,
  UnsignedByteType,
  UnsignedShortType,
  Vector2,
  Vector3,
  type IUniform,
  type PixelFormat,
  type WebGLRenderer,
} from "three";
import { FRAME_COUNT, type FrameNo } from "../../config/robotFrames";
import { WEAR } from "../../config/wear";
import { COLOURS, infoTable, keepTable, NO_THING, paintTable } from "../../view/robots/tables";
import * as T from "../../view/robots/types";

const uniform = <V>(value: V): IUniform<V> => ({ value });

/** An array of pictures with `levels` halved ones, nothing in it yet. */
function pictures(w: number, h: number, layers: number, levels: number, format: PixelFormat): DataArrayTexture {
  const t = new DataArrayTexture(null, w, h, layers);
  t.format = format;
  t.minFilter = levels > 1 ? LinearMipmapLinearFilter : LinearFilter;
  t.magFilter = LinearFilter;
  t.unpackAlignment = 1;
  t.generateMipmaps = false;
  // (no data: three only takes the room for so many levels)
  t.mipmaps = Array.from({ length: levels }, (_, k) => ({ data: new Uint8Array(0), width: w >> k, height: h >> k }));
  t.source.dataReady = false;
  t.needsUpdate = true;
  return t;
}
function table(data: Float32Array | Int16Array | Uint16Array, w: number, h: number, format: PixelFormat): DataTexture {
  const type = data instanceof Float32Array ? FloatType : data instanceof Int16Array ? ShortType : UnsignedShortType,
    t = new DataTexture(data as Float32Array<ArrayBuffer>, w, h, format, type);
  t.minFilter = t.magFilter = NearestFilter;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}

interface Job {
  bytes: number;
  run(gl: WebGLRenderer): void;
}
/** people in the outfits' table at first; it grows */
const ROWS = 256;
const BYTES = { rgba: 4, rg: 2 } as const;
const LEVELS_SUM = [1, 1.25, 1.3125, 1.328125] as const;

/** What is told as it comes to its turn in the queue. */
export interface TextureEvents {
  /** a thing's state changed */
  thing(): void;
  /** a close cell is here: to be given to putCell with the layer it is to have */
  cell(key: number, levels: T.Levels): void;
}

export class RobotTextures implements T.RobotSink {
  readonly uniforms;
  /** by thing: what is on the card by now, not what the feed has */
  readonly states: Uint8Array = new Uint8Array(WEAR.length);
  /** by frame: 1 on the card */
  readonly bases = new Uint8Array(FRAME_COUNT);
  /** the outfits' rows by Person.uid, view/robots/tables.ts */
  outfits = new Uint16Array(ROWS * T.OUTFIT_MAX).fill(NO_THING);
  private readonly queue: Job[] = [];
  /** things that were on the card when it forgot everything */
  private readonly lost = new Set<number>();
  private readonly frames = new Int16Array(FRAME_COUNT * T.RECT_TEXELS * WEAR.length * 4);
  private readonly levels: number;
  private next: { shine: DataArrayTexture; aux: DataArrayTexture } | null = null;
  // (what a piece is given to three by: never drawn, so it goes straight from here to its place)
  private readonly from = { rgba: new DataTexture(null, 1, 1, RGBAFormat, UnsignedByteType), rg: new DataTexture(null, 1, 1, RGFormat, UnsignedByteType) };
  private readonly at = new Vector3();

  constructor(
    private pages: number,
    private readonly finest: 0 | 1,
    private readonly cells: number,
    private readonly events: TextureEvents,
  ) {
    this.levels = T.LEVELS - finest;
    const { shine, aux } = this.pair(pages);
    this.uniforms = {
      uBase: uniform(pictures(T.BASE_W >> finest, T.BASE_H >> finest, FRAME_COUNT, this.levels, RGBAFormat)),
      uShine: uniform(shine),
      uAux: uniform(aux),
      uFrames: uniform(table(this.frames, FRAME_COUNT * T.RECT_TEXELS, WEAR.length, RGBAIntegerFormat)),
      uInfo: uniform(table(infoTable(), FRAME_COUNT, 2, RGBAFormat)),
      uPaint: uniform(table(paintTable(), COLOURS * 2, WEAR.length, RGBAFormat)),
      uKeep: uniform(table(keepTable(), WEAR.length, WEAR.length * 2, RedFormat)),
      uOutfits: uniform(this.outfitTable()),
      // (one empty layer: the room for all is taken when somebody is first seen closely, most never look)
      uClose: uniform(this.cellTexture(1)),
      /** the finest level there is: x its number, y how many there are after it */
      uLevels: uniform(new Vector2(finest, this.levels - 1)),
    };
  }
  private cellTexture(layers: number): DataArrayTexture {
    return pictures(T.CELL_W, T.CELL_H, layers, T.CELL_LEVELS, RGBAFormat);
  }
  private pair(pages: number): { shine: DataArrayTexture; aux: DataArrayTexture } {
    const side = T.PAGE >> this.finest;
    return { shine: pictures(side, side, pages, this.levels, RGBAFormat), aux: pictures(side, side, pages, this.levels, RGFormat) };
  }
  private outfitTable(): DataTexture {
    return table(this.outfits, T.OUTFIT_MAX / 4, this.outfits.length / T.OUTFIT_MAX, RGBAIntegerFormat);
  }

  // ---------- what the feed gives ----------
  base(frame: FrameNo, levels: T.Levels | null): void {
    if (!levels) return;
    this.add(levels, () => {
      this.put(this.uniforms.uBase.value, "rgba", levels, T.BASE_W >> this.finest, 0, frame);
      this.bases[frame] = 1;
    });
  }
  patch(p: T.PagePatch): void {
    const side = T.PAGE >> this.finest;
    this.add(p.shine, () => this.put(this.next?.shine ?? this.uniforms.uShine.value, "rgba", p.shine, side, p.y, p.page));
    this.add(p.aux, () => this.put(this.next?.aux ?? this.uniforms.uAux.value, "rg", p.aux, side, p.y, p.page));
  }
  thing(t: number, state: T.ThingState, rects: Int16Array | null): void {
    this.queue.push({
      bytes: 0,
      run: () => {
        if (rects) {
          this.frames.set(rects, t * FRAME_COUNT * T.RECT_TEXELS * 4);
          this.uniforms.uFrames.value.needsUpdate = true;
        }
        this.states[t] = state;
        this.events.thing();
      },
    });
  }
  grow(pages: number): void {
    this.queue.push({
      bytes: 0,
      run: () => {
        this.dropNext();
        this.next = this.pair(pages);
        this.pages = pages;
      },
    });
  }
  filled(): void {
    this.queue.push({
      bytes: 0,
      run: () => {
        if (!this.next) return;
        this.uniforms.uShine.value.dispose();
        this.uniforms.uAux.value.dispose();
        this.uniforms.uShine.value = this.next.shine;
        this.uniforms.uAux.value = this.next.aux;
        this.next = null;
      },
    });
    this.queue.push({ bytes: 0, run: () => this.remember() });
  }
  /** The graphics card forgot everything: nobody is drawn half dressed until the feed has given it all again. */
  forget(): void {
    this.bases.fill(0);
    this.states.forEach((state, t) => {
      if (state !== T.THING.here) return;
      this.states[t] = T.THING.asked;
      this.lost.add(t);
    });
    this.events.thing();
  }
  private remember(): void {
    if (!this.lost.size) return;
    for (const t of this.lost) if (this.states[t] === T.THING.asked) this.states[t] = T.THING.here;
    this.lost.clear();
    this.events.thing();
  }
  cell(key: number, levels: T.Levels): void {
    this.add(levels, () => this.events.cell(key, levels));
  }
  /** Puts a close cell's picture into a layer. */
  putCell(levels: T.Levels, layer: number): void {
    const { uClose } = this.uniforms;
    if (uClose.value.image.depth < this.cells) {
      uClose.value.dispose();
      uClose.value = this.cellTexture(this.cells);
    }
    this.put(uClose.value, "rgba", levels, T.CELL_W, 0, layer);
  }

  // ---------- to the card ----------
  private add(levels: T.Levels, run: () => void): void {
    this.queue.push({ bytes: levels.reduce((n, l) => n + l.byteLength, 0), run });
  }
  private gl: WebGLRenderer | null = null;
  private put(to: DataArrayTexture, kind: "rgba" | "rg", levels: T.Levels, w: number, y: number, layer: number): void {
    const from = this.from[kind];
    levels.forEach((data, k) => {
      const lw = w >> k;
      from.image = { data: data as Uint8Array<ArrayBuffer>, width: lw, height: data.length / BYTES[kind] / lw };
      this.gl?.copyTextureToTexture(from, to, null, this.at.set(0, y >> k, layer), 0, k);
    });
  }
  /** Once a frame: at least one piece, then as many as `bytes` allow. Is anything left? */
  upload(gl: WebGLRenderer, bytes: number): boolean {
    this.gl = gl;
    let left = bytes,
      n = 0;
    while (n < this.queue.length && left > 0) {
      const job = this.queue[n++]!;
      job.run(gl);
      left -= job.bytes;
    }
    if (n) this.queue.splice(0, n);
    return this.queue.length > 0;
  }

  /** Room for people up to this uid in the outfits' table. */
  roomFor(uid: number): void {
    const rows = this.outfits.length / T.OUTFIT_MAX;
    if (uid < rows) return;
    const more = new Uint16Array(Math.max(rows * 2, Math.ceil((uid + 1) / ROWS) * ROWS) * T.OUTFIT_MAX).fill(NO_THING);
    more.set(this.outfits);
    this.outfits = more;
    this.uniforms.uOutfits.value.dispose();
    this.uniforms.uOutfits.value = this.outfitTable();
  }
  /** MiB of the graphics card's memory taken by all of it. */
  megabytes(): number {
    const sum = LEVELS_SUM[this.levels - 1]!,
      side = T.PAGE >> this.finest,
      base = (T.BASE_W >> this.finest) * (T.BASE_H >> this.finest) * FRAME_COUNT * 4 * sum,
      pages = side * side * 6 * sum * this.pages * (this.next ? 2 : 1),
      close = T.CELL_W * T.CELL_H * 4 * 1.25 * this.uniforms.uClose.value.image.depth;
    return (base + pages + close + this.frames.byteLength) / 2 ** 20;
  }
  private dropNext(): void {
    this.next?.shine.dispose();
    this.next?.aux.dispose();
    this.next = null;
  }
  dispose(): void {
    this.queue.length = 0;
    this.dropNext();
    for (const u of Object.values(this.uniforms)) if (u.value instanceof DataTexture || u.value instanceof DataArrayTexture) u.value.dispose();
  }
}
