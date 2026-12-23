// The robots' pictures for the map, given to whoever puts them on the graphics card (scene/people).
//
//   const feed = createFeed(sink, { pages: 18, finest: 0 });   // sink: base -> uBase, patch -> uShine, uAux, thing -> uFrames
//   feed.need(things of everybody drawn);                      // tables.ts thingsOf(rb.wear); again when it changes
//   await feed.come(things of the shown floor);                // the loading card
//   writeOutfit(rb.wear, (t) => feed.state(t) === THING.here, outfits, row * OUTFIT_MAX);     // at every sink.thing
//   feed.cell(row * FRAME_COUNT + frame, frame, outfits.subarray(...));                       // seen closely: sink.cell
//
// Somebody who wears a thing in state `asked` is not shown yet; `late` and `gone` ones are left out of their row. The other
// numbers of the shader are tables.ts: infoTable, paintTable, keepTable. In the shader a sample in a thing's rectangle
// (x, y, w, h | page, px, py) is held half a texel m of the level inside the rectangle made larger to a multiple of 8,
// clamp(q, m, ceil8(w, h) - m): a thing may be 2 px wide, where the levels' texels are 8.
import { FRAMES, FRAME_COUNT, type FrameNo } from "../../config/robotFrames";
import { WEAR } from "../../config/wear";
import type { CellThing } from "./composer";
import { Pages, rectsOf, shelvesOf, type Rows, type Shelf } from "./pack";
import { sheets as ofThePage, type Asked, type Sheets } from "./sheets";
import { NO_THING } from "./tables";
import { PAGE, THING, type FeedOptions, type RobotFeed, type RobotSink, type ThingState } from "./types";
import { createWorkshop, type Workshop } from "./workshop";

/** pages added at once when there are too few */
const MORE = 4,
  /** close cells being made at a time */
  CELLS = 2;
/** a frame's key in the things' lists: "front-stand" */
const SEEN = FRAMES.map((f) => f.name.slice("master3d-".length));

interface Kept {
  state: ThingState;
  heard: boolean;
  /** when it was last needed */
  used: number;
  shelves: readonly Shelf[];
  /** its rows of the pages, from when it is being packed */
  rows: readonly Rows[] | null;
}

