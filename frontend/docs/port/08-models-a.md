# 08. Furniture and room models, first half

Old files (all in `frontend/v2/`): `bay.js booths.js ceo.js chair.js cooler.js darthvader.js decal.js entrance.js fence.js glass.js hack.js hopper.js kitchen.js knuth.js laptop.js lecture.js library.js`. New home: `new/src/office/models/<same>.ts` (the copies there now are `@ts-nocheck` and get replaced).

Not covered here, only named where they touch: `boxMesh` (stairs.js), plants, vase, `beanBag` (proxima.js), windows, tables of the plan, the walls themselves, the floor builder (floor.js), people.

**How to use this file.** Sections 1-5 say what the models are, the API they are written in and what to drop. **Appendix A is the data itself**: every model already rewritten in the new API, in metres, without the old sorting tricks. It was made by a script from the old sources and then checked: run through a recording builder, every box, lining, floor patch, pane, chair, laptop, blocker and place equals the old module's within 0.1 mm (the 84 boxes of the CEO's plant stands and pots come from plants.js and are not here; on-wall things that the old code cut into five bands of height are whole here). Copy it, add types, do not retype numbers.

Units: models are in **metres**, x = plan i, y = plan j, z = up. M = 1.6 tiles per metre (house-floor.js:9). World: X = x·M, Z = y·M, Y = z·M·(height factor, see 5.2).

---

## 1. What it does (checklist)

Floor 1

- [ ] **Lecture, Ada Lovelace** (x 5.1-16.4, y 10.1-19.6): raked floor, 6 rows; rows 1-2 on the floor, rows 3-6 at 0.2 / 0.4 / 0.6 / 0.8 m; beige steps, dark grey at the aisle; 6 long white tables, 59 chairs, 59 laptops; teacher's desk with tissues, power strips, two remotes; a low cabinet in the corner; a black office chair of its own; chalkboard of 6 panels with "PICSART / ACADEMY" in chalk; oak slats on the west wall and round the corner; black foam at 1.2-1.9 m; two speakers; 4 dark pillars; a lectern; black cooler, cup holder, bin of cups.
- [ ] **Library, David Blackwell** (x 0-5.36, y 0-6.65): brick on the west and north walls, two pilasters, a window with three blinds (two down to 0.62 m, the third to 1.15), whiteboard with tray and markers, duct with 3 seams, notice, thermostat; 15 training tables (3 x 5), 30 chairs, 30 laptops; teacher's table with laptop and tissues, 1 chair; black bin.
- [ ] **Hopper, Grace Hopper** (x 5.36-9.28, y 0-6.65): glass south wall with a frosted band; whiteboard with "EAX" in green; yellow column; concrete with patches; blind; handwriting on the white east wall; 6 single and 2 double cherry tables, 17 chairs, 17 laptops; TV on a stand; phone on a tripod; a folding chair.
- [ ] **Kitchen** (x 24.99-30.7, y 0-6.59): two booths along the west wall, walnut bar with 5 shell chairs, fridge, counter with microwave, sink, dish rack, coffee press and kettle; **steam over the kettle and the press**; shelves with mugs; high table with 4 high shell chairs and 1 green office chair; white shelf, bin, 3 black posts.
- [ ] **Hack the limits** (passage, y 9.41-10.45): long desk, 5 chairs, 5 laptops; a hooded hacker and "HACK THE LIMITS" on the wall; an open shelf set into the wall by the Staff Only door.
- [ ] **CEO's desk** (x 18.5-22.95, y 0.2-2.75): desk with monitor and mat, pedestal, 9 plants on stands and in pots; the plants sway.
- [ ] **Entrance** (south wall of the hall): glass door x 17.9-18.75, 2.12 m high, wall over it; a column; a glass board on two stands.
- [ ] **Booths** (x 9.65-14.75, y 8.97-10.02): 3 olive felt booths, pink lining; 6 seats; when their front is turned away they are cut down to 1.2 m and the roof is gone, so the people in them are seen; a coat rack with two bags at their right.
- [ ] **Fence**: the low graphite partition with a walnut top and small shelves, wherever the plan has a long box with top `#e08a3c`.
- [ ] **Hall cooler**: the white one, 0.7 of the size, with its own bin and cup holder, at x 21.795.

Floor 2

- [ ] **Knuth, Donald Knuth** (x 17.76-24.9, y 0-6.13): portrait on the west wall with his name on an arc round the head, pale rays; projector; blinds; notices, intercom, sanitiser; hatching on the whiteboard wall; glass wall with two frosted bands and "DONALD KNUTH", readable from both sides; 12 training tables, 24 nesting chairs (some black), teacher's table, 25 laptops.
- [ ] **Darth Vader** (x 7.4-12.7, y 7.7-11.1): white board wall, green east wall with TV; mint frosted south glass; "DARTH / VADER" on the front glass; long table, 10 cantilever chairs, 10 laptops, tissues, remote; bean bag with an ice-cream print.
- [ ] **Bay** (x 16.85-24.9, y 6.13-10.3): 2 pine tables, 8 A-frame chairs, bookshelf of two units with books and a plant, glitter glass railing.
- [ ] **Second coat rack**: wooden, no bags, at x 18.28, y 8.1-9.15.

Everywhere

- [ ] A laptop is seen only while somebody sits at it; it appears and goes within 110 ms.
- [ ] A chair looks at its table; a person sitting on it is never cut by its seat.
- [ ] Things on a wall are never seen above that wall's top while it is low or rising.
- [ ] Lettering on glass reads left to right from both sides.
- [ ] Books, mugs, notes, cups, bricks are the same on every visit (seeded).
- [ ] No flicker (z-fighting) anywhere at any zoom.

---

## 2. Data and formulas

### 2.1 Inventory

"Quads" are after the compile rule of 3.3 (no bottoms, no covered faces, flat wall things one quad), without laptops and chairs.

| Model | old maker | floor, room id | area (m) | boxes | of them flat on walls | quads | linings | panes | chairs | laptops |
|---|---|---|---|---|---|---|---|---|---|---|
| lecture | `makeLecture` lecture.js:83 | 1 `lecture` | 5.1,10.1-16.4,19.6 | 976 | 285 | 2863 | 10 | - | 59 office | 59 |
| library | `makeLibrary` library.js:66 | 1 `library` | 0,0-5.36,6.65 | 1034 | 791 | 1861 | 6 | - | 31 office | 31 |
| hopper | `makeHopper` hopper.js:83 | 1 `meeting` | 5.36,0-9.28,6.65 | 1148 | 977 | 1730 | 13 | 1 | 17 office | 17 |
| kitchen | `makeKitchen` kitchen.js:70 | 1 `kitchen` | 24.99,0-30.7,6.59 | 212 | 27 | 807 | 4 | - | 5 shell, 4 shell high, 1 office tinted | - |
| hack | `makeHack` hack.js:177 | 1 `general-ln` | 5.1,9.41-9.65,10.1 | 296 | 267 | 374 | 2 | - | 5 office | 5 |
| ceo | `makeCeoDesk` ceo.js:20 | 1 `general` | 18.5,0.2-22.95,2.75 | 25 + 9 plants | - | 110 | - | - | - | - |
| entrance | `makeEntrance` entrance.js:20 | 1 `general-s` | - | 8 | - | 36 | - | 2 | - | - |
| booths + rack | `makeBooths` booths.js:25 | 1 `general-ln` | see 2.3 | 93 | - | 372 | - | - | - | - |
| fence | `makeFence` fence.js:12 | 1, plan item | item's | 4+3(n-1), n = max(2, round(length/1.45)) | - | - | - | - | - | - |
| knuth | `makeKnuth` knuth.js:210 | 2 `c3` | 17.76,0-24.9,6.13 | 2555 | 2347 | 3256 | 5 | 1 | 24 nest, 1 office | 25 |
| darthvader | `makeDarthVader` darthvader.js:106 | 2 `m2` | 7.4,7.7-12.7,11.1 | 47 + bean bag | 27 | 112 | 3 | 1 | 10 cantilever | 10 |
| bay | `makeBay` bay.js:53 | 2 `hall2-e` (y < 8.93), `hall2-s` | 19.2,7.93-24.9,10.3 | 148 | - | 644 | - | 1 | 8 aframe | - |
| rack 2 | `coatRack` booths.js:110 | 2 | - | 40 | - | 184 | - | - | - | - |

Total static geometry: floor 1 about 16.7k triangles, floor 2 about 8.5k. Small: the cost is draw calls and overdraw, not triangles.

**Repeated, so instanced:** chairs (my rooms: floor 1 = 112 office, 1 tinted office, 5 shell, 4 shell high; floor 2 = 24 nest, 10 cantilever, 8 aframe, 1 office), laptops (112 and 35 places), steam. **Unique, so merged:** everything else. The training tables (15 library, 12 knuth, 6 hopper) are 13-15 boxes each: merging costs less than one more draw call.

No model of this half uses a canvas texture. The portrait, the hacker, letters, bricks and handwriting are all boxes; the only canvas painting is cooler.js and the grain pattern (paint.js:470).

### 2.2 Who calls them

- `extrasOf(n, L)` pictures.js:449-503 makes each room model once per floor and caches it. **They are not made again when the editor changes items.**
- `floor.js` makes chairs (1050-1053), the hall cooler (1056-1089), the fence (1096-1099) and panes for the plan's glass (1126-1145) from the plan's items, so these **are** made again after an edit.
- Other users of my files: studio.js:429 `makeBin(EF-.16, SF-.16, {scale:.78})`; workspace2.js:187 `makeCooler(7.6, NF+.02, {white:true, bottle:false})`; studio.js uses `makeGamingChair`; most rooms of the second half use `pane`, `mark`, `decal`, `macbook` and chair styles.

What a room model does to the plan (floor.js; the floor area owns it, the data comes from here):

| Model | lines | effect besides "remove plan objects inside `area` that are not wall, glass or noDraw; add chairs, blockers, places" |
|---|---|---|
| lecture | 194-223 | people get `desks[order[k]]`, order = indices sorted by `(k*7919)%101`, flip true; the teacher stands at `front`; spots = free desks, teacherSeat, 4 stands; `heightAt` is the floor's height |
| library | 245-254 | adds teacherSeat; the plan's seats stay |
| hopper | 258-280, 657-667 | also removes the plan's glass (not passable, longer than 2 m) up to 0.6 m south of the area; its south wall is not built |
| knuth | 284-295 | plan glass within 0.15 m of `glassLine` becomes noDraw (still blocks; the door still lets through) |
| bay | 330-356, 664 | people in the area move to `places` in order, those left stand; the wall on `railLine` is not built |
| kitchen | 360-382 | people move to "desk" places in order; "coffee" places become spots; the room's plan windows go |
| darthvader | 386-403, 662 | plan wall item with west edge x 12.25 +-0.1 and middle y 9.3 +-0.2 gets tint `#1e4e38` and n [1,0]; the wall on `glassLine` is not built |
| hack | 497-508, 727 | niche cut through the wall y 10.1, x 5.28-5.73 |
| ceo | 1290-1311 | removes `ceo-desk` and `plant-*` in the area; drops standing spots within 0.3 **tiles** of a blocker; keeps "desk" spots |
| entrance | 1312-1336, 666 | removes the old whiteboard within 0.8 m of (20.7, 18.85); adds the column as a wall box, the lintel (wall over the door, from 2.12 m up, hidden while the wall is lower); the wall on `doorLine` is not built |
| booths | 179-191, 1436-1441 | removes armchairs, coffee tables and wall-like boxes in the area |

### 2.3 What each model returns, in metres

All of these become metres in the new code (the old mix is trap 4.5).

```
lecture    desks 59 (Appendix A), teacherSeat {i 13.58, j 19.14, flip false, back true, teacher}  // (dx0+dx1)/2, dx0 = rowX(1)+1.28 = 12.88, dx1 = dx0+1.4
           front (15.2, 15.0); stands (14.2,13.2) (14.2,16.9) (15.0,11.6) (13.6,10.9)
           heightAt(x, y): 0 outside y 10.1..19.6; x 9.0..10.3 -> .2, 7.7..9.0 -> .4, 6.4..7.7 -> .6, 5.1..6.4 -> .8, else 0  (lecture.js:494-501)
library    teacherSeat {i .57, j 6.07, flip true, back false, teacher}
hopper     glassLine x 5.36..9.28, y 6.65
knuth      glassLine x 17.76..25.0, y 6.13
bay        railLine x 17.86..24.9, y 10.3; places 8
darthvader glassLine x 7.47..12.63, y 11.1; column x 12.25, y 8.8..9.8; mark on the plan glass y 7.7 near x 10.4
hack       desks 5; niche x 5.28..5.73, y 10.1
kitchen    places 21: 18 "desk", 3 "coffee"
entrance   column x 18.83..19.49, y 18.99..19.49; doorLine x 17.9..18.75, y 19.6; lintel same x, from z 2.12
booths     places 6; area x0-.125, front-.125, max(x1, rack end)+.125, back+.1875  (tiles in the old: -.2, -.2, +.2, +.3)
```

`flip`/`back` say where the sitter looks: flip false, back false = +y; flip false, back true = -y; flip true, back false = +x; flip true, back true = -x.

### 2.4 Chairs (chair.js)

A chair is a list of boxes in its own frame: **u** forward (where the sitter looks), **v** aside, z up. Placed at (x, y, z) with dir (fx, fy): `X = x + u*fx - v*fy`, `Y = y + u*fy + v*fx`. dir is one of the four axes, decided by `chairDir` (floor.js:957-983): the nearest sitting place within 0.4 m gives `flip ? [back?-1:1, 0] : [0, back?-1:1]`; else the nearest table within 1.2 m, along the longer axis; else [0, 1].

| Style key | tris | seat top, m | whole height | variants |
|---|---|---|---|---|
| `office` | 118 | .50 | .96 | tint: back = tint, its middle x1.1 (cap 255), pattern of 2 nested squares = tint x.62 (8 more boxes) |
| `gaming` | 318 | .503 | 1.50 | none; used by the second half only |
| `nest` | 136 | .48 | .90 | black: rim [26,26,29], mesh [40,40,44] |
| `cantilever` | 144 | .47 | .975 | black: tube [34,34,37], shell [28,28,31], pad [44,44,48] |
| `shell` | 72 | .48 | .85 | colour; its dip x.86 |
| `shellHigh` | 98 | .77 | .92 | colour; its dip x.86 |
| `aframe` | 318 | .50 | .80 | none |

The part of a chair one sits on reaches u = .22 at most; its arms go up to z .65 (gaming .675).

### 2.5 Laptop (laptop.js) and its glow

`MACBOOK = {W .304, D .215, base .014, lid .205}`; 11 boxes, Appendix A. Placed by the base's middle, table top z and `lid` = the side the lid stands on; the user is on the opposite side.

Open/closed (building.js:756-785, the same in gl/gl.js:204): every 110 ms, all closed; then for each person not moving, not out, sitting: laptops whose `user` tile is within 1 tile of theirs are tried; one is theirs when `|p - at| < 0.95 tiles` and `dot(p - at, user - at) > 0.1` (tiles), `user = at + 0.6 tiles` away from the lid. In the new code: `d < .594 m` and `dot(p - at, dirToUser) > .104 m`.

Glow of the screen (life.js:79-110): colour (170,210,255), alpha `a = .4 + .12*sin(1.7t + ph)`, plus `.25` while `sin(.9t + 3ph) > .985`, `ph = (atX*7.1 + atY*3.7) % 6.28` with at in tiles, t in seconds. Only from the front. In the old site only laptops of the plan's own tables glow; those of the room models have no `parts` and stay plain [62,92,132] (life.js:82, comment). See 5.4.

### 2.6 Glass (glass.js, drawn by `paneShape`, shapes.js:353-498)

`PaneSpec` in metres: `ax` 1 = along x at y = c, 0 = along y at x = c; `lo, hi`; `t` .05; `z0` 0; `z1` 1; `n` = rises with the wall of that outward normal; `zMax` = never higher; `tint` `#bfe6f3`; `alpha` .38; `bands [{z0,z1,u0?,u1?,c,a=.76,grain?}]`; `bottom` .05; `topRail` 0; `topFrom` 1.8 (the top rail is there only while the pane is at least so high); `topW` 0 (how much wider than the frame); `rails [[z0,z1]]`; `posts [[u0,u1,rgb?]]`; `ends` 0; `handles [{u,z0,z1}]`; `texts [{text,u0,u1,align,top,q,qz=q,c,dots}]`.

Rules, h = t/2, e = .005 m:

- Glass: a slab lo..hi, z0..top, +-h, tint, alpha; edge lines rgba(120,190,215,.9).
- Bands: over the glass on the near face only, evenly lit (x.97), alpha a.
- Frame `#1b1b1e`, +-(h+e): bottom rail `bottom` high; `rails`; top rail +-(h+e+topW); posts and ends from the bottom rail to the top rail.
- Handle: bar 2.5 cm wide, from h+.012 to h+.05 out, **on both faces**.
- Text: `FONT` 5x7 cells, 6 columns a letter, width `(len*6-1)*q`, cells q x qz, from `top` down, .002 m out of the frame, colour default [246,248,248]. Centred between u0 and u1, or at the reader's left end with align "left". **On each face it reads left to right for whoever looks at that face.** Hidden while the pane is lower than `top`. `dots [[column, z, size]]` = extra squares (the dots of a letter).
- `mark({ax, c, u, handles, texts})`: put on the plan's glass on that line (|dc| < .15 m) at u.
- Plan and editor glass (floor.js:1126-1145): z1 = the item's height, ends .03; a passable one with no handle of its own gets one at u = lo+.12, z .75..min(1.45, h-.06).

`FONT` has A C D E H I K L M N O P R S T U V X and space only (glass.js:8-28); any other letter is drawn as a space.

### 2.7 Coolers (cooler.js)

Three round things. `makeCooler(x0, y0, {white, face, scale k, bottle})`: (x0, y0) is the footprint's smaller corner; `face` the way its front looks. `makeCupHolder(x0, y, {dir, lift, axis})`: x0 = the face it hangs on, y = the tube's middle, axis "y" swaps the two. `makeBin(x, y, {white, scale})`: middle. Rewritten as solids in Appendix A.15 (by hand, not by the script).

Where: lecture (lecture.js:486-489, in Appendix A.13); hall (floor.js:1065-1087): x1 21.795, k .7, d = .33k, w = .31k, y0 = 9.4-.005-w; cooler (x1-d, y0) white, face west; bin (x1-rb-.01, y0-rb-.01), rb = .145*.6, white, scale .6; holder (y0, x1-d/2) dir -1, lift -.55, axis y; the plan's `water-cooler` item takes the cooler's footprint, and a noDraw `bin` item is added.

### 2.8 Steam (life.js:24-74)

Kettle (30.295, 4.95, 1.15) seed 1; press (30.275, 3.96, 1.09) seed 2. Rise H = .42 m, w = .22 of the rise. 4 puffs, k = 0..3, t in seconds:

```
on = clamp(sin(.13t + 2.4*seed)*2 + 1.3, 0, 1)          // none at 0
p  = frac(.3t + k/4 + .13*seed)
x  = sin(1.7t + 2.1k + seed) * w * p   (screen right)
y  = H * p                              (screen up)
r  = w * (.3 + .7p)
alpha = .6 * on * sin(PI*p); fill white, rim #8f9bb0 at .45 alpha, .12w wide
```

### 2.9 Walls that rise, things that fold (shapes.js:34-60, 205-240)

`cam` = plan vector towards the camera, unit length ((1,1)/sqrt2 at turn 0).

```
wallTop(n) = 1.0 + 1.4 * smooth(clamp(-1.4142*dot(n, cam) / .7, 0, 1)),  smooth(k) = k*k*(3-2k)      metres, n = outward normal
front(f)   = smooth(clamp((1.4142*dot(f, cam) + .3) / .6, 0, 1))                                    1 = its front is seen
```

- A lining goes from 0 to wallTop(n). A thing on a wall is seen up to wallTop(n); 2.38 m is the highest.
- Booths, f = north [0,-1]: walls above 1.2 m sink to `1.2 + (h-1.2)*front`; the roof fades with alpha = front, gone under .02. At turn 0 front = 0: **the booths are cut in the default view.**

### 2.10 Light and colour of the old picture

Fixed to the camera, it turns with it. nu, nv = the normal's plan part in camera axes (at turn 0 nu = x, nv = y), nz = up. The factor multiplies sRGB values.

```
boxes of furniture (stairs.js:779-792): k = .55 + .55*max(0, (.45nu - .55nv + nz)/1.2263), tops of boxes *.98   -> +x .752, +y .55, top .9785
walls, linings, booths (shapes.js:271):  k = .78 + .14*(.55nu - .8nv)/|n|                                       -> +x .857, +y .668; tops 1.04, wall tops .92
```

The first is one ambient and one directional light. In linear space the same three levels come out with ambient .265 and a directional light of about .80 from (x .388, up 1, y -.47) (three r155+: intensities x PI = .83 and 2.5). Walls are lighter than furniture on purpose; keep them so with a second material or a per-vertex fill value.

Grain: 96x96 px pattern, 1400 dots, seed 977, black alpha .05-.13 or white .04-.11, in screen space (paint.js:470). `grain: true` in my area: felt of the booths and the bags, pine of the bay, the railing's band.

Edge: `edge` in Appendix A is the colour of a hair line round a table top.

### 2.11 The seeded generator

```ts
export const seeded = (seed: number) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
```

Copied in 7+ old files; make one in `office/seeded.ts`. The number and order of calls decide every book, mug and brick: keep them. Seeds: bay floor 611, bay table round(tx*100) = 2025 and 2280, books 88; darthvader floor 303, smudges 91; hopper handwriting 31, notes 77, patches 5, 7, 8 and round(a*100); kitchen shelf 8; knuth scribble 9, black chairs 2026 (< .25); library bricks 4711 (one generator across all bricks, west wall first), plaster 99; bins 977 white, 4242 black.

---

## 3. In the new architecture

### 3.1 Modules (layer: office, pure data, no three, no DOM)

```
office/seeded.ts          the generator
office/models/kit.ts      types and the builder below
office/models/<room>.ts   (m: ModelBuilder) => void   + constants; one file per old file
office/models/chair.ts    chairPrims(style): Prim[] in the chair's frame
office/models/laptop.ts   laptopPrims(): Prim[]
office/models/glass.ts    FONT, FROST, PaneSpec, paneParts(spec): PanePart[]   (all rules of 2.6, tested)
office/models/cooler.ts   cooler, cupHolder, cupBin
scene/geom/compile.ts     FloorPrims -> BufferGeometries (scene layer)
```

`decal.js` has no successor: `m.end({ wall })` replaces it.

### 3.2 The builder API

It is the smallest set that all 17 files need; the names are those Appendix A uses.

