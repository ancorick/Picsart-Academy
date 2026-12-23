# 02. The ground: floors, coverings, wall shade, sunlight, rim, lids, the hour's light

Old files (`frontend/v2/`): `gl/ground.js` (the WebGL map's ground, a 2D canvas under it), `view.js:112-285, 387-585` (the same content for the 2D map), `paint.js`, `light.js`, `building.js`, `roof.js`, `windows.js`, `reception.js:46-72`, the `flats` of 13 room models, `floor.js:320-327, 555-576, 1100-1113, 1551-1556`, `intro.js`. (`turnview.js` and `lids.js` do not exist in the old site: they are `view.js` and `roof.js`.)

Conventions, the same as in 03: x = plan i, z = plan j, both in **tiles**; y = height in **tiles**, inside one root group with `scale.y = HEIGHT_SCALE = 0.6532`. `M = 1.6` tiles per metre. "camera px" = pixels at zoom 1. sRGB colours are 0..255.

Marks: **[run]** = computed by running code against the old modules in node; **[calc]** = arithmetic; everything else is read from the code. Nothing here was looked at in a browser.

---

## 1. What it does (checklist)

Surfaces
- [ ] Every room has a floor: oak boards running along x, washed with 11 % of the room's colour. No outline between rooms: only the change of colour and the walls.
- [ ] 13 rooms have a covering of their own over the boards (tiles 60 cm with seams; the dark ones mottled). It leaves a 7 cm strip of boards at the walls' foot and in doorways.
- [ ] Bare boards are seen only here. Floor 1: Hall, Green Space, Work Space (aquarium), Study Place (through its dark platform). Floor 2: Work Space, the two call rooms, the hallway's west and middle pieces, the landing.
- [ ] Study Place stands on a dark platform (86 % of `rgb(22,23,26)`) with a warm LED line along its edge to the hall.
- [ ] No rug or mat in the default plan. Two exist for the editor only: "Круглый ковёр" (2.8 x 2.8 m), "Коврик" (0.75 x 0.75 m).
- [ ] Staff Only rooms (Storage 0..5.1 x 10.1..19.6 m and Cleaning 24.99..30.7 x 6.59..8.93 m, floor 1) are closed by a seamed grey metal roof with a brass padlock; their inside is never seen.

Light and shade
- [ ] Along the walls at the back of the view the floor is darker, fading out 0.9 tiles (56 cm) into the room. The shade changes sides as the building turns. None in doorways, none on a covering, none in rooms smaller than 2.2 m with an open door, none in Staff Only.
- [ ] By day each pane of the north windows throws a white patch 3.4 m into the room, slanting 0.8 m to the east, fading. White, never yellow. Seen on bare boards only (floor 1: Hall, Green Space; floor 2: Work Space).
- [ ] The patches' strength and a tint over the whole picture follow the hour in Yerevan, or the moment picked in the panel, without a step (table 2.7). The tint covers the sky round the house too, not the plates and panels.
- [ ] Shadows on the floor in the old map: under people, sofas, bean bags. **Tables, chairs and cabinets had none.**

Edge and surroundings
- [ ] A soft white neon line runs round the house, its inner half hidden under the floor and walls. It has the same look at every hour (only the tint dims it) and grows with the zoom.
- [ ] Nothing else is round the house: flat `#16233b` (also the page's background, `style.css:10`). No ground, no thickness of the floor slab.
- [ ] From floor 2, through the void, one part of floor 1 is seen a storey lower: Ada Lovelace, the hall east of it, Study Place, to the south wall. Nothing else of floor 1. Its neon edge joins floor 2's into one outline, upright at the corner where the step is seen.
- [ ] The stairs' opening is not a hole cut in a floor: there is simply no floor there. The landing is a small floor piece x 16.85..17.858, y 10.3..10.74 m; south of it the flight goes down.
- [ ] Both floors at once: both grounds whole, each with its own edge.
- [ ] First moments: the floor grows from its middle with a wobble, then shade and sunlight come with their walls (06 has the clock).

## 2. Data and formulas

### 2.1 Paint order of the old ground (`ground.js:270-420, 545-600`)

1. sky `#16233b`
2. (floor 2 shown) floor 1's part a storey lower: its rim, then steps 3-9 clipped
3. the building's own shadow, floor 1 only: each room's rect 0.4 tiles lower, `rgba(40,55,85,.10)`
4. the rim
5. per room, not nested first, then nested: boards, tint, wall shade
6. window patches
7. sofa shadows
8. Study Place's platform and LED
9. the coverings (`flats`)
10. rugs
11. the dotted way of the followed person
12. the hour's tint, multiplied over everything above, the sky included

The order matters: a covering is painted **over** shade and sunlight, so covered rooms show neither. The platform is painted over the shade.

### 2.2 Rooms (metres x0 y0 x1 y1) **[run]**

The new `office/` plan gives these; the table is for checking. Tint = the room's colour at alpha `0x1c/255 = 0.1098`.

| Floor 1: 30.701 x 19.6 m, centre (24.561, 15.68) tiles | | |
|---|---|---|
| library / David Blackwell | 0 0 5.361 6.654 | #22C55E |
| studio / Vardan Grigoryan | 0 6.654 3.364 10.099 | #8B5CF6 |
| storage / Staff Only, closed | 0 10.099 5.1 19.6 | #A1887F |
| lecture / Ada Lovelace | 5.1 10.099 16.4 19.6 | #FB923C |
| general / Hall | 5.361 0 24.988 8.676 | #94A3B8 (all the Hall's pieces) |
| general-p | 3.364 6.654 5.361 8.676 | |
| general-pb, no walls | 3.364 8.676 5.1 10.099 | |
| general-ln, no walls | 5.1 8.676 16.4 10.099 | |
| general-s | 16.4 8.676 21.751 19.6 | |
| general-e | 21.751 8.676 24.988 9.391 | |
| reception / Study Place | 21.751 9.391 24.988 19.6 | #F59E0B |
| kitchen (`kitchen: true`) | 24.988 0 30.701 6.594 | #38BDF8 |
| cleaning / Staff Only, closed | 24.988 6.594 30.701 8.926 | #F472B6 |
| meeting / Grace Hopper, nested | 5.361 0 9.28 6.654 | #A78BFA |
| aquarium / Work Space, nested, no walls | 16.425 2.645 24.023 6.918 | #06B6D4 |
| managers / Green Space, nested, no walls | 9.267 1.169 12.261 6.488 | #EAB308 |

| Floor 2: 30.701 x 18.091 m, centre (24.561, 14.473) tiles | | |
|---|---|---|
| c4 / Alan Turing | 0 0 5.521 6.129 | #22C55E |
| staff / Work Space | 5.521 0 17.763 6.129 | #94A3B8 |
| c3 / Donald Knuth | 17.763 0 24.9 6.129 | #FB923C |
| c2 / Claude Shannon | 24.9 0 30.701 6.129 | #FACC15 |
| call1, call2 | 0 6.129 2.305 7.642; 0 7.642 2.305 9.239 | #818CF8, #6366F1 |
| c5 / William Shockley | 0 9.239 4.452 18.091 | #8B5CF6 |
| m1 / Proxima | 4.452 7.7 7.4 11.1 | #F472B6 |
| m2 / Darth Vader | 7.4 7.7 12.7 11.1 | #EC4899 |
| m3 / Sirius | 12.7 7.7 16.85 11.1 | #DB2777 |
| hall2, hall2-w, hall2-e | 4.452 6.129 16.85 7.7; 2.305 6.129 4.452 9.239; 16.85 6.129 24.9 8.926 | #10B981 (all hall2) |
| hall2-ee, hall2-s | 24.9 6.129 30.701 8.926; 16.85 8.926 24.9 10.3 | |
| hall2-st, the opening | 16.85 10.3 17.858 13.85, **floor only to y 10.74** (`floor.js:320-327`) | |

`r.hole` is tested all over the old code and set nowhere: dead, do not port.

### 2.3 Textures (`paint.js:33-75`)

`tex-floor-oak.webp`, `tex-kitchen-tile.webp`: 512 x 512, one picture per 4 x 4 tiles, its corner at tile (0,0), picture x along i, picture y along j. Mean colours **[run]**: oak (86,76,70), tile (219,236,232). Until the oak has loaded: `#4a413d`.

The kitchen tile is visible only in the 7 cm strip round the kitchen's covering. **Do not load it**: plain `#dbece8` there.

### 2.4 Coverings: one table reproduces all 503 rectangles **[run: every coordinate to 1e-14 m, every colour]**

```ts
// office/ground/coverings.ts, metres
{ id, r: [W, N, E, S], c: base, s: seam, seed?, m?: mottle, pre?: [colour, rect][], post?: [colour, rect][] }
```
| id | r | c | s | seed | more |
|---|---|---|---|---|---|
| lecture | 5.17 10.17 16.33 19.53 | #45464a | #55565b (lighter) | | pre #45464a 16.33 10.17 16.47 11.3 (doorway) |
| studio | .07 6.72 3.3 10.03 | #c9c6c0 | #b4b1ab | | |
| library | .07 .07 5.29 6.58 | #bdb8b1 | #aaa59e | | |
| hopper | 5.43 .07 9.21 6.61 | #cfcac2 | #bbb6ad | | |
| kitchen | 25.06 .07 30.63 6.52 | #d4cec6 | #beb8b0 | | post #4a4a4d 25.06 1.45 26.16 4.65 (mat under the booths) |
| knuth | 17.83 .07 24.83 6.1 | #5f5b57 | #524e4b | | post #57534f 17.83 .07 18.4 .56 |
| shannon | 24.93 .07 30.63 8.86 | #57514d | #48433f | 212 | post #45403c 24.97 .07 25.42 .45, #3c3734 24.97 .07 25.42 .29; seams counted from x 24.97 |
| bay | 16.85 6.17 24.831 10.3 | #5b5652 | #4b4643 | 611 | m: p .5, ox .08, oy .06, rx .33, ry .3, dx .22, A #615b56, B #55504c |
| sirius | 12.77 7.75 16.8 11.06 | #55504c | #46413e | 404 | m: A #5b5550, B #4f4a46 |
| shockley | .07 9.31 4.38 18.02 | #57514d | #48433f | 5 | |
| turing | .07 .07 5.45 6.06 | #57514d | #48433f | 41 | |
| proxima | 4.52 7.75 7.33 11.03 | #57514d | #48433f | 77 | |
| darthvader | 7.47 7.75 12.63 11.06 | #57514d | #48433f | 303 | |

Order within one: base, pre, mottles, seams along y (x = W+.6, +.6, .. < E, 12 mm wide), seams along x (from N likewise), post.
```ts
const seeded = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
// defaults: p .45, ox .1, oy .08, rx .35, ry .3, dx .2, dy .2, A #5d5752, B #514b47
for (let x = W; x < E - 0.05; x += 0.6) for (let y = N; y < S - 0.05; y += 0.6)
  if (f() < p) {           // five calls in this very order: x0, y0, x1, y1, colour
    const x0 = x + ox + f()*0.2, y0 = y + oy + f()*0.2, x1 = Math.min(E, x + rx + f()*dx), y1 = Math.min(S, y + ry + f()*dy);
    quad(f() < 0.5 ? A : B, x0, y0, x1, y1);
  }
```
Raised floors (Ada Lovelace's tiers) are solids of the models area, not ground.

### 2.5 Shade along the walls (`view.js:142-187`)

A room is skipped if `walls === false`, if `/staff only/i` matches `caption||plan` + name, or if it has an open door and `min(w, d) < 2.2*M`. For each side: the whole side less its open doors (`at ± w`); runs shorter than 0.3 tiles dropped. Strip 0.9 tiles deep. By t = distance / 0.9:

`t 0: rgba(45,30,18,.36)`, `t .2: rgba(60,40,20,.16)`, `t 1: rgba(60,40,20,0)`.

Old: a side is on when `nu + nv <= -1e-6` (snaps on as the wall passes edge-on). New: the weight with which the wall itself rises (`gl/scene.js:145, 1831`), so shade and wall come together; the same picture at the quarters:
```
u = n.i*c - n.j*s;  v = n.i*s + n.j*c          (c, s: the turn)
k = clamp(-(u + v) / 0.7, 0, 1);  back = k*k*(3 - 2k)
```
**[run]** cut into cells (3.2): 72 quads on floor 1, 84 on floor 2. After coverings only these show: Hall north (x 9.28..24.99 m) and east (y 0..8.68 m); general-s west (y 10.1..19.6) and south; Study Place east and south (faint, under the platform); floor 2 Work Space north, west, east; call1, call2.

### 2.6 Sunlight (`view.js:189-237`, `windows.js:24`)

Spans of the north wall, metres: floor 1 `[1.2,4.6] [8.2,9.15] [9.5,11.6] [14.3,17.5] [20.3,23.6] [25.6,29.6]`; floor 2 `[7.65,12.53] [13.13,17.6]`. Panes per span `n = max(1, round((b-a)/1.1))` → 3,1,2,3,3,4 and 4,4. Pane k from `a + k*w + .06` to `a + (k+1)*w - .06`, w = (b-a)/n. Patch: from y .13 m, 3.4 m long, x + 0.8 m at its far end, t = 0..1 along it. Two passes, each with alpha x sun, none if sun < .02:

1. canvas "saturation" with grey, alpha 1 → .6 (t .5) → 0: takes the boards' colour out.
2. canvas "screen" with rgb(238,244,255), alpha .5 → .24 (t .5) → 0.

The same in sRGB, exactly:
```
c = mix(c, vec3(dot(c, vec3(.3,.59,.11))), aGrey*sun);
c = mix(c, 1. - (1.-c)*(1.-L), aLight*sun);        // L = (238,244,255)/255
```

### 2.7 The hour (`light.js`)

| minute | 0 | 330 | 420 | 540 | 960 | 1080 | 1170 | 1230 | 1290 | 1440 |
|---|---|---|---|---|---|---|---|---|---|---|
| tint | 190 200 236 | same | 234 236 241 | white | white | white | 240 242 247 | 216 221 239 | 190 200 236 | same |
| sun | 0 | 0 | .55 | 1 | 1 | .85 | .35 | .08 | 0 | 0 |

Straight between the rows, tint rounded per channel, "none" when all three are ≥ 252. Minute = Yerevan minute of `moment ?? now` (`building.js:232-241`), looked at every 3 s and at once when the moment changes.
Tests: 480 → sun .775, (245,246,248); 1000 → .95, none; 1200 → .215, (228,232,243).

### 2.8 The rim (`view.js:400-585`)

Constants, tiles: OUT .24, STEP .25, EPS .02, TUBE .06. Strokes, camera px (they grow with the zoom): `rgba(200,215,255,.06)` 30; `rgba(225,233,255,.11)` 16; `rgba(255,255,255,.22)` 8; `rgba(255,255,255,.7)` 3.4; `#fff` 1.4. Over the sky that is, layer by layer, (33,46,71), (54,66,91), (98,108,127), (208,211,217), white **[calc]**.

The line depends on the turn on floor 2 and on the part below; worked out for the nearest quarter and kept (`ground.js:231-247`). Port of the algorithm, compared with the old function on all 12 cases: **0 px difference [run]**:

```ts
// office/ground/rim.ts : pure. Rects in tiles; q 0..3; mode "own" | "part" (floor 1 under floor 2)
export interface RimSeg { a: Vec2; b: Vec2; up0: boolean; up1: boolean }   // up: a line up by STOREY at that end
export function rimSegments(rooms: Rect[], upper: Rect[], n: FloorNo, part: boolean, q: number): RimSeg[] {
  const c = [1,0,-1,0][q]!, s = [0,1,0,-1][q]!, gx = .8*(c+s), gy = .8*(c-s), H = STOREY, O = .24;
  const inside = (l: Rect[], i: number, j: number, e = 0) => l.some(r => i > r[0]-e && i < r[2]+e && j > r[1]-e && j < r[3]+e);
  const P: Rect[] = [LOWER_PART in floor 1's tiles], HERE: Rect[] = [the same put through toUpper];
  const toUpper = (i: number, j: number): Vec2 => [(fitX(i/M,0,1) + UNDER[0])*M, j + UNDER[1]*M];
  const lit = (i, j, nx, ny) => {
    const a = i + nx*.3, b = j + ny*.3;
    if (!part) return !inside(rooms, a, b);
    if (!inside(P, i, j, .05)) return false;
    if (!inside(rooms, a, b)) return true;
    return !inside(P, a, b) && nx*gx + ny*gy > .01;         // a cut side of the part: only while it faces the camera
  };
  const hidden = part ? (i, j) => { const [a, b] = toUpper(i, j); return inside(upper, a + gx*H, b + gy*H, O + .02); }
    : n === 2 ? (i, j) => HERE.some(r => {
        const e = O + .02, front = (gx > .01 && i > r[2]) || (gx < -.01 && i < r[0]) || (gy > .01 && j > r[3]) || (gy < -.01 && j < r[1]);
        return (!front && inside([r], i, j, e)) || reaches(r, .03, i, j, gx*H, gy*H) || inside([r], i - gx*H, j - gy*H, e);
      })
    : () => false;
  // reaches(r, e, i, j, di, dj): the segment (i,j)..(i-di,j-dj) touches r grown by e (slab test; |d| < 1e-9: inside or not)
  for each room rect, its 4 sides [ax,ay,bx,by,nx,ny] = [x0,y0,x1,y0,0,-1] [x1,y0,x1,y1,1,0] [x1,y1,x0,y1,0,1] [x0,y1,x0,y0,-1,0]:
    len; N = max(1, ceil(len/.25)); (ux,uy) = direction; T(k) = (k+.5)/N*len
    litAt(t) = lit(ax+ux*t, ay+uy*t, nx, ny);  hidAt(t) = hidden(that point + n*O);  openAt = litAt && !hidAt
    turn(f, no, yes): 16 halvings, returns yes
    end(k, side ±1): tk = T(k); out = k+side outside 0..N-1; tn = out ? (side < 0 ? 0 : len) : T(k+side); tb = tn;
      if (!out) { if (litAt(tn)) return { t: turn(openAt, tn, tk), cut: true, tb: tn }; tb = turn(litAt, tn, tk); }
      te = tb + side*O;                                      // a wall's width longer, so corners meet
      return hidAt(te) ? { t: turn(t => !hidAt(t), te, tk), cut: true, tb } : { t: te, cut: false, tb };
    upright(e, side) = part && !e.cut && nx*gx+ny*gy > .01 && side*(ux*gx+uy*gy) < -.01 && !litAt(e.tb + side*.5)
      && inside(upper, ...toUpper(ax+ux*(e.tb+side*.5)-nx*.3, ay+uy*(e.tb+side*.5)-ny*.3));
    corner(e): r = clamp((ux*gx+uy*gy)/(nx*gx+ny*gy), -3, 3), d = (O-.06)*r;
      |ux| < .5 ? e.tb + d : (fitX(fitX((ax+ux*e.tb)/M,0,1) + ux*d/M, 1, 0)*M - ax)/ux;
    each run of k with openAt(T(k)): e0 = end(first,-1), e1 = end(last,1); t = upright ? corner(e) : e.t;
      if (t1 - t0 >= 1e-3) segment from a+u*t0+n*O to a+u*t1+n*O
}
```
Golden numbers for the test, `hall2-st` cut to its landing first (2.2) **[run]**:

| case | segments | length, tiles |
|---|---|---|
| floor 1, any q | 16 | 174.91 |
| floor 2, q 0..3 | 12 each | 110.88, 110.44, 113.77, 110.44 |
| part, q 0..3 | 5, 4, 4, 5 | 51.05, 44.83, 39.33, 51.83 |

One upright only: part, q0, at (8.33, 31.60), the west end of `26.48,31.60 → 8.33,31.60`.

### 2.9 Study Place's platform (`reception.js:40-72`)

Fill `rgba(22,23,26,.86)` over the room's rect. LED: x = r.i0 - .05, z from r.j0 + .05 to r.j0 + r.d - .11 - .07; strokes 9.6 px `rgba(255,226,170,.16)`, 3.6 px `rgba(255,236,196,.35)`, .9 px `rgba(255,250,236,.95)`.

### 2.10 Roofs (`roof.js`, `floor.js:555-576`)

Box: the room less .11 tiles on each side, from 0 to WALL_H = 1.6. Lid `#99a2b1`. Field `#6f7989` set in by `rim = min(.256, w/6, d/6)`. Seams across the shorter side at `u = a + len*k/n`, k = 1..n-1, `n = max(2, round(len / .992))` → Storage 15 (along z), Cleaning 8 (along x) **[calc]**. Each: dark `rgba(22,30,48,.3)` at u + .072, then light `rgba(255,255,255,.34)` at u, 1.92 px wide (.064 tiles). Field's edge `rgba(22,30,48,.35)`, .051 tiles.
Padlock (`shapes.js:580-690`), flat to the screen on the lid's middle, width `min(.26*min(w,d), 2.3)*30` px → 63.6 (Storage), 29.1 (Cleaning).

### 2.11 Floor 1 seen from floor 2 (`building.js`, new: `office/storeys.ts`)

`LOWER_PART = [5.1, 8.68, 24.99, 19.6]` m in floor 1's plan. x goes through `fitX` (5.1→5.1, 16.475→17.5, 24.99→25.55, straight between), then `UNDER = (-.65, -1.51)` m: it lies at x 4.45..24.9, y 7.17..18.09 m of floor 2's plan, `STOREY = 3.84` tiles down. The old clip to a column of the screen existed because the ground was flat paint; with a depth buffer the clip is this rectangle in plan.

### 2.12 Shadows on the floor, old

| what | shape | colour |
|---|---|---|
| person | round, .2687 tiles, sitting .2121; full to .6 of r at 55 %, 0 at the edge | rgb(30,40,70) .2 |
| hall sofa | its outline x 1.06, moved .06 along both axes | `rgba(12,8,4,.32)` |
| bean bag | quad under it | `rgba(0,0,0,.22)` |
| an editor's picture | round, `(L+D)*.2546` tiles | rgb(30,40,70) .16 |
| coded tables, chairs, cabinets | none | |

## 3. New architecture

### 3.1 The recipe

| part | how | draws |
|---|---|---|
| boards, tint, platform, coverings, mottles, seams, wall shade, sunlight, cast shadows | **one mesh per floor, one shader.** Quads are geometry; oak is a repeating texture; seams, shade and sun are computed in the shader | 1 per floor |
| rim | screen-wide lines in a shader, drawn first | 1 per floor |
| contact shadows, LED | quads with a soft-box shader | 1 per floor |
| roofs | quads and boxes in the merged furniture mesh of floor 1 | 0 |
| padlocks | one small canvas texture on 2 upright quads | 1 (floor 1) |
| rugs | textured quad, only if the user placed one | 0..1 |
| sky | clear colour | 0 |

Floor 1: 4 draws. Floor 2 with the part: 6. Quads: 79 on floor 1, 350 on floor 2 **[run]**, rugs and contacts apart.

**Nothing is painted once per floor on a canvas.** At zoom 5 and dpr 2 a tile is 335 device px long; a 4096 px picture of a floor 49 tiles wide has 83 per tile: four times too coarse. A tiled oak at 128 px per tile is as soft as the old one, no worse.

**All of it is mixed in sRGB inside the shader** and turned to linear at the very end. The old numbers (.11, .36, .86, .5, screen, saturation) are canvas alphas; mixed in linear light they give other colours.

### 3.2 `office/ground/` (pure, vitest)

```ts
export type Side = 0 | 1 | 2 | 3;                 // north j0 (0,-1), east i1 (1,0), south j1 (0,1), west i0 (-1,0)
export interface GroundQuad {
  rect: Rect;                                     // tiles
  y: number;                                      // tiles over the floor, see below
  oak: boolean;  base: Rgb;                       // plain colour, or what stands in while the oak loads
  tint: Rgb | null;  over: readonly [number, number, number, number] | null;   // platform: rgb, alpha
  seam: Rgb | null;  seamAt: Vec2;                // where the 0.6 m grid starts, tiles
  /** has the wall's shade on side k over all of this quad */
  shade: readonly [boolean, boolean, boolean, boolean];
  room: Rect;                                     // the shade's distances are measured from its sides
  sun: boolean;
}
export function groundQuads(floor: FloorPlan): GroundQuad[];               // surfaces.ts
export function wallRuns(r: Room): Record<Side, [number, number][]>;       // shade.ts, 2.5
export function coveringQuads(c: Covering): GroundQuad[];                  // coverings.ts, 2.4 without the seams
export function cutTo(quads: GroundQuad[], part: Rect, x: (x: number) => number): GroundQuad[];  // 2.11
export function rimSegments(...): RimSeg[];                                // rim.ts, 2.8
export function windowSpans(n: FloorNo): readonly [number, number, number][];   // windows.ts: a, b (tiles), panes
export interface Contact { at: Vec2; half: Vec2; turn: number; soft: number; alpha: number }
export function contacts(floor: FloorPlan): Contact[];                     // contact.ts
// config/light.ts
export interface HourLight { sun: number; tint: Rgb }                      // tint 255,255,255: none
export function lightAt(minute: number): HourLight;
```
**Cells.** A bare room is cut at x = i0+.9, i1-.9, at y = j0+.9, j1-.9 (only for sides with a run) and at every run's ends. Within a cell each side's shade is on or off, and the distance to a side is linear, so a plain vertex attribute carries it exactly.

**Heights** (tiles): bare room 0; nested room .002; covering .004; mottle .006; mat, recess .008; rug .010; contact, LED .012; way and ring .015. One step is .0013 world units; the depth buffer resolves .00002 (near 1, far 400, 24 bits) **[calc]**.

**Flags.** `sun` and `shade` are false on coverings (old look, see question 1). On Study Place `shade` is on and `over` lies above it.

### 3.3 `scene/ground/`

```tsx
<Ground floor={n} quads={quads} shadowReady={...} />   // Ground.tsx: geometry + material + receiveShadow, castShadow false
<Rim floor={n} part={boolean} both={boolean} />        // Rim.tsx
<Contacts list={contacts} led={led | null} />          // Contacts.tsx
<Padlocks at={...} />
export function makeGroundMaterial(floor: FloorNo, u: StoreyUniforms): ShaderMaterial;   // groundMaterial.ts
export function groundGeometry(quads: GroundQuad[]): BufferGeometry;
export const groundU = {                               // one object, shared by all the materials here
  uOak: { value: Texture }, uSun: { value: 0 }, uTint: { value: new Vector3(1,1,1) },   // uTint: Low only
  uBack: { value: new Vector4() },                     // the four sides' weights for the turn, 2.5
  uShadow: { value: .22 }, uCam: { value: 1 },         // uCam: camera px in one device px = 1/(zoom*dpr)
};
```
Memo keys: geometry on `floor.rooms` only (the editor changes items, not rooms: the ground mesh stays through a drag); contacts on `floor.items`; rugs on the flat items.

Attributes: `position` f32x3; `aBase` u8x4n (rgb, a: 1 oak); `aTint` u8x4n; `aOver` u8x4n; `aSeam` u8x4n (rgb, a: 1 has seams); `aGrid` f32x2 (metres from the seams' start); `aWall` f32x4 (distance/.9 to each side, 9 where no shade); `aSun` u8n.

Vertex: the chunks of three's `ShadowMaterial` in this order: `beginnormal_vertex, defaultnormal_vertex, begin_vertex, project_vertex, worldpos_vertex`, then `worldPosition.xyz += uShadowShift;` (06, trap 6), then `shadowmap_vertex`. Material: `lights: true`, uniforms = `UniformsUtils.merge([UniformsLib.lights, {}])`, then ours assigned by reference.

Fragment (sRGB throughout; written from 2.4-2.6, **not compiled yet**). `S0, S1, S2` = the three stops of 2.5, `LIGHT` = (238,244,255)/255:
```glsl
float cover(float x, float a, float b, float w) { return clamp((min(x+.5*w, b) - max(x-.5*w, a)) / w, 0., 1.); }  // as canvas smooths an edge
void main() {
  vec2 gw = fwidth(vGrid); float xw = fwidth(vPlan.x);            // before any if
  vec3 c = mix(vBase.rgb, texture2D(uOak, vPlan * .25).rgb, vBase.a);
  c = mix(c, vTint.rgb, vTint.a);
  if (vSeam.a > .5) { vec2 k = floor(vGrid/.6 + .5), g = vGrid - k*.6;   // the nearest seam
    float s = max(k.x >= 1. ? cover(g.x, 0., .012, gw.x) : 0., k.y >= 1. ? cover(g.y, 0., .012, gw.y) : 0.);
    c = mix(c, vSeam.rgb, s); }
  for (int i = 0; i < 4; i++) { float t = vWall[i]; if (t < 1. && uBack[i] > 0.) {
    vec4 s = t < .2 ? mix(S0, S1, t*5.) : mix(S1, S2, (t-.2)*1.25);
    c = mix(c, s.rgb, s.a * uBack[i] * vShadeIn); } }
  if (vSun > .5 && uSun > .02) { float t = (vPlan.y - .208) / 5.44, x = vPlan.x - 1.28*t;
    if (t > 0. && t < 1.) { float on = 0.;
      for (int i = 0; i < SPANS; i++) { vec3 w = uWin[i]; float f = x - w.x, p = (w.y-w.x)/w.z;
        if (f > 0. && f < w.y-w.x) on = cover(mod(f, p), .096, p-.096, xw); }
      float h = t*2., g = h < 1. ? mix(1.,.6,h) : mix(.6,0.,h-1.), l = h < 1. ? mix(.5,.24,h) : mix(.24,0.,h-1.);
      float a = on * uSun * vShadeIn;
      c = mix(c, vec3(dot(c, vec3(.3,.59,.11))), g*a);  c = mix(c, 1.-(1.-c)*(1.-LIGHT), l*a); } }
  c = mix(c, vOver.rgb, vOver.a);
  c *= 1. - uShadow * uShade * (1. - getShadowMask());
  gl_FragColor = sRGBTransferEOTF(vec4(c * uTint, 1.));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
```
`vShadeIn` = `uIntro < 0. ? 1. : clamp((uIntro - 720. - 420.*far) / 372., 0., 1.)`, far = distance from the floor's centre / distance of its furthest corner (`intro.js:91, 148`). When going down it is 1 inside the part already seen (`uStand`).

Oak texture: `NoColorSpace` (its numbers stay sRGB, mipmaps are averaged as the canvas did), `RepeatWrapping`, `flipY = false`, `anisotropy = 8` (4 on Low), mipmaps on. UV from floor 1's own plan x in the part too.

**Rim.** Attributes `aA`, `aB` (ends), `aCorner` (±1, ±1). Vertex: both ends to view space; the quad is the segment grown by 15/42.426 view units on all sides. Fragment: d = distance to the segment in camera px, then the five layers of 2.8 over the sky's colour, each with alpha x `cover(d, -h, h, uCam)`, h half its width; to linear, x `uTint`. Uprights are segments from y 0 to 3.84.
```ts
{ transparent: false, depthTest: false, depthWrite: false, blending: CustomBlending, blendEquation: MaxEquation }, renderOrder: -100
```
Drawn first onto the clear colour, then covered by whatever stands there. `transparent: false` keeps it in the opaque list, where custom blending still works (`WebGLState.js:765`); **max** makes pieces that meet or overlap join without a bright knot, as one canvas stroke did. Four sets (quarters) lie one after another in one buffer; `geometry.setDrawRange` picks the nearest quarter. Floor 1 has one set.
In "both" floor 2 takes a fifth set, made with `hidden` always false: the old one kept the gaps cut for the part below **(read from the code, not seen)**.

The brightest value is 1.0, below the bloom's threshold: the haze is painted, so it is the same on all levels and bloom must not add a second one.

**Contacts.** Quad = the box grown by `soft`; alpha = product of two smoothsteps across the edges. Colour black, `transparent`, `depthWrite: false`. Canvas alphas become linear ones by `1 - (1-a)^2.2`: .32 → .57, .22 → .42, .16 → .32, .12 → .25 **[calc]**. LED layers over the platform: .16 → .05, .35 → .15, .95 → .90 **[calc]**.
- all levels: sofas .32, bean bags .22, editor pictures .16;
- Low only (no shadow map): tables, cabinets, shelves .12, soft .15 tiles. Chairs none.
- people's round shadow belongs to the people area, same formula.

### 3.4 The hour's tint

- High, Medium: in the merged post pass, **after** tone mapping, in sRGB (an `Effect` with `inputColorSpace = outputColorSpace = SRGBColorSpace`): `c * tint`. This is the old multiply exactly, the sky included. In linear light it is up to 3 levels of 255 off in the dark **[calc]**.
- Low (no post): `uTint` of every material and the clear colour multiplied by it.
- One writer in `scene/`: every 3 s and on a change of `moment`, `lightAt` → `uSun`, `uTint`. `invalidate()` only if changed.

### 3.5 Shadow map: what the ground needs from the light area

- Direction from the north, a little west (the window patches slant east): horizontal part (.23, .97), and steep: 65° or more. At the patches' own 35° a wall would throw 3.4 m of shade.
- **Walls, glass, lids and roofs do not cast.** Their height changes with the turn, the map is taken once, and 2.5 already draws their shade. Casting: furniture up to about 1.2 m.
- Softness from `light.shadow.radius` with `PCFShadowMap` (read by its 5-tap disk, `shadowmap_pars_fragment.glsl.js:174`). `PCFSoftShadowMap` no longer exists in three 0.187 (it warns and falls back).
- Strength is `uShadow`. Start at .22 and set it by eye against the old picture: old furniture cast nothing.

## 4. Traps

Must not be ported
1. The whole ground canvas `#map-ground` repainted on any move, its cache key of 15 parts, `drawGround`'s swapping of `app.world`, `app.target`, the camera and the stretch, `moved()` paths by `DOMMatrix`, the kept ground pictures of `building.js:242-275`. All of it stood in for a camera.
2. Writing the floor's depth with a black mesh and a stencil for the part (`scene.js` floorMat). Real floors write depth.
3. The clip to a screen column (`ground.js:482-500`).
4. The building's own shadow (step 3 of 2.1). 10 % of a near-sky colour over the sky: invisible. Drop.
5. `floorsOf`, the light version's floor picture (`building.js:575-590`).

Easy to break
6. **NEUTRAL tone mapping ruins dark floors.** It subtracts up to .04 linear from everything: sky (22,35,59) → (1,24,53), oak (86,76,70) → (66,52,42), Ada Lovelace (69,70,74) → (41,43,49), platform (31,31,33) → (4,4,9) **[calc from three's source]**. ACES changes everything too. The curve must be the identity up to about .8 and bend only above it: a few lines in a custom effect.
7. A covering over shade and sun is behaviour, not an accident of order. Lit coverings are a new look (question 1).
8. `UniformsUtils.merge` clones textures and vectors: merge three's lights only, then assign the shared objects, or updates never arrive.
9. `fwidth` inside an `if` that differs between pixels is undefined: seams and panes get dotted edges on some cards.
10. Seams as geometry (12 mm = .6 px at zoom 1) crawl when zoomed out. In the shader they fade as on the canvas.
11. The seeded mottles depend on the exact number and order of `f()` calls, and on `x += .6` summed, not `k*.6`.
12. Coplanar quads flicker: keep the heights of 3.2; no `polygonOffset`.
13. The rim must be drawn before everything, with depth test off. As a normal glowing mesh, floor 2's edge would lie over the part below all along the void. It needs the clear colour in the target: no `scene.background` texture, no second clear.
14. Rim widths are camera px across the line on the screen, not tiles: they stay the same in all directions while turning.
15. The fold of the walls and the shade must use one weight (`uBack`), or the shade shows with no wall.
16. The intro's floor matrix (06, 3.4) squeezes along the screen. Put ground, rim, contacts under that one group; rugs under the second.
17. The part below needs no sunlight (its north edge is 5 m south of the patches) and no roofs (both closed rooms are outside it).
18. The way's dots and the ring under the feet lie on the ground in the main scene (05). Give them y .015, or they sink into coverings.

Performance
19. Per frame: `uBack` (4 numbers), `uCam`, one draw range. No arrays, no strings, no geometry. The old one built a Path2D for every one of the 503 rectangles shown, and a gradient per wall and pane, at each repaint.
20. The ground fills most of the screen: the span loop runs only within 3.6 m of the north wall, the shade loop only where `t < 1`. Define `SPANS` per floor (6, 2; the part 0).
21. Dispose geometry on a rebuild; keep the material (`releaseLater`), so its program is not compiled again.

## 5. Open questions

1. **Sun and shade on coverings.** The old map shows none, so by day David Blackwell, Grace Hopper and the kitchen have windows but no sun on the floor. *Recommend:* as the old at first; the flags of 3.2 make it a one-line change to show to the user.
2. **Shadows under tables and chairs** are new. *Recommend:* soft and weak (.22), compared side by side with the old site.
3. **Tone mapping.** *Recommend:* identity below .8 (trap 6). The post area must agree.
4. **Rim while turning.** The old one switches sets half way through a turn, a small jump: up to 3.3 tiles of line on floor 2, 12.5 on the part below. *Recommend:* the same.
5. **Rim of floor 2 in "both".** *Recommend:* whole.
6. **Kitchen tile texture.** *Recommend:* do not load.
7. **Night.** Should windows and the LED escape the tint? In the old map they do not. *Recommend:* as the old.
