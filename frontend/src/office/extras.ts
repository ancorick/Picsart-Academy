// What stands in the halls, not in a room of its own: the sofa, the pod, the stairs, the booths, the desks by a wall. Each
// is a model at its own place: what the plan had there goes, nobody stands where it stands now, some bring places
// (10-floor-plan.md 2.7 steps 3-5 and 12, 90-gaps-files.md C). Before them the few things of the plan that are fitted to
// what came later. Tiles.
import type { FloorNo, Rect } from "../config/types";
import { M, rgbOf } from "../config/types";
import { footprint } from "./geometry";
import { isFence } from "./items";
import type { DraftObject } from "./items";
import { COOLER_AT, modelOf } from "./models";
import type { ModelKey } from "./models";
import { BOOTHS } from "./models/booths";
import { CEO } from "./models/ceo";
import { ENTRANCE } from "./models/entrance";
import { claddingFaces } from "./models/reception";
import { FLIGHT_CLEARS } from "./models/stairs";
import { TECHSUPPORT } from "./models/techsupport";
import { WORKSPACE2 } from "./models/workspace2";
import { blockOf, chairOf, spotOf, within } from "./setups";
import type { Draft } from "./setups";
import { COLUMN2 } from "./storeys";

const metres = ([x0, y0, x1, y1]: Rect): Rect => [x0 * M, y0 * M, x1 * M, y1 * M];
const at = (o: DraftObject, r: Rect): boolean => within([r], o.ci, o.cj);
const wallBox = (o: DraftObject): boolean => o.piece === "box" && o.wallLike;

interface Hall {
  model: ModelKey;
  /** what keeps people out is called so, not as the model */
  piece?: string;
  /** the room of what it brings; for the middle of a thing at j */
  room: string | ((j: number) => string);
  /** the plan's things it takes the place of */
  gone?: (o: DraftObject) => boolean;
  /** keeps people out besides the model's own */
  blocks?: readonly Rect[];
  /** nobody stands on these; not given: on what keeps people out */
  clears?: readonly Rect[];
  /** the places to sit stay all the same: the CEO's behind the desk, those of the work tables */
  sittersStay?: boolean;
}
const SOFA_WAS: Rect = [31, 19.5, 34.6, 29.5], POD_WAS: Rect = [29, 13, 33.4, 16.6], STAIRS_WERE: Rect = [26.5, 19, 29.8, 23.2];
const [B0, B1, B2, B3] = BOOTHS.area, BOARD_WAS: Rect = metres([19.9, 18.05, 21.5, 19.65]);

/** In the old order: a place brought by a later one is not cleared by an earlier. */
const HALLS: Readonly<Record<FloorNo, readonly Hall[]>> = {
  1: [
    { model: "ceo", room: "general", gone: o => (o.piece === "ceo-desk" || o.piece.startsWith("plant-")) && at(o, CEO.area), sittersStay: true },
    { model: "entrance", room: "general-s", gone: o => o.piece === "whiteboard" && at(o, BOARD_WAS), blocks: [ENTRANCE.column] },
    { model: "pod", room: "general-s", gone: o => (o.piece === "whiteboard" || wallBox(o)) && at(o, POD_WAS) },
    { model: "bin", room: "general-s" },
    // (the flight stands on less than what is kept free round it: a longer one stood there)
    { model: "stairs", room: "general-s", gone: o => (wallBox(o) || o.legs) && at(o, STAIRS_WERE), clears: [metres(FLIGHT_CLEARS)] },
    { model: "booths", room: "managers-s", gone: o => (o.piece === "armchair" || o.piece === "coffee-table" || wallBox(o)) && at(o, [B0, B1, B2 + 1, B3]), clears: [] },
    // (not "sofa": that is the plan's, a seat a straight step may cross)
    { model: "sofa", piece: "hall-sofa", room: "general-s", gone: o => (o.piece === "sofa" || o.piece === "armchair") && at(o, SOFA_WAS) },
    { model: "tree", room: "general-s" },
    { model: "tech", room: "general", gone: o => !o.wallLike && !o.glass && at(o, TECHSUPPORT.area) },
  ],
  2: [
    { model: "workspace2", room: "staff", gone: o => (o.piece === "bookshelf" && at(o, WORKSPACE2.shelves)) || (o.piece === "sideboard" && at(o, WORKSPACE2.corner)) || (o.piece === "water-cooler" && o.ci < 6.4 * M && o.cj < 0.8 * M), blocks: [WORKSPACE2.pier], sittersStay: true },
    { model: "screen", room: j => (j < COLUMN2.y0 * M ? "hall2-e" : "hall2-s") },
  ],
};

