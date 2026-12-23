# 01. Solids: how furniture and building parts become triangles

Old files (all under `frontend/v2/`): `gl/scene.js`, `gl/drawn.js`, `shapes.js`, `tables.js`, `floor.js`, `stairs.js`, `decal.js`, `glass.js`, `sofa.js`, `plants.js`, `proxima.js`, `cooler.js`, `reception.js`, `roof.js`, `laptop.js`, `life.js`, `order.js`. Mechanical TypeScript copies of the models already exist in `new/src/office/models/*.ts`; of each the DATA half stays, the drawing half goes (table in 3.2).

Marks: **[run]** = I ran the old floor builder, or the formula, in node and this is what came out. Everything else is read from the code at the place given.

Units and axes used here:
- `M = 1.6` tiles per metre (`app.js:164`). Old solids are in tiles: x, y on the floor, z up. Item and model files write metres and multiply by M.
- New space (agreed with `03-camera-input.md`): inside the root group `x = old x (i)`, `y = old z (height, tiles)`, `z = old y (j)`. The root group is `scale={[1, HEIGHT_SCALE, 1]}`, `HEIGHT_SCALE = 0.6531972647`. **All geometry of this area is written in plain tiles; nobody bakes HEIGHT_SCALE into vertices.**
- Old normal `(nx, ny, nz)` becomes `(nx, nz, ny)`. Swapping the axes mirrors space: every winding flips. Do not port index orders, fix the winding by the normal (3.4).
- Turn `a` (radians), `VC = cos a`, `VS = sin a`. For a normal n on the floor: `nu = n.x*VC - n.z*VS`, `nv = n.x*VS + n.z*VC`. **facing(n) = nu + nv = n.x*(VC+VS) + n.z*(VC-VS)**: > 0 looks at the camera. +u goes right-down on the screen, +v left-down.
- 1 old "camera pixel" = 1 CSS px at zoom 1 = `1/42.4264` world units across the view. `PX = 30`, `ZPX = 24` (`projection.js:4-5`).

---

## 1. What it does (checklist)

### Building
- [ ] Inner walls stand 1.0 m (`WALL_H = 1.6` tiles). Outer walls stand 1.0 m while they are between the camera and the rooms, and rise to 2.4 m (`BACK_H = 3.84`) while they are at the back. In a turn they rise and sink smoothly with the angle (2.2), not with time.
- [ ] A corner square of two outer walls stands as high as the higher of the two.
- [ ] Linings, claddings and columns against an outer wall rise and sink with it.
- [ ] Six wall pieces are always 2.4 m: Ada Lovelace's east wall by the flight, y 12.2..16.4 m (`floor.js:1409-1434`).
- [ ] What hangs on a rising wall (windows, posters, shelves, plaques, bricks) is there only while the wall is at least as high as the top of that thing, otherwise it is gone at once (no fade, no cut).
- [ ] Round a wall's top runs a thin grey line, 1 CSS px at any zoom, `rgba(80,90,110,.35)`. No line between two pieces of one wall, nor towards a neighbour that is now as high or higher; between two walls of different colours the line stays.
- [ ] The olive booths of the hall: seen from behind, their tall parts sink to 1.2 m and the roof fades out; seen from the front they are whole.
- [ ] The two closed "Staff Only" rooms on floor 1 are a block 1.0 m high with a slate seamed roof and a big brass padlock standing up to the screen.
- [ ] Glass partitions: clear pale blue glass with frosted bands and films, black frame, door handles on both faces, pixel lettering readable left to right from both sides. Glass in outer walls (7 panes) follows the wall's height; top rail and posts follow the top.
- [ ] Reception east wall: the lit sign `Picsart Academy` on a black mesh panel, LED line; south wall: two lamps throwing light up and down, LED line and an upright LED strip. Both fade in as their wall turns to the camera.

### Things
- [ ] Furniture is lit from a light fixed to the VIEW: whatever the turn, the right-hand sides on the screen are lighter than the left-hand ones, tops lightest. The scene never gets darker or lighter by turning.
- [ ] A laptop is on a table only while a person sits at it (checked every 110 ms); its lit screen flickers slightly.
- [ ] Hall sofa: one S-shaped mustard velvet sofa with a sheen, darker seams at 5 joints, a planter with 54 plants on its back.
- [ ] 22 house plants sway slightly all the time, each at its own time. Steam rises over the kitchen's kettle and coffee press now and then.
- [ ] Felt has a fine speckle, marble has clouds and veins.
- [ ] At a lesson's beginning tables and chairs (not walls, not glass) hop in a wave (2.11). At the first load each thing grows into its place.
- [ ] Every furniture piece is one whole: no part of a neighbouring thing shows through it.

---

## 2. Data and formulas

### 2.1 The kinds, how many, what each becomes [run: default floors]

| Kind | Floor 1 | Floor 2 | Becomes |
|---|---|---|---|
| `box`, `wall` | 341 (6 `tall`) | 230 | box with a rising top |
| `box`, plain | 52 (2 with `roof`) | 0 | box |
| `box`, `fold: "tall"` / `"roof"` | 23 / 2 | 0 | sinking box / fading box |
| `mesh` with `boxes` | 428 solids, 6155 boxes | 418 solids, 5881 boxes | boxes, own shade model |
| `mesh` with `faces` | 29 solids, 504 faces | 5 solids, 78 faces | convex polygons (3..20 points), fan |
| `table` | 31 (15 benches) | 1 | legs + top + divider + laptops |
| `pane` | 5 | 17 | glass, frame, bands, letters |
| `custom` from `decal()` | 94 | 130 | thin boxes on a wall |
| `sofa` | 8 pieces of one sofa | 0 | 1 mesh + 775 leaves |
| `custom` bean bag | 0 | 4 | 56 x 24 grid each |
| `custom` plants | 9 | 7 + 6 riding in desks | leaves facing the camera |
| `custom` cooler, bin, cup holder | 2, 3, 2 | 1, 0, 0 | lathes + boxes + thin front details |
| `custom` steam | 2 | 0 | 4 puffs each |
| `custom` padlock | 2 | 0 | 1 picture facing the camera |
| `recwall`, `recend` | 1, 1 | 0 | quads, lines and one sign texture |
| `sprite` | 0 | 0 | only from the editor (2.12) |
| `cyl`, `ball` | 0 | 0 | only stand-ins for editor items without a picture |
| `glass: true` box, `vase` | 0 | 0 | never made. `makeVase` has no caller: do not port |

Laptops: 178 on floor 1 (113 on mesh desks, 65 on tables), 130 on floor 2 (125 + 5).
Old build: 215 397 and 204 622 vertices, 254 ms for floor 1.

### 2.2 The four height rules (`gl/scene.js:143-218`, `shapes.js:34-60`)

```
s(k)          = k*k*(3 - 2k)
rise(n)       = WALL_H + (BACK_H - WALL_H) * s(clamp(-facing(n) / 0.7, 0, 1))
rise(n, n2)   = max(rise(n), rise(n2))
frontness(f)  = s(clamp((facing(f) + 0.3) / 0.6, 0, 1))
FOLD_TO       = 1.2 * M = 1.92 tiles
```

