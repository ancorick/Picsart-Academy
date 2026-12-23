// Pictures made smaller by halves, each level of the one before, and the levels of the clothes' pages: by hand, one
// rectangle apart from another, for the graphics card's own would mix a sleeve of one frame into the next one's.
import { frameOf, type ReadPart } from "./dress";
import { up, type Shelf } from "./pack";
import { PAGE, type Levels } from "./types";

type Bytes = Uint8Array<ArrayBuffer>;
/** Half of a picture of n bytes a pixel, its sides even. */
export function halved(from: Uint8Array, w: number, h: number, n: number): Bytes {
  const W = w >> 1,
    H = h >> 1,
    o = new Uint8Array(W * H * n);
  for (let y = 0, q = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      for (let c = 0; c < n; c++, q++) {
        const k = (y * 2 * w + x * 2) * n + c;
        o[q] = (from[k] + from[k + n] + from[k + w * n] + from[k + w * n + n] + 2) >> 2;
      }
  return o;
}
/** The picture and its halves, `count` in all, the first `skip` of them left out. */
export function levelsOf(px: Bytes, w: number, h: number, n: number, count: number, skip = 0): Bytes[] {
  const all = [px];
  for (let k = 1; k < count; k++) all.push(halved(all[k - 1], w >> (k - 1), h >> (k - 1), n));
  return all.slice(skip);
}

/**
 * A shelf's rows: of each of its frames the shine, multiplied by its alpha, and at the same place of the other array the
 * paint and the depth; of a second paint's rectangle these two only. Round the rectangle, to the next multiple of 8,
 * there is nothing of the shine, and the paint and the depth go on as at its edge: at any level a sample between the
 * texels takes nothing foreign.
 */
export function drawShelf({ h: H, items }: Shelf, read: ReadPart, count: number, skip: number): { shine: Levels; aux: Levels } {
  const shine = new Uint8Array(PAGE * H * 4),
    aux = new Uint8Array(PAGE * H * 2);
  for (const { at, second, x: X } of items) {
    const f = frameOf(read, at),
      { w, h, depth } = f,
      paint = second ? f.second : f.paint;
    for (let y = 0; y < h && !second; y++)
      for (let x = 0, k = y * w, q = (y * PAGE + X) * 4; x < w; x++, k++, q += 4) {
        const a = f.shine[k * 4 + 3],
          m = a / 255;
        shine[q] = f.shine[k * 4] * m + 0.5;
        shine[q + 1] = f.shine[k * 4 + 1] * m + 0.5;
        shine[q + 2] = f.shine[k * 4 + 2] * m + 0.5;
        shine[q + 3] = a;
      }
    for (let y = 0; y < up(h); y++)
      for (let x = 0, q = (y * PAGE + X) * 2; x < up(w); x++, q += 2) {
        const i = Math.min(x, w - 1),
          j = Math.min(y, h - 1);
        if (paint) aux[q] = paint[j * w + i];
        aux[q + 1] = depth[(j >> 1) * (w >> 1) + (i >> 1)];
      }
  }
  return { shine: levelsOf(shine, PAGE, H, 4, count, skip), aux: levelsOf(aux, PAGE, H, 2, count, skip) };
}
