// @ts-nocheck
// First floor of the Academy, built from docs/office/Code_Republic_1-in_hark.pdf.
// Every number below was read from the vector drawing of the plan (PDF points), not measured by eye:
// room outlines from the colour fills, walls and door gaps from the wall strokes, chairs and tables
// from the furniture outlines. Plan x grows east and maps to tile axis i, plan y grows south and maps
// to j. One metre of the plan is S tiles (24.9 m between grid lines 1 and 6 = 706.8 pt).
import { inRoom } from "./layout";

// Tiles per metre of the plan (the camera fits the whole map to the screen, so changing it does not change how big the map looks).
export const S = 1.6;
const PT = 28.39,
  X0 = 157.9,
  Y0 = 143.8;
const X = v => (v - X0) / PT,
  Y = v => (v - Y0) / PT; // PDF points -> metres
const m = v => v * S; // metres -> tiles

// Every room of the plan is an "Аудитория N". A logical room (group) can be built from several
// rectangles: the General zone is an L/T shape.
// title: the room's own name at the Academy; caption: what the room is (shown under the name on the map)
const GROUPS = [
  { id: "lecture", plan: "Lecture hall", title: "Ada Lovelace", caption: "Classroom", color: "#FB923C" },
  { id: "aquarium", plan: "Aquarium", title: "Work Space", caption: "Work Space", color: "#06B6D4" },
  { id: "general", plan: "General zone", title: "Hall", caption: "Hall", color: "#94A3B8" },
  { id: "library", plan: "Library", title: "David Blackwell", caption: "Classroom", color: "#22C55E" },
  { id: "managers", plan: "Managers", title: "Green Space", caption: "Green Space", color: "#EAB308" },
  { id: "kitchen", plan: "Kitchen", title: "Kitchen", caption: "Classroom", color: "#38BDF8" },
  { id: "reception", plan: "Reception", title: "Study Place", caption: "Study Place", color: "#F59E0B" },
  { id: "studio", plan: "Studio", title: "Vardan Grigoryan", caption: "Teacher", color: "#8B5CF6" },
  { id: "storage", plan: "Storage", title: "Storage", caption: "Staff Only", color: "#A1887F" },
  { id: "cleaning", plan: "Cleaning room", title: "Staff Only", caption: "Staff Only", color: "#F472B6" },
  { id: "meeting", plan: "Meeting room", title: "Grace Hopper", caption: "Classroom", color: "#A78BFA" },
].map((g, k) => ({ ...g, name: g.title || `Аудитория ${k + 1}`, n: k + 1 }));

// Rectangles in PDF points [x0, y0, x1, y1]. Shared edges use the same number on both sides.
// tall: outer north / west walls drawn full height, all inner walls are low cut-aways.
// walls: false = an open zone with no walls (Aquarium and Managers are carpet zones of the General zone).
// SOUTH is the south edge of the building: 19.6 m (the plan said 661.7 pt = 18.24 m; the user drew the building 1.36 m deeper).
// The Lecture hall is x 5.1..16.4, y 10.1..19.6 (302.7, 430.5, 623.5 and the south edge), also from the user's walls.
const WEST = 157.9,
  EAST = 1029.5,
  NORTH = 143.8,
  SOUTH = Y0 + 19.6 * PT;
const PIECES = [
  { id: "library", box: [WEST, NORTH, 310.1, 332.7], tall: ["j0", "i0"], label: [2.7, 5.6], card: true },
  { id: "studio", box: [WEST, 332.7, 253.4, 430.5], tall: ["i0"], label: [1.7, 8.3], card: true },
  { id: "storage", box: [WEST, 430.5, 302.7, SOUTH], tall: ["i0"], label: [2.2, 13.0], card: true },
  { id: "lecture", box: [302.7, 430.5, 623.5, SOUTH], label: [14.9, 15.4], card: true },
  { id: "general", box: [310.1, NORTH, 867.3, 390.1], tall: ["j0"], label: [19.6, 7.5], card: true },
  { id: "general-p", group: "general", box: [253.4, 332.7, 310.1, 390.1] },
  { id: "general-pb", group: "general", box: [253.4, 390.1, 302.7, 430.5], walls: false },
  { id: "general-ln", group: "general", box: [302.7, 390.1, 623.5, 430.5], walls: false },
  { id: "general-s", group: "general", box: [623.5, 390.1, 775.4, SOUTH], label: [18.8, 12.0], sub: true },
  { id: "general-e", group: "general", box: [775.4, 390.1, 867.3, 410.4] },
  { id: "reception", box: [775.4, 410.4, 867.3, SOUTH], label: [23.4, 10.7], card: true },
  { id: "kitchen", box: [867.3, NORTH, EAST, 331.0], tall: ["j0"], tiles: true, label: [28.2, 2.4], card: true },
  { id: "cleaning", box: [867.3, 331.0, EAST, 397.2], label: [28.0, 8.2], card: true },
  // a walled room in the north-west of the General zone, from the library wall to x 9.28 m (the plan's wall, yellow outline); its south wall continues the library's
  {
    id: "meeting",
    box: [310.1, NORTH, 421.35, 332.7],
    tall: ["j0"],
    nested: "general",
    label: [7.3, 6.15],
    card: true,
  },
  {
    id: "aquarium",
    box: [624.2, 218.9, 839.9, 340.2],
    walls: false,
    nested: "general",
    label: [20.3, 3.1],
    card: true,
  },
  {
    id: "managers",
    box: [421.0, 177.0, 506.0, 328.0],
    walls: false,
    nested: "general",
    label: [10.8, 0.75],
    card: true,
  },
];

// Door gaps in the plan walls, along a shared wall. [roomA, roomB, "v"|"h", wall line (pt), from (pt), to (pt)]
// "v" is a wall at constant x (the door runs along y), "h" a wall at constant y.
const DOORS = [
  ["library", "general-p", "h", 332.7, 255.0, 310.1], // library south wall: a wide empty gap from the west piece to the library corner, no door
  ["studio", "general-p", "v", 253.4, 332.7, 359.0], // studio east wall, north end
  ["storage", "general-pb", "h", 430.5, 255.0, 302.7], // storage north wall, east end (the storage, the studio and the Lecture hall share the line y 10.1)
  ["lecture", "general-s", "v", 623.5, 430.5, 464.6], // lecture hall east wall: the doorway at its north end, 1.2 m (x 16.4, y 10.1..11.3)
  ["kitchen", "general", "v", 867.3, 304.0, 331.0], // kitchen west wall, south end
  ["cleaning", "general", "v", 867.3, 361.0, 390.1], // cleaning room west wall
  ["meeting", null, "v", 421.35, 143.8, 177.9], // the meeting room's door: the north end of its east wall, 1.2 m, as on the plan (a glass door stands in it)
];
// Edges with no wall at all, the two sides of one open boundary.
const OPEN = [
  ["general", "general-p", "v", 310.1, 332.7, 390.1],
  ["general-p", "general-pb", "h", 390.1, 253.4, 302.7],
  ["general", "general-ln", "h", 390.1, 310.1, 623.5],
  ["general", "general-s", "h", 390.1, 623.5, 775.4],
  ["general-p", "general-ln", "h", 390.1, 302.7, 310.1],
  ["general-pb", "general-ln", "v", 302.7, 390.1, 430.5],
  ["general-ln", "general-s", "v", 623.5, 390.1, 430.5],
  ["general", "general-e", "h", 390.1, 775.4, 867.3],
  ["general-s", "general-e", "v", 775.4, 390.1, 410.4],
  ["general-s", "reception", "v", 775.4, 410.4, SOUTH],
  ["general-e", "reception", "h", 410.4, 775.4, 867.3],
];

export const STUDENT_FRONT = [
  "commenter",
  "scout",
  "poster",
  "checker",
  "joiner",
  "reels",
  "analyst",
  "researcher",
  "marketer",
  "likes",
  "mentions",
  "qa",
  "developer",
  "finance",
  "critic",
  "text-reviewer",
  "layout-reviewer",
  "images-reviewer",
  "analyst-plain",
];
export const STUDENT_BACK = ["scout", "commenter", "poster", "checker", "joiner", "reels"];
const TEACHER = ["ceo", "lead-dev", "learner", "friday-review", "rule-reviewer"];
const TEACHER_COLOR = "#FACC15";

