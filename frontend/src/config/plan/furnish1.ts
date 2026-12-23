// The first floor's own furniture and people, metres of the plan: what is not one of the editor's items. A list of steps in
// one order: that order numbers the people (Student 1 ..) and is kept by the objects and the places. Many chairs and benches
// here are the editor's items (items1.ts): then only the place is made.
import type { Vec2 } from "../types";
import type { Draw, Furnish, FurnishStep, Look, PlanPiece, Who } from "./types";

type Seat = readonly [x: number, y: number, look: Look, tuck?: Vec2];

const range = (n: number): number[] => [...Array(n).keys()];

function furnish1(): Furnish {
  const draws: Draw[] = [];
  const steps: FurnishStep[] = [];
  const put = (piece: string, x: number, y: number, L: number, D: number, more: Partial<PlanPiece> = {}): number =>
    steps.push({ k: "piece", piece, x, y, L, D, ...more });
  const chair = (at: Seat, item: boolean, who: Who | null, draw: readonly [number, number] | null): number => {
    const [x, y, look, tuck] = at;
    return steps.push({ k: "chair", x, y, look, item, ...(tuck ? { tuck } : {}), who, draw });
  };
  /** the next draw: `take` of `of` chairs are taken; gives what puts them, one after another */
  const drawn = (of: number, take: number, who: Who, item: boolean): ((at: Seat) => number) => {
    const draw = draws.push({ of, take, who }) - 1;
    let k = 0;
    return at => chair(at, item, null, [draw, k++]);
  };
  const person = (who: Who, x: number, y: number, patrol = false): number =>
    steps.push({ k: "person", who, x, y, patrol });
  const spot = (kind: "stand" | "coffee", x: number, y: number): number => steps.push({ k: "spot", kind, x, y });

  // --- Ada Lovelace: 6 columns x 9 chairs (0.79 m apart), each column with one long white table east of it and a laptop on
  // it in front of every chair. Pushed to the south-west corner of the room: the teacher stands in the north and east.
  const lecX = [5.7, 7.2, 8.7, 10.2, 11.7, 13.2];
  const lecY = range(9).map(k => 12.7 + k * 0.79);
  const lecture = drawn(lecX.length * lecY.length, 26, "student", false);
  for (const cx of lecX) {
    put("box", cx + 0.745, (lecY[0]! + lecY[lecY.length - 1]!) / 2, 0.65, lecY.length * 0.79, {
      table: { H: 22, legs: 19, top: "#ffffff", laptops: lecY.map(y => [cx + 0.6, y, "w"] as const) },
    });
    for (const y of lecY) lecture([cx, y, "+i", [0.14, 0]]);
  }
  person("teacher", 15.3, 15.2);
  put("plant-tall", 15.8, 19.0, 0.55, 0.55);
  put("plant-medium", 5.7, 11.3, 0.5, 0.5);
  spot("stand", 15.4, 17.5);
  spot("stand", 12.0, 10.6);
  spot("stand", 15.4, 10.8);

  // --- Work Space: people on the items' chairs
  const aquarium = drawn(12, 7, "student", true);
  for (const tx of [18.45, 22.1])
    for (const y of [3.55, 4.75, 5.95]) {
      aquarium([tx - 0.8, y, "+i"]);
      aquarium([tx + 0.8, y, "-i"]);
    }
  person("teacher", 23.4, 3.3);
  spot("stand", 19.2, 2.9);

  // --- Hall. Chairs along the north windows, at the long table the user put there; from x 19.5 on is the director's desk
  const north = drawn(6, 4, "student", false);
  for (const x of [13.57, 14.56, 15.45, 16.33, 17.23, 18.09]) north([x, 1.01, "-j"]);
  // the chair the user put at the table north of Green Space
  chair([12.1, 0.4, "+j"], true, "student", null);
  // south of Green Space: two long tables with a bench on each side, six places along each bench
  const benches = drawn(24, 8, "student", true);
  for (const [x, look] of [
    [12.52, "+i"],
    [13.88, "-i"],
    [14.93, "+i"],
    [16.27, "-i"],
  ] as const)
    for (const y of [3.2, 3.8, 4.4, 5.0, 5.6, 6.2]) benches([x, y, look]);

  // --- Study Place: two places on each bench, looking at its table
  const study = drawn(22, 10, "student", true);
  for (const y of [10.34, 13.11, 15.88, 18.65]) {
    study([22.53, y - 0.375, "-i"]);
    study([22.53, y + 0.375, "-i"]);
  }
  for (const [y, look] of [
    [10.25, "-j"],
    [11.48, "+j"],
    [13.13, "-j"],
    [14.48, "+j"],
    [16.13, "-j"],
    [17.48, "+j"],
    [19.13, "-j"],
  ] as const) {
    study([23.67, y, look]);
    study([24.47, y, look]);
  }

  // --- Grace Hopper: people on the items' chairs
  const meeting = drawn(17, 7, "student", true);
  for (const tx of [6.4, 8.1]) {
    for (const ty of [1.8, 2.8, 3.8]) for (const dx of [-0.3, 0.3]) meeting([tx + dx, ty - 0.4, "+j"]);
    for (const dx of [-0.3, 0.3]) meeting([tx + dx, 4.35, "+j"]);
  }
  meeting([8.4, 5.65, "-j"]);
  spot("stand", 7.4, 0.9);
  // (the Hall)
  spot("stand", 4.3, 7.5);
  spot("stand", 12.9, 7.4);
  spot("stand", 19.5, 7.5);
  spot("stand", 17.4, 9.7);
  spot("stand", 17.8, 15.5);
  spot("stand", 19.0, 13.0);
  spot("stand", 20.2, 16.5);

  // --- Green Space: two work tables of the items, three chairs on each long side, pushed in a little
  const managers = drawn(12, 5, "teacher", false);
  for (const [n, s] of [
    [1.59, 3.19],
    [4.4, 6.0],
  ] as const)
    for (const x of [10.07, 10.8, 11.53]) {
      managers([x, n, "+j", [0, 0.1]]);
      managers([x, s, "-j", [0, -0.1]]);
    }

  // --- David Blackwell: 15 tables of the items, two chairs on the north side of each
  const library = drawn(30, 12, "student", true);
  for (const ty of [0.8, 1.9, 3.0, 4.1, 5.2])
    for (const tx of [0.95, 2.65, 4.35]) for (const dx of [-0.3, 0.3]) library([tx + dx, ty - 0.45, "+j"]);
  spot("stand", 4.6, 6.1);
  spot("stand", 3.6, 5.95);

  // --- Kitchen: counters on the north and east walls, a bar table with stools
  put("kitchen", 27.6, 0.4, 3.6, 0.7);
  put("kitchen", 30.25, 2.0, 0.7, 1.75, { flip: true });
  put("kitchen", 30.25, 3.8, 0.7, 1.75, { flip: true });
  put("fridge", 30.25, 5.9, 0.62, 0.62);
  put("work-desk", 28.3, 5.0, 0.5, 2.9, { flip: true });
  const stools = drawn(5, 2, "student", false);
  for (const y of [3.84, 4.46, 5.05, 5.57, 6.1]) stools([27.69, y, "+i"]);
  for (const x of [25.35, 26.55, 27.74, 28.94]) chair([x, 0.87, "-j"], false, null, null);
  spot("coffee", 26.2, 1.5);
  spot("coffee", 27.6, 1.5);
  spot("coffee", 29.0, 1.5);
  spot("coffee", 29.2, 6.0);

  // --- Study Place again: who leads it, and two places to stand west of it
  person("teacher", 23.05, 12.4);
  spot("stand", 21.4, 11.95);
  spot("stand", 21.4, 15.75);

  // --- Vardan Grigoryan's studio
  put("photo-backdrop", 1.5, 7.9, 1.4, 1.2);
  put("ring-light", 2.8, 8.7, 0.5, 0.5);
  spot("stand", 1.0, 7.2);
  spot("stand", 2.7, 7.4);

  // --- Storage
  for (const y of [11.2, 13.2, 15.2, 17.2]) put("bookshelf", 0.4, y, 0.55, 1.4);
  put("sideboard", 3.9, 17.2, 0.55, 1.3, { flip: true });
  spot("stand", 2.2, 11.2);
  spot("stand", 2.4, 14.4);

  // --- Staff Only
  put("sideboard", 29.6, 7.1, 1.0, 0.5);
  put("plant-small", 30.3, 8.5, 0.4, 0.4);
  spot("stand", 26.4, 7.7);

  // Students who never sit down and walk round the whole floor, spread along the corridor. (The last two start in the closed
  // room and go with it; they are here for the numbers of the others.)
  for (const x of [6, 11, 16, 22, 27, 30]) person("student", x, 8.2, true);

  return { seed: 20261123, draws, chairsOfItems: false, steps };
}

export const FURNISH1: Furnish = furnish1();