| Rule | Applies to | Now |
|---|---|---|
| rise | wall with `n` (and `n2`), not `tall` | top = rise(n, n2) |
| tall | `tall: true` | top = BACK_H always |
| fold | `fold: "tall"` with `facing` | top = z1 <= FOLD_TO ? z1 : FOLD_TO + (z1 - FOLD_TO) * frontness(facing) |
| fade | `fold: "roof"` | alpha = frontness(facing), not drawn under 0.02 |
| hung | `onWall: n`, top `fp[5]` | drawn only while rise(n) >= fp[5] - 0.01 |

- A box whose top comes out <= its foot + 0.01 is not drawn (lintels over doors start at 3.39 tiles: they exist only while the wall is up).
- `n` is null for inner walls. `n2` on 16 / 20 corner pieces. All `n`, `n2`, `facing`, `raise`, `onWall` are axis-aligned: components are only -1, 0, 1, so they fit in Int8 exactly.
- At a quarter turn exactly two outer sides are up: those with facing = -1.
- `raise` (34 pieces, `floor.js:1369-1407`): matters only when floor 1 is seen from floor 2 through the void. Then the top is `BACK_H` if `raiseAlways` (1 piece), else `rise(raise)`. Uniform `uLower` 0/1 switches it.
- `lowerOnly` things exist only in that view, `mainOnly` only when the floor is shown by itself (`view.js:71`).

### 2.3 Shades: exact factors

All old shading multiplies the **sRGB** colour (0..255), clamps at 255, and is constant per face. The light is fixed to the view.

`lit = max(0, (0.45*nu - 0.55*nv + n.y) / 1.226784)` (n.y = up)

| Model | Used by | k (times colour) | add (0..1 of 255) |
|---|---|---|---|
| 0 | `box`, walls, panes' frame and glass, table parts, round `cyl` sides | sides `0.78 + 0.14*(0.55*nu - 0.8*nv)/hypot(nu,nv)` | 0 |
| 1 | mesh boxes' sides, mesh faces, decals, ball | `0.55 + 0.55*lit` | `add/255` of the box or face |
| 2 | "as it is": tops with a colour of their own, letters, stair glass | 1 | 0 |
| 3 | bean bag | `round((0.58 + 0.5*lit)*f*12)/12` | 0 |
| 4 | sofa | `(0.5 + 0.6*lit)*puff` | sheen `34/255*(1 - clamp((nu+nv+1.25*n.y)/1.8875,0,1))^3`; none on lip, soil, plinth |
| 5 | mesh faces with `ln` (felt pleats) | model 1 with `ln` as the normal (`stairs.js:1319`) | same |

Tops: box and table parts `colour * 1.04` (**walls `* 0.92`**), mesh boxes `colour * 0.9785`, both as model 2. Table laptops: top 1.04. Mesh FACES looking up use model 1 = 0.9983.

What comes out [run] (x+ is the side with normal (1,0,0); at a = 0 it is the right-hand visible side, z+ the left-hand one):

| turn | visible right side: model 0 / 1 | visible left side: model 0 / 1 | top, model 1 |
|---|---|---|---|
| 0, 90, 180, 270 | 0.857 / 0.752 | 0.668 / 0.550 | 0.9983 |
| 45 (one side faces the camera) | 0.755 / 0.550 | - | 0.9983 |

Small special cases:
- Panes' frosted bands: colour * 0.97 on both faces, no light.
- Cooler's boxes: sides `0.78 + 0.16*(0.55nu-0.8nv)/hypot`, top given (white 244,244,241; black 34,34,38). Use model 0: the difference is at most 2 %.
- Desaturation, gradients on boxes, rounded edges: none exist. The only rounded forms are the sofa's profile and the rims given as many-pointed polygons.

### 2.4 Colours of named materials (`gl/scene.js:20-34`)
`tread 217,211,202 · riser 196,189,180 · waist 176,170,164 · stringer 62,60,62 · rail 30,30,33 · cap 242,241,237 · work 233,231,226 · crt 231,225,210 · screen 28,33,38 · caseDark 26,27,30 · steel 56,56,60 · marble 214,214,210 · glass 205,232,240 · anything else 150,150,150`. A face's own `rgb` wins over `mat`.

Walls: `#e9edf3` (276 of 341 / 192 of 230), cladding `#3a3b3f` with grain (19), the rest linings with colours in their models.

### 2.5 Lines (`gl/scene.js:480-560, 899-1050`)

| Line | Colour | Width | Where |
|---|---|---|---|
| wall top | `rgba(80,90,110,.35)` | 1 CSS px | the top's edges, rules below |
| pane glass | `rgba(120,190,215,.9)`, alpha times the glass's alpha | 1 CSS px | all edges of the slab |
| mesh box `edge` | its own css colour (73 / 84 boxes) | 1 CSS px | all edges of visible faces |
| mesh face `edge` | its own | 1 CSS px | round the face |
| marble face | `rgba(80,82,84,.35)` | 1 CSS px | round the face |
| stair glass | `rgba(150,190,205,.9)` * alpha | 1 CSS px | round the face |
| roof seams | dark `rgba(22,30,48,.3)`, pale `rgba(255,255,255,.34)` | `0.04*M` tiles | 2.10 |
| roof field edge | `rgba(22,30,48,.35)` | `0.032*M` tiles | 2.10 |

Counts: floor 1 about 3100 segments + 212 of glass; floor 2 about 2650 + 364.
A CSS-px line keeps its width at every zoom. Ends are stretched by half the width (square caps). It lies 0.02 old depth units nearer the eye = **0.0122 world units towards the camera**.

Wall-top line rule. `linkWalls` (`shapes.js:67-108`) pairs walls thicker than 0.06 tiles whose sides touch (gap < 0.012) along more than 0.03 tiles. Sides: 0 = y0, 1 = x1, 2 = y1, 3 = x0 (old y). For each stretch of a side with neighbour t: hidden if `top(t) >= top(me) - 0.01`, except that a neighbour of ANOTHER colour hides it only when higher than `top(me) + 0.01`. For `joins` (corner squares without neighbours): hidden while the two tops differ by less than 0.01. A side with its `cut` bit (1, 2, 4, 8) and no neighbour has no line. Tops move with the turn, so this is decided in the vertex shader from the neighbour's normals.

### 2.6 Glass pane (`glass.js:39-71`, `gl/scene.js:1183-1338`)

Data in tiles: `ax` (1: runs along x at y = c; 0: along y at x = c), `lo..hi`, `t`, `z0`, `z1`, `zMax`, `n`, `tint`, `alpha`, `bands`, `bottom`, `topRail`, `topFrom`, `topW`, `rails`, `posts`, `ends`, `handles`, `texts`. Defaults: t 0.05 m, z0 0, z1 1 m, tint `#bfe6f3`, alpha 0.38, bottom 0.05 m, topFrom 1.8 m, band alpha 0.76, `FROST = [234,240,240]`.

