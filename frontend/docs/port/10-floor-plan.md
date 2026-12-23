# 10. The floor's plan and the making of a floor

Old files (all under `frontend/`): HF = `house-floor.js`, HL = `house-layout.js`, HW = `house-walk.js`, HE = `house-editor.js`,
F = `v2/floor.js`, W = `v2/walls.js`, SH = `v2/shapes.js`, T = `v2/tables.js`, G = `v2/glass.js`, LP = `v2/laptop.js`, RF = `v2/roof.js`,
FE = `v2/fence.js`, PI = `v2/pictures.js`, A = `v2/admin.js`, B = `v2/building.js`, C = `v2/crowd.js`.
The copies `new/src/config/plan/{layout,floors}.ts` and `new/src/office/*.ts` are the same code with `@ts-nocheck`; differences: `floors.ts` adds
`FLOORS`, `office/floor.ts` makes no people and returns `needs`.

Numbers marked **[run]** were got by running the old code in node on 2026-12-22, not read by eye.

Units used here: **m** = metres of the plan, **t** = tiles. `S = M = 1.6` tiles per metre (HF:9). Heights are tiles too, unless said otherwise.

---

## 1. What it does

What can be seen or checked:

- [ ] Two floors. Each has 16 room rectangles and 11 names. The table of rooms is in 2.2.
- [ ] Walls stand on the rooms' sides, 0.22 t thick, cut at doors and at open edges, each bit once (two rooms share one wall).
- [ ] A wall is 1 m high. A wall with no room on its outer side rises to 2.4 m while it is at the back of the view and sinks as the camera turns (2.8).
- [ ] At every corner and T the walls meet in one clean square: no notch, no step, no stub shorter than 0.18 t beside a door.
- [ ] Glass replaces the wall: Grace Hopper's south side, Proxima, Darth Vader and Sirius' south sides, the railing along the void on floor 2.
      Where glass runs on past a wall's end on both sides there is a black post as thick as the glass, not a white pier.
- [ ] The main entrance on floor 1 (x 17.9..18.75, y 19.6 m) is a gap in the south wall with a piece of wall over the door, seen only while that wall is up (over 2.12 m).
- [ ] The two Staff Only rooms (`Storage`, `Staff Only`) are closed: a block as high as the low walls, with a seamed roof and a big brass padlock; nothing and nobody inside.
- [ ] Every chair and every bench has a place to sit. No chair is only decoration.
- [ ] In front of each chair at a table lies a closed-away laptop: it is there only while somebody sits at it.
- [ ] The same people sit in the same places at each load (seeded), numbered in the plan's order.
- [ ] The admin panel changes the furniture of a floor while the page runs: put, move, resize, turn, copy, delete, change type, undo, reset, export, import. A chair taken
      away takes its place with it; a chair moved gets its place anew; other chairs keep theirs. Nothing is stored: a reload brings the standard floor back.
- [ ] A wall or glass drawn in the panel stops at the plan's walls; a column drawn against an outer wall sticks to it and rises with it; one drawn across a wall replaces that stretch.
- [ ] Name plates "CEO" and "Technical Specialist" over their desks (floor 1).

The old checks that pin this down: `tools/check.mjs:996-1016` (each 4th chair item: taken away, moved 0.3 m, put back), `:1017-1048` (turn, copy, remove on both floors), `:1056-1062` (who sits where).

---

## 2. Data and formulas

### 2.1 Coordinates

The plan is a PDF; its points become metres and tiles (HF:10-15):

```
PT = 28.39, X0 = 157.9, Y0 = 143.8
X(v) = (v - X0) / PT      Y(v) = (v - Y0) / PT      m(v) = v * 1.6      // points -> metres -> tiles
```

`i` = east (three x), `j` = south (three z), height = three y. Both floors use the same frame. Bounds in tiles **[run]**: floor 1
0..49.1215 x 0..31.36, centre [24.561, 15.68]; floor 2 0..49.1215 x 0..28.945, centre [24.561, 14.473]. Centre = middle of the bounds of all rooms (F:1557-1559).

Building constants (`new/src/office/storeys.ts`, clean, keep as is): `WALL_H = 1.0 m = 1.6 t`, `BACK_H = 2.4 m = 3.84 t = STOREY`,
`WALL_T = 0.22 t` (tiles, not metres), `EXITS`, `COLUMN2`, `UNDER`, `FLIGHT`, `LANDING`, `fitX`, `STRETCH`, `LOWER_PART`.

**Heights.** The old map draws a tile of height as 24 px and a tile of floor so that a true 30 degree camera would need 36.74 px. Everything in `config/` and `office/` stays in plain tiles; the factor 0.6532 is
applied once, on the scene's root (03-camera-input.md, `HEIGHT_SCALE`). No number in this file has it.

### 2.2 Rooms

A room of the plan is a **group** (name, caption, colour) made of one or more **pieces** (rectangles). HF:20-82 (floor 1), HF:1050-1112 (floor 2). Name = `title`, or `Аудитория ${k}`,
k counted from 1 on floor 1 and on from 12 on floor 2 (HF:32, HF:1062). Move the arrays word for word (PDF points), then check against this table.

Floor 1, metres:

| id | name (caption) | x0, y0 .. x1, y1 | label | colour | more |
|---|---|---|---|---|---|
| library | David Blackwell (Classroom) | 0, 0 .. 5.361, 6.654 | 2.7, 5.6 | #22C55E | |
| studio | Vardan Grigoryan (Teacher) | 0, 6.654 .. 3.364, 10.099 | 1.7, 8.3 | #8B5CF6 | |
| storage | Storage (Staff Only) | 0, 10.099 .. 5.100, 19.6 | 2.2, 13 | #A1887F | closed |
| lecture | Ada Lovelace (Classroom) | 5.100, 10.099 .. 16.400, 19.6 | 14.9, 15.4 | #FB923C | |
| general | Hall (Hall) | 5.361, 0 .. 24.988, 8.676 | 19.6, 7.5 | #94A3B8 | |
| general-p | Hall | 3.364, 6.654 .. 5.361, 8.676 | | | |
| general-pb | Hall | 3.364, 8.676 .. 5.100, 10.099 | | | no walls |
| general-ln | Hall | 5.100, 8.676 .. 16.400, 10.099 | | | no walls |
| general-s | Hall | 16.400, 8.676 .. 21.751, 19.6 | 18.8, 12 | | `sub`: the Hall's plate is here |
| general-e | Hall | 21.751, 8.676 .. 24.988, 9.391 | | | |
| reception | Study Place (Study Place) | 21.751, 9.391 .. 24.988, 19.6 | 23.4, 10.7 | #F59E0B | |
| kitchen | Kitchen (Classroom) | 24.988, 0 .. 30.701, 6.594 | 28.2, 2.4 | #38BDF8 | tiled floor |
| cleaning | Staff Only (Staff Only) | 24.988, 6.594 .. 30.701, 8.926 | 28, 8.2 | #F472B6 | closed |
| meeting | Grace Hopper (Classroom) | 5.361, 0 .. 9.280, 6.654 | 7.3, 6.15 | #A78BFA | nested in general |
| aquarium | Work Space (Work Space) | 16.425, 2.645 .. 24.023, 6.918 | 20.3, 3.1 | #06B6D4 | nested, no walls |
| managers | Green Space (Green Space) | 9.267, 1.169 .. 12.261, 6.488 | 10.8, 0.75 | #EAB308 | nested, no walls |

