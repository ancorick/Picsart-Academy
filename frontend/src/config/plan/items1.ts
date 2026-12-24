// The first floor's standard furniture: the layout the user built in the admin panel, straightened out. Metres, x west-east,
// y north-south; H is over the type's own height. Everything sits on a 5 cm grid, parts touch edge to edge, and there are
// aisles (at least 0.6 m) between the groups. The order and the ids are data: exports and moved chairs are known by them.
import type { FurnitureItem, ItemTypeId } from "./items";

type Extra = Partial<Omit<FurnitureItem, "id" | "type" | "x" | "y" | "L" | "D">>;

// the stairwell: a table where the stairs are, low walls round it on three sides
const STAIRWELL: readonly Omit<FurnitureItem, "id">[] = [
  { type: "table", x: 17.22, y: 13.2, L: 0.5, D: 1.2 },
  { type: "low", x: 17.2, y: 14.02, L: 0.7, D: 0.3 },
  { type: "low", x: 17.7, y: 13.195, L: 0.3, D: 1.95 },
];
const STAIRWELL_NORTH: FurnitureItem = { id: "d-stairs-n", type: "low", x: 17.175, y: 12.37, L: 0.75, D: 0.3 };

function furniture1(): FurnitureItem[] {
  const items: FurnitureItem[] = [];
  let n = 0;
  const r2 = (v: number): number => Math.round(v * 100) / 100;
  const add = (type: ItemTypeId, x: number, y: number, L: number, D: number, extra: Extra = {}): number =>
    items.push({ id: `d${++n}`, type, x: r2(x), y: r2(y), L: r2(L), D: r2(D), ...extra });
  const front = { flip: true };
  const BENCH = 0.45;

  // --- Reception, x 21.9..25.0, y 9.4..19.6 (the building is 1.36 m deeper than on the plan)
  // West: four banquettes along low wooden half-walls (1.9 m each, 0.87 m apart, so two people pass). Wall, then a
  // narrow table counter against it, then a bench to sit on.
  const WALL_X = 21.8,
    WALL_T = 0.14,
    wallEast = WALL_X + WALL_T / 2;
  // the first banquette stands against the north wall (y 9.39) and the last against the south wall (y 19.6)
  for (const y of [10.34, 13.11, 15.88, 18.65]) {
    add("wood", WALL_X, y, WALL_T, 1.9, { H: 26 });
    add("table", wallEast + 0.2, y, 0.4, 1.7);
    add("bench", wallEast + 0.4 + BENCH / 2 + 0.03, y, BENCH, 1.5);
  }
  // East: a counter with a bench at the north end, then three booths (a table with a bench on both long sides) 3 m apart.
  // The 0.65 m aisle between the banquettes and the booths runs north to south.
  add("table", 24.15, 9.75, 1.6, 0.5);
  add("bench", 24.15, 10.25, 1.6, BENCH);
  for (const y of [12.3, 15.3, 18.3]) {
    add("table", 24.15, y, 1.6, 1.2);
    add("bench", 24.15, y - (0.6 + BENCH / 2), 1.6, BENCH);
    add("bench", 24.15, y + (0.6 + BENCH / 2), 1.6, BENCH);
  }
  add("white", 23.4, 9.2, 3.2, 0.4, { H: 36 });
  // lounge by the stairs
  add("sofa", 20.3, 14.6, 0.8, 2.2, front);
  add("sofa", 20.4, 17.1, 0.8, 2.2, front);
  add("armchair", 20.2, 12.9, 0.65, 0.65, front);
  add("board", 20.7, 18.85, 0.5, 1.4); // by the south wall (the user put it at 19.3, which stuck out of the room)
  // the stairwell as the user drew it (second time): a narrow table where the stairs are, and low walls hugging it on
  // the north, east and south, open towards the Lecture hall; the hall east of it stays free to walk through
  for (const it of STAIRWELL) add(it.type, it.x, it.y, it.L, it.D);
  // Three alcoves along the north wall of the Lecture hall (y 8.75..9.75, the wall is at y 10.1): four low green walls 1.6 m apart
  // and a green armchair between each pair, then a coffee table beside the last one. The alcoves are shallow (1 m) so they do
  // not push into the corridor.
  for (const x of [9.8, 11.4, 13.0, 14.6]) add("low", x, 9.285, 0.3, 1.07, { color: "green" }); // to the Lecture hall wall (its face at y 9.82)
  for (const x of [10.6, 12.2, 13.8]) add("armchair", x, 9.25, 0.65, 0.65, { ...front, color: "green" });
  add("coffee", 15.6, 9.25, 1.0, 0.55);
  // a column, a water cooler and two boards on the line of the Lecture hall's north wall (x 18.4..21.6, y 8..10)
  add("column", 18.9, 9.65, 1.0, 0.7);
  add("cooler", 21.4, 9.1, 0.45, 0.45);
  add("board", 20.15, 9.45, 1.4, 0.5, front);
  add("board", 18.85, 8.6, 0.5, 1.4);

  // --- Green Space: two long booths, each a table with a bench on both sides, as the owner put them: the inner benches
  // stand back to back.
  for (const [west, x, east] of [
    [12.7, 13.5, 14.3],
    [14.7, 15.5, 16.27],
  ] as const) {
    add("bench", west, 4.7, BENCH, 3.6);
    add("table", x, 4.7, 0.9, 3.6);
    add("bench", east, 4.7, BENCH, 3.6);
  }

  // --- Managers: two work tables, the same kind as in the Aquarium, along x, east of the meeting room wall (x 9.56)
  for (const y of [2.4, 5.2]) add("cowork", 11.1, y, 2.2, 0.9, { seats: 3 });

  // --- Aquarium, x 16.7..24.05, y 2.65..6.9
  // Glass walls instead of tall white ones (nothing hides behind them), a low wooden wall along the south side; the
  // west side is a wall, not glass: a low white one (as the user said), so the people sitting by it still show over it.
  add("low", 16.7, 4.85, 0.1, 4.1);
  add("glass", 20.2, 4.85, 0.1, 4.1);
  add("wood", 19.625, 6.9, 5.95, WALL_T, { H: 22 }); // (from the glass to the east end of the east work table)
  // Two work tables: white, solid, a soft grey divider down the middle, a laptop in front of every chair.
  for (const x of [18.45, 22.1]) {
    add("cowork", x, 4.75, 0.9, 3.5, { seats: 3 });
    for (const y of [3.55, 4.75, 5.95]) {
      add("chair", x - 0.7, y, 0.38, 0.38);
      add("chair", x + 0.7, y, 0.38, 0.38);
    }
  }
  // the head's corner and two shelves
  add("boss", 23.4, 0.5, 2.0, 1.0);
  add("chair", 23.4, 1.2, 0.38, 0.38);
  add("desk", 24.3, 1.9, 0.75, 1.1, front);
  add("bookshelf", 24.3, 3.3, 1.3, 0.55, front);
  add("bookshelf", 24.3, 4.8, 1.3, 0.55, front);

  // --- Library, x 0..5.36, y 0..6.62: 3 columns x 5 rows of reading tables (1.2 x 0.6 m), two chairs on the north
  // side of each (they look south at the table) and a laptop in front of each chair. Aisles of 0.5 m between the columns,
  // about 1 m to the door in the south wall (x 3.4..5.36).
  for (const ty of [0.8, 1.9, 3.0, 4.1, 5.2])
    for (const tx of [0.95, 2.65, 4.35]) {
      add("table", tx, ty, 1.2, 0.6, {
        laptops: [
          [-0.3, -0.1, "n"],
          [0.3, -0.1, "n"],
        ],
      });
      add("chair", tx - 0.3, ty - 0.33, 0.38, 0.38);
      add("chair", tx + 0.3, ty - 0.33, 0.38, 0.38);
    }

  // --- Meeting room: x 5.36..9.28, y 0..6.62, the walls come from the room itself. Two columns of small tables
  // (1.2 x 0.5 m, 0.5 m aisle between the columns): three rows with two chairs on the north side of each table, then a double
  // table (two tables pushed together, 1.0 m deep) with chairs on the north side and one on the south. A board on the south wall (x 6.5). The door is at the
  // north end of the east wall (a passable glass door in the gap), the pilasters stand on the north wall (see below).
  const MEET = [6.4, 8.1];
  for (const tx of MEET) {
    for (const ty of [1.8, 2.8, 3.8]) {
      add("table", tx, ty, 1.2, 0.5, {
        laptops: [
          [-0.3, -0.05, "n"],
          [0.3, -0.05, "n"],
        ],
      });
      add("chair", tx - 0.3, ty - 0.29, 0.38, 0.38);
      add("chair", tx + 0.3, ty - 0.29, 0.38, 0.38);
    }
    add("table", tx, 5.0, 1.2, 1.0, {
      laptops: [
        [-0.3, -0.25, "n"],
        [0.3, -0.25, "n"],
        [-0.3, 0.25, "s"],
        [0.3, 0.25, "s"],
      ],
    });
    add("chair", tx - 0.3, 4.26, 0.38, 0.38);
    add("chair", tx + 0.3, 4.26, 0.38, 0.38);
  }
  add("chair", 8.4, 5.56, 0.38, 0.38); // the only chair on the south side of the double tables, as the user left it
  add("board", 6.5, 6.3, 1.2, 0.5);
  add("gdoor", 9.28, 0.6, 0.1, 1.2);

  // --- Wall bays of the north wall, as on the plan (the red circles): every bay thickens the wall inwards by 0.18 m
  // and carries one 0.6 x 0.74 m column (the first bay carries two). Sizes and positions are read from the PDF
  // (bay 1: x 4.88-8.11, columns at 5.10-5.70 and 7.05-7.65; bay 2: x 11.71-14.09, column 12.53-13.12; bay 3: x 17.69-20.05,
  // column 18.51-19.11). They are drawn like the walls themselves (type "white", see drawWallBox in house.js).
  add("white", 6.495, 0.09, 3.23, 0.18);
  add("white", 5.4, 0.37, 0.6, 0.74);
  add("white", 7.35, 0.37, 0.6, 0.74);
  add("white", 12.9, 0.09, 2.38, 0.18);
  add("white", 12.825, 0.37, 0.59, 0.74);
  add("white", 18.87, 0.09, 2.36, 0.18);
  add("white", 18.81, 0.37, 0.6, 0.74);

  // --- A second director's desk by the north wall (x 19.4..21.4), with plants round it. Its chair is on the wall side, so
  // the director faces the room. The plants stand in loose groups of different heights, with an opening in front of the
  // desk (x 20.75..21.4), not in a straight row. (The built-in desks along the north wall give way to it.)
  add("boss", 20.4, 1.1, 2.0, 1.0);
  add("chair", 20.1, 0.5, 0.38, 0.38);
  const plants: [ItemTypeId, number, number, number][] = [
    // west of the desk
    ["plant-t", 19.0, 1.05, 0.55],
    ["plant-m", 18.95, 1.7, 0.5],
    ["plant-s", 19.6, 1.95, 0.4],
    ["plant-m", 19.15, 2.4, 0.5],
    // in front, left of the opening
    ["plant-m", 20.1, 2.2, 0.5],
    ["plant-s", 20.55, 1.95, 0.4],
    // east of the desk and in front, right of the opening
    ["plant-t", 21.7, 1.1, 0.55],
    ["plant-s", 21.95, 1.65, 0.4],
    ["plant-m", 21.65, 2.15, 0.5],
    ["plant-s", 22.3, 2.1, 0.4],
  ];
  for (const [type, x, y, size] of plants) add(type, x, y, size, size);
  items.push({ ...STAIRWELL_NORTH });
  // added by the user in the admin panel (2026-11-28): a long table along the north wall between the two bays, a table
  // and a chair east of the Lecture hall's bay
  items.push(
    { id: "imx0clgn71", type: "table", x: 15.8, y: 0.45, L: 5.2, D: 0.7 },
    { id: "imx0cmmbs4", type: "table", x: 11.9, y: 0.9, L: 1.3, D: 0.6 },
    { id: "imx0cncsr7", type: "chair", x: 12.1, y: 0.4, L: 0.38, D: 0.38 },
  );
  return items;
}

export const ITEMS1: readonly FurnitureItem[] = furniture1();