`h = t/2`, `e = 0.005*M`, frame colour `#1b1b1e`.
Top now: `zTop = n ? min(rise(n), zMax || inf) : z1`. Top rail is there if `topRail > 0 && zTop >= topFrom`.

| Part | Along | Up | Across |
|---|---|---|---|
| glass (transparent) | between the `ends` | z0 .. zTop, minus the rail | -h .. h |
| band (transparent) | u0..u1 or whole | z0..min(z1, zTop) | flat on both faces at ±h |
| bottom rail | lo..hi | z0 .. z0+bottom | ±(h+e) |
| rails | lo..hi | their own, cut at zTop | ±(h+e) |
| top rail | lo..hi | zTop-topRail .. zTop | ±(h+e+topW) |
| posts, ends | theirs | bottom rail .. foot of the top rail (or zTop) | ±(h+e) |
| handle, both faces | u ± 0.0125 m | z0..z1 | 0.012 .. 0.05 m out of the face |
| letters, both faces | below | there only while zTop >= `top` | h + e + 0.002 m |

Text: letter k starts at column 6k; cell `q` wide, `qz` high; row r covers `top-(r+1)*qz .. top-r*qz`; whole length `(6*count - 1)*q`; `align: "left"` starts at u0 (from its own reading side), else centred between u0 and u1. Reading direction: `ltr = ax === 1 ? side : -side`, side = ±1 of the face. Default colour 246,248,248. `dots: [[column, z, size]]` are squares.
The texts [run]: `PROXIMA`, `DARTH`, `VADER`, `SIRIUS`, `DONALD KNUTH`, `SHANNON`, `CLAUDE`. Alphas in use: 0.3, 0.38, 0.5, 0.55.
Merge the cells of one row into runs: a letter row needs 1-3 quads, not 5.

FONT (5 x 7, rows from the top; `glass.js:8-28`):
```
A 01110 10001 10001 11111 10001 10001 10001   C 01111 10000 10000 10000 10000 10000 01111
D 11110 10001 10001 10001 10001 10001 11110   E 11111 10000 10000 11110 10000 10000 11111
H 10001 10001 10001 11111 10001 10001 10001   I 11111 00100 00100 00100 00100 00100 11111
K 10001 10010 10100 11000 10100 10010 10001   L 10000 10000 10000 10000 10000 10000 11111
M 10001 11011 10101 10101 10001 10001 10001   N 10001 11001 10101 10011 10001 10001 10001
O 01110 10001 10001 10001 10001 10001 01110   P 11110 10001 10001 11110 10000 10000 10000
R 11110 10001 10001 11110 10100 10010 10001   S 01111 10000 10000 01110 00001 00001 11110
T 11111 00100 00100 00100 00100 00100 00100   U 10001 10001 10001 10001 10001 10001 01110
V 10001 10001 10001 10001 10001 01010 00100   X 10001 10001 01010 00100 01010 10001 10001
space: empty; an unknown letter: empty
```

Stair and shelf glass (28 faces, `mat: "glass"`, `alpha: .22`) is seen from both sides; pane glass only by its faces towards the camera.

### 2.7 Table and laptop (`tables.js:16-100`, `laptop.js`)
Table: 4 legs 0.06 m square, up to `h - 0.08 m`, `#8d95a3` unless `legColor`; top 0.08 m thick, `#d8b682` unless `top`; dividers `0.35 m` high on the top, `#b4bac4`. An item lower than H = 18 is a bench: `seatPiece`.

Laptop (metres; u towards the lid, v across, z over the table): W .304, D .215, h = D/2, base .014, lid .205.

| Part | u | v | z | rgb |
|---|---|---|---|---|
| base | -h..h | ±W/2 | 0...014 | 196,200,207 |
| 5 key rows | h-.028..h-.018, h-.05..h-.032, h-.072..h-.054, h-.094..h-.076, h-.116..h-.098 | ±.128 | .014...0152 | 28,29,32 |
| trackpad | -h+.012..h-.124 | ±.066 | .014...0148 | 176,180,187 |
| lid | h..h+.006 | ±W/2 | 0...205 | 204,208,214 |
| logo (back) | h+.006..h+.0066 | ±.013 | .1...126 | 238,239,242 |
| bezel | h-.002..h | ±(W/2-.004) | .014...201 | 14,14,16 |
| screen | h-.0035..h-.002 | ±(W/2-.014) | .03...191 | 62,92,132 |

Open rule (`gl/gl.js:235-262`), every 110 ms: person not moving, not out, with `sitAt`; laptop at `at` whose `user` side is `u = user - at`; `d = person - at`; open if `|d| < 0.95` tiles and `d·u > 0.1`. Otherwise the laptop is not there at all.
Screen glow (`life.js:80-105`): over the screen `rgba(170,210,255,a)`, `a = 0.4 + 0.12*sin(1.7t + ph) + (sin(0.9t + 3ph) > 0.985 ? 0.25 : 0)`, `ph = (at.x*7.1 + at.y*3.7) % 6.28`, t in seconds.

### 2.8 Sofa, bean bag, plants, steam

**Sofa.** `makeSofa(31.6, 25.0, M, 0.35)`; keep `makeSofa` and `geometry()` of `sofa.ts` as they are (pure, seeded 7031). `geometry(piece)` returns points `P`, quads `{ids, mat, n, puff}`, plants. Materials: velvet 221,145,38 for front, seat, back, top; plinth 70,44,14; lip 28,30,33; soil 46,36,30; seam 120,72,14. [run] 8 pieces, 114 slices, 54 plants, 775 leaves.
Leaves: control width `w = wid*M*0.9*30` camera px. Point at s (0..1), side ±1, `d` = tip - foot on the screen, `n` = left normal of d:
- spiky: `along = 0.9s(1-s) + s²`; `p = foot + d*along + n*2s(1-s)*(bend*0.3*|d| + side*w)`; colours at 0 / .5 / 1: tone<.5 `#3f5a52 #7f9a92` else `#4d665c #8aa39a`; tip tone<.4 `#bccbc6` else `#a9bdb5`.
- dusty: `along = 0.6s(1-s)² + 2.25s²(1-s) + s³`; `p = foot + d*along + n*side*1.2w*(3s(1-s)² + 2.7s²(1-s))`; colours 0 / .55 / 1: `#5f716b`, tone<.5 `#8fa19b` else `#9aaba5`, `#bcc8c4`.
- moss: a disc at the tip, radius 0.9w; tone<.33 `#3f5730`, <.66 `#557040`, else `#6b8a4c`.

**Bean bag** (`proxima.js:115-256`; 4 on floor 2 at (15.75,.2) (16.56,.24) (6.55,10.24) (11.84,10.26) m). Keep `bagPoint` and the print functions. Grid 56 round x 24 up. Shade model 3 with `f = (j<2 ? .82 : 1) * (tt>.7 ? 1 - .18*(tt-.7)/.3*|sin(k*7π/56)| : 1)`, `tt = j/24`. Colour of a quad: `print((k+.5)/56, ((j+.5)/24)*0.86*1.15)`. Knot: ellipsoid `#b83d33`, 0.025 m wide, 0.015 m high radius, 0.03 m over the top. Shadow on the floor: diamond (cx±.44, cy), (cx, cy±.42) m, black at .22.