Floor 2, metres (no captions except `staff`: "Work Space"; the second line of a plate is `caption || plan`):

| id | name (plan) | x0, y0 .. x1, y1 | label | colour |
|---|---|---|---|---|
| c4 | Alan Turing (Classroom 4) | 0, 0 .. 5.521, 6.129 | 2.7, 3.6 | #22C55E |
| staff | Work Space (Staff) | 5.521, 0 .. 17.763, 6.129 | 10.3, 3.6 | #94A3B8 |
| c3 | Donald Knuth (Classroom 3) | 17.763, 0 .. 24.9, 6.129 | 20.9, 3.6 | #FB923C |
| c2 | Claude Shannon (Classroom 2) | 24.9, 0 .. 30.701, 6.129 | 27, 3.6 | #FACC15 |
| call1 | Аудитория 20 (Call room 1) | 0, 6.129 .. 2.305, 7.642 | 1.15, 6.9 | #818CF8 |
| call2 | Аудитория 21 (Call room 2) | 0, 7.642 .. 2.305, 9.239 | 1.15, 8.5 | #6366F1 |
| c5 | William Shockley (Classroom 5) | 0, 9.239 .. 4.452, 18.091 | 2.2, 14 | #8B5CF6 |
| m1 | Proxima (Meeting room 1) | 4.452, 7.7 .. 7.401, 11.1 | 5.9, 9.4 | #F472B6 |
| m2 | Darth Vader (Meeting room 2) | 7.401, 7.7 .. 12.7, 11.1 | 10, 9.4 | #EC4899 |
| m3 | Sirius (Meeting room 3) | 12.7, 7.7 .. 16.85, 11.1 | 14.8, 9.4 | #DB2777 |
| hall2 | Аудитория 22 (Hallway), `noName`: no plate | 4.452, 6.129 .. 16.85, 7.7 | 12.5, 6.9 | #10B981 |
| hall2-w / -e / -ee | same | 2.305, 6.129 .. 4.452, 9.239 / 16.85, 6.129 .. 24.9, 8.926 / 24.9, 6.129 .. 30.701, 8.926 | | |
| hall2-s | same | 16.85, 8.926 .. 24.9, 10.3 | | |
| hall2-st | same, no walls | 16.85, 10.3 .. 17.858, 13.85; `buildFloor` makes it the landing: y 10.3 .. `LANDING.y1` = 10.74 (F:320-329) | | |

A room's fields that anything reads: `id, name, plan, caption, noName, label, sub, card, tint, kitchen, walls, nested, doors, i0, j0, w, d` and `group` (only for the colour of furniture, 2.5). `tint = color + "1c"` (alpha 28/255 = 0.11, the wash over the floor).
`card` is true for every piece that has a label.

Which rooms get a plate (`view.js:265-288`): those with `label || card` and not `noName`; one per name: the first, or the one with `sub`. `hue` = the colour, second line `caption || plan`, `plain` (opens nothing) for closed rooms. Then the marks (2.12).

**"Is it a classroom"** is `/^(Classroom|Meeting room)/` on `caption || plan` (crowd.js), so the Kitchen, whose caption is "Classroom", counts. Closed = `/staff only/i` on `caption || plan` or on the name (F:558-560).

### 2.3 Doors and open edges

HF:86-108, HF:1114-1139. Each is put on both rooms it joins, as `{ side, at, w, to, open }` (HF:705-729): `side` "i0" (west), "i1" (east), "j0" (north), "j1" (south); `at` = the middle, tiles along the side from the room's own corner; **`w` is HALF the width**.
`edge()` finds the side: the line must lie within 0.06 t of it, else it throws.

Doors of floor 1 (metres): library/general-p y 6.654, x 3.420..5.361. studio/general-p x 3.364, y 6.654..7.580. storage/general-pb y 10.099, x 3.420..5.100. lecture/general-s x 16.4, y 10.099..11.300. kitchen/general x 24.988, y 5.643..6.594.
cleaning/general x 24.988, y 7.651..8.676. meeting/(nobody) x 9.280, y 0..1.201 (its other side is a nested zone's hall: only one room has it).
Doors of floor 2: c4/hall2 y 6.129, x 4.583..5.393. call1/hall2-w x 2.305, y 6.206..6.981. call2/hall2-w x 2.305, y 7.756..8.531. c5/hall2-w y 9.239, x 3.526..4.336.
Open edges (`open: true`, no wall at all): 11 on floor 1, 14 on floor 2, copy word for word.

### 2.4 The plan's own furniture and people

Everything in metres in the code. Copy the numbers from HF:853-1023 (floor 1) and HF:1156-1183 (floor 2).

**A place to sit** next to a chair at (x, y) looking `dir`: `flip = dir along i`, `back = dir to the minus side`,
`k = back ? -0.04 : 0.15` m along the axis of the look (HF:806-827). So: `flip,!back` looks east, `flip,back` west, `!flip,!back` south, `!flip,back` north.

**Random.** mulberry32 (HF:135-143), seed `20261123` (floor 1), `20261125` (floor 2). `pick(n, k)` (HF:844-851) is a Fisher-Yates from the end: `for a = n-1..1: b = floor(rng()*(a+1)); swap`; the first k are taken.
**The order of the calls is the data**: floor 1 `pick(54,26)` lecture, `(12,7)` aquarium, `(6,4)` north windows, `(24,8)` hall benches, `(22,10)` Study Place, `(17,7)` Hopper, `(12,5)` Green Space (teachers), `(30,12)` library, `(5,2)` kitchen.
Floor 2: one `rng() < 0.5` for each chair item that is not a teacher's, in the items' order (HF:1156-1172).

**Floor 2's places come from its chair items**: the nearest `table | cowork | boss` by `max(0,|dx|-L/2) + max(0,|dy|-D/2)`; `dx > dy` (distances past the table's edge) gives the axis. A chair at a `boss`, or at a table of exactly 0.5 x 1.0 m, gets a teacher.
Floor 1's places are written out by hand next to the items they belong to.

**People** (HF:735-776): in the order put. `id` = `student-N` / `teacher-N`, label `Student N` / `Teacher N` (counted apart), colour `#FACC15` for teachers, else the room's. `standing` = no chair; `stay` = never leaves; `patrol` = walks round the floor.
Walkers: floor 1 at y 8.2, x 6, 11, 16, 22, 27, 30 (the last two start in the closed room and are removed); floor 2 at (3.3, 7), (10, 6.9), (20.5, 7.5), (27.5, 7.5).
Who of them really exists (F:1184-1206): every teacher, standing one and walker, and of the other students every second one in the plan's order (0, 2, 4 ...). Plus workers: 4 on floor 1, 3 on floor 2. The rest stay empty places. That belongs to `sim`.

### 2.5 Items (the editor's furniture)

An item, in metres:

```ts
{ id, type, x, y, L, D, flip?, color?: "green", H?, lift?, seats?, laptops?: [dx, dy, "n"|"s"|"w"|"e"][] }
```

`x, y` the middle; `L` along x, `D` along y; `H` height in units of 0.03 m (so 74 = 2.22 m, 42 = 1.26 m, 22 = 0.66 m, 13 = 0.39 m); `flip` = the sprite looks along x (east) instead of y (south).
Ids: floor 1 `d1..d164`, `d-stairs-n`, and three the user added (`imx0clgn71`, `imx0cmmbs4`, `imx0cncsr7`); floor 2 `f2-...` for glass, `f2-f1..` for furniture; new ones `i` + `Date.now().toString(36)` + counter. Keep all ids: exports refer to them.