/** The plan's things that give way or are fitted, before anything is put. */
export function clearHalls(f: Draft): void {
  if (f.n === 1) {
    glassAtFence(f.objects);
    studyPlace(f);
  } else for (const o of f.objects) shortTable(o);
  f.objects = f.objects.filter(o => o.placed || !HALLS[f.n].some(h => h.gone?.(o)));
}
/** A pane running into the wooden partition stops at its face, under the top's overhang. */
function glassAtFence(objects: readonly DraftObject[]): void {
  const fences = objects.filter(isFence), over = 0.03 * M;
  for (const g of objects) {
    if (!g.glass || g.D <= g.L) continue;
    for (const b of fences) {
      const [x0, y0, x1, y1] = footprint(b), from = g.cj - g.D / 2, to = g.cj + g.D / 2, f0 = y0 - over, f1 = y1 + over;
      if (g.ci < x0 || g.ci > x1) continue;
      if (to > f0 && to <= f1 + 0.01 && from < f0) Object.assign(g, { D: f0 - from, cj: (from + f0) / 2 });
      else if (from < f1 && from >= f0 - 0.01 && to > f1) Object.assign(g, { D: to - f1, cj: (f1 + to) / 2 });
    }
  }
}
const [TABLE, BENCH, FRONT, FRAME] = (["#36383c", "#c27430", "#b4652a", "#141518"] as const).map(rgbOf) as [DraftObject["top"], DraftObject["top"], DraftObject["top"], DraftObject["top"]];
/** Study Place: black tops on black steel, teak benches and wooden fronts just under the tops, all before the claddings. */
function studyPlace({ rooms, objects }: Draft): void {
  const room = rooms.find(r => r.id === "reception"), { east, south } = claddingFaces(room), gap = 0.01;
  for (const o of objects) {
    if (o.room !== "reception" || o.wallLike || o.glass) continue;
    if (o.piece === "box") {
      if (o.legs) Object.assign(o, { top: o.H >= 20 ? TABLE : BENCH, legColour: FRAME, grain: true });
      else Object.assign(o, { top: FRONT, H: 21, grain: true, wood: false });
    }
    if (o.ci + o.L / 2 > east - gap && o.ci < east - gap) o.ci = east - gap - o.L / 2;
    if (o.cj + o.D / 2 > south - gap && o.cj < south - gap) o.cj = south - gap - o.D / 2;
  }
}
/** Floor 2: the long table by the north wall leaves room for the cooler; its laptops keep their places. */
function shortTable(o: DraftObject): void {
  const { at: [x, y], from } = WORKSPACE2.table, near = 0.05 * M, end = o.ci + o.L / 2;
  if (o.piece === "box" && o.legs && Math.abs(o.ci - x) < near && Math.abs(o.cj - y) < near) Object.assign(o, { ci: (from + end) / 2, L: end - from });
}

/** The hall's cooler of the plan: a model, with a bin by it (models/index.ts). */
export const isHallCooler = (f: Pick<Draft, "n">, o: DraftObject): boolean => f.n === 1 && o.piece === "water-cooler" && !o.placed && o.room.startsWith("general");

/** What keeps people out in the halls, and the places there: after the rooms' and the chairs' own. */
export function standHalls(f: Draft): void {
  for (const o of f.objects.filter(q => isHallCooler(f, q))) {
    const [x0, y0, x1, y1] = metres(COOLER_AT.cooler);
    Object.assign(o, { ci: (x0 + x1) / 2, cj: (y0 + y1) / 2, L: x1 - x0, D: y1 - y0 });
    f.objects.push(blockOf("bin", "general-s", metres(COOLER_AT.bin)));
  }
  for (const h of HALLS[f.n]) {
    const model = modelOf(h.model), { room } = h, roomOf = typeof room === "string" ? () => room : room, blocks = [...model.blocks, ...(h.blocks ?? [])], clears = h.clears ?? blocks, e = 0.3;
    f.objects.push(...blocks.map(b => blockOf(h.piece ?? h.model, roomOf((b[1] + b[3]) / 2), b)));
    f.spots = f.spots.filter(p => (h.sittersStay && p.kind === "desk") || !clears.some(b => p.i > b[0] - e && p.i < b[2] + e && p.j > b[1] - e && p.j < b[3] + e));
    f.spots.push(...model.places.map(p => spotOf(p, roomOf(p.j))));
    if (h.model !== "tech") continue;
    // (its chair stands towards the window desk, as its place looks)
    f.spots.push(spotOf(TECHSUPPORT.seat, "general"));
    f.objects.push(...model.chairs.map(c => chairOf({ ...c, dir: [0, -1] }, "general")));
  }
}
