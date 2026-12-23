# 04. People: the white robots, what they wear, how they stand in the scene

Old files (`frontend/v2/` unless said otherwise): `masterwalk.js` (MW), `dress.js` (DR), `wear.js` (WR), `pictures.js` (PC),
`gl/people.js` (GP), `paint.js` (PT), `scenes.js`, `taphop.js`, `lessonwave.js`, `gl/intro.js`, `focus.js`, `life.js`, `order.js`,
`frontend/house-pieces.js` (HP). Pictures: `frontend/piecesV2/master3d-*.webp`, `frontend/piecesV2/wear/`.

Neighbours: camera and `HEIGHT_SCALE` = 03. Names over heads, follow ring, dotted way = 05. Talk bubble, teacher's card, hop and wave
timing, intro times, laptop glow in the building's material = 06. Wardrobe dialog = 14. This file only says what they need from people.

Units: **px** = camera pixels at zoom 1; **pp** = pixels of a robot picture; **tile** = plan unit (M = 1.6 tiles a metre);
**wu** = world unit (1 wu = 1 tile on the floor; height in wu = tiles * 0.6531972647, 03 §2.2). `K = 42.42640687` px per wu on the screen.

---

## 1. What it does

- [ ] Everyone on both floors is the same white robot with a dark visor and an antenna. 55 people on floor 1, 48 on floor 2. No cartoon people.
- [ ] A person keeps one height on the plan at any zoom: 80.6 px at zoom 1 (a wall in front of them is lower, a desk reaches the waist).
- [ ] Walking: 8 directions, 8 moments of a step. A foot put down stays at its point of the floor: the moment depends on the **distance
      gone**, not on time. Hurrying people step faster by themselves. One cycle (two steps) = 0.593 tile.
- [ ] Turning a corner the body turns over about 0.16 tile, through the sides between, not at once, and does not flicker between two sides.
- [ ] Setting off starts from the moment the feet pass each other. Stopping: the standing picture at once.
- [ ] When the camera is turned, a standing person turns side by side, one eighth per 70 ms, the shorter way; a walking one at once.
- [ ] After walking they stand looking where they went. A lesson's teacher stands towards the class; those with a "stay" place look as the plan says.
- [ ] Standing free (not staff, not at a lesson, not at a desk): a cup in the hand always at a coffee point or in a kitchen, elsewhere sometimes.
- [ ] Sitting at a desk, on a bench, on a chair: the "sit" picture, 0.84 of the size, facing their table. On the hall's sofa: the "sofa" picture.
- [ ] Going along a bench to a place in its middle they slide **sitting**, facing the table (no walking on top of the bench).
- [ ] The chair's seat is under the sitter; its back covers them when they sit with their back to the camera; the desk covers their legs when they
      face the camera. No part of them shows through a wall, a desk or a chair back, at any of the 4 turns and while turning.
