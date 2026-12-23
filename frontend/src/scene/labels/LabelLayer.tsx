// Everything written over the map: rooms' plates, names, bubbles, the followed one's plate, both floors' plates. One
// mesh in the overlay scene, placed anew in every frame, after the camera and the people and before the picture.
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import type { WebGLRenderer } from "three";
import { both } from "../../view/both";
import { cardSlots } from "../../view/cards";
import { screen } from "../../view/screen";
import { sessionNow } from "../../view/session";
import { setOffice } from "../../view/store";
import { overlay } from "../picture/overlay";
import { LabelAtlas } from "./atlas";
import { dropCards, tickCards } from "./cards";
import { FloorPlates } from "./floors";
import { beginFrame, makeFrame, type LabelFrame } from "./frame";
import { Heads } from "./heads";
import { clearHits } from "./hits";
import { beginPainting, newPainting } from "./label";
import { LabelQuads } from "./quads";
import { plateOpen, RoomPlates } from "./rooms";

/** no frame counts for more, seconds */
const LONGEST = 0.1;
/** the atlas may be wiped, and made larger, while a frame is laid out: so many times at most */
const TRIES = 4;

class Layer {
  readonly atlas = new LabelAtlas(devicePixelRatio > 1 ? 2048 : 1024);
  readonly quads = new LabelQuads(this.atlas.texture);
  private readonly painting = newPainting(this.atlas);
  private readonly rooms = new RoomPlates();
  private readonly heads = new Heads();
  private readonly floors = new FloorPlates();
  private at: LabelFrame | null = null;
  private floor = 0;

  frame(gl: WebGLRenderer, dt: number): void {
    const session = sessionNow();
    if (!session) return;
    const f = (this.at ??= makeFrame(this.painting, this.quads, session)),
      { atlas, quads, painting } = this;
    beginFrame(f, session, Math.min(LONGEST, dt));
    this.cards(f);
    beginPainting(painting);
    for (let k = 0, gen = 0; k < TRIES && gen !== atlas.gen; k++) {
      // (wiped on the way: what was placed before that is not there any more)
      gen = atlas.gen;
      quads.begin(screen.W, screen.H, screen.dpr, atlas.side);
      this.heads.drawFollowed(f);
      if (both.on) clearHits();
      else {
        this.heads.drawNames(f);
        this.heads.drawBubbles(f);
        this.rooms.draw(f);
      }
      this.floors.draw(f, session.sim);
      quads.end();
    }
    atlas.flush(gl);
  }
  private cards(f: LabelFrame): void {
    let others = false;
    if (both.on || this.floor !== f.floor) others = dropCards();
    this.floor = f.floor;
    if (!both.on) {
      const open = plateOpen(f.model);
      others = tickCards(open && open.key, open ? open.hue : "", f.dt, f.calm) || others;
    }
    if (others) setOffice({ cards: cardSlots.filter((c) => c.room).map((c) => c.room) });
  }
  dispose(): void {
    clearHits();
    if (dropCards()) setOffice({ cards: [] });
    this.quads.dispose();
    this.atlas.dispose();
  }
}

export function LabelLayer(): null {
  const gl = useThree((s) => s.gl),
    layer = useRef<Layer | null>(null);
  useEffect(() => {
    const made = (layer.current = new Layer());
    overlay.add(made.quads.mesh);
    return () => {
      layer.current = null;
      made.dispose();
    };
  }, []);
  useFrame((_, dt) => layer.current?.frame(gl, dt), -5);
  return null;
}
