// What the robots' pictures come to the scene as: raw levels for its array textures, small tables for its shader. No DOM
// and no three.js here: feed.ts gives these, scene/people puts them on the graphics card.
import type { FrameNo } from "../../config/robotFrames";

/** Halved levels of a picture, the finest first. */
export type Levels = readonly Uint8Array[];

// ---------- sizes ----------
/** The robot alone: a layer a frame (config/robotFrames.ts), at half the size of its pictures, in the top left corner. */
export const BASE_W = 160;
export const BASE_H = 248;
/** The clothes' pages: square, of so many px. */
export const PAGE = 1024;
/** Levels of both of them; a thing's rectangle never touches another's on any of them. */
export const LEVELS = 4;
/** A cell for somebody seen closely: the robot dressed, at the pictures' own size. */
export const CELL_W = 416;
export const CELL_H = 528;
export const CELL_LEVELS = 2;
/** the cell's point nearest to the person's point of the floor: cellCorner (tables.ts) says exactly */
export const CELL_AX = 206;
export const CELL_AY = 484;
/** Most things one can wear at once: the length of an outfit's row. */
export const OUTFIT_MAX = 16;
/** Texels of RECT_TEXELS * 4 numbers for each of a thing's frames in uFrames. */
export const RECT_TEXELS = 3;

// ---------- a thing ----------
/**
 * How far a thing's pictures are. none: never asked for, or let go. asked: on their way, whoever wears it is not shown
 * yet. late: did not come at first, asked for again meanwhile: they are shown without it. here: in the pages. gone: it
 * cannot be had: without it for good.
 */
export const THING = { none: 0, asked: 1, late: 2, here: 3, gone: 4 } as const;
export type ThingState = (typeof THING)[keyof typeof THING];

/**
 * Whole rows of one page, `y` and `h` in px of the finest level given (multiples of 8 at level 0). The same rows of both
 * arrays. shine: RGBA8, premultiplied (what the thing looks like painted black, and its soft shadow). aux: RG8: r the
 * paint, 255 * sqrt(light / 2), g the depth, 0..255 = 0..2.6 helmets, more is nearer; not multiplied by alpha.
 */
export interface PagePatch {
  readonly page: number;
  readonly y: number;
  readonly h: number;
  readonly shine: Levels;
  readonly aux: Levels;
}

/** Who takes what the feed gives. Called one after another, never from inside a call of the feed's own. */
export interface RobotSink {
  /** One of the robot's own 88 pictures, BASE_W x BASE_H, premultiplied; null: it cannot be had. */
  base(frame: FrameNo, levels: Levels | null): void;
  patch(p: PagePatch): void;
  /**
   * A thing's state is another now. With `here`: all its patches were given before, `rects` is its row of uFrames: for
   * each of the 88 frames 3 texels: x, y, w, h on the robot's half-size picture (w 0: nothing of it is seen from there) |
   * page, px, py, 0 | page, px, py, 1 of its second paint (0 at the end: none). All in px of level 0, whatever `finest` is.
   * With `none`: its rows of the pages were given to another; nobody wears it.
   */
  thing(t: number, state: ThingState, rects: Int16Array | null): void;
  /**
   * The pages do not suffice for all that is worn: make both arrays anew with so many. All that is packed is given once
   * more after this, at the same places, then `filled` is called: the old arrays may be drawn till then, no new thing
   * is `here` before it.
   */
  grow(pages: number): void;
  /** All that was asked for is given: nothing is being packed now. */
  filled(): void;
  /** A close cell asked for by RobotFeed.cell: CELL_W x CELL_H, premultiplied, 2 levels. */
  cell(key: number, levels: Levels): void;
}
export interface FeedOptions {
  /** how many pages the arrays were made with: 18 for a floor, 24 for both (the visitor's own things need some too) */
  pages: number;
  /** 1: the finest level is left out (Low quality): every picture of base and patch is half as large, one level fewer */
  finest: 0 | 1;
}

export interface RobotFeed {
  /**
   * The things (their numbers in WEAR) of everybody who is drawn, those still drawn in what they are changing out of too.
   * New ones are asked for. What is not in the list stays in the pages until its room is wanted.
   * ahead: not needed at once (the other floor's): a list of its own, asked for with a low priority.
   */
  need(things: readonly number[], ahead?: boolean): void;
  state(t: number): ThingState;
  /**
   * The robot dressed at the full size, given to sink.cell with this key. outfit: thing + 256 * colour each, 0xffff ends
   * it. false: not now (sheets on their way, or enough is being made): ask again at another frame. No garbage: may be
   * asked at every frame.
   */
  cell(key: number, frame: FrameNo, outfit: ArrayLike<number>): boolean;
  /** Everything given once more: the graphics card forgot its textures. */
  again(): void;
  /** The 88 pictures and these things have come, or failed at the first try: what the loading card waits for. */
  come(things: readonly number[]): Promise<void>;
  dispose(): void;
}