`ITEM_TYPES` (HF:156-272) with the Russian names and sizes: the full table is in 14-ui-wardrobe-editor.md 2.10. What matters for the floor: `wallLike` for white, low, column; glass has `alpha` 0.45 (gdoor 0.5 and `passable`); table, cowork, bench have `legs`; wood `#e08a3c`, table and counter `#e2c08a`, cowork `#ffffff`, bench `#8a5a2e`.
`left`, `right`, `legLeft`, `legRight`, `legSpan` are v1's side colours: drop.

Valid item (HE:31-32): known type, `x, y, L, D` finite, `L > 0`, `D > 0`.

**`customObject(item, plan)`** (HF:553-658):
1. `ci, cj, L, D` = metres x 1.6. Room = the smallest room holding the middle, else the room whose middle is nearest.
2. `color: "green"`: a wall gets `tint #2f9e5a`; a sprite a green filter. No colour: the house style (HF:542-550) by the room's group:
   tables `#ffffff`, but in `lecture` and `meeting` the type's own wood, in `reception` `#2b2b33`; benches `#ffffff`, in `reception` `#e6c692`. (Study Place is then painted over, 2.7 step 4.)
   Sprites: chairs grey, sofa orange `#e8833a`, desks white.
3. cowork: laptops on both long sides, `n = max(1, round(seats ?? 3))` a side, `off = max(0.1, wid/2 - 0.25)` t from the middle line, along it at `-len/2 + (k + 0.5) * len/n`; `face` = the sitter's side (alongY: "w"/"e", else "n"/"s"). Divider: whole length, 0.1 t thick, from the top 0.35 m up, `#b4bac4`.
4. Boxes: `H = item.H || type.H`.

**`item.laptops` only counts on a cowork.** On plain tables (classrooms) it is ignored: their laptops come from the rule in 2.9. Keep the field in the data and the exports.

Counts **[run]**: floor 1 168 items (62 chair, 36 table, 15 bench, 8 white, 8 low, 5 wood, 4 each of cowork, armchair, board, plant-m, plant-s, 2 each of sofa, boss, bookshelf, plant-t, 1 each of glass, gdoor, column, cooler, coffee, desk);
floor 2 265 items (174 chair, 59 table, 8 glass, 8 bookshelf, 5 gdoor, 4 cowork, 2 white, 2 column, 1 each of sideboard, cooler, boss).

**Storage.** `savedItems(f)` returns `f.defaults()` (W:6-8): nothing is read. The editors are made with `temporary: true` (A:160-170), so `office-v2-floor1-items-r1` and `office-v2-floor2-items-r1` (app.js:155-158) are never read or written; `office-floor-items-v28` is v1's.
So no storage key belongs to this area. `fixItems` with `STAIRWELL_BEFORE`, `OLD_STAIRWELL`, `RENOVATED2` (HF:451-523) runs only on stored items: dead, drop. (Import from JSON never ran it.)

### 2.6 Walls from rooms: `wallPieces` (W:12-70)

For each room with `walls !== false`, each side minus `[at - w, at + w]` of its doors and open edges. Stretches on one line are gathered by the key `axis + round(at * 50)`, shorter than 0.05 t dropped, cut at all their ends, and each bit is asked: is there a room 0.3 t to each side? A room on one side only = outside, with the outward normal. Neighbours with the same answer are joined.

Expected **[run]** (metres, `from > to`, `out n` = outside):

Floor 1, 19 pieces, 6 outside, 167.75 m:
```
0,0>30.701,0 out 0,-1; 0,6.654>3.42,6.654; 5.361,6.654>9.28,6.654; 0,0>0,19.6 out -1,0; 5.361,0>5.361,6.654; 0,10.099>3.42,10.099;
5.1,10.099>16.4,10.099; 3.364,7.58>3.364,10.099; 0,19.6>24.988,19.6 out 0,1; 5.1,10.099>5.1,19.6; 16.4,11.3>16.4,19.6; 24.988,0>24.988,5.643;
24.988,6.594>24.988,7.651; 24.988,8.676>24.988,8.926; 24.988,8.926>24.988,19.6 out 1,0; 24.988,6.594>30.701,6.594; 30.701,0>30.701,8.926 out 1,0;
24.988,8.926>30.701,8.926 out 0,1; 9.28,1.201>9.28,6.654
```
Floor 2, 24 pieces, 9 outside, 137.381 m:
```
0,0>30.701,0 out 0,-1; 0,6.129>4.583,6.129; 5.393,6.129>5.521,6.129; 0,0>0,18.091 out -1,0; 5.521,0>5.521,6.129; 17.763,0>17.763,6.129;
24.9,0>24.9,6.129; 24.9,8.926>24.9,10.3 out 1,0; 30.701,0>30.701,8.926 out 1,0; 0,7.642>2.305,7.642; 2.305,6.129>2.305,6.206; 2.305,6.981>2.305,7.756;
2.305,8.531>2.305,9.239; 0,9.239>3.526,9.239; 4.336,9.239>4.452,9.239; 0,18.091>4.452,18.091 out 0,1; 4.452,7.7>4.452,11.1; 4.452,11.1>4.452,18.091 out 1,0;
4.452,11.1>16.85,11.1 out 0,1; 7.4,7.7>7.4,11.1; 12.7,7.7>12.7,11.1; 16.85,10.3>16.85,11.1; 24.9,8.926>30.701,8.926 out 0,1; 17.858,10.3>24.9,10.3 out 0,1
```

### 2.7 The build, step by step (F:45-1594)

`area` = the rectangle a room's model gives. **Furniture rule** (used by almost every step): an object goes if its middle is strictly inside the area and it is not `wallLike`, not glass (`alpha`), not `noDraw`.

1. Plan: rooms, objects, seats, spots (2.2-2.4), then the items as objects (2.5), the plan's first.
2. `stood` = chairs and benches of the standard items; `moved` = ids of those now more than 0.05 t from there (F:51-61). A **bench** = a box with legs and `H < 18`.
3. Fixes on floor 1: the two sofas and the armchair with `31 < ci < 34.6, 19.5 < cj < 29.5` t go (sofa.js stands there; F:83-87). Glass running along y into the wooden fence (`#e08a3c`, no legs, `L > 4 D`) stops at the fence's face, `cj ± (D/2 + 0.03 m)` (F:94-111).
   Fixes on floor 2: the cooler with `ci < 6.4 m, cj < 0.8 m` goes; the table at (10.105, 0.3) m now starts at x 8.04 m, its east end stays (F:114-133).
4. Study Place (F:135-149, `reception.js:14-29`): every box of room `reception` that is no wall and no glass: with legs, `H >= 20` top `#36383c`, lower ones `#c27430`, legs `#141518`; without legs (the wooden fronts) `#b4652a`, `H = 21`; all with wood grain.
   Then pushed off the claddings: east face `i <= cladding.x0 - 0.01` t, south face `j <= endCladding.y0 - 0.01` t.