- [ ] A soft blue-grey spot under each person: on the floor when standing, on the seat when sitting.
- [ ] No breathing, no bobbing, no sway in code: all sway is in the pictures. A still person is a still picture.
- [ ] Everyone wears 1 to 4 things of one style and one season; the look is the same at every visit (dealt by seat id).
- [ ] `?wear=hoodie:red,jeans:blue`: everyone (but the visitor's own person) in that. `?wear=`: everyone in nothing.
- [ ] A hoodie's hood covers the chain behind and the chain lies on the chest in front; trousers over shoes; headphones' band goes in under a
      cap, sinks in hair; a white thing is not lost on the white robot; a black one keeps its highlights; gold stays metal.
- [ ] Roller skates: the person stands 20 pp higher (3.5 px), wheels on the floor. On a chair no higher.
- [ ] The visitor's own person looks like everybody else, dressed as saved in the wardrobe, on floor 1, changes clothes on Save without a blink.
- [ ] A picture of clothes that does not load: the person is there without it, asked again after 1.5, 4 and 10 s, dressed when it comes.
      A thing that does not exist (404) or is broken: the person without it. Never a missing person, never a half-dressed one for a moment
      at a normal load (a person appears only when all they wear is here).
- [ ] Looked at closely (zoom up to 5) the picture is sharp: full-size pictures; from afar no shimmer.
- [ ] People on the stairs between the floors: walking picture at the height of the step, not clickable, no bench sliding.
- [ ] A person tapped hops once and a small second time; a lesson's start makes the room hop in a wave. The spot stays on the floor.
- [ ] Not drawn for people who are out of the building or away.
- [ ] The hour's tint colours the people as everything else.
- [ ] No reflections on the floor (removed at the user's request, never to come back). No dust, no sparks (never drawn for white robots, `scenes.js:67`).

---

## 2. Data and formulas

### 2.1 Pictures of the robot

88 files `piecesV2/master3d-<side>-<pose>.webp`, 1,024,590 bytes together, about 11 KB each; metadata HP:916-1003 `{anchor, file, w, h}`.
Each file is exactly `w x h`. `anchor` = the point of the picture that stands on the floor point of the person, pp from the top left.

Sides, clockwise from "to the camera" towards the right of the screen (MW:14):
`0 front, 1 front-right, 2 right, 3 back-right, 4 back, 5 back-left, 6 left, 7 front-left`.
Poses: `stand`, `walk0..walk7`, `coffee` for all 8 sides (80); `sit`, `sofa` for sides 1, 3, 5, 7 only (8).

| side | stand and walk0..7: anchor, w x h | coffee: anchor, w x h |
|---|---|---|
| front | 158, 459.3; 316 x 482 | 149, 458.3; 298 x 471 |
| front-right | 160.4, 459.1; 304 x 481 | 153.4, 458.1; 289 x 473 |
| right | 124.3, 460.5; 239 x 474 | 122.3, 458.5; 234 x 472 |
| back-right | 142.9, 460.8; 280 x 478 | 138.9, 458.8; 300 x 470 |
| back | 155.7, 460.7; 312 x 474 | 146.7, 459.7; 294 x 468 |
| back-left | 137.1, 460.8; 280 x 478 | 123.1, 458.8; 262 x 470 |
| left | 114.6, 460.7; 238 x 473 | 110.6, 457.7; 233 x 470 |
| front-left | 143.6, 459.1; 304 x 481 | 161.6, 458.1; 315 x 473 |

| side | sit: anchor, w x h | sofa: anchor, w x h |
|---|---|---|
| front-right | 150.4, 460; 290 x 461 | 156.4, 419; 292 x 420 |
| front-left | 139.6, 460; 290 x 461 | 135.6, 419; 292 x 420 |
| back-right | 133.9, 449; 266 x 450 | 145.9, 413; 287 x 414 |
| back-left | 132.1, 449; 266 x 450 | 141.1, 413; 287 x 414 |

(sit and sofa: the anchor is `h - 1`, right under the feet.)

Scale: the robot is `TALL = 465` pp high and `ROBOT_H = 86*30/32 = 80.625` px on the map (MW:28, `projection.js`):
```
1 pp = 80.625/465 = 0.1733871 px  = 0.00408677 wu across the screen = 0.00471900 wu of world height on an upright card
standing robot = 2.194 wu high (= 3.359 tiles of height); a front wall is 1.045 wu, a desk 0.77 wu
sitting: everything * SEAT 0.84, and lifted LIFT 9 px = 0.375 tile = 0.244949 wu of world height
```

How they were made (nothing of it is needed at run time): `robots/master3d/tools` - Blender Cycles from `robot_master.blend`; `walk.py`
(8 moments, stride 0.8 of the helmet's height, helmet = 181.3 pp), `cameras.json` (near-level cameras while the floor is seen from 30
degrees: the pictures are **not** a true 30-degree view, so they look upright), `layers.py` renders each thing as a layer, `things_to_site.py`
packs the sheets and their json. `to_site.py` must not be rerun as it is. Rules of the clothes: `robots/master3d/WARDROBE.md`.

### 2.2 Which picture now (MW:58-117)

State per person, kept by the view: `{i, j, way (radians on the plan, or none), gone, side, on, at}`.
```
CYCLE  = 0.8*181.3 pp;  STRIDE = CYCLE*80.625/465/(30*sqrt2) = 0.59275 tiles
EIGHTH = PI/4;  HOLD = 0.72*EIGHTH;  TURN = 0.16 tile;  STEP = 70 ms;  JUMP = 1 tile
near(a)     = a - 2PI*round(a/2PI)
facing(p)   = p.flip ? (p.back ? PI : 0) : (p.back ? -1 : 1)*PI/2          flip: along i; back: to the minus side
onScreen(w) = with x = cos w, y = sin w, u = x*VC - y*VS, v = x*VS + y*VC:  atan2(u - v, u + v)     VC, VS = cos, sin of the camera's turn
```
Each drawn frame, `di, dj` = move since the last drawn frame, `d = |(di, dj)|`, `seat = moving ? scoot : sitAt`:

1. **seat**: `on = false; way = facing(seat); side = (2*round((onScreen(way)/EIGHTH - 1)/2) + 9) % 8` (always one of the four slanting
   sides); pose `seat.sofa ? sofa : sit`; scale 0.84, lift 9 px.
2. **moving**: if not `on`: `gone = STRIDE/4`. `on = true`. If `1e-5 < d < JUMP`: `to = atan2(dj, di)`;
   `way = first ? to : near(way + near(to - way)*(1 - exp(-d/TURN)))`; `gone = (gone + d) % STRIDE`. (More than a tile in a frame: put there, not walked.)
3. **standing**: `on = false`; `place.front || place.stay` -> `way = facing(place)`; else on the first look, if the person has `flip` -> `facing(rb)`; else unchanged.
4. for 2 and 3, if `|near(onScreen(way) - side*EIGHTH)| > HOLD`: `to = (round(onScreen(way)/EIGHTH) + 8) % 8`; walking or first: `side = to`;
   standing: if more than 70 ms since the last step, one side towards `to` by the shorter way (`near((to-side)*EIGHTH) > 0 ? +1 : +7`).
5. pose: `on` -> `walk{floor(gone/STRIDE*8 + 0.5) % 8}`; else `cup` -> `coffee`; else `stand`.

Where the inputs come from:

| input | rule |
|---|---|
| `sitAt` | the place, if its `kind === "desk"` |
| `sofa` | `place.sofa` (hall's S-sofa, `floor.js:1469`) |
| `scoot` | while moving: the bench rectangle under the point, `L.benches {b, flip, back}` (PT:278, made at `floor.js:903-916`); null on the flight |
| `cup` | set once on arrival (`crowd.js:489`): not staff, not at a lesson, place not a desk, and (coffee place, or room name matches /kitchen/i, or rng < 0.3) |
| `place.front` | the teacher's cells before a class, `flip/back` towards the students (`crowd.js:227`) |
| height | `floor.heightAt(i, j)` (steps of the lecture hall), or the flight's step height |
| `lap` | laptop lit for them: within 0.95 tile and on its open side, looked up every 110 ms (`building.js:755-784`) |

Speeds, for the step rate: walk 1.3 tiles/s = 2.2 cycles/s; hurry x2.6; teacher x0.6.

### 2.3 Clothes: the list

`WEAR` (WR:30-84): 53 things `{id, name, on, over, colors[5], also, not, style, seen, hood, hair, lift, rare, tint, second, season, with}`;
already copied to `new/src/config/wear.ts` (data must stay word for word). `COLORS` 25 names with shades (WR:87), `LOOKS` 21 (WR:152-176).
An outfit = list of `"id:colour"` in the order of `over` (10 shoes ... 110 above the head); one thing to a place; `putOn`, `goTogether`, `asWorn` WR:135-148.
`partsOf`: unknown colour -> the first; unknown thing -> dropped. Shade: `tint[colour]`, else `COLORS`; `"#ffffff*1.15"` = linear colour times 1.15.
Second shade (`lights`, `jersey`, `deer-sweater` only): `second[colour] || second[""] || "#ececf0"`.
Largest dealt look 4 things, largest whole look 6, the most anyone can put on in the wardrobe 14.

Dealing (WR:183-301), must be bit for bit (the look of each person is checked to be the same at every visit):
`dice(seed)` = FNV-1a then a mixer, `poolOf(floor)` with seed `"floor 1"`, `lookOf(floor + "/" + rb.id, pool)`.
**[run]** the pools are 17 things a floor:
- floor 1: tuxedo shoes bomber sweatshirt tee skirt overalls jeans rollers rain-boots curls bangs glasses headphones heart watch star
- floor 2: tuxedo shoes bomber shirt denim-jacket skirt jeans trousers sneakers lights cap curls sunglasses headphones chain watch wings

26 different things for both floors. Check values for a unit test: these two lists.

### 2.4 Clothes: the sheets

`piecesV2/wear/<id>.json` (about 10 KB): `{ s: {"<side>-<pose>": rect}, f: {...same} }`; `s` for the half-size sheet, `f` for the full-size ones.
Files: `<id>-s.webp` all frames, half size (53 files, 9.07 MB); `<id>-stand.webp` the 8 standing frames, full size; `<id>-<side>.webp` that side's
other frames, full size. Full-size together 475 files, 33.1 MB.
```
rect = [x, y, w, h, shineX, shineY, paintX, paintY, depthX, depthY (, secondX, secondY)]      -1 = none
```
`x, y` = the corner on the **robot's own picture** of that size (may be negative), `w, h` even. Three (four) images lie in one sheet:
- **shine** `w x h` RGBA: the thing painted black, plus what is never painted, plus its soft shadow on the robot; alpha = its share of the pixel;
- **paint** `w x h` grey: `v = 255*sqrt(e/2)`, `e` = light a colour adds there; **second**: the same for the second colour;
- **depth** `w/2 x h/2` grey: 0..255 = 0..2.6 h (h = helmet height), larger = nearer to the eye.

Colour and depth are spread outside the alpha, so linear filtering is safe. A frame missing in the json = nothing of the thing is seen from there
(bracelets, glasses, sunglasses, watch have 76-78 of 88): not an error.

Reach of clothes round the anchor, pp: standing/walking left 201.4, up 479.7, right 202.4, down 40.9; coffee 200.4 / 479.1 / 201.4 / 32.9;
sit 201.4 / 482 / 202.4 / 22; sofa 201.4 / 439 / 202.4 / 20. Largest half-size rect 186 x 138.

### 2.5 Clothes: the exact maths (DR:180-255)

```
DEPTH = 2.6;  SOFT = 0.03/2.6*255 = 2.942;  LIN = sRGB->linear (exact curve), SCREEN = linear->sRGB (exact), PAINT[v] = 2*(v/255)^2
start: out = robot's own picture, premultiplied, in sRGB numbers; near = 0 everywhere (the robot itself); whose = none
for each thing n in the list's order, colour C (linear), second colour D (linear), for each of its pixels:
  a = shine alpha; if 0 skip
  z = depth
  if near > 0:  v = (z - near + keep[whose])/SOFT;   v <= 0: skip;   v < 1: a *= v
  if paint > 0 or second > 0:  rgb = SCREEN( min(1, LIN[shine] + PAINT[paint]*C + PAINT[second]*D) )      else rgb = shine
  out = rgb*a + out*(1 - a);  alpha the same
  if a > 127/255:  whose = n;  near = max(near, z)
keep[u] = keepOf(thing, u, behind)/2.6*255 + SOFT          behind = side is back, back-left or back-right
```
Over the robot itself there is **no** depth test (near = 0): the sheets already have the robot cut out of them.
Blending is in sRGB numbers, not linear. The soft shadow is part of the alpha of shine (black with a low alpha).

`keepOf(t, u, behind)` (DR:20-36), t over u, in h; first rule that fits:

| t | u | keep |
|---|---|---|
| on ears (headphones) | not on head / hair / another head thing | 0.12 / 0 / -0.1 |
| eyes, head, earrings | eyes, head, earrings | 9 (the turn alone decides) |
| bottom, or also bottom | feet | 0.12 |
| bottom | top | 0.16 |
| necklace | top with a hood | behind ? -0.08 : 0.045 |
| necklace; back | top; top without a hood | 0.08 |
| scarf | hood | 0.2 |
| tie | shirt | 0 |
| anything else | | 0.045 |

Half size of the robot's own picture = a plain 2 x 2 box average of premultiplied values, odd edge padded with nothing (DR:109-151);
size `ceil(w/2) x ceil(h/2)`, anchor/2. A thing's `lift` (rollers 20 pp) moves the anchor down by 20, not for sit/sofa (PC:266).

### 2.6 Sharpness, caches, loading (old, for the behaviour to keep)

- Half size is enough while `px*1.15 <= h/2` (PC:233) = `scale*zoom*dpr <= 2.508`. So at dpr 1 the full size is needed from zoom 2.51 standing, 2.99 sitting; at dpr 2 from 1.25.
- LOD bias -0.6 (GP:248), trilinear, premultiplied.
- Caches by outfit and frame: half 640, full 160 / tablet 96 / phone 64; at most 5 ms of composing at a time, then a rest of 3x as long (PC:142-223).
- Clothes of the shown floor are asked for when it is shown, the other floor's 6 s later, not on a phone (`app.js:467, 584`), low priority, held till the first card is gone.
- Failures: network -> shown without it, retry 1.5 / 4 / 10 s; 404 or broken -> without it for good (PC:89-103).

### 2.7 Shadow spot, ring, hop, hit, tint

- **Spot** (PT:16-33, GP:404, 1011): rgb(30, 40, 70), alpha 0.2 x profile: 1 in the middle, 0.55 at 0.6 r, 0 at r, linear between. Ellipse 2:1 on the
  screen = a **circle on the floor**, r = 0.38*30 px = **0.2687 wu** standing, 0.3*30 px = **0.2121 wu** sitting (there lifted with them, on the seat).
- **Follow ring**: 05. Needs from here: not when seated; hue = `rb.color`, staff or none `#94a3b8`; it stays on the floor in a hop.
- **Hop** (`taphop.js:33`): p = ms/460; p < 1: `sin(PI p)`, up to 1.5: `0.25*sin(2PI(p-1))`; times 0.6 m = 23.04 px = **0.6271 wu**. **Wave** (`lessonwave.js:55-69`): 400 ms, second 0.22, 0.28 m = **0.2926 wu**, delay 650 ms x place along the room. None with reduced motion or during the intro.
- **Intro**: scale about the feet, `personNow` 0..1.19 (06 §2.2).
- **Hit** (GP:993): circle, middle `(feet x, feet y - h/2)`, radius h/2, h = 80.625 px standing, 67.7 sitting (its own picture's height x scale: 79..83.6 by picture; one number is fine). Nearest person wins. Not for the flight, the other floor, people not drawn.
- **Head point** for names and bubbles: 0.92*80.625 = 74.175 px over the feet, the same standing and sitting (`pictures.js:513`).
- **Hour's tint**: the picture's sRGB numbers times `uTint` (night 190, 200, 236 of 255; `light.js:6`).
- **Light on them from the screens**: none. The laptop's own screen glows (06), the person is not lit.

### 2.8 The old depth rule (to know what it bought)

GP:171-303: an upright card through the feet, moved 0.7 old depth units towards the eye (= **0.2779 wu** on the floor along the camera's way,
0.7/1.78125/sqrt2), then per fragment up to 32 boxes near the person clamp `gl_FragDepth` so the card stays wholly before or behind each
(GP:529-845, 320 lines). The seat of the chair they sit on is always under them: `seatPiece` whose footprint holds the person's point (GP:805, `order.js:363-375`).

---

## 3. The new version

### 3.1 Decisions

| question | choice | why |
|---|---|---|
| clothes | **composed per fragment on the GPU**, in the one people draw call | per-outfit cells: 88 frames x 0.16 MB = 14 MB an outfit, 1.4 GB for 103 people; made on demand they pop in at each step and thrash at 552 people. Per fragment: about 1 robot fetch + n box fetches (n = 1..4) + ~1.7 covered layers x 2-3 fetches. No per-outfit work at all: a new outfit is 32 bytes |
| close up | from `scale*zoom*dpr > 2.508`: a cell composed once at full size by a worker, in an LRU array texture | full-size sheets for 26 things would be 4x the memory; at that zoom only a few dozen people are on the screen |
| shape | an upright card, turned to the camera about the vertical, 3 rows of vertices | keeps the true depth of head and feet; feet do not sink into the floor |
| order against furniture | real depth buffer, two numbers per person bend the card out of the way | no `gl_FragDepth`, early z works |
| people among themselves | sorted far to near, blended, then a depth-only pass | soft edges, no z-fighting between two people |
| lights | unlit: the picture has its light in it. x tint. No shadow cast or received | static one-shot shadow map |

### 3.2 Files

```
config/robotFrames.ts        the 88 frames by number (made from HP:916-1003), sizes, constants of 2.1 and 2.2          test: 88, order, sums
config/wear.ts               exists; add wearIndex(id), colour index, linear shades
sim/looks.ts                 dice, poolOf, lookOf, dressAll (from WR:183-301)                                      test: the two pools of 2.3
office/seats.ts              SeatFace of each sitting place and bench; near boxes grid for people                   test
view/robots/dress.ts         keepOf, tables, bare, frameOf, dressed on typed arrays: no DOM                         test: against pixels of the old one
view/robots/sheets.ts        fetch with retries, states of a thing: asked | late | here | gone
view/robots/compose.worker.ts   decode, pack pages, make mips, compose close cells
view/robots/picture.ts       robotPicture (14 §3.3)
scene/people/pose.ts         2.2                                                                                    test
scene/people/card.ts         dL, dR of 3.6                                                                          test
scene/people/textures.ts     the data and array textures, uploads, eviction
scene/people/closeCells.ts   LRU of close cells
scene/people/material.ts     the two materials (colour, depth only) and the spot's
scene/people/crowdBuffer.ts  per-frame fill of the instance buffers
scene/people/People.tsx      one component: 3 meshes, one useFrame
scene/people/pick.ts         personAt
```
`ui/` uses `view/robots/` and `config/` only. Drop from the mechanical copy: `scene/dress.ts`, `scene/pictures.ts` (robot parts), `scene/masterwalk.ts`,
`scene/celestial.ts`, `drawRobot`, `SEATED_BACK*`, scarves, avatars, `picture()`.

### 3.3 Types

```ts
// config/robotFrames.ts
/** frame = side*10 + (0 stand, 1..8 walk0..7, 9 coffee) for 0..79; 80..83 sit, 84..87 sofa, each: front-right, back-right, back-left, front-left */
export type FrameNo = number;
export interface RobotFrame { name: string; w: number; h: number; ax: number; ay: number }
export const FRAMES: readonly RobotFrame[];
export const frameOf = (side: number, pose: "stand" | "coffee" | "sit" | "sofa" | number): FrameNo;

// office/seats.ts
/** A sitting place's planes, tiles from the sitter's point along the way they look (dir). front > 0 > back. top: tiles of height. */
export interface SeatFace { dirX: number; dirZ: number; front: number; back: number; top: number }
export function seatFaceOf(floor: FloorModel, place: Spot | Bench): SeatFace;
/** What a standing person must stay before or behind: x0, z0, x1, z1, y0, y1 (tiles), 6 numbers a box, by cells of one tile. */
export interface NearBoxes { boxes: Float32Array; start: Uint32Array; list: Uint16Array; cols: number; rows: number; x0: number; z0: number }

// scene/people/pose.ts
export interface PoseState { i: number; j: number; way: number; known: boolean; gone: number; side: number; on: boolean; at: number }
export interface Pose { frame: FrameNo; seated: boolean }
/** i, j: where the person is drawn now (interpolated). now: the view's clock, ms. Writes out, allocates nothing. */
export function stepPose(s: PoseState, rb: Person, i: number, j: number, seat: Look | null, turn: Turn, now: number, out: Pose): void;

// scene/people/card.ts
export function placeStanding(i: number, j: number, y: number, near: NearBoxes, turn: Turn, out: Float32Array, at: number): void; // writes dL, dR
export function placeSeated(f: SeatFace, turn: Turn, out: Float32Array, at: number): void;

// scene/people/pick.ts
export function personAt(sx: number, sy: number): Person | null;      // screen px; the circle of 2.7; the nearest

// view/robots/picture.ts: as in 14 §3.3
export function robotPicture(name: string, wear: readonly string[], px: number, now?: boolean): RobotPicture | null;
```

The sim must not carry the view's fields: `at, hit, scoot, lap, shown, walk3d, glWalls, glNear, was, away, right` go. The scene keeps a slot number
per person in a `Map<Person, number>` filled when the crowd changes (not each frame) and parallel arrays by slot.

### 3.4 Textures (sizes in MiB)

| name | kind | size | bytes |
|---|---|---|---|
| `uBase` | array RGBA8, premultiplied sRGB numbers, `NoColorSpace` | 160 x 248 x 88, half size, robot's picture at the top left | 13.3; with all mips 17.8 |
| `uShine` | array RGBA8, premultiplied sRGB numbers | 1024 x 1024 x P | 4 a page |
| `uAux` | array RG8: r paint, g depth (depth doubled to the size of paint, nearest) | 1024 x 1024 x P | 2 a page |
| `uFrames` | RGBA16I | 264 x 53: per thing (row) and frame 3 texels: `x, y, w, h` / `page, px, py, 0` / `page, px, py, has` of the second paint | 0.11 |
| `uInfo` | RGBA32F | 88 x 1: `w, h, ax, ay` in half pp | - |
| `uPaint` | RGBA16F | 10 x 53: linear colour and second colour of each of the 5 colours | - |
| `uKeep` | R16F | 53 x 106: `keepOf(t, u)/2.6 + 0.03/2.6`, from the front, then from behind | - |
| `uOutfits` | RGBA32UI | 2 x 1024: 16 x 16 bits a row: `thing + 256*colour`, 0xFFFF = end | 0.03 |
| `uClose` | array RGBA8, premultiplied, 2 levels | 416 x 528 x N | 1.05 a cell |

9 samplers (16 guaranteed), 88 and P layers (256 guaranteed).

**Pages** **[run, packing simulated]**: rects aligned to 8 px, shelves: P = 13 for one floor's pool, 19 for both, 36 for all 53 things.
With 4 levels (0..3): one floor 103.6 MiB, both 151.4 MiB. `second` is one more rect whose paint goes into `uAux.r`.
Levels: exactly 4, made in the worker rect by rect with a 2 x 2 box (premultiplied shine; paint and depth plain), so neighbours never bleed;
alignment 8 = one texel at level 3. Deepest level needed: fit on a desktop 0.36 -> 2.4, on a phone 2.8.

Low quality: do not upload level 0 (pages 512 x 512, base 80 x 124): 26 MiB for one floor. Phone: only the shown floor's things (13 pages) at any
quality; on a floor change drop all pages and pack the other floor's (their webp files are kept, 3 MB; decode again in the worker, estimate 0.4 s,
people of that floor grow in meanwhile as the floor is being built).

P is fixed when the array is made: pages for the things needed now + 4 spare (the visitor's outfit). When they run out: things worn by nobody go
first (their pages repacked in the worker), then a larger array is made and filled, one page a frame, and swapped in.

three r187, checked in its source: `renderer.copyTextureToTexture(srcDataTexture, dstArrayTexture, region, position, 0, level)` uploads
straight to a layer and a level with `texSubImage3D` when the source is a `DataTexture` never drawn. To allocate levels without data give the
`DataArrayTexture` a `mipmaps` array of 4 empty entries, `generateMipmaps = false`, `source.dataReady = false`. Upload at most one page (one level-0
of shine or aux) per frame (estimate: 2-4 ms).

**Close cells** N: High 64, Medium 32, coarse pointer 24, Low 0. Key `outfit*88 + frame` (a number). In every cell the anchor is at (206, 484); the
robot's own picture and clothes composed by `dressed()` at full size. 416 x 528 holds every reach of 2.4. Asked for only for people on the screen;
until it is here the half-size way is drawn (no gap, no flash). Walk frames of one person need 8 cells: ask for the next two frames ahead.

### 3.5 Instances and shaders

One `InstancedBufferGeometry`: 6 vertices `(x 0|1, row 0|1|2)`, 4 triangles; capacity 128, doubled when needed (552 in the stress scene = 20 KB a frame).
```
aA vec4: x, y, z of the feet in wu (y = floor height*0.6532 + seat lift 0.24495 + rollers 0.0944 + hop), outfit row
aB vec4: frame, scale (1 or 0.84, times the intro's), dL, dR
aC float: close cell or -1
```
Rollers' lift: 20 pp = 0.0944 wu, not when seated, x the intro's scale; same for the seat's.

Vertex shader:
```glsl
const float WU = 0.00408677 * 2.0;          // wu per half-size pixel, across the view
const float T30 = 0.57735027, IC30 = 1.15470054, S3 = 1.7320508, W = 0.55;
int frame = int(aB.x + .5);
vec4 info = texelFetch(uInfo, ivec2(frame, 0), 0);
vec4 box = vec4(0., 0., info.xy);                                         // the robot, then all it wears
int n = 0;
for (; n < 16; n++) { uint t = thingAt(row, n); if (t == 0xFFFFu) break;
  vec4 b = vec4(texelFetch(uFrames, ivec2(frame*3, int(t & 255u)), 0));
  if (b.z > 0.) { box.xy = min(box.xy, b.xy); box.zw = max(box.zw, b.xy + b.zw); } }
float y = position.y > 1.5 ? box.y : position.y > .5 ? min(info.w, box.w) : box.w;      // top, line of the feet, bottom
vHp = vec2(mix(box.x, box.z, position.x), y);
vec2 off = vec2(vHp.x - info.z, info.w - vHp.y) * WU * aB.y;              // on the screen, wu
float z = off.y * T30 + mix(aB.z, aB.w, off.x / (2.*W) + .5) * IC30;      // the upright card, moved along the way of sight
if (off.y < 0. && frame < 80) z = max(z, -off.y * S3 + .02);              // what is under the feet lies on the floor
vec4 mv = viewMatrix * vec4(aA.xyz, 1.);
mv.xyz += vec3(off, z);
gl_Position = projectionMatrix * mv;
```
**[run]** 20,000 random points: the same pixel as the old map to 2e-13 px, the same depth order against the floor.
Close cell (`aC >= 0`): box = the cell, anchor (206, 484), WU/2.

`uLod = clamp(-log2(0.346774*scale*zoom*dpr) - 0.6, 0, 3)` in the vertex shader, flat; `textureLod` everywhere (derivatives are not defined inside the loop's branches).

Fragment shader:
```glsl
bool own = all(greaterThanEqual(vHp, vec2(0.))) && all(lessThanEqual(vHp, info.xy));   // the pictures are cut tight: without this test
vec4 o = own ? textureLod(uBase, vec3(vHp / vec2(160., 248.), float(frame)), lod) : vec4(0.);   // their edge row is smeared outwards
float near = 0.; int whose = -1;
for (int k = 0; k < vN; k++) {
  int t = thing(k), c = colour(k);
  ivec4 b = texelFetch(uFrames, ivec2(frame*3, t), 0);
  vec2 q = vHp - vec2(b.xy);
  if (b.z == 0 || q.x < 0. || q.y < 0. || q.x > float(b.z) || q.y > float(b.w)) continue;
  ivec4 p = texelFetch(uFrames, ivec2(frame*3 + 1, t), 0);
  vec3 uv = vec3((clamp(q, m, vec2(b.zw) - m) + vec2(p.yz)) / 1024., float(p.x));     // m = half a texel at ceil(lod)
  vec4 s = textureLod(uShine, uv, lod);
  if (s.a < .004) continue;
  vec2 x = textureLod(uAux, uv, lod).rg;
  float a = s.a;
  if (near > 0.) { float v = (x.g - near + texelFetch(uKeep, ivec2(t, whose + (behind ? 53 : 0)), 0).r) / .0115385;
                   if (v <= 0.) continue; a *= min(v, 1.); }
  vec3 rgb = s.rgb / s.a, C = texelFetch(uPaint, ivec2(c*2, t), 0).rgb;
  float e = 2.*x.r*x.r, e2 = second paint the same way, only if its texel says so;
  if (e + e2 > 0.) rgb = toSrgb(min(vec3(1.), toLinear(rgb) + e*C + e2*D));
  o = vec4(rgb*a, a) + o*(1. - a);
  if (a > .5) { whose = t; near = max(near, x.g); }
}
if (o.a < .02) discard;
gl_FragColor = vec4(toLinear(o.rgb / o.a * uTint) * o.a, o.a);
```
Depth-only variant (`#define DEPTH_ONLY`): alpha of the robot and of shine only, `discard` under 0.5, no aux, no colour.

Material: `ShaderMaterial`, GLSL3, `transparent`, `premultipliedAlpha`, `blending: CustomBlending (One, OneMinusSrcAlpha)`, `side: DoubleSide` not needed (the card always
faces the camera), `toneMapped: false`, `depthTest: true`.

Draw calls, in this order after the opaque building: spots (1) -> people colour, `depthWrite: false` (1) -> people depth, `colorWrite: false,
depthWrite: true` (1) -> then glass and everything transparent. **3 draw calls** for any number of people, both floors and the stairs together.

Spots: `InstancedMesh`-like quads lying flat, r of 2.7, `y = floor + 0.01`, seated: at `SeatFace.top + 0.01`; colour in linear,
alpha 0.2 x profile, `depthWrite: false`. They do not rise in a hop. x the intro's scale.

Sorting: slots far to near by `x*sin(az) + z*cos(az) + y*tan30` (`az = 45 deg + a`, 03 §2.2; the first two terms = `(i*(VC+VS) + j*(VC-VS))/sqrt2`): insertion sort of an index array kept between frames
(nearly sorted: about n steps; after a camera turn once n log n is not needed, 103 people = at most 5000 swaps).

### 3.6 Depth: dL, dR

The card stands upright on the line across the view through the feet, moved towards the camera by `d` **along the way of sight** (so it does not
move on the screen); `d` is given at the left and right `W = 0.55` wu from the middle and linear between (still one flat plane, no `gl_FragDepth`).
On the plan: `v = ((VC+VS), (VC-VS))/sqrt2` to the camera, `r = ((VC-VS), -(VC+VS))/sqrt2` to the right of the screen.

**Seated or sliding along a bench.** The card is the plane across the way they look (`dir`), just outside the seat on the camera's side:
```
q = dir . v > 0 ? face.front + 0.016 : face.back - 0.004          tiles; between seat and desk; between seat and chair back
nv = dir . v (its size not under 0.35, the sign kept);  nr = dir . r
d(e) = (q - e*nr)/nv     for e = -W, +W;   clamp to -1.5 .. 1.5
```
So the whole seat is behind the card and the whole desk, or the chair's back, before it, for every sitter of a row, with no lists of boxes.
`face` comes from the seat's own box, **not** from the sitter's point: the point is 0.15 m before the chair's middle when they look to plus and 0.04 m when to
minus (`floor.js:920, 948`). For `makeChair` (`chair.js`: seat -0.16..+0.19 m of its middle, back from -0.165, a desk may begin at +0.21):
front = +0.064 / +0.24 tile, back = -0.496 / -0.32 tile (looking to plus / to minus). Hall's sofa: +0.352 / -0.32.
If a table hangs over the seat's edge, `front = min(seat's edge, table's near edge - 0.02)`.

**Standing or walking.** Start with `d = 0.2779` at both ends. For each box of `NearBoxes` within 1.2 tiles whose span across the screen meets -W..W, top over 0.06 wu,
bottom under 2.2 wu above the feet: take the side of it that parts it from the person (the axis with the larger gap; none positive: skip):
```
t(e) = (c - f_a - e*r_a)/v_a        c: that side's coordinate on axis a, f: the feet;  skip while |v_a| < 0.08 (edge on: only for a moment of a turn)
the box is towards the camera:  d(e) <= t(e) - 0.02        away from it:  d(e) >= t(e) + 0.02
both at one end: the second wins (they are never cut by what is behind them);  clamp to -1.2 .. 1.2
```
Computed when their point changes by more than 0.02 tile, or the camera turned; not each frame for people standing still.
Why it is enough: people keep 0.45 tile from walls, 0.3 from furniture, 0.22 from chairs (`house-walk.js`), and at rest the camera is always at a quarter turn
(`|v_a| = |r_a| = 0.7071`), where 0.2779 already satisfies everything behind them: only what stands before them bends the card.

On the stairs: `d = 0.2779`, no boxes but the glass panes of the flight (they must be behind the open side's glass when it is nearer, `order.js:376-378`).

### 3.7 A frame

`useFrame` of `People.tsx` (after camera and sim interpolation): for each slot: position (interpolated), height, pose, dL/dR if needed, hop, intro scale, close cell; write 9 numbers;
sort; `addUpdateRange`; `needsUpdate`. No arrays, strings, closures. An outfit row is written only when `rb.wear` changes (compare the joined string on the
sim's tick or on `wear` event) or one of its things arrives.
A person is hidden (scale 0, not pickable) while any thing they wear is still at its first request; `late` and `gone` things are left out of the row.
A person off the screen by more than 60 px*zoom at the sides, 20 above, 322 below: not written at all.

Loading order: the 88 pictures (1 MB, one request each; the boot card waits for them), then the shown floor's 17 things (3.1 MB; the card waits), then 6 s later the other
floor's 9 more, not on a phone; the visitor's own first of all if a profile is kept.
Everything is decoded in the worker (`createImageBitmap` + `OffscreenCanvas`); without `OffscreenCanvas` the same code on the page's thread, 5 ms a frame.

### 3.8 The wardrobe's robot (`robotPicture`)

Kept as it is in behaviour (PC:231-281), in `view/robots/picture.ts`, on the CPU, no WebGL: name `master3d-<side>-stand`, `px` = height wanted in device px;
half size while `px*1.15 <= h/2`; result canvas + `{anchor, w, h}` in **full** pp (grown by what reaches outside, rollers +20) + `rough` (a sharper one is coming: ask again in 100 ms).
`now = true`: no time budget. Uses `<id>-stand.webp` for the large robot, `<id>-s.webp` for tiles. LRU 24 canvases; sheets opened are let go after 2 s (`canvas.width = 0`);
`forgetPictures()` after the dialog is shut. The worker and this module share `dress.ts`, so the map's close cells, the wardrobe and the shader agree.

---

## 4. Traps

1. **ACES tone mapping greys the robots.** The body is sRGB about 235: an ACES curve makes it visibly darker and duller. The whole picture is made of sRGB numbers picked by eye.
   The post pass must be the identity below 1 (Neutral with a high start, or none), bloom's threshold 1.0 or more: robots, white clothes and paper must not glow.
2. **Colour space.** All people textures are `NoColorSpace`; the clothes are blended in sRGB numbers and only the result goes to linear. With `SRGBColorSpace` textures or a
   linear blend the soft shadows get lighter and dark clothes change shade.
3. **Premultiplied values.** `getImageData` gives straight colour, dark where alpha is small. Premultiply before making mips and before upload, divide in the shader.
   Paint and depth are not multiplied by alpha: they are spread outside it on purpose.
4. **Mips across rects.** Never `generateMipmaps` on the pages: sleeves of one frame leak into another as coloured lines at far zoom. Per rect, 4 levels, clamp by half a texel.
5. **The step counter runs on what is drawn**, not on the sim's 100 ms steps: with the raw positions the feet jump once per step. And a person put elsewhere (lesson from afar, floor made anew)
   moves more than a tile: no step, no turn.
6. **The camera's turn and `way`.** `way` is on the plan; the side is worked out anew every frame. Keep HOLD (0.72, not 0.5): at half an eighth a person walking at an edge angle flickers between two pictures.
7. **A sitter's side** comes from the seat, never from the last way walked; only 4 sides exist: `side` 0, 2, 4, 6 with `sit` has no picture.
8. **What lies under the anchor**: soles 23 pp and shoes with their shadow up to 41 pp under it. On a plain upright card everything lower than 34 pp is inside the floor (it was cut in the old map too);
   when `d` is made smaller, the soles go as well. Hence the third row of vertices.
9. **A card facing the camera squarely** (all at the depth of the feet) is wrong: a wall 0.95 tile behind cuts the head. Upright only.
10. **Order of transparent things**: the depth-only pass must come before glass, bubbles, snow. If glass is drawn first, people behind it vanish behind their own soft edges as a pale outline.
11. **Glass in front of people** must be drawn after them; glass that writes depth and is drawn before hides them whole.
12. **Bubbles and cards of 06** are moved "0.3 towards the camera to lie over their own person"; a person's own `d` can be up to 1.2. Use `max(dL, dR) + 0.02` from the people's buffer.
13. **Floors not shown / the storey below**: positions go into the buffer already in the building's root space (offset of the other floor, stretch of the first floor's part: 03 §2.2, storeys area). The height scale 0.6532 is applied by the filler: the people mesh is **outside** the scaled group, or its `viewMatrix * vec4` skips it.
14. **`person.wear` is a new array on every Save**: compare by content. The visitor changing clothes must not vanish: keep the old row until all the new things are here.
15. **A thing with a frame missing** is not an error and must not hide the person (`bracelets` from behind).
16. **`lights`, `jersey`, `deer-sweater`** have a second paint: forgotten, the sole and the number are black.
17. **An instanced and a plain mesh must not share a material** (stack rule); colour and depth variants are two materials with the same uniforms object.
18. **iOS memory**: 104 MiB of pages + 18 of the robot + 25 of close cells is near the limit with everything else: Low by default on phones with `deviceMemory <= 4` or a small screen.
19. `robotPicture` with `now` in the 280 ms of the growing panel stalled it: tiles are queued one or two a frame (14 §3.3).
20. Tests of the old site to keep green in meaning: 45+ people a floor; everyone's look the same after a reload; `hoodie-s.webp` lost once -> all people there without it, then dressed; the 53 things' files all there; each whole look goes on whole (`tools/check.mjs`). Give the test hook: people drawn, and how many wait for a thing.

**Hacks not to port**: walls told to each person as 32 uniforms and `gl_FragDepth` (GP:171-254, 529-859); one mesh and one material per person (GP:861), `renderOrder` by sorting per frame; three copies of every helper mesh for the shown floor, the part below and the other floor;
the caches of canvases with string keys `[name, ...wear].join("|")` made per person per frame; the mask by `rb.shown`; `masterPose` returning a new object with a closure per call; `rb.at/hit` arrays per frame; `sweep` timers; the light version's painted people.

Allocations per frame in the old code (GP:873-1033): about 25 objects and arrays a person, some 3000 a frame. New: none.

Files of the site no longer needed (delete from `new/public/piecesV2`): 176 `master3d-*.headphones.webp` and `master3d-*.tuxedo.webp`, all robots of the first version (`analyst-*`, `checker-*`, `ceo-*`, ... and `*.scarf.webp`). Full-size `wear/<id>-<side>.webp` stay (close cells).

---

## 5. Open questions

1. **Tone mapping.** Recommend `NeutralToneMapping` only if it is checked to leave everything under 0.8 unchanged; otherwise none. The orchestrator's plan of bloom + tone mapping stands with threshold >= 1.0.
2. **Edges.** Blending over the scene is now in linear light: edges of a white robot over a dark wall look a little fatter than before. Accept; if it is seen, raise alpha to the power 1.2 in the shader.
3. **A sitter's shadow spot**: on the seat (as before) or none. Recommend on the seat: it costs nothing and ties them to the chair.
4. **Conflict of two boxes** (something before and something behind within the card's width). Recommend "not cut by what is behind" (as written in 3.6). To be checked at: the fridge in the kitchen, the aisle between chairs in Ada Lovelace, the teacher between desk and board.
5. **Seated against armrests and booth sides**: arms belong to the seat's piece and end up behind the sitter, as in the old map. Keep.
6. **Low quality on a big screen**: base and clothes at a quarter of the pixels are soft from zoom 1.25 on. Accept (Low is for weak machines), no close cells there.
7. **The 88 pictures as one request**: could be packed at build into one file (about 1 MB) to save 87 requests; not needed with HTTP/2. Recommend leaving the files (the wardrobe and the tools use them by name).
8. **`rb.right` for the teacher's card**: never set for white robots, so the card is always to the right (06 keeps it). Keep.
9. **Screenshots to compare** once built, old against new, same `?test` seed: rows of desks at the 4 turns, booth, hall's sofa, lecture hall, both floors at once, stairs, zoom 0.36 / 1 / 2.4 / 2.6 / 5.