function rng(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const floorGroups = () => GROUPS.map(g => ({ ...g }));

// Things the admin editor can place. Sizes in metres: L along x (west-east), D along y (north-south),
// H is the height in screen pixels. mode "line": drag draws a strip of thickness t; "rect": drag draws a box.
const PLASTER = { top: "#e8f8f5", left: "#c6ece5", right: "#a9d9d0" };
const WOODEN = { top: "#e08a3c", left: "#c46f24", right: "#a35a1a" };
const spriteItem = (group, name, piece, L, D, extra = {}) => ({ group, name, piece, L, D, mode: "sprite", ...extra });
// Wall decor hangs on a wall: it is drawn flat on the wall, L runs along the wall, D is its thickness.
const decor = (name, piece, L, lift = 8) =>
  spriteItem("Декор на стену", name, piece, L, 0.1, { flat: true, lift, wall: true });

export const ITEM_TYPES = {
  // walls: drag draws a strip ("line") or a box ("rect")
  // white and low walls are drawn like the building's own walls (plaster, skirting board), see drawWallBox in house.js
  white: { group: "Стены", name: "Белая стена", H: 74, t: 0.4, mode: "line", wallLike: true, ...PLASTER },
  low: { group: "Стены", name: "Низкая стена", H: 18, t: 0.3, mode: "line", wallLike: true, ...PLASTER },
  glass: {
    group: "Стены",
    name: "Стеклянная перегородка",
    H: 42,
    t: 0.1,
    mode: "line",
    top: "#bfe7f2",
    left: "#a6d8e6",
    right: "#8cc6d6",
    alpha: 0.45,
  },
  // a glass door: drawn like glass, but people walk through it
  gdoor: {
    group: "Стены",
    name: "Стеклянная дверь",
    H: 42,
    t: 0.1,
    mode: "line",
    passable: true,
    top: "#bfe7f2",
    left: "#a6d8e6",
    right: "#8cc6d6",
    alpha: 0.5,
  },
  wood: { group: "Стены", name: "Деревянная стенка", H: 40, t: 0.14, mode: "line", ...WOODEN },
  column: { group: "Стены", name: "Колонна", H: 74, t: 0.5, size: 0.5, mode: "rect", wallLike: true, ...PLASTER },
  // furniture made of boxes
  table: {
    group: "Мебель",
    name: "Стол (квадратный)",
    H: 22,
    legs: 18,
    t: 1.3,
    size: 1.3,
    mode: "rect",
    top: "#e2c08a",
    left: "#bd9660",
    right: "#9c7a4a",
  },
  // a long white table on slim legs with a soft grey divider down the middle between the two rows of people,
  // and a laptop in front of every chair (seats = laptops per side)
  cowork: {
    group: "Мебель",
    name: "Стол с перегородкой и ноутбуками",
    H: 22,
    legs: 19,
    legSpan: 3.3,
    t: 0.9,
    L: 0.9,
    D: 3.5,
    seats: 3,
    mode: "rect",
    cowork: true,
    top: "#ffffff",
    left: "#eef1f5",
    right: "#d3dae4",
    legLeft: "#aab2c0",
    legRight: "#8b94a5",
  },
  bench: {
    group: "Мебель",
    name: "Стул-скамейка",
    H: 13,
    legs: 9,
    t: 0.45,
    mode: "line",
    top: "#8a5a2e",
    left: "#6b3f1d",
    right: "#573214",
  },
  counter: {
    group: "Мебель",
    name: "Стойка",
    H: 26,
    t: 0.6,
    mode: "line",
    top: "#e2c08a",
    left: "#bd9660",
    right: "#9c7a4a",
  },
  // furniture from the sprite set: a click places it, size is edited in the panel
  desk: spriteItem("Мебель", "Рабочий стол", "work-desk", 1.1, 0.75),
  "desk-front": spriteItem("Мебель", "Рабочий стол (спереди)", "work-desk-front", 1.1, 0.75),
  boss: spriteItem("Мебель", "Стол руководителя", "ceo-desk", 2.0, 1.0),
  pod: spriteItem("Мебель", "Рабочий блок на двоих", "platform-pod", 1.75, 0.9),
  round: spriteItem("Мебель", "Круглый стол", "meeting-table", 1.3, 1.3),
  coffee: spriteItem("Мебель", "Журнальный столик", "coffee-table", 1.0, 0.55),
  chair: spriteItem("Мебель", "Стул", "chair", 0.38, 0.38),
  sofa: spriteItem("Мебель", "Диван", "sofa", 2.2, 0.8),
  armchair: spriteItem("Мебель", "Кресло", "armchair", 0.65, 0.65),
  bookshelf: spriteItem("Мебель", "Книжный шкаф", "bookshelf", 0.55, 1.4),
  sideboard: spriteItem("Мебель", "Комод", "sideboard", 1.0, 0.5),
  kitchen: spriteItem("Мебель", "Кухонный блок", "kitchen", 2.2, 0.7),
  fridge: spriteItem("Мебель", "Холодильник", "fridge", 0.62, 0.62),
  cooler: spriteItem("Мебель", "Кулер", "water-cooler", 0.45, 0.45),
  board: spriteItem("Мебель", "Доска на подставке", "whiteboard", 0.5, 1.4),
  backdrop: spriteItem("Мебель", "Фотофон", "photo-backdrop", 1.4, 1.2),
  ring: spriteItem("Мебель", "Кольцевая лампа", "ring-light", 0.5, 0.5),
  // plants and floor
  "plant-s": spriteItem("Растения и пол", "Растение маленькое", "plant-small", 0.4, 0.4),
  "plant-m": spriteItem("Растения и пол", "Растение среднее", "plant-medium", 0.5, 0.5),
  "plant-t": spriteItem("Растения и пол", "Растение высокое", "plant-tall", 0.55, 0.55),
  rug: spriteItem("Растения и пол", "Круглый ковёр", "rug-round", 2.8, 2.8, { flat: true }),
  mat: spriteItem("Растения и пол", "Коврик", "helper-mat", 0.75, 0.75, { flat: true }),
  // hung on walls
  window: decor("Окно", "window", 1.275),
  pictures: decor("Картины", "pictures", 0.775),
  notice: decor("Доска объявлений", "noticeboard", 1.15),
  photos: decor("Фотостена", "photo-wall", 1.15),
  screen: decor("Настенный экран", "wall-screen", 2.0, 4),
  cards: decor("Стенд с карточками", "qa-cards", 1.15),
};

// What stands on the map at the start: the layout the user built in the admin editor, straightened out.
// Sizes are in metres, x runs west-east, y north-south; H overrides the height of a box; flip mirrors a
// sprite. Everything sits on a 5 cm grid, parts touch edge to edge instead of overlapping, nothing leaves
// its room, and there are walking aisles (at least 0.6 m) between the groups of furniture.
// "Сбросить" in the admin panel returns to this list.
export function defaultItems() {
  const items = [];
  let n = 0;
  const add = (type, x, y, L, D, extra = {}) =>
    items.push({ id: `d${++n}`, type, x: r2(x), y: r2(y), L: r2(L), D: r2(D), ...extra });
  const r2 = v => Math.round(v * 100) / 100;
  const front = { flip: true };
  const BENCH = 0.45;

  // --- Reception (Аудитория 7), x 21.9..25.0, y 9.4..19.6 (the building is 1.36 m deeper than on the plan)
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

  // --- General zone (Аудитория 3): two long booths, each a table with a bench on both sides, 0.6 m apart.
  for (const x of [13.2, 15.6]) {
    add("bench", x - (0.45 + BENCH / 2), 4.7, BENCH, 3.6);
    add("table", x, 4.7, 0.9, 3.6);
    add("bench", x + (0.45 + BENCH / 2), 4.7, BENCH, 3.6);
  }

  // --- Managers (Аудитория 5): two work tables, the same kind as in the Aquarium, along x, east of the meeting room wall (x 9.56)
  for (const y of [2.39, 5.2]) add("cowork", 10.8, y, 2.2, 0.9, { seats: 3 });

  // --- Aquarium (Аудитория 2), x 16.7..24.05, y 2.65..6.9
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

  // --- Library (Аудитория 4), x 0..5.36, y 0..6.62: 3 columns x 5 rows of reading tables (1.2 x 0.6 m), two chairs on the north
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

  // --- Meeting room (Аудитория 11): x 5.36..9.28, y 0..6.62, the walls come from the room itself. Two columns of small tables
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
  const plants = [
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

// The stairwell (table and low walls) moved and made smaller; saved furniture still holding the old one gets the new.
// (moved twice more by the user: 0.5 m east and 0.22 m south, then 1 m back west, towards the Lecture hall)
const STAIRWELL = [
  { type: "table", x: 17.22, y: 13.2, L: 0.5, D: 1.2 },
  { type: "low", x: 17.2, y: 14.02, L: 0.7, D: 0.3 },
  { type: "low", x: 17.7, y: 13.195, L: 0.3, D: 1.95 },
];
const STAIRWELL_NORTH = { id: "d-stairs-n", type: "low", x: 17.175, y: 12.37, L: 0.75, D: 0.3 };
// the places it stood before, each mapped to the new one (the first move had no north wall)
const STAIRWELL_BEFORE = [
  [
    { type: "table", x: 17.72, y: 12.98, L: 0.5, D: 1.2 },
    { type: "low", x: 17.7, y: 13.8, L: 0.7, D: 0.3 },
    { type: "low", x: 18.2, y: 12.975, L: 0.3, D: 1.95 },
  ],
  [
    { type: "table", x: 18.22, y: 13.2, L: 0.5, D: 1.2 },
    { type: "low", x: 18.2, y: 14.02, L: 0.7, D: 0.3 },
    { type: "low", x: 18.7, y: 13.195, L: 0.3, D: 1.95 },
  ],
];
const STAIRWELL_NORTH_BEFORE = [
  { type: "low", x: 17.675, y: 12.15, L: 0.75, D: 0.3 },
  { type: "low", x: 18.175, y: 12.37, L: 0.75, D: 0.3 },
];
const OLD_STAIRWELL = [
  { type: "table", x: 17.7, y: 12.5, L: 1, D: 1.2 },
  { type: "low", x: 17.6, y: 13.3, L: 1.9, D: 0.3 },
  { type: "low", x: 18.4, y: 12.5, L: 0.3, D: 1.8 },
];
// Classroom 3 on the 2nd floor grown east to the partition's line (its renovation): saved items still holding its old
// glass front, its door, its teacher's desk and chair, the partition's first pane get the new ones; the low white wall
// that stood between its glass and the partition is gone. [the old item, what changes (null: removed)]
const RENOVATED2 = [
  [
    { type: "glass", x: 20.13, y: 6.13, L: 4.74, D: 0.1 },
    { x: 20.715, L: 5.91 },
  ],
  [{ type: "gdoor", x: 23.05, y: 6.13, L: 1.1, D: 0.1 }, { x: 24.22 }],
  [{ type: "glass", x: 23.665, y: 6.13, L: 0.13, D: 0.1 }, { x: 24.835 }],
  [
    { type: "glass", x: 24.9, y: 6.99, L: 0.1, D: 1.42 },
    { y: 6.915, D: 1.57 },
  ],
  [{ type: "table", x: 22.56, y: 0.97, L: 0.5, D: 1.0 }, { x: 23.73 }],
  [{ type: "chair", x: 23.24, y: 0.97, L: 0.38, D: 0.38 }, { x: 24.41 }],
  [{ type: "low", x: 24.315, y: 6.13, L: 1.17, D: 0.3 }, null],
];
export function fixItems(items) {
  if (!Array.isArray(items)) return items;
  const same = (a, b) => a.type === b.type && ["x", "y", "L", "D"].every(k => Math.abs(a[k] - b[k]) < 0.005);
  let changed = false;
  const out = items
    .map(it => {
      const moved = String(it.id || "").startsWith("f2-") && RENOVATED2.find(([o]) => same(it, o));
      if (moved) return moved[1] && { ...it, ...moved[1] };
      if (STAIRWELL_NORTH_BEFORE.some(o => same(it, o))) {
        changed = true;
        return { ...it, ...STAIRWELL_NORTH, id: it.id };
      }
      for (const old of [OLD_STAIRWELL, ...STAIRWELL_BEFORE]) {
        const k = old.findIndex(o => same(it, o));
        if (k >= 0) {
          changed = true;
          return { ...it, ...STAIRWELL[k] };
        }
      }
      return it;
    })
    .filter(Boolean);
  if (changed && !out.some(it => it.id === STAIRWELL_NORTH.id)) out.push({ ...STAIRWELL_NORTH });
  return out;
}

// Colours an item can be painted in (item.color). A wall gets a tint over its plaster, a picture of furniture gets a colour
// filter. The tones are green, as the user asked for the alcoves.
const COLORS = {
  green: { filter: "sepia(1) saturate(2.6) hue-rotate(58deg) brightness(0.9)", wall: "#2f9e5a", top: "#6fd79a" },
};

// House style for the furniture, by room group. Tables are white everywhere except the Lecture hall (1), the Meeting room (11,
// wooden) and Reception (7, black tables on light wooden benches). Chairs are black-grey everywhere except Reception.
const ORANGE_SOFA = "sepia(1) saturate(3.2) hue-rotate(-14deg) brightness(0.95)";
const GREY_CHAIR = "grayscale(1) brightness(0.4) contrast(1.15)",
  WHITE_DESK = "grayscale(1) brightness(1.7)";
const WHITE_BOX = { top: "#ffffff", left: "#eef1f5", right: "#d3dae4", legLeft: "#aab2c0", legRight: "#8b94a5" };
const BLACK_BOX = { top: "#2b2b33", left: "#1f1f26", right: "#17171c", legLeft: "#14141a", legRight: "#0e0e12" };
const LIGHT_BENCH = { top: "#e6c692", left: "#cba66f", right: "#b08e58" };
const DESKS = new Set(["work-desk", "work-desk-front", "ceo-desk", "platform-pod", "meeting-table"]);
const whiteTables = group => group !== "lecture" && group !== "reception" && group !== "meeting";
// what to change on a sprite (a filter) or on a box (colours) of this kind in this room group
function houseStyle(group, piece, boxType) {
  if (piece === "chair" && group !== "reception") return { filter: GREY_CHAIR };
  if (piece === "sofa") return { filter: ORANGE_SOFA };
  if (DESKS.has(piece) && whiteTables(group)) return { filter: WHITE_DESK };
  if (boxType === "table") return group === "reception" ? BLACK_BOX : whiteTables(group) ? WHITE_BOX : {};
  if (boxType === "bench" && group === "reception") return LIGHT_BENCH;
  if (boxType === "bench") return WHITE_BOX;
  return {};
}

// An editor item as a map object. The room is the one the item's centre stands in (or the nearest one).
export function customObject(item, L) {
  const t = ITEM_TYPES[item.type] || ITEM_TYPES.white,
    ci = m(item.x),
    cj = m(item.y);
  let room = null,
    best = 1e9;
  for (const r of L.rooms) {
    if (inRoom(r, ci, cj)) {
      if (!room || r.w * r.d < best) {
        room = r;
        best = r.w * r.d;
      }
    }
  }
  if (!room) {
    best = 1e9;
    for (const r of L.rooms) {
      const d = Math.hypot(r.i0 + r.w / 2 - ci, r.j0 + r.d / 2 - cj);
      if (d < best) {
        best = d;
        room = r;
      }
    }
  }
  const base = { ci, cj, L: m(item.L), D: m(item.D), room: room.id, always: true, custom: true, id: item.id };
  const paint = COLORS[item.color];
  const house = item.color ? {} : houseStyle(room.group, t.piece, item.type);
  const painted = paint
    ? t.mode === "sprite"
      ? { filter: paint.filter }
      : t.wallLike
        ? { tint: paint.wall, tintTop: paint.top }
        : {}
    : {};
  if (t.mode === "sprite")
    return {
      ...base,
      ...house,
      ...painted,
      piece: t.piece,
      flip: !!item.flip,
      lift: item.lift ?? t.lift,
      ...(t.flat ? { flat: true } : {}),
    };
  if (t.cowork) {
    const L = base.L,
      D = base.D,
      alongY = D >= L,
      len = alongY ? D : L,
      wid = alongY ? L : D;
    const seats = Math.max(1, Math.round(item.seats ?? t.seats)),
      off = Math.max(0.1, wid / 2 - 0.25);
    const laptops = [];
    for (let k = 0; k < seats; k++) {
      const pos = -len / 2 + ((k + 0.5) * len) / seats;
      for (const side of [-1, 1]) {
        laptops.push(
          alongY
            ? { x: ci + side * off, y: cj + pos, face: side < 0 ? "w" : "e" }
            : { x: ci + pos, y: cj + side * off, face: side < 0 ? "n" : "s" },
        );
      }
    }
    // the divider is one solid piece down the whole table
    const thick = 0.1,
      rect = alongY
        ? [ci - thick / 2, cj - len / 2, ci + thick / 2, cj + len / 2]
        : [ci - len / 2, cj - thick / 2, ci + len / 2, cj + thick / 2];
    const rects = [rect];
    const fixedLaptops = item.laptops
      ? { laptops: item.laptops.map(([dx, dy, face]) => ({ x: ci + m(dx), y: cj + m(dy), face })) }
      : {};
    return {
      ...base,
      ...painted,
      ...fixedLaptops,
      piece: "box",
      flip: false,
      H: item.H || t.H,
      legs: t.legs,
      legSpan: t.legSpan,
      top: t.top,
      left: t.left,
      right: t.right,
      legLeft: t.legLeft,
      legRight: t.legRight,
      laptops,
      divider: { rects, H: 12, top: "#b4bac4", left: "#8f96a2", right: "#727a87" },
    };
  }
  return {
    ...base,
    ...painted,
    piece: "box",
    flip: false,
    H: item.H || t.H,
    top: t.top,
    left: t.left,
    right: t.right,
    ...house,
    ...(t.legs ? { legs: Math.min(t.legs, (item.H || t.H) - 3) } : {}),
    ...(t.alpha ? { alpha: t.alpha } : {}),
    ...(t.passable ? { passable: true } : {}),
    ...(t.wallLike ? { wallLike: true } : {}),
  };
}

// Rooms, doors and open edges of one floor plan (PDF points -> tiles).
function buildRooms(groups, pieces, doors, open) {
  const groupOf = Object.fromEntries(groups.map(g => [g.id, g]));
  const rooms = pieces.map(p => {
    const g = groupOf[p.group || p.id],
      [x0, y0, x1, y1] = p.box;
    return {
      id: p.id,
      group: g.id,
      kind: "room",
      name: g.name,
      plan: g.plan,
      caption: g.caption,
      noName: !!g.noName,
      color: g.color,
      tag: `A${g.n}`,
      platform: "floor",
      i0: m(X(x0)),
      j0: m(Y(y0)),
      w: m(X(x1) - X(x0)),
      d: m(Y(y1) - Y(y0)),
      ct: 0,
      cb: 0,
      doors: [],
      wall: [],
      rugs: [],
      nameAt: null,
      accent: null,
      tall: p.tall || [],
      walls: p.walls !== false,
      nested: p.nested || null,
      tint: g.color + "1c",
      accounts: [],
      label: p.label ? [m(p.label[0]), m(p.label[1])] : null,
      sub: !!p.sub,
      card: !!p.card,
      ...(p.tiles ? { kitchen: { i0: 0, j0: 0, w: m(X(x1) - X(x0)), d: m(Y(y1) - Y(y0)) } } : {}),
    };
  });
  const byId = Object.fromEntries(rooms.map(r => [r.id, r]));
  // nested zones are drawn right after the room they sit in
  const baseKey = r => r.i0 + r.j0 + (r.w + r.d) / 2;
  for (const r of rooms) r.order = r.nested ? baseKey(byId[r.nested]) + 0.01 + baseKey(r) / 1e4 : baseKey(r);

  // The side of room r that lies on the line, and where the middle of the span is along that side.
  const edge = (r, axis, line, from, to) => {
    const mid = (from + to) / 2,
      e = 0.06;
    if (axis === "h") {
      const j = m(Y(line)),
        at = m(X(mid)) - r.i0;
      if (Math.abs(j - r.j0) < e) return ["j0", at];
      if (Math.abs(j - (r.j0 + r.d)) < e) return ["j1", at];
    } else {
      const i = m(X(line)),
        at = m(Y(mid)) - r.j0;
      if (Math.abs(i - r.i0) < e) return ["i0", at];
      if (Math.abs(i - (r.i0 + r.w)) < e) return ["i1", at];
    }
    throw new Error(`${r.id} has no wall on ${axis}=${line}`);
  };
  const addDoor = (a, b, axis, line, from, to, open) => {
    for (const id of [a, b]) {
      if (!id) continue;
      const r = byId[id],
        [side, at] = edge(r, axis, line, from, to);
      r.doors.push({ side, at, w: m((to - from) / PT / 2), to: id === a ? b : a, ...(open ? { open: true } : {}) });
    }
  };
  for (const d of doors) addDoor(...d, false);
  for (const d of open) addDoor(...d, true);
  return { rooms, byId };
}

// People: numbered in a stable order. Students sit, teachers lead a room and stay there.
function peopleToSeats(people, byId) {
  const seats = [];
  let st = 0,
    te = 0,
    fs = 0,
    bs = 0,
    ts = 0;
  for (const p of people) {
    const teacher = p.who === "teacher";
    const n = teacher ? ++te : ++st;
    const sprite =
      p.sprite ||
      (teacher
        ? TEACHER[ts++ % TEACHER.length]
        : p.back
          ? STUDENT_BACK[bs++ % STUDENT_BACK.length]
          : STUDENT_FRONT[fs++ % STUDENT_FRONT.length]);
    const id = `${teacher ? "teacher" : "student"}-${n}`;
    const label = `${teacher ? "Teacher" : "Student"} ${n}`;
    const desk = { id, role: p.who, label, short: label, state: "idle", gear: sprite };
    seats.push({
      desk,
      id,
      room: p.room,
      i: p.i,
      j: p.j,
      flip: p.flip,
      back: p.back,
      standing: !!p.standing,
      stay: !!p.stay,
      patrol: !!p.patrol,
      sprite,
      backSprite: p.back ? sprite : null,
      color: teacher ? TEACHER_COLOR : byId[p.room].color,
      tag: "",
      platform: "floor",
      person: label,
      teacher,
    });
  }
  return seats;
}

export function floorLayout() {
  const { rooms, byId } = buildRooms(GROUPS, PIECES, DOORS, OPEN);

  const objects = [],
    seats = [],
    spots = [];
  const roomAt = (x, y) => {
    const i = m(x),
      j = m(y);
    const here = rooms.filter(r => inRoom(r, i, j));
    if (!here.length) throw new Error(`nothing at ${x},${y}`);
    return here.sort((a, b) => a.w * a.d - b.w * b.d)[0].id;
  };
  const put = (piece, x, y, L, D, o = {}) => {
    const ob = { piece, ci: m(x), cj: m(y), L: m(L), D: m(D), flip: !!o.flip, room: o.room || roomAt(x, y), ...o };
    objects.push(ob);
    return ob;
  };
  const wall = (room, piece, side, atM, w) => byId[room].wall.push({ piece, side, at: m(atM), w });
  const spot = (kind, x, y, o = {}) => spots.push({ kind, i: m(x), j: m(y), room: o.room || roomAt(x, y), ...o });

  const r1 = rng(20261123);
  const people = [];
  // A chair at (x, y) in metres; dir is the way the person looks ("+i" east, "-i" west, "+j" south,
  // "-j" north). People looking south or east face the viewer, the others show their back.
  // who: "student", "teacher" or null for an empty chair.
  // `bare`: the chair is an editor item (see defaultItems), only the person is placed here.
  // `tuck` [dx, dy]: only the chair picture moves (pushed under its table), the sitter and the spot stay where they are.
  function chair(x, y, dir, who, bare = false, tuck = null) {
    const flip = dir[1] === "i",
      back = dir[0] === "-",
      room = roomAt(x, y);
    if (bare) {
      /* nothing to draw here */
    }
    // the same chair picture for every direction (the drawn grey-and-cream squares for the back view are gone)
    else put("chair", x + (tuck ? tuck[0] : 0), y + (tuck ? tuck[1] : 0), 0.38, 0.38, { seat: true, flip, room });
    // the sitter is a little closer to the desk than the chair's centre
    const k = back ? -0.04 : 0.15;
    const at = flip ? [x + k, y] : [x, y + k];
    if (who) people.push({ who, room, i: m(at[0]), j: m(at[1]), flip, back });
    else spot("desk", at[0], at[1], { room, flip, back });
  }
  const standing = (x, y, who, o = {}) =>
    people.push({
      who,
      room: roomAt(x, y),
      i: m(x),
      j: m(y),
      flip: !!o.flip,
      standing: true,
      stay: true,
      sprite: o.sprite,
    });
  // a student who never sits down: he starts in the corridor and keeps walking round the whole floor (see createLife)
  const walker = (x, y) =>
    people.push({
      who: "student",
      room: roomAt(x, y),
      i: m(x),
      j: m(y),
      flip: false,
      standing: true,
      stay: true,
      patrol: true,
    });
  const pick = (n, k) => {
    const ids = [...Array(n).keys()];
    for (let a = n - 1; a > 0; a--) {
      const b = Math.floor(r1() * (a + 1));
      [ids[a], ids[b]] = [ids[b], ids[a]];
    }
    return new Set(ids.slice(0, k));
  };

  // --- Аудитория 1, Lecture hall: 6 columns x 9 chairs (0.79 m apart). Each column has one long white
  // table east of it (as long as the column) and a laptop on it in front of every chair.
  // (The version with a desk, monitor and keyboard for every chair is in backup/2026-11-24_before-lecture-redesign.)
  // Pushed to the south-west corner of the room (x 5.1..16.4, y 10.1..19.6): the first column 0.45 m from the west wall, the
  // last row 0.55 m from the south wall; the free space is in the north and east, where the teacher stands.
  const lecX = [5.7, 7.2, 8.7, 10.2, 11.7, 13.2],
    lecY = [...Array(9).keys()].map(k => 12.7 + k * 0.79);
  const lecOn = pick(lecX.length * lecY.length, 26);
  // a thin white top (3 px) on slim legs: at both ends and about every 2 m
  const LEC_TABLE = {
    H: 22,
    legs: 19,
    legSpan: 3.3,
    top: "#ffffff",
    left: "#eef1f5",
    right: "#d3dae4",
    legLeft: "#aab2c0",
    legRight: "#8b94a5",
  };
  lecX.forEach((cx, c) => {
    const laptops = lecY.map(y => ({ x: m(cx + 0.6), y: m(y), face: "w" }));
    put("box", cx + 0.745, (lecY[0] + lecY[lecY.length - 1]) / 2, 0.65, lecY.length * 0.79, { ...LEC_TABLE, laptops });
    lecY.forEach((y, r) => chair(cx, y, "+i", lecOn.has(c * lecY.length + r) ? "student" : null, false, [0.14, 0]));
  });
  standing(15.3, 15.2, "teacher");
  put("plant-tall", 15.8, 19.0, 0.55, 0.55);
  put("plant-medium", 5.7, 11.3, 0.5, 0.5);
  spot("stand", 15.4, 17.5);
  spot("stand", 12.0, 10.6);
  spot("stand", 15.4, 10.8);

  // --- Аудитория 2, Aquarium: the tables and chairs are editor items (defaultItems), people sit on them.
  const aqOn = pick(12, 7);
  let aq = 0;
  for (const tx of [18.45, 22.1]) {
    for (const y of [3.55, 4.75, 5.95]) {
      chair(tx - 0.8, y, "+i", aqOn.has(aq++) ? "student" : null, true);
      chair(tx + 0.8, y, "-i", aqOn.has(aq++) ? "student" : null, true);
    }
  }
  standing(23.4, 3.3, "teacher");
  spot("stand", 19.2, 2.9);

  // --- Аудитория 3, General zone.
  // chairs along the north windows facing north, at the long table the user put there (see defaultItems; it took the
  // place of the six work desks that stood there)
  // the places from x 19.5 on are taken by the two director's desks (see defaultItems)
  const north = [13.57, 14.56, 15.45, 16.33, 17.23, 18.09];
  const nOn = pick(north.length, 4);
  north.forEach((x, k) => chair(x, 1.01, "-j", nOn.has(k) ? "student" : null));
  // by Green Space: a student at the chair the user put at the table north of it (the chair is an editor item)
  chair(12.1, 0.4, "+j", "student", true);
  // south of Green Space: the two long tables with a bench on each side (editor items, see defaultItems): six places
  // along each bench, looking at its table, eight of them taken
  const benches = [
      [12.52, "+i"],
      [13.88, "-i"],
      [14.93, "+i"],
      [16.27, "-i"],
    ],
    along = [3.2, 3.8, 4.4, 5.0, 5.6, 6.2];
  const bOn = pick(benches.length * along.length, 8);
  benches.forEach(([x, dir], b) =>
    along.forEach((y, k) => chair(x, y, dir, bOn.has(b * along.length + k) ? "student" : null, true)),
  );
  // Study Place: the benches by its tables (editor items, see defaultItems), two places on each, looking at the table;
  // ten students studying there
  const study = [
    ...[10.34, 13.11, 15.88, 18.65].flatMap(y => [
      [22.53, y - 0.375, "-i"],
      [22.53, y + 0.375, "-i"],
    ]),
    ...[
      [10.25, "-j"],
      [11.48, "+j"],
      [13.13, "-j"],
      [14.48, "+j"],
      [16.13, "-j"],
      [17.48, "+j"],
      [19.13, "-j"],
    ].flatMap(([y, d]) => [
      [23.67, y, d],
      [24.47, y, d],
    ]),
  ];
  const sOn = pick(study.length, 10);
  study.forEach(([x, y, dir], k) => chair(x, y, dir, sOn.has(k) ? "student" : null, true));
  // (the round meeting table that stood here was replaced by two booths, see defaultItems())
  // --- Аудитория 11, Meeting room (the tables, chairs and board are editor items, see defaultItems): people sit on them
  const meetOn = pick(17, 7);
  let mt = 0;
  for (const tx of [6.4, 8.1]) {
    for (const ty of [1.8, 2.8, 3.8])
      for (const dx of [-0.3, 0.3]) chair(tx + dx, ty - 0.4, "+j", meetOn.has(mt++) ? "student" : null, true);
    for (const dx of [-0.3, 0.3]) chair(tx + dx, 4.35, "+j", meetOn.has(mt++) ? "student" : null, true);
  }
  chair(8.4, 5.65, "-j", meetOn.has(mt) ? "student" : null, true);
  spot("stand", 7.4, 0.9);
  spot("stand", 4.3, 7.5);
  spot("stand", 12.9, 7.4);
  spot("stand", 19.5, 7.5);
  spot("stand", 17.4, 9.7);
  spot("stand", 17.8, 15.5);
  spot("stand", 19.0, 13.0);
  spot("stand", 20.2, 16.5);
  for (const x of [7.5, 11.0, 14.6, 18.2, 21.8]) wall("general", "window", "j0", x - X(310.1), 2.2);

  // --- Аудитория 5, Managers: the two tables are editor items (defaultItems), 3 chairs on each long side.
  const mgrOn = pick(12, 5);
  let mg = 0;
  for (const [, north_, south_] of [
    [2.39, 1.59, 3.19],
    [5.2, 4.4, 6.0],
  ]) {
    for (const x of [10.07, 10.8, 11.53]) {
      chair(x, north_, "+j", mgrOn.has(mg++) ? "teacher" : null, false, [0, 0.1]);
      chair(x, south_, "-j", mgrOn.has(mg++) ? "teacher" : null, false, [0, -0.1]);
    }
  }

  // --- Аудитория 4, Library: the 15 tables, their chairs and laptops are editor items (see defaultItems), people sit on them.
  const libOn = pick(30, 12);
  let lb = 0;
  for (const ty of [0.8, 1.9, 3.0, 4.1, 5.2])
    for (const tx of [0.95, 2.65, 4.35]) {
      for (const dx of [-0.3, 0.3]) chair(tx + dx, ty - 0.45, "+j", libOn.has(lb++) ? "student" : null, true);
    }
  wall("library", "window", "j0", 2.9, 2.4);
  spot("stand", 4.6, 6.1);
  spot("stand", 3.6, 5.95);

  // --- Аудитория 6, Kitchen: counters on the north and east walls, a bar table with stools.
  put("kitchen", 27.6, 0.4, 3.6, 0.7);
  put("kitchen", 30.25, 2.0, 0.7, 1.75, { flip: true });
  put("kitchen", 30.25, 3.8, 0.7, 1.75, { flip: true });
  put("fridge", 30.25, 5.9, 0.62, 0.62);
  put("work-desk", 28.3, 5.0, 0.5, 2.9, { flip: true });
  const stoolOn = pick(5, 2);
  [3.84, 4.46, 5.05, 5.57, 6.1].forEach((y, k) => chair(27.69, y, "+i", stoolOn.has(k) ? "student" : null));
  for (const x of [25.35, 26.55, 27.74, 28.94]) chair(x, 0.87, "-j", null);
  wall("kitchen", "window", "j0", 3.0, 2.0);
  spot("coffee", 26.2, 1.5);
  spot("coffee", 27.6, 1.5);
  spot("coffee", 29.0, 1.5);
  spot("coffee", 29.2, 6.0);

  // --- Аудитория 7, Reception: the booths and white walls are editable items now (see defaultItems()).
  standing(23.05, 12.4, "teacher");
  spot("stand", 21.4, 11.95);
  spot("stand", 21.4, 15.75);

  // --- Аудитория 8, Studio.
  put("photo-backdrop", 1.5, 7.9, 1.4, 1.2);
  put("ring-light", 2.8, 8.7, 0.5, 0.5);
  wall("studio", "window", "i0", 1.4, 1.6);
  spot("stand", 1.0, 7.2);
  spot("stand", 2.7, 7.4);

  // --- Аудитория 9, Storage.
  for (const y of [11.2, 13.2, 15.2, 17.2]) put("bookshelf", 0.4, y, 0.55, 1.4);
  put("sideboard", 3.9, 17.2, 0.55, 1.3, { flip: true });
  spot("stand", 2.2, 11.2);
  spot("stand", 2.4, 14.4);

  // --- Аудитория 10, Cleaning room.
  put("sideboard", 29.6, 7.1, 1.0, 0.5);
  put("plant-small", 30.3, 8.5, 0.4, 0.4);
  spot("stand", 26.4, 7.7);

  // Students who walk round the whole floor, spread along the corridor (y 8.2)
  for (const x of [6, 11, 16, 22, 27, 30]) walker(x, 8.2);

  seats.push(...peopleToSeats(people, byId));

  for (const o of objects) Object.assign(o, houseStyle(byId[o.room].group, o.piece));
  return {
    floor: true,
    rooms,
    objects,
    seats,
    spots,
    helperSpots: [],
    tables: [],
    rests: [],
    corridors: [],
    sockets: [],
    byId,
    groups: GROUPS.map(g => ({ ...g })),
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Second floor, built from docs/office/Code_Republic_Final_II_Floor.pdf. The plan uses the same frame as the first floor
// (the same PDF points for the outer walls), so X() / Y() work unchanged. Walls and floors only for now, no furniture.
// Room outlines come from the colour fills; where two fills are 4.2 pt apart (a wall) the edge is put on the wall's middle.
// The middle and the east of the south half (below the meeting rooms) is not part of this floor: it is open to the floor below.
// title: the room's own name at the Academy (as on its door and in the classrooms service's schedule)
const GROUPS2 = [
  { id: "c2", plan: "Classroom 2", title: "Claude Shannon", color: "#FACC15" },
  { id: "c3", plan: "Classroom 3", title: "Donald Knuth", color: "#FB923C" },
  { id: "c4", plan: "Classroom 4", title: "Alan Turing", color: "#22C55E" },
  { id: "c5", plan: "Classroom 5", title: "William Shockley", color: "#8B5CF6" },
  { id: "staff", plan: "Staff", title: "Work Space", caption: "Work Space", color: "#94A3B8" },
  { id: "m1", plan: "Meeting room 1", title: "Proxima", color: "#F472B6" },
  { id: "m2", plan: "Meeting room 2", title: "Darth Vader", color: "#EC4899" },
  { id: "m3", plan: "Meeting room 3", title: "Sirius", color: "#DB2777" },
  { id: "call1", plan: "Call room 1", color: "#818CF8" },
  { id: "call2", plan: "Call room 2", color: "#6366F1" },
  { id: "hall2", plan: "Hallway", noName: true, color: "#10B981" },
].map((g, k) => ({ ...g, name: g.title || `Аудитория ${GROUPS.length + k + 1}`, n: GROUPS.length + k + 1 }));
// wall lines of the second floor (PDF points). The user's own walls from the admin panel (2026-11-25) correct the plan:
// the meeting rooms run from the glass front at y 7.7 m to y 11.1 m, Meeting room 1 and 2 meet at x 7.4 m, Meeting room 3
// ends at x 16.85 m; the hallway bay south of the east hallway reaches y 10.3 m and x 24.9 m, where a glass partition
// with a glass door closes off the east end of the hallway. (pt = 157.9 + 28.39 * x m, 143.8 + 28.39 * y m)
const W2 = {
  c4e: 314.65,
  hallN: 317.8,
  callE: 223.35,
  call12: 360.75,
  c5N: 406.1,
  c5E: 284.3,
  meetN: 362.4,
  meetS: 458.93,
  m12: 368.0,
  m23: 518.45,
  m3E: 636.27,
  c3W: 662.2,
  c23: 831.5,
  hallE_S: 397.2,
  part: 864.81,
  bayS: 436.22,
  stairE: 664.9,
  stairS: 450.5,
  stairEnd: 537.0,
  SOUTH2: 657.4,
};
const PIECES2 = [
  { id: "c4", box: [WEST, NORTH, W2.c4e, W2.hallN], tall: ["j0", "i0"], label: [2.7, 3.6], card: true },
  { id: "staff", box: [W2.c4e, NORTH, W2.c3W, W2.hallN], tall: ["j0"], label: [10.3, 3.6], card: true },
  // (Classroom 3 runs on east to the partition's line since its renovation: the wall between it and Classroom 2 stands
  // in line with the glass door of the hallway's east end)
  { id: "c3", box: [W2.c3W, NORTH, W2.part, W2.hallN], tall: ["j0"], label: [20.9, 3.6], card: true },
  { id: "c2", box: [W2.part, NORTH, EAST, W2.hallN], tall: ["j0"], label: [27.0, 3.6], card: true },
  { id: "call1", box: [WEST, W2.hallN, W2.callE, W2.call12], tall: ["i0"], label: [1.15, 6.9], card: true },
  { id: "call2", box: [WEST, W2.call12, W2.callE, W2.c5N], tall: ["i0"], label: [1.15, 8.5], card: true },
  { id: "c5", box: [WEST, W2.c5N, W2.c5E, W2.SOUTH2], tall: ["i0"], label: [2.2, 14.0], card: true },
  { id: "m1", box: [W2.c5E, W2.meetN, W2.m12, W2.meetS], label: [5.9, 9.4], card: true },
  { id: "m2", box: [W2.m12, W2.meetN, W2.m23, W2.meetS], label: [10.0, 9.4], card: true },
  { id: "m3", box: [W2.m23, W2.meetN, W2.m3E, W2.meetS], label: [14.8, 9.4], card: true },
  // the hallway: north of the meeting rooms, a west arm by the call rooms, the east hallway, its bay to the south (to the
  // stairs) and the east end behind the glass partition
  { id: "hall2", box: [W2.c5E, W2.hallN, W2.m3E, W2.meetN], label: [12.5, 6.9], card: true },
  { id: "hall2-w", group: "hall2", box: [W2.callE, W2.hallN, W2.c5E, W2.c5N] },
  { id: "hall2-e", group: "hall2", box: [W2.m3E, W2.hallN, W2.part, W2.hallE_S] },
  { id: "hall2-ee", group: "hall2", box: [W2.part, W2.hallN, EAST, W2.hallE_S] },
  { id: "hall2-s", group: "hall2", box: [W2.m3E, W2.hallE_S, W2.part, W2.bayS] },
  // the stairs down to the first floor (the plan's flight x 16.85..17.86 m, y 10.3..13.85 m): no walls, the steps are drawn
  // in floorLayout2()
  { id: "hall2-st", group: "hall2", box: [W2.m3E, W2.bayS, W2.stairE, W2.stairEnd], walls: false },
];
// door gaps, read from the door arcs of the plan (the meeting rooms and Classroom 3 have glass doors, see defaultItems2)
const DOORS2 = [
  ["c4", "hall2", "h", W2.hallN, 288.0, 311.0],
  ["call1", "hall2-w", "v", W2.callE, 320.0, 342.0],
  ["call2", "hall2-w", "v", W2.callE, 364.0, 386.0],
  ["c5", "hall2-w", "h", W2.c5N, 258.0, 281.0],
];
// Edges with no plaster wall: the Staff area is open to the hallway, the hallway pieces join, and where the user put glass
// (the meeting rooms' front and Meeting room 3's east side, Classroom 3's south side, the partition at the hallway's east end)
// the glass items of defaultItems2() stand on the open edge.
const OPEN2 = [
  ["staff", "hall2", "h", W2.hallN, W2.c4e, W2.m3E],
  ["staff", "hall2-e", "h", W2.hallN, W2.m3E, W2.c3W],
  ["c3", "hall2-e", "h", W2.hallN, W2.c3W, W2.part],
  // Classroom 2's south side behind the glass partition: no wall at all, the class is open to the end of the hallway
  ["c2", "hall2-ee", "h", W2.hallN, W2.part, EAST],
  ["hall2-w", "hall2", "v", W2.c5E, W2.hallN, W2.meetN],
  ["hall2", "hall2-e", "v", W2.m3E, W2.hallN, W2.meetN],
  ["hall2-e", "hall2-ee", "v", W2.part, W2.hallN, W2.hallE_S],
  ["hall2-e", "hall2-s", "h", W2.hallE_S, W2.m3E, W2.part],
  ["hall2-s", "hall2-st", "h", W2.bayS, W2.m3E, W2.stairE],
  ["m1", "hall2", "h", W2.meetN, W2.c5E, W2.m12],
  ["m2", "hall2", "h", W2.meetN, W2.m12, W2.m23],
  ["m3", "hall2", "h", W2.meetN, W2.m23, W2.m3E],
  ["m3", "hall2-e", "v", W2.m3E, W2.meetN, W2.hallE_S],
  ["m3", "hall2-s", "v", W2.m3E, W2.hallE_S, W2.bayS],
];

export function floorLayout2() {
  const { rooms, byId } = buildRooms(GROUPS2, PIECES2, DOORS2, OPEN2);
  const roomAt = (x, y) => {
    const here = rooms.filter(r => inRoom(r, m(x), m(y)));
    return here.length ? here.sort((a, b) => a.w * a.d - b.w * b.d)[0].id : null;
  };
  // People sit on the standard chairs of defaultItems2() (the chairs are editor items, only the people are placed here).
  // A chair looks at the nearest table: the teacher's desks (0.5 x 1.0 m) and the head's desk get a teacher, about half of
  // the other chairs a student; the empty ones are places where visitors can sit down.
  const r2 = rng(20261125),
    people = [],
    spots = [];
  const items = defaultItems2();
  const tables = items.filter(i => ["table", "cowork", "boss"].includes(i.type));
  const inside = (t, x, y) => Math.max(0, Math.abs(x - t.x) - t.L / 2) + Math.max(0, Math.abs(y - t.y) - t.D / 2);
  for (const c of items.filter(i => i.type === "chair")) {
    const room = roomAt(c.x, c.y);
    if (!room) continue;
    const t = tables.reduce((b, t) => (!b || inside(t, c.x, c.y) < inside(b, c.x, c.y) ? t : b), null);
    // the side of the table the chair is on decides where the person looks
    const dx = Math.abs(c.x - t.x) - t.L / 2,
      dy = Math.abs(c.y - t.y) - t.D / 2;
    const dir = dx > dy ? (t.x > c.x ? "+i" : "-i") : t.y > c.y ? "+j" : "-j";
    const flip = dir[1] === "i",
      back = dir[0] === "-";
    const k = back ? -0.04 : 0.15,
      at = flip ? [c.x + k, c.y] : [c.x, c.y + k];
    const lead = t.type === "boss" || (t.type === "table" && Math.min(t.L, t.D) === 0.5 && Math.max(t.L, t.D) === 1);
    const who = lead ? "teacher" : r2() < 0.5 ? "student" : null;
    if (who) people.push({ who, room, i: m(at[0]), j: m(at[1]), flip, back, ...(lead ? { stay: true } : {}) });
    else spots.push({ kind: "desk", i: m(at[0]), j: m(at[1]), room, flip, back });
  }
  // students who walk round the floor without sitting down, spread along the hallway
  for (const [x, y] of [
    [3.3, 7.0],
    [10.0, 6.9],
    [20.5, 7.5],
    [27.5, 7.5],
  ]) {
    const room = roomAt(x, y);
    if (room)
      people.push({ who: "student", room, i: m(x), j: m(y), flip: false, standing: true, stay: true, patrol: true });
  }
  // The stairs: a landing (y 10.3..10.8 m), then ten steps of 0.3 m going down to the south, each a little lower
  const objects = [];
  const x0 = X(W2.m3E),
    x1 = X(W2.stairE),
    yEnd = Y(W2.stairEnd),
    n = 10,
    dy = (yEnd - 10.8) / n;
  for (let k = 0; k < n; k++) {
    const y = 10.8 + (k + 0.5) * dy;
    objects.push({
      piece: "box",
      ci: m((x0 + x1) / 2),
      cj: m(y),
      L: m(x1 - x0),
      D: m(dy),
      room: "hall2-st",
      always: true,
      flip: false,
      H: Math.max(2, 20 - k * 2),
      top: "#d9dde3",
      left: "#b9bec8",
      right: "#9aa1ad",
    });
  }
  return {
    floor: true,
    rooms,
    objects,
    seats: peopleToSeats(people, byId),
    spots,
    helperSpots: [],
    tables: [],
    rests: [],
    corridors: [],
    sockets: [],
    byId,
    groups: GROUPS2.map(g => ({ ...g })),
  };
}

// The 2nd floor's standard items (glass is low everywhere, H 42): the glass walls the user drew in the admin panel (2026-11-25), fitted to the room edges
// above (the plaster walls are gone where the glass stands). Sizes in metres, like defaultItems().
export function defaultItems2() {
  const glass = (id, x0, y0, x1, y1, door = false) => ({
    id,
    type: door ? "gdoor" : "glass",
    x: +((x0 + x1) / 2).toFixed(3),
    y: +((y0 + y1) / 2).toFixed(3),
    L: x1 > x0 ? +(x1 - x0).toFixed(3) : 0.1,
    D: y1 > y0 ? +(y1 - y0).toFixed(3) : 0.1,
  });
  return [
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
    ...furniture2(),
  ];
}

// Furniture of the 2nd floor, read from the plan's drawing (the white furniture outlines, sizes in metres).
// Classrooms: 0.4 x 1.4 m desks for two with the chairs on one long side and a laptop in front of each chair, and the
// teacher's desk (0.5 x 1.0 m) with a chair. [room, type, x, y, L, D, laptops [dx, dy, face]]
const CLASS2 = [
  // c4: 9 desks, 18 chairs, the teacher's desk
  [
    "c4",
    "table",
    0.86,
    1.27,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c4", "chair", 0.45, 0.92],
  ["c4", "chair", 0.45, 1.62],
  [
    "c4",
    "table",
    0.86,
    3.07,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c4", "chair", 0.45, 2.72],
  ["c4", "chair", 0.45, 3.42],
  [
    "c4",
    "table",
    0.86,
    4.87,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c4", "chair", 0.45, 4.52],
  ["c4", "chair", 0.45, 5.22],
  [
    "c4",
    "table",
    1.92,
    1.27,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c4", "chair", 1.51, 0.92],
  ["c4", "chair", 1.51, 1.62],
  [
    "c4",
    "table",
    1.92,
    3.07,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c4", "chair", 1.51, 2.72],
  ["c4", "chair", 1.51, 3.42],
  [
    "c4",
    "table",
    1.92,
    4.87,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c4", "chair", 1.51, 4.52],
  ["c4", "chair", 1.51, 5.22],
  [
    "c4",
    "table",
    2.97,
    1.31,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c4", "chair", 2.57, 0.96],
  ["c4", "chair", 2.57, 1.66],
  [
    "c4",
    "table",
    2.97,
    3.11,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c4", "chair", 2.57, 2.76],
  ["c4", "chair", 2.57, 3.45],
  [
    "c4",
    "table",
    2.97,
    4.9,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c4", "chair", 2.57, 4.55],
  ["c4", "chair", 2.57, 5.25],
  ["c4", "table", 4.27, 1.11, 0.5, 1.0, [[0.1, 0, "e"]]],
  ["c4", "chair", 4.94, 1.11],
  // c3: 12 desks, 24 chairs, the teacher's desk
  [
    "c3",
    "table",
    18.7,
    1.31,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c3", "chair", 18.29, 0.96],
  ["c3", "chair", 18.29, 1.66],
  [
    "c3",
    "table",
    18.7,
    3.11,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c3", "chair", 18.29, 2.76],
  ["c3", "chair", 18.29, 3.45],
  [
    "c3",
    "table",
    18.7,
    4.9,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c3", "chair", 18.29, 4.55],
  ["c3", "chair", 18.29, 5.25],
  [
    "c3",
    "table",
    19.75,
    1.31,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c3", "chair", 19.35, 0.96],
  ["c3", "chair", 19.35, 1.66],
  [
    "c3",
    "table",
    19.75,
    3.11,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c3", "chair", 19.35, 2.76],
  ["c3", "chair", 19.35, 3.45],
  [
    "c3",
    "table",
    19.75,
    4.9,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c3", "chair", 19.35, 4.55],
  ["c3", "chair", 19.35, 5.25],
  [
    "c3",
    "table",
    20.81,
    1.31,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c3", "chair", 20.41, 0.96],
  ["c3", "chair", 20.41, 1.66],
  [
    "c3",
    "table",
    20.81,
    3.11,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c3", "chair", 20.41, 2.76],
  ["c3", "chair", 20.41, 3.45],
  [
    "c3",
    "table",
    20.81,
    4.9,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c3", "chair", 20.41, 4.55],
  ["c3", "chair", 20.41, 5.25],
  [
    "c3",
    "table",
    21.87,
    1.31,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c3", "chair", 21.47, 0.96],
  ["c3", "chair", 21.47, 1.66],
  [
    "c3",
    "table",
    21.87,
    3.11,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c3", "chair", 21.47, 2.76],
  ["c3", "chair", 21.47, 3.45],
  [
    "c3",
    "table",
    21.87,
    4.9,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c3", "chair", 21.47, 4.55],
  ["c3", "chair", 21.47, 5.25],
  ["c3", "table", 23.73, 0.97, 0.5, 1.0, [[0.1, 0, "e"]]],
  ["c3", "chair", 24.41, 0.97],
  // c2: 15 desks, 30 chairs, the teacher's desk
  [
    "c2",
    "table",
    29.84,
    4.75,
    0.4,
    1.4,
    [
      [0.1, 0.35, "e"],
      [0.1, -0.35, "e"],
    ],
  ],
  ["c2", "chair", 30.25, 5.1],
  ["c2", "chair", 30.25, 4.4],
  [
    "c2",
    "table",
    29.84,
    2.96,
    0.4,
    1.4,
    [
      [0.1, 0.35, "e"],
      [0.1, -0.35, "e"],
    ],
  ],
  ["c2", "chair", 30.25, 3.3],
  ["c2", "chair", 30.25, 2.61],
  [
    "c2",
    "table",
    29.84,
    1.16,
    0.4,
    1.4,
    [
      [0.1, 0.35, "e"],
      [0.1, -0.35, "e"],
    ],
  ],
  ["c2", "chair", 30.25, 1.51],
  ["c2", "chair", 30.25, 0.81],
  [
    "c2",
    "table",
    28.79,
    4.75,
    0.4,
    1.4,
    [
      [0.1, 0.35, "e"],
      [0.1, -0.35, "e"],
    ],
  ],
  ["c2", "chair", 29.19, 5.1],
  ["c2", "chair", 29.19, 4.4],
  [
    "c2",
    "table",
    28.79,
    2.96,
    0.4,
    1.4,
    [
      [0.1, 0.35, "e"],
      [0.1, -0.35, "e"],
    ],
  ],
  ["c2", "chair", 29.19, 3.3],
  ["c2", "chair", 29.19, 2.61],
  [
    "c2",
    "table",
    28.79,
    1.16,
    0.4,
    1.4,
    [
      [0.1, 0.35, "e"],
      [0.1, -0.35, "e"],
    ],
  ],
  ["c2", "chair", 29.19, 1.51],
  ["c2", "chair", 29.19, 0.81],
  [
    "c2",
    "table",
    27.73,
    4.75,
    0.4,
    1.4,
    [
      [0.1, 0.35, "e"],
      [0.1, -0.35, "e"],
    ],
  ],
  ["c2", "chair", 28.13, 5.1],
  ["c2", "chair", 28.13, 4.4],
  [
    "c2",
    "table",
    27.73,
    2.96,
    0.4,
    1.4,
    [
      [0.1, 0.35, "e"],
      [0.1, -0.35, "e"],
    ],
  ],
  ["c2", "chair", 28.13, 3.3],
  ["c2", "chair", 28.13, 2.61],
  [
    "c2",
    "table",
    27.73,
    1.16,
    0.4,
    1.4,
    [
      [0.1, 0.35, "e"],
      [0.1, -0.35, "e"],
    ],
  ],
  ["c2", "chair", 28.13, 1.51],
  ["c2", "chair", 28.13, 0.81],
  [
    "c2",
    "table",
    26.67,
    4.75,
    0.4,
    1.4,
    [
      [0.1, 0.35, "e"],
      [0.1, -0.35, "e"],
    ],
  ],
  ["c2", "chair", 27.07, 5.1],
  ["c2", "chair", 27.07, 4.4],
  [
    "c2",
    "table",
    26.67,
    2.96,
    0.4,
    1.4,
    [
      [0.1, 0.35, "e"],
      [0.1, -0.35, "e"],
    ],
  ],
  ["c2", "chair", 27.07, 3.3],
  ["c2", "chair", 27.07, 2.61],
  [
    "c2",
    "table",
    26.67,
    1.16,
    0.4,
    1.4,
    [
      [0.1, 0.35, "e"],
      [0.1, -0.35, "e"],
    ],
  ],
  ["c2", "chair", 27.07, 1.51],
  ["c2", "chair", 27.07, 0.81],
  [
    "c2",
    "table",
    25.61,
    4.75,
    0.4,
    1.4,
    [
      [0.1, 0.35, "e"],
      [0.1, -0.35, "e"],
    ],
  ],
  ["c2", "chair", 26.02, 5.1],
  ["c2", "chair", 26.02, 4.4],
  [
    "c2",
    "table",
    25.61,
    2.96,
    0.4,
    1.4,
    [
      [0.1, 0.35, "e"],
      [0.1, -0.35, "e"],
    ],
  ],
  ["c2", "chair", 26.02, 3.3],
  ["c2", "chair", 26.02, 2.61],
  [
    "c2",
    "table",
    25.61,
    1.16,
    0.4,
    1.4,
    [
      [0.1, 0.35, "e"],
      [0.1, -0.35, "e"],
    ],
  ],
  ["c2", "chair", 26.02, 1.51],
  ["c2", "chair", 26.02, 0.81],
  ["c2", "table", 24.92, 1.15, 0.5, 1.0, [[-0.1, 0, "w"]]],
  ["c2", "chair", 24.25, 1.15],
  // c5: 10 desks, 20 chairs, the teacher's desk
  [
    "c5",
    "table",
    0.86,
    10.25,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c5", "chair", 0.45, 9.9],
  ["c5", "chair", 0.45, 10.6],
  [
    "c5",
    "table",
    0.86,
    12.05,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c5", "chair", 0.45, 11.7],
  ["c5", "chair", 0.45, 12.4],
  [
    "c5",
    "table",
    0.86,
    13.85,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c5", "chair", 0.45, 13.5],
  ["c5", "chair", 0.45, 14.2],
  [
    "c5",
    "table",
    1.92,
    10.25,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c5", "chair", 1.51, 9.9],
  ["c5", "chair", 1.51, 10.6],
  [
    "c5",
    "table",
    1.92,
    12.05,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c5", "chair", 1.51, 11.7],
  ["c5", "chair", 1.51, 12.4],
  [
    "c5",
    "table",
    1.92,
    13.85,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c5", "chair", 1.51, 13.5],
  ["c5", "chair", 1.51, 14.2],
  [
    "c5",
    "table",
    0.86,
    15.5,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c5", "chair", 0.45, 15.15],
  ["c5", "chair", 0.45, 15.85],
  [
    "c5",
    "table",
    1.92,
    15.5,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c5", "chair", 1.51, 15.15],
  ["c5", "chair", 1.51, 15.85],
  [
    "c5",
    "table",
    0.86,
    17.14,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c5", "chair", 0.45, 16.79],
  ["c5", "chair", 0.45, 17.49],
  [
    "c5",
    "table",
    1.92,
    17.14,
    0.4,
    1.4,
    [
      [-0.1, -0.35, "w"],
      [-0.1, 0.35, "w"],
    ],
  ],
  ["c5", "chair", 1.51, 16.79],
  ["c5", "chair", 1.51, 17.49],
  ["c5", "table", 3.14, 17.34, 0.5, 1.0, [[0.1, 0, "e"]]],
  ["c5", "chair", 3.81, 17.34],
];
function furniture2() {
  const out = [];
  let n = 0;
  const add = (type, x, y, L, D, extra = {}) => out.push({ id: `f2-f${++n}`, type, x, y, L, D, ...extra });
  for (const [room, type, x, y, L, D, laptops] of CLASS2) {
    if (room === "c2") continue; // Classroom 2 is turned to face south, see below
    if (type === "chair") add("chair", x, y, 0.38, 0.38);
    else add("table", x, y, L, D, { laptops });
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

/** The two floors: each one's plan, the items it stands with, and where the admin panel keeps its own. */
export const FLOORS = {
  1: { layout: floorLayout, key: "office-v2-floor1-items-r1", defaults: defaultItems },
  2: { layout: floorLayout2, key: "office-v2-floor2-items-r1", defaults: defaultItems2 },
};