```ts
export type Side = "n" | "e" | "s" | "w";            // a wall by its OUTWARD normal: n [0,-1], e [1,0], s [0,1], w [-1,0]
export type Colour = Rgb | string;                   // "#rrggbb"
export type M = number;                              // metres

export interface Look {
  edge?: string;                                     // hair line round the top (a table top)
  grain?: boolean;                                   // felt, rough wood
  seatPiece?: boolean;                               // something one sits on (see 3.5)
  fold?: "tall" | "roof"; facing?: readonly [number, number];
}
export type Prim =
  | { k: "box"; x0: M; x1: M; y0: M; y1: M; z0: M; z1: M; rgb: Rgb; look?: Look }
  | { k: "quad"; pts: [Vec3, Vec3, Vec3, Vec3]; rgb: Rgb }                      // counter-clockwise from its front
  | { k: "lathe"; at: Vec3; axis?: Vec3; profile: [h: M, r: M][]; rgb: Rgb; cap?: Rgb; seg?: number; alpha?: number }
  | { k: "grid"; cols: number; rows: number; at: (c: number, r: number) => Vec3; rgb: (c: number, r: number) => Rgb }; // the bean bag

export interface Piece { prims: Prim[]; wall?: Side; seat?: boolean }
export interface Lining { x0: M; x1: M; y0: M; y1: M; rgb: Rgb; side: Side }   // from the floor to its wall's top
export interface FloorPatch { x0: M; y0: M; x1: M; y1: M; rgb: Rgb }           // painted in order, a later one over an earlier
export interface ChairItem { x: M; y: M; z?: M; size?: M; style?: ChairStyle; tint?: Rgb; shell?: Rgb; high?: boolean; black?: boolean; flip?: boolean }
export interface LaptopItem { x: M; y: M; z: M; lid: Side }
export interface Place { kind: "desk" | "stand" | "coffee"; x: M; y: M; flip?: boolean; back?: boolean; teacher?: boolean }

export interface ModelBuilder {
  box(x0: M, x1: M, y0: M, y1: M, z0: M, z1: M, c: Colour, look?: Look): void; // sorts each pair; the OLD argument order
  quad(pts: [Vec3, Vec3, Vec3, Vec3], c: Colour): void;
  lathe(o: Omit<Extract<Prim, { k: "lathe" }>, "k">): void;
  grid(o: Omit<Extract<Prim, { k: "grid" }>, "k">): void;
  end(o?: { wall?: Side; seat?: boolean }): void;     // closes a piece: what was put since the last end()
  lining(x0: M, x1: M, y0: M, y1: M, c: Colour, side: Side): void;
  flat(x0: M, y0: M, x1: M, y1: M, c: Colour): void;  // NOTE: x0, y0, x1, y1
  pane(s: PaneSpec): void;
  mark(s: GlassMark): void;
  chair(x: M, y: M, o?: Omit<ChairItem, "x" | "y">): void;
  laptop(x: M, y: M, z: M, lid: Side): void;
  plant(o: PlantSpec): void;                          // plants.ts (second half)
  beanBag(x: M, y: M, print: (a: number, h: M) => Rgb): void; // proxima.ts (second half)
  cooler(x0: M, y0: M, o?: CoolerOpts): void;
  cupHolder(x0: M, y: M, o?: HolderOpts): void;
  cupBin(x: M, y: M, o?: BinOpts): void;
  steam(at: { x: M; y: M; z: M }, seed: number): void;
  block(x0: M, x1: M, y0: M, y1: M): void;            // keeps people out, not drawn
  place(kind: Place["kind"], x: M, y: M, o?: Omit<Place, "kind" | "x" | "y">): void;
}

export interface RoomModel {                          // what makeRoom(fn) returns; metres
  pieces: Piece[]; linings: Lining[]; floor: FloorPatch[]; panes: PaneSpec[]; marks: GlassMark[];
  chairs: ChairItem[]; laptops: LaptopItem[]; plants: PlantSpec[]; steam: SteamItem[]; blocks: Rect[]; places: Place[];
}
export interface RoomDef<X = object> { id: string; floor: FloorNo; room: string; area: Rect; build(m: ModelBuilder): void; extra: X }
// extra: the lines and points of 2.3 (glassLine, niche, front, heightAt, ...), each room's own type
```

Materials by role. Five are enough for this half: `solid` (everything), `wall` (linings, booths: the lighter shading of 2.10), `glass` (panes, the cup tube), `glow` (laptop screens), `steam`. Marble, mirrors and emissive lamps do not occur here.

### 3.3 Compile rules (scene/geom/compile.ts)

1. Box: no bottom face; no face fully covered by the touching face of another box **of the same piece** (tolerance .01 mm). The camera always looks down, so a bottom is never seen.
2. Piece with `wall`: a box thinner than .01 m across the wall gives **one quad**, the face into the room (old `flat`, decal.js); a thicker one gives five faces without the one on the wall.
3. Vertices: position f32x3, normal i8x4, colour u8x4 (sRGB, converted in the shader or stored linear). Pieces with `wall`, linings and `fold` also carry `aRise` = (group 0..5, base height): n, e, s, w walls, 4 = fold.
4. Rise in the vertex shader, one uniform `uTop[5]` (metres): `if (base >= top - .001) collapse the vertex to one point; else y = min(y, top)`. So a duct is capped at the wall's top and a thing wholly above is gone. The clamp alone leaves flat plates in the air at the wall's top: the base test is needed. `uTop[4] = 1.2 + .9*front`.
5. Roof of the booths (2 boxes, fold "roof"): a mesh of its own, opacity = front, `visible = front > .02`, transparent only while 0 < front < 1.
6. Edge line: do not draw lines; give the top a rim of quads .006 m wide in the edge's colour, blended with its alpha over the top's colour, on the four sides of the top face.
7. Floor patches: one geometry; patch number k at k * .0001 m over the slab (at most 62 in a room, so 6 mm), or painted into the floor's own texture by the ground area.
8. Panes: `paneParts` gives opaque frame parts (to the solid mesh) and clear cells. **Cut the glass into cells at the bands' borders** and give each cell one blended colour and alpha (`a = 1-(1-ag)(1-ab)`), so no two transparent faces are coplanar. Letters and handles are opaque. Letters: one set of quads per face.

### 3.4 Instances

- One geometry per chair key: `office`, `officeTinted` (with the pattern), `gaming`, `nest`, `nestBlack`, `cantilever`, `cantileverBlack`, `shell`, `shellHigh`, `aframe`. Seat and back in one geometry. Vertex attribute `aTint` = 0 (own colour), or the factor (1, 1.1, .62, .86) by which `instanceColor` is multiplied.
- Laptops: one InstancedMesh, capacity = laptops of the floor, `count` = open ones, matrices written only when the set of open laptops changes. Glow: a second instanced quad with the phase as an attribute, the formula of 2.5 in GLSL.
- Steam: 8 instanced billboards, the formula of 2.8 in the vertex shader.

Draw calls of this half, shared with the other rooms of the floor: solid 1, wall 1 (with everything that rises), glass 1, booths' roof 0-1, chairs 4 (floor 1) or 5 (floor 2), laptops 1, glow 1, steam 1. **At most 11**, 12 with the split of 3.6.

### 3.5 People and seats

`seat: true` pieces (kitchen benches, z .46), `look.seatPiece` (booth plinths and cushions, z .49), chairs' seats and the bean bag are what the old sort put behind the sitter. With camera-facing quads and a depth buffer the sitter's quad would be cut by the seat in front of it. The model layer gives the seat's height; the people layer must bias a sitting quad's depth towards the camera by the reach of the seat in front of the hips (about .25 m), and no more: the table, and a chair's back when it is the nearer part, must still hide the person.

### 3.6 Rebuild after an edit

Room models are pure functions of nothing: build once per page, keep the `RoomModel`. After an edit only the floor's plan-derived part (chairs of the plan, fence, panes, hall cooler) is made again and merged into its own geometry, so the room geometry stays on the GPU. Two solid meshes per floor instead of one: +1 draw call, no hitch while editing.

### 3.7 Tests (vitest)

- `rooms.test.ts`: counts of 2.1 per room (boxes, flat ones, linings, panes, chairs, laptops).
- `coplanar.test.ts`: no two overlapping faces of different colour in one plane, same normal (the list in 4.2 empty).
- `glass.test.ts`: text width, both reading directions, a handle on both faces, cells cover the pane once.
- `rise.test.ts`: wallTop and front at turns 0, 45, 90, 180.

---

## 4. Traps

### 4.1 Do not port

| Old trick | Where | Why it was there |
|---|---|---|
| `fp`, `fpE`, `depth`, `plane`, `cut`, `adj`, `joins`, `bias` | all | order of painting |
| seat and back as two meshes | chair.js | the sitter was painted between them |
| 5 bands of height, one object each | `onWall` of every room, lecture.js:367-463, hack.js:23, 268 | hide what is over a low wall; `aRise` does it |
| `orderFor`, `runsOf`, layers in decal.js | decal.js:60-200 | order inside a wall |
| 1 mm "skin" of the wall's colour under the pictures (`at(.., 0, 2.38, 0, .001, CREAM)`) | hopper, kitchen, knuth, library, darthvader | walls and decals were lit by different formulas. Appendix A still has the skins (they are in the counts); drop them once lining and wall things share a light, or patches will show |
| boxes cut so that none enters another (rods between shelves, steps round pillars) | kitchen, lecture | order inside a mesh. Harmless, keep the numbers |
| silhouettes, gradients, sheen, cup sorting in screen space | cooler.js | no third dimension |
| `role: "front" / "back"` of the laptop | laptop.js | face culling does it |
| `noStroke`, `bakeable`, `alikeLaps`, hair strokes in the box's colour | all | seams of canvas anti-aliasing |
| reading a decal back through a fake canvas (`decalPieces`) | gl/scene.js | the WebGL trial had no data to read |

### 4.2 Faces in one plane (would flicker)

Measured on the old data. With rule 3.3.2 most vanish; these remain:

