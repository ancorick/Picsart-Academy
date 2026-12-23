# 09. Furniture and room models, second half

Files covered: `plants, pod, proxima, reception, roof, shannon, shockley, sirius, sofa, stairs, studio, techsupport, turing, vase, windows, workrow, workspace2, workspace2e, workspace2w`, plus `life`, `extras` and the picture furniture.

References are to the OLD site, `frontend/v2/*.js`, unless a path says otherwise. The copies in `new/src/office/models/*.ts` are the same code moved down one line by `// @ts-nocheck` (`roof` and `life` are not shifted). `extras.ts` was cut out of `pictures.js:388-503`.

Units in this document are metres of the plan unless "tiles" is written. 1 m = `M` = `S` = 1.6 tiles. Colours are sRGB 0..255. Numbers marked (m) were measured by running the old builders headless in Node; the others were read from the code.

What is not repeated here: the long lists of boxes of each room. They are plain data (`B(x0, x1, y0, y1, z0, z1, rgb)`), to be carried over mechanically from the lines given in 2.3 with the table in 3.4. Everything else (formulas, order, hacks, meaning) is below.

Neighbouring specs own parts of what these models feed: `01-solids.md` the material, the shades, lines, glass, heights in the shader; `06-effects.md` the hop, sway, steam and glow; `10-floor-plan.md` how the floor uses a model. Where this file differed from them it has been brought into line; the one point where a decision here **requires a change there** is trap 11.

---

## 1. What it does (checklist)

General
- [ ] All furniture on the two default floors is drawn in code. No piece of furniture is a picture (m): neither floor has a `sprite` solid. See 2.6.
- [ ] A laptop on a class table is there only while somebody sits at that place (`lap` on its boxes, switched by `building.js` `laptopsInUse`). 113 such laptops on floor 1, 125 on floor 2, plan tables included (m).
- [ ] What hangs on a wall is seen only while that wall stands up to it: cut-away walls are 1.0 m high and rise to 2.4 m when they are at the back of the view.
- [ ] A lesson beginning makes the room's tables and chairs hop one after another; walls, linings and glass never hop (`lessonwave.js`: wave 650 ms, hop 400 ms, 0.28 m).
- [ ] Plants sway slightly, each in its own time. Steam comes and goes over the kettle and the coffee press. An open laptop's screen glows on the person sitting at it, on plan tables only.
- [ ] The furniture editor rebuilds a floor while the page runs; the rooms' own models do not change with it (made once per floor, `pictures.js:449`).

Floor 1
- [ ] Six windows on the north wall: black frames, grey blinds down, a light cassette on top (`windows.js:24`).
- [ ] Hall: the mustard S-shaped sofa in six modules with a planter along its back, people sitting on both sides (`sofa.js`).
- [ ] Hall: the felt pod in an L round a white column with a blue top; two white boards, marker slots, a recycling bin (`pod.js:128`, `:329`).
- [ ] Hall: the staircase along Ada Lovelace's east wall, with glass balustrade and black handrail, and under it the marble counter with an old CRT and two computer cases (`stairs.js:130`).
- [ ] Study Place: dark platform with a warm LED strip on its edge to the hall, anthracite cladding, the lit sign "Picsart Academy" on black mesh, an LED line under the ceiling, two wall lights with cones on the south wall (`reception.js`).
- [ ] Tech support corner: cream desk, wooden desk, rack of laptops, bookcase, two black poles, blue stripe, red plaque (`techsupport.js`).
- [ ] Аудитория Vardan Grigoryan: egg-crate foam, padded leather walls, the graffiti "ANYTHING TECH" / "EVERYTHING" / "EDUCATION" and the band "PICSART ACADEMY" with a red play button, two desks, gaming chair (`studio.js`).
- [ ] The two Staff Only rooms (storage, cleaning) are closed under a seamed metal roof with a brass padlock (`roof.js`, `shapes.js:585`, `floor.js:1554`).

Floor 2
- [ ] Claude Shannon (c2): portrait with the name running down beside it, a whiteboard of four panels, glass partition, 18 desks, 36 nesting chairs (about 20% black).
- [ ] Shockley (c5): painting of three men with signatures, 11 desks and a teacher's desk, 23 chairs.
- [ ] Turing (c4): portrait, the machine with its tape, a projector, a whiteboard wall with 140 smudges, 9 desks, chairs in black / orange / burgundy / grey.
- [ ] Proxima (m1): green walls, white column, green column, table for two, a bean bag printed with vintage labels, "PROXIMA" with a ring of dots on the glass.
- [ ] Sirius (m3): board wall with smudges, frosted south glass, "SIRIUS" and a door handle on the hallway glass, a table for six with black cantilever chairs.
- [ ] Work Space, west side: whiteboard wall with writing, green corner with counter and sink, white cabinet with bottles, coat stand, cooler with no bottle, snake plant (`workspace2.js`).
- [ ] Work Space, four rows of tables (x 7.05, 10.05, 13.13, 15.87), 24 monitors, towers, plants; lounge with a beige sofa, coffee table and two bean bags; along the east wall an oak bookcase, a long low shelf, a white cabinet and a white unit (`workspace2w.js`, `workspace2e.js`).
- [ ] Two windows (`windows.js:20`), a felt screen and a wooden coat rack at the column by the stairs, the glass of the landing.

Dead code, not to be ported: `vase.js` (no caller of `makeVase`; only a comment is left at `floor.js:1246`; `paint.js` and `shapes.js` still import its drawing half), `makeStairsDown` (`stairs.js:457`, no caller).

---

## 2. Data and formulas

### 2.1 Shared measures

| Name | Value | Where |
|---|---|---|
| wall, cut away | 1.0 m | `WALL_H` |
| wall at the back, storey | 2.4 m | `BACK_H`, `STOREY` |
| wall thickness | 0.22 tiles | `WALL_T` |
| top of what hangs on a wall | 2.38 m | every room file |
| lining thickness `L` | 0.015 m (studio 0.02) | room files |
| lining face from the room's line | 0.07 m; Proxima and Sirius north 0.05 m | `FACE` |
| "flat on the wall" threshold | 0.01 m; windows and the WS2 whiteboard 0.004 m | `decal(list, n, flat)` |
| layers on a wall | 0.001 skin, 0.0015-0.0025 picture, up to 0.016 | room files |

Random numbers. All files but one: `s = (s * 16807) % 2147483647; return s / 2147483647`. Tech support's bookcase: `s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296`, seed 20261126 (`techsupport.js:43`). **The order of calls is part of the data**: a loop rewritten in another order gives other books, leaves and smudges.

| Seed | What | Seed | What |
|---|---|---|---|
| `seed*7919+17` | leaves of a plant | 1948 | Shannon: which chairs are black (`< 0.2`) |
| 7031 | sofa's planter | 1912 | Turing: chair tints |
| 212 / 404 | Shannon floor / board smudges | 41 / 13 | Turing floor / smudges |
| 5 / 17 | Shockley floor / signatures | 77 | Proxima floor; Sirius smudges; WS2E stickers |
| 404 | Sirius floor | 31 | WS2 writing |
| 4242 | WS2E books | 4111 / 977 | marble / felt grain |

