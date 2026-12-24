// Every model a floor is put together from, by the name setups.ts and extras.ts know it by; each is made once for the
// page's life: they do not depend on the editor's items (10-floor-plan.md 3.5).
import type { FloorNo } from "../types";
import { bay } from "./bay";
import { RACK1, RACK2, booths, coatRack } from "./booths";
import { ceo } from "./ceo";
import { cooler, cupBin, cupHolder } from "./cooler";
import { darthvader } from "./darthvader";
import { entrance } from "./entrance";
import { hack } from "./hack";
import { hopper } from "./hopper";
import { makeRoom } from "./kit";
import type { ModelBuilder, RoomModel } from "./kit";
import { kitchen } from "./kitchen";
import { knuth } from "./knuth";
import { lecture } from "./lecture";
import { library } from "./library";
import { feltScreen, pod, podBin } from "./pod";
import { proxima } from "./proxima";
import { reception } from "./reception";
import { shannon } from "./shannon";
import { shockley } from "./shockley";
import { sirius } from "./sirius";
import { hallSofa } from "./sofa";
import { counter, flight, flightTop, flightUp, landingGlass } from "./stairs";
import { studio } from "./studio";
import { techsupport } from "./techsupport";
import { newYearTree } from "./tree";
import { turing } from "./turing";
import { WINDOWS1, WINDOWS2, windows } from "./windows";
import { workspace2 } from "./workspace2";
import { workspace2e } from "./workspace2e";
import { workspace2w } from "./workspace2w";

interface ModelEntry {
  floor: FloorNo;
  build(m: ModelBuilder): void;
}

/** The hall's cooler on floor 1: its back at the low wall's west end, a small bin on its left, a tube of cups over the bin. Metres. */
const COOLER = { back: 21.795, k: 0.7, side: 9.4 - 0.005, bin: 0.6 } as const;
const depth = 0.33 * COOLER.k, wide = 0.31 * COOLER.k, left = COOLER.side - wide, r = 0.145 * COOLER.bin, bx = COOLER.back - r - 0.01, by = left - r - 0.01;
/** Where they stand, [x0, y0, x1, y1], metres. */
export const COOLER_AT = { cooler: [COOLER.back - depth, left, COOLER.back, COOLER.side], bin: [bx - r, by - r, bx + r, by + r] } as const;
function hallCooler(m: ModelBuilder): void {
  cooler(m, COOLER.back - depth, left, { white: true, face: "w", scale: COOLER.k });
  cupBin(m, bx, by, { white: true, scale: COOLER.bin });
  cupHolder(m, left, COOLER.back - depth / 2, { dir: -1, lift: -0.55, axis: "y" });
}

export const MODELS = {
  lecture: { floor: 1, build: lecture },
  studio: { floor: 1, build: studio },
  library: { floor: 1, build: library },
  hopper: { floor: 1, build: hopper },
  kitchen: { floor: 1, build: kitchen },
  hack: { floor: 1, build: hack },
  ceo: { floor: 1, build: ceo },
  entrance: { floor: 1, build: entrance },
  reception: { floor: 1, build: m => reception(m) },
  windows1: { floor: 1, build: m => windows(m, WINDOWS1) },
  cooler: { floor: 1, build: hallCooler },
  pod: { floor: 1, build: pod },
  bin: { floor: 1, build: podBin },
  stairs: { floor: 1, build: m => (flight(m), counter(m)) },
  flightUp: { floor: 1, build: flightUp },
  booths: { floor: 1, build: m => (booths(m), coatRack(m, RACK1)) },
  sofa: { floor: 1, build: hallSofa },
  tree: { floor: 1, build: newYearTree },
  tech: { floor: 1, build: techsupport },
  knuth: { floor: 2, build: knuth },
  shannon: { floor: 2, build: shannon },
  stairs2: { floor: 2, build: m => (flightTop(m), landingGlass(m)) },
  bay: { floor: 2, build: bay },
  darthvader: { floor: 2, build: darthvader },
  sirius: { floor: 2, build: sirius },
  proxima: { floor: 2, build: proxima },
  turing: { floor: 2, build: turing },
  shockley: { floor: 2, build: shockley },
  workspace2: { floor: 2, build: workspace2 },
  workspace2e: { floor: 2, build: workspace2e },
  workspace2w: { floor: 2, build: workspace2w },
  windows2: { floor: 2, build: m => windows(m, WINDOWS2) },
  screen: { floor: 2, build: m => (feltScreen(m), coatRack(m, RACK2)) },
} as const satisfies Record<string, ModelEntry>;
export type ModelKey = keyof typeof MODELS;
export const keysOf = (n: FloorNo): ModelKey[] => (Object.keys(MODELS) as ModelKey[]).filter(k => MODELS[k].floor === n);

const made = new Map<ModelKey, RoomModel>();
/** Read only: every build of a floor takes from the same one. */
export function modelOf(key: ModelKey): RoomModel {
  let model = made.get(key);
  if (!model) made.set(key, (model = makeRoom(MODELS[key].build)));
  return model;
}