5. Drops with no room of their own (floor 1): pod: whiteboards and wall boxes in 29..33.4 x 13..16.6 t. Stairs: wall boxes and tables in 26.5..29.8 x 19..23.2 t. Booths' area (+1 t on the east): armchairs, coffee table, wall boxes. Tech support's area: the furniture rule.
6. The rooms with models of their own (table in 2.10).
7. Closed rooms: everything inside but walls and glass goes, all seats and spots too; one invisible blocker over the whole room (F:558-576).
8. Laptops by the rule (2.9).
9. Walls and their squares (2.8), then the north wall's bays and columns.
10. Places of chairs and benches (2.9).
11. Each object left becomes something to draw (2.11).
12. What stands on its own (F:1246-1556): claddings, pier, windows, CEO's desk, entrance, pod, stairs, booths, sofa, screen and rack, tech support; the rooms' solids and flats; the lids and padlocks. After each of these, places to *stand* that fall within a new blocker + 0.3 t are removed (`desk` places are kept for the CEO and the Work Space of floor 2, all kinds are removed for the entrance, pod, stairs, sofa, screen, tech support).
13. Laptops by tile, marks, centre; then `glassEnds`, `linkWalls`.

### 2.8 Wall boxes

`t = WALL_T / 2 = 0.11` t. `eq(p, q) = |p - q| < 0.02`. Colour `#e9edf3`. All in F:654-873.

**What is not built**: Grace Hopper's south wall (`glassLine` 5.36..9.28, y 6.65: the pieces on that line within ±0.2 t of its ends). Stretches cut out of walls along x (metres `x0..x1, y`): Darth Vader 7.47..12.63, 11.1; Proxima 4.52..7.33, 11.1; Sirius 12.77..16.781, 11.1; the bay's railing 17.86..24.9, 10.3; the entrance 17.9..18.75, 19.6; the shelf's niche 5.28..5.73, 10.1.
Also under any item column (wall box with `max(L, D) < 2.5 min(L, D)`, not at the north wall: `cj - D/2 > 0.05 m`) that spans the wall's whole thickness.

**Squares.** At each end of each wall where at least two walls meet: a box `WALL_T x WALL_T`. Its normals: the first two different outward normals of the walls that meet (`n`, `n2`).

**Runs.** A wall goes from `a - t` to `b + t` at an end that is a meeting or a walled room's corner, and stops exactly on the line at a door. Then the squares and the cuts above are taken out. A run shorter than `0.8 WALL_T` is dropped (0.01 t between two squares).

**Glass going on past a wall's end** (F:738-787): a square with a front pane ending at each of its two sides (within 0.06 t; panes along x with a normal, on its line within `t`): no white square; the wall runs on to the glass's face if there is more than 0.005 t left, and a black post `#1b1b1e` as thick as the glass fills the gap between the panes. It rises with the panes.

**North wall's bays and columns** (F:811-873): wall boxes with `cj - D/2 < 0.02`, `D <= 0.8 m`, `L <= 3.5 m`. `D <= 0.3 m` = a bay, deeper = a column. Each starts at the wall's inner face (`j = t`), normal `[0, -1]`. A bay is cut where a column stands in it. Both are cut by inner walls running into the north wall (`±t`); over such a wall a column goes on **from WALL_H up** (a box with `z0 = z1 = WALL_H`: it shows only when risen). The item itself stays as a blocker.

**An inner wall's free end at glass** (`glassEnds`, SH:112-167), after all else is made. For plaster walls `#e9edf3` (no squares), 0.15..0.3 t thick, at least 1.5 times as long, foot on the floor; for each end where no other wall goes on: the panes standing on the floor across it, whose line is within 0.2 t of the end and which reach it (0.06 t). The wall's end moves to the panes' near face
(not if less than 0.3 t would be left); where the panes leave a gap over 0.03 t in the wall's width, a black post `#1b1b1e` as deep as the glass, as high as it (`z1`, or rising with its normal). Result **[run]**, metres: floor 1 posts at x 5.292..5.43 and 9.211..9.348, y 6.61..6.69; floor 2 at x 17.695..17.832 and 24.831..24.969, y 6.1..6.16, and at x 4.384..4.521, 7.332..7.469, 12.631..12.769, y 7.675..7.725 (1.26 high).

**Other walls from items** (`wallLike`): long ones are cut where they run through a wall of the plan (`offWalls`, F:985-998: only if `max >= 2.5 min`, pieces over 0.02 t). A short one (a column) whose back is within 0.06 m of an outer wall's inner face snaps to it and takes its normal and the height `WALL_H` (`columnWall`, F:1015-1036). Everything else stands `H * 0.03` m high, fixed. Darth Vader's column is `#1e4e38` with normal `[1, 0]`.

