// The second floor's standard furniture. The glass is what the user drew in the admin panel (2026-11-25), fitted to the
// rooms' edges; the rest is read from the plan's drawing (the white furniture outlines). Metres. The order is data: it
// says who sits where (each chair of a student draws a number in turn), and the ids are known to exports.
import type { FurnitureItem, ItemTypeId } from "./items";

type Extra = Partial<Omit<FurnitureItem, "id" | "type" | "x" | "y" | "L" | "D">>;

/** a pane from one point to another, 0.1 m thick */
const glass = (id: string, x0: number, y0: number, x1: number, y1: number, door = false): FurnitureItem => ({
  id,
  type: door ? "gdoor" : "glass",
  x: +((x0 + x1) / 2).toFixed(3),
  y: +((y0 + y1) / 2).toFixed(3),
  L: x1 > x0 ? +(x1 - x0).toFixed(3) : 0.1,
  D: y1 > y0 ? +(y1 - y0).toFixed(3) : 0.1,
});
const GLASS2: readonly FurnitureItem[] = [
  // the meeting rooms' front on the hallway (y 7.7): a glass door into each room
  glass("f2-m1", 4.45, 7.7, 6.1, 7.7),
  glass("f2-m1d", 6.1, 7.7, 7.2, 7.7, true),
  glass("f2-m2", 7.2, 7.7, 11.4, 7.7),
  glass("f2-m2d", 11.4, 7.7, 12.5, 7.7, true),
  glass("f2-m23", 12.5, 7.7, 12.8, 7.7),
  glass("f2-m3d", 12.8, 7.7, 14.1, 7.7, true),
  glass("f2-m3", 14.1, 7.7, 16.85, 7.7),
  // Meeting room 3's east side, on the hallway bay
  glass("f2-m3e", 16.85, 7.7, 16.85, 10.3),
  // Classroom 3's south side (y 6.13) with its glass door at the east end, by its east wall
  glass("f2-c3", 17.76, 6.13, 23.67, 6.13),
  glass("f2-c3d", 23.67, 6.13, 24.77, 6.13, true),
  glass("f2-c3e", 24.77, 6.13, 24.9, 6.13),
  // the partition at x 24.9 across the hallway (on from the wall between Classroom 3 and 2): glass, then a glass door
  glass("f2-p", 24.9, 6.13, 24.9, 7.7),
  glass("f2-pd", 24.9, 7.7, 24.9, 8.93, true),
];

/**
 * Three classrooms: "desk" a desk for two (0.4 x 1.4 m, its chairs on the west side, a laptop in front of each),
 * "teacher" the teacher's desk (0.5 x 1.0 m). Claude Shannon is laid out by the loops below.
 */