Wall height as the camera turns (`shapes.js:34`; n is the wall's outward normal, VC/VS cos/sin of the turn):

```
back = -(n0*VC - n1*VS + n0*VS + n1*VC)
k    = clamp(back / 0.7, 0, 1)
top  = 1.0 + 1.4 * k*k*(3 - 2k)      // metres; a corner of two walls: the higher of the two
```

How much a front shows (`shapes.js:46`): `k = clamp((nu + nv + 0.3) / 0.6, 0, 1); k*k*(3-2k)`, with (nu, nv) the facing turned as above. A wall-hung thing is dropped while `top < its own top - 0.01` (`shapes.js:736`, `:769`).

Old light, all in camera axes (it turns with the camera):

| What | Factor on the sRGB colour |
|---|---|
| mesh and wall-hung boxes | `0.55 + 0.55 * max(0, n·L)`, L = (0.45, -0.55, 1.0)/1.2263 in (u, v, z); tops × 0.98 |
| plain boxes (walls, linings, columns, poles) | sides `0.78 + 0.14*(nu*0.55 - nv*0.8)/|n|`, tops 1.04 (walls 0.92) |
| bean bag | `(0.58 + 0.5*lit)`, × 0.82 in the two lowest rings, × folds, rounded to twelfths |
| hall sofa | `(0.5 + 0.6*lit) * puff`, plus `34 * (1 - facing)^3` (velvet sheen) |
| felt pleats | the mesh formula with a tilted normal `ln = n ± 0.6 t`, plus +6 / -4 |

### 2.2 Shared pieces

**MacBook** (`laptop.js:21`, `macbook(B, cx, cy, z, lid, extra)`): 0.304 × 0.215, base 0.014, lid 0.205 high. 11 boxes: base [196,200,207]; five key rows [28,29,32] 1.2 mm; pad [176,180,187]; lid [204,208,214]; logo [238,239,242] on the back; bezel [14,14,16]; screen [62,92,132]. Callers in this half: Shannon 37, Shockley 23, Turing 19, Proxima 2, studio 1, workrow 12 (9 that come and go, 3 always open).

A laptop's record: `{ at, user, on }`, `user` = 0.6 tiles from `at` towards the sitter. Shannon's and Proxima's laptops face the south lid ("s") for a sitter in the north, Turing's "e" for a sitter in the west.

**Class tables**, four builders which differ by numbers only:

| Builder | Where | Size, height | Boxes |
|---|---|---|---|
| folding | `shannon.js:634`; the same turned 90° in `turing.js:375` | 1.4 × 0.4, h 0.73 | white top 3 cm, two legs on castors, knob, modesty panel z 0.26..h-0.06 |
| Z frame | `shannon.js:650` | 1.4 × 0.4, h 0.74 | top, feet, arms, uprights, slanted leg in 8 steps |
| square loops | `shockley.js:405`; `proxima.js:420`; `sirius.js:197` | 1.4 × 0.5; 1.02 × 0.5; 2.4 × 0.9; h 0.74 | top (Shockley: brown edge [118,70,42] under a 5 mm white top), two loops of 25 mm (Sirius 40 mm) tube |
| row table | `workrow.js:174` | two tops 0.535 deep, 1.95 long, h 0.75 | loops, rails, felt or framed screen between the tops |

**Row kit** (`workrow.js:30`). Everything is placed from a row's middle line: `put(cx, side, d0, d1, y0, y1, z0, z1, rgb)`, side -1 west, +1 east. Constants: `TOP 0.75`, `ROW_Y [2.1, 6.0]`, `MID 4.05`, `SEAT_Y [2.5875, 3.5625, 4.5375, 5.5125]`. Pieces and options:

| Piece | Options | Size |
|---|---|---|
| `monitor` | `v` on end, `w`, `h`, `screen`, `art [[u0,u1,v0,v1,rgb]]`, `lift`, `rise`, `stand`, `curve` | w 0.54 (0.31 on end), h = 0.6 w; panel 22 mm at d 0.115 |
| `keys` | `white`, `on` (a mat), `mouse` offset or false | 0.40 × 0.13 |
| `mat`, `shut`, `open(lift)`, `lap(z)`, `phones`, `thing`, `tower(glow, trooper)`, `bin`, `pedestal(side)` | | |
| `pot` | `tag`, `z`, plant `{kind, seed, size}` | soil 3 mm over the rim |
| `rowOf(cx, screen, places, extras)` | screen `{h, rgb, cap?}` or `{h, rgb, panels}` | two whole objects, one blocker 1.1 × 3.9 |

**Windows** (`windows.js:35`, `windowParts(at, a, b, d)`), 0..2.38 m, frame 0.05:
glass [150,176,190]; blind [172,174,178] from sill+0.17 to head-0.15; slats [188,190,194] 6 mm every 0.12 m; bottom bar [128,130,134]; cassette [214,216,220] 5 cm deep; frame [24,24,27] 4 cm deep; `n = max(1, round((b-a)/1.1))` panes. Spans: floor 1 `[1.2,4.6] [8.2,9.15] [9.5,11.6] [14.3,17.5] [20.3,23.6] [25.6,29.6]`, floor 2 `[7.65,12.53] [13.13,17.6]`, face y 0.11. Also called by Turing (x 0.30..3.74), Shannon (26.5..29.88) and Knuth. 154 and 54 boxes (m).

**Plants** (`plants.js`). `plantOnStand({x, y, h, w, p, ph, kind, seed, size, pot}, M)` gives the stand with its pot (boxes) and the plant; `foliage({x, y, z, r, kind, seed, size}, M)` a plant on a pot that belongs to a table. Leaves are 3D records, `leavesOf` `plants.js:77-268`, to be kept as written:

| kind | leaves | colours |
|---|---|---|
| zz | 8 stems, 128 glossy ovals | #1f4f2a #2f6b37 |
| pothos | 34 + 90 hearts, 10 vines | #2f6a2e #4d8c3a #79b356 |
| spider | 38 blades with a pale stripe | #4f8f3a #7fb85a, stripe #e8f0d0 |
| syngonium | 12 stems, 12 arrows with a vein | #5e9a48 #8cc06a, vein #d9ecc4 |
| snake | 22 swords with an edge | #2f5a2c #4a7a3a, edge #d8c44a |
| lily | 20 stems, 20 glossy leaves, 3 white flowers on stalks | #1f4f2c #2b6a37 #3b8044, flower #f1f0e6 |
| yucca | trunk 1.05·size high, 64 blades | #2a5631 #3b7340 #5a9152, trunk #7a6a52 |
| dracaena | trunk 0.85·size high, 40 blades | #2c5a32 #3f7a3f #6aa05a, trunk #6b5a44 |

Where (m): floor 1, all in the CEO's corner (`ceo.js`): zz, spider ×3, syngonium ×2, pothos ×2, dracaena; about 610 leaves. Floor 2: snake (5.85, 5.72); lily (15.55, 1.80), (17.5, 0.31), (17.5, 2.56); yucca (13.36, 0.38); pothos (17.5, 1.86); syngonium (17.5, 3.10); on the west tables pothos ×3, snake, syngonium, zz.

A leaf's outline on the screen (old camera pixels, `plants.js:346-415`; b base, t tip, n across it):
- oval: two quadratic curves base→tip with the control point at 45% of the length, `±W` across; `W = w·1.6·30·0.5`; heart × 1.25, arrow × 1.1. The half width reaches W/2.
- sword: a kite, W/2 at the base, W at 33%, a point at the tip, an edge stroke 0.28 W.
- blade and stem: strokes `w·1.6·30` px wide (blade: quadratic curve through `mid`), the stripe 0.35 of it.
- gloss or vein: a line from the base to 85% of the length, 0.18 of the width; gloss is white at 0.28.

In world terms (30 px is a projected pixel, a tile is 42.43 px in the ground plane): **the full width of an oval is 0.354·w, of a stroke 0.707·w**, of a sword 0.707·w.

Sway (`life.js:13`), t in seconds:
```
p = 1.7*seed;  s = 0.028*sin(1.25t + p) + 0.01*sin(2.9t + 2.3p)
screen x += s * (screen height over the pot's rim), 0 below the rim
```

**Steam** (`life.js:24`), called by the kitchen at (x0+0.28, 4.95) and (x0+0.26, 3.96), seeds 1 and 2. H = 0.42 m, w = 0.22·H, four puffs:
```
on = clamp(2*sin(0.13t + 2.4*seed) + 1.3, 0, 1)
p  = fract(0.3t + k/4 + 0.13*seed)
alpha = 0.6*on*sin(PI*p);  radius = w*(0.3 + 0.7p)
x = w*p*sin(1.7t + 2.1k + seed);  height = H*p
```
White disc, rim #8f9bb0 at 0.45 of the alpha, 0.12 w wide.

**Laptop glow** (`life.js:79`): rgba(170,210,255,a) over the screen, `ph = (at0*7.1 + at1*3.7) % 6.28` (tiles), `a = 0.4 + 0.12 sin(1.7t + ph)`, + 0.25 while `sin(0.9t + 3ph) > 0.985`. Only for laptops of plan tables (`tables.js`), only for the one the person sits at.

**Felt grain** (`paint.js:470`): 96 × 96 canvas, 1400 dots, seed 977, black 0.05..0.13 or white 0.04..0.11, one device pixel per dot at any zoom. **Marble** (`stairs.js:660`): 160 × 160, #cfd0ce, seed 4111, 70 clouds, 9 veins, 500 specks, drawn at 0.3, so it repeats every 48 camera px = 1.13 tiles.

### 2.3 The files one by one

"Boxes" are the furniture's boxes without laptops, "wall" the boxes on walls without the old height bands, "pic" those that are pixels of a picture (all m). Triangles are after leaving out faces covered by a neighbour. "Blockers" are the footprints people walk round.

| File, export | Room | Returns | Boxes / tris | Wall (pic) |
|---|---|---|---|---|
| `shannon.js:400` `makeShannon(M)` | floor 2, c2 and the hallway's end: x 24.9..30.7, y 0..8.93 | solids, flats, blockers, chairs, teacherSeat, rects, glassLine | 329 / 3010 | 1794 (1498) |
| `shockley.js:237` `makeShockley(M)` | floor 2, c5: 0..4.45, 9.24..18.09 | solids, flats, blockers, chairs, desks, teacherSeat, area | 131 / 1140 | 2348 (2276) |
| `turing.js:207` `makeTuring(M)` | floor 2, c4: 0..5.52, 0..6.13 | solids, flats, blockers, chairs, area | 146 / 1300 | 1474 (1274) |
| `proxima.js:258` `makeProxima(M)` | floor 2, m1: 4.45..7.4, 7.7..11.1 | solids, flats, blockers, chairs, desks, marks, area, glassLine | 17 / 146 + bag 2688 | 8 |
| `sirius.js:50` `makeSirius(M)` | floor 2, m3: 12.7..16.85, 7.7..11.1 | solids, flats, blockers, chairs, places, marks, area, glassLine, wallFace | 10 / 82 | 42 |
| `studio.js:76` `makeStudio(M)` | floor 1, studio: 0..3.37, 6.65..10.1 | solids, flats, blockers, chairs, gamingChair, desks, stands, area | 105 / 974 | 793 |
| `techsupport.js:48` `makeTechSupport(M, {E=24.92, N=0.07})` | floor 1, General by the kitchen's west wall | pieces, boxes, chair, blockers, area | 463 / 4396 | plaque 4 |
| `workspace2.js:29` | floor 2, Work Space west and north-west | pier, pierColour, solids, blockers, cooler, table, area, corner | 45 / 350 | 49 |
| `workspace2e.js:68` | floor 2, Work Space east: 12.2..17.75, 0.15..6.1 | solids, blockers, area, shift, noChair, moved, spots | 624 / 5716 + 2 bags | stickers on felt |
| `workspace2w.js:24` | floor 2: 6.32..11.2, 1.45..6.1 | solids, blockers, area | 220 / 1976 | 0 |
| `windows.js:58` `makeWindows(M, spans, face)` | both floors, north wall | one decal per window | 0 | 154; 54 |
| `pod.js:128` `makePod`, `:329` `makeBin` | floor 1, hall | pieces, column, bin, blockers, area; piece, blockers | 142 polygons / 319 | 0 |
| `pod.js:379` `makeScreen` | floor 2, column by the stairs: x 17.9..19.0, y 7.72..8.1, board "n" | piece, blockers | 55 polygons / 130 | 0 |
| `stairs.js:130` `makeStairs` | floor 1, hall | pieces, flight, blockers, area | 179 polygons / 358 | 0 |
| `sofa.js:125` `makeSofa(31.6, 25.0, M, 0.35)` (tiles) | floor 1, hall | pieces, blockers, box, seat(f, side, d) | 4134 quads / 8268 + 775 leaves | 0 |
| `reception.js:31` | floor 1, Study Place | cladding, endCladding, sign, end, platform, strip | painted | 2 walls |
| `roof.js:21` `roofParts` | floor 1, storage and cleaning | paths | painted | - |

Whole floors, everything together (m): floor 1 6155 boxes, 56 700 triangles of furniture plus 10 300 on walls (3120 boxes) and the sofa; floor 2 5881 boxes, 53 500 triangles plus 17 300 on walls (8171 boxes) and four bean bags. The bands add 0.4k and 0.5k wall boxes and split Ada Lovelace's walls into 19 more objects. 182 and 264 different colours.

Line map of the room files (copy the numbers from here):

| File | Floor | Linings | Walls | Furniture |
|---|---|---|---|---|
| shannon | 466-492 | 494-504 | N 507, W 526, E (portrait) 537, S (board) 568, glass 607 | desks 676, teacher 689 |
| turing | 273-290 | 292-299 | W 302, N 321, E 339, S 360 | desks 399, teacher and bin 415 |
| shockley | 305-322 | 324-331 | N (painting) 334, W and E 363, S 388 | desks 421, teacher and bin 440 |
| proxima | 310-327 | 329-352 | 354-380, glass 383, mark 399 | table 420, bag 452 |
| sirius | 102-119 | 121 | W 125, glass 161, mark 185 | table 197 |
| studio | 136-139 | 141-147 | foam 150, padded 157, sockets 198, graffiti 206 | long desk 305, standing desk 348, shelf 391, chairs 417, bin 429 |
| techsupport | - | stripe 306 | plaque 274 | cream desk 84, wood desk 126, rack 178, bookcase 208, poles 292 |
| workspace2 | - | pier `floor.js:1273-1276` | whiteboard 56, green bay 101 | counter 110, cabinet 128, coat stand 171, cooler 187, plant 190 |
| workspace2e | - | - | - | rows 106 and 230, pedestals 313, lounge 349, bags 410, books 438-470, bookcase 471, low shelf 516, cabinet 595, unit 621 |
| workspace2w | - | - | - | rows 31 and 157, pedestal 145 |

Floors of these rooms are flats: a base (#57514d, Sirius #55504c, studio #c9c6c0), tiles 0.6 m with 1.2 cm seams (#48433f, #46413e, #b4b1ab), and in 45% of tiles a mottle patch from the seeded random. 62-85 flats a room.

Special numbers worth having outside the code:

- **Shannon**: the portrait 1.24 × 1.30 m from cells of 0.014 (89 × 93), left edge y 2.2, bottom z 0.92, on the east wall. Name letters of 7 × 7.5 mm cells, [58,54,54], one layer further out (`NAME`, `shannon.js:388`). Glass partition at x `GX` with posts, frosted bands 0.3..1.28, 1.28..1.42, 1.42..1.72, the door frosted 0.05..2.32, "SHANNON" q 0.02 and "CLAUDE" q 0.008 [196,206,206].
- **Shockley**: the painting 2.6 × 1.3 m from cells of 0.02 (130 × 65), x from 0.62, bottom 1.0, on the north wall. Three signatures of 11 strokes each, [60,56,54].
- **Turing**: portrait 56 × 56 cells of 0.02 at y 3.75 running north, z 1.06; the machine 55 × 38 cells of 0.012 at y 4.75, z 1.5; west wall. Projector body 0.34 × 0.30 × 0.13 at y 2.12, z 2.14..2.27, 0.24..0.54 out of the wall. Chair tints `[black, black, black, (226,112,36), (112,30,40), (126,128,134)]` drawn with `rnd()` in table order.
- **Studio**: foam bumps 10 × 8 cm, 1.8 cm out, every 0.2 m along and 0.16 up, every other row shifted 0.1 (`:129`). Leather seams every 0.4 along and 0.42 up. Graffiti cell 0.031, lines start at x 2.98 and run west; top row (255,196,92), middle (247,160,36), bottom (222,118,18) on (22,20,20); each letter is shifted by the `bump` table.
- **Tech support**: rack 1.45 m long, 1.92 high, shelves at 0.30, 0.73, 1.16, 1.59, a laptop every 46 mm; bookcase 1.65 × 0.5 × 2.2.

**Bean bag** (`proxima.js:117-256`): `beanBag(cx, cy, M, print = label, rot = 0)`. 56 around, 24 up, height H = 0.86, lean (0.09, 0.075), front angle F = atan2(-0.6, -0.8):
```
r(t) = t < 0.14 ? 0.31 + t/0.14*0.07 : 0.38*sqrt(1 - ((t-0.14)/0.86)^2) * (1 - 0.22t)
f    = max(0, cos(th - F - rot));  r *= 1 - 0.2*exp(-((t-0.55)/0.2)^2) * f^2
x = cx + lean.x*t^1.5 + cos(th)*r;  y = cy + lean.y*t^1.5 + 0.95*sin(th)*r;  z = t*H*(1 - 0.1*f*t)
```
lean is turned by rot. A quad (k, j) has the colour `print((k+0.5)/56, (j+0.5)/24*H*1.15)`; it is darkened × 0.82 for j < 2 and, above t 0.7, by `1 - 0.6*(t-0.7)*|sin(7*PI*k/56)|`. A red knot on top: two flat ellipses #a8352c and #c4473c, r 3.5 cm, 3 cm over the top. Bags: Proxima (6.95, 10.64) `label` rot 0; Work Space (16.15, 0.60) `popArt` and (16.96, 0.64) `label`, both rot -2.27; Darth Vader's `iceCream`.

**Hall sofa** (`sofa.js`): the middle line from 11 traced points × 0.004 m (`:13`), x squeezed by 0.35, Catmull-Rom, a point every 0.045 m, then averaged over 7 neighbours until the tightest bend is ≥ 0.792 m (≤ 80 passes). Length 3.484 m, 114 slices with nine cap slices at each end (width cos, offset sin of k/9·90°). Section `PROFILE` `:36`, mirrored: half width 0.72, seat top 0.41-0.428, back top 0.80, lip 0.812, soil 0.77. Joints at sixths: a groove 24 mm wide in [120,72,14]. `puff = 1 - 0.08*cos²(6*PI*s/L)`. Colours: velvet [221,145,38], plinth [70,44,14], lip [28,30,33], soil [46,36,30]. On the inside of a tight bend the section is squeezed (`:375-383`). Planter: 54 plants (37 spiky, 7 dusty, 10 moss), 775 leaves, seed 7031. Place on the floor 18.80..20.70 × 13.27..17.98. `seat(f, side, d)`: `f` along 0..1, `side` ±1, `d` metres from the middle; the floor puts sitters at f = 0.08 + 0.105k on both sides, d 0.5, and one resident at `seat(0.55, -1, 1.3)` (`floor.js:1443-1470`).

**Staircase** (`stairs.js:130`), called through `flightOf(x0, x1, top)` (`pictures.js:526`): run 14·5.3/18 = 4.122, rise 2.4, 14 steps, fit 0.778. Nosing height `H(j) = rise*(bottom-j)/(bottom-top)`; waist 0.32 under it; stringer 4 cm thick from -0.38 to +0.10; glass to +0.95; handrail 5 cm. Counter: front 0.82 from the wall, 4.5 cm, 1.05 high, 2.0·fit long plus a slant 0.9·fit; cap 3.5 cm; work top 0.72-0.75 with a CRT, a cream case and a black case; column 14 cm at the top. On floor 1 it stands at x 16.475..17.575, top y 12.25.

**Pod** (`pod.js:128`): outline of nine points in the column's own frame (`:145-155`), 0.38 thick, 1.9 high from z 0.1; column 1.0 × 0.7 at tiles (30.24, 15.44). Pleats 0.12 m, every other fold 14 mm in, a line on each fold (valley [26,26,29] 14 mm wide, ridge [104,104,108] 8 mm). Boards 0.86 (screen 0.84) × 1.58 m, corners 9 cm in 4 steps, 4.5 cm out. The column is the caller's: #f3f0e9 to 1.95 m, #5aa8ea to 2.4 m, constant height (`floor.js:1340`).

**Reception** (`reception.js`; the 0.07 and 0.075 there are tiles):
- floor: platform rgba(22,23,26,.86); strip lines 0.32, 0.12 and 0.03 tiles wide, rgba(255,226,170,.16), (255,236,196,.35), (255,250,236,.95).
- east wall: LED line at z 2.40, widths 12 / 5 / 1.5 cm, rgba(255,236,200,.18), (255,244,222,.45), (255,252,242,1); panel #18191b from 0.05 m to len-0.05, z 1.24..2.26, white mesh 0.05 every 4 cm.
- text **Picsart Academy**, `600 100px "Segoe UI", Inter, system-ui, sans-serif`, 0.85 m, letter by letter, `gap = min(0.3*total/15, max(0, (room - total)/14))`, centred. Strokes 26 rgba(170,220,255,.12), 12 rgba(200,235,255,.25), fill #f4fbff.
- south wall: two lights at len/2 ± 0.5 m, z 1.6, body #1b1c1f 9 × 12 cm, cones 0.75 m up and down, half width 4 cm to 30 cm, rgba(255,228,180,.55) to 0; the same LED line, turning down the corner to the floor.
- both fade by the wall's frontness. The cladding boxes #3a3b3f with grain rise with the walls (`floor.js:1251-1255`).
- `restyle(objects)` (`:17`) recolours the room's tables: H < 20 bench #c27430, else top #36383c, legs #141518; pieces with no legs become fronts #b4652a, H 21.

**Roof** (`roof.js`): lid #99a2b1 (box at wall height 1.0, set in by half a wall), field #6f7989, rim min(0.16 m, w/6, d/6); seams across the shorter side, `n = max(2, round(len/0.62))`, 4 cm wide, light rgba(255,255,255,.34), and 4.5 cm further dark rgba(22,30,48,.3); outline .35, 3.2 cm. Padlock (`shapes.js:585-688`): flat to the screen, width `min(size*0.26, 2.3)*30` px with size = the room's smaller side in tiles, so 0.707·that in tiles on the ground.

### 2.4 Who calls them

`extrasOf(n, L)` (`pictures.js:449`) makes each model once per floor:

| Key | Call | Put into the floor (`floor.js`) | Key | Call | Put |
|---|---|---|---|---|---|
| WINDOWS | `makeWindows(M)` / `(M, WINDOWS2)` | 1288 | SHOCK | `makeShockley` | 469, 1531 |
| REC | `Reception.reception(room)` | 135, 1249-1256 | TURING | `makeTuring` | 458, 1535 |
| POD, BIN | `makePod({})`, `makeBin(POD.bin)` | 153, 1338-1348 | PROX | `makeProxima` | 439, 1539 |
| STAIRS | `makeStairs({})` | 168, 1353-1363 | SIRIUS | `makeSirius` | 407, 1527 |
| TECH | `makeTechSupport` | 169, 1481-1496 | SHANNON | `makeShannon` | 300, 1518 |
| STUDIO | `makeStudio` | 226, 1502 | WS2 / WS2E / WS2W | | 1262-1283 / 516, 1285 / 516, 1286 |
| SOFA | `makeSofa(31.6, 25.0, M, 0.35)` | 1442-1471 | STAIRS2, SCREEN, RACK | | 320, 1525 / 1473 |

What the floor does with a model besides adding its solids: removes the plan's furniture inside `area` (not walls, glass or `noDraw`), adds `blockers` as unseen objects, adds `chairs`, moves the room's seats onto `desks`/`places`, removes standing spots under it. WS2E also moves the east row (`shift`), drops three chairs (`noChair`), moves one (`moved`) and adds two spots. These rules belong to the floor-builder spec; a model here only returns data.

### 2.5 What depends on the camera's turn today

Only drawing hacks: wall heights and what hangs on walls, light in camera axes, leaves drawn as screen outlines, the padlock flat to the screen, the laptop's front/back roles, felt grain in screen pixels, the reception's fade. The geometry of every model is constant.

### 2.6 Picture furniture

On the default floors **no furniture is drawn from a picture** (m). Pictures in use: the ground textures `tex-floor-oak` and `tex-kitchen-tile` (`view.js:140`; ground area) and the people. The plan still contains picture pieces; every one is replaced by code or removed with its room (the storage's and the cleaning room's under their roofs). Seven pictures are downloaded for nothing, because the plan's piece is removed only after `load()`: floor 1 whiteboard, ceo-desk, plant-tall, plant-medium, plant-small (`floor.js:1295`, `:1316`), floor 2 sideboard and bookshelf (`:1268`).

A picture appears only when the user adds a piece in the furniture editor (`ITEM_TYPES`, `frontend/house-floor.js:156`; branches `floor.js:1097-1118`). Heights from `walls.js` `PIECE`; the picture is stretched to (L + D)·30 px wide and stands on the footprint's lowest corner; it never turns, only flips.

| Editor item (Russian name) | L × D, height | Today | Recommended in 3D |
|---|---|---|---|
| `chair` Стул | 0.38², 0.45/0.95 | already code (`chair.js`) | the chair instance |
| `cooler` Кулер | 0.45², 1.15 | code in floor 1's general rooms, else a picture | cooler model everywhere |
| `desk`, `desk-front` Рабочий стол | 1.1 × 0.75, 0.74 | picture | kit: loop table + `monitor` + `keys` |
| `boss` Стол руководителя | 2.0 × 1.0, 0.76 | picture | kit: wide wooden desk, two monitors |
| `pod` Рабочий блок на двоих | 1.75 × 0.9, 0.74 | picture | two row tables with the felt screen |
| `round` Круглый стол | 1.3², 0.74 | picture | cylinder top 3 cm, round leg |
| `coffee` Журнальный столик | 1.0 × 0.55, 0.40 | picture | WS2E's coffee table, bare |
| `sofa` Диван | 2.2 × 0.8, 0.42/0.80 | picture, orange filter | WS2E's sofa by size, orange |
| `armchair` Кресло | 0.65², 0.45/0.80 | picture; green when `color` | the same sofa, one seat |
| `bookshelf` Книжный шкаф | 0.55 × 1.4, 1.9 | picture | WS2E's oak bookcase by size |
| `sideboard` Комод | 1.0 × 0.5, 0.80 | picture | the pedestal, wider |
| `kitchen` Кухонный блок | 2.2 × 0.7, 0.90 | picture | WS2's counter by length |
| `fridge` Холодильник | 0.62², 1.8 | picture | 6 boxes |
| `board` Доска на подставке | 0.5 × 1.4, 1.6 | picture | `hangBoard` on a stand |
| `backdrop` Фотофон | 1.4 × 1.2, 2.0 | picture | two poles and a curved paper sheet #f4a6c6 |
| `ring` Кольцевая лампа | 0.5², 1.5 | picture | a glowing ring, a pole, a tripod |
| `plant-s`, `plant-m`, `plant-t` | 0.40 / 0.50 / 0.55², 0.5 / 0.8 / 1.3 | picture | spider, zz, dracaena from `plants.js` |
| `rug` Круглый ковёр | 2.8² | picture on the floor | flat disc, rings painted in code |
| `mat` Коврик | 0.75² | picture on the floor | flat rounded square |
| Окно, Картины, Доска объявлений, Фотостена, Настенный экран, Стенд с карточками | wall decor | **never drawn in v2** (`floor.js:1099`) | keep the names; see question 6 |

The pictures are drawn from a fixed angle, so an upright quad would be wrong from three of the four sides and has baked light. Rebuild in code: about 14 small builders, most of them the kit's own pieces.

---

## 3. In the new architecture

### 3.1 Modules

```
src/office/build/types.ts      parts, ModelData (pure types)
src/office/build/builder.ts    ModelBuilder: collects parts, metres in, no three.js
src/office/build/kit.ts        tables, monitors, keyboards, bins, pots, books, windows, pictures, wall frames
src/office/build/surfaces.ts   sofa sweep, bean bag, pleated felt, rounded board, stair flight (points + normals + colours)
src/office/build/foliage.ts    leavesOf (as written), leaf records
src/office/build/random.ts     lehmer(seed), lcg(seed)
src/office/build/compile.ts    ModelData[] -> FloorBuffers (typed arrays), testable without a browser
src/office/models/*.ts         one function per room, () => ModelData, no M argument
src/office/models/furniture.ts builders for the editor's items (table in 2.6)
src/scene/furniture/FloorFurniture.tsx   the meshes of one floor
src/scene/furniture/materials.ts, looks.glsl.ts, leaves.glsl.ts, steam.glsl.ts
src/scene/furniture/wallArt.ts, sign.ts  the small textures
```

Units: a world unit is a **tile**, as in all the other specs. The builder takes metres (the numbers of the old files) and `build()` gives tiles, so nobody outside `office/build` ever sees a model in metres (today `WS2`, `WS2E`, `WS2W` leak metres and the rest tiles). Axes: plan (x, y) → (x, z), height → y; normal (nx, ny) → (nx, 0, ny).

### 3.2 Types

```ts
export type Rgb = readonly [number, number, number];            // sRGB 0..255
export type Side = "w" | "e" | "n" | "s";                       // outward normal (-1,0) (1,0) (0,-1) (0,1): shader index 0..3
export type Look = "thing" | "plain" | "felt" | "marble" | "velvet" | "bag";   // the shade model and the surface
export type Role = "front" | "back";

export interface Tag {
  look?: Look;            // default "thing"
  edge?: Rgb;             // a thin line round the box (table tops)
  wall?: Side;            // belongs to that wall: cut at the wall's height now
  wall2?: Side;           // a corner: the higher of the two
  still?: true;           // never hops (walls, linings, poles)
}
export interface BoxPart extends Tag { k: "box"; x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; c: Rgb }
/** a polygon in one plane pushed along the third axis; counter-clockwise seen from the end it grows to */
export interface ExtrudePart extends Tag { k: "extrude"; plane: "xy" | "yz" | "xz"; poly: readonly (readonly [number, number])[]; from: number; to: number; c: Rgb; smoothSides?: boolean }
export interface FacePart extends Tag { k: "face"; pts: readonly (readonly [number, number, number])[]; n: readonly [number, number, number]; c: Rgb }
export interface CylinderPart extends Tag { k: "cylinder"; x: number; y: number; z0: number; z1: number; r0: number; r1: number; seg?: number; c: Rgb }
export interface SpherePart extends Tag { k: "sphere"; x: number; y: number; z: number; r: number; c: Rgb }
export interface RoundedBoxPart extends Omit<BoxPart, "k"> { k: "roundedBox"; r: number }     // the editor's sofa and fridge only
/** a grid of points with a colour per cell, smooth normals: the sofa, a bean bag */
export interface SurfacePart extends Tag { k: "surface"; cols: number; rows: number; pos: Float32Array; closed?: boolean; cell: (col: number, row: number) => Rgb | null }
/** a picture on a wall: cells, null where the wall shows */
export interface ArtPart { k: "art"; id: string; wall: Side; cols: number; rows: number; cell: number; at: readonly [number, number, number]; along: readonly [number, number]; colour: (u: number, v: number) => Rgb | null; out: number }
export interface GlowPart { k: "glow"; quad: readonly [number, number, number][]; c: Rgb; a: readonly [number, number, number, number]; wall?: Side }
export interface PanePart { k: "pane"; /* as glass.js's pane(), metres; models-a */ }
export interface LeafPart { k: "leaf"; shape: "oval" | "heart" | "arrow" | "blade" | "sword" | "stem"; base: P3; mid?: P3; tip: P3; w: number; c: Rgb; line?: Rgb; gloss?: true; seed: number; rim: number }
export interface SteamPart { k: "steam"; at: P3; h: number; seed: number }
export interface TextArt { k: "text"; id: "sign"; wall: Side; at: P3; w: number; h: number }  // painted once on a canvas in scene/

/** a laptop: there only while someone sits at it */
export interface Lap { id: number; at: P2; z: number; lid: Side; user: P2; glow: boolean }
export interface Place { x: number; y: number; face: Side; kind: "desk" | "stand"; teacher?: true; bag?: true; sofa?: true }
export interface ModelObject { pivot: P2; hop: boolean; parts: Part[]; laps: Lap[] }           // one table with what stands on it
export interface ModelData {
  readonly key: string; readonly floor: 1 | 2;
  readonly objects: readonly ModelObject[];
  readonly flats: readonly { x0: number; y0: number; x1: number; y1: number; c: Rgb; a?: number }[];
  readonly chairs: readonly ChairAt[];                     // models-a: kind, tint, direction
  readonly places: readonly Place[];
  readonly blockers: readonly Rect[];
  readonly marks?: readonly GlassMark[];                   // names and handles on the plan's glass
  readonly area?: Rect;                                    // the plan's furniture in it goes
  readonly glassLines?: readonly Rect[];
}
```

```ts
export class ModelBuilder {
  constructor(key: string, floor: 1 | 2);
  /** starts a new whole object: hops as one, pivot in its middle unless given */
  object(opts?: { hop?: boolean; pivot?: P2 }): this;
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: Rgb, tag?: Tag): this;   // the old B: same order
  extrude(p: Omit<ExtrudePart, "k">): this;
  face(pts: P3[], n: P3, c: Rgb, tag?: Tag): this;
  cylinder(p: Omit<CylinderPart, "k">): this;
  surface(p: Omit<SurfacePart, "k">): this;
  roundedBox(p: Omit<RoundedBoxPart, "k">): this;
  /** the wall's own frame: u along it, z up, d out of its face into the room (the rooms' local `at`) */
  wall(side: Side, faceAt: number): WallFrame;
  leaf(l: Omit<LeafPart, "k">): this;
  plant(p: PlantSpec): this;                              // plantOnStand; a pot of a table: foliage: true
  glow(p: Omit<GlowPart, "k">): this;
  steam(p: Omit<SteamPart, "k">): this;
  laptop(x: number, y: number, z: number, lid: Side, o?: { always?: boolean; glow?: boolean }): Lap | null;
  block(x0: number, x1: number, y0: number, y1: number): this;
  place(p: Place): this;
  chair(c: ChairAt): this;
  build(): ModelData;                                     // frozen
}
export interface WallFrame {
  at(u0: number, u1: number, z0: number, z1: number, d0: number, d1: number, c: Rgb): WallFrame;
  lining(u0: number, u1: number, c: Rgb, thick?: number): WallFrame;       // a box to 2.4 m, cut by the wall's height
  art(id: string, u: number, z: number, cell: number, cols: number, rows: number, colour: ArtPart["colour"], flip?: boolean): WallFrame;
  window(a: number, b: number, d?: number): WallFrame;                     // windowParts
}
```

`look` gives the material's shade model of `01-solids.md` 2.3: "thing" 1 (furniture and what hangs on walls), "plain" 0 (linings, columns, poles, all that went through `box()`), "bag" 3, "velvet" 4 (with `puff` per cell), felt pleats 5 (their tilted normal baked in); "felt" and "marble" add the grain and the pattern to 1.

`kit.ts` exports what the rooms share: `foldingTable`, `zTable`, `loopTable`, `rowTable`, `monitor`, `keyboard`, `macShut`, `tower`, `bin`, `pedestal`, `pot`, `books`, `pile`, `feltPleats`, `hangBoard`, `tileFloor(rect, seed, colours)`, each taking the builder first: `foldingTable(b, { x, y, w: 1.4, d: 0.4, h: 0.73, along: "x" })`. Repeated colours get names in one table (`STEEL [26,26,29]`, `ALU [196,200,207]`, `CAB [240,240,237]`, `SKIRT [96,94,92]`, ...).

### 3.3 Compile and draw

`compile(models: ModelData[], opts): FloorBuffers` is pure and gives typed arrays. A merged vertex: position 3 × f32, normal 3 × i8, wall index i8 (-1 none, 0-3, 4+ corner pairs), colour 4 × u8, look 4 × u8, the object's number (`aThing` / `sid`) u16, and the box's own foot 1 × f32 for wall parts. About 32 bytes; both floors under 10 MB. The object's pivot, hop flag, sway seed and rim go once into the things' texture (`06-effects.md` 3.4) from `ModelObject`.

Meshes per floor, layer `scene`:

| Mesh | Contents | Calls |
|---|---|---|
| Furniture | all boxes, extrusions, faces, surfaces (sofa, bags) merged; Lambert, vertex colours, look by attribute; casts shadow (only the ground receives, `01-solids.md` 3.4) | 1 |
| WallThings | linings, windows, sockets, smudges, foam, graffiti, linings' columns: the same shader with the wall cut | 1 |
| WallArt | the pictures as quads with one atlas: Shannon 89 × 93, Shockley 130 × 65, Turing 56 × 56 and 55 × 38, plus models-a's; `NearestFilter` near, mipmaps far, 2 px padding | 1 |
| Laptops | `InstancedMesh` of the MacBook, capacity = laps + always-open ones; `count` = those lit now | 1 |
| Leaves | instanced strips, one shader for all shapes | 1 |
| Glow | reception LED lines and cones, platform strip, cone gradients; `depthWrite: false`, bloom source | 1 |
| Sign | the "Picsart Academy" panel: one quad, canvas 4096 × 512 (size worked out in `01-solids.md` 3.6), emissive | 1, floor 1 |
| Edges | 157 table tops (73 + 84) with a 1 px line round them: into the lines mesh of `01-solids.md` | 0 more |
| Padlocks | 2 camera-facing quads, canvas 512 × 512 painted once with the old drawing | 1, floor 1 |
| Steam | 8 camera-facing discs | 1, floor 1 |

Glass and the stairs' balustrade go with the panes of models-a. This half adds 8-10 calls per floor.

**Instanced or merged.** Instance only what comes and goes or has thousands of copies: MacBooks (238 places, about 95 triangles each), leaves (about 2 400 with the sofa's), steam, and chairs (models-a). Merge everything else per floor, tables included: they never change, and the hop is done in the vertex shader (below), so instancing would save memory only, about 0.3 MB.

Vertex shader of the merged meshes:

```glsl
// the wall's height now: uWallTop[4], recomputed on the CPU from the four normals when the camera turns
float top = aWall < 0.0 ? 1e3 : uWallTop[int(aWall)];
if (aFoot >= top - 0.006) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }  // wholly above it: gone
p.y = min(p.y, top);
// the hop of a lesson beginning and the first moments' growth: the object's record, never for still parts
p = thingAt(p);
```

The foot test matters: without it every box above a sunk wall is flattened into a ledge along the wall's top. WallArt and Sign cannot be cut by moving vertices (the picture would be squeezed); they `discard` fragments above `uWallTop`. A lining is a box to 2.4 m with a wall index, so linings, windows and pictures need no bands and no separate rule.

`thingAt` is the chunk of `06-effects.md` 3.4. Which object hops is by its pivot: inside one of the room's rectangles by more than 0.25 tiles, delayed by `650 ms * (along - lo)/len` along the room's longer side (`lessonwave.js:63`).

Leaves: a strip of 7 points, `aAlong` 0..1, `aSide` ±1; instance: base, mid, tip, half width, shape, colour, line colour, phase, rim. The strip is turned to the camera about its own axis, which is what the old outlines did:
```glsl
vec3 c = blade ? bezier(base, mid, tip, t) : mix(base, tip, t);
vec3 across = normalize(cross(tangent, uView)) * halfWidth(shape, t);   // widths from 2.2
c += uCameraRight * (sway(phase, uTime) * max(0.0, c.y - rim) * 0.566);  // 24/42.43, c.y before the root's 0.6532 (after it: 0.866)
```
The gloss, vein, stripe or yellow edge is drawn in the fragment shader from `aSide` and `t`. Leaves cast no shadow; the pot does.

Laptops: when the set of lit laps changes, write their matrices in a preallocated array, set `count`, `needsUpdate`. The glow is an instance attribute and the emissive of the screen's own fragments; `ph` from `Lap.at`.

If one mesh per kind for the whole floor is preferred (furniture, walls, panes in the groups `still`, `walls`, `hung`, `glass` of `01-solids.md`), these parts go into those groups as they are; the split above is by what the parts need, not by who owns the mesh.

React: `<FloorFurniture floor={1} data={buffers} />` builds geometries in `useMemo([buffers])`, disposes them in the effect's cleanup. The editor changes only the plan's and the editor's models: keep room models and editor models in two merged meshes, so an edit rebuilds the small one only.

### 3.4 Old call to new call

| Old | New |
|---|---|
| `B(x0,x1,y0,y1,z0,z1,rgb,{edge})` | `b.box(…same…, rgb, { edge })` |
| `solids.push(whole({laps}))` | nothing, or `b.object()` before the next table |
| `box(…, 0, 1, "#hex", {wall:true, n})` | `b.wall(side, face).lining(u0, u1, rgb)` |
| `at(u0,u1,z0,z1,d0,d1,c)` … `onWall(n)` | `const w = b.wall(side, face); w.at(…)`; `onWall` gone |
| `paint(cols, rows, p, fn, put)` | `w.art(id, u, z, p, cols, rows, fn, flip)` (flip: Turing, u runs north) |
| `block(…)`, `chairs.push`, `desks.push` | `b.block`, `b.chair`, `b.place` |
| `boxes.push(foliage(…))` | `b.plant({ …, onTable: true })` |
| `decal(boxes, n, flat)` | gone |

---

## 4. Traps

Things that would break
1. **Heights are squashed.** The old picture has 24 px per tile of height where a true orthographic camera at that angle (30° up, 42.43 px per tile) has 36.74. To look the same, world heights × 0.6532. Use one `scale.y` on the building's root, not in the models. The shades must be worked out from the unsquashed normal, as the old ones were; only what Lambert multiplies by uses the squashed one (`01-solids.md` 3.4).
2. **Leaf and line widths** were given in PX = 30 per tile, not 42.43: see 2.2. Taken as metres, every leaf is 1.4-2.8 times too wide.
3. **Boxes have no bottom.** With `shadowSide` left at its default three.js draws back faces into the shadow map, and a table top without a bottom casts no shadow. Set `shadowSide: FrontSide` with a small bias, or keep bottoms on boxes more than 5 cm off the floor.
4. **Layers 0.3-1.5 mm apart** (smudges 0.5 mm, notices 1 mm, felt lines 3 mm) need a 24-bit depth buffer, also in the composer's target; no 16-bit depth, no logarithmic depth. With near/far about 200 tiles apart 24 bits give 0.01 mm. The pod's `bias` 0.3-0.7 is painter's order, not distance: use the real offsets already in its points (`pod.js`: 3 mm, 20 mm, 45 mm, 47 mm, 75 mm).
5. **The random order is data** (2.1). Do not reorder loops, do not skip a call when a box is dropped (`techsupport.js` books, `sirius.js` smudges that overlap still take their numbers).
6. **Colour space.** The factors 0.55..1.1 multiplied sRGB values; 0.55 in sRGB is 0.27 in linear, so the same number in linear light is far too bright in the shade. `01-solids.md` 3.4 corrects this in the vertex colour. For the models it means: colours stay sRGB bytes, unshaded, and `look` must be right.
7. **The shadow map is taken once**, but walls change height as the camera turns. Take it with all walls at 1.0 m; what hangs on walls does not cast.
8. **One staircase.** Three are drawn today: floor 1's own (`mainOnly`), a second at the fitted place seen from floor 2 (`lowerOnly`), and the part above floor 2's floor cut at z ≥ 0 (`pictures.js:388-448`). In one world floor 1's flight, put under floor 2 by `UNDER` and `fitX`, lands at x 16.85..17.89 (floor 2's opening is 16.85..17.86), top y 10.74, risen exactly one storey: draw it once, as floor 1's, and never clip it by the seen part's rectangle. Only the two glass panes of the landing belong to floor 2. If the first floor is moved under the second by a plain shift, without `fitX`, the flight misses the opening by 1 m.
9. **Sitters are flat quads.** On a bean bag, the beige sofa or the hall sofa the quad stands inside the volume and the back or the armrest cuts it. The people area needs a push towards the camera (about 0.35 m) for `bag` and `sofa` places; today such pieces are drawn before their sitter (`seatPiece`).
10. **Cached models are changed.** `floor.js:1277` pushes a blocker into `X.WS2.blockers` at every rebuild, so each step of an editor drag adds one. Freeze `ModelData`; the floor works on copies.
11. **Without the bands, "hidden while the wall is lower than its top" is wrong.** The skin of every wall, the blinds and the pictures are now single parts up to 2.38 m. Under the old rule (`shapes.js:736`; mode 4 "hung" in `01-solids.md` 3.5) they would vanish, plaster, skirting and all, whenever the wall is not fully up, and a 1 m wall would show its bare lining. Either parts with a wall index are **cut** at the wall's height (3.3, recommended: smoother in a turn, one step less), or the models keep the five bands. Not a mixture.

Not to port
- The five height bands `[0,1] [1,1.35] [1.35,1.7] [1.7,2.05] [2.05,2.38]` (`proxima.js:35`, `shannon.js:53`, `shockley.js:41`, `sirius.js:29`, `studio.js:45`, `turing.js:42`): steps for hiding parts of a wall picture; the wall cut replaces them.
- `decal.js`, `boxMesh`'s ordering (`stairs.js:729-1288`: topological order, turning view, hairlines, LOD), `meshShape`, `sofa.js`'s pieces of 0.6 m, `fp`, `fpE`, `plane`, `rider`, `seatPiece`, `noStroke`, `bake`. `hiddenFaces` (`:750`) is worth keeping in `compile`: it drops about 10% of faces, but give it a grid or sort by x (it compares all pairs and gives up at 3000 boxes).
- "Boxes never cut into one another" was needed for sorting. New models may overlap; coplanar faces may not.
- The laptop's `front`/`back` roles, the split of the staircase into parts of four steps, `mainOnly`/`lowerOnly`.
- The sofa's shadow polygon, the bean bag's shadow quad, the padlock's painted shadow (keep the last: it is part of the icon).
- `vase.js`, `makeStairsDown`.

Per frame
- Nothing here needs JavaScript per frame but uniforms: time, camera right and view, four wall tops, at most a few waves. No matrices except when laptops change. The old plant code allocates per leaf each frame, the glow code builds strings and arrays each frame.
- `if (reduced motion)`: today sway and steam do not stop for it, the wave does.

---

## 5. Open questions

1. **Cut or hide what hangs on a sinking wall?** (trap 11). Today it goes band by band, in steps of about 0.35 m. *Recommend:* cut, exactly at the wall's top. It looks the same at rest and calmer in a turn.
2. **Edge lines of table tops.** *Recommend:* keep, in the common lines mesh; without them white tops merge with white floors.
3. **Laptop glow for every open laptop** or only for plan tables as now? *Recommend:* all: the exception was technical ("stay as they are", `life.js:81`), and it costs nothing in the instance.
4. **Felt grain and marble in the object's space or on the screen?** The old grain is one device pixel per dot and would crawl when the camera moves. *Recommend:* object space, as `01-solids.md` 3.4 has it; marble with a repeat of 1.13 tiles (0.71 m). High and Medium only.
5. **The padlock**: camera-facing as now, or a real lock lying on the roof? *Recommend:* camera-facing; it is a sign, not a thing.
6. **Wall decor of the editor** (six items) is offered but never drawn. *Recommend:* parity: keep the names, keep skipping them (as `01-solids.md` 2.12), and tell the user once. If they are to be drawn: the window by `window()`, the screen as a dark panel, the other four as framed boards with coloured cards, all with the wall index of the nearest wall.
7. **Rounded editor furniture** (armchair, sofa). *Recommend:* boxes with 4-6 cm rounding (`roundedBox`), since these pictures were soft; everything in the default rooms stays sharp boxes.
8. **Editor furniture: real models at once, or plain stand-ins first?** `01-solids.md` suggests stand-ins (box, round, ball by `PIECE`) and models where one exists. *Recommend:* stand-ins only as the first step; with the kit each piece of 2.6 is 5-30 lines, and it is the only way the editor's furniture looks like the rest of the floor.