**Plants** (`plants.js:78-272`): keep `leavesOf` as data (`{kind, base, mid?, tip, w, c, stripe?, edge?, gloss?, vein?}` in metres). Kinds: stem, blade, sword, leaf, heart, arrow. On the screen, in camera px, `hw = w*M*15`, d = tip - base, n = left normal:
- stem: straight strip, half width hw, at least 0.3 px.
- blade: quadratic curve base-mid-tip, half width hw (min .3); `stripe`: a second strip 0.35 as wide over it.
- sword: polygon base ± n*W/2, (base+.33d) ± n*W, tip; W = max(.8, hw); outline `edge`, `max(.4, .28W)` wide.
- leaf: two quadratics base→tip with control `base + .45d ± n*W`, W = hw; heart: W = 1.25hw; arrow: W = 1.1hw, starting from the barbs `base ± n*.9W - .12d`.
- gloss or vein: strip from base to base+.85d, `max(.3, .18hw)` wide, `vein` or `rgba(255,255,255,.28)`.

Sway (`life.js:17-21`): `s = 0.028*sin(1.25t + 1.7seed) + 0.01*sin(2.9t + 3.91seed)`; a point moves right on the screen by `s * (its height over the pot's rim on the screen)`; points under the rim do not move. Sofa leaves do not sway.

**Steam** (`life.js:29-90`) at (30.2, 4.87) and (30.2, 3.88) m, seeds 1 and 2: rise .42 m, `w = 0.22*rise`; `on = clamp(2*sin(.13t + 2.4seed) + 1.3, 0, 1)`; puff k of 4: `p = fract(.3t + k/4 + .13seed)`, alpha `.6*on*sin(πp)`, centre right by `sin(1.7t + 2.1k + seed)*w*p`, up by `rise*p`, radius `w*(.3+.7p)`; white, rim `#8f9bb0` at .45 of the alpha, `.12w` wide.

### 2.9 Cooler, bin, cup holder (`cooler.js`)
Lathe = circles at heights, coloured by a gradient ACROSS THE SCREEN (fixed to the view): `t = 0.5 + 0.5*(r/rmax)*dot(n, right)`, `right = (cos az, 0, -sin az)`.

| Ramp | Stops |
|---|---|
| bottle | 0 `16,58,120` · .18 `52,122,200` · .32 `150,205,250` · .42 `70,140,215` · .78 `30,90,170` · 1 `14,50,110` (alpha ~.96: draw opaque) |
| paper cup | 0 `#c9ccd2` · .35 `#ffffff` · 1 `#d4d7dc`; top `#e9ebee` |
| holder beige | 0 `#bfae84` · .35 `#efe2bf` · 1 `#b9a77c`; tops `#e6d8b2`, cap `#efe3c3` |
| cups inside | 0 `#d8dade` · .3 `#ffffff` · 1 `#e1e3e6`; top `#f6f7f8` |
| clear tube | `rgba(200,215,225,.35)` 0 · `(255,255,255,.55)` .3 · `(220,232,240,.2)` .45 · `(190,205,215,.35)` 1 |
| bin white / black | 0 `#c9cbcf` .3 `#ffffff` .55 `#eceef0` 1 `#bfc2c7`, top `#8d9197` / 0 `#07070a` .3 `#3a3a40` .5 `#17171b` 1 `#050507`, top `#0b0b0d` |
| bag white / black | 0 `#a9adb3` .28 `#e3e5e8` .4 `#c3c6cb` 1 `#9a9ea5`, top `#7c8087` / 0 `#101013` .28 `#4a4a52` .4 `#1c1c20` 1 `#0a0a0c`, top `#151518` |

Profiles (height, radius; metres, times `scale`):
- bottle, on the cooler's top: (0,.04) (.035,.05) (.07,.11) (.1,.133) (.2,.136) (.3,.133) (.4,.136) (.44,.124) (.465,.1).
- cup on the top's front left corner: (0,.026) (.085,.036), .05 from the left edge, .045 from the front.
- cup holder, feet at `lift` + .865 / .92 / .99 / .99 / 1.35 m: cup (0,.022)(.055,.03); ring (0,.042)(.07,.042); cups (0,.032)(.27,.032); tube (0,.038)(.36,.038); cap (0,.042)(.04,.042)(.065,.028). Axis .05 m off the wall. Bracket ±.03 m, .92..1.04 m, `#d8c9a2`.
- bin: (0,.12)(.36,.145); bag at .325: (0,.149)(.04,.151). 7 (white, seed 977) or 16 (seed 4242) cups heaped in it.

Body .31 wide, .33 deep, .98 high (times scale), white 232,233,230 or black 26,26,29, seams `rgba(120,124,130,.45)` / `rgba(0,0,0,.35)`. Front details, u from the left edge, z up (metres before scale), each layer .001 m further out:
door seam u .02...29 z .445...45 (`rgba(90,94,100,.55)` / `rgba(0,0,0,.6)`) · niche .045...265, .49...75 `#0c0c0e` · plate .07...24, .68...73 `#d9dbde` · taps u .105 `#c8453c` and .195 `#3f86c8` (both `#e6e7e9` without a bottle), .035 wide, .64...68, under each a nozzle +.01..+.025, .62...64 `#9da2a8` · tray .06...25, .495...525 `#2b2b30` with bars every .02 from .07, .006 wide `#55555c` · sticker .08...15, .57...6 `rgba(220,220,220,.55)` · brand .05...12, .925...932 `#b8322b` · lights at u .275, z .93 `#ffd23a`, .905 and .88 `#6a6a70`, .9 camera px radius.
Handle of the bottle: on its left side, .155 from the axis, z .13...33 over the top, half width .035 m across the screen, `rgb(30,85,165)`, edge `rgba(150,200,245,.6)`.
Places: white .7 at x 21.564..21.795, y 9.178..9.395 facing -x, its bin .6, holder on its side with lift -.55, axis y; Ada's black one (11.45..11.78, 10.2..10.51) with holder and black bin; studio's white bin .78 at (3.02, 9.75); floor 2: white, bottleless, by (7.6, .13).

### 2.10 Roof, padlock, reception walls
**Roof** (`roof.js`): block `#99a2b1`, 0..WALL_H, inset by WALL_T/2 = .11. Field `#6f7989` (no light), .002 over the top, inset by `rim = min(.16M, w/6, d/6)`. Seams across the shorter side: `n = max(2, round(len/(.62M)))`, at k/n for k = 1..n-1, the dark one shifted by .045M; dark ones first, then pale, then the field's edge.