export function createFeed(
  sink: RobotSink,
  { pages: count, finest }: FeedOptions,
  { sheets, shop }: { sheets: Sheets; shop: Workshop } = { sheets: ofThePage, shop: createWorkshop() },
): RobotFeed {
  const things: Kept[] = WEAR.map(() => ({ state: THING.none, heard: false, used: 0, shelves: [], rows: null })),
    pages = new Pages(count),
    needed: ReadonlySet<number>[] = [new Set(), new Set()], // (now; ahead)
    baseLeft = new Set(FRAMES.keys()), // the robot's own pictures not tried yet
    waiting = new Set<() => void>(), // come()
    off: (() => void)[] = [];
  let turn = 0,
    packing = 0,
    cells = 0,
    over = false,
    growing = false,
    held: number[] = []; // things that came while the pages are filled anew: the old ones, still drawn, have them not

  // ---------- told one after another, never from inside a call of ours ----------
  let news: (() => void)[] = [];
  const flush = (): void => {
    const all = news;
    news = [];
    for (const fn of all) if (!over) fn();
    for (const fn of [...waiting]) fn();
  };
  const tell = (fn: () => void): void => {
    if (news.push(fn) === 1) queueMicrotask(flush);
  };
  const setState = (t: number, state: ThingState): void => {
    const e = things[t];
    if (e.state === state) return;
    e.state = state;
    const rects = state === THING.here && e.rows ? rectsOf(e.shelves, e.rows) : null;
    tell(() => sink.thing(t, state, rects));
  };

  // ---------- the robot's own pictures ----------
  const giveBase = (f: FrameNo): void => {
    const { file, value: blob } = sheets.robot(f);
    if (!blob) return;
    shop.do({ kind: "base", frame: f, own: { file, blob }, finest }, (done) => {
      baseLeft.delete(f);
      tell(() => sink.base(f, done && done[0]));
    });
  };
  for (let f = 0; f < FRAME_COUNT; f++) {
    const own = sheets.robot(f),
      look = (): void => {
        if (own.state === "here") giveBase(f);
        else if (own.state !== "asked") {
          baseLeft.delete(f);
          tell(() => own.state === "gone" && sink.base(f, null));
        }
      };
    off.push(own.onChange(look));
    look();
  }

  // ---------- the clothes' pages ----------
  /** Rows for a thing: free ones, those of a thing nobody wears, or more pages. */
  const roomFor = (shelves: readonly Shelf[]): readonly Rows[] => {
    const heights = shelves.map((s) => s.h);
    for (;;) {
      const got = pages.take(heights);
      if (got) return got;
      let idle = -1;
      things.forEach((e, t) => {
        if (e.state !== THING.here || needed[0].has(t) || needed[1].has(t)) return;
        if (idle < 0 || e.used < things[idle].used) idle = t;
      });
      if (idle >= 0) {
        pages.give(things[idle].rows!);
        things[idle].rows = null;
        setState(idle, THING.none);
        continue;
      }
      pages.add(Math.max(MORE, Math.ceil(heights.reduce((n, h) => n + h, 0) / PAGE)));
      const now = pages.count;
      growing = true;
      tell(() => sink.grow(now));
      repack();
    }
  };
  /** All that is drawn in the pages drawn once more; what is held too: the pages may grow again before it is shown. */
  const repack = (): void => {
    const again = held;
    held = [];
    things.forEach((e, t) => (e.state === THING.here || again.includes(t)) && pack(t));
  };
  /** Its shelves drawn into its rows. */
  const pack = (t: number): void => {
    const e = things[t],
      { file, value: blob } = sheets.small(t),
      { rows, shelves } = e;
    if (!rows || !blob) return;
    packing++;
    shop.do({ kind: "thing", sheet: { file, blob }, shelves, finest }, (done) => {
      packing--;
      if (e.rows === rows) {
        if (done) {
          rows.forEach(({ page, y, h }, k) =>
            tell(() => sink.patch({ page, y: y >> finest, h: h >> finest, shine: done[k * 2], aux: done[k * 2 + 1] })),
          );
          if (growing && e.state !== THING.here) held.push(t);
          else setState(t, THING.here);
        } else if (e.state !== THING.here) {
          pages.give(rows);
          e.rows = null;
          setState(t, THING.gone);
        }
      }
      if (packing) return;
      growing = false;
      tell(() => sink.filled());
      for (const k of held) setState(k, THING.here);
      held = [];
    });
  };
  const look = (t: number): void => {
    const e = things[t],
      list = sheets.places(t),
      small = sheets.small(t);
    if (e.rows || e.state === THING.none) return;
    if (list.state === "gone" || small.state === "gone") setState(t, THING.gone);
    else if (list.value && small.value) {
      e.shelves = shelvesOf(list.value.s);
      e.rows = roomFor(e.shelves);
      pack(t);
    } else if (list.state === "late" || small.state === "late") setState(t, THING.late);
  };
  const ask = (t: number, ahead: boolean): void => {
    const e = things[t];
    if (e.state !== THING.none) return;
    setState(t, THING.asked);
    const files: readonly Asked<unknown>[] = [sheets.places(t, ahead), sheets.small(t, ahead)];
    if (!e.heard) for (const a of files) off.push(a.onChange(() => look(t)));
    e.heard = true;
    look(t);
  };

  return {
    need(list, ahead = false) {
      needed[+ahead] = new Set(list);
      turn++;
      for (const t of needed[+ahead]) {
        things[t].used = turn;
        ask(t, ahead);
      }
    },
    state: (t) => things[t].state,
    cell(key, frame, outfit) {
      const own = sheets.robot(frame);
      if (cells >= CELLS || !own.value) return false;
      let all = true;
      for (let k = 0; k < outfit.length && outfit[k] !== NO_THING; k++) {
        const t = outfit[k] & 255,
          list = sheets.places(t);
        if (list.value && !list.value.f[SEEN[frame]]) continue; // (nothing of it is seen from there)
        const s = list.value ? sheets.full(t, frame).state : list.state;
        if (s === "asked" || s === "late") all = false; // (the others are asked for meanwhile)
      }
      if (!all) return false;
      const on: CellThing[] = [];
      for (let k = 0; k < outfit.length && outfit[k] !== NO_THING; k++) {
        const t = outfit[k] & 255,
          at = sheets.places(t).value?.f[SEEN[frame]],
          sheet = at && sheets.full(t, frame);
        if (sheet?.value) on.push({ t, colour: outfit[k] >> 8, at: at!, file: sheet.file, blob: sheet.value });
      }
      cells++;
      shop.do({ kind: "cell", frame, own: { file: own.file, blob: own.value }, on }, (done) => {
        cells--;
        if (done) tell(() => sink.cell(key, done[0]));
      });
      return true;
    },
    again() {
      for (let f = 0; f < FRAME_COUNT; f++) giveBase(f);
      repack();
    },
    come(list) {
      for (const t of list) ask(t, false);
      return new Promise((done) => {
        const check = (): void => {
          if (!over && (baseLeft.size || list.some((t) => things[t].state === THING.asked))) return;
          waiting.delete(check);
          done();
        };
        waiting.add(check);
        check();
      });
    },
    dispose() {
      over = true;
      for (const fn of off) fn();
      shop.dispose();
      flush();
    },
  };
}