- **Booths:** the roof and the back shell share planes at z 2.1, y 10.02, x 9.65 and 14.75 (y 9.96-10.02, z 1.98-2.1). End the roof at y = back - .06. (The posts' feet and the skirting share y 9.96, z 0-.06, 1 cm wide: seen only from behind, against the wall; leave them.)
- **Hopper:** concrete patches lie on 3 layers `.002 + (k%3)*.0005`, two of one layer overlap in 5 places. Use `.002 + k*.00005`.
- **Library:** the same with the 70 plaster patches of the east wall. Same fix (they end at .0055, under the skirting's .008).
- **Lecture:** the lining of the south pillar and the south wall's lining, z 2.4, y 19.53. Cut the wall's lining at x 7.66..7.92.
- Kitchen, knuth, library: slivers up to 9 mm at the rooms' corners where thick wall things end in the next wall's lining. End them .015 m short.

Layers on the walls are .5 to 5 mm apart. Orthographic depth is linear: 24 bits over a 200-unit range give a step of .00001 unit, .5 mm is .0008 unit: enough. **A 16-bit depth buffer is not** (step .003): check what the post pass's target gets on phones.

### 4.3 The old numbers that look like mistakes but are right

- Table tops are over the laptops' base by nothing: the laptop's z is exactly the table's top. Bottom faces are not built, so no flicker.
- `chairs` of hack, lecture's teacher and library's teacher have size .46, bay .42, the rest .38: that is the footprint for people, not the drawing.
- The kitchen's booth panel 0 has no padding on its outer side, panel 2 neither (the `continue` in Appendix A).
- hack's mural x falls to the west: it is seen facing south.

### 4.4 Allocations

Old: a chair remade its boxes each frame of a turn, `build(V)` of every custom shape allocated paths per turn; steam and glow allocated per frame. New: nothing per frame. `uTop` (5 floats), camera direction and time are the only per-frame writes; laptops only on change.

### 4.5 Units

ceo's `area` and `keepSeat`, entrance's `column`, `board` and `lintel` are metres in the old code, all other lines and areas are tiles. booths' `area` margins are .2/.2/.2/.3 **tiles**. `lap.user` is .6 **tiles** (= .375 m) from the laptop. ceo's `keepSeat` is read by nobody. The draft `types.ts` has `Box6` as x0,y0,x1,y1 and `Footprint` as x0,x1,y0,y1: the models use neither, only the builder's order x0,x1,y0,y1,z0,z1.

### 4.6 Names

In Appendix A `m` is the builder. Two small lambdas shadow it (`marks.some(m => ...)` in bay, `const m = [...]` in darthvader): rename them when typing.

### 4.7 For other areas

- **Walls:** `wallTop` must be one function for walls, linings, wall things, panes with `n`, signs and names on walls; the shader's `uTop` is filled from it.
- **Shadows:** a shadow map taken once cannot follow walls that rise and booths that fold. Let rising things and glass receive but not cast, or retake the map when the turn settles.
- **Camera:** old heights are drawn lower than a true 30 degree view would (24 against 36.74 px per tile); all my z values pass through one factor .6532 if the look is to be the same.
- **Sim:** `heightAt` of the lecture room is needed by people and by picking; it is a step function, people went up in steps smoothed elsewhere.

---

## 5. Open questions

1. **Do walls still sink and rise with the turn?** The models depend on it (1.0 to 2.4 m). Recommendation: yes, as 2.9, in the vertex shader. Without it the near walls hide the rooms.
2. **Height factor .6532.** Recommendation: apply it once, in the scene's root or in compile, never in models. The camera area decides; if real heights are used, everything becomes half again as tall as on the old map.
3. **Light: turning with the camera or fixed to the building?** The old one turns. A shadow map taken once wants a fixed one. Recommendation: fixed, with the direction of 2.10 at turn 0, so the default view is the same; at other turns sides will differ from the old picture.
4. **Laptops of the room models do not glow in the old site**, those of the plan's tables do; it looks like an oversight of how the glow finds its screen. Recommendation: all glow, one instanced quad.
5. **Grain** in screen space swims when the map moves. Recommendation: the same dots in world space (one tile of the pattern = 1 m), strength by the same alphas, switched off on Low.
6. **Booths cut in the default view.** Recommendation: keep; it was made so that the people inside are seen.
7. **Hidden copy of the chairs' direction.** `chairDir` guesses from the nearest place. Recommendation: keep the rule in floor.ts for the plan's and editor's chairs; for room models let the test check that each chair gets the direction of its place, then no override is needed.
8. **The cup tube and the cooler's bottle.** Old: nearly opaque gradients. Recommendation: the bottle opaque, the tube in the glass mesh.
9. **Knuth's portrait** is 2 cm cells (2347 quads with the rays). Recommendation: keep the cells; merged they cost nothing, and a texture would need its own material.

---

## Appendix A. The models in the new notation

Read with 3.2. Inside a room `at(u0, u1, z0, z1, d0, d1, rgb)` is a local helper: a box on that wall, from d0 to d1 out of its face. `m.end({ wall })` closes a group that hangs on a wall and sinks with it.

### A.1 bay.js (floor 2)

```ts
const X0 = 16.85, X1 = 24.9, Y0 = 6.13, Y1 = 10.3;
const XW = X1 - 0.069; // the face of the bay's east wall (half the plan's wall thickness)
const RAIL = [17.86, XW]; // the railing along y 10.3, from the stairs on
const TABLES = [20.25, 22.8], TY = 9.1, TW = 1.3, TD = 2.0, CHAIR_Y = [8.6, 9.6];
const SHELF = [9.0, 9.64, 10.28], SHELF_D = 0.36;
const PINE = [214, 170, 112], PINE_D = [184, 136, 80], LEGC = [204, 158, 100], KNOT = [150, 100, 54], STRIP = [238, 238, 234];
const GLITTER = "#b9bcc2";
const BOOKS = [[184, 52, 44], [46, 84, 150], [232, 228, 214], [70, 130, 96], [216, 170, 60], [92, 60, 110], [40, 40, 44], [222, 110, 60], [150, 170, 190]];
  const fr = seeded(611), fx0 = X0, fx1 = XW, fy0 = Y0 + 0.04, fy1 = Y1;
  m.flat(fx0, fy0, fx1, fy1, "#5b5652");
  for (let x = fx0; x < fx1 - 0.05; x += 0.6)
    for (let y = fy0; y < fy1 - 0.05; y += 0.6) {
      if (fr() < 0.5)
        m.flat(x + 0.08 + fr() * 0.2, y + 0.06 + fr() * 0.2, Math.min(fx1, x + 0.33 + fr() * 0.22), Math.min(fy1, y + 0.3 + fr() * 0.2), fr() < 0.5 ? "#615b56" : "#55504c");
    }
  for (let x = fx0 + 0.6; x < fx1; x += 0.6) m.flat(x, fy0, x + 0.012, fy1, "#4b4643");
  for (let y = fy0 + 0.6; y < fy1; y += 0.6) m.flat(fx0, y, fx1, y + 0.012, "#4b4643");
  // the railing (glass.js, the same from both sides): the black channel on the floor's edge
  {
    const [a, b] = RAIL, y = Y1;
    m.pane({ ax: 1, c: y - 0.01, lo: a, hi: b, t: 0.02, z1: 1.03, tint: GLITTER, alpha: 0.3, bands: [{ z0: 0.05, z1: 0.98, c: [185, 188, 194], a: 0.55, grain: true }], bottom: 0.05, topRail: 0.05, topFrom: 0.5, topW: 0.015});
    m.block(a, b, y - 0.06, y);
  }
  // the tables: a thick top of rough pine (its grain), four square legs (a white strip down the outer face of
  for (const tx of TABLES) {
    const x0 = tx - TW / 2, x1 = tx + TW / 2, y0 = TY - TD / 2, y1 = TY + TD / 2, h = 0.76, th = 0.05, lg = 0.09, ins = 0.04;
    m.box(x0, x1, y0, y1, h - th, h, PINE, { grain: true, edge: "rgba(150,104,56,.9)" });
    const kr = seeded(Math.round(tx * 100)), marks = [];
    for (let k = 0; k < 9; k++) {
      const kx = x0 + 0.1 + kr() * (TW - 0.3), ky = y0 + 0.1 + kr() * (TD - 0.5), long = kr() < 0.5;
      const mark = [kx, kx + (long ? 0.03 : 0.05), ky, ky + (long ? 0.25 + kr() * 0.2 : 0.035)];
      if (marks.some(m => m[0] < mark[1] + 0.02 && mark[0] < m[1] + 0.02 && m[2] < mark[3] + 0.02 && mark[2] < m[3] + 0.02) )
        continue;
      marks.push(mark);
      m.box(mark[0], mark[1], mark[2], mark[3], h, h + 0.001, long ? PINE_D : KNOT);
    }
    for (const lx of [x0 + ins, x1 - ins - lg])
      for (const ly of [y0 + ins, y1 - ins - lg]) {
        m.box(lx, lx + lg, ly, ly + lg, 0, h - th, LEGC, { grain: true });
        const out = lx < tx ? lx - 0.003 : lx + lg; // the white strip
        m.box(out, out + 0.003, ly + 0.035, ly + 0.055, 0.02, h - th - 0.02, STRIP);
      }
    for (const ly of [y0 + ins, y1 - ins - 0.025])
      m.box(x0 + ins + lg, x1 - ins - lg, ly, ly + 0.025, h - th - 0.1, h - th, PINE_D); // the rails across
    for (const lx of [x0 + ins, x1 - ins - 0.025])
      m.box(lx, lx + 0.025, y0 + ins + lg, y1 - ins - lg, h - th - 0.1, h - th, PINE_D); // along
    m.end();
    m.block(x0, x1, y0, y1);
    for (const cy of CHAIR_Y)
      for (const s of [-1, 1]) {
        const cx = tx + s * 0.86;
        m.chair(cx, cy, { size: 0.42, style: "aframe" });
        m.place("desk", cx + (s < 0 ? 0.15 : -0.04), cy, { flip: true, back: s > 0 });
      }
  }
  // the bookshelf: two pine units against the east wall (open to the west), each a cabinet with two doors at its
  {
    const xb = XW - SHELF_D, r = seeded(88), H = 2.1, t = 0.025, levels = [0.55, 0.92, 1.29, 1.66];
    for (let k = 0; k < 2; k++) {
      const y0 = SHELF[k], y1 = SHELF[k + 1];
      m.box(xb, XW, y0, y0 + t, 0, H, PINE, { grain: true }); // the sides
      m.box(xb, XW, y1 - t, y1, 0, H, PINE, { grain: true });
      m.box(xb, XW, y0 + t, y1 - t, H - t, H, PINE, { grain: true }); // the top
      m.box(xb + 0.02, XW, y0 + t, y1 - t, 0, 0.04, PINE_D); // the plinth
      const ym = (y0 + y1) / 2; // the doors
      m.box(xb, xb + 0.02, y0 + t, ym - 0.002, 0.04, levels[0], PINE, { grain: true });
      m.box(xb, xb + 0.02, ym + 0.002, y1 - t, 0.04, levels[0], PINE, { grain: true });
      m.box(xb + 0.02, XW, ym - 0.002, ym + 0.002, 0.04, levels[0], PINE_D);
      for (const ky of [ym - 0.04, ym + 0.03]) m.box(xb - 0.012, xb, ky, ky + 0.01, 0.42, 0.48, [60, 56, 52]); // the knobs
      for (const lz of levels) m.box(xb, XW, y0 + t, y1 - t, lz, lz + t, PINE, { grain: true }); // the shelves
      for (let s = 0; s < levels.length; s++) {
        const z0 = levels[s] + t, zTop = (s + 1 < levels.length ? levels[s + 1] : H - t) - 0.02;
        let y = y0 + t + 0.02;
        const end = y1 - t - 0.02;
        if (k === 0 && s === 0) {
          m.box(xb + 0.08, xb + 0.22, y, y + 0.14, z0, z0 + 0.1, [176, 120, 80]);
          const g = [[0, 0.16, 0.1, 0.2], [0.02, 0.14, 0.2, 0.27], [-0.02, 0.18, 0.27, 0.33]];
          for (const [dx0, dw, za, zb] of g)
            m.box(xb + 0.04 + dx0, xb + 0.04 + dx0 + dw + 0.08, y - 0.02, y + 0.2, z0 + za, z0 + zb, [74, 128, 70]);
          m.box(xb + 0.01, xb + 0.04, y + 0.02, y + 0.16, z0 + 0.02, z0 + 0.2, [62, 112, 60]); // a stem hanging over
          y += 0.26;
        }
        while (y < end - 0.06) {
          const kind = r();
          if (kind < 0.25) {
            y += 0.06 + r() * 0.12;
            continue;
          } // a gap
          if (kind < 0.62) {
            const w = Math.min(end - y, 0.16 + r() * 0.08), n = 2 + Math.floor(r() * 5);
            let z = z0;
            for (let q = 0; q < n && z < zTop - 0.05; q++) {
              const bh = 0.025 + r() * 0.025, inset = r() * 0.03;
              m.box(xb + 0.04 + inset, XW - 0.03, y + inset * 0.5, y + w - inset * 0.5, z, Math.min(zTop, z + bh), BOOKS[Math.floor(r() * BOOKS.length)]);
              z += bh;
            }
            y += w + 0.02;
          } else {
            const n = 2 + Math.floor(r() * 6);
            for (let q = 0; q < n && y < end - 0.03; q++) {
              const bw = 0.022 + r() * 0.025, bh = Math.min(zTop - z0, 0.18 + r() * 0.08);
              m.box(xb + 0.05 + r() * 0.03, XW - 0.03, y, y + bw, z0, z0 + bh, BOOKS[Math.floor(r() * BOOKS.length)]);
              y += bw + 0.002;
            }
            y += 0.03;
          }
        }
      }
    }
    m.end();
    m.block(xb - 0.02, XW, SHELF[0], SHELF[2]);
  }
```

### A.2 booths.js (booths: floor 1; coat racks: both)

Calls: `booths(m)`; its rack `coatRack(m, { base: 14.77, dir: 1, y0: 8.97, y1: 10.02, bags: "booths" })`; second floor `coatRack(m, { base: 18.28, dir: -1, y0: 8.1, y1: 9.15, color: "#b8662f", t: 0.03 })`. The "backpack" bags are used by nobody now.

```ts
const OLIVE = "#5d6a30", OLIVE_DARK = "#4f5a28", OLIVE_SEAT = "#6a7838", PINK = "#d9cdc8", CREAM = "#ebe3d1", SKIRT = "#b6b0a5";
const STEEL = "#3a3d42", BAG = "#8e9196", BAG_BLACK = "#202226";
function booths(m, { x0 = 9.65, x1 = 14.75, back = 10.02, count = 3, depth = 1.05 } = {}) {
  const front = back - depth, H = 2.1, felt = { grain: true };
  const facing = [0, -1], tall = { ...felt, fold: "tall", facing }, roof = { ...felt, fold: "roof", facing };
  m.box(x0, x1, back - 0.06, back, 0.18, H, OLIVE_DARK, tall);
  m.box(x0, x1, front, back, H - 0.12, H, OLIVE, roof);
  m.box(x0, x1, front, front + 0.08, H - 0.2, H - 0.12, OLIVE, roof); // the band hangs a little lower at the front
  const pitch = (x1 - x0) / count, posts = [];
  for (let k = 0; k <= count; k++) posts.push(k === 0 ? x0 + 0.05 : k === count ? x1 - 0.05 : x0 + k * pitch);
  for (const p of posts) {
    m.box(p - 0.05, p + 0.05, front, back - 0.06, 0.18, H - 0.12, OLIVE, tall); // the post
    m.box(p - 0.06, p + 0.06, front + 0.03, back - 0.06, 0, 0.18, CREAM); // its cream foot
  }
  for (let k = 0; k < count; k++) {
    const l = posts[k] + 0.05, r = posts[k + 1] - 0.05;
    m.box(l, r, front + 0.07, back - 0.06, 0.06, 0.4, CREAM, { seatPiece: true }); // plinth
    m.box(l, r, front + 0.11, back - 0.06, 0, 0.06, SKIRT, { seatPiece: true }); // skirting
    m.box(l + 0.01, r - 0.01, front + 0.03, back - 0.12, 0.4, 0.49, OLIVE_SEAT, { ...felt, seatPiece: true }); // seat cushion
    for (const u of [0.3, 0.7]) m.place("desk", l + (r - l) * u, front + 0.42, { flip: false, back: true });
    m.box(l, r, back - 0.12, back - 0.06, 0.49, 0.92, OLIVE, felt);
    m.box(l, r, back - 0.11, back - 0.06, 0.94, 1.43, PINK, tall);
    m.box(l, r, back - 0.11, back - 0.06, 1.45, H - 0.14, PINK, tall);
    for (const [a, b] of [[l, l + 0.05], [r - 0.05, r]]) {
      m.box(a, b, front + 0.1, back - 0.12, 0.49, 0.92, OLIVE, felt);
      m.box(a, b, front + 0.1, back - 0.11, 0.94, 1.43, PINK, tall);
      m.box(a, b, front + 0.1, back - 0.11, 1.45, H - 0.22, PINK, tall);
    }
  }
  m.block(x0, x1, back - 0.2, back); // the back and the posts only: people walk in to sit down
  for (const p of posts) m.block(p - 0.06, p + 0.06, front, back);
}
// base: x of the wall's face; dir: +1 the arms reach to the east, -1 to the west
function coatRack(m, { base, dir = 1, y0, y1, color = STEEL, bags = null, t = 0.014 }) {
  const fins = Array.from({ length: 4 }, (_, k) => y1 - 0.05 - (k * (y1 - y0 - 0.1)) / 3);
  const U = (u0, u1) => [base + dir * u0, base + dir * u1];
  fins.forEach((y, f) => {
    const st = (f % 2) * 0.04, bar = (ua, ub, z0, z1) => {
        const [a, b] = U(ua, ub);
        m.box(a, b, y - t / 2, y + t / 2, z0, z1, color);
      };
    bar(0, 0.06, 0.04, 1.88 - st); // the spine (on the foot)
    bar(0.06, 0.62, 1.6 - st, 1.66 - st); // top arm …
    bar(0.58, 0.62, 1.66 - st, 1.74 - st); // … and its turned-up tip
    bar(0.06, 0.55, 0.98 - st, 1.03 - st); // middle arm
    bar(0.51, 0.55, 1.03 - st, 1.09 - st);
    bar(0.06, 0.45, 0.62 - st, 0.66 - st); // lower arms
    bar(0.41, 0.45, 0.66 - st, 0.71 - st);
    bar(0.06, 0.38, 0.4 - st, 0.44 - st);
    bar(-0.02, 0.56, 0, 0.04); // the foot
    bar(0.52, 0.56, 0.04, 0.08);
  });
  const yf = fins[fins.length - 1], felt = { grain: true };
  if (bags === "booths") {
    {
      const [a, b] = U(0.13, 0.47);
      m.box(a, b, yf - 0.1, yf - 0.018, 0.6, 0.9, BAG, felt);
    }
    for (const u of [0.18, 0.42]) {
      const [a, b] = U(u, u + 0.02);
      m.box(a, b, yf - 0.03, yf - 0.018, 0.9, 0.99, "#2a2c30");
    }
    {
      const [a, b] = U(0.14, 0.4);
      m.box(a, b, yf - 0.13, yf - 0.025, 0.36, 0.58, BAG_BLACK, felt);
    }
    for (const u of [0.17, 0.35]) {
      const [a, b] = U(u, u + 0.018);
      m.box(a, b, yf - 0.03, yf - 0.018, 0.58, 0.6, BAG_BLACK);
    }
  } else if (bags === "backpack") {
    const y = fins[1] + t / 2 + 0.004;
    {
      const [a, b] = U(0.24, 0.5);
      m.box(a, b, y, y + 0.25, 0.45, 0.93, BAG_BLACK, felt);
    }
    {
      const [a, b] = U(0.28, 0.46);
      m.box(a, b, y + 0.25, y + 0.28, 0.5, 0.76, "#2a2c30", felt);
    } // its front pocket
    {
      const [a, b] = U(0.33, 0.41);
      m.box(a, b, y, y + 0.04, 0.93, 1.0, BAG_BLACK);
    } // the loop over the arm
  }
  const [ra, rb] = U(-0.02, 0.62);
  m.block(Math.min(ra, rb), Math.max(ra, rb), y0, y1);
}
```

### A.3 ceo.js (floor 1)

`plant` gives also the stand and the pot (plants.js).

```ts
const DESK = { x0: 19.37, x1: 20.77, y0: 0.81, y1: 1.51, h: 0.74 };
const WHITE = [240, 240, 236], STEEL = [28, 28, 31], PANEL = [176, 178, 180], MAT = [58, 40, 34], SILVER = [196, 199, 204];
  {
    const { x0, x1, y0, y1, h } = DESK, ym = (y0 + y1) / 2, th = 0.025;
    m.box(x0, x1, y0, y1, h - th, h, WHITE, { edge: "rgba(170,170,166,.9)" });
    for (const lx of [x0 + 0.12, x1 - 0.18]) {
      m.box(lx, lx + 0.06, y0 + 0.04, y1 - 0.04, 0, 0.035, STEEL); // the foot
      m.box(lx + 0.005, lx + 0.055, ym - 0.03, ym + 0.03, 0.035, h - th - 0.04, STEEL); // the column
      m.box(lx, lx + 0.06, y0 + 0.06, y1 - 0.06, h - th - 0.04, h - th, STEEL); // the bracket under the top
    }
    m.box(x0 + 0.18, x1 - 0.18, ym - 0.02, ym + 0.02, h - th - 0.04, h - th, STEEL); // the beam
    m.box(x0 + 0.2, x1 - 0.2, y1 - 0.06, y1 - 0.045, 0.28, h - th - 0.04, PANEL); // the modesty panel (the room's side)
    m.box(x0 + 0.3, x1 - 0.35, y0 + 0.08, y0 + 0.42, h, h + 0.003, MAT); // the mat
    const mx = (x0 + x1) / 2;
    m.box(mx + 0.32, mx + 0.36, y1 - 0.12, y1 - 0.08, h, h + 0.42, STEEL); // the pole
    m.box(mx - 0.05, mx + 0.32, y1 - 0.12, y1 - 0.09, h + 0.36, h + 0.39, STEEL); // the arm
    m.box(mx - 0.3, mx + 0.3, y1 - 0.2, y1 - 0.15, h + 0.2, h + 0.56, SILVER); // the screen's back
    m.box(mx - 0.29, mx + 0.29, y1 - 0.205, y1 - 0.2, h + 0.21, h + 0.55, [20, 22, 26]); // its glass, to the chair
    m.end();
    m.block(x0, x1, y0, y1);
  }
  const stands = [{ x: 18.96, y: 0.88, h: 1.05, kind: "zz", seed: 3 }, { x: 18.96, y: 1.18, h: 0.9, kind: "spider", seed: 5 }, { x: 18.96, y: 1.48, h: 0.75, kind: "syngonium", seed: 7 }, { x: 21.0, y: 1.07, h: 1.1, kind: "pothos", seed: 11 }, { x: 21.0, y: 1.42, h: 0.85, kind: "pothos", seed: 13, size: 0.8 }];
  for (const s of stands) {
    m.plant({ ...s, w: 0.3 });
    m.block(s.x - 0.16, s.x + 0.16, s.y - 0.16, s.y + 0.16);
  }
  m.plant({ x: DESK.x0 + 0.2, y: DESK.y1 - 0.18, h: DESK.h, w: 0, p: 0.13, ph: 0.12, kind: "syngonium", seed: 17, size: 0.55}) /* the leaves only: the pot is its own box below */;
  {
    const x = DESK.x0 + 0.2, y = DESK.y1 - 0.18, q = 0.065, z = DESK.h;
    m.box(x - q, x + q, y - q, y + q, z + 0.003, z + 0.12, [36, 38, 42]);
    m.end();
  }
  {
    const x0 = 20.47, x1 = 20.8, y0 = 0.11, y1 = 0.5, h = 0.6;
    m.box(x0, x1, y0, y1, 0.02, h, WHITE, { edge: "rgba(170,170,166,.9)" });
    for (const z of [0.2, 0.4]) m.box(x0 + 0.01, x1 - 0.01, y1, y1 + 0.003, z - 0.004, z + 0.004, [200, 200, 196]);
    for (const z of [0.12, 0.31, 0.5])
      m.box((x0 + x1) / 2 - 0.08, (x0 + x1) / 2 + 0.08, y1 + 0.003, y1 + 0.02, z - 0.008, z + 0.008, [150, 152, 156]);
    for (const [cx, cy] of [[x0 + 0.04, y0 + 0.04], [x1 - 0.06, y0 + 0.04], [x0 + 0.04, y1 - 0.06], [x1 - 0.06, y1 - 0.06]])
      m.box(cx, cx + 0.02, cy, cy + 0.02, 0, 0.02, [60, 60, 64]);
    m.end();
    m.block(x0, x1, y0, y1);
  }
  m.plant({ x: 20.37, y: 0.22, h: 0, p: 0.15, ph: 0.13, kind: "spider", seed: 29, size: 0.55 });
  m.block(20.29, 20.45, 0.14, 0.3);
  m.plant({ x: 20.98, y: 0.27, h: 0, p: 0.3, ph: 0.3, kind: "dracaena", seed: 19 });
  m.block(20.82, 21.14, 0.11, 0.43);
  m.plant({ x: 21.3, y: 0.23, h: 0, p: 0.2, ph: 0.16, kind: "spider", seed: 23, size: 0.9 });
  m.block(21.19, 21.41, 0.12, 0.34);
```

### A.4 chair.js: chairs in their own frame, box(u0, u1, v0, v1, z0, z1, rgb)

```ts
const FRAME = [32, 33, 37], SEAT = [70, 72, 78], CUSHION = [84, 86, 93], BACK = [74, 76, 83], METAL = [120, 124, 132];
function officeChair(m, tint = null) {
  m.box(-0.15, 0.165, -0.016, 0.016, 0.02, 0.07, FRAME);
  m.box(-0.016, 0.016, 0.016, 0.17, 0.02, 0.07, FRAME);
  m.box(-0.016, 0.016, -0.17, -0.016, 0.02, 0.07, FRAME);
  m.box(-0.022, 0.022, -0.022, 0.022, 0.07, 0.42, METAL);
  m.box(-0.16, 0.19, -0.2, 0.2, 0.42, 0.5, SEAT);
  for (const s of [-1, 1]) {
    const v0 = s > 0 ? 0.2 : -0.23, v1 = s > 0 ? 0.23 : -0.2;
    m.box(-0.03, 0.01, v0, v1, 0.47, 0.62, FRAME);
    m.box(-0.11, 0.1, v0 - 0.005, v1 + 0.005, 0.62, 0.65, FRAME);
  }
  // the back piece: the spine up from behind the seat, the padded back leaning back a little and narrowing to its top
  m.box(-0.205, -0.175, -0.03, 0.03, 0.44, 0.55, FRAME);
  const back = tint || BACK, mid = tint ? tint.map(c => Math.min(255, c * 1.1)) : CUSHION;
  m.box(-0.212, -0.167, -0.19, 0.19, 0.55, 0.72, back);
  m.box(-0.218, -0.173, -0.185, 0.185, 0.72, 0.88, mid);
  m.box(-0.225, -0.18, -0.15, 0.15, 0.88, 0.96, back);
  if (tint) {
    const dk = tint.map(c => c * 0.62);
    for (const [w, z0, z1] of [[0.12, 0.735, 0.865], [0.06, 0.765, 0.835]]) {
      m.box(-0.173, -0.1715, -w, w, z1 - 0.014, z1, dk);
      m.box(-0.173, -0.1715, -w, w, z0, z0 + 0.014, dk);
      m.box(-0.173, -0.1715, -w, -w + 0.014, z0 + 0.014, z1 - 0.014, dk);
      m.box(-0.173, -0.1715, w - 0.014, w, z0 + 0.014, z1 - 0.014, dk);
    }
  }
}
function gamingChair(m) {
const G_GREEN = [52, 74, 60], G_DARK = [36, 52, 42], G_QUILT = [78, 104, 86], G_FRAME = [26, 27, 29];
  m.box(-0.19, 0.2, -0.018, 0.018, 0.02, 0.075, FRAME);
  m.box(-0.018, 0.018, 0.018, 0.2, 0.02, 0.075, FRAME);
  m.box(-0.018, 0.018, -0.2, -0.018, 0.02, 0.075, FRAME);
  m.box(-0.025, 0.025, -0.025, 0.025, 0.075, 0.4, METAL);
  m.box(-0.19, 0.22, -0.2, 0.2, 0.4, 0.46, G_FRAME); // the pan under the cushion
  m.box(-0.19, 0.22, -0.26, -0.2, 0.4, 0.53, G_DARK); // the bolsters
  m.box(-0.19, 0.22, 0.2, 0.26, 0.4, 0.53, G_DARK);
  m.box(-0.19, 0.22, -0.2, 0.2, 0.46, 0.5, G_GREEN); // the cushion
  for (let u = -0.14; u < 0.2; u += 0.08) m.box(u, u + 0.012, -0.18, 0.18, 0.5, 0.503, G_QUILT); // quilting, across
  for (const s of [-1, 1]) {
    const v0 = s > 0 ? 0.27 : -0.31, v1 = s > 0 ? 0.31 : -0.27;
    m.box(-0.06, -0.02, v0, v1, 0.45, 0.64, FRAME); // the arm's post
    m.box(-0.16, 0.12, v0 - 0.005, v1 + 0.005, 0.64, 0.675, [44, 46, 50]); // its pad
  }
  // the back: tall, leaning back a little; black wings at its sides, the green middle quilted
  const blocks = [[0.5, 0.84, 0, 0.26], [0.84, 1.18, 0.014, 0.245], [1.18, 1.5, 0.028, 0.215]]; // [z0, z1, how far back, half width]
  for (const [z0, z1, b, w] of blocks) {
    const ua = -0.3 - b, ub = -0.2 - b;
    m.box(ua, ub, -w, -0.17, z0, z1, G_DARK); // the wings
    m.box(ua, ub, 0.17, w, z0, z1, G_DARK);
    m.box(ua, ub - 0.02, -0.17, 0.17, z0, z1, G_GREEN); // the middle (a little back from the wings)
  }
  for (let z = 0.6; z < 1.12; z += 0.09) m.box(-0.2195, -0.219, -0.16, 0.16, z, z + 0.012, G_QUILT); // quilting
  for (const s of [-1, 1]) m.box(-0.2475, -0.247, s > 0 ? 0.05 : -0.12, s > 0 ? 0.12 : -0.05, 1.27, 1.36, [14, 14, 16]); // the slots
  m.box(-0.2475, -0.247, -0.04, 0.04, 1.4, 1.45, [120, 124, 130]); // the badge
}
function nestChair(m, black = false) {
const N_WHITE = [236, 236, 232], N_SEAT = [150, 150, 152], N_PAD = [30, 30, 33], N_RIM = [64, 66, 72];
  for (const s of [-1, 1]) {
    const v0 = s > 0 ? 0.185 : -0.215, v1 = v0 + 0.03;
    m.box(-0.15, -0.125, v0 + 0.005, v1 - 0.005, 0, 0.4, N_WHITE); // the rear leg
    m.box(0.145, 0.17, v0 + 0.005, v1 - 0.005, 0, 0.4, N_WHITE); // the front leg
    m.box(-0.16, 0.18, v0, v1, 0.4, 0.43, N_WHITE); // the rail
    m.box(-0.06, -0.035, v0 + 0.005, v1 - 0.005, 0.43, 0.62, N_WHITE); // the arm's post
    m.box(-0.13, 0.1, v0 - 0.008, v1 + 0.008, 0.62, 0.65, N_PAD); // its pad
  }
  m.box(-0.16, 0.18, -0.185, 0.185, 0.41, 0.48, N_SEAT); // the seat
  // the back: the white uprights at its sides, the rim, the mesh in it
  for (const s of [-1, 1]) m.box(-0.215, -0.19, s > 0 ? 0.18 : -0.205, s > 0 ? 0.205 : -0.18, 0.43, 0.88, N_WHITE);
  m.box(-0.225, -0.2, -0.18, 0.18, 0.52, 0.9, black ? [26, 26, 29] : N_RIM); // the rim
  m.box(-0.2, -0.19, -0.15, 0.15, 0.55, 0.87, black ? [40, 40, 44] : [172, 174, 178]); // the mesh
}
function cantileverChair(m, black = false) {
const C_TUBE = [196, 198, 204], C_WHITE = [238, 238, 236], C_GREY = [146, 148, 152];
  const TUBE = black ? [34, 34, 37] : C_TUBE, SHELL = black ? [28, 28, 31] : C_WHITE, PAD = black ? [44, 44, 48] : C_GREY;
  for (const s of [-1, 1]) {
    const v0 = s > 0 ? 0.19 : -0.215, v1 = v0 + 0.025;
    m.box(-0.155, 0.18, v0, v1, 0, 0.025, TUBE);
    m.box(0.15, 0.175, v0, v1, 0.025, 0.38, TUBE); // up at the front
    m.box(-0.12, 0.15, v0, v1, 0.355, 0.38, TUBE); // back under the seat
    m.box(-0.08, -0.055, v0, v1, 0.47, 0.6, SHELL); // the arm's post
    m.box(-0.13, 0.08, v0 - 0.005, v1 + 0.005, 0.6, 0.63, SHELL); // the arm
  }
  m.box(0.18, 0.205, -0.215, 0.215, 0, 0.025, TUBE); // the bar across
  m.box(-0.15, 0.17, -0.19, 0.19, 0.38, 0.4, SHELL); // the seat's shell
  m.box(-0.15, 0.17, -0.19, 0.19, 0.4, 0.47, PAD); // the seat
  // the back: the white shell, the grey panel in it (towards the sitter), the grey rim on top
  m.box(-0.23, -0.185, -0.2, 0.2, 0.42, 0.95, SHELL);
  m.box(-0.185, -0.175, -0.15, 0.15, 0.56, 0.9, PAD);
  m.box(-0.232, -0.183, -0.18, 0.18, 0.95, 0.975, PAD);
}
function shellChair(m, rgb = [240, 240, 238], high = false) {
const S_CHROME = [196, 198, 204];
  const sh = rgb.map(c => c * 0.86), h = high ? 0.72 : 0.43;
  if (high) {
    for (const s of [-1, 1]) {
      const v0 = s > 0 ? 0.17 : -0.19, v1 = v0 + 0.02;
      m.box(-0.15, 0.17, v0, v1, 0, 0.02, S_CHROME); // the sled's runner
      for (const u of [-0.14, 0.14]) m.box(u, u + 0.02, v0, v1, 0.02, h, S_CHROME); // its uprights
    }
    m.box(0.14, 0.16, -0.17, 0.17, 0.28, 0.3, S_CHROME); // the bar for the feet
  } else {
    for (const u of [-0.14, 0.13]) for (const v of [-0.18, 0.16]) m.box(u, u + 0.02, v, v + 0.02, 0, h, S_CHROME); // the legs
  }
  m.box(-0.16, 0.18, -0.2, 0.2, h, h + 0.04, rgb); // the shell's seat
  m.box(-0.16, 0.16, -0.18, 0.18, h + 0.04, h + 0.05, sh); // its dip
  const top = high ? 0.2 : 0.42;
  m.box(-0.205, -0.17, -0.19, 0.19, h + 0.02, h + top * 0.55, rgb);
  m.box(-0.215, -0.175, -0.21, 0.21, h + top * 0.55, h + top, rgb);
}
function aFrameChair(m) {
const A_OAK = [196, 138, 74], A_SHELL = [58, 60, 66], A_PAD = [72, 74, 80];
  const n = 6, step = 0.42 / n;
  for (const s of [-1, 1]) {
    const v0 = s > 0 ? 0.18 : -0.215, v1 = v0 + 0.035;
    for (let k = 0; k < n; k++) {
      const front = 0.15 - k * 0.02, back = -0.14 + k * 0.018;
      m.box(front - 0.02, front + 0.02, v0, v1, k * step, (k + 1) * step, A_OAK);
      m.box(back - 0.02, back + 0.02, v0, v1, k * step, (k + 1) * step, A_OAK);
    }
    m.box(-0.104 + 0.02, 0.11 - 0.02, v0, v1, 0.15, 0.18, A_OAK); // the bar across
    m.box(-0.08, 0.1, v0, v1, 0.42, 0.45, A_OAK); // the rail
  }
  m.box(-0.16, 0.2, -0.235, 0.235, 0.45, 0.47, A_SHELL);
  m.box(-0.15, 0.19, -0.22, 0.22, 0.47, 0.5, A_PAD);
  // the back: the shell curving round (its middle further back and higher), the padding towards the sitter
  m.box(-0.235, -0.205, -0.15, 0.15, 0.47, 0.8, A_SHELL);
  for (const s of [-1, 1]) m.box(-0.215, -0.185, s > 0 ? 0.15 : -0.245, s > 0 ? 0.245 : -0.15, 0.47, 0.75, A_SHELL);
  m.box(-0.205, -0.19, -0.14, 0.14, 0.52, 0.77, A_PAD);
}
```

### A.5 darthvader.js (floor 2)

`iceCream(a, h)`: the print of the bean bag, a round it 0..1, h up it in metres (0..0.989 = 0.86*1.15).

```ts
const GREEN = "#1e4e38", SKIRT_G = [36, 58, 47];
const X0 = 7.4, X1 = 12.7, Y0 = 7.7, Y1 = 11.1, FACE = 0.07, L = 0.015;
const WF = X0 + FACE, EF = X1 - FACE, NF = Y0 + 0.05;
const GLASS = [X0 + FACE, X1 - FACE], G0 = 11.06, G1 = 11.12;
const TABLE = [8.4, 11.42, 8.7, 9.9], CHAIR_X = [8.68, 9.29, 9.9, 10.51, 11.12], CHAIR_Y = [8.35, 10.24], BAG = [12.24, 10.66];
const COL = [12.25, 8.8, 9.8];
const CHAR = [46, 48, 52], CHALK = [228, 224, 210], PINK = [232, 128, 156], YELLOW = [238, 202, 84], TEAL = [96, 176, 172], BROWN = [150, 96, 60];
function iceCream(a, h) {
  const U = a * 2.7, V = h;
  const row = Math.floor(V / 0.15), sh = (row % 2) * 0.13, col = Math.floor((U + sh) / 0.26);
  const lu = (U + sh) / 0.26 - col, lv = V / 0.15 - row, kind = (((col * 5 + row * 7) % 8) + 8) % 8;
  switch (kind) {
    case 0:
    case 4:
      return lv > 0.35 && lv < 0.62 && lu > 0.1 && lu < 0.9 && Math.floor(lu * 11) % 3 ? CHALK : CHAR; // a line in script
    case 1:
      return lv > 0.25 && lv < 0.75 && Math.floor(lu * 9) % 2 && Math.floor(lv * 6) % 2 ? CHALK : CHAR; // a list with prices
    case 2: {
      const sc = Math.hypot((lu - 0.5) * 1.3, lv - 0.68);
      if (sc < 0.2) return PINK;
      if (lv < 0.5 && lv > 0.1 && Math.abs(lu - 0.5) < (lv - 0.1) * 0.5) return YELLOW;
      return CHAR;
    }
    case 3:
      return lv > 0.3 && lv < 0.7 && lu > 0.15 && lu < 0.85 ? (Math.floor(lu * 8) % 2 ? YELLOW : CHAR) : CHAR; // a title in yellow
    case 5:
      return Math.hypot((lu - 0.5) * 1.3, lv - 0.5) < 0.28 ? (lv > 0.5 ? TEAL : BROWN) : CHAR; // a sundae
    case 6:
      return lv > 0.4 && lv < 0.6 && lu > 0.05 && lu < 0.95
        ? CHALK
        : lv > 0.62 && lv < 0.7 && lu > 0.3 && lu < 0.7
          ? CHALK
          : CHAR; // "Ice Cream", underlined
    default:
      return Math.hypot((lu - 0.3) * 1.3, lv - 0.5) < 0.16
        ? PINK
        : Math.hypot((lu - 0.7) * 1.3, lv - 0.5) < 0.16
          ? TEAL
          : CHAR; // scoops
  }
}
  m.flat(WF, NF, EF, G0, "#57514d");
  const fr = seeded(303);
  for (let x = WF; x < EF - 0.05; x += 0.6)
    for (let y = NF; y < G0 - 0.05; y += 0.6) {
      if (fr() < 0.45)
        m.flat(x + 0.1 + fr() * 0.2, y + 0.08 + fr() * 0.2, Math.min(EF, x + 0.35 + fr() * 0.2), Math.min(G0, y + 0.3 + fr() * 0.2), fr() < 0.5 ? "#5d5752" : "#514b47");
    }
  for (let x = WF + 0.6; x < EF; x += 0.6) m.flat(x, NF, x + 0.012, G0, "#48433f");
  for (let y = NF + 0.6; y < G0; y += 0.6) m.flat(WF, y, EF, y + 0.012, "#48433f");
  // the linings: green on the west wall and the east one (cut round the column: app.js paints the column green and
  const [cx0, cy0, cy1] = COL;
  m.lining(WF, WF + L, NF, G0, "#f3f3f0", "w");
m.lining(EF - L, EF, NF, cy0, GREEN, "e");
m.lining(EF - L, EF, cy1, G0, GREEN, "e"); // the board
  {
    const f = WF + L, wat = (u0, u1, z0, z1, d0, d1, c) => m.box(f + d0, f + d1, u0, u1, z0, z1, c);
    wat(NF, G0, 0, 2.38, 0, 0.001, [244, 244, 241]);
    wat(NF, G0, 0, 0.06, 0.001, 0.006, [108, 102, 96]);
    const r = seeded(91), marks = [];
    for (let k = 0; k < 26; k++) {
      const y0 = NF + 0.2 + r() * (G0 - NF - 0.6), z0 = 0.7 + r() * 1.25, w = 0.08 + r() * 0.35, h = 0.03 + r() * 0.09;
      const m = [y0, y0 + w, z0, z0 + h];
      if (marks.some(q => q[0] < m[1] && m[0] < q[1] && q[2] < m[3] && m[2] < q[3])) continue;
      marks.push(m);
      wat(m[0], m[1], m[2], m[3], 0.001, 0.0015, r() < 0.6 ? [237, 237, 234] : [230, 230, 226]);
    }
    m.end({ wall: "w" });
    const e = EF - L;
    m.box(e - 0.005, e, NF, cy0, 0, 0.06, SKIRT_G);
    m.box(e - 0.005, e, cy1, G0, 0, 0.06, SKIRT_G);
    // the east wall: the TV on its pole from the ceiling, the tripod folded by it, the holder of pens and keys
    const at = (u0, u1, z0, z1, d0, d1, c) => m.box(e - d1, e - d0, u0, u1, z0, z1, c);
    const ty0 = 7.8, ty1 = 8.62;
    at(ty0, ty1, 1.28, 1.86, 0.02, 0.07, [22, 22, 25]); // the TV
    at(ty0 + 0.03, ty1 - 0.03, 1.31, 1.83, 0.07, 0.073, [40, 42, 48]); // its screen
    at(ty0 + 0.1, ty0 + 0.36, 1.62, 1.76, 0.073, 0.075, [62, 64, 72]); // the light on it
    at((ty0 + ty1) / 2 - 0.02, (ty0 + ty1) / 2 + 0.02, 1.86, 2.38, 0.03, 0.07, [30, 30, 33]); // the pole
    at(8.69, 8.72, 0.05, 1.5, 0.02, 0.05, [34, 34, 38]); // the tripod, folded
    at(8.67, 8.74, 0, 0.05, 0.01, 0.08, [34, 34, 38]);
    at(cy1 + 0.25, cy1 + 0.37, 1.1, 1.22, 0.001, 0.08, [24, 24, 27]); // the holder
    at(cy1 + 0.27, cy1 + 0.3, 1.22, 1.34, 0.02, 0.05, [210, 210, 210]);
    at(cy1 + 0.31, cy1 + 0.35, 1.18, 1.3, 0.02, 0.06, [150, 106, 70]);
    m.end({ wall: "e" });
  }
  // the south glass (glass.js, the same from both sides): the black rail at the floor
  {
    const [a, b] = GLASS, seams = [];
    for (let x = a + 1.0; x < b - 0.2; x += 1.03) seams.push([x - 0.006, x + 0.006, [150, 168, 164]]);
    m.pane({ ax: 1, c: (G0 + G1) / 2, lo: a, hi: b, t: G1 - G0, n: [0, 1], tint: "#cfe7df", bands: [{ z0: 0.05, z1: 1.3, c: [208, 228, 220] }, { z0: 1.3, z1: 1.32, c: [180, 196, 190], a: 0.8 }], bottom: 0.05, posts: seams});
  }
  const q = 0.03, name = (text, top) => ({ text, u0: 10.0, u1: 10.0 + 29 * q, top, q, c: [240, 244, 242] });
  m.mark({ ax: 1, c: Y0, u: 10.4, texts: [name("DARTH", 1.22), name("VADER", 0.98)] });
  // the table: two white tables pushed together (the seam between them), slim white legs at the corners
  {
    const [x0, x1, y0, y1] = TABLE, h = 0.74, xm = (x0 + x1) / 2;
    for (const [a, b] of [[x0, xm - 0.002], [xm + 0.002, x1]]) {
      m.box(a, b, y0, y1, h - 0.03, h, [244, 244, 241], { edge: "rgba(170,170,166,.9)" });
      for (const x of [a + 0.04, b - 0.08])
        for (const y of [y0 + 0.04, y1 - 0.08]) m.box(x, x + 0.04, y, y + 0.04, 0, h - 0.03, [226, 226, 224]);
    }
    m.box(9.6, 9.84, 9.2, 9.34, h, h + 0.1, [236, 230, 212]); // the tissues
    m.box(9.68, 9.76, 9.24, 9.3, h + 0.1, h + 0.15, [252, 252, 252]);
    m.box(10.2, 10.36, 9.45, 9.49, h, h + 0.02, [24, 24, 27]); // the remote
    for (const x of CHAIR_X)
      for (const [, face] of [[CHAIR_Y[0], -1], [CHAIR_Y[1], 1]]) {
        const ly = face < 0 ? y0 + 0.14 : y1 - 0.14, lx = x;
        if (Math.abs(lx - 9.72) < 0.3 && Math.abs(ly - 9.27) < 0.3) continue; // (not over the tissues)
        m.laptop(lx, ly, h, face < 0 ? "s" : "n");
       
      }
    m.end();
    m.block(x0, x1, y0, y1);
    for (const x of CHAIR_X)
      for (const y of CHAIR_Y) m.chair(x, y, { style: "cantilever" });
  }
  // the bean bag in the south-east corner, its ice-cream print
  {
    const [cx, cy] = BAG, R = 0.38;
    m.beanBag(cx, cy, iceCream);
    m.block(cx - R, cx + R, cy - R, cy + R);
  }
```

### A.6 entrance.js (floor 1)

```ts
const WALL = 19.6, FACE = 19.49, DOOR = [17.9, 18.75], DOOR_H = 2.12, COLUMN = [18.83, 19.49, FACE - 0.5, FACE];
const BOARD = { x0: 20.0, x1: 21.55, y: FACE - 0.45, z0: 0.8, z1: 1.9, foot: 0.28 };
const STEEL = [24, 24, 27];
  {
    const [a, b] = DOOR;
    m.pane({ ax: 1, c: WALL, lo: a, hi: b, t: 0.05, z1: DOOR_H, n: [0, 1], zMax: DOOR_H, tint: "#b9cdd4", alpha: 0.55, bottom: 0.1, topRail: 0.06, topFrom: 0, ends: 0.06, rails: [[1.02, 1.06]], handles: [{ u: b - 0.16, z0: 0.75, z1: 1.55 }]});
  }
  {
    const { x0, x1, y, z0, z1, foot } = BOARD;
    m.pane({ ax: 1, c: y, lo: x0, hi: x1, z0, z1, t: 0.012, tint: "#cfe4ea", alpha: 0.5, bottom: 0.025, topRail: 0.025, topFrom: 0, ends: 0.025});
    for (const [u0, u1] of [[x0 - 0.045, x0 - 0.005], [x1 + 0.005, x1 + 0.045]]) {
      const um = (u0 + u1) / 2;
      m.box(u0, u1, y - 0.02, y + 0.02, 0.075, 2.0, STEEL); // the upright
      m.box(um - 0.02, um + 0.02, y - foot, y + foot, 0.045, 0.075, STEEL); // the foot across
      for (const s of [-1, 1])
        m.box(um - 0.018, um + 0.018, y + s * (foot - 0.04) - 0.02, y + s * (foot - 0.04) + 0.02, 0, 0.045, [40, 40, 44]); // its castors
      m.end();
    }
    m.block(x0 - 0.05, x1 + 0.05, y - foot, y + foot);
  }
```

### A.7 fence.js (floor 1)

The builder sorts each pair, so `face` -1 works too.

```ts
const PANEL = [62, 62, 67], WALNUT = [138, 88, 52], WALNUT_TOP = [156, 102, 62];
  // makeFence(m, x0, y0, x1, y1, face = 1): the footprint of the plan's item, metres
  const a = x0, b = x1, c = (y0 + y1) / 2, H = 1.05, t = 0.07; // t: half the panel's thickness
  const out = v => c + face * v; // a distance out to the hall's side
  m.box(a + 0.03, b - 0.03, c - t, c + t, 0, H - 0.035, PANEL);
  m.box(a, a + 0.03, c - t - 0.01, c + t + 0.01, 0, H - 0.035, WALNUT);
  m.box(b - 0.03, b, c - t - 0.01, c + t + 0.01, 0, H - 0.035, WALNUT);
  m.box(a - 0.01, b + 0.01, c - t - 0.03, c + t + 0.03, H - 0.035, H, WALNUT_TOP, { edge: "rgba(90,56,30,.8)" });
  const n = Math.max(2, Math.round((b - a) / 1.45)), step = (b - a) / n;
  const heights = [[0.62, 0.44], [0.5, 0.7], [0.72, 0.52], [0.46, 0.64], [0.66, 0.48], [0.56, 0.74]];
  for (let k = 1; k < n; k++) {
    const x = a + k * step, [hl, hr] = heights[k % heights.length];
    m.box(x - 0.035, x + 0.035, out(t), out(t + 0.03), 0, H - 0.035, WALNUT);
    m.box(x - 0.035 - 0.3, x - 0.035, out(t), out(t + 0.1), hl, hl + 0.025, WALNUT);
    m.box(x + 0.035, x + 0.035 + 0.26, out(t), out(t + 0.1), hr, hr + 0.025, WALNUT);
  }
```

### A.8 hack.js (floor 1)

`hackerCells(56)`: 56 x 56 cells, x and y 0..1 from the top left.

```ts
const WHITE = [242, 242, 238], BLACK = [26, 26, 29], INK = [24, 24, 26];
const FACE = 10.1 - 0.07; // the wall's face on the passage's side
const SHELF = [5.28, 5.73], SHELF_BACK = 10.45, DESK = [5.85, 9.6], CHAIRS = [6.15, 6.85, 7.55, 8.25, 8.95];
const HOOD = [[0.5, 0], [0.6, 0.015], [0.69, 0.08], [0.74, 0.19], [0.76, 0.31], [0.79, 0.44], [0.85, 0.58], [0.91, 0.72], [0.97, 0.86], [1, 0.97], [0.5, 0.97], [0.43, 0.9], [0.4, 0.79], [0.41, 0.69], [0.33, 0.68], [0.25, 0.68], [0.2, 0.655], [0.19, 0.62], [0.25, 0.56], [0.31, 0.5], [0.36, 0.44], [0.34, 0.37], [0.31, 0.29], [0.31, 0.19], [0.35, 0.1], [0.42, 0.035]];
const LAPTOP = [[0.01, 0.43], [0.14, 0.405], [0.2, 0.655], [0.07, 0.68]];
const LAPTOP_BASE = [[0.07, 0.68], [0.2, 0.655], [0.42, 0.69], [0.3, 0.715]];
const LINES = [[[0.49, 0.03], [0.41, 0.08], [0.36, 0.17], [0.355, 0.27], [0.38, 0.35], [0.41, 0.41]], [[0.56, 0.36], [0.53, 0.47], [0.52, 0.6]], [[0.63, 0.4], [0.62, 0.52], [0.66, 0.68], [0.7, 0.8]], [[0.71, 0.5], [0.75, 0.66], [0.83, 0.82]], [[0.47, 0.62], [0.5, 0.75], [0.49, 0.88]], [[0.44, 0.47], [0.36, 0.55], [0.3, 0.61]], [[0.155, 0.41], [0.215, 0.655], [0.4, 0.685]], [[0.24, 0.6], [0.27, 0.64]], [[0.28, 0.58], [0.31, 0.62]], [[0.32, 0.57], [0.35, 0.61]]]; // the hood's rim the sleeve the laptop's edge the fingers
const inPoly = (pts, x, y) => {
  let r = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) r = !r;
  }
  return r;
};
const nearLine = (pl, x, y, w) =>
  pl.some((p, k) => {
    if (!k) return false;
    const [ax, ay] = pl[k - 1], [bx, by] = p, dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(x - ax - t * dx, y - ay - t * dy) < w;
  });
function hackerCells(n) {
  const rows = [];
  for (let r = 0; r < n; r++) {
    let row = "";
    for (let c = 0; c < n; c++) {
      const x = (c + 0.5) / n, y = (r + 0.5) / n;
      const ink = (inPoly(HOOD, x, y) || inPoly(LAPTOP, x, y) || inPoly(LAPTOP_BASE, x, y)) &&
        !LINES.some(l => nearLine(l, x, y, 0.011));
      row += ink ? "#" : ".";
    }
    rows.push(row);
  }
  return rows;
}
const HACKER = hackerCells(56);
const GLYPH = {
  H: ["101", "101", "111", "101", "101"], A: ["010", "101", "111", "101", "101"], C: ["011", "100", "100", "100", "011"], K: ["101", "101", "110", "101", "101"], T: ["111", "010", "010", "010", "010"], E: ["111", "100", "110", "100", "111"], L: ["100", "100", "100", "100", "111"], I: ["1", "1", "1", "1", "1"], M: ["10001", "11011", "10101", "10001", "10001"], S: ["011", "100", "010", "001", "110"], " ": ["0", "0", "0", "0", "0"], };
  for (const [p, q] of [[5.1, SHELF[0]], [SHELF[1], 9.62]]) m.lining(p, q, FACE - 0.02, FACE, "#eee8da", "s");
  // the mural, on the lining (x falls to the west: left to right as seen facing the wall)
  {
    const f = FACE - 0.02, at = (x0, x1, z0, z1) => m.box(x0, x1, f - 0.004, f, z0, z1, INK);
    const p = 1.25 / HACKER.length, east = 7.32, top = 2.28;
    HACKER.forEach((row, r) => {
      let c = 0;
      while (c < row.length) {
        if (row[c] !== "#") {
          c++;
          continue;
        }
        let e = c;
        while (e < row.length && row[e] === "#") e++;
        at(east - e * p, east - c * p, top - (r + 1) * p, top - r * p);
        c = e;
      }
    });
    const q = 0.026, start = 8.75, base = 1.62, word = "HACK THE LIMITS", jit = [0, 0.004, -0.003, 0.002, 0, -0.004, 0.003, 0, 0.002, -0.002, 0.004, 0, -0.003, 0.002, 0];
    let g = 0;
    [...word].forEach((ch, n) => {
      const rows = GLYPH[ch], w = rows[0].length;
      rows.forEach((row, r) => {
        let c = 0;
        while (c < w) {
          if (row[c] !== "1") {
            c++;
            continue;
          }
          let e = c;
          while (e < w && row[e] === "1") e++;
          const zt = base + 5 * q - r * q + jit[n % jit.length];
          at(start - (g + e) * q, start - (g + c) * q, zt - q, zt);
          c = e;
        }
      });
      g += w + 1;
    });
    m.end({ wall: "s" });
  }
  // the open shelf by the door: white sides, top, back and shelves, the black upright in the middle
  {
    const [x0, x1] = SHELF, y0 = FACE - 0.02, y1 = SHELF_BACK, h = 2.0, mid = (x0 + x1) / 2;
    const COLUMN = [77, 72, 68], c = 0.03;
    m.box(x0, x1, y0, y1, 0, 0.08, COLUMN);
    m.box(x0, x0 + c, y0, y1, 0.08, 2.38, COLUMN);
    m.box(x1 - c, x1, y0, y1, 0.08, 2.38, COLUMN);
    m.box(x0 + c, x1 - c, y0, y1, h, 2.38, COLUMN); // over the shelf
    m.box(x0 + c, x1 - c, y1 - 0.01, y1, 0.08, h, [232, 232, 228]); // the back
    m.box(mid - 0.01, mid + 0.01, y0, y1 - 0.01, 0.08, h, WHITE); // the upright
    const levels = [0.08, 0.46, 0.84, 1.22, 1.6];
    const things = [[[248, 248, 246], 0.05], [[40, 40, 44], 0.2], [[248, 248, 246], 0.07], [[60, 110, 180], 0.02], [[248, 248, 246], 0.04]];
    levels.forEach((z, k) => {
      for (const [a, b] of [[x0 + c, mid - 0.01], [mid + 0.01, x1 - c]]) {
        if (k > 0) m.box(a, b, y0, y1 - 0.01, z - 0.02, z, WHITE); // the shelf
        const [c, hgt] = things[(k * 2 + (a > mid ? 1 : 0)) % things.length];
        if ((k + (a > mid ? 1 : 0)) % 3 !== 2) m.box(a + 0.03, b - 0.03, y0 + 0.05, y1 - 0.06, z, z + hgt, c); // papers or books on it
      }
    });
    m.end();
    m.block(x0, x1, y0, y1);
  }
  // the long desk: a white top with a black edge under it, thin black legs; the chairs in front of it
  {
    const [x0, x1] = DESK, y0 = FACE - 0.62, y1 = FACE - 0.025, h = 0.74;
    m.box(x0, x1, y0, y1, h - 0.025, h, WHITE, { edge: "rgba(170,170,166,.9)" });
    m.box(x0 + 0.02, x1 - 0.02, y0 + 0.02, y0 + 0.04, h - 0.06, h - 0.025, BLACK); // the edge under it
    for (const x of [x0 + 0.03, (x0 + x1) / 2 - 0.015, x1 - 0.06])
      for (const y of [y0 + 0.05, y1 - 0.06]) m.box(x, x + 0.03, y, y + 0.03, 0, h - 0.025, BLACK);
    for (const cx of CHAIRS) {
      const ly = y0 + 0.15;
      m.laptop(cx, y0 + 0.15, h, "s");
     
      m.chair(cx, y0 - 0.3, { size: 0.46 });
      m.place("desk", cx, y0 - 0.15, { flip: false, back: false });
    }
    m.end();
    m.block(x0, x1, y0, y1);
  }
```

### A.9 hopper.js (floor 1)

```ts
const CHERRY = [178, 86, 38], EDGE = [244, 242, 236], FRAME = [28, 28, 31], BLACK = [22, 22, 25];
const GLOSS = [246, 246, 244];
const X0 = 5.36, X1 = 9.28, Y0 = 0, Y1 = 6.65, FACE = 0.07;
const WF = X0 + FACE, EF = X1 - FACE, NF = Y0 + FACE, SF = Y1 - FACE;
const G0 = 6.61, G1 = 6.69; // the glass partition (y from, to)
const BAY = 0.18, BAY_END = 8.11, COLS = [[5.1, 5.7], [7.05, 7.65]], COL_D = 0.74, DOOR = 1.2;
const TCOLS = [6.4, 8.1], ROWS = [1.8, 2.8, 3.8], DOUBLE = [4.64, 5.46];
const PILASTERS = [[2.05, 2.33], [3.62, 3.9]], CORNER = 6.22, BOARD = [4.08, 5.66];
const GLYPH = {
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"], A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"], X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"], };
  const patches = (put, u0, u1, z0, z1, count, base, spread, seed) => {
    const r = seeded(seed);
    put(u0, u1, 0, 2.38, 0, 0.001, base);
    for (let k = 0; k < count; k++) {
      const w = 0.08 + r() * 0.34, h = 0.04 + r() * 0.16;
      if (u1 - u0 < w + 0.04) continue;
      const u = u0 + 0.02 + r() * (u1 - u0 - w - 0.04), z = z0 + r() * (z1 - z0 - h), d = (r() - 0.5) * 2 * spread;
      put(u, u + w, z, z + h, 0.001, 0.002 + (k % 3) * 0.0005, base.map(c => Math.max(0, Math.min(255, c + d))));
    }
  };
  m.flat(WF, NF, EF, G0, "#cfcac2");
  for (let x = WF + 0.6; x < EF; x += 0.6) m.flat(x, NF, x + 0.012, G0, "#bbb6ad");
  for (let y = NF + 0.6; y < G0; y += 0.6) m.flat(WF, y, EF, y + 0.012, "#bbb6ad");
  // the walls' linings (as high as their wall: 1 m, rising to 2.4 m with it, see wallTop in app.js)
  const [c1, c2] = COLS, L = 0.015;
  m.lining(WF, c1[1], COL_D, COL_D + L, "#a2a2a0", "n");
m.lining(c1[1], c1[1] + L, BAY, COL_D, "#9a9a98", "n");
m.lining(c1[1] + L, c2[0] - L, BAY, BAY + L, "#9e9e9c", "n");
m.lining(c2[0] - L, c2[0], BAY + L, COL_D, "#e8c410", "n");
m.lining(c2[0] - L, c2[1] + L, COL_D, COL_D + L, "#f0ce12", "n");
m.lining(c2[1], c2[1] + L, BAY + L, COL_D, "#e8c410", "n");
m.lining(c2[1] + L, BAY_END, BAY, BAY + L, "#9e9e9c", "n");
m.lining(BAY_END, EF, NF, NF + L, "#9e9e9c", "n");
m.lining(WF, WF + L, COL_D + L, G0, "#eee8da", "w");
m.lining(EF - L, EF, DOOR, G0, "#f6f6f4", "e"); // the corner column (concrete): its face into the room and its east side the north wall's concrete between the columns the middle column, yellow: its west side, its face, its east side the concrete to the bay's end and on to the east wall the west wall's cream plaster the whiteboard wall
  for (const [a, b] of PILASTERS) {
    m.lining(WF + L, WF + L + 0.12, a, b, "#f1ebde", "w");
    m.block(WF, WF + 0.14, a, b);
  }
  m.lining(WF + L, WF + L + 0.16, CORNER, G0, "#f1ebde", "w");
  m.block(WF, WF + 0.18, CORNER, G0);
  // the west wall: cream plaster; the whiteboard (a rounded aluminium frame, "EAX" in green-outlined letters
  {
    const f = WF + L, at = (u0, u1, z0, z1, d0, d1, c) => m.box(f + d0, f + d1, u0, u1, z0, z1, c);
    let a = COL_D + L;
    for (const [p, q] of [...PILASTERS, [CORNER, CORNER]]) {
      patches(at, a, p, 0.12, 2.0, 10, [238, 232, 218], 4, Math.round(a * 100));
      at(a, p, 0, 0.08, 0.001, 0.006, [222, 216, 204]);
      a = q;
    }
    const [b0, b1] = BOARD, bz0 = 0.95, bz1 = 1.85;
    at(b0, b1, bz0, bz1, 0, 0.012, [196, 198, 202]); // the frame
    at(b0 + 0.025, b1 - 0.025, bz0 + 0.025, bz1 - 0.025, 0.012, 0.014, [250, 250, 249]); // the board
    at(b0 + 0.12, b0 + 0.6, bz1 - 0.2, bz1 - 0.17, 0.014, 0.015, [236, 238, 241]); // a shine
    const q = 0.03, gw = 5 * q + 0.05, x0 = (b0 + b1) / 2 + (3 * gw - 0.05) / 2, zt = bz1 - 0.16;
    ["E", "A", "X"].forEach((ch, k) => {
      GLYPH[ch].forEach((row, r) => [...row].forEach((v, c) => {
          if (v !== "1") return;
          const u = x0 - k * gw - (c + 1) * q, z = zt - (r + 1) * q;
          at(u, u + q, z, z + q, 0.014, 0.016, (r + c + k) % 3 ? [64, 138, 118] : [40, 96, 84]);
        }));
    });
    const hr = seeded(31);
    for (let u = b0 + 0.22, k = 0; u < b1 - 0.28; k++) {
      const w = 0.012 + hr() * 0.02, gap = hr() < 0.14 ? 0.07 : 0.006, z = bz0 + 0.3 + (b1 - u) * 0.04 + hr() * 0.03;
      at(u, u + w, z, z + 0.03 + hr() * 0.05, 0.014, 0.0155, u > (b0 + b1) / 2 ? [150, 118, 70] : [90, 130, 96]);
      u += w + gap;
    }
    at(b0 + 0.15, b1 - 0.15, bz0 - 0.025, bz0, 0, 0.06, [188, 190, 194]); // the tray
    at(b0 + 0.4, b0 + 0.53, bz0, bz0 + 0.018, 0.025, 0.045, [30, 120, 90]); // a marker on it
    for (const [p, q2] of [[0.95, 1.95], [2.45, 3.5], [4.0, 5.6], [5.75, 6.12]])
      at(p, q2, 2.08, 2.15, 0.001, 0.06, BLACK);
    at(COL_D + L + 0.02, SF - 0.02, 2.23, 2.36, 0.18, 0.36, [34, 34, 37]); // the duct
    for (const y of [1.4, 2.9, 4.4, 5.9]) at(y, y + 0.04, 2.225, 2.365, 0.36, 0.37, [56, 56, 60]); // its bands
    at(COL_D + L + 0.02, SF - 0.02, 2.34, 2.36, 0.001, 0.17, [42, 42, 46]); // the cable tray over the bars
    m.end({ wall: "w" });
  }
  // the north wall: grey concrete (patches lighter and darker); the dark grey roller blind east of the yellow
  {
    const f = BAY + L, at = (u0, u1, z0, z1, d0, d1, c, y = f) => m.box(u0, u1, y + d0, y + d1, z0, z1, c);
    const d0 = BAY_END + 0.06, d1 = EF - 0.14, GREY = [158, 158, 156];
    {
      const at2 = (u0, u1, z0, z1, e0, e1, c) => at(u0, u1, z0, z1, e0, e1, c, NF + L);
      patches(at2, BAY_END, EF, 0.1, 2.3, 8, GREY, 10, 7);
      at2(d0, d1, 0, 2.3, 0.001, 0.012, [26, 26, 28]); // the frame
      at2(d0 + 0.04, d1 - 0.04, 0.02, 2.14, 0.012, 0.016, [78, 80, 84]); // the blind
      at2(d0 + 0.08, d1 - 0.08, 0.06, 2.1, 0.016, 0.017, [88, 90, 95]); // its sheen
      at2(d0 + 0.04, d1 - 0.04, 0.02, 0.05, 0.016, 0.024, [46, 46, 50]); // its bottom bar
      at2(d0 + 0.02, d1 - 0.02, 2.14, 2.26, 0.012, 0.06, [52, 52, 56]); // the roller's box
      at2(d1 + 0.03, d1 + 0.1, 0.3, 0.37, 0.001, 0.015, [240, 240, 238]); // the socket
      m.end({ wall: "n" });
    }
    patches(at, c2[1] + L, BAY_END, 0.1, 2.3, 6, GREY, 10, 8);
    m.end({ wall: "n" });
    patches(at, c1[1] + L, c2[0] - L, 0.1, 2.3, 22, GREY, 10, 5);
    at(6.3, 6.42, 2.22, 2.34, 0.001, 0.1, [244, 244, 242]); // the camera's dome
    at(6.33, 6.39, 2.18, 2.22, 0.03, 0.08, [40, 40, 44]);
    m.end({ wall: "n" });
  }
  // the south side: the glass partition (glass.js, the same from both sides) in its black frame 
  {
    const a = WF + L, b = EF - L, n = 4;
    m.pane({ ax: 1, c: (G0 + G1) / 2, lo: a, hi: b, t: G1 - G0, n: [0, 1], bands: [{ z0: 0.71, z1: 2.2, c: [236, 239, 239], a: 0.7 }, { z0: 2.25, z1: 2.38, c: [180, 190, 196], a: 0.4 }], bottom: 0.06, rails: [[0.66, 0.71], [2.2, 2.25]], posts: Array.from({ length: n - 1 }, (_, k) => { const x = a + ((b - a) * (k + 1)) / n; return [x - 0.025, x + 0.025]; })});
  }
  // the east wall: the whiteboard wall, notes in grey marker in rows all over it (words of strokes)
  {
    const f = EF - L, at = (u0, u1, z0, z1, d0, d1, c) => m.box(f - d1, f - d0, u0, u1, z0, z1, c);
    at(DOOR, SF - L, 0, 2.38, 0, 0.001, GLOSS); // the board's skin
    at(DOOR, SF - L, 0, 0.08, 0.001, 0.006, [214, 214, 212]); // the skirting
    const r = seeded(77);
    for (let z = 2.05; z > 0.7; z -= 0.13 + r() * 0.05) {
      let u = DOOR + 0.2 + r() * 0.5;
      const end = SF - 0.4 - r() * 1.2, ink = r() < 0.75 ? [172, 174, 182] : [150, 166, 176];
      while (u < end) {
        const word = 0.06 + r() * 0.16;
        for (let v = u; v < u + word; v += 0.018)
          at(v, v + 0.01, z + r() * 0.012, z + 0.022 + r() * 0.028, 0.001, 0.0025, ink);
        u += word + 0.04 + r() * 0.05;
        if (r() < 0.04) at(u - word - 0.06, u - 0.05, z - 0.012, z - 0.006, 0.001, 0.0025, ink);
      }
      if (r() < 0.35) z -= 0.16; // a gap between the notes
    }
    at(6.1, 6.22, 2.12, 2.2, 0, 0.06, [24, 24, 27]); // the webcam
    at(6.14, 6.18, 2.15, 2.17, 0.06, 0.065, [70, 90, 120]);
    m.end({ wall: "e" });
  }
  // the tables: a cherry-red top with a white edge on two black square loops (one at each end
  const table = (x0, x1, y0, y1, h = 0.74) => {
    m.box(x0, x1, y0, y1, h - 0.028, h - 0.004, EDGE);
    m.box(x0, x1, y0, y1, h - 0.004, h, CHERRY, { edge: "rgba(120,58,24,.7)" });
    for (const x of [x0 + 0.06, x1 - 0.085]) {
      m.box(x, x + 0.025, y0 + 0.03, y1 - 0.03, 0, 0.025, FRAME); // the foot
      m.box(x, x + 0.025, y0 + 0.03, y1 - 0.03, h - 0.055, h - 0.028, FRAME); // the bar under the top
      for (const y of [y0 + 0.03, y1 - 0.055]) m.box(x, x + 0.025, y, y + 0.025, 0.025, h - 0.055, FRAME); // the uprights
    }
  };
  const laptop = (lx, ly, face, h = 0.74) => {
    m.laptop(lx, ly, h, face < 0 ? "s" : "n");
  };
  for (const tx of TCOLS) {
    for (const ty of ROWS) {
      const y0 = ty - 0.12, y1 = ty + 0.33;
      table(tx - 0.6, tx + 0.6, y0, y1);
      for (const dx of [-0.3, 0.3]) {
        laptop(tx + dx, y0 + 0.14, -1);
        m.chair(tx + dx, ty - 0.33);
      }
      m.end();
      m.block(tx - 0.6, tx + 0.6, y0, y1);
    }
    const [y0, y1] = DOUBLE, ym = (y0 + y1) / 2;
    table(tx - 0.6, tx + 0.6, y0, ym - 0.002);
    table(tx - 0.6, tx + 0.6, ym + 0.002, y1);
    for (const dx of [-0.3, 0.3]) {
      laptop(tx + dx, y0 + 0.14, -1);
      m.chair(tx + dx, y0 - 0.21);
    }
    if (tx === TCOLS[1]) {
      laptop(8.4, y1 - 0.14, 1);
      m.chair(8.4, y1 + 0.23);
    }
    m.end();
    m.block(tx - 0.6, tx + 0.6, y0, y1);
  }
  // the TV on its mobile stand at the west end of the glass: two feet with castors, two black posts
  {
    const cx = 6.3, py = 6.4;
    for (const x of [cx - 0.32, cx + 0.24]) {
      m.box(x, x + 0.08, 5.98, 6.5, 0.035, 0.08, BLACK); // the foot
      for (const y of [5.99, 6.45]) m.box(x + 0.015, x + 0.065, y, y + 0.05, 0, 0.035, [50, 50, 54]); // castors
    }
    m.box(cx - 0.24, cx + 0.24, py, py + 0.06, 0.035, 0.08, BLACK); // the bar between the feet
    for (const x of [cx - 0.18, cx + 0.12]) m.box(x, x + 0.06, py, py + 0.06, 0.08, 1.95, [36, 36, 40]); // the posts
    m.box(cx - 0.03, cx + 0.03, py - 0.04, py, 0.93, 1.02, BLACK); // the shelf's arm
    m.box(cx - 0.26, cx + 0.26, 6.04, py - 0.04, 1.0, 1.02, [30, 30, 33]); // the shelf
    m.box(cx - 0.7, cx + 0.7, py - 0.07, py - 0.005, 1.08, 1.9, [20, 20, 23]); // the TV
    m.box(cx - 0.67, cx + 0.67, py - 0.075, py - 0.07, 1.11, 1.87, [34, 38, 46]); // its screen
    m.box(cx - 0.5, cx - 0.1, py - 0.077, py - 0.075, 1.6, 1.75, [52, 58, 70]); // a reflection on it
    m.box(cx + 0.5, cx + 0.8, 6.18, 6.46, 0, 0.2, [26, 26, 29]); // the UPS
    m.box(cx + 0.53, cx + 0.6, 6.175, 6.18, 0.12, 0.16, [80, 200, 120]); // its light
    m.end();
    m.block(cx - 0.7, cx + 0.8, 5.98, 6.5);
  }
  // the camera on its tripod in front of the whiteboard: three legs spreading to the floor, the column
  {
    const cx = 5.7, cy = 4.4, hub = 0.78, steps = 6;
    for (const a of [Math.PI, Math.PI / 3, -Math.PI / 3]) {
      for (let k = 0; k < steps; k++) {
        const r = 0.035 + (0.17 * (k + 0.5)) / steps, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        m.box(x - 0.011, x + 0.011, y - 0.011, y + 0.011, hub * (1 - (k + 1) / steps), hub * (1 - k / steps), [30, 30, 33]);
      }
    }
    m.box(cx - 0.02, cx + 0.02, cy - 0.02, cy + 0.02, hub, hub + 0.05, [40, 40, 44]); // the hub
    m.box(cx - 0.01, cx + 0.01, cy - 0.01, cy + 0.01, hub + 0.05, 1.42, [60, 60, 64]); // the column
    m.box(cx - 0.03, cx + 0.03, cy - 0.03, cy + 0.03, 1.42, 1.47, [34, 34, 38]); // the head
    m.box(cx + 0.03, cx + 0.06, cy - 0.005, cy + 0.005, 1.44, 1.45, [34, 34, 38]); // its handle
    m.box(cx - 0.015, cx + 0.015, cy - 0.045, cy + 0.045, 1.47, 1.62, [24, 24, 27]); // the phone
    m.box(cx + 0.015, cx + 0.017, cy - 0.04, cy + 0.04, 1.48, 1.61, [40, 50, 70]);
    m.end();
    m.block(cx - 0.2, cx + 0.2, cy - 0.2, cy + 0.2);
  }
  // the folding chair in the south-east corner: a silver frame on castors, a black mesh seat and back
  {
    const x0 = 8.78, x1 = 9.2, y0 = 6.08, y1 = 6.5, SILVER = [196, 198, 204];
    for (const x of [x0 + 0.02, x1 - 0.05])
      for (const y of [y0 + 0.02, y1 - 0.05]) {
        m.box(x, x + 0.03, y, y + 0.03, 0, 0.04, BLACK); // castors
        m.box(x + 0.005, x + 0.025, y + 0.005, y + 0.025, 0.04, 0.44, SILVER); // the legs
      }
    m.box(x0 + 0.02, x1 - 0.02, y0 + 0.03, y1 - 0.06, 0.44, 0.48, [30, 30, 33]); // the seat
    for (const x of [x0 + 0.025, x1 - 0.045]) m.box(x, x + 0.02, y1 - 0.045, y1 - 0.025, 0.44, 0.92, SILVER); // the back's uprights
    m.box(x0 + 0.045, x1 - 0.045, y1 - 0.05, y1 - 0.02, 0.55, 0.9, [36, 36, 40]); // the back
    for (const x of [x0, x1 - 0.04]) m.box(x, x + 0.04, y0 + 0.06, y1 - 0.08, 0.64, 0.67, BLACK); // the arms
    for (const x of [x0 + 0.01, x1 - 0.03]) m.box(x, x + 0.02, y0 + 0.08, y0 + 0.1, 0.48, 0.64, SILVER);
    m.end();
    m.block(x0, x1, y0, y1);
  }
```

### A.10 kitchen.js (floor 1)

```ts
const CREAM = [236, 229, 214], SKIRT = [176, 172, 166], BLACK = [24, 24, 27], GRAPHITE = [80, 82, 86], WALNUT = [124, 72, 40], WALNUT_L = [146, 88, 50];
const GREEN = [36, 72, 54], PAD = [222, 214, 200], PLINTH = [238, 234, 224], TABLE_TOP = [236, 228, 192];
const X0 = 24.99, X1 = 30.7, Y0 = 0, Y1 = 6.59, FACE = 0.07, L = 0.015;
const WF = X0 + FACE, EF = X1 - FACE, NF = Y0 + FACE, SF = Y1 - FACE;
const DOOR = [5.64, 6.59];
const COUNTER = [EF - L - 0.6, EF - L, 1.0, SF - L], FRIDGE = [EF - L - 0.75, EF - L, NF + L, 0.98];
const TABLE = [28.55, 29.15, SF - L - 2.7, SF - L], BAR = [26.4, 29.65, NF + L, 0.5];
const PANELS = [1.45, 3.0, 4.55], BOOTH_X = [WF + L, 26.1];
const POSTS = [[26.65, 3.02], [27.95, 4.75], [27.85, 1.3]];
  m.flat(WF, NF, EF, SF, "#d4cec6");
  for (let x = WF + 0.6; x < EF; x += 0.6) m.flat(x, NF, x + 0.012, SF, "#beb8b0");
  for (let y = NF + 0.6; y < SF; y += 0.6) m.flat(WF, y, EF, y + 0.012, "#beb8b0");
  m.flat(WF, PANELS[0], BOOTH_X[1] + 0.06, PANELS[2] + 0.1, "#4a4a4d");
  // the walls' linings
  m.lining(WF, WF + L, NF, DOOR[0], "#ece5d6", "w");
m.lining(EF - L, EF, NF, SF, "#ece5d6", "e");
m.lining(WF + L, EF - L, NF, NF + L, "#ece5d6", "n");
m.lining(WF + L, EF - L, SF - L, SF, "#ece5d6", "s");
  // the west wall: the dark grey panel behind the booths, the black duct along the top
  {
    const f = WF + L, at = (u0, u1, z0, z1, d0, d1, c) => m.box(f + d0, f + d1, u0, u1, z0, z1, c);
    at(NF, DOOR[0], 0, 2.38, 0, 0.001, CREAM);
    at(NF, DOOR[0], 0, 0.07, 0.001, 0.007, SKIRT);
    at(PANELS[0], PANELS[2] + 0.1, 0.07, 2.22, 0.001, 0.004, [70, 70, 73]); // the dark panel
    at(NF + 0.1, DOOR[0] - 0.05, 2.18, 2.36, 0.02, 0.2, [30, 30, 33]); // the duct
    m.end({ wall: "w" });
  }
  // the north wall: the windows (black frames, dark glass with the room in it, the blinds rolled up at the top)
  {
    const f = NF + L, at = (u0, u1, z0, z1, d0, d1, c) => m.box(u0, u1, f + d0, f + d1, z0, z1, c);
    at(WF + L, EF - L, 0, 2.38, 0, 0.001, CREAM);
    at(WF + L, EF - L, 0, 0.07, 0.001, 0.007, SKIRT);
    const w0 = 25.85, w1 = 29.75, z0 = 0.35, z1 = 2.3;
    at(w0, w1, z0, z1, 0.001, 0.004, [52, 54, 58]); // the frame
    const n = 3, pw = (w1 - w0) / n;
    for (let k = 0; k < n; k++) {
      const a = w0 + k * pw + 0.05, b = w0 + (k + 1) * pw - 0.05;
      at(a, b, z0 + 0.05, 1.22, 0.004, 0.006, [40, 44, 50]); // the lower pane
      at(a, b, 1.3, z1 - 0.16, 0.004, 0.006, [46, 50, 58]); // the upper pane
      at(a + 0.1, a + 0.5, 1.5, 1.9, 0.006, 0.007, [70, 74, 82]); // the room in it
      at(a + 0.6, b - 0.2, 0.6, 0.9, 0.006, 0.007, [62, 64, 70]);
      at(a - 0.02, b + 0.02, z1 - 0.16, z1 - 0.04, 0.004, 0.07, [120, 122, 126]); // the blind's roller
      at(b - 0.04, b - 0.03, 1.4, z1 - 0.16, 0.07, 0.075, [200, 200, 200]); // its cord
    }
    m.end({ wall: "n" });
  }
  // the east wall: over the counter the paper towels, the sockets, the open shelves on rods (mugs, cups
  {
    const f = EF - L, at = (u0, u1, z0, z1, d0, d1, c) => m.box(f - d1, f - d0, u0, u1, z0, z1, c);
    at(NF, SF - L, 0, 2.38, 0, 0.001, CREAM);
    at(NF, SF - L, 0, 0.07, 0.001, 0.007, SKIRT);
    at(1.5, 1.82, 1.42, 1.72, 0.001, 0.12, [70, 72, 78]); // the paper towels
    for (const y of [1.65, 3.55, 4.55]) {
      at(y, y + 0.16, 1.05, 1.13, 0.001, 0.015, [246, 246, 244]);
    }
    const s0 = 2.0, s1 = 5.0, r = seeded(8);
    for (const y of [s0, (s0 + s1) / 2, s1])
      for (const [z0, z1] of [[1.42, 1.43], [1.48, 1.76], [1.81, 2.38]])
        at(y - 0.012, y + 0.012, z0, z1, 0.24, 0.26, BLACK); // the rods
    for (const z of [1.45, 1.78]) {
      at(s0 - 0.05, s1 + 0.05, z, z + 0.03, 0.02, 0.27, WALNUT); // a shelf
      at(s0 - 0.05, s1 + 0.05, z - 0.02, z, 0.02, 0.27, BLACK);
      for (let y = s0 + 0.06; y < s1 - 0.08;) {
        const k = r();
        if (k < 0.25) {
          at(y, y + 0.07, z + 0.03, z + 0.21, 0.08, 0.16, [244, 244, 242]);
          y += 0.09;
        } else if (k < 0.75) {
          const c = [[240, 196, 40], [40, 60, 110], [240, 240, 236], [180, 40, 40], [60, 60, 64], [210, 200, 180]][Math.floor(r() * 6)];
          at(y, y + 0.08, z + 0.03, z + 0.12, 0.08, 0.17, c);
          y += 0.11;
        } else {
          at(y, y + 0.1, z + 0.03, z + 0.17, 0.07, 0.17, [200, 210, 214]);
          y += 0.13;
        }
      }
    }
    at(NF + 0.1, SF - 0.1, 2.15, 2.36, 0.02, 0.24, [30, 30, 33]); // the duct
    for (const y of [1.6, 3.6]) at(y, y + 0.36, 2.18, 2.32, 0.24, 0.245, [120, 122, 126]); // its grilles
    m.end({ wall: "e" });
  }
  // the south wall: cream, a socket and a switch by the table's end
  {
    const f = SF - L, at = (x0, x1, z0, z1, d0, d1, c) => m.box(x0, x1, f - d1, f - d0, z0, z1, c);
    at(WF + L, EF - L, 0, 2.38, 0, 0.001, CREAM);
    at(WF + L, EF - L, 0, 0.07, 0.001, 0.007, SKIRT);
    at(28.7, 28.86, 1.05, 1.13, 0.001, 0.015, [246, 246, 244]);
    at(28.9, 28.98, 1.05, 1.13, 0.001, 0.015, [246, 246, 244]);
    m.end({ wall: "s" });
  }
  // the fridge: black, two doors over two drawers, the right door's glass, the water at the front
  {
    const [x0, x1, y0, y1] = FRIDGE, h = 1.8, ym = (y0 + y1) / 2;
    m.box(x0 + 0.02, x1, y0, y1, 0, h, [36, 36, 40]);
    m.box(x0, x0 + 0.02, y0 + 0.01, ym - 0.004, 0.75, h - 0.02, [42, 42, 46]); // the doors
    m.box(x0, x0 + 0.02, ym + 0.004, y1 - 0.01, 0.75, h - 0.02, [42, 42, 46]);
    m.box(x0 - 0.004, x0, ym + 0.06, y1 - 0.06, 0.95, 1.65, [22, 24, 30]); // the glass
    m.box(x0 - 0.004, x0, y0 + 0.08, ym - 0.08, 1.0, 1.25, [60, 62, 68]); // the water
    m.box(x0 - 0.006, x0 - 0.004, y0 + 0.08, ym - 0.1, 1.32, 1.6, [244, 244, 240]); // the notice
    m.box(x0, x0 + 0.02, y0 + 0.01, ym - 0.004, 0.04, 0.73, [42, 42, 46]); // the drawers
    m.box(x0, x0 + 0.02, ym + 0.004, y1 - 0.01, 0.04, 0.73, [42, 42, 46]);
    m.end();
    m.block(x0, x1, y0, y1);
  }
  // the counter: dark grey cabinets (their handle grooves), the black top, the things on it
  {
    const [x0, x1, y0, y1] = COUNTER, h = 0.9;
    m.box(x0 + 0.04, x1, y0, y1, 0, 0.08, [40, 40, 44]); // the plinth
    m.box(x0, x1, y0, y1, 0.08, h - 0.04, GRAPHITE); // the cabinets
    for (let y = y0 + 0.6; y < y1 - 0.1; y += 0.6) m.box(x0 - 0.004, x0, y - 0.005, y + 0.005, 0.1, h - 0.06, [56, 58, 62]); // their seams
    m.box(x0 - 0.004, x0, y0 + 0.05, y0 + 0.55, 0.55, 0.57, [40, 40, 44]); // a drawer's groove
    m.box(x0 - 0.02, x1, y0, y1, h - 0.04, h, BLACK); // the top
    m.box(x1 - 0.5, x1 - 0.05, 1.1, 1.6, h, h + 0.3, [200, 202, 206]); // the microwave
    m.box(x1 - 0.51, x1 - 0.5, 1.13, 1.48, h + 0.04, h + 0.26, [30, 32, 36]);
    m.box(x0 + 0.08, x1 - 0.12, 2.1, 2.48, h, h + 0.004, [36, 36, 40]);
    m.box(x0 + 0.08, x1 - 0.12, 2.52, 2.9, h, h + 0.004, [36, 36, 40]); // the sink
    m.box(x1 - 0.1, x1 - 0.06, 2.48, 2.52, h, h + 0.3, BLACK);
    m.box(x1 - 0.28, x1 - 0.06, 2.48, 2.52, h + 0.3, h + 0.33, BLACK); // the tap
    m.box(x0 + 0.12, x1 - 0.12, 3.0, 3.42, h, h + 0.2, [196, 198, 204]); // the dish rack
    m.box(x0 + 0.14, x1 - 0.14, 3.02, 3.4, h + 0.2, h + 0.22, [220, 222, 226]);
    m.box(x1 - 0.3, x1 - 0.2, 2.02, 2.08, h, h + 0.2, [240, 210, 60]); // the washing-up liquid
    m.box(x0 + 0.2, x0 + 0.32, 3.9, 4.02, h, h + 0.18, [60, 46, 36]); // the coffee press
    m.box(x0 + 0.18, x0 + 0.38, 4.85, 5.05, h, h + 0.24, [196, 200, 206]); // the kettle
    m.end();
      m.steam({ x: x0 + 0.28, y: 4.95, z: h + 0.25 }, 1); m.steam({ x: x0 + 0.26, y: 3.96, z: h + 0.19 }, 2);
    m.block(x0, x1, y0, y1);
    for (const y of [1.9, 2.8, 3.7]) m.place("coffee", x0 - 0.45, y);
  }
  // the high white table: the white top, black square loops at its ends; the black square light hung over it
  {
    const [x0, x1, y0, y1] = TABLE, h = 1.02;
    m.box(x0, x1, y0, y1, h - 0.04, h, [246, 246, 244], { edge: "rgba(60,60,64,.9)" });
    for (const y of [y0 + 0.03, y1 - 0.07]) {
      m.box(x0 + 0.03, x1 - 0.03, y, y + 0.04, 0, 0.04, BLACK);
      m.box(x0 + 0.03, x1 - 0.03, y, y + 0.04, h - 0.08, h - 0.04, BLACK);
      for (const x of [x0 + 0.03, x1 - 0.07]) m.box(x, x + 0.04, y, y + 0.04, 0.04, h - 0.08, BLACK);
    }
    m.box(x1 - 0.2, x1 - 0.06, y1 - 0.22, y1 - 0.08, h, h + 0.12, [236, 236, 236]); // the napkins
    m.end();
    m.block(x0, x1, y0, y1);
    const tones = [[244, 244, 242], [244, 244, 242], [30, 30, 33], [244, 244, 242]];
    [y0 + 0.35, y0 + 0.95, y0 + 1.55, y0 + 2.15].forEach((y, k) => {
      m.chair(x0 - 0.27, y, { style: "shell", shell: tones[k], high: true });
      m.place("desk", x0 - 0.12, y, { flip: true, back: false });
    });
    m.chair((x0 + x1) / 2, y0 - 0.3, { tint: [124, 156, 40] });
    m.place("desk", (x0 + x1) / 2, y0 - 0.15, { flip: false, back: false });
  }
  // the walnut bar along the windows on its black frame, the shell chairs at it, the napkin holder and the salt
  {
    const [x0, x1, y0, y1] = BAR, h = 0.75;
    m.box(x0, x1, y0, y1, h - 0.04, h, WALNUT_L, { edge: "rgba(90,52,28,.9)" });
    for (let x = x0 + 0.04; x < x1; x += (x1 - x0 - 0.12) / 2) {
      m.box(x, x + 0.04, y0 + 0.03, y1 - 0.03, 0, 0.04, BLACK);
      m.box(x, x + 0.04, y0 + 0.03, y1 - 0.03, h - 0.08, h - 0.04, BLACK);
      for (const y of [y0 + 0.03, y1 - 0.07]) m.box(x, x + 0.04, y, y + 0.04, 0.04, h - 0.08, BLACK);
    }
    m.box(27.1, 27.22, y0 + 0.12, y0 + 0.24, h, h + 0.14, [28, 28, 30]); // the napkin holder
    m.box(27.3, 27.35, y0 + 0.16, y0 + 0.21, h, h + 0.09, [236, 236, 236]); // the salt
    m.end();
    m.block(x0, x1, y0, y1);
    const tones = [[30, 30, 33], [30, 30, 33], [244, 244, 242], [244, 244, 242], [244, 244, 242]];
    [26.75, 27.35, 27.95, 28.55, 29.25].forEach((x, k) => {
      m.chair(x, y1 + 0.27, { style: "shell", shell: tones[k] });
      m.place("desk", x, y1 + 0.31, { flip: false, back: true });
    });
  }
  // the booths: the panels (a green core, padded cream in three rows on the sides the benches are
  {
    const [bx0, bx1] = BOOTH_X, PT = 0.1;
    PANELS.forEach((p, k) => {
      m.box(bx0, bx1, p, p + PT, 0, 1.75, GREEN); // the panel's core
      for (const [s, y] of [[1, p + PT], [-1, p]]) {
        if ((s > 0 && k === PANELS.length - 1) || (s < 0 && k === 0)) continue; // (no bench there)
        const ya = s > 0 ? y : y - 0.035, yb = s > 0 ? y + 0.035 : y;
        m.box(bx0, bx1 - 0.05, ya, yb, 0.95, 1.72, PAD); // the padding
        for (const z of [1.2, 1.46])
          m.box(bx0, bx1 - 0.05, s > 0 ? yb : ya - 0.003, s > 0 ? yb + 0.003 : ya, z, z + 0.01, [196, 188, 174]); // its rows
      }
      m.end();
    });
    for (let k = 0; k + 1 < PANELS.length; k++) {
      const a = PANELS[k] + PT, b = PANELS[k + 1], bw = 0.45;
      for (const [y0, y1, face] of [[a + 0.035, a + bw, 1], [b - bw, b - 0.035, -1]]) {
        m.box(bx0, bx1 - 0.05, y0, y1, 0, 0.38, PLINTH); // the plinth
        m.box(bx0 + 0.02, bx1 - 0.07, y0 + 0.01, y1 - 0.01, 0.38, 0.46, GREEN); // the cushion
        for (const x of [25.38, 25.78])
          m.place("desk", x, (y0 + y1) / 2 + face * 0.05, { flip: false, back: face < 0 });
        m.end({ seat: true });
      }
      const t0 = a + bw + 0.04, t1 = b - bw - 0.04;
      m.box(bx0, bx1 - 0.12, t0, t1, 0.72, 0.75, TABLE_TOP, { edge: "rgba(150,140,110,.9)" }); // the table
      m.box(25.48, 25.56, (t0 + t1) / 2 - 0.04, (t0 + t1) / 2 + 0.04, 0.04, 0.72, BLACK); // its foot
      m.box(25.2, 25.84, (t0 + t1) / 2 - 0.05, (t0 + t1) / 2 + 0.05, 0, 0.04, BLACK);
      m.box(bx0 + 0.05, bx0 + 0.15, (t0 + t1) / 2 - 0.05, (t0 + t1) / 2 + 0.05, 0.75, 0.86, [236, 238, 240]); // the napkins
      m.end();
    }
    m.block(bx0, bx1, PANELS[0], PANELS[2] + PT);
  }
  // the white shelves in the north-west corner (bags and boxes on them), the grey bin by them
  {
    const x0 = WF + L, x1 = WF + L + 0.36, y0 = 0.42, y1 = 1.3;
    m.box(x0, x1, y0, y0 + 0.025, 0, 1.8, [240, 240, 238]);
    m.box(x0, x1, y1 - 0.025, y1, 0, 1.8, [240, 240, 238]);
    for (const z of [0.05, 0.6, 1.1, 1.5]) m.box(x0, x1, y0 + 0.025, y1 - 0.025, z, z + 0.025, [240, 240, 238]);
    m.box(x0 + 0.05, x1 - 0.06, y0 + 0.1, y0 + 0.35, 1.125, 1.35, [236, 236, 232]);
    m.box(x0 + 0.06, x1 - 0.05, y0 + 0.45, y0 + 0.7, 1.125, 1.3, [180, 40, 40]);
    m.box(x0 + 0.06, x1 - 0.06, y0 + 0.2, y0 + 0.55, 0.625, 0.8, [40, 40, 44]);
    m.box(x0 + 0.05, x1 - 0.08, y0 + 0.6, y0 + 0.82, 0.625, 0.74, [200, 160, 110]);
    m.end();
    m.block(x0, x1, y0, y1);
    const bx0 = 25.5, by0 = 1.0;
    m.box(bx0, bx0 + 0.38, by0, by0 + 0.38, 0, 0.62, [112, 114, 118]);
    m.box(bx0 - 0.01, bx0 + 0.39, by0 - 0.01, by0 + 0.39, 0.62, 0.7, [30, 30, 33]);
    m.end();
    m.block(bx0, bx0 + 0.38, by0, by0 + 0.38);
  }
  // the black steel posts from the floor to the ceiling
  for (const [px, py] of POSTS) {
    m.box(px - 0.035, px + 0.035, py - 0.035, py + 0.035, 0.06, 2.38, [26, 26, 29]);
    m.box(px - 0.04, px + 0.04, py - 0.04, py + 0.04, 0, 0.06, [196, 198, 204]);
    m.end();
    m.block(px - 0.04, px + 0.04, py - 0.04, py + 0.04);
  }
```

### A.11 knuth.js (floor 2)

`windowParts(at, a, b, d)` is from windows.js (second half, `models/windows.ts`); its code opens this block.

```ts
// --- windows.js: windowParts
const SILL = 0, W_HEAD = 2.38, W_FRAME = [24, 24, 27], W_GLASS = [150, 176, 190], W_BLIND = [172, 174, 178], CASSETTE = [214, 216, 220];
function windowParts(at, a, b, d = 0) {
  const fr = 0.05,
    n = Math.max(1, Math.round((b - a) / 1.1)),
    w = (b - a) / n;
  const A = (x0, x1, z0, z1, d0, d1, rgb) => at(x0, x1, z0, z1, d + d0, d + d1, rgb);
  A(a, b, SILL, W_HEAD, 0, 0.002, W_GLASS); // the glass
  A(a + fr, b - fr, SILL + fr + 0.12, W_HEAD - fr - 0.1, 0.002, 0.006, W_BLIND); // the blinds, down to just over the sill
  // the blinds' slats: thin lighter lines across, and the bottom bar
  for (let z = W_HEAD - fr - 0.2; z > SILL + fr + 0.2; z -= 0.12)
    A(a + fr, b - fr, z, z + 0.006, 0.006, 0.007, [188, 190, 194]);
  A(a + fr, b - fr, SILL + fr + 0.12, SILL + fr + 0.15, 0.006, 0.012, [128, 130, 134]);
  A(a + fr, b - fr, W_HEAD - fr - 0.1, W_HEAD - fr, 0.002, 0.05, CASSETTE); // the cassette the blinds roll into
  // the frame round it and the uprights between the panes (over the blinds)
  A(a, b, SILL, SILL + fr, 0.002, 0.04, W_FRAME);
  A(a, b, W_HEAD - fr, W_HEAD, 0.002, 0.04, W_FRAME);
  A(a, a + fr, SILL + fr, W_HEAD - fr, 0.002, 0.04, W_FRAME);
  A(b - fr, b, SILL + fr, W_HEAD - fr, 0.002, 0.04, W_FRAME);
  for (let k = 1; k < n; k++) {
    const x = a + k * w;
    A(x - 0.02, x + 0.02, SILL + fr, W_HEAD - fr - 0.1, 0.012, 0.03, W_FRAME);
  }
}
// --- the room
const WHITE = [240, 240, 238], LEG = [232, 232, 230], CASTER = [40, 40, 44], KNOB = [92, 94, 100], PANEL = [234, 234, 232];
const SKIRT = [92, 90, 88];
const X0 = 17.76, X1 = 24.9, Y1 = 6.13, FACE = 0.07, L = 0.015;
const WF = X0 + FACE, EF = X1 - FACE, NF = FACE, G0 = 6.1, G1 = 6.16;
const COL = [18.4, 19.0], COL_D = 0.56;
const BLINDS = [[19.18, 20.38], [20.42, 21.62], [21.66, 22.86]];
const ex = d => X1 - d;
const DOOR = [ex(1.23), ex(0.13)];
const TCOLS = [18.7, 19.75, 20.81, 21.87], TROWS = [1.31, 3.11, 4.9];
const MURAL_Y = 3.62, MURAL_Z = 0.62, MURAL_S = 1.15; // (MURAL_S: the portrait drawn 1.15 times its shapes' size)
const GLYPH = {
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"], O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"], N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"], A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"], L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"], K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"], U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"], T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"], H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"], " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"], };
// the portrait, as colours over its box: u from its left edge (as seen), v up from its bottom
const inEll = (u, v, cu, cv, ru, rv) => ((u - cu) / ru) ** 2 + ((v - cv) / rv) ** 2 <= 1;
const inPoly = (u, v, pts) => {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ui, vi] = pts[i], [uj, vj] = pts[j];
    if (vi > v !== vj > v && u < ((uj - ui) * (v - vi)) / (vj - vi) + ui) c = !c;
  }
  return c;
};
const segD = (u, v, [au, av], [bu, bv]) => {
  const du = bu - au, dv = bv - av, t = Math.max(0, Math.min(1, ((u - au) * du + (v - av) * dv) / (du * du + dv * dv)));
  return Math.hypot(u - au - t * du, v - av - t * dv);
};
const SHIRT = [[214, 124, 40], [184, 78, 30], [132, 46, 28], [238, 178, 72], [98, 36, 30], [204, 100, 36], [226, 150, 52]];
const SKIN = [226, 178, 146], SKIN_D = [196, 144, 114], SKIN_L = [238, 196, 166], HAIR = [240, 240, 236], HAIR_D = [204, 204, 200];
const NAVY = [42, 52, 84], NAVY_L = [62, 76, 116];
const TORSO = [[0.0, 0.0], [0.86, 0.0], [0.9, 0.2], [0.84, 0.55], [0.74, 0.66], [0.56, 0.78], [0.38, 0.79], [0.16, 0.72], [0.04, 0.62], [-0.02, 0.4]];
const ELBOW = [1.02, 0.32], SHOULDER = [0.74, 0.6], WRIST = [0.93, 0.84];
const HEAD = [0.46, 1.13];
function portrait(u, v) {
  const n = Math.sin(u * 37 + v * 11) * Math.sin(u * 13 - v * 29) + Math.sin((u + v) * 61) * 0.4; // a painted texture
  if (inEll(u, v, 0.915, 0.965, 0.07, 0.085)) return n > 0.3 ? SKIN_L : n < -0.6 ? SKIN_D : SKIN;
  for (const [a, b] of [[[0.88, 1.02], [0.86, 1.13]], [[0.92, 1.03], [0.925, 1.16]], [[0.955, 1.0], [0.975, 1.12]]])
    if (segD(u, v, a, b) < 0.016) return SKIN;
  if (u > 0.82 && u < 0.87 && v > 0.99 && v < 1.06) return [150, 156, 128];
  if (segD(u, v, ELBOW, WRIST) < 0.065) return n > 0.4 ? NAVY_L : NAVY;
  const [hu, hv] = HEAD;
  const face = inEll(u, v, hu + 0.02, hv, 0.15, 0.2);
  if (face) {
    if (u > hu + 0.035 && u < hu + 0.15 && Math.abs(v - (hv + 0.04)) < 0.042 && (Math.abs(v - (hv + 0.04)) > 0.03 || Math.abs(u - (hu + 0.035)) < 0.012 || Math.abs(u - (hu + 0.15)) < 0.012) )
      return [60, 54, 50]; // the glasses' rim
    if (Math.abs(u - (hu + 0.1)) < 0.014 && Math.abs(v - (hv + 0.04)) < 0.01) return [70, 60, 56]; // the eye
    if (u > hu + 0.08 && u < hu + 0.14 && Math.abs(v - (hv - 0.1)) < 0.007) return [168, 104, 90]; // the mouth
    if (Math.abs(u - (hu - 0.06)) < 0.025 && Math.abs(v - hv) < 0.045) return SKIN_D; // the ear
    return u < hu - 0.04 ? SKIN_D : n > 0.5 ? SKIN_L : SKIN;
  }
  if (u > hu + 0.15 && u < hu + 0.2 && v > hv - 0.04 && v < hv + 0.03 && inEll(u, v, hu + 0.15, hv - 0.005, 0.04, 0.035) )
    return SKIN; // the nose
  if (inEll(u, v, hu - 0.02, hv + 0.03, 0.2, 0.25) && u < hu + 0.1) return n > 0.2 ? HAIR : HAIR_D; // the hair
  if (u > hu - 0.08 && u < hu + 0.08 && v > 0.78 && v < 0.95) return v < 0.86 && n > -0.2 ? NAVY : SKIN_D;
  const badge = u > 0.6 && u < 0.78 && v > 0.24 && v < 0.36;
  if (badge)
    return u > 0.62 && u < 0.76 && v > 0.27 && v < 0.33 && Math.round((v - 0.27) / 0.012) % 2 === 0
      ? [70, 74, 80]
      : [214, 218, 220];
  if (segD(u, v, [0.4, 0.8], [0.63, 0.36]) < 0.009 || segD(u, v, [0.53, 0.8], [0.74, 0.36]) < 0.009)
    return [236, 236, 232];
  if (segD(u, v, SHOULDER, ELBOW) < 0.11 || inPoly(u, v, TORSO)) {
    if (v < 0.05 && Math.sin(u * 90) > 0.2) return null; // its painted bottom edge
    const k = Math.floor((n + 1.4) * 2.5 + Math.sin(u * 23 - v * 17) * 1.5) % SHIRT.length;
    return SHIRT[(k + SHIRT.length) % SHIRT.length];
  }
  return null;
}
  const paint = (cols, rows, p, colour, put) => {
    for (let r = 0; r < rows; r++) {
      let start = 0, cur = null;
      for (let c = 0; c <= cols; c++) {
        const col = c < cols ? colour((c + 0.5) * p, (r + 0.5) * p) : null;
        const same = col && cur && col[0] === cur[0] && col[1] === cur[1] && col[2] === cur[2];
        if (!same) {
          if (cur) put(start * p, c * p, r * p, (r + 1) * p, cur);
          start = c;
          cur = col;
        }
      }
    }
  };
  m.flat(WF, NF, EF, G0, "#5f5b57");
  for (let x = WF + 0.6; x < EF; x += 0.6) m.flat(x, NF, x + 0.012, G0, "#524e4b");
  for (let y = NF + 0.6; y < G0; y += 0.6) m.flat(WF, y, EF, y + 0.012, "#524e4b");
  m.flat(WF, NF, COL[0], COL_D, "#57534f"); // the recess, in its shade
  // the walls' linings (as high as their wall: 1 m, rising to 2.4 m with it, see wallTop in app.js)
  m.lining(WF + L, COL[0], NF, NF + L, "#d8d6d0", "n");
m.lining(COL[0], COL[1], NF, COL_D, "#eeece6", "n");
m.lining(COL[1], EF - L, NF, NF + L, "#ecebe6", "n");
m.lining(WF, WF + L, NF, G0, "#ebe9e3", "w");
m.lining(EF - L, EF, NF, G0, "#f5f5f3", "e"); // the recess's back the column the north wall the west wall the whiteboard wall
  m.block(WF, COL[1], NF, COL_D);
  // the west wall: the mural (the rays, the portrait, the name round the head), the projector high up by it
  {
    const f = WF + L, at = (u0, u1, z0, z1, d0, d1, c) => m.box(f + d0, f + d1, u0, u1, z0, z1, c);
    const BASE = [232, 230, 224];
    at(NF, G0, 0, 2.38, 0, 0.001, BASE); // the skin
    at(NF, G0, 0, 0.08, 0.001, 0.008, SKIRT); // the skirting
    const y = u => MURAL_Y - u, put = (u0, u1, z0, z1, c) => at(y(u1), y(u0), MURAL_Z + z0, MURAL_Z + z1, 0.001, 0.0025, c);
    const beams = [{
        pts: [[-2.5, 1.5], [-2.5, 1.18], [0.02, 0.62], [0.02, 0.8]], c: [248, 247, 244], }, {
        pts: [[-2.5, 1.12], [-2.5, 1.0], [0.02, 0.56], [0.02, 0.6]], c: [210, 208, 202], }, {
        pts: [[-2.5, 0.78], [-2.5, 0.42], [0.02, 0.36], [0.02, 0.5]], c: [247, 246, 242], }, {
        pts: [[-2.5, 0.36], [-2.5, 0.26], [0.02, 0.3], [0.02, 0.33]], c: [212, 210, 204], }, {
        pts: [[-1.7, 1.52], [-1.25, 1.52], [0.04, 0.98], [0.04, 0.9]], c: [244, 243, 239], }];
    const ox = 2.5, p = 0.04;
    paint(Math.round(2.56 / p), Math.round(1.56 / p), p, (u, v) => {
        for (const b of beams) if (inPoly(u - ox, v, b.pts)) return b.c;
        return null;
      }, (u0, u1, z0, z1, c) => put(u0 - ox, u1 - ox, z0, z1, c));
    const put2 = (u0, u1, z0, z1, c) => at(y(u1), y(u0), MURAL_Z + z0, MURAL_Z + z1, 0.0025, 0.004, c);
    const S = MURAL_S;
    paint(Math.round((1.16 * S) / 0.02), Math.round((1.38 * S) / 0.02), 0.02, (u, v) => portrait(u / S, v / S), put2);
    const text = "DONALD KNUTH", q = 0.011 * S, R = 0.31 * S, from = (240 / 180) * Math.PI, hu = HEAD[0] * S, hv = HEAD[1] * S;
    const cells = Math.ceil((R + 8 * q) / q) + 1;
    for (let a = -cells; a <= cells; a++)
      for (let b = -cells; b <= cells; b++) {
        const du = a * q, dv = b * q, r = Math.hypot(du, dv);
        if (r < R || r >= R + 7 * q) continue;
        let th = Math.atan2(dv, du);
        if (th < 0) th += 2 * Math.PI;
        const s = (from - th) * (R + 3.5 * q), col = Math.floor(s / q);
        if (s < 0) continue;
        const k = Math.floor(col / 6), cx = col % 6, row = 6 - Math.floor((r - R) / q);
        if (k >= text.length || cx > 4) continue;
        if (GLYPH[text[k]][row][cx] === "1")
          put2(hu + du - q / 2, hu + du + q / 2, hv + dv - q / 2, hv + dv + q / 2, [74, 72, 70]);
      }
    const py = 2.0;
    at(py - 0.03, py + 0.03, 2.27, 2.38, 0.56, 0.6, [60, 60, 64]); // the rod
    at(py - 0.17, py + 0.17, 2.14, 2.27, 0.44, 0.74, [238, 238, 236]); // the body
    at(py + 0.04, py + 0.12, 2.17, 2.24, 0.74, 0.76, [60, 66, 76]); // the lens
    m.end({ wall: "w" });
  }
  // the north wall: the recess (only its skirting), the column's skirting; the three roller blinds on the windows
  {
    const f = NF + L, at = (u0, u1, z0, z1, d0, d1, c, y = f) => m.box(u0, u1, y + d0, y + d1, z0, z1, c);
    at(WF + L, COL[0], 0, 2.38, 0, 0.001, [216, 214, 208]);
    at(WF + L, COL[0], 0, 0.08, 0.001, 0.008, SKIRT);
    m.end({ wall: "n" });
    at(COL[0], COL[1], 0, 2.38, 0, 0.001, [238, 236, 230], COL_D); // the column's face
    at(COL[0], COL[1], 0, 0.08, 0.001, 0.008, SKIRT, COL_D);
    m.end({ wall: "n" });
    at(COL[1], EF - L, 0, 2.38, 0, 0.001, [236, 235, 230]);
    at(COL[1], EF - L, 0, 0.08, 0.001, 0.008, SKIRT);
    windowParts(at, BLINDS[0][0], BLINDS[BLINDS.length - 1][1], 0.001); // the windows, floor to ceiling, the grey blinds down (windows.js)
    at(ex(1.23), ex(1.01), 1.45, 1.75, 0.001, 0.003, [250, 250, 248]);
    at(ex(0.97), ex(0.75), 1.48, 1.78, 0.001, 0.003, [250, 250, 248]); // notices
    for (let z = 1.52; z < 1.72; z += 0.03) {
      at(ex(1.2), ex(1.05), z, z + 0.008, 0.003, 0.004, [110, 110, 114]);
      at(ex(0.94), ex(0.79), z + 0.03, z + 0.038, 0.003, 0.004, [110, 110, 114]);
    }
    at(ex(0.61), ex(0.51), 1.12, 1.38, 0.001, 0.025, [244, 244, 242]); // the intercom
    at(ex(0.58), ex(0.54), 1.2, 1.32, 0.025, 0.028, [120, 124, 130]);
    at(ex(0.43), ex(0.35), 1.35, 1.48, 0.001, 0.02, [246, 246, 244]); // the remote's holder
    at(ex(0.73), ex(0.63), 1.02, 1.24, 0.001, 0.09, [246, 246, 246]); // the sanitiser
    at(ex(0.7), ex(0.66), 0.98, 1.02, 0.03, 0.06, [200, 200, 204]);
    at(ex(0.83), ex(0.49), 0.86, 0.88, 0.001, 0.13, [28, 28, 31]); // the shelf
    at(ex(0.78), ex(0.72), 0.88, 1.0, 0.03, 0.09, [80, 150, 110]);
    at(ex(0.65), ex(0.53), 0.88, 0.94, 0.02, 0.1, [190, 190, 194]);
    at(ex(0.25), ex(0.13), 2.24, 2.34, 0.001, 0.1, [244, 244, 242]); // the dome camera
    at(ex(0.22), ex(0.16), 2.2, 2.24, 0.03, 0.08, [40, 40, 44]);
    m.end({ wall: "n" });
  }
  // the whiteboard wall: white, glossy; marker hatching at both ends (rows of slanted strokes)
  {
    const f = EF - L, at = (u0, u1, z0, z1, d0, d1, c) => m.box(f - d1, f - d0, u0, u1, z0, z1, c);
    at(NF, G0, 0, 2.38, 0, 0.001, [247, 247, 245]);
    at(NF, G0, 0, 0.08, 0.001, 0.008, SKIRT);
    at(NF, G0, 2.2, 2.38, 0.001, 0.002, [238, 238, 234]);
    const hatch = (y0, y1, z0, z1, ink) => {
      for (let s = y0; s < y1; s += 0.075) {
        for (let k = 0; k < 14; k++) {
          const yy = s + k * 0.018, zz = z0 + k * 0.045;
          if (yy > y1 || zz > z1) break;
          at(yy, yy + 0.014, zz, zz + 0.04, 0.001, 0.002, ink);
        }
      }
    };
    hatch(0.35, 1.05, 0.95, 1.75, [150, 152, 160]);
    hatch(5.15, 5.95, 0.9, 1.9, [140, 144, 152]);
    const r = seeded(9);
    for (let u = 5.32, k = 0; k < 16; k++) {
      const w = 0.012, h = 0.03 + r() * 0.07;
      at(u, u + w, 1.36 + r() * 0.02, 1.36 + h, 0.002, 0.003, [90, 92, 100]);
      u += 0.014 + (k % 4 === 3 ? 0.03 : 0.004);
    }
    for (const y of [2.3, 4.3]) {
      at(y, y + 0.16, 0.3, 0.38, 0.001, 0.015, [246, 246, 244]);
      at(y + 0.03, y + 0.06, 0.32, 0.36, 0.015, 0.016, [160, 160, 164]);
      at(y + 0.1, y + 0.13, 0.32, 0.36, 0.015, 0.016, [160, 160, 164]);
    }
    m.end({ wall: "e" });
  }
  // the glass (glass.js, the same from both sides): its black frame (the rails, the posts between the panes
  {
    const x0 = DOOR[0] - 0.12, len = 71 * 0.016;
    m.pane({ ax: 1, c: (G0 + G1) / 2, lo: WF + L, hi: EF - L, t: G1 - G0, n: [0, 1], bands: [{ z0: 0.3, z1: 1.25, c: FROST }, { z0: 1.38, z1: 1.52, c: FROST }], bottom: 0.05, topRail: 0.06, posts: [...[19.25, 20.75, 22.25].map(x => [x - 0.02, x + 0.02]), [DOOR[0] - 0.05, DOOR[0]], [DOOR[1], DOOR[1] + 0.04]], handles: [{ u: DOOR[0] + 0.0925, z0: 0.75, z1: 1.7 }], texts: [{ text: "DONALD KNUTH", u0: x0 - len, u1: x0, top: 1.6, q: 0.016, c: [246, 248, 248] }]});
  }
  // the training tables: a white top on two white legs at its ends (a foot across on two castors
  const table = (tx, ty, w, d, panel, h = 0.73) => {
    const x0 = tx - w / 2, x1 = tx + w / 2, y0 = ty - d / 2, y1 = ty + d / 2;
    m.box(x0, x1, y0, y1, h - 0.03, h, WHITE, { edge: "rgba(170,170,166,.9)" });
    for (const y of [y0 + 0.06, y1 - 0.1]) {
      m.box(x0 + 0.02, x1 - 0.02, y, y + 0.04, 0.05, 0.085, LEG); // the foot
      for (const x of [x0 + 0.03, x1 - 0.07]) m.box(x, x + 0.04, y + 0.005, y + 0.035, 0, 0.05, CASTER);
      m.box(tx - 0.02, tx + 0.02, y + 0.005, y + 0.035, 0.085, h - 0.06, LEG); // the column
      m.box(x0 + 0.04, x1 - 0.04, y - 0.005, y + 0.045, h - 0.06, h - 0.03, LEG); // the arm
      const out = y < ty ? y - 0.017 : y + 0.045;
      m.box(tx - 0.04, tx + 0.04, out, out + 0.012, h - 0.13, h - 0.05, KNOB); // the knob
    }
    const px = panel > 0 ? x1 - 0.04 : x0 + 0.025;
    m.box(px, px + 0.015, y0 + 0.13, y1 - 0.13, 0.26, h - 0.06, PANEL); // the panel
  };
  const laptop = (lx, ly, h = 0.73) => {
    m.laptop(lx, ly, h, "e");
  };
  const rnd = seeded(2026);
  for (const tx of TCOLS)
    for (const ty of TROWS) {
      table(tx, ty, 0.4, 1.4, 1);
      laptop(tx - 0.05, ty - 0.35); laptop(tx - 0.05, ty + 0.35);
      m.end();
      m.block(tx - 0.2, tx + 0.2, ty - 0.7, ty + 0.7);
      for (const dy of [-0.35, 0.35])
        m.chair(tx - 0.41, ty + dy, { style: "nest", black: rnd() < 0.25 });
    }
  {
    const tx = ex(1.17), ty = 0.97, h = 0.73;
    table(tx, ty, 0.5, 1.0, -1);
    m.box(tx - 0.2, tx - 0.06, ty - 0.45, ty - 0.2, h, h + 0.1, [110, 170, 120]); // the tissues
    m.box(tx - 0.16, tx - 0.1, ty - 0.37, ty - 0.28, h + 0.1, h + 0.13, [250, 250, 250]);
    const lx = tx + 0.05, ly = ty + 0.1;
    m.laptop(lx, ly, h, "w");
    m.box(tx - 0.05, tx + 0.09, ty + 0.36, ty + 0.375, h, h + 0.015, [40, 70, 170]); // the marker
    m.end();
    m.block(tx - 0.25, tx + 0.25, ty - 0.5, ty + 0.5);
    m.chair(ex(0.49), ty);
    const bx = ex(0.31), by = 1.62;
    m.box(bx - 0.12, bx + 0.12, by - 0.12, by + 0.12, 0, 0.36, [24, 24, 27]);
    m.box(bx - 0.1, bx + 0.1, by - 0.1, by + 0.1, 0.36, 0.365, [56, 56, 60]);
    m.end();
    m.block(bx - 0.12, bx + 0.12, by - 0.12, by + 0.12);
  }
```

### A.12 laptop.js

In the builder's own frame, instanced; `lid` turns it.

```ts
export const MACBOOK = { W: 0.304, D: 0.215, base: 0.014, lid: 0.205 };
const ALU = [196, 200, 207], ALU_LID = [204, 208, 214], KEYS = [28, 29, 32], PAD = [176, 180, 187], BEZEL = [14, 14, 16], SCREEN = [62, 92, 132], LOGO = [238, 239, 242];
// R(u0, u1, v0, v1, z0, z1, rgb, side): u towards the lid, v across it; side: "front" seen only from the person's side
function laptop(R, z = 0) {
  const { W, D } = MACBOOK, h = D / 2, top = z + MACBOOK.base;
  R(-h, h, -W / 2, W / 2, z, top, ALU); // the base
  const rows = [[h - 0.028, h - 0.018], [h - 0.05, h - 0.032], [h - 0.072, h - 0.054], [h - 0.094, h - 0.076], [h - 0.116, h - 0.098]];
  for (const [u0, u1] of rows) R(u0, u1, -0.128, 0.128, top, top + 0.0012, KEYS);
  R(-h + 0.012, h - 0.124, -0.066, 0.066, top, top + 0.0008, PAD); // the trackpad
  R(h, h + 0.006, -W / 2, W / 2, z, z + MACBOOK.lid, ALU_LID);
  R(h + 0.006, h + 0.0066, -0.013, 0.013, z + 0.1, z + 0.126, LOGO, "back");
  R(h - 0.002, h, -W / 2 + 0.004, W / 2 - 0.004, top, z + MACBOOK.lid - 0.004, BEZEL, "front");
  R(h - 0.0035, h - 0.002, -W / 2 + 0.014, W / 2 - 0.014, top + 0.016, z + MACBOOK.lid - 0.014, SCREEN, "front");
}
```

### A.13 lecture.js (floor 1)

```ts
const BLACK = [28, 28, 31], WHITE = [240, 240, 236], STEEL = [70, 72, 76], MESH = [44, 44, 47];
const BOARD = [44, 50, 48], CHALK = [236, 214, 224], CHALK_DIM = [92, 98, 96], OAK = [196, 132, 74];
const FOAM = [24, 24, 27], FOAM_LINE = [50, 50, 54], CREAM = [236, 230, 214];
const X0 = 5.1, X1 = 16.4, Y0 = 10.1, Y1 = 19.6, FACE = 0.07; // FACE: half a wall's thickness
const PITCH = 1.3, STEP = 0.2, ROWS = 6, AISLE = 11.6; // rows front (1) to back (6); seats from y AISLE
const rowX = k => X0 + (ROWS - k) * PITCH; // the back edge of row k's floor
const rowZ = k => Math.max(0, k - 2) * STEP; // rows 1 and 2 on the floor
const SEATS = [...Array(10).keys()].map(k => 19.1 - k * 0.79); // the chairs along a row, south to north
const TABLE_H = 0.7;
const SOUTH_PILLAR = [7.66, 7.92], SOUTH_PILLAR_OUT = 0.3;
const NORTH_PILLARS = [5.28, 7.2, 9.08, 10.98], PILLAR_W = 0.45, PILLAR_OUT = 0.7;
const PILLAR_FRONT = Y0 + FACE + 0.015 + PILLAR_OUT; // where the pillars' faces stand
const WEST_FACE = X0 + FACE + 0.05, SOUTH_FACE = Y1 - FACE - 0.07, NORTH_FACE = Y0 + FACE + 0.17, SOUTH_END = SOUTH_FACE - 0.1;
const GLYPH = {
  P: ["111", "101", "111", "100", "100"], I: ["111", "010", "010", "010", "111"], C: ["111", "100", "100", "100", "111"], S: ["111", "100", "111", "001", "111"], A: ["010", "101", "111", "101", "101"], R: ["110", "101", "110", "101", "101"], T: ["111", "010", "010", "010", "010"], D: ["110", "101", "101", "101", "110"], E: ["111", "100", "110", "100", "111"], M: ["101", "111", "111", "101", "101"], Y: ["101", "101", "010", "010", "010"], };
  const fx0 = X0 + FACE, fx1 = X1 - FACE, fy0 = Y0 + FACE, fy1 = Y1 - FACE;
  m.flat(fx0, fy0, fx1, fy1, "#45464a");
  m.flat(fx1, fy0, X1 + FACE, 11.3, "#45464a");
  for (let x = fx0 + 0.6; x < fx1; x += 0.6) m.flat(x, fy0, x + 0.012, fy1, "#55565b");
  for (let y = fy0 + 0.6; y < fy1; y += 0.6) m.flat(fx0, y, fx1, y + 0.012, "#55565b");
  // the steps: each raised row a block of beige tiles (its edge a line of grey), dark grey where it crosses the aisle
  for (let k = 3; k <= ROWS; k++) {
    const x0 = Math.max(rowX(k), WEST_FACE), x1 = rowX(k) + PITCH, z = rowZ(k);
    const [p0, p1] = SOUTH_PILLAR, pf = Y1 - FACE - SOUTH_PILLAR_OUT;
    const cuts = [[x0, Math.min(x1, p0), SOUTH_FACE], [Math.max(x0, p0), Math.min(x1, p1), pf], [Math.max(x0, p1), x1, SOUTH_FACE]];
    for (const [a, b, y1] of cuts) if (b > a + 0.01) m.box(a, b, AISLE - 0.2, y1, 0, z, "#d4cbbb");
    let a = x0;
    for (const p of [...NORTH_PILLARS, Infinity]) {
      const b = Math.min(x1, p);
      if (b > a + 0.01) m.box(a, b, NORTH_FACE, AISLE - 0.2, 0, z, "#505155");
      if (p === Infinity || p >= x1) break;
      const e = Math.min(x1, p + PILLAR_W);
      if (e > Math.max(a, p) + 0.01) m.box(Math.max(a, p), e, PILLAR_FRONT, AISLE - 0.2, 0, z, "#505155");
      a = Math.max(a, e);
    }
  }
  // the tables
  for (let k = 1; k <= ROWS; k++) {
    const xs = rowX(k), z = rowZ(k), tx0 = xs + 0.75, tx1 = xs + 1.22, top = z + TABLE_H; // (close to the chairs: the laptop under the sitter's hands)
    const ty0 = AISLE, ty1 = k === 1 ? 18.9 : SOUTH_END; // the front row ends at the teacher's desk
    const parts = 4, len = (ty1 - ty0) / parts;
    for (let p = 0; p < parts; p++) {
      const a = ty0 + p * len, b = a + len;
      m.box(tx0, tx1, a + 0.004, b - 0.004, top - 0.03, top, WHITE, { edge: "rgba(170,170,166,.9)" });
      for (const y of p === 0 ? [a + 0.02, b - 0.06] : [b - 0.06]) {
        m.box(tx0 + 0.02, tx1 - 0.02, y, y + 0.04, z, z + 0.035, BLACK);
        m.box(tx0 + 0.02, tx1 - 0.02, y, y + 0.04, top - 0.065, top - 0.03, BLACK);
        m.box(tx0 + 0.02, tx0 + 0.06, y, y + 0.04, z + 0.035, top - 0.065, BLACK);
        m.box(tx1 - 0.06, tx1 - 0.02, y, y + 0.04, z + 0.035, top - 0.065, BLACK);
      }
    }
    if (k >= 2) {
      const ya = ty0 + 0.06, yb = ty1 - 0.06;
      m.box(tx1 - 0.019, tx1 - 0.013, ya, yb, z + 0.04, z + 0.3, MESH);
      for (let y = ya + 0.12; y < yb; y += 0.12)
        m.box(tx1 - 0.013, tx1 - 0.01, y, y + 0.01, z + 0.04, z + 0.3, [70, 70, 74]);
      if (k >= 3) m.box(tx1 - 0.017, tx1 - 0.004, ya, yb, z + 0.3, top - 0.03, WHITE, { edge: "rgba(186,186,180,.9)" });
    }
    const ys = k === 1 ? SEATS.filter(y => y < 18.6) : SEATS;
    for (const y of ys) {
      m.chair(xs + 0.45, y, { z, flip: true });
      m.place("desk", xs + 0.6, y, { flip: true, back: false });
      const lx = tx0 + 0.005;
      m.laptop(lx + 0.12, y, top, "e");
     
    }
    m.end();
    m.block(tx0, tx1, ty0, ty1);
  }
  // the teacher's desk: a desk of its own along the south wall, at the front row's end 
  const dx0 = rowX(1) + 1.28, dx1 = dx0 + 1.4, dy0 = 18.3, dy1 = 18.9;
  {
    m.box(dx0, dx1, dy0, dy1, TABLE_H - 0.03, TABLE_H, WHITE, { edge: "rgba(170,170,166,.9)" });
    for (const x of [dx0 + 0.08, dx1 - 0.14]) {
      m.box(x - 0.02, x + 0.08, dy0 + 0.03, dy1 - 0.03, 0, 0.04, BLACK); // the foot
      m.box(x, x + 0.06, (dy0 + dy1) / 2 - 0.04, (dy0 + dy1) / 2 + 0.04, 0.04, TABLE_H - 0.06, BLACK); // the leg
      m.box(x - 0.01, x + 0.07, dy0 + 0.06, dy1 - 0.06, TABLE_H - 0.06, TABLE_H - 0.03, BLACK); // the bracket
    }
    m.box(dx0 + 0.14, dx1 - 0.2, (dy0 + dy1) / 2 - 0.02, (dy0 + dy1) / 2 + 0.02, TABLE_H - 0.09, TABLE_H - 0.06, BLACK);
    m.box(dx0 + 0.12, dx0 + 0.34, dy0 + 0.1, dy0 + 0.3, TABLE_H, TABLE_H + 0.1, [236, 226, 200]); // tissues
    m.box(dx0 + 0.2, dx0 + 0.27, dy0 + 0.16, dy0 + 0.23, TABLE_H + 0.1, TABLE_H + 0.13, [252, 252, 252]);
    m.box(dx0 + 0.5, dx0 + 0.84, dy0 + 0.14, dy0 + 0.2, TABLE_H, TABLE_H + 0.012, [238, 238, 238]); // a power strip on it
    m.box(dx0 + 0.9, dx0 + 1.06, dy0 + 0.1, dy0 + 0.16, TABLE_H, TABLE_H + 0.02, [30, 30, 33]); // remotes
    m.box(dx0 + 1.0, dx0 + 1.16, dy0 + 0.24, dy0 + 0.3, TABLE_H, TABLE_H + 0.02, [236, 236, 236]);
    m.box(dx0 + 0.3, dx0 + 0.5, dy1 - 0.12, dy1 - 0.08, 0, 0.02, [236, 236, 236]); // a power strip below
    m.box(dx0 + 0.36, dx0 + 0.38, dy1 - 0.1, dy1 - 0.04, 0.02, TABLE_H - 0.03, [200, 200, 200]); // its cable
    m.end();
    m.block(dx0, dx1, dy0, dy1);
  }
  {
    const x1 = X1 - FACE - 0.09, x0 = x1 - 0.42, y0 = SOUTH_END - 0.5, y1 = SOUTH_END; // in the corner
    m.box(x0, x1, y0, y1, 0, 0.04, [40, 40, 44]);
    m.box(x0, x0 + 0.02, y0, y1, 0.04, 0.58, WHITE);
    m.box(x1 - 0.02, x1, y0, y1, 0.04, 0.58, WHITE);
    m.box(x0 + 0.02, x1 - 0.02, y1 - 0.02, y1, 0.04, 0.58, WHITE);
    m.box(x0, x1, y0, y1, 0.58, 0.61, WHITE, { edge: "rgba(186,186,180,.9)" });
    m.box(x0 + 0.05, x1 - 0.05, y0 + 0.06, y1 - 0.06, 0.04, 0.48, [24, 24, 27]); // the computer in it
    m.box(x0 + 0.04, x0 + 0.26, y0 + 0.08, y0 + 0.24, 0.61, 0.72, [96, 186, 90]); // a green box
    m.box(x0 + 0.2, x1 - 0.04, y0 + 0.28, y1 - 0.06, 0.61, 0.66, [120, 70, 40]); // a brown pouch
    m.end();
    m.block(x0, x1, y0, y1);
  }
  {
    const cx = (dx0 + dx1) / 2, cy = 19.18, OB = [30, 30, 33];
    m.box(cx - 0.27, cx - 0.03, cy - 0.02, cy + 0.02, 0.04, 0.07, OB);
    m.box(cx + 0.03, cx + 0.27, cy - 0.02, cy + 0.02, 0.04, 0.07, OB);
    m.box(cx - 0.02, cx + 0.02, cy - 0.27, cy - 0.03, 0.04, 0.07, OB);
    m.box(cx - 0.02, cx + 0.02, cy + 0.03, cy + 0.25, 0.04, 0.07, OB);
    m.box(cx - 0.03, cx + 0.03, cy - 0.03, cy + 0.03, 0.04, 0.07, OB);
    for (const [u, v] of [[-0.25, 0], [0.25, 0], [0, -0.25], [0, 0.23]])
      m.box(cx + u - 0.022, cx + u + 0.022, cy + v - 0.022, cy + v + 0.022, 0, 0.04, [20, 20, 22]);
    m.box(cx - 0.025, cx + 0.025, cy - 0.025, cy + 0.025, 0.07, 0.4, [90, 92, 96]); // the gas lift
    m.box(cx - 0.24, cx + 0.24, cy - 0.24, cy + 0.2, 0.4, 0.48, OB); // the seat
    m.box(cx - 0.22, cx + 0.22, cy + 0.2, cy + 0.25, 0.5, 1.0, [40, 40, 44]); // the mesh back
    m.box(cx - 0.24, cx + 0.24, cy + 0.2, cy + 0.26, 1.0, 1.04, OB);
    for (const u of [-0.27, 0.23]) {
      m.box(cx + u, cx + u + 0.04, cy - 0.02, cy + 0.02, 0.48, 0.66, OB); // the arms
      m.box(cx + u, cx + u + 0.04, cy - 0.2, cy + 0.12, 0.66, 0.69, OB);
    }
    m.end();
  }
  const teacherSeat = { i: (dx0 + dx1) / 2, j: 19.14, flip: false, back: true, teacher: true };
  // the east wall: the chalkboard and its lining; the dark pillar south of it
  const EF = X1 - FACE; // the wall's face
  const by0 = 12.75, by1 = 17.25, col = (by1 - by0) / 3, bf = EF - 0.06; // bf: the boards' face
  for (const y of [by0 - 0.05, by0 + col - 0.02, by0 + 2 * col - 0.02, by1 + 0.01])
    m.box(bf - 0.02, EF - 0.005, y, y + 0.04, 0, 0.98, STEEL);
  m.box(bf - 0.07, bf - 0.02, by0, by1, 0.8, 0.83, [150, 152, 156]); // the chalk ledge
  m.box(bf - 0.06, bf - 0.03, by0 + 0.5, by0 + 0.62, 0.83, 0.85, [250, 250, 250]); // a piece of chalk
  m.box(bf - 0.06, bf - 0.02, by0 + 2.3, by0 + 2.5, 0.83, 0.88, [120, 84, 52]); // a sponge
  m.end({ wall: "e" });
  for (const y of [by0 - 0.05, by0 + col - 0.02, by0 + 2 * col - 0.02, by1 + 0.01])
    for (const [z0, z1] of [[0.98, 1.555], [1.585, 2.3]])
      m.box(bf - 0.02, EF - 0.005, y, y + 0.04, z0, z1, STEEL);
  m.box(bf - 0.02, EF - 0.005, by0 - 0.05, by1 + 0.05, 2.3, 2.38, STEEL); // the top rail
  m.box(bf - 0.02, EF - 0.005, by0 - 0.05, by1 + 0.05, 1.555, 1.585, STEEL); // between the two tiers
  for (let c = 0; c < 3; c++)
    for (const [z0, z1] of [[0.85, 1.55], [1.59, 2.29]]) {
      const a = by0 + c * col + 0.02, b = by0 + (c + 1) * col - 0.02;
      m.box(bf, EF - 0.01, a, b, z0, z1, BOARD);
      if (!(c === 1 && z0 > 1.5))
        for (const [u, v, w, h] of [[0.2, 0.25, 0.5, 0.03], [0.7, 0.45, 0.35, 0.02], [0.35, 0.55, 0.6, 0.025]])
          m.box(bf - 0.002, bf, a + u, a + u + w, z0 + v * (z1 - z0), z0 + v * (z1 - z0) + h, CHALK_DIM);
    }
  m.end({ wall: "e" });
  {
    const p = 0.042, a = by0 + col, mid = a + col / 2;
    ["PICSART", "ACADEMY"].forEach((word, line) => {
      const w = (word.length * 4 - 1) * p, ya = mid - w / 2, zt = 2.17 - line * 0.3;
      [...word].forEach((ch, n) => GLYPH[ch].forEach((row, r) => [...row].forEach((on, c) => {
            if (on === "1")
              m.box(bf - 0.005, bf - 0.002, ya + (n * 4 + c) * p, ya + (n * 4 + c + 1) * p - 0.006, zt - (r + 1) * p + 0.006, zt - r * p, CHALK);
          })));
    });
  }
  m.end({ wall: "e" });
  m.lining(EF - 0.02, EF, 11.32, 17.45, "#ece6d6", "e");
  m.lining(EF - 0.02, EF, 17.45, Y1 - FACE, "#4c4c50", "e");
  m.lining(X0 + FACE, X0 + FACE + 0.02, Y0 + FACE, Y1 - FACE, "#3a291c", "w");
  m.lining(X0 + FACE + 0.02, EF - 0.02, Y1 - FACE - 0.02, Y1 - FACE, "#4c4c50", "s");
  m.lining(SOUTH_PILLAR[0], SOUTH_PILLAR[1], Y1 - FACE - SOUTH_PILLAR_OUT, Y1 - FACE, "#47474b", "s");
  m.lining(11.6, 11.95, Y1 - FACE - 0.32, Y1 - FACE, "#47474b", "s");
  m.block(SOUTH_PILLAR[0], SOUTH_PILLAR[1], Y1 - FACE - SOUTH_PILLAR_OUT, Y1 - FACE);
  m.block(11.6, 11.95, Y1 - FACE - 0.32, Y1 - FACE);
  // the back wall: vertical oak slats
  const WF = X0 + FACE + 0.02;
  for (let y = Y0 + FACE + 0.03; y + 0.05 < Y1 - FACE; y += 0.09) m.box(WF, WF + 0.03, y, y + 0.05, 0, 2.38, OAK);
  m.end({ wall: "w" });
  // the south wall, west to east: the back wall's slats round the corner; the cream stretch between the two columns
  const SF = Y1 - FACE - 0.02, PIL = SOUTH_PILLAR, COL = [11.6, 11.95];
  for (let x = WF + 0.06; x < 6.6; x += 0.09) m.box(x, x + 0.05, SF - 0.03, SF, 0, 2.38, OAK);
  for (const [a, b] of [[0, 1.2], [1.9, 2.38]]) m.box(PIL[1], COL[0], SF - 0.004, SF, a, b, CREAM);
  for (const [a, b] of [[6.7, PIL[0]], [PIL[1], COL[0]], [COL[1], EF - 0.6]]) {
    m.box(a, b, SF - 0.05, SF, 1.2, 1.9, FOAM);
    for (let x = a + 0.12; x < b - 0.02; x += 0.12) m.box(x, x + 0.012, SF - 0.052, SF - 0.05, 1.2, 1.9, FOAM_LINE);
    for (let z = 1.32; z < 1.9; z += 0.12) m.box(a, b, SF - 0.054, SF - 0.052, z, z + 0.012, FOAM_LINE); // 5 lines
  }
  for (const x of [8.5, 9.6]) m.box(x, x + 0.16, SF - 0.09, SF - 0.05, 1.92, 2.04, [236, 236, 232]); // speakers
  for (let z = 2.08; z + 0.04 < 2.38; z += 0.07) m.box(COL[1] + 0.02, EF - 0.02, SF - 0.03, SF, z, z + 0.045, OAK); // 4 slats
  m.end({ wall: "s" });
  // the east wall south of the board: the foam and the horizontal slats round the corner
  m.box(EF - 0.07, EF - 0.02, 17.6, SF - 0.05, 1.2, 1.9, FOAM);
  for (let y = 17.72; y < SF - 0.07; y += 0.12) m.box(EF - 0.072, EF - 0.07, y, y + 0.012, 1.2, 1.9, FOAM_LINE);
  for (let z = 2.08; z + 0.04 < 2.38; z += 0.07) m.box(EF - 0.05, EF - 0.02, 17.6, SF - 0.05, z, z + 0.045, OAK);
  m.end({ wall: "e" });
  // the north side (a low inner wall here): dark pillars on the cream
  {
    const NF = Y0 + FACE;
    m.box(X0 + FACE + 0.05, NORTH_PILLARS[0], NF, NF + 0.015, 0, 1.0, CREAM);
    m.box(NORTH_PILLARS[0] + PILLAR_W, X1 + FACE - 0.002, NF, NF + 0.015, 0, 1.0, CREAM);
    m.end({ wall: "n" });
  }
  // the dark pillars along the north side: standing out of the wall from the floor, as tall as the wall stands
  for (const x of NORTH_PILLARS) {
    m.lining(x, x + PILLAR_W, x === NORTH_PILLARS[0] ? 10.45 : Y0 + FACE + 0.015, PILLAR_FRONT, "#4d4844", "n");
    m.block(x, x + PILLAR_W, Y0 + FACE, PILLAR_FRONT);
  }
  for (const x of NORTH_PILLARS) { // the foam on each pillar's face
    m.box(x + 0.03, x + PILLAR_W - 0.03, PILLAR_FRONT, PILLAR_FRONT + 0.04, 1.2, 1.9, FOAM);
    for (let u = x + 0.12; u < x + PILLAR_W - 0.05; u += 0.1) m.box(u, u + 0.012, PILLAR_FRONT + 0.04, PILLAR_FRONT + 0.042, 1.2, 1.9, FOAM_LINE);
    for (let z = 1.3; z < 1.85; z += 0.1) m.box(x + 0.03, x + PILLAR_W - 0.03, PILLAR_FRONT + 0.042, PILLAR_FRONT + 0.044, z, z + 0.012, FOAM_LINE); // 6 lines
    m.end({ wall: "n" });
  }
  // the lectern by the board's north end
  {
    const x0 = 15.45, x1 = 15.85, y0 = 11.95, y1 = 12.45;
    m.box(x0 - 0.04, x1 + 0.02, y0 - 0.03, y1 + 0.03, 0, 0.04, WHITE);
    m.box(x0, x1, y0, y1, 0.04, 1.02, WHITE, { edge: "rgba(186,186,180,.9)" });
    m.box(x0 - 0.08, x1 + 0.02, y0 - 0.04, y1 + 0.04, 1.02, 1.08, [250, 250, 248], { edge: "rgba(186,186,180,.9)" });
    m.box(x0 - 0.08, x0 - 0.05, y0 - 0.04, y1 + 0.04, 1.08, 1.1, [210, 210, 206]); // the lip
    m.end();
    m.block(x0 - 0.08, x1 + 0.02, y0 - 0.04, y1 + 0.04);
  }
  // the water corner (cooler.js, drawn in code): the cooler tucked between the last north pillar and the wall
  {
    const side = NORTH_PILLARS[3] + PILLAR_W, NF = Y0 + FACE + 0.015;
    m.cooler(side + 0.02, NF + 0.01, { face: "e" });
    m.cupHolder(NF + 0.01 + 0.31, side + 0.185, { dir: 1, lift: -0.44, axis: "y" });
    m.cupBin(side + 0.17, NF + 0.62);
    m.block(side, side + 0.35, NF, NF + 0.36);
    m.block(side, side + 0.32, NF + 0.47, NF + 0.77);
  }
```

### A.14 library.js (floor 1)

```ts
const WHITE = [240, 240, 236], LEG = [232, 232, 230], CASTER = [40, 40, 44], PANEL = [150, 152, 156], KNOB = [70, 72, 76];
const BRICK_PINK = [208, 190, 180], BRICK_WHITE = [238, 234, 228], MORTAR = [244, 242, 238];
const X0 = 0, X1 = 5.36, Y0 = 0, Y1 = 6.65, FACE = 0.07, GAP = 3.42;
const WF = X0 + FACE, EF = X1 - FACE, NF = Y0 + FACE, SF = Y1 - FACE;
const COLS = [0.95, 2.65, 4.35], ROWS = [0.8, 1.9, 3.0, 4.1, 5.2];
const PILASTERS = [2.1, 4.3], PIL_W = 0.25, PIL_OUT = 0.12;
const WINDOW = [1.7, 4.1];
const BAY = 4.88, COL_FRONT = 0.74;
  const rnd = seeded(4711);
  const bricks = (put, u0, u1, z0, z1) => {
    const H = 0.085, L = 0.26;
    for (let z = z0, r = 0; z + 0.02 < z1; z += H, r++) {
      const zt = Math.min(z1, z + H);
      put(u0, u1, zt - 0.009, zt, 0.003, 0.005, MORTAR);
      for (let u = u0 - ((r % 2) * L) / 2; u < u1; u += L) {
        const a = Math.max(u0, u + 0.008), b = Math.min(u1, u + L - 0.008);
        const k = rnd();
        if (b - a > 0.03 && k < 0.6) put(a, b, z + 0.004, zt - 0.011, 0, 0.003, k < 0.3 ? BRICK_PINK : BRICK_WHITE);
      }
    }
  };
  m.flat(WF, NF, EF, SF, "#bdb8b1");
  for (let x = WF + 0.6; x < EF; x += 0.6) m.flat(x, NF, x + 0.012, SF, "#aaa59e");
  for (let y = NF + 0.6; y < SF; y += 0.6) m.flat(WF, y, EF, y + 0.012, "#aaa59e");
  // the walls' linings (as high as their wall: 1 m, rising to 2.4 m with it, see wallTop in app.js)
  m.lining(WF, WF + 0.02, NF, SF, "#ddd5cd", "w");
m.lining(WF + 0.02, BAY, NF, NF + 0.02, "#ddd5cd", "n");
m.lining(WF + 0.02, GAP, SF - 0.02, SF, "#ecebe6", "s");
m.lining(EF - 0.02, EF, COL_FRONT, SF, "#e4e2de", "e"); // the west wall's brick the north wall's brick the white front wall the east wall's plaster
  for (const y of PILASTERS) {
    m.lining(WF + 0.02, WF + 0.02 + PIL_OUT, y, y + PIL_W, "#efede8", "w");
    m.block(WF, WF + 0.02 + PIL_OUT, y, y + PIL_W);
  }
  // the west wall: brick in the bays between the pilasters; a notice and the thermostat
  {
    const f = WF + 0.02, at = (u0, u1, z0, z1, d0, d1, c) => m.box(f + d0, f + d1, u0, u1, z0, z1, c);
    let a = NF;
    for (const y of [...PILASTERS, SF]) {
      bricks(at, a, y, 0.1, 2.12);
      a = y + PIL_W;
    }
    at(NF, SF, 0, 0.1, 0, 0.008, [214, 210, 204]); // the skirting
    at(5.0, 5.21, 1.3, 1.6, 0, 0.006, [250, 250, 248]); // the notice
    for (let z = 1.36; z < 1.56; z += 0.035) at(5.03, 5.18, z, z + 0.008, 0.006, 0.007, [90, 90, 94]);
    at(4.75, 4.83, 1.42, 1.5, 0, 0.02, [244, 244, 242]); // the thermostat
    at(NF, SF, 2.12, 2.38, 0, 0.004, [226, 222, 216]); // a plain strip at the top
    at(NF + 0.02, SF - 0.02, 2.16, 2.34, PIL_OUT + 0.01, PIL_OUT + 0.19, [30, 30, 33]); // the duct
    for (const y of [1.2, 3.3, 5.4]) at(y, y + 0.04, 2.155, 2.345, PIL_OUT + 0.19, PIL_OUT + 0.2, [52, 52, 56]); // its seams
    m.end({ wall: "w" });
  }
  // the north wall: brick round the window; the window: a dark frame, the glass, the sill
  {
    const f = NF + 0.02, at = (u0, u1, z0, z1, d0, d1, c) => m.box(u0, u1, f + d0, f + d1, z0, z1, c);
    const [w0, w1] = WINDOW, wz0 = 0.5, wz1 = 2.3;
    bricks(at, WF + 0.02, w0, 0.1, 2.38);
    bricks(at, w1, BAY, 0.1, 2.38);
    bricks(at, w0, w1, 0.1, wz0 - 0.06);
    bricks(at, w0, w1, wz1 + 0.04, 2.38);
    at(WF + 0.02, BAY, 0, 0.1, 0, 0.008, [214, 210, 204]);
    at(w0 - 0.05, w1 + 0.05, wz0 - 0.06, wz1 + 0.04, 0, 0.004, [56, 58, 62]); // the frame
    at(w0, w1, wz0, wz1, 0.004, 0.006, [176, 196, 208]); // the glass
    at(w0 - 0.08, w1 + 0.08, wz0 - 0.06, wz0 - 0.03, 0.006, 0.09, [236, 236, 232]); // the sill
    const third = (w1 - w0) / 3, low = [0.62, 0.62, 1.15];
    for (let k = 0; k < 3; k++) {
      const a = w0 + k * third + 0.02, b = w0 + (k + 1) * third - 0.02;
      at(a, b, low[k], wz1 - 0.06, 0.006, 0.012, [78, 80, 85]); // the blind
      at(a, b, low[k] - 0.03, low[k], 0.006, 0.016, [46, 48, 52]); // its bottom bar
      at(a - 0.01, b + 0.01, wz1 - 0.06, wz1, 0.006, 0.05, [60, 62, 66]); // the roller's box
    }
    for (let k = 1; k < 3; k++) {
      const u = w0 + k * third;
      at(u - 0.02, u + 0.02, wz0, wz1 - 0.06, 0.006, 0.02, [56, 58, 62]);
    } // mullions
    m.end({ wall: "n" });
  }
  // the front wall: white, the whiteboard in an aluminium frame with its marker tray
  {
    const f = SF - 0.02, at = (x0, x1, z0, z1, d0, d1, c) => m.box(x0, x1, f - d1, f - d0, z0, z1, c);
    const b0 = 0.95, b1 = 3.15, bz0 = 0.88, bz1 = 2.0;
    at(WF + 0.02, GAP, 0, 0.1, 0, 0.008, [214, 210, 204]);
    at(b0, b1, bz0, bz1, 0, 0.012, [198, 200, 204]); // the frame
    at(b0 + 0.02, b1 - 0.02, bz0 + 0.02, bz1 - 0.02, 0.012, 0.014, [250, 250, 248]); // the board
    at(b0 + 0.3, b0 + 1.1, bz0 + 0.7, bz0 + 0.74, 0.014, 0.015, [236, 238, 240]); // a shine on it
    at(b0 + 0.1, b1 - 0.1, bz0 - 0.03, bz0, 0, 0.07, [190, 192, 196]); // the tray
    at(b0 + 0.4, b0 + 0.54, bz0, bz0 + 0.02, 0.03, 0.05, [30, 60, 160]); // markers on it
    at(b0 + 0.6, b0 + 0.74, bz0, bz0 + 0.02, 0.03, 0.05, [30, 30, 34]);
    at(3.2, 3.3, 1.1, 1.2, 0, 0.015, [246, 246, 244]);
    at(3.2, 3.3, 0.3, 0.38, 0, 0.015, [246, 246, 244]);
    m.end({ wall: "s" });
  }
  // the east wall: white plaster, its texture a few faint patches
  {
    const f = EF - 0.02, at = (u0, u1, z0, z1, d0, d1, c) => m.box(f - d1, f - d0, u0, u1, z0, z1, c);
    at(COL_FRONT, SF, 0, 2.38, 0, 0.001, [228, 226, 222]);
    at(COL_FRONT, SF, 0, 0.1, 0.001, 0.008, [214, 210, 204]);
    const r = seeded(99);
    for (let k = 0; k < 70; k++) {
      const u = COL_FRONT + 0.05 + r() * (SF - COL_FRONT - 0.45), z = 0.15 + r() * 2.0, w = 0.1 + r() * 0.3, h = 0.04 + r() * 0.12;
      at(u, u + w, z, z + h, 0.001, 0.002 + (k % 3) * 0.0005, r() < 0.5 ? [233, 232, 228] : [222, 220, 216]);
    }
    m.end({ wall: "e" });
  }
  // the training tables: a white top on two white legs (a foot along the table's depth on two castors
  let n = 0;
  for (const ty of ROWS)
    for (const tx of COLS) {
      const x0 = tx - 0.6, x1 = tx + 0.6, y0 = ty - 0.12, y1 = ty + 0.38, h = 0.72;
      m.box(x0, x1, y0, y1, h - 0.03, h, WHITE, { edge: "rgba(170,170,166,.9)" });
      for (const x of [x0 + 0.06, x1 - 0.1]) {
        m.box(x, x + 0.04, y0 + 0.02, y1 - 0.02, 0.05, 0.085, LEG); // the foot
        for (const y of [y0 + 0.03, y1 - 0.07]) m.box(x + 0.005, x + 0.035, y, y + 0.04, 0, 0.05, CASTER); // castors
        m.box(x + 0.005, x + 0.035, (y0 + y1) / 2 - 0.02, (y0 + y1) / 2 + 0.02, 0.085, h - 0.06, LEG); // the column
        m.box(x - 0.005, x + 0.045, y0 + 0.04, y1 - 0.04, h - 0.06, h - 0.03, LEG); // the arm
        const out = x < tx ? x - 0.012 : x + 0.04;
        m.box(out, out + 0.012, (y0 + y1) / 2 - 0.035, (y0 + y1) / 2 + 0.035, h - 0.13, h - 0.06, KNOB); // the knob
      }
      m.box(x0 + 0.12, x1 - 0.12, y1 - 0.035, y1 - 0.02, 0.28, h - 0.06, PANEL); // the panel
      if (n === 7) m.box(tx - 0.08, tx + 0.08, y0 + 0.3, y0 + 0.35, h, h + 0.02, [246, 246, 244]); // a remote
      for (const dx of [-0.3, 0.3]) {
        const lx = tx + dx, ly = y0 + 0.13;
        m.laptop(lx, y0 + 0.13, h, "s");
       
        m.chair(lx, ty - 0.33);
      }
      m.end();
      m.block(x0, x1, y0, y1);
      n++;
    }
  // the teacher's small table at the front by the west wall (along it), the chair between it and the wall looking
  const tx0 = 0.72, tx1 = 1.22, ty0 = 5.74, ty1 = 6.44, th = 0.72;
  {
    m.box(tx0, tx1, ty0, ty1, th - 0.03, th, WHITE, { edge: "rgba(170,170,166,.9)" });
    for (const y of [ty0 + 0.04, ty1 - 0.08]) {
      m.box(tx0 + 0.02, tx1 - 0.02, y, y + 0.04, 0.05, 0.085, LEG);
      for (const x of [tx0 + 0.03, tx1 - 0.07]) m.box(x, x + 0.04, y + 0.005, y + 0.035, 0, 0.05, CASTER);
      m.box((tx0 + tx1) / 2 - 0.02, (tx0 + tx1) / 2 + 0.02, y + 0.005, y + 0.035, 0.085, th - 0.06, LEG);
      m.box(tx0 + 0.04, tx1 - 0.04, y - 0.005, y + 0.045, th - 0.06, th - 0.03, LEG);
    }
    m.box(tx0 + 0.25, tx1 - 0.06, ty1 - 0.18, ty1 - 0.02, th, th + 0.1, [238, 230, 212]); // tissues
    m.box(tx0 + 0.31, tx1 - 0.12, ty1 - 0.13, ty1 - 0.07, th + 0.1, th + 0.13, [252, 252, 252]);
    const lx = tx0 + 0.14, ly = 6.07;
    m.laptop(tx0 + 0.14, ly, th, "e");
    m.end();
    m.block(tx0, tx1, ty0, ty1);
    const bx0 = WF + 0.04, by1 = SF - 0.04;
    m.box(bx0, bx0 + 0.24, by1 - 0.24, by1, 0, 0.34, [26, 26, 29]);
    m.box(bx0 + 0.02, bx0 + 0.22, by1 - 0.22, by1 - 0.02, 0.34, 0.345, [60, 60, 64]);
    m.end();
    m.block(bx0, bx0 + 0.24, by1 - 0.24, by1);
  }
  m.chair(0.42, 6.07, { size: 0.46 });
```

### A.15 cooler.js: written by hand from cooler.js:155-640, NOT covered by the check; compare by eye

```ts
const DIR = { n: [0, -1], e: [1, 0], s: [0, 1], w: [-1, 0] };
// (x0, y0): the smaller corner of its footprint; the bottle's top is at .98k + .465k
function cooler(m, x0, y0, { white = false, face = "s", scale: k = 1, bottle = true } = {}) {
  const [fx, fy] = DIR[face], sx = fy, sy = -fx; // forward; across the front, from its left to its right as one faces it
  const W = 0.31 * k, D = 0.33 * k, H = 0.98 * k;
  const ex = Math.abs(fx) * D + Math.abs(sx) * W, ey = Math.abs(fy) * D + Math.abs(sy) * W, cx = x0 + ex / 2, cy = y0 + ey / 2;
  const P = (f, s) => [cx + fx * f + sx * s, cy + fy * f + sy * s];
  const B = (f0, f1, s0, s1, z0, z1, rgb) => { const [xa, ya] = P(f0, s0), [xb, yb] = P(f1, s1); m.box(xa, xb, ya, yb, z0, z1, rgb); };
  // on the front: u from its left edge, z up (both unscaled), n: how many mm proud of the front
  const F = (u0, u1, z0, z1, n, rgb) => B(D / 2, D / 2 + n * 0.001, u0 * k - W / 2, u1 * k - W / 2, z0 * k, z1 * k, rgb);
  B(-D / 2, D / 2, -W / 2, W / 2, 0, H - 0.002, white ? [232, 233, 230] : [26, 26, 29]);
  B(-D / 2, D / 2, -W / 2, W / 2, H - 0.002, H, white ? [244, 244, 241] : [34, 34, 38]);
  F(0.02, 0.29, 0.445, 0.45, 1, white ? [154, 157, 159] : [10, 10, 12]); // the lower door's seam
  F(0.045, 0.265, 0.49, 0.75, 1, [12, 12, 14]); // the recess
  F(0.07, 0.24, 0.68, 0.73, 2, [217, 219, 222]); // the plate of the taps
  for (const [u, rgb] of bottle ? [[0.105, [200, 69, 60]], [0.195, [63, 134, 200]]] : [[0.105, [230, 231, 233]], [0.195, [230, 231, 233]]]) {
    F(u, u + 0.035, 0.64, 0.68, 3, rgb); // hot, cold
    F(u + 0.01, u + 0.025, 0.62, 0.64, 3, [157, 162, 168]);
  }
  F(0.06, 0.25, 0.495, 0.525, 2, [43, 43, 48]); // the drip tray
  for (let n = 0; n < 9; n++) F(0.07 + n * 0.02, 0.076 + n * 0.02, 0.497, 0.523, 3, [85, 85, 92]); // its grille
  F(0.08, 0.15, 0.57, 0.6, 2, [126, 126, 127]); // the sticker (.55 of [220,220,220] over the recess)
  F(0.05, 0.12, 0.925, 0.932, 1, [184, 50, 43]); // the brand
  for (const [z, rgb] of [[0.93, [255, 210, 58]], [0.905, [106, 106, 112]], [0.88, [106, 106, 112]]]) F(0.267, 0.283, z - 0.008, z + 0.008, 1, rgb); // the lights
  if (!bottle) { m.end(); return; } // a flat top: no bottle, no cup
  const [bx, by] = P(0.01 * k, 0), [hx, hy] = P(D / 2 - 0.045 * k, 0.05 * k - W / 2);
  m.lathe({ at: [bx, by, H], profile: [[0, 0.07], [0.002, 0.07]].map(p => p.map(v => v * k)), rgb: white ? [201, 203, 207] : [17, 17, 20], seg: 20 }); // the bottle's seat
  m.lathe({ at: [bx, by, H], profile: [[0, 0.04], [0.035, 0.05], [0.07, 0.11], [0.1, 0.133], [0.2, 0.136], [0.3, 0.133], [0.4, 0.136], [0.44, 0.124], [0.465, 0.1]].map(p => p.map(v => v * k)), rgb: [52, 122, 200], cap: [100, 160, 218], seg: 24 });
  // the handle on the bottle's left side (as one faces the front): .155 out, .13 to .33 up
  const G = (s0, s1, z0, z1) => B(0.01 * k - 0.035 * k, 0.01 * k + 0.035 * k, -s1 * k, -s0 * k, H + z0 * k, H + z1 * k, [30, 85, 165]);
  G(0.149, 0.161, 0.13, 0.33); G(0.125, 0.149, 0.13, 0.145); G(0.125, 0.149, 0.315, 0.33); // (the two short bars that hold it: new, the old one hung in the air)
  m.lathe({ at: [hx, hy, H], profile: [[0, 0.026 * k], [0.085 * k, 0.036 * k]], rgb: [240, 241, 243], cap: [233, 235, 238], seg: 12 }); // a paper cup on the front left corner
  m.end();
}
// x0: the face it hangs on; y: the middle of the tube; axis "y": the face looks along y (x0 is a y, y an x)
function cupHolder(m, x0, y, { dir = 1, lift = 0, axis = "x" } = {}) {
  const r = 0.038, c = x0 + 0.05 * dir, XY = (p, q) => (axis === "y" ? [q, p] : [p, q]), BEIGE = [239, 226, 191];
  const L = (z, profile, rgb, cap, alpha) => m.lathe({ at: [...XY(c, y), z + lift], profile, rgb, cap, seg: 14, alpha });
  { const [xa, ya] = XY(x0, y - 0.03), [xb, yb] = XY(x0 + 0.015 * dir, y + 0.03); m.box(xa, xb, ya, yb, 0.92 + lift, 1.04 + lift, [216, 201, 162]); } // the bracket
  L(0.865, [[0, 0.022], [0.055, 0.03]], [242, 243, 245]); // the cup sticking out below
  L(0.92, [[0, r + 0.004], [0.07, r + 0.004]], BEIGE, [230, 216, 178]);
  L(0.99, [[0, r - 0.006], [0.27, r - 0.006]], [244, 245, 246], [246, 247, 248]); // the cups inside
  L(0.99, [[0, r], [0.36, r]], [225, 235, 242], undefined, 0.35); // the clear tube (the glass mesh)
  L(1.35, [[0, r + 0.004], [0.04, r + 0.004], [0.065, r - 0.01]], BEIGE, [239, 227, 195]); // the cap
  m.end();
}
function cupBin(m, x, y, { white = false, scale: k = 1 } = {}) {
  const H = 0.36 * k, r0 = 0.12 * k, r1 = 0.145 * k, rnd = seeded(white ? 977 : 4242);
  m.lathe({ at: [x, y, 0], profile: [[0, r0], [H, r1]], rgb: white ? [236, 238, 240] : [30, 30, 34], cap: white ? [141, 145, 151] : [11, 11, 13], seg: 20 });
  m.lathe({ at: [x, y, H - 0.035 * k], profile: [[0, r1 + 0.004 * k], [0.04 * k, r1 + 0.006 * k]], rgb: white ? [195, 198, 203] : [44, 44, 49], cap: white ? [124, 128, 135] : [21, 21, 24], seg: 20 }); // the bag over the rim
  for (let n = 0; n < (white ? 7 : 16); n++) { // the used cups: the order of the calls is the old one
    const a = rnd() * Math.PI * 2, s = Math.sqrt(rnd()) * 0.105 * k, z = H - 0.02 * k + (0.105 * k - s) * 0.55 + rnd() * 0.03 * k, tip = rnd() < 0.55, ang = rnd() * Math.PI * 2;
    m.lathe({ at: [x + Math.cos(a) * s, y + Math.sin(a) * s, tip ? z + 0.025 * k : z], axis: tip ? [Math.cos(ang), Math.sin(ang), 0.15] : undefined, profile: [[0, 0.024 * k], [0.07 * k, 0.033 * k]], rgb: [240, 241, 243], cap: [231, 233, 236], seg: 10 });
  }
  m.end();
}
```