**Padlock** (`shapes.js:585-687`): at (2.52,14.82) and (27.81,7.73) m on the lid, `w = min(size*.26, 2.3)` tiles * 30 px (size: the room's smaller side in tiles), `h = .78w`, faces the screen. Draw the old function once into a 512 x 512 canvas with w = 280 px (the picture is 1.44w x 1.78w); the picture's bounds: x -.64w..+.8w, y (up is minus) from `-(.468+.52+.13)w` to `+(.312+.11+.24)w` round the anchor. Its order of painting and colours are in that function: copy it.

**Reception** (`reception.js:33-45,76-245`) [run, metres]: sign plane x = 24.872, y 9.484..19.488 (10.0 m); end plane y = 19.484, x 21.751..24.875. Both 2.45 m high, `T(v) = v*M`, zTop = 2.32.
- show = frontness([-1,0]) for the sign, frontness([0,-1]) for the end; not drawn under .02.
- LED line: 3 strips .12 / .05 / .015 m, `rgba(255,236,200,.18)`, `(255,244,222,.45)`, `(255,252,242,1)`, at 2.40 m along the wall. On the end wall it also runs down the corner at .03 m from the hall side to the floor.
- Panel `#18191b`: from .05 m, length len - .1, height 1.24..2.26 m. Grid lines every .04 m, .006 m wide, `rgba(255,255,255,.05)`.
- `Picsart Academy`, `600 100px "Segoe UI", Inter, system-ui, sans-serif`; `k = .85m/100px`, `room = (panel - .5m)/k`; if wider than room scale down; gap between letters `min(.3*total/15, (room - total)/14)`; centred in the panel. Three passes: stroke 26 `rgba(170,220,255,.12)`, stroke 12 `rgba(200,235,255,.25)`, fill `#f4fbff`.
- Lamps at len/2 ± .5 m, z 1.6: body .09 x .12 m `#1b1c1f`; up and down a trapezoid from ±.04 to ±.3 m over .75 m, `rgba(255,228,180,.55)` to 0.

### 2.11 Movements of single solids
- Lesson wave (`lessonwave.js`): solids whose middle is .25 inside the room's rectangle; `far = (along - lo)/len`, `p = (now - start - 650*far)/400`; `hop(p) = p<=0||p>=1.5 ? 0 : p<1 ? sin(πp) : .22*sin(2π(p-1))`; lift = `.28 m * hop` = **.448 tiles** at most. Not walls, not panes.
- Pop-in of the first moments: the intro area gives a scale and a lift per solid. This area offers the channel (3.5).

### 2.12 The editor's items (`house-floor.js: ITEM_TYPES`, `floor.js:1040-1215`)
Walls (`white`, `low`, `column`) → wall boxes; `glass`, `gdoor` → panes with `ends: .03`; a passable one without handles gets one at lo+.12 m, .75..1.45 m; `wood`, `counter` → plain box; `table`, `cowork`, `bench` → tables. All others are `sprite` items with the old isometric webp of one side (`piecesV2/work-desk.webp` and so on), mirrored on odd quarter turns; none is used on the default floors. While a picture loads, `shapesOf` (`tables.js:146-188`, sizes in `walls.js: PIECE`) stands in.
Heights: `(H || 20) * 0.03 m`; a `white` wall is 2.22 m, `low` .54 m, glass 1.26 m; a wall-like item touching an outer wall takes `n` from it, starts at WALL_H and rises (`columnWall`). Walls and glass are cut where a wall of the plan stands (`offWalls`). The six "Декор на стену" kinds (window, pictures, notice, photos, screen, cards) are `flat` + `wall` and are skipped: the map never shows them (`floor.js:1101-1102`); keep that. `rug`, `mat` belong to the ground area.
The long wooden wall of the plan (`top "#e08a3c"`, no legs, L > 4D, floor 1) becomes `makeFence`.

---

## 3. New architecture

### 3.1 Layers and files
```
office/solids/types.ts      the Solid union below, pure data, no functions inside a solid
office/solids/heights.ts    rise, frontness, topNow, standsNow: shared by scene, picking, people, labels
office/solids/links.ts      linkWalls, as data for the lines
office/solids/boxes.ts      hiddenFaces, coplanar
office/models/*.ts          the data halves
scene/solids/build.ts       buildSolids(solids) -> SolidGroups           (typed arrays; no three, no React)
scene/solids/writers/*.ts   one writer per kind: box, wall, pane, table, mesh, decal, sofa, bag, lathe, leaf, art
scene/solids/shade.ts       the shade models in TS (tests, stand-ins); the GLSL twin beside it
scene/solids/material.ts    solidMaterial(), glassMaterial(), lineMaterial(), leafMaterial(), signMaterial()
scene/solids/Solids.tsx     <Solids world lower? />: groups -> meshes, disposes the old ones
scene/solids/Laptops.tsx, Steam.tsx, Padlocks.tsx, ReceptionSign.tsx
```
`Solids.tsx` renders inside the root group. It knows nothing of the ui.

### 3.2 The union (old `CustomSolid.shape` and `[more: string]: unknown` go)
```ts
interface Base { id: number; fp: Footprint; onWall?: Normal; seatPiece?: boolean; lowerOnly?: boolean; mainOnly?: boolean }
export type Solid = Base & (
  | { kind: "box";  b: Box6; c: Rgb; grain?: boolean; fold?: "tall" | "roof"; facing?: Normal; roof?: boolean; cut?: number }
  | { kind: "wall"; b: Box6; c: Rgb; grain?: boolean; n: Normal | null; n2?: Normal; tall?: boolean; raise?: Normal; raiseAlways?: boolean; cut: number; joins?: Join[]; adj?: WallLink[][] }
  | PaneData & { kind: "pane" }
  | { kind: "table"; top: Part; legs: Part[]; dividers: Part[]; laptops: Laptop[] }
  | { kind: "boxes"; boxes: MeshBox[]; laptops: Laptop[]; plants?: PlantData[] }      // rider -> plants, lap boxes -> laptops
  | { kind: "faces"; faces: Face[] }
  | { kind: "decal"; items: { b: Box6; rgb: Rgb }[]; n: Normal; flat: number }          // keep decal()'s input list
  | { kind: "sofa"; piece: SofaPiece } | { kind: "bag"; at: Vec2; rot: number; print: BagPrint }
  | { kind: "plant"; plant: PlantData }
  | { kind: "cooler" | "bin" | "cupHolder"; … their makers' arguments }
  | { kind: "steam"; at: Vec3; seed: number } | { kind: "padlock"; at: Vec3; size: number }
  | { kind: "recSign" | "recEnd"; R: Reception }
  | { kind: "round"; at: Vec2; r: number; h: number; c: Rgb } | { kind: "ball"; at: Vec3; r: number; c: Rgb } );
```

| Model file | Stays | Goes |
|---|---|---|
| `sofa.ts` | makeSofa, spine, geometry | sofaShape, colour, LEAF_FLAT; its floor shadow goes to the ground area |
| `plants.ts` | plantOnStand, foliage, leavesOf | growth's build |
| `proxima.ts` and other rooms with bags | bagPoint, prints | beanBag's build |
| `cooler.ts` | sizes, cups' random heap | lathe, boxFaces, shapeOf, build |
| `decal.ts` | `(list, n, flat)` | orders, layers, Path2D |
| `glass.ts`, `laptop.ts`, `roof.ts` | all numbers | `roofParts` becomes roofData |
| `stairs.ts` | face, boxFaces, prismX, makers, boxMesh, hiddenFaces | meshShape, boxesShape, drawTurning, marble pattern |
| `reception.ts` | restyle, reception | wall, endWall (→ scene), ground (→ ground area) |

### 3.3 The builder
```ts
export interface VertexGroup {            // non-indexed corners per face, indexed triangles
  position: Float32Array;                 // tiles, y up; walls' tops at WALL_H, fold parts at their full height
  normal: Int8Array;                      // x4, normalized; the OLD normal (x, up, y)
  color: Uint8Array;                      // x4, normalized; the old sRGB colour, UNSHADED, + alpha
  look: Uint8Array;                       // x4: shade model, add or puff*255, surface (0 plain, 1 grain, 2 marble), role (0 foot, 1 top)
  sid: Uint16Array;                       // the solid's number, 0 = never moves (walls, panes)
  rule?: Int8Array;                       // x4 rising group: n.x, n.z, n2.x, n2.z  (or facing.x, facing.z)
  rule2?: Uint8Array;                     // x4 rising group: mode, part role, raise code, 0
  zz?: Float32Array;                      // x2 rising group: foot and top (hung: 0 and fp[5]; pane: per part)
  pane?: Float32Array;                    // x4 pane vertices: fixed top or zMax, topRail, topFrom, 0
  index: Uint32Array;
}
export interface SolidGroups {
  still: VertexGroup;      // everything that never changes height: ~95 % of the vertices
  walls: VertexGroup;      // rising, tall, fold
  hung: VertexGroup;       // hung things, pane frames, handles, letters
  glass: VertexGroup;      // pane glass and bands (FrontSide), stair glass (written twice, both windings), booth roofs
  lines: LineGroup;        // instanced segments
  leaves: LeafGroup;       // instanced: sofa + plants
  laptops: LaptopPlace[];  // at, height, side, user, id
  art: { padlocks: PadlockPlace[]; steam: SteamPlace[]; sign?: Reception };
  counts: { solids: number; triangles: number; dropped: number };
}
export function buildSolids(solids: readonly Solid[], o: { view: "main" | "lower" }): SolidGroups;
```
Steps: filter by `lowerOnly`/`mainOnly` → per kind writer → `hiddenFaces` → `coplanar` → pack.

- **No bottoms.** The camera is always above. Every box: 4 sides + top.
- **hiddenFaces** per piece (as `stairs.js:750-776`, a little wider): a face is dropped if another box of the SAME solid covers its whole rectangle and lies on both sides of, or right against, its plane on the outer side (eps 1e-4). Laptop boxes neither cover nor are counted. [run] It drops 2422 of 26 660 faces on floor 1, 2070 of 23 650 on floor 2; box triangles left: 48 500 / 43 200.
- **Winding**: `if (dot(cross(b-a, c-a), normal) < 0) swap` computed in new axes with the stored normal. Materials are then `FrontSide`; the GPU does the old "faces turned away are not drawn".
- **coplanar**: faces on one plane, same direction, overlapping, different colours flicker with a real depth buffer. [run] cases: floor 1: 33 pairs (lining tops on wall tops 14, bench and desk legs flush with their tops 10, `#ebe3d1`/`#b6b0a5` boxes 6, faces flush with an outer wall's side 3); floor 2: 25, all lining tops `#ecebe6`, `#ebe9e3`, `#1e4e38` on `#e9edf3`. Rule: group faces by (axis, plane rounded to 1e-4, direction); within a group the LATER in the list is moved out along its normal by .002 tiles per overlap. A wall's top keeps this offset when it rises: `y = rise + (position.y - WALL_H)`. Decals: items at the same distance from the wall get .0006 per later item.
- `box()` of `floor.js:624-644` cuts long walls into pieces of at most 1.2 tiles (for the painter's sort). Later rules mark single pieces (`raise`, `tall`, `n`), so the pieces are needed until then; after that, neighbours with equal rule and colour may be joined into one box.

Target: under 60 ms per floor in the browser (old 254 ms). While an item is dragged in the editor, at most one build per frame.

### 3.4 The light: two lights, and the old shades exactly

**Lights** (white by day; both colours = the hour's tint, `new Color("rgb(190,200,236)")` etc., three converts to linear):
```
AmbientLight      intensity  PI * 0.2684 = 0.8432
DirectionalLight  intensity  PI * 0.8667 = 2.7229   direction to the light (0.3061, 0.8398, -0.4484)
```
(three 0.187: Lambert divides by PI and uses intensities as they are, `lights_lambert_pars_fragment`, `common.glsl BRDF_Lambert`.)

Where they come from. In linear light the wanted factors of model 1 are `k^2.2`: left .2684, right .5337, top .9963. Ambient A = the left side (light behind it), D = (right - A, v, top - A) = (.2653, -.3886, .7279) in (u, v, up); v is free as long as it is <= 0; -.3886 keeps the 45-degree side nearest.

Used alone, with the light turned with the camera ((u, v) → world x, z = `(u*VC + v*VS, -u*VS + v*VC)`), this gives [run]: mesh model within 3/255 on axis-aligned faces of colours over 120, up to 5/255 on dark ones; model 0 only with a factor of its own (linear * 1.43: ±3 %); box and wall sides in the middle of a turn up to 20/255 too dark; slanted faces up to 10/255 off.

**Recommended instead: correct in the vertex colour.** The vertex shader works out the old shaded sRGB colour, turns it linear and divides by what Lambert is going to multiply it with:
```glsl
// replaces #include <color_vertex> in MeshLambertMaterial (vertexColors, 4-component color)
vec2 t = vec2(n.x*uTurn.x - n.z*uTurn.y, n.x*uTurn.y + n.z*uTurn.x);          // nu, nv
float k, add; oldShade(model, t, n.y, puff, k, add);                          // table 2.3
vec3 c = min(color.rgb * k + add, 1.0);                                       // sRGB
c = mix(pow(c*0.9478672986 + 0.0521327014, vec3(2.4)), c*0.0773993808, lessThanEqual(c, vec3(0.04045)));
vec3 nw = normalize(vec3(n.x, n.y / HEIGHT_SCALE, n.z));                      // as three's normalMatrix has it under the scaled group
vColor = vec4(c / (0.2684 + 0.8667 * max(dot(nw, LIGHT_DIR), 0.0)), color.a);
```
[run] the formula in node, over 64 turns, 200 normals, 5 colours, 5 models: what Lambert multiplies back equals the old shaded colour to 6e-6/255; largest vertex colour 3.73. Not yet seen on a GPU: the first task of the material is one picture beside the old map.
Consequences, all good:
1. The light no longer has to turn with the camera. **It stands still in the world, so the shadow map taken once stays right.**
2. Real Lambert, real shadows, the hour's tint on the lights: all keep working.
3. No approximation per model: walls, meshes, velvet, bags, pleats use one material.

`uTurn = (VC, VS)` is one shared uniform object, written once per frame by the camera rig.
For model 5 store the pleat's light normal in `rule` (it is never on a rising thing; those faces go to `walls` group layout) or, simpler, bake: 51 faces, put `ln` into `normal` and the true normal only into the winding. **Do the second.**

Lathes (cooler, bin, cup holder) are shade model 6 in the same shader: 24 segments, `normal.w` = r/rmax, `look.y` = the ramp's row; the vertex shader takes `c = textureLod(uRamp, vec2(0.5 + 0.5*normal.w*dot(n, right), row), 0.).rgb` (sRGB) and goes on through the same last three lines. The clear tube goes to `glass`.

Grain and marble in the fragment shader (after `color_fragment`), High and Medium only:
- grain: the 96 x 96 tile, same generator (LCG 16807 mod 2147483647, seed 977, 1400 dots; each: r<.5 → black, alpha .05+.08r, else white, alpha .04+.07r; then x, y), stored as signed R8 (value*4). Coordinates in OBJECT space: the two axes along the face (by the largest normal component), one tile = 96 px at zoom 1 = 2.263 units; blend two octaves by `fract(log2(zoom*dpr))` so dots stay 1-2 device px. Apply `g<0 ? rgb *= pow(1+g, 2.2) : rgb *= 1 + 2.2*g*(1-L)/max(L,.1)`, L = sqrt(luminance). The old one was glued to the screen corner; ours lies on the thing.
- marble: 160 x 160 tile (`stairs.js:660-703`, seed 4111), one tile = 48 px = 1.131 units, multiplied in with the light's darkness: over it `rgb(20,22,26)` at alpha `max(0, .95-k)*.7`, k of model 1.

**Shadows.** `castShadow`: `still`, `walls` (default depth material: tops at WALL_H, folded parts whole). Not `hung`, `glass`, lines, leaves. `receiveShadow`: **the ground only**, not the solids: the old map has no cast shadows at all, and self-shadowing would darken sides. `light.shadow.intensity = 0.3` darkens the floor to .78 linear = .89 on the screen. Shadows fall to the left of the screen at turn 0, .68 tiles long for a wall. Retake (`shadow.needsUpdate = true`, `autoUpdate = false`) after: floor built, floor switched, editor change, context restored. Never for a turn.

**Tone mapping: none.** The colours are final. `renderer.toneMapping = NoToneMapping`; in the merged pass no ToneMapping effect or `ToneMappingMode.LINEAR` with exposure 1. ACES and AGX change everything; NEUTRAL subtracts up to .04 and bends whites over .76 (our walls are .8+). Bloom: `luminanceThreshold >= 1.0`; nothing lit goes over 1, only emissive parts do.

### 3.5 Heights in the vertex shader
```glsl
uniform vec2 uCam;                  // (VC+VS, VC-VS)
uniform float uLower;
float s01(float k) { k = clamp(k, 0., 1.); return k*k*(3. - 2.*k); }
float rise(vec2 n)      { return WALL_H + (BACK_H - WALL_H) * s01(-dot(n, uCam) / 0.7); }
float frontness(vec2 f) { return s01((dot(f, uCam) + 0.3) / 0.6); }
```
In `#include <begin_vertex>` of the `walls`, `hung` and `glass` materials (a define `RISING`):

| mode | does |
|---|---|
| 0 | nothing |
| 1 rise | `top = max(rise(n), rise(n2))` (n2 = 0 gives WALL_H, harmless); if `top <= foot+.01` collapse; role 1: `y = top + (y - WALL_H)` |
| 2 fold | role 1: `y = foldTop(zz.y)` |
| 3 roof | `vColor.a *= frontness`; collapse under .02 |
| 4 hung | collapse if `rise(n) < zz.y - .01` |
| 5 pane | table 2.6 with part roles 1 (cut at zTop), 2 (post), 3 (top rail), 4 (letter) |
| `tall` | written at BACK_H, mode 0 |
| raise | `uLower > .5`: top = code 2 ? BACK_H : rise(n) |

Collapse = `gl_Position = vec4(2., 2., 2., 1.)` after `project_vertex`. No rebuild, no CPU work: a turn costs two uniforms.
Floor 1 under floor 2 needs `uLower = 1` for its own draw: a second material instance from the same factory, sharing all other uniform OBJECTS.

Single solids that hop or grow: `uMotion`, a 64-wide RGBA32F DataTexture, texel per `sid`: `x` lift (tiles), `y` scale, `z, w` pivot on the floor. `p.xz = pivot + (p.xz - pivot)*scale; p.y = p.y*scale + lift`. Fetched only when `uMotionOn > .5`. Lines, leaves and laptops use the same call.

### 3.6 Draws per floor
| Mesh | Material | Pass | renderOrder |
|---|---|---|---|
| still | Lambert patched | opaque | 1 |
| walls, hung | the same + RISING | opaque | 1 |
| laptops | the same, `InstancedMesh`, open ones only | opaque | 1 |
| lines | ShaderMaterial, instanced quads | transparent, no depth write | 2 |
| leaves | ShaderMaterial, instanced strips | opaque | 1 |
| glass | Lambert patched, transparent, no depth write, `forceSinglePass` | transparent | 5 |
| sign, LED, lamps | basic, transparent, emissive | transparent | 4 |
| padlocks, steam | basic, camera-facing | transparent | 6 |

About 9 draw calls and, estimated, 80-100 thousand triangles a floor (boxes 43-48k, decals about 18k, sofa 9k or bags 11k, leaves 10-20k, the rest frames, faces and open laptops); both floors stay under 200 thousand. People must be drawn before glass (order 3, writing depth).

- **Laptops**: one geometry (11 boxes, about 90 triangles after hidden faces), instance matrix = place + quarter turn. In the shader the normal must be turned by the instance matrix BEFORE oldShade. `count` = open laptops; rewritten when the set changes, at most every 110 ms. Table laptops then use the mesh shades (model 1) as desk ones do: 12-18 % darker sides on 70 laptops, not visible at their size. The glow is mixed into the screen's vertex colour in the shader from `uTime` and the phase; on High and Medium times 1.3.
- **Leaves**: one strip of 7 pairs of points, instanced. Per instance: base, mid, tip (vec3), kind, control half width, bend, rim height, seed, 3 colours (Uint8 x4), sid. Expansion in VIEW space, width in view units = camera px / 42.4264, depth `mix(base, tip, along)`. A stripe, an edge or a vein is a second instance, .01 nearer. Sway: view x += s * max(0, (y - rim)*HEIGHT_SCALE*cos30). `uTime` stops with "reduce motion".
- **Lines**: instance = a, b, colour (Uint8 x4), width (CSS px, world), face normal, rule, neighbour rule (n, n2, fixed top, kind, other colour). Width in device px = css*dpr + world*42.4264*zoom*dpr. `mvPosition.z += 0.0122`. A line of a face turned away from the camera is collapsed (`facing(n)*... + 1.25*n.y <= 1e-4`).
- **Glass order**: keep 4 index arrays per floor, one per quarter turn, the quads sorted far to near (about 130 quads); switch at the middle of a turn. Without it frosted films (alpha .76) come out over nearer glass.
- **Sign**: one canvas texture 4096 x 512 for the letters with their glow (10 m → 410 px/m, zoom 5 needs 268 CSS px/m), mipmaps, anisotropy 4, made after `document.fonts.ready`. Panel, LED strips, lamps' light are quads with vertex alpha; the grid is lines with world width .006 m.
- **Textures of the area**: grain 96² R8, marble 160² RGBA, ramps 64 x 9 RGBA (2.9), sign 4096 x 512, padlock 512², motion 64 x N. Nothing is repainted while the page runs.

### 3.7 Quality
| | High | Medium | Low |
|---|---|---|---|
| grain, marble pattern | yes | yes | plain colour (marble .97) |
| lines | yes | yes | yes |
| glass sorted by quarter | yes | yes | yes |
| leaves | 7 pairs, sway | 7 pairs, sway | 4 pairs, still |
| emissive gain (sign, LED, screens) | 1.3 | 1.2 | 1 |

### 3.8 Tests (vitest, no browser)
1. Default floors give the counts of 2.1.
2. Every triangle's winding agrees with its normal; no NaN; no triangle smaller than 1e-10.
3. `shade.ts` gives the table of 2.3; `shade / lam * lam` is the identity.
4. `rise`: 3.84 for facing -1, 1.6 for facing >= 0; corners the max.
5. hiddenFaces: at least 2422 and 2070 faces dropped.
6. No two faces of different colours on one plane and overlapping after `coplanar`.
7. A pane with a text: every lit cell is on both faces and mirrored.

---

## 4. Traps

1. **The flight is there twice.** `buildFloorMeshes` never looks at `lowerOnly` / `mainOnly`: on floor 1 13 `mainOnly` pieces and 13 `lowerOnly` ones stand in one place. With equal depth they flicker. Filter in `buildSolids`.
2. **Mirrored axes.** (i, height, j) is left-handed against (i, j, height). Any index order copied from the old code is inside out.
3. **Do not compute normals from the scaled world geometry.** The shade formulas want the old normal; only `lam` needs the one three uses.
4. **three takes vertex colours for linear.** Ours are sRGB bytes on purpose. A material of three's own put on this geometry looks washed out. Only `solidMaterial()` may be used.
5. `USE_COLOR_ALPHA` needs a 4-component `color`; keep it 4 for all groups so one program serves them.
6. **Post passes and multisampling**: `gl_FragDepth` is not needed any more; do not port CLAMP_FS.
7. Things standing a little inside walls ([run]: a white desk 8 cm into columns of the north wall (x 13.2..18.4, y .1 m) on floor 1, the desk at (8.04..12.63, .03) m 4.4 cm on floor 2, the hall fence's end 6.5 cm, a dark rack at (16.25..16.33, 12.7..17.3) m 1.5 cm into its lining, two things at (25.4..26.4, .44) m 1.5 cm) lose that part: the wall hides it. The old map drew them whole in front by `clampsFor`. The widest loss is 8 cm; do not fix it by depth tricks, move the item if it is noticed.
8. **Hung things in the shadow map** would throw shadows of windows over 1 m walls. They do not cast.
9. `Footprint` is x0, x1, y0, y1, z0, z1; `Box6` is x0, y0, x1, y1, z0, z1. Mixing them compiles.
10. `floor.js:1369-1434` changes walls after they are made (`raise`, `n`, `n2`, `tall`), piece by piece, by position. If walls are joined into long pieces earlier, these rules hit too much. Join after.
11. `linkWalls` must run after those changes and again after every editor change.
12. Lines of walls depend on the neighbour's height NOW. A static "same height, no line" table is wrong at corners, where one wall is up and the other down.
13. The seat order: a sitting person was painted after his chair (`seatPiece`). With real depth a flat person standing at the seat's middle is cut by the front of the seat. The people area needs a depth pull towards the camera for sitters; the flag stays in the data (161 / 166 solids).
14. `s.glId`, `s.geo`, `piece.hid`, `l.screen`: the old code writes caches into the data. The new data is frozen; keep caches in WeakMaps in scene/.
15. Per frame this area allocates nothing: uniforms only, plus the laptop count at most 9 times a second.

Not to port, and why:
- `place()`, uFit, uUnder, LOW_D, the stencil floor, CLIP column: another storey is a group moved down.
- `clampsFor`, `clampsOf`, `orderShapeOf`, `order.js`: painter's sorting.
- `decalPieces`, `bagPieces`: reading a drawing back through a fake Path2D. The lists are data.
- `drawn.js`: a sheet up to 2048 x 4096 repainted every frame while the camera moves or a plant sways.
- `ownFrame` and glass cells: only kept the glass from tinting its own frame. A few pixels of tint on a post's side are right in 3D.
- `DoubleSide` everywhere, 9-13 float attributes (about 120 bytes a vertex; new: 32 still, 52 rising).
- `lod`, `exactTurn`, `bake`, `quarter`: helpers of the 2D canvas.
- Growing filled shapes by a stroke of the same colour: hid seams of 2D antialiasing.
- `STAND_IN` boxes.

---

## 5. Open questions

1. **Lambert alone or with the correction of 3.4?** Recommendation: with it. Three lines of GLSL give the old picture exactly and free the light from the camera, which the "shadow map taken once" needs anyway.
2. **Shadows from furniture on the floor are new** (old: only painted ones under the sofa, the bags and along walls). Recommendation: intensity .3, ground only, off on Low; if the user dislikes it, one number switches it off. The painted sofa and bag shadows then go on High and Medium, or they double.
3. **Sprite furniture of the editor** (22 kinds with one-sided webp). An isometric picture cannot stand in a real 3D scene from four sides. Recommendation: draw them with the plain stand-ins of `PIECE` (box, round, ball, with their sizes) and replace them by the models we have where one exists: `chair` → chair.ts, `cooler` → cooler.ts, `plant-*` → plants.ts, `sofa` and `armchair` → boxes. The default floors are not touched.
4. **Hung things appear at once** when the wall gets high enough. Old behaviour, keep. A cut at the wall's top (discard above `rise`) would look calmer in a turn and costs one line; ask before.
5. **The hour's tint over glowing things.** Old: over the whole picture, the sign and screens too. Recommendation: the same, tint emissive colours as well; at night bloom already lifts them.
6. **The wall line at the seam of `raise` walls in the lower view**: old GL draws all joins there (`uLower` → hidden only for kind 1). Recommendation: use the normal rule with the raised tops.
7. **Glass in walls: `topFrom` 1.8 m**: the top rail jumps in when the glass passes 1.8 m. Keep.
