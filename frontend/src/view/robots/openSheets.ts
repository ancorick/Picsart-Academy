// Pictures unpacked for their pixels to be read: off the page's own thread, of the files as they came. One not read for two
// seconds is let go: a full-size sheet is some 6 MB. In the map's worker and, for the wardrobe, on the page.
import type { ReadPart } from "./dress";

export interface OpenPicture {
  readonly w: number;
  readonly h: number;
  readonly read: ReadPart;
}
const REST = 2000;

interface Entry {
  readonly come: Promise<OpenPicture>;
  picture: OpenPicture | null;
  canvas: OffscreenCanvas | HTMLCanvasElement | null;
  at: number;
}
const blank = (w: number, h: number): OffscreenCanvas | HTMLCanvasElement => {
  if (typeof OffscreenCanvas !== "undefined") return new OffscreenCanvas(w, h);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};

export class OpenSheets {
  private readonly kept = new Map<string, Entry>();
  private readonly broken = new Set<string>();
  private sweeping: ReturnType<typeof setTimeout> | undefined;

  /** The picture of a file, unpacked: to be read at once, it may be let go later. Rejects when it is broken. */
  open(file: string, blob: Blob): Promise<OpenPicture> {
    let e = this.kept.get(file);
    if (!e) {
      const made: Entry = { come: createImageBitmap(blob).then((b) => this.put(made, b)), picture: null, canvas: null, at: 0 };
      this.kept.set(file, (e = made));
      made.come.catch(() => this.kept.delete(file));
      this.sweeping ??= setTimeout(this.sweep, REST);
    }
    e.at = performance.now();
    return e.come;
  }
  /** The same without waiting. null: being unpacked; "broken": it cannot be. */
  peek(file: string, blob: Blob): OpenPicture | "broken" | null {
    if (this.broken.has(file)) return "broken";
    this.open(file, blob).catch(() => this.broken.add(file));
    return this.kept.get(file)!.picture;
  }
  /** This one let go now: it is not wanted a second time soon. */
  done(file: string): void {
    this.drop(file);
  }
  /** Everything let go. */
  close(): void {
    for (const file of [...this.kept.keys()]) this.drop(file);
    clearTimeout(this.sweeping);
    this.sweeping = undefined;
  }

  private put(e: Entry, b: ImageBitmap): OpenPicture {
    const canvas = blank(b.width, b.height),
      g = canvas.getContext("2d", { willReadFrequently: true }) as OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D | null;
    if (!g) throw new Error("no canvas");
    g.drawImage(b, 0, 0);
    e.canvas = canvas;
    e.at = performance.now();
    e.picture = { w: b.width, h: b.height, read: (x, y, w, h) => g.getImageData(x, y, w, h).data };
    b.close();
    return e.picture;
  }
  private drop(file: string): void {
    const canvas = this.kept.get(file)?.canvas;
    if (canvas) canvas.width = 0; // (Safari keeps a canvas's memory till it comes to clear up after the page)
    this.kept.delete(file);
  }
  private readonly sweep = (): void => {
    const now = performance.now();
    for (const [file, e] of this.kept) if (e.canvas && now - e.at > REST) this.drop(file);
    this.sweeping = this.kept.size ? setTimeout(this.sweep, REST) : undefined;
  };
}
