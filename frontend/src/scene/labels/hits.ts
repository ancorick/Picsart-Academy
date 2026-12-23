// The plates drawn this frame, as plain rectangles for the pointer: CSS px of the picture, in the order they were drawn,
// so the LAST one the point is in is the one seen there. Written by LabelLayer, read by scene/input/pick.ts. The plates
// that never open (staff only, the marks) are not here; an open card's rectangle is its slot of view/cards.ts.
export interface PlateHit {
  /** PlateInfo.key: the room's name */
  key: string;
  x: number;
  y: number;
  w: number;
  h: number;
}
const hits: PlateHit[] = [];
/** Only the first `count` of `hits` are of this frame. */
export const plateHits: { readonly hits: readonly PlateHit[]; count: number } = { hits, count: 0 };

export function clearHits(): void {
  plateHits.count = 0;
}
export function addHit(key: string, x: number, y: number, w: number, h: number): void {
  const at = plateHits.count++;
  const hit = hits[at];
  if (!hit) {
    hits.push({ key, x, y, w, h });
    return;
  }
  hit.key = key;
  hit.x = x;
  hit.y = y;
  hit.w = w;
  hit.h = h;
}
/** The plate at a point, the one on top; null: none. */
export function plateHitAt(sx: number, sy: number): PlateHit | null {
  for (let k = plateHits.count - 1; k >= 0; k--) {
    const p = hits[k]!;
    if (sx >= p.x && sx <= p.x + p.w && sy >= p.y && sy <= p.y + p.h) return p;
  }
  return null;
}