const CLASS2: readonly (readonly ["desk" | "teacher" | "chair", x: number, y: number])[] = [
  // Alan Turing: 9 desks, 18 chairs, the teacher's desk
  ["desk", 0.86, 1.27],
  ["chair", 0.45, 0.92],
  ["chair", 0.45, 1.62],
  ["desk", 0.86, 3.07],
  ["chair", 0.45, 2.72],
  ["chair", 0.45, 3.42],
  ["desk", 0.86, 4.87],
  ["chair", 0.45, 4.52],
  ["chair", 0.45, 5.22],
  ["desk", 1.92, 1.27],
  ["chair", 1.51, 0.92],
  ["chair", 1.51, 1.62],
  ["desk", 1.92, 3.07],
  ["chair", 1.51, 2.72],
  ["chair", 1.51, 3.42],
  ["desk", 1.92, 4.87],
  ["chair", 1.51, 4.52],
  ["chair", 1.51, 5.22],
  ["desk", 2.97, 1.31],
  ["chair", 2.57, 0.96],
  ["chair", 2.57, 1.66],
  ["desk", 2.97, 3.11],
  ["chair", 2.57, 2.76],
  ["chair", 2.57, 3.45],
  ["desk", 2.97, 4.9],
  ["chair", 2.57, 4.55],
  ["chair", 2.57, 5.25],
  ["teacher", 4.27, 1.11],
  ["chair", 4.94, 1.11],
  // Donald Knuth: 12 desks, 24 chairs, the teacher's desk
  ["desk", 18.7, 1.31],
  ["chair", 18.29, 0.96],
  ["chair", 18.29, 1.66],
  ["desk", 18.7, 3.11],
  ["chair", 18.29, 2.76],
  ["chair", 18.29, 3.45],
  ["desk", 18.7, 4.9],
  ["chair", 18.29, 4.55],
  ["chair", 18.29, 5.25],
  ["desk", 19.75, 1.31],
  ["chair", 19.35, 0.96],
  ["chair", 19.35, 1.66],
  ["desk", 19.75, 3.11],
  ["chair", 19.35, 2.76],
  ["chair", 19.35, 3.45],
  ["desk", 19.75, 4.9],
  ["chair", 19.35, 4.55],
  ["chair", 19.35, 5.25],
  ["desk", 20.81, 1.31],
  ["chair", 20.41, 0.96],
  ["chair", 20.41, 1.66],
  ["desk", 20.81, 3.11],
  ["chair", 20.41, 2.76],
  ["chair", 20.41, 3.45],
  ["desk", 20.81, 4.9],
  ["chair", 20.41, 4.55],
  ["chair", 20.41, 5.25],
  ["desk", 21.87, 1.31],
  ["chair", 21.47, 0.96],
  ["chair", 21.47, 1.66],
  ["desk", 21.87, 3.11],
  ["chair", 21.47, 2.76],
  ["chair", 21.47, 3.45],
  ["desk", 21.87, 4.9],
  ["chair", 21.47, 4.55],
  ["chair", 21.47, 5.25],
  ["teacher", 23.73, 0.97],
  ["chair", 24.41, 0.97],
  // William Shockley: 10 desks, 20 chairs, the teacher's desk
  ["desk", 0.86, 10.25],
  ["chair", 0.45, 9.9],
  ["chair", 0.45, 10.6],
  ["desk", 0.86, 12.05],
  ["chair", 0.45, 11.7],
  ["chair", 0.45, 12.4],
  ["desk", 0.86, 13.85],
  ["chair", 0.45, 13.5],
  ["chair", 0.45, 14.2],
  ["desk", 1.92, 10.25],
  ["chair", 1.51, 9.9],
  ["chair", 1.51, 10.6],
  ["desk", 1.92, 12.05],
  ["chair", 1.51, 11.7],
  ["chair", 1.51, 12.4],
  ["desk", 1.92, 13.85],
  ["chair", 1.51, 13.5],
  ["chair", 1.51, 14.2],
  ["desk", 0.86, 15.5],
  ["chair", 0.45, 15.15],
  ["chair", 0.45, 15.85],
  ["desk", 1.92, 15.5],
  ["chair", 1.51, 15.15],
  ["chair", 1.51, 15.85],
  ["desk", 0.86, 17.14],
  ["chair", 0.45, 16.79],
  ["chair", 0.45, 17.49],
  ["desk", 1.92, 17.14],
  ["chair", 1.51, 16.79],
  ["chair", 1.51, 17.49],
  ["teacher", 3.14, 17.34],
  ["chair", 3.81, 17.34],
];