**Special rises** (only floor 1, F:1363-1433):
- `raise`: seen from the second floor (the first floor's part a storey down), these walls rise as outer walls do, by the normal given: x 5.1, y 10.1..19.6 → [-1, 0]; y 10.1, x 5.1..16.4 → [0, -1]; y 9.39, x 21.75..24.99 → [0, -1]; x 24.99, y 8.68..9.39 → always 2.4 m. Tolerance 0.05 m, thickness under 0.5 m, foot on the floor.
- Ada Lovelace's east wall (x 16.4, y 10.1..19.6, no normal of its own) gets `[1, 0]`; the square at its south end gets `n2 = [1, 0]`.
- On that wall y 12.2..16.4 m stands 2.4 m high always (`tall`): the stairs lean on it. The wall is split there.

**The height** (SH:34-64), which the scene works out per frame:

```
back(n) = -(n.x * (VC + VS) + n.z * (VC - VS))          // = sqrt2 * dot(n, the way the camera looks, on the floor); VC, VS = cos, sin of the turn
rise(n) = WALL_H + (BACK_H - WALL_H) * k*k*(3 - 2k),  k = clamp(back(n) / 0.7, 0, 1)
top = tall ? BACK_H : n ? max(rise(n), n2 ? rise(n2) : 0) : z1
seen from the second floor and has raise: top = always ? BACK_H : rise(raise)          // overrides tall too
nothing at all if top <= z0 + 0.01
```

Colours there: a side `color * (0.78 + 0.14 * (nu * 0.55 - nv * 0.8))` with the normal turned (`nu, nv`), a wall's top `* 0.92`, any other box's top `* 1.04`; round a wall's top a thin line `rgba(80,90,110,.35)`.

**Counts [run]** (long boxes not cut in pieces): floor 1 106 wall boxes, 60 of them plaster; floor 2 89, 52 plaster; the rest are the models' claddings.

### 2.9 Places and laptops

**A laptop at every chair** (F:579-621). For each desk place that is nobody's, a student's or free (not a teacher's, not standing, not Ada Lovelace's): the table (box with legs, drawn, not in `lecture`) under the point 0.3, 0.45 or 0.6 m ahead, the first that hits. The laptop: 0.28 m in from the table's edge on the sitter's side, at the sitter's own place along it, both clamped to 0.2 m from the ends; `face` = the sitter's side; skipped if that table has one within 0.35 m.

**Which plan places stay** (F:878-896). `past(o, p)` = how far p is outside o's rectangle (the larger of the two axes). A place belongs to the chair or bench with the smallest `past < 0.3` t (ties: nearest middle). It stays if that one is not a moved item; without an owner it stays only if no standard chair stood there. Standing and coffee places always stay.

**Benches** (F:899-939). `n = max(1, floor(length / 0.6 m))` places, evenly. The table: the nearest within 0.6 m (`gap` = sum of the distances past its edges), not a bench. With one: every place that has no other within 0.35 m becomes a `desk` spot, looking at the table (`flip` = bench along y), offset `k` as in 2.4; and the table gets a laptop 0.3 t in from its edge at each place, unless it already has laptops. Kept for the people sliding along: `benches: { rect, flip, back }`.

**Chairs** (F:940-953). A chair with no place within 0.45 m gets a free one, looking at the nearest table within 1.0 m (else south).

**Which way a chair is turned** (F:957-982): as the nearest sitting place within 0.4 m looks; else to the nearest table within 1.2 m (by the longer axis); else south.

**When a laptop is there** (B:756-781, every 110 ms): somebody not walking sits within 0.95 t of it with `dot(person - laptop, user - laptop) > 0.1`; `user` = 0.6 t from the laptop on its `face` side. One person may light several.

**Expected [run]**

| | floor 1 | floor 2 |
|---|---|---|
| plan before the build: objects / seats / spots | 103 / 91 / 130 | 10 / 81 / 97 |
| after: objects / seats / spots | 315 / 89 / 170 | 280 / 81 / 91 |
| laptops / benches / chairs | 178 / 15 / 157 | 130 / 0 / 165 |
| chairs with no place | 0 | 0 |
| people (with workers) | 55 | 48 |
| sha1 of the seats before | 98596e40a4149d3971986c1a9ee9b1239db1af1b | ba86176827df4db38c58f156324d6956d6037d30 |
| sha1 of the seats after | f0b90055be7ca2125017d5e63261849d94dfc0d1 | d335ee038957622e91ffcafd1b975fbfdf3da410 |

The text hashed: one line a seat, joined by `\n`: `${id}@${room} ${r(i)},${r(j)} ${flip ? "i" : "j"}${back ? "-" : "+"}`, `r = v => +v.toFixed(3)`. First seat of floor 1: `student-1@lecture 9.36,20.32 i+`, of floor 2: `student-1@c4 0.96,1.472 i+`.

Seats by room after: floor 1 lecture 27, general 17, library 12, reception 11, aquarium 8, meeting 7, managers 5, kitchen 2. Floor 2 staff 20, c3 12, c4 10, c2 9, hall2-ee 6, c5 6, m2 5, m3 5, hall2-s 3, hall2-e 2, m1 1, hall2-w 1, hall2 1.
Spots after, floor 1: aquarium 5 desk 1 stand; general 20 + 2; reception 12; meeting 10 + 1; general-p 0 + 1; general-s 13 on the sofa + 3 stand; managers 7; library 19 + 2; lecture 34 + 4; studio 2 + 4; kitchen 16 desk + 3 coffee; general-ln 11. Floor 2 (all desk): c4 9, c3 13, c2 21, hall2-ee 2, staff 17, m2 5, m3 1, m1 2, hall2-e 2, hall2-s 2, c5 17.

What an edit does **[run]**, floor 1: bench `d3` taken away: seats 87, spots 170, laptops 178, solids -1. Table `d2` taken away: laptops 176. A chair put at (18, 7.6): spots 171. A plant put in Ada Lovelace: not shown (5.1).

### 2.10 Rooms with models of their own

Areas in metres. "fill" = the people sitting in the area take the model's places in turn; the plan's spots inside go and the places left become spots.

| key | floor | room of its things | area | people and places | anything else |
|---|---|---|---|---|---|
| LEC | 1 | lecture (by room id, not area) | 5.1, 10.1, 16.4, 19.6 | students to `desks[order[k]]`, `order` = indices sorted by `(p*7919) % 101`, look east; the teacher stands at `front` (15.2, 15.0); spots = unused desks + `teacherSeat` + 4 stands | `heightAt` (2.12) |
| STUDIO | 1 | studio | 0, 6.65, 3.37, 10.1 | seats inside removed; spots = 2 desks + 4 stands | `gamingChair` keeps people out of nothing (`code`) |
| LIB | 1 | library | 0, 0, 5.36, 6.65 | stay; + `teacherSeat` | |
| HOP | 1 | meeting | 5.36, 0, 9.28, 6.65 | stay | the glass (not a door) just south of it goes: `d < cj < d + 0.6 m`, longer than 2 m |
| KIT | 1 | kitchen | 24.99, 0, 30.7, 6.59 | fill with the `desk` places, standing ones too; those left over stay as they are; other places (coffee) become spots | |
| HACK | 1 | general-ln | 5.1, 9.41, 9.65, 10.1 | seats stay; spots inside replaced by 5 desks | niche in the wall |
| KNUTH | 2 | c3 | 17.76, 0, 24.9, 6.13 | stay | the plan's glass on y 6.13 is drawn by the model: item `noDraw`, still a blocker or a door |
| SHANNON | 2 | c2 north of y 6.13, else hall2-ee | 24.9, 0, 30.7, 6.13 and 24.9, 6.13, 30.7, 8.93 | stay; the teacher (seat or spot) to `teacherSeat` | the same for the glass on x 24.9 |
| BAY | 2 | hall2-e north of y 8.93, else hall2-s | 19.2, 7.93, 24.9, 10.3 | fill, standing ones skipped; left over: stand | railing |
| DV | 2 | m2 | 7.4, 7.7, 12.7, 11.1 | stay | its column green (2.8) |
| SIRIUS | 2 | m3 | 12.7, 7.7, 16.85, 11.1 | fill, standing skipped; left over: stand | wall boxes reaching past x 12.631 cut there |
| PROX | 2 | m1 | 4.45, 7.7, 7.4, 11.1 | fill, standing ones too; left over: stand | |
| TURING | 2 | c4 | 0, 0, 5.52, 6.13 | stay | |
| SHOCK | 2 | c5 | 0, 9.24, 4.45, 18.09 | the first teacher to `teacherSeat`; each other to `free[floor(free.length * 0.618 * (i + j)) % free.length]` (taken out of the list), standing ones too | |
| WS2E | 2 | staff | 12.2, 0.15, 17.75, 6.1 | chairs stay, but those within 0.45 m of `noChair` ((17.235, .28), (16.97, 5.513), (15.37, 3.563)) go; who sat there takes the nearest free desk; `moved` chairs shift along y, the row `shift.from` along x, their places with them; + 2 spots | order: noChair, moved, shift, blockers, spots |
| WS2W | 2 | staff | 6.32, 1.45, 11.2, 6.1 | stay | |
| WS2 | 2 | - | 5.55, 0.15, 6.3, 6.1 (bookshelves), 6.1, 0.15, 7.15, 0.75 (sideboard) | - | pier 5.95..6.03 x .11..0.71 `#1e4030` and 5.63..5.95 white, normal [0, -1] |
| CEO | 1 | general | 18.5, 0.2, 22.95, 2.75: `ceo-desk` and plants | - | |
| ENTRANCE | 1 | general-s | the whiteboard within 0.8 m of (20.7, 18.85) | - | column 18.83..19.49 x 18.99..19.49, lintel from 2.12 m |

LEC, KIT, SHOCK etc. set `standing: false` when they move somebody. `WE` and `WS2` give **metres**, all the others tiles.
Chairs of the models carry `style` ("aframe", "shell", "cantilever", "nest" or none), `z` (on a step), `tint`, `black`, `high`, `shell`.

### 2.11 Objects into things to draw (F:1048-1178)

| object | becomes |
|---|---|
| `noDraw`, `code` | nothing |
| chair | a chair of its style, turned by 2.9, standing on `z` |
| the hall's `water-cooler` (floor 1) | code-drawn cooler at x 21.795 m (its back), scale 0.7, white, looking west, its left side at y 9.4 - 0.005 - 0.217; a bin (scale 0.6) and a cup holder by it. The object moves to it, the bin is a blocker more |
| fence (floor 1) | `makeFence`, shelves to the south |
| `flat` with `wall` (decor) | **nothing** (never drawn) |
| `flat` | a rug: circle `#c9b8e8` (rug), square `#d7dde8` (mat) |
| other sprites | the old picture. With the standard items none is left on either floor **[run]** |
| glass | a pane 0.05 m thick, `H * 0.03` m high (1.26), posts 0.03 m at both ends, cut by the walls (`offWalls`); the rooms' marks on its line (within 0.15 m) give handles and names; a door with none gets a handle 0.12 m in, 0.75..min(1.45, h - 0.06) m |
| wall box | 2.8 |
| table, bench | top 0.08 m thick at `h - 0.08..h`; 4 legs 0.06 m square in the corners, `legColor` or `#8d95a3`; divider; laptops |
| other box | a box `H * 0.03` m high |

What the standard items leave to this table: floor 1 four wooden fronts, 31 tables and benches (4 of them coworks), one low wall (x 16.65..16.75, y 2.8..6.9, 0.54 m), the partition 21.8..24.919 x 9..9.4 (1.08 m), a fence, a glass and a glass door, the cooler, 33 chairs (14 of them items). Floor 2 one long table, 10 panes, 4 columns, 35 chairs.

**Laptop** (LP): a MacBook 0.304 x 0.215 m, base 0.014, lid to 0.205 m on the side away from the sitter; 11 boxes, colours in LP:11-17.

**Roof of a closed room** (RF): the lid is the room minus `t` on each side, 0..WALL_H, `#99a2b1`; field `#6f7989` inside a rim of 0.16 m (at most a sixth of the side); seams across the shorter side, `n = max(2, round(len / 0.62 m))`, each a light line `rgba(255,255,255,.34)` and 0.045 m beside it a dark one `rgba(22,30,48,.3)`, 0.04 m wide.
**Padlock** (SH:585-660): in the middle of the lid, on its top, always facing the viewer. Width `w = min(0.26 * min(room.w, room.d), 2.3)` t (Storage 2.12, Staff Only 0.97), case height `0.78 w`, shackle `0.52 w` high and `0.58 w` wide; brass `#ffd866 / #f6b93a / #e09422`, edge `#9a5a12`, steel `#7c8696 / #c9d1dc`, keyhole `#4a2a08`, shadow `rgba(14,20,36,.34)`.

### 2.12 Other outputs

- Marks (F:1570-1576), metres: `CEO` (20.4, 1.1, height 1.5), `Technical Specialist` (24.0, 0.45, 1.5), colour `#fbbf24`. Floor 1 only.
- `heightAt(i, j)`: Ada Lovelace's steps (lecture.js:495-501), y 10.1..19.6 m: x 5.1..6.4 → 0.8 m, 6.4..7.7 → 0.6, 7.7..9.0 → 0.4, 9.0..10.3 → 0.2, else 0. No other platform; floor 2 always 0.
- `bySofa` (F:1447): a place for a resident by the hall's sofa, `sofa.seat(0.55, -1, 1.3)` ≈ (33.308, 25.241) t. Sofa places: every 0.105 along both sides from 0.08 to 0.95, 0.5 out, at least 0.55 t apart, none on the -1 side near 0.55.

---

## 3. In the new architecture

### 3.1 Files

```
config/plan/units.ts      S, X(), Y(), m()                                      (from the PDF frame)
config/plan/rooms1.ts     GROUPS, PIECES, DOORS, OPEN of floor 1                (word for word)
config/plan/rooms2.ts     the same of floor 2, W2
config/plan/furnish1.ts   the plan's own furniture, chairs, stands, walkers     (HF:853-1023 as data: rows of chairs, picks)
config/plan/furnish2.ts   walkers of floor 2 (its chairs are items; the plan's steps are not drawn: drop them)
config/plan/items.ts      ITEM_TYPES, FurnitureItem, isFurnitureItem, defaultItems(n)
config/plan/items1.ts     the 168 items                                         (word for word, ids too)
config/plan/items2.ts     CLASS2, furniture2(), glass
config/plan/index.ts      PLANS: Record<FloorNo, FloorSource>
office/types.ts           the types below
office/geometry.ts        inRoom, footprint, sidePoint, roomAt, cutRuns         (from layout.ts)
office/rooms.ts           buildRooms
office/people.ts          rng, pick, seats and spots of the plan
office/items.ts           customObject, itemHeight, pickItem                    (names shared with 14-ui-wardrobe-editor.md)
office/setups.ts          the table of 2.10 as data, one loop
office/places.ts          laptops, benches, chairs, chairDir, laptop -> places
office/walls.ts           wallPieces, wallBoxes, bays, itemWalls, glassEnds, rises
office/things.ts          2.11: objects -> Thing[]
office/closed.ts          lid, roof, padlock as plain data
office/extras.ts          the models made once per floor (kept from today)
office/storeys.ts         as it is
office/floor.ts           buildFloor, only the order of the passes (about 80 lines)
```

Deleted: `config/plan/layout.ts` (v1's automatic house; only `inRoom`, `footprint`, `sidePoint` live on), `office/shapes.ts`, `office/order.ts`, `office/projection.ts`, `office/tables.ts` (its drawing half), `config/pieces.ts` except the robots' and floor textures' entries.

### 3.2 Types

```ts
export type FloorNo = 1 | 2;
export type Side = "i0" | "i1" | "j0" | "j1";
export type Rect = readonly [x0: number, y0: number, x1: number, y1: number];
export type Box6 = [x0: number, y0: number, x1: number, y1: number, z0: number, z1: number];
export type Normal = readonly [number, number];            // on the floor, one of (±1, 0), (0, ±1)

export interface Door { side: Side; at: number; /** half the width */ half: number; to: string | null; open: boolean }
export interface Room {
  id: string; group: string; name: string; plan: string; caption: string; noName: boolean;
  color: string;                                           // "#RRGGBB"; the wash is this at 0x1c / 255
  i0: number; j0: number; w: number; d: number;
  walls: boolean; nested: string | null; doors: Door[];
  label: readonly [number, number] | null; sub: boolean; tiled: boolean;
  closed: boolean; classroom: boolean;                     // worked out once from caption || plan, name (2.2)
}

export interface Place {                                   // seats and spots alike
  id: number;                                              // its number in FloorModel.places
  kind: "desk" | "stand" | "coffee"; room: string;
  i: number; j: number;
  /** looks along i, else along j; back: to the minus side */
  flip: boolean; back: boolean;
  teacher: boolean; standing: boolean; sofa: boolean;
  /** the laptops lit while somebody sits here (2.9), indices in FloorModel.laptops */
  laptops: readonly number[];
}
export interface Seat extends Place { person: PlanPerson }
export interface PlanPerson { id: string; label: string; teacher: boolean; standing: boolean; stay: boolean; patrol: boolean; color: string }

export interface PlanObject {                              // what keeps people out and what the editor picks
  piece: PieceKind; id: string | null; custom: boolean;
  ci: number; cj: number; L: number; D: number; room: string;
  H: number; z: number; flip: boolean;
  flat: boolean; wallLike: boolean; glass: boolean; passable: boolean; seat: boolean;
  drawn: boolean;                                          // false: the old noDraw / code
  solid: boolean;                                          // false: people walk through it (chairs, rugs, doors, the gaming chair)
}

/** A box of wall; z1 is its height while low. */
export interface WallBox { b: Box6; color: string; rise: Rise | null; below: { n: Normal; always: boolean } | null; itemId: string | null }
export type Rise = { kind: "back"; n: Normal; n2: Normal | null } | { kind: "tall" };

/** Things made of boxes, polygons, panes: no functions, no canvas. */
export type Thing =
  | { kind: "boxes"; boxes: ColorBox[]; seat?: boolean }
  | { kind: "mesh"; faces: Face[]; boxes: ColorBox[] }     // models/
  | { kind: "pane"; pane: Pane }
  | { kind: "chair"; style: ChairStyle; i: number; j: number; z: number; dir: Normal; tint: string | null; black: boolean; high: boolean; shell: number };
interface Common { room: string | null; itemId: string | null; onWall: Normal | null; layer: "both" | "own" | "lower" }

export interface Laptop { i: number; j: number; z: number; face: "n" | "s" | "w" | "e"; user: readonly [number, number] }
export interface ClosedRoom { room: string; lid: Rect; lock: { i: number; j: number; w: number } }
export interface PlateInfo { key: string; name: string; plan: string; hue: string; i: number; j: number; h: number; plain: boolean }

export interface FloorModel {
  readonly n: FloorNo;
  readonly rooms: readonly Room[]; readonly byId: ReadonlyMap<string, Room>;
  readonly objects: readonly PlanObject[];                 // walking grid, editor
  readonly seats: readonly Seat[]; readonly spots: readonly Place[]; readonly places: readonly Place[];   // places = seats, then spots
  readonly benches: readonly { rect: Rect; flip: boolean; back: boolean }[];
  readonly bySofa: { i: number; j: number; face: readonly [number, number] } | null;
  readonly walls: readonly WallBox[];
  readonly things: readonly (Thing & Common)[];
  readonly flats: readonly Flat[];
  readonly laptops: readonly Laptop[];
  readonly closed: readonly ClosedRoom[];
  readonly plates: readonly PlateInfo[];                   // rooms and marks (05-labels.md)
  readonly bounds: Rect; readonly centre: readonly [number, number];
  heightAt(i: number, j: number): number;
}
```

The model is **frozen data made once per build**. The things that change (who sits, which laptop is lit) live in `sim`, by index.

### 3.3 Functions

```ts
// office/floor.ts
/** Pure and synchronous: called at the start and by the editor at each drop. `items` in metres, the standard ones by default. */
export function buildFloor(n: FloorNo, items?: readonly FurnitureItem[]): FloorModel;

// office/walls.ts
export interface WallLine { A: Vec2; B: Vec2; n: Normal | null }                  // n: outside
export function wallPieces(rooms: readonly Room[]): WallLine[];
export interface WallCuts { lines: readonly { x0: number; x1: number; y: number }[]; columns: readonly Rect[]; fronts: readonly Pane[] }
export function wallBoxes(rooms: readonly Room[], cuts: WallCuts): { boxes: WallBox[]; rects: Rect[] };  // rects: for offWalls
export function wallTop(w: WallBox, vc: number, vs: number, lower: boolean): number;                    // for picking, plates, tests; the shader does the same

// office/setups.ts
export interface RoomSetup {
  key: string; rects: readonly Rect[];
  roomAt: (i: number, j: number) => string;
  chairs: readonly ChairSpec[]; blockers: readonly Blocker[];
  people:
    | { rule: "stay" }
    | { rule: "remove" }
    | { rule: "fill"; places: readonly PlaceSpec[]; standing: "skip" | "move"; left: "stand" | "stay"; take: "next" | "golden"; teacherSeat?: PlaceSpec }
    | { rule: "lecture"; desks: readonly PlaceSpec[]; front: Vec2 };
  spots: "keep" | "replace"; extraSpots: readonly PlaceSpec[];
  glass?: { ax: 0 | 1; c: number; lo: number; hi: number };                       // the plan's glass here is drawn by the model
}
export function applySetup(state: Building, s: RoomSetup): void;
```

`Building` is the mutable draft inside `buildFloor` (arrays of objects, seats, spots); it never leaves the function.

Order of the passes: 2.7 steps 1-13. Two changes look safe to me from reading (not tried; the hashes and counts of 2.9 will tell): the late removals (WS2 shelves, CEO's desk and plants, the old board) can move to step 5, since nothing in between reads them but the CEO's chair, which looks south with or without its desk; `glassEnds` can run inside `wallBoxes`.

### 3.4 What the scene makes of it

| data | mesh | draw calls a floor |
|---|---|---|
| `walls` | one merged mesh, vertex colours; attributes `aRise` (n.xz, n2.xz), `aMode` (0 fixed, 1 rises, 2 tall), `aBelow` (n.xz, always), `aTop` (1 on the upper vertices). The vertex shader sets y by 2.8's formula from two uniforms (`uView = (VC + VS, VC - VS)`, `uLower`). About 106 boxes = 1060 triangles | 1 (+1 depth material with the same change) |
| `things` boxes, meshes | the still merged mesh of the floor (another area), with `ranges` by `itemId` for the editor | shared |
| `things` panes | all glass of the floor in one transparent mesh; frames and handles go to the still mesh | 1 |
| chairs | InstancedMesh per style | up to 5 |
| `laptops` | one InstancedMesh, a MacBook of 11 boxes = 132 triangles, 178 / 130 instances; unlit ones scaled to 0 | 1 |
| `closed` | the lid into the still mesh with seams as thin boxes (0.04 x 0.02 m); padlocks: one quad facing the camera, its picture painted once with the old code at 256 px | 1 |

Rules for the walls: draw all faces but the bottom; neighbours need no "hidden faces" list. A face between two walls of the same height lies inside and is never seen. Shadows: the shadow map is taken once, so take it with **low** walls (recommended; the lights' area decides): taken with the walls that happen to be up, their long shadows would stay after they sink.

### 3.5 Rebuild while the page runs

Editor (14-ui-wardrobe-editor.md): during a drag only the dragged item's own small mesh moves, at the drop `buildFloor(n, items)` once, `sim.remake(floor)`, the scene swaps geometry in `startTransition` and disposes the old. The old code took 39 ms in node for a rebuild with the models kept **[run]**, 156 / 183 ms with the models made; aim at under 15 ms (no canvas shapes, no per-build flights).
The models in `extras.ts` do not depend on the items: keep them per floor. `REC` needs only the room's rectangle.

### 3.6 Tests (vitest, `office/**/*.test.ts`, no DOM)

1. Rooms: the two tables of 2.2 (tolerance 0.001 m), names 12..22 of floor 2, closed = storage, cleaning, classroom includes kitchen.
2. Doors: half widths and both sides of each, `edge()` throws off a wall.
3. `wallPieces`: the lists of 2.6 exactly (0.001 m).
4. `wallBoxes`: counts of 2.8; no two plaster boxes overlap by more than 0.002 t in all three axes at any of 16 turns (true of the old ones **[run]**); no box thinner than 0.01 t; points sampled along every wall piece, away from the cuts, lie in a box, the outer corners too.
5. Nothing where glass is: sample points on the cut lines lie in no wall box.
6. `wallTop`: at turn 0 the north and west outer walls are 3.84, the south and east ones 1.6; corners the higher of two; Ada's stairs' stretch 3.84 at every turn; continuous over the turn (step 1 degree, jump < 0.2 t).
7. Seats: the hashes of 2.9 before and after; the counts of the table.
8. The old checks on chairs: every 4th chair item with exactly one place on it: taken away → places -1; moved 0.3 m → same number, one on it; put back → all as before.
9. Each item type through `customObject` and `buildFloor`: a finite footprint, something drawn (but wall decor), right room, colours of the house style.
10. Laptops: 178 / 130; each within 0.95 t of at least one place; none in Ada Lovelace but her own.
11. Closed rooms: no object but walls, glass and the blocker inside, no place inside.
12. A wall item across a wall is cut there; a column across a wall replaces it; one 5 cm from an outer wall snaps and gets its normal; a glass running into the fence stops at its face.
13. `buildFloor` twice gives deep-equal results (the old one did not: 4.2), and does not change its input or the models (freeze them in the test).
14. `heightAt` table of 2.12.

---

## 4. Traps

### 4.1 Easy to break

- **`Door.w` was half the width.** Named `half` now. The walking grid and the walls both use it.
- **`inRoom` with a negative pad cuts the corners** (`u + v >= ct + pad`, HL:149-155; `ct = cb = 0` for every room). The walking grid asks with -0.7 and -0.45 and depends on it: keep the formula word for word, drop only `ct`, `cb`.
- **A place's room is by name, not by id**: lessons, search and plates join the pieces of the Hall by `name`. `general-s` and `general` are one room to people.
- **Order of `rng()` calls and of the items is data** (2.4). Sorting or grouping the items changes who sits where on floor 2.
- **Bench or table is decided by `H < 18`.** An editor changing "Высота" of a bench to 18 makes it a table: its places go. Same as before.
- **Seats are matched to moved chairs by the 0.05 t threshold** against the standard items, ids included. If ids change, all places of moved chairs double.
- `noDraw` things still keep people out. `solid` and `drawn` are two questions: do not merge them. Chairs never block; glass doors (`passable`) never block; `code` (the gaming chair) never blocks.
- **Glass whose run is shorter than it is thick turns by 90 degrees**: item `f2-m23` leaves a run 12.769..12.8 m, and the old code made of it a pane *across* the line (x 12.784, y 7.65..7.75). Take the direction from the item, not from the run, and drop runs under 0.05 m.
- The lintel and the columns over inner walls have `z0 >= z1`: they exist only while the wall is up. The shader must collapse them (top = max(z0, top)), and a normal computed from such a degenerate box is garbage: set normals by the side, not from the triangle.
- Some claddings overlap the wall or each other by a few mm to 4 cm (Study Place's two claddings at the south-east corner 0.044 x 0.069 m, Ada's pilasters 0.26 x 0.02 m): their tops are then in one plane and flicker. Lift each cladding's top by 0.002 t over the wall's, pilasters by 0.004.
- `tall`, `raise` are set on boxes that lie on given lines *after* the walls are made. Do it on wall lines before the boxes are cut, else a change of the cutting breaks the stairs.
- The kitchen is a classroom, Study Place has a `reception` id, Work Space exists on both floors (`aquarium`, `staff`): never key by name across floors.
- Hopper's glass item removal (HOP in 2.10) also removes a glass the user draws there. Same as before.

### 4.2 Do not port

| old | why it was there | now |
|---|---|---|
| long boxes cut in pieces of 1.2 t, `cut` bits, `joins`, `linkWalls`, `fp`, `fpE`, `plane`, `bias` | the painter's order and hidden faces | depth buffer |
| order.js, projection.js, shapes.js, `views` | Path2D shapes per quarter turn | gone |
| tables' far / near laptops, `byDepth` | painter's order | gone |
| `chair` filter, sofa filter, `left/right/legLeft/legRight/legSpan` | tinting pictures, v1's sides | colours |
| `week-board`, `room.wall`, `rugs`, `nameAt`, `accent`, `accounts`, `order`, `tall`, `kind`, `tag`, `platform`, `ct`, `cb`, `hole`, `helperSpots`, `tables`, `rests`, `corridors`, `sockets`, `groups` | v1 | gone. `r.hole` is tested in 13 places and set nowhere |
| COLUMN2 fix of a 1.2 m deep column (F:63-77), `fixItems` and its tables | old saved items | gone: the standard column is 1.05 m, nothing is saved |
| the plan's ten steps on floor 2 (HF:1184-1205) | drawn before the real flight | dropped at once by the build anyway |
| `S2.blockers.push(...)` (F:1277) | - | **a bug**: the kept model grows by one blocker at each rebuild (6, 7, 8 ... **[run]**). Models are read-only |
| `flightOf(16.475, ...)` and `flightUp()` on every build (F:1354-1357) | - | make them once in extras |
| people, crowd inside buildFloor, `Math.random` | - | `sim`, seeded |
| the box over the north wall drawn from `WALL_H` in the item loop with mutation `o.noDraw = true` | order of steps | a pass that returns boxes |

### 4.3 Per frame

This area allocates nothing per frame if: the walls' height is in the shader; the lit laptops are a `Uint8Array` filled by the sim from `place.laptops` when somebody sits down or gets up (an event, not a scan each 110 ms), and only then `instanceMatrix.needsUpdate`; the padlocks turn in the vertex shader as the people do.
The old `laptops` Map with string keys `"i|j"` was read 9 times per person each 110 ms: gone, the places know their laptops at build time. (Precondition: a sitting person is exactly at the place's `i, j`. True for `sitAt`. People at tables of a model use the same `place.laptops`: the models' laptops must be in `FloorModel.laptops` too.)

---

## 5. Open questions

1. **Items inside a room with its own model vanish** (2.7 furniture rule): a plant put in Ada Lovelace is not shown. Recommended, as in 14-ui-wardrobe-editor.md: the rule applies only to the standard items (ids of `defaultItems(n)`) not moved from their place; anything added, copied or moved in stays, with its places. It changes nothing on the standard floors (all numbers of 2.9 hold). If refused: port the rule as it is.
2. **Furniture that was a picture** (sofa, armchair, bookshelf, boards, desks, plants ...). None is on the standard floors. Recommended: simple geometry in `office/models/simple.ts` from the table `PIECE` (W:73-94: height, colour, kind) with a few boxes more, the existing models where there is one (`cooler`, `plants`, chairs), `flip` turning it to look east. No pictures, no `needs`, `config/pieces.ts` shrinks to the robots and floor textures. Heights: armchair 0.45 (back 0.8), sofa 0.42 (0.8), bookshelf 1.9, sideboard 0.8, kitchen 0.9, fridge 1.8, cooler 1.15, whiteboard 1.6, backdrop 2.0, ring 1.5, coffee 0.4, round and desks 0.74, boss 0.76, plants 0.5 / 0.8 / 1.3 m.
3. **Wall decor** (window, pictures, notice, photos, screen, cards) was never drawn in v2. Recommended: keep the types (old exports stay valid), draw nothing, as before.
4. **The thin line round the walls' tops** (`rgba(80,90,110,.35)`). With real light the top (0.92) and the sides (0.67..0.86) differ enough. Recommended: leave it out, compare pictures; if missed, make it from the union of the walls' tops as lines in one draw call.
5. **Kitchen's caption is "Classroom"** and it takes part in lessons. It is the user's text: keep.
6. **Metres in WS2, WS2E, WS2W, CEO, ENTRANCE, tiles in the others.** Recommended: all models take and give tiles; the conversion happens inside the model.
7. **Two of the six walkers of floor 1 are never born** (they start in the closed room). Recommended: keep the plan as it is and let the closed room remove them, so that the numbers `student-82`, `student-83` and the counts stay.
8. **`flip` / `back` or a direction?** Recommended: keep the two flags in `Place`; every formula of the crowd and the people uses them, and a renaming there is where bugs come from.