function furniture2(): FurnitureItem[] {
  const out: FurnitureItem[] = [];
  let n = 0;
  const add = (type: ItemTypeId, x: number, y: number, L: number, D: number, extra: Extra = {}): number =>
    out.push({ id: `f2-f${++n}`, type, x, y, L, D, ...extra });
  for (const [what, x, y] of CLASS2) {
    if (what === "chair") add("chair", x, y, 0.38, 0.38);
    else if (what === "teacher") add("table", x, y, 0.5, 1.0, { laptops: [[0.1, 0, "e"]] });
    else
      add("table", x, y, 0.4, 1.4, {
        laptops: [
          [-0.1, -0.35, "w"],
          [-0.1, 0.35, "w"],
        ],
      });
  }
  // Classroom 2 (x 24.9..30.7, y 0..6.13) and the open end of the hallway south of it (x 24.9..30.7, y 6.13..8.93), turned
  // as the user asked: the students face south, the rows go on down to the hallway's south wall. Six rows of three desks
  // for two (1.4 x 0.4 m, 0.5 m aisles, clear of the glass partition at x 24.9), the chairs on the north side of each desk;
  // the teacher's desk in front of them by the south wall, the teacher facing the class.
  for (const dy of [1.0, 2.15, 3.3, 4.45, 5.6, 6.75])
    for (const dx of [25.9, 27.8, 29.7]) {
      add("table", dx, dy, 1.4, 0.4, {
        laptops: [
          [-0.35, -0.1, "n"],
          [0.35, -0.1, "n"],
        ],
      });
      add("chair", +(dx - 0.35).toFixed(2), +(dy - 0.34).toFixed(2), 0.38, 0.38);
      add("chair", +(dx + 0.35).toFixed(2), +(dy - 0.34).toFixed(2), 0.38, 0.38);
    }
  add("table", 27.8, 7.75, 1.0, 0.5, { laptops: [[0, 0.1, "s"]] });
  add("chair", 27.8, 8.17, 0.38, 0.38);

  // Staff: four whole work tables (1.1 x 3.9 m, y 2.1..6.0) with a divider down the middle, as the user joined them in the
  // admin panel; four chairs on each long side, each in front of a laptop
  for (const cx of [7.05, 10.05, 13.13, 16.17]) {
    add("cowork", cx, 4.05, 1.1, 3.9, { seats: 4 });
    for (const k of [0, 1, 2, 3]) {
      const y = +(4.05 - 1.95 + ((k + 0.5) * 3.9) / 4).toFixed(3);
      add("chair", +(cx - 0.8).toFixed(2), y, 0.38, 0.38);
      add("chair", +(cx + 0.8).toFixed(2), y, 0.38, 0.38);
    }
  }
  // Staff: a counter along the north wall west of the wall column (x 7.58..12.63) with five chairs facing it, the two wall
  // columns, a cabinet and a water cooler in the north-west corner
  add("white", 7.35, 0.3, 0.4, 0.61);
  add("white", 12.83, 0.3, 0.4, 0.61);
  const seatsN = [8.17, 9.17, 10.17, 11.17, 12.17];
  add("table", 10.105, 0.3, 5.05, 0.55, { laptops: seatsN.map(x => [+(x - 10.105).toFixed(2), 0.1, "s"]) });
  for (const x of seatsN) add("chair", x, 0.82, 0.38, 0.38);
  add("sideboard", 6.67, 0.3, 0.96, 0.6);
  add("cooler", 5.9, 0.3, 0.45, 0.45);
  // Staff, as the user set it in the admin panel (2026-11-25), fitted to the walls: the head's desk in the north-east corner
  // (against the east wall, the chair between the desk and the north wall), bookshelves along the west wall (from the
  // cooler to the south end of the room, four in a row) and three along the east wall below the desk.
  // Meeting rooms 1-3, as the user set them in the admin panel (2026-11-25), tidied: each table with its chairs evenly
  // along the long sides and pushed in a little; the wall column between Meeting room 2 and 3 stands on the wall line
  add("table", 6.0, 9.15, 1.4, 1.5);
  for (const [x, y] of [
    [5.65, 8.25],
    [6.35, 8.25],
    [6.84, 9.15],
    [6.0, 10.04],
  ])
    add("chair", x, y, 0.38, 0.38);
  add("table", 9.9, 9.3, 3.05, 1.6);
  for (const x of [8.68, 9.29, 9.9, 10.51, 11.12]) {
    add("chair", x, 8.35, 0.38, 0.38);
    add("chair", x, 10.24, 0.38, 0.38);
  }
  add("column", 12.7, 9.3, 0.9, 1.0);
  add("table", 14.9, 9.25, 2.4, 1.3);
  for (const x of [14.0, 14.6, 15.2, 15.8]) {
    add("chair", x, 8.45, 0.38, 0.38);
    add("chair", x, 10.05, 0.38, 0.38);
  }
  // The hallway bay south of the east hallway (x 16.85..24.9, y 8.1..10.3), as the user set it (2026-11-25), tidied: a wall
  // column, two tables (1.3 x 2 m) against the bay's south wall with three chairs on each long side, pushed in a little,
  // and a bookshelf along the east wall, from the glass door's end (y 8.93) to the south wall
  add("column", 18.65, 8.625, 0.7, 1.05); // as wide as the coat rack on its west face (v2)
  for (const tx of [20.25, 22.8]) {
    add("table", tx, 9.1, 1.3, 2.0);
    for (const y of [8.43, 9.1, 9.77]) {
      add("chair", +(tx - 0.79).toFixed(2), y, 0.38, 0.38);
      add("chair", +(tx + 0.79).toFixed(2), y, 0.38, 0.38);
    }
  }
  add("bookshelf", 24.625, 9.615, 0.55, 1.37, { flip: true });
  add("boss", 17.235, 0.95, 1.05, 1.0);
  add("chair", 17.235, 0.28, 0.38, 0.38);
  for (const y of [1.275, 2.625, 3.975, 5.325]) add("bookshelf", 5.795, y, 0.55, 1.35, { flip: true });
  for (const y of [2.2, 3.6, 5.0]) add("bookshelf", 17.485, y, 0.55, 1.4, { flip: true });
  return out;
}

export const ITEMS2: readonly FurnitureItem[] = [...GLASS2, ...furniture2()];
