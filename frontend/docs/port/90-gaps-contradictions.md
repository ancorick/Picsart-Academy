# 90. Where specs 01-17 contradict each other, and the one answer for each

Every spec was read against every other, and each point looked up in the old code. Paths: `X.js` = `frontend/v2/X.js`.
Marks: **[old]** read in the old code at the place given; **[run]** worked out by running the old modules in node; **[lib]** read in `new/node_modules`; **[deduced]** follows from those, nobody has seen it on a screen.
"Change: 04, 06" = the specs whose text no longer holds. Units: tile (t) = 1/1.6 m; wu = world unit = 1 t on the floor, `HS` = 0.6531972647 wu for a tile of height.

`90-gaps-user.md` was written at the same time and answers some of the same questions. **Where the two differ:** 1.1 (colours), 2.1 (light), 5.4 (the visitor's module); the reason stands there. Everywhere else they agree, or this file only goes further.

Needs the lead's or the owner's word: section 8.

---

## 1. Colour and the picture

### 1.1 Colours: not managed. `legacy linear flat` (07)
| 07 | 01, 02, 04, 06, 16 |
|---|---|
| `ColorManagement` off, output `LinearSRGB`, all numbers stay 0..255 | the shader mixes in sRGB, turns the result linear, ends with `colorspace_fragment` |

**Take 07.** With managed colours no single number for a half-transparent thing can be right on every level:
- [lib] `WebGLPrograms.js:217`: a program converts to sRGB only when it draws **to the canvas**. So on Low the GPU blends sRGB numbers, on High and Medium (composer's half-float buffer) it blends linear ones.
- The old map blends sRGB numbers everywhere. The same layer, sRGB / linear, of 255 **[run]**:

| layer | sRGB (old, and Low) | linear (High, Medium) |
|---|---|---|
| clear glass `#bfe6f3` a .38 (`glass.js:52-53`) over a dark thing (62,70,82) | 111, 131, 143 | 131, 157, 168 |
| the same over oak (206,170,128) | 200, 193, 172 | 200, 196, 183 |
| black .22 / .32 (bags, sofas) over 200 | 156 / 136 | 179 / 168 |
| frost a .76 (246) over 62 | 202 | 219 |

- 02's converted contact alphas (.32 → .57 ...) are right on High and wrong on Low; glass cannot be converted at all, as it depends on what is behind.
- Second gain: a program no longer depends on canvas or buffer, so Low ↔ High compiles only for the shadow map, and "load `Post` before the scene or build everything twice" (16 §3.6) is about bloom only.

What it takes:
- First lines of the page's entry, before any scene module: `ColorManagement.enabled = false` (07 trap 1). `<Canvas legacy linear flat>` sets the rest **[lib]** (fiber `events-*.esm.js:1738-1752`; `linear` also stops fiber from marking textures as sRGB, `:524`).
- Effects: bloom, vignette, tone mapping convert nothing. Do not add `BrightnessContrast` or `LUT3D`: they convert (`postprocessing/build/index.js:4455, 8054, 15481`). No SMAA: MSAA 4 in the composer.
- **01 §3.4**: no `pow`. `vColor = vec4(c / (0.55 + 0.55*max(dot(nw, uSunDir), 0.)), color.a)`, c the old shaded sRGB colour clamped to 1; both lights 0.55·π = **1.7279**, their colour = the tint. 0.8432, 2.7229, .2684, .8667 are void. Grain: `rgb *= 1+g`, or `rgb += g*(1-rgb)` for g > 0.
- **02 §3.3**: last lines `gl_FragColor = vec4(c*uTint, 1.)`, no includes; rim the same; contacts and LED keep the canvas alphas .32 .22 .16 .12 and .16 .35 .95.
- **04 §3.5**: `gl_FragColor = vec4(o.rgb*uTint, o.a)`; `toLinear`/`toSrgb` stay only inside the clothes' maths (`dress.js:180-255` adds light in linear). Spots .2.
- **06**: "converted to linear" goes. **16 §3.6**: own shaders of the main scene do *not* end with tonemapping / colorspace fragments. All textures `NoColorSpace`.
- Early test: one glass wall and one sofa, Low beside High: the same to 1 of 255.

`90-gaps-user.md` 2.1 takes the managed way because five specs' formulas stand on it; the lines above are all that changes in them. Change: 01, 02, 04, 06, 16.

### 1.2 The hour's tint: one multiply per material, no effect
02 §3.4 puts it on High/Medium as an effect **and** 01, 04, 07 multiply in the materials: night (190,200,236) would become (142,157,218). **[old]** Tinted: the ground canvas with its sky (`gl/ground.js:598-604`), solids and lines (`gl/scene.js:305, 471, 544, 793`), people (`gl/people.js:253, 385`), lit screens (`:449`), **bubbles and writing cards** (`gl/scenes.js:53`). Not tinted: plates, names, dimming (drawn after it, `building.js:217-225`) and snow (own canvas, `snow.js:35-38`).
Take: `SHARED.uTint` (vec3, bytes/255) in every unlit material of the scene, the same colour on both lights, and `scene.background = sky * tint`. One writer, every 3 s and when `moment` changes (`building.js:235-241`). Overlay and snow leave it out. Change: 02 (no effect; not "Low only"), 06 (talk, writing and steam **are** tinted; only snow is not).

### 1.3 Tone mapping, vignette, bloom
| | said | take |
|---|---|---|
| curve | none (01), identity < .8 (02), Neutral or none (04, 06), LINEAR (07), HueClip > 1 (16) | `ToneMappingMode.LINEAR` (a clamp), or 16's `HueClip`, which is the same up to 1. Never ACES, AGX, NEUTRAL: NEUTRAL makes white 222 (07) |
| vignette | .25 (07), 0 (16) | 0, the old map has none |
| bloom | .6 (07), .62 (16), threshold ≥ 1 (01, 02, 04) | threshold **1.05**, smoothing .18, intensity .6, radius .66, 6 levels, Medium half size and 5 |
| over 1 | rim, screens, lamps (07), screens x1.3 (01) | **only** the reception's sign and LED line. Rim ≤ 1 (its haze is painted, 02), laptop screens ≤ 1 (06 trap 13), snow, paper, people ≤ 1 |

Change: 01 (screens' gain 1), 02, 04, 06, 07.

---

## 2. Light and shadow

### 2.1 The light stands still in the world; the old shades come from the vertex colour
| 07, 09 | 01, 02, 08, 16 |
|---|---|
| turns with the camera, map taken in every frame of a turn | fixed, map taken once |

**[old]** `gl/scene.js:278-305`: shades follow the camera's axes. The old map has **no cast shadows** except painted ones, and its sunlight patches are fixed to the world: 3.4 m long, moved +0.8 m in x (`gl/ground.js:338-357`), so the sun stands a little west of north.
Take: fixed. It is the decision already made ("a shadow map taken once"); a map per frame of a turn draws up to 404k triangles against a budget of 300k (17 Q5); a turning light would throw shadows against the patches. Shades still are the old ones at every turn, since 01's correction divides by what Lambert multiplies with.
```
toLight = normalize(-.229*cot 65°, 1, -.973*cot 65°) = (-0.0968, 0.9064, -0.4112)      world, elevation 65°
```
01's (0.3061, .8398, -.4484) has the wrong sign in x: its shadows would fall west, the patches east. Keep the direction in **one** uniform `SHARED.uSunDir` used by the light and by the correction: then "turning light" is one line if the owner wants to see it. A 0.75 m table throws 0.37 t.
Note for the lead: with only the ground receiving, Lambert plus the correction gives exactly the unlit shaded colour. A `MeshBasicMaterial` with the same patch looks the same and is cheaper; Lambert is needed only once solids shall receive shadows. Change: 01 (direction), 07 §3.7, 09 trap 7.

### 2.2 What casts, what receives, how strong
- **Casts:** the merged furniture (`still`), people do not. **Not:** walls, linings, hung things, glass, lids, roofs, lines, leaves (02, 09, 10). 01 lets walls cast as 1 m boxes, 07 all solids: both change. Reason: walls' tops change with the turn (`gl/scene.js:143-159`), the map does not; without them it is right at every turn.
- **Receives:** the ground only, in 02's shader by `getShadowMask()`.
- **Strength.** The same words mean three different floors: 01's intensity .3 darkens to **.89**, 07's .3 to **.865**, 02's uShadow .22 to **.78** (sRGB factor, **[run]**). Take 02's: `uShadow = .22`, and `light.shadow.intensity` stays **1** (`getShadow` mixes it in already **[lib]**, both together would weaken it twice). To be judged beside the old picture.
- **Painted shades:** walls' shade, rim, people's blots: always. Sofas .32 and bean bags .22: only where there is no map (Low), else double. 02's extra .12 under tables on Low: no, the old map has none (`90-gaps-user.md` 2.6 says the same).
- **Ramp of the intro:** per storey, `uShade` in the ground's shader (02, 06), not `light.shadow.intensity` (07): one light serves both storeys.

### 2.3 Floor 2 pushed aside while the map is taken
06: +60 in x, uniform `uShadowShift`; 07: `uAside = (0, -(STOREY+gapNow)*HS, 36)`; 16: +36 in z or one floor a time. Take **07's**, name `uAside` (vec3, wu, zero for floor 1); light box at most 83 x 70 wu, 49 map points a tile at 4096 (07 [run]).

### 2.4 When the map is taken
Both floors built; mode one / two / both changed (the part is stretched in "two" only, 3.4); editor's drop; quality; context restored; and once more right after the very first one (16 §3.5). Never for a turn, the gap, people, the intro.
**Trap no spec has:** 07 §3.5 gives the depth material the whole vertex chunk, pop included. On a floor change the map is taken while `uIntro` is 0, when every thing is still a point: the floor would have no shadows. The depth material gets the `place` part only (stretch, `uAside`), never pop, hop, sway. `shadowSide = FrontSide`, since boxes have no bottoms (07, 09).

---

## 3. The scene's tree and the two storeys

### 3.1 Frame, groups, units
- World = floor 1's plan: x = i, z = j. **Floor 2's origin (1.04, 3.84 + gap, 2.416) t** (06, 07). 03 §2.2's group relative to the shown floor changes.
- One root group `scale (1, HS, 1)` holds the building. **People, blots, rings, talk, steam, snow stand outside it** and are given wu: `y = h*HS` (04, 06). 07 §3.1 puts them inside: changes. All use 07's `placeOf(n, i, j, h, mode, gap, out)` in tiles, then multiply y.
- **Inside the building's vertex shader everything is tiles, before the scale.** 06's chunk is written in wu; its numbers there become: wave hop **.448** (not .2926), sway **.566** (not .866), pivots, rim and foot in tiles. For people, outside the group, .2926 and .6271 (tap) stay.
- `HEIGHT_SCALE` lives in `office/storeys.ts`; 03's `view/camera/projection.ts` and 06's `YK` re-export it.
- `frustumCulled = false` on building and people (07 trap 9).

### 3.2 The part under floor 2: index ranges, one mesh
01 builds the lower part a second time (`view: "lower"`), 02 cuts its quads anew, 07 sorts the index as `[A outside and mainOnly | B in the part | C lowerOnly]`. Take 07 for solids, lines, glass and ground (one / both: 0..A+B; two: A..A+B+C). 472 things are in, none crosses the edge (07 [run]). Only the rim has a set of its own for the part.

### 3.3 The stairs: keep both flights
09 trap 8: "one staircase, draw it once, as floor 1's". **[old]** `floor.js:1351-1357`, `pictures.js:388-448`; **[run]**, metres:

| | pieces | where | mode |
|---|---|---|---|
| floor 1's own (`mainOnly`) | 13 | x 16.445..17.695, y 12.23..16.372, z 0..3.4 | one, both |
| `flightUp` (`lowerOnly`) | 13 | lands at x 16.817..17.973 of floor 2 | two |
| floor 2's top | 4 | x 16.82..17.92, y 10.74..12.507, z 0..1 | two, both |

Drawn once, the own flight (stretched: x 16.817..18.003) would stand 1 m through floor 2's floor, in one place with floor 2's own glass; take those four away and floor 2 has a bare hole when the floors are apart. The two flights differ in height and length, cost 26 pieces and, with 3.2, no draw call. Two rules:
- `flightUp` is cut on the CPU at z = STOREY with the cutter of `pictures.js:407-429`, and faces lying wholly at ≥ STOREY - .001 are dropped: floor 2 draws that tread itself.
- The old WebGL map draws both flights of floor 1 at once (nobody in `gl/scene.js` asks `mainOnly`; `view.js:71`, `gl/drawn.js:219`, `gl/ground.js:399` do). With real depth they flicker: the ranges of 3.2.

### 3.4 The stretch works on every vertex
06 §3.4: "things keep their size, the pivot moves". **[old]** `gl/scene.js:89-96, 307`: `place(p)` for each vertex. The comment in `building.js:39` is true for flat pictures only. Take 07: x ≤ 26.36: `8.16 + (x-8.16)*1.0901099`, else `28.0 + (x-26.36)*0.9453905`; the GLSL constants printed from `storeys.ts`. Only in "two". Change: 06, 01 ("a group moved down").

### 3.5 `uTop`: walls only
07 clamps every vertex with `min(p.y, STOREY + gap - .04)`. A handrail between 3.84 and 5.36 t would become a flat dark strip under the floor. Clamp only vertices of the wall rule (mode 1). The own flight then stands through floor 2's floor while the gap is under 1.52 t, about 0.16 s at the start of "both", under the fading old frame **[deduced]**; if it is seen, `discard` above `uTop` in floor 1's material.

### 3.6 The floor's box, fit and gap: walls included
The box is all rooms with w, d > 0 **and all wall boxes**, at heights 0 and BACK_H (`gl/gl.js:393-438`). **[run]**, camera px, HUD 76:

| | box | fit at 1600x900 | 1440x900 | 1920x1080 |
|---|---|---|---|---|
| floor 1, turns 0 and 2 | 2427.6 x 1168.9 | .634 | .568 | .766 |
| floor 1, turns 1 and 3 | 2153.4 x 1306.0 | .593 | .593 | .730 |
| floor 2, turns 0 and 2 | 2355.2 x 1049.8 | .654 | .586 | .790 |
| floor 2, turns 1 and 3 | 1915.3 x 1269.8 | .610 | .610 | .751 |

05's "2414x1299 / 2342x1263" (one turn's width with the other's height) and 06's .638 .596 .658 .613 (corners of rooms only) are wrong. The gap with both floors uses the same boxes (`building.js:109, 136-151`): 43.14 / 50.80 / 43.79 / 51.01 t at the four quarters (03, 07), not 06's 1029 / 1213 / 1044 / 1218 px. One function `floorHull(model)` for 03, 05, 06, 07.

### 3.7 Frustum and labels: the drawing buffer
03 trap 13 takes `useThree(s => s.size)`; 16's `PixelFit` makes the canvas `buffer/dpr` wide. At 125 % the two differ by up to a pixel and plates would swim. Take `W = canvas.width/dpr`, `H = canvas.height/dpr` for the camera, its model, labels, picking and `screen` (6.3).

---

## 4. Geometry: one builder, one set of names

### 4.1 Four proposals, one line of making
01 `Solid` + `office/solids` + `scene/solids/build.ts`; 08 `office/models/kit.ts` + `scene/geom/compile.ts`; 09 `office/build/*`; 10 `FloorModel` + `things`; 07 `FloorPart`.
```
office/models/<room>.ts  (m: ModelBuilder) => void       metres, the numbers of the old files
  -> office/floor.ts     buildFloor(n, items?): FloorModel    (10 §3.2; the only floor type)
  -> office/geom/compile.ts  compile(model): FloorBuffers     typed arrays, TILES, no three.js, tested in vitest
  -> scene/solids/*      BufferGeometries, materials
```
- **Base: 08's `ModelBuilder`.** Its Appendix A (all rooms of that half) is written in it. Added from 09: `object(o?: {hop?, pivot?})`, `wall(side, face): WallFrame` (`at`, `lining`, `art`, `window`), `extrude`, `face`, `roundedBox`, `leaf`, `glow`, and `laptop(x, y, z, lid, o?: {always?})`.
- One name for one thing: `end({wall, seat})` closes a piece (08); `object()` starts one (09) = `end()` and a new pivot. `grid` (08) = `surface` (09): keep `surface`. `lathe` (08) covers `cylinder` (09). `decal`, `onWall`, `whole`, `M` arguments go.
- `FloorPlan` in 02, 05, 11, 17 = `FloorModel`. 01's `Solid` union is what `compile` reads: 10's `things`. `config/pieces.ts` keeps robots and floor textures only.
- Seeded numbers: one `office/seeded.ts` (LCG 16807); the order of calls is data (08, 09).

### 4.2 Units and argument orders
Metres go into `models/`; everything from `FloorModel` on is tiles. No model returns metres (WS2, WS2E, WS2W, CEO, ENTRANCE do today).

| | order |
|---|---|
| `box`, `lining`, `block` | x0, **x1**, y0, **y1**, (z0, z1) as the old `B` |
| `flat`, `Rect` | x0, **y0**, x1, **y1** |
| `Box6` | x0, y0, x1, y1, z0, z1 |
| `Footprint` | x0, x1, y0, y1, z0, z1 |
| points | plan (x, y, height); world (x, height, y); normals (nx, up, ny) |

All are plain numbers, so a mix-up compiles: one test per helper with x ≠ y.

### 4.3 Sides
02: 0 n, 1 e, 2 s, 3 w; 08: letters by outward normal; 09: w, e, n, s = 0..3; 10: i0 i1 j0 j1. Take **`Side = "n"|"e"|"s"|"w"`, the outward normal: n (0,-1), e (1,0), s (0,1), w (-1,0)**, as a number 0..3 in that order. `i0/i1/j0/j1` only in `Door.side` of the plan's data. A door's width is **half** its width (`walls.js:33`, `gl/ground.js:310`): `Door.half` (10); 02 and 11 (`w`) change.

### 4.4 Heights that follow the turn: one rule per vertex
08 `uTop[5]`, 09 `uWallTop[4]`, 01 and 07 `rise(n)` in the shader, 10 `aRise/aMode/aBelow/aTop`. Take `rise()` in GLSL from the vertex's own normals; no arrays from the CPU: corners and raised walls need two normals and a code (`gl/scene.js:155-184`).
```
rise(n) = 1.6 + 2.24*s(clamp(-dot(n, uTurnV)/.7, 0, 1))    frontness(f) = s(clamp((dot(f, uTurnV)+.3)/.6, 0, 1))    s(k) = k*k*(3-2k)
uTurnV = (VC+VS, VC-VS)
```
**Hung things are cut, not hidden.** 01 mode 4 and 07 drop a thing whose top is over the wall. That was right only because the rooms cut their pictures into bands of 0-1, 1-1.35, 1.35-1.7, 1.7-2.05, 2.05-2.38 m, a thing each (`proxima.js:35-40`, `decal.js:6, 122`). Without the bands (08, 09) whole pictures would vanish at a low wall. So: `top = max(rise(n), rise(n2)); if (foot >= top-.006) collapse; else y = min(y, top)` (t). What has a texture (reception's sign) discards by fragment. A lintel with `z0 >= z1` collapses (10).
06's helpers `rise(px)` and `side(px)` (camera px → wu) share the name: call them `upWu`, `acrossWu`.

### 4.5 Vertex attributes of the merged meshes
| name | type | what | instead of |
|---|---|---|---|
| `position` | f32x3 | t, walls' tops at 1.6, folding parts at full height | |
| `normal` | i8x4 n | old normal, y up | |
| `color` | u8x4 n | sRGB bytes, unshaded, alpha | |
| `aLook` | u8x4 | shade model of 01 §2.3; puff or add; surface (0 plain, 1 grain, 2 marble); role (0 foot, 1 top, screen, letter) | 01 `look`, 07 `aLit`, 09 `aLook` |
| `aThing` | u16 as float | the thing's number in `uThings`; 0 = never moves | 01, 08 `sid` |
| `aWallN` | i8x4 | n.x, n.z, n2.x, n2.z, or facing | 01 `rule`, 08/10 `aRise`, 09 `aWall` |
| `aRule` | u8x4 | mode 0 none, 1 wall, 2 fold, 3 roof, 4 cut, 5 pane; pane part; raise 0/1/2 | 01 `rule2`, 10 `aMode/aBelow` |
| `aZ` | f32x2 | foot and top, t | 01 `zz`, 09 `aFoot` |

`still` has no `aWallN`, `aRule`, `aZ`.

### 4.6 What moves on the GPU
01's `uMotion` (written every frame) against 06's `uThings` + `uLive` (written when something **starts**). Take 06. `uLive.b/a` stay free: dimming is 05's sheet, not a per-thing colour.

### 4.7 Merged or instanced, art, lines, glass
| what | said | take |
|---|---|---|
| chairs | merged (01), instanced (08, 09, 10) | **merged** into `still`: 157 + 165 chairs, at most 14k + 19k triangles **[run]**, never move alone, and hop and pop by `uThings` with the rest. No second set of materials |
| laptops | instanced (all) | instanced, one mesh |
| pictures on walls | atlas (09), quads (08) | quads of one colour a cell, merged in `hung`: they are cut as anything else (4.4). No atlas. Only the sign is a texture |
| line round tops | instanced px lines (01), rim quads .006 m (08), polygonOffset (07), none on walls (10 Q4) | 01's: **[old]** strips `aEnd.w` CSS px + `aRoles.w` camera px at zoom 1, .02 nearer than their face (`gl/scene.js:480-547`). The walls' tops keep theirs, `rgba(80,90,110,.35)` (`shapes.js:294`, `gl/scene.js:1026`), with the neighbour rules (`shapes.js:67-108`, `aNb`); 10's "drop linkWalls, joins" holds for faces, not for these lines |
| glass | cells with one blended colour (08), index order per quarter (01), one mesh (10) | both of 08 and 01: cells, `a = 1-(1-ag)(1-ab)`, and four sorted index lists. The old map cuts the glass into cells between the frame's members and does not draw a cell where the frame shows through it (`gl/scene.js:1183-1338`): with opaque members drawn first, depth does that by itself |
| grain | tile 2.263 t (01), 1 m (08) | 2.263 t = 96 px at zoom 1 |
| padlock's canvas | 512 (01, 09), 256 (10) | 512 |

### 4.8 Facts given twice, wrong once [run]
| fact | right | wrong |
|---|---|---|
| laptops | **178 / 130** (65 + 5 on plan tables, 113 + 125 of the rooms' models) | 09's "238 places" leaves out the tables' |
| kettle's steam | (30.295, 4.95, 1.15) m, seed 1; press (30.275, 3.96, 1.09), seed 2 (`kitchen.js:266-276`) | 01's (30.2, 4.87 / 3.88) |
| padlocks | (2.55, 14.849) and (27.844, 7.76) m, on the lid's middle, height 1.0 m (`floor.js:1551-1556`) | 01's (2.52, 14.82), (27.81, 7.73) |
| seats / spots | 89 / 170 and 81 / 91 after the build | 17's 91 / 130 and 81 / 97 are the bare plan |
| colours of clothes | **23** (`wear.js:87-111`) | 04's 25 |
| the bouquet | does not exist: `makeVase` has no caller | 06 ports it |

### 4.9 Heights over the floor, one table (t)
bare room 0 · nested room .002 · covering .004 · mottle .006 · mat, recess .008 · rug .010 · contact shade, LED .012 · **person's blot .014** · **way and ring .020**. Blots at 04's .01 would lie in a rug's plane; 02's ring .015 and 05's .02: .02. On the lecture steps add `heightAt(i, j)`. Rooms' floor patches (08 rule 7) belong to the ground (02), not to the solids.

### 4.10 Draw order
| renderOrder | mesh | depth |
|---|---|---|
| -100 | rim, `MaxEquation`, in the opaque list (02; not 07's 7) | no test, no write |
| 0 | ground | yes |
| 1 | still, walls, hung, laptops, leaves | yes |
| 2 | edge lines; contacts, LED | test |
| 3 | way and ring | test |
| 4 | people's blots | test |
| 5, 6 | people: colour, then depth only | 5 test, 6 write |
| 7 | sign, lamps, talk, writing, steam, padlocks | test |
| 8, 9 | glass, glass lines | test |
| 10 | snow (after glass, 06 trap 14) | test |

Overlay scene (05): 0 mask, 1 holes, 2 dimming, 3 room's line, 4 way at .45, 5 labels, 6 editor's marks. The kept frame is drawn by `FrameKeeper` after the overlay (06, 07, 16), not as the overlay's order 7 (05).
People: 04's three calls (blots, colour, depth), not alpha test (07): soft edges are in the pictures. Their depth is 04's `dL/dR` and `SeatFace`; the other three rules for seats (01 trap 13, 08 .25 m, 09 .35 m) go. 04's .2779 wu and 07's .321 are the same shift, across the floor and along the ray. Bubbles stand `max(dL, dR) + .02` towards the camera, not a flat .3 (06): a seated person's card may be moved further.

---

## 5. People and the sim

### 5.1 What 11 gives against what 04, 05, 06, 13, 17 read
The interface of 11 §3.4 stays, with these **additions** (each is read by somebody and missing there):

| field | who needs it | rule |
|---|---|---|
| `room: string` (room's id, written after each move) | tip, plate, logs, room's card: `rb.room` in `names.js:39`, `focus.js:394`, `input.js:130`, `logs.js:129` | 05's `doing()`, 13's `insideOf`, `whoOf`. The room of 11 §2.6, kept instead of asked again |
| `readonly born: FloorNo` | keys, looks | `of` changes on the stairs, so `"floor/id"` (17) and `lookOf(floor + "/" + id)` (`wear.js:183-301`) need the floor they began on. Key outside the sim: `` `${born}/${id}` ``, `"me"` for the visitor; inside: `uid` |
| `bench: number` (index in `FloorModel.benches`, -1) | 04's `placeSeated` while sliding | written by `walk.ts` (was `rb.scoot`, `paint.js:278`) |
| `pathRev: number` | 05's `trailDots` | the way is written into the same `Float64Array`, so "the path object changed" (05 §3.6) never comes true. Signature: `trailDots(path: Float64Array, n: number, from: number, ...)`, pairs i, j |

Fields 04, 05, 06, 13 name that are gone, and what to read:

| old | now |
|---|---|
| `rb.i, j, z, s` | `bodyAt(p, clock.alpha, out)`, once a frame for everybody, see 5.2 |
| `out` | `now.pose === POSE.out` |
| `cup`, `sitAt.sofa`, `scoot` | `pose` cup, sofa, slide (`slide` is drawn as sit) |
| `rb.flip/back`, `place.front`, `place.stay` | nothing: `way` is already turned by the sim |
| `onFlight` | `now.floor === 0`; upper half: `s > .5` |
| `ghost`, `ghostOf`, `Flyer`, `World`, `abroad` (13) | one person (11 §3.5); `sim.flyers: readonly Person[]`; `sim.floors[n]: SimFloor` |
| `lesson.present`, Sets of `lessons()` (13) | `live: ReadonlyMap<string, LessonOn>`, arrays |
| `b` of a bench (04, 11) | `benches[k].rect` (10) |
| `x, y` of a place (08), `face` (09) | `i, j, flip, back` (10); the builder converts once |

Everybody reads `out` and `gone` differently from `absent` (05 trap 7): the floor's plate counts without all three (`both.js:166-171`), names and cards without `out` and `gone`.

### 5.2 Gait: the sim walks, the scene only picks the picture
04 §3.3 works `way`, `gone`, `on` out from drawn positions each frame, as `masterwalk.js:58-117` did; 11 §3.4 makes them in the 100 ms step. Take **11**: it cannot differ between a visible and a hidden person, and `give()` (17) can set it. The numbers are the same: setting off at `STRIDE/4`, STRIDE 0.59275 t, turning by `1-exp(-d/.16)` (the exponent makes it independent of the step's length), standing at 45° a 70 ms.
Left in the scene, by `uid`: `side: Int8Array` and `sideAt: Float64Array` only. Side: hysteresis .72 of 45°; walking at once, standing one side a 70 ms; seated always one of the four slanting ones. Walk picture: `floor(gone/STRIDE*8 + .5) % 8`, `gone` is not wrapped.
`FrameDriver` samples all bodies into arrays once (03 step 3). Camera's tracking, people, names, way, picking read those, never `now`.

### 5.3 Laptops in use
Who lights them: 06 "the people area says", 10 "the sim fills a Uint8Array", 07 `aLit`. Take: `FloorModel.places[k].laptops` (10: at build, the old rule |d| < .95 t and dot > .1, `gl/gl.js:204-226`); the **scene** goes over the people when somebody sat down or got up, and writes the instances. The sim has no laptops.
Glow: **[old]** only the 65 + 5 laptops of plan tables have `parts` with a screen (`life.js:80-86`, `gl/people.js:465-468`); models' 113 + 125 are lit but do not breathe. All breathing is a small deliberate change (06 thinks it is so today).

### 5.4 The visitor and the floor made anew
- `sim.putMe / dressMe / removeMe / me()` (11, 13), storage in `view/profile.ts`. 14's `sim/visitor.ts` does the same under other names; the sim already owns `people` and the door. (`90-gaps-user.md` takes 14; either works, but two exist in the specs: take the one that 11, the owner of the sim, has written.)
- `sim.setFloor(model)`, not `remake` (10, 14). One function in `view/session.ts`: `remakeFloor(n, items)` = `buildFloor` → `sim.setFloor` → `floorRev[n]++`.
- Events: `sim.onEvent(fn(floor, e))`; 13's `onLife` is this.
- The stepping: inside `FrameDriver`; `app/` gives it the clock (`sim/clock.ts`) as a prop. No `app/SimDriver` (11 §3.7) with a frame callback of its own.

### 5.5 `COLORS`, looks, saving
`partsOf` etc. as copied. A changed look: `dressMe` makes a **new** `wear` array, the scene writes one outfit row and asks for the sheets (04). 14 trap 13 ("a new atlas entry of 88 frames") belongs to the old way: drop. `robotPicture` cache: 24 (04), not 40 (14): each tile keeps what is drawn on its own canvas.

### 5.6 Addresses of the pictures
`SITE_ROOT + "piecesV2/..." + STAMP` (15: `config/backend.ts`, `config/stamp.ts`) for the map and the wardrobe. `piecesV2` is served as immutable for a year; without the stamp a changed picture never arrives (12 trap 16, 15 trap 5).

---

## 6. Camera, input, frame

### 6.1 Gestures are ours; MapControls stays off
03 measured it: MapControls' drag loses half the way up the screen, its wheel steps are the same for 4 and 400, no rubber edge, no quarters. 14 §3.4 and trap 6 write the editor **around** a working MapControls (capture listeners, `RIGHT: PAN`). Take 03: `attachGestures(el, model, act)`; the editor is its hook, `act.editor.down(p): boolean`, asked first with button 0, no Shift, no other pointer down (`input.js:233`). No second set of listeners. Change: 14 §3.4 (EditorPointer). Needs the lead's yes.

### 6.2 Picking: one file, `scene/input/pick.ts`
`personAt`, `plateAt`, `floorAt`, `groundUnder`, `itemAt`. 04's `scene/people/pick.ts` and 05's export fold into it. Order: open card, plates (last drawn first), people, floor.
Editor's item: 03 keeps the old rule, the greatest `(flat ? 0 : 1000) + nearness(middle)` (`admin.js:52-80`); 14 takes where the ray enters the box. Take **14**: with a depth buffer the box entered first is what is seen; the old rule picks a long wall whose middle is nearer although a chair stands before its end. Flat ones only when nothing standing is hit; the box grown by .05 t, heights as in 03 §3.3. `pickItem(ray, objects)` in `office/items.ts`, called by `itemAt`.

### 6.3 One object for "where the picture is now"
`view/frame.ts` (05), `view/pose.ts` (12), `view/stage.ts` (13), `view/screen.ts` (03) → **`view/screen.ts`**, plain and mutable, written by `FrameDriver` after the pose is set:
```ts
export const screen: { x: number; y: number; z: number; a: number; aTo: number;    // the camera, old camera space
  W: number; H: number; dpr: number; hud: number;                                  // CSS px (3.7); hud = max(76, covered)
  floor: FloorNo; both: boolean; gap: number; bb: Float64Array; version: number }; // bb: 3.6's box now; version: +1 on any change
export function project(i: number, j: number, h: number, floor: FloorNo, out: V2): boolean;   // tiles -> CSS px; false: not drawn now
export function groundUnder(sx: number, sy: number, out: V2): boolean;                         // h = 0, the shown floor
export function onFrame(fn: (now: number, dt: number) => void): () => void;                    // after the labels, same frame
export const panelRect: { on: boolean; left: number; top: number; right: number; bottom: number };  // the lessons' panel, written by ui/
export const tipAt: { x: number; y: number };
```
05's `cardSlots` stay in `view/cards.ts`. 13's `session.nowBox` = `panelRect`.

### 6.4 One frame
| priority | what |
|---|---|
| -200 | `DebugProbe`, only with `?perf` or `?test` (16) |
| -100 | `FrameDriver`: camera moves → editor's drop → sim's steps, people sampled → both floors' gap → `setTurn` → `settle` → focus → intro and wave clocks → pose → uniforms → `screen` |
| -20 | `Lights`: only if the map was asked for |
| -10 | people, blots, small scenes |
| -5 | labels, focus, card slots, `onFrame` |
| 1 | the picture: `Post` or a plain `gl.render` |
| 2 | overlay, `FrameKeeper` |

05's -30 / -20 / -10 for sim, camera, people change. No other positive priority: one is enough to stop fiber's own render **[lib]**. 16's guard belongs to 2: draw only if `gl.info.render.frame` has grown since the last time, else a frame without `Post` shows plates on nothing.

### 6.5 Uniforms: one file, `scene/shared.ts`
01's `uCam` is a vec2, 02's `uCam` a float; 10 `uView`, 07 `uTurn`; three files want to own "the shared ones". Names:

| `SHARED` | type | value |
|---|---|---|
| `uTurn` | vec2 | (VC, VS) = (cos a, sin a) |
| `uTurnV` | vec2 | (VC+VS, VC-VS): towards the camera on the plan, length √2 (01 `uCam`, 10 `uView`) |
| `uRight` | vec3 | (VC-VS, 0, -(VC+VS))/√2 (checked against `projection.js` at 4 turns **[run]**) |
| `uPx` | float | wu across for one CSS px: 1/(42.4264·z) |
| `uCamPx` | float | camera px in one device px: 1/(z·dpr) (02 `uCam`) |
| `uTime`, `uCalm`, `uSway` | float | seconds, stopped while hidden; reduced motion; 0 on Low |
| `uTint`, `uSun`, `uSunDir` | vec3, float, vec3 | 1.2, the patches' strength, 2.1 |

| per storey | |
|---|---|
| `uFit`, `uTop`, `uAside`, `uLower` | 07; `uLower` = the raised walls of the part (01), equal to `uFit`: one uniform is enough, `uFit` |
| `uIntro`, `uStand`, `uShade`, `uThings`, `uLive` | 06 |

06's `scene/effects/clock.ts`, 07's `scene/frame/place.ts` (its table), 16's `sceneTime.ts`, 02's `groundU` (but `uOak`, `uBack`, `uShadow`) merge into it.

---

## 7. Page, store, commands, files

### 7.1 `id="map"`: fiber's wrapper
03, 07, 13, 17: the wrapper; 12, 16: the canvas (`gl.domElement.id = "map"`, 12 with a new `.map-root`). **[old]** `style.css:18-30` gives `#map` the place, the grab cursor and `touch-action`, `.drag` is put on it, `viewers.js:210` asks `e.target.id === "map"`. Take: `<Canvas id="map" style={{position: "fixed", inset: 0}} role="img" aria-label="…">`, the canvas `#map-gl`, `aria-hidden`; `closest("#map")` instead of `target.id`; tools use `#map canvas`. `role` is needed: a label on a bare `div` is not read out. No `.map-root`.

### 7.2 Store
| field | from | instead of |
|---|---|---|
| `floor`, `both`, `moment`, `schedule`, `says`, `covered`, `tip` | draft | tip's x, y are `tipAt` |
| `panel: "time"\|"logs"\|"admin"\|"settings"\|"more"\|null` | 12 | 13's without "more", 14's and the draft's `admin: boolean` (= `panel === "admin"`) |
| `lessons`, `search`, `wardrobe`: boolean | 12 | 13's `nowOpen`, `searchOpen` |
| `boot: "on"\|"fading"\|"gone"` | 12 | `ready` |
| `nogl: "none"\|"lost"\|null` | 12 | |
| `qualityMode`, `qualityAsked`, `quality` | 12 | |
| `openRoom`, `focusRoom`: string\|null, `cards: readonly string[]` | 05 | |
| `minute`, `numbers`, `viewers`, `profile` | 13 | `minute` replaces `lessonsAt` |
| `floorRev: Record<FloorNo, number>` | 14 | |

`selected`, `ghost`, `dragging` go to `view/editor.ts` (14). Nothing that changes every frame.

### 7.3 Commands
```ts
setFloor(n: FloorNo): void;            leaveBoth(n?: FloorNo): void;      // not the same thing: 90-gaps-user.md 1.1
showBoth(on?: boolean): void;          endBoth(): void;                   // at once, without a way back
turn(k: -1 | 1): void;                 zoom(by: number): void;   fit(): void;   letGo(): void;
goRoom(name: string, floor?: FloorNo): string | null;                    // the room's own name (13)
goPerson(name: string): string | null;
followPerson(p: Person, close?: number): boolean;                        // 2.2; a tap 1.8
forget(p: Person): void;               lookAt(X: number, Y: number): void; // camera px (03), not a floor point (05)
cover(px: number): void;               reveal(): void;           setMoment(at: Date | null): void;
tapBeside(hadSelected: boolean): boolean;   toggleAdmin(on?: boolean): void;
```
**[old]** `goRoom` and `goPerson` return the name or `false` (`names.js:75-128`): the address needs that spelling. Gone: `applyItems`, `loadPiece`, `loadWorn`, `remakeFloor`, and 14's `saveProfile …`: plain functions of `view/session.ts` and `view/profile.ts`.

### 7.4 Who draws which label
| what | where | owner |
|---|---|---|
| room plates, names, bubbles of `says`, followed person's plate, both floors' plates | overlay mesh | 05 |
| open room card | DOM, `ui/map/RoomCards.tsx` | 05 (looks, rows), 13 only `insideOf`, `nextLessonOf` in `sim/roomStats.ts`, `sim/lessonsNow.ts` |
| tip: texts `view/texts.ts`; element `ui/Tip.tsx` | DOM | 05 texts and when; 12 the element. No `pop` (`90-gaps-user.md` 1.3) |
| small map | `ui/Minimap.tsx` | 12, drawing by 05 §2.8 |
| viewers' dots | DOM, `ui/viewers/ViewerDots.tsx` | 13 |
| talk bubbles, writing cards | main scene | 06 |
| editor's outline and ghost | overlay, order 6 | 14 |

The card's text (`cardRows`) is written once, in 05.

### 7.5 Start, no WebGL 2, quality
- The card's life: 12's `ui/boot.ts` + `view/loading.ts` (`counted(promise)`); 06's `app/boot.ts` and `ui/boot/Boot.tsx` go. Counted: the 88 pictures, the shown floor's clothes, both floors' buffers, `Post`, two whole frames, the shadow map twice. No fonts on the map (`90-gaps-user.md` 2.8).
- No WebGL 2 (**[old]** `gl/nogl.js:32-80`: a `.hello` card, 15 s, the page goes on as the 2D map). 07: the same card, panels work; 12: the loading card stays for ever; 17's check: `#boot` goes, search and schedule open. Take 07 and 17, with 12's text; the card does not leave by itself. Lost and not back within 5 s of visible time (`gl/gl.js:95, 159-171`): the same card with a button that reloads.
- `office-v2-light` is kept (12), 07 drops it. Phones: one `autoStart()` in `view/quality.ts` (12), 04's "deviceMemory ≤ 4 → low" goes.
- `quality/levels.ts`: `snow` for `particles` (16). `checkShaderErrors`: on in DEV and with `?test`.

### 7.6 The hook (17 §3.1) is the only one
Gone: 06's `__office.introGoing()`, `both()`, global `__snow`; 07's `shot` outside the hook; 03 trap 17's list of module states; 11's "offer `sim` and `clock`" (only `raw`, by hand). `stats()` and the `?perf` plate read **`view/frameStats.ts`**: 16's `scene/quality/frameStats.ts` cannot be imported by `ui/`. `give()` writes `was = now`, and `way`, `gone` are in the body (5.2), so nothing goes into the scene but `side`.
`?stress`: `config/stress.ts`; copies get new `uid`s, `born` as the original's, ids `"id*k"` (17). Instances for people start at 128 and double (04); `uThings`, blots and names must not have a fixed cap at 128 either.

### 7.7 One path for each module
| module | path | not |
|---|---|---|
| canvas, frame, lights | `scene/OfficeCanvas.tsx`, `scene/FrameDriver.tsx`, `scene/Lights.tsx` | `scene/frame/Lights` (07) |
| picture | `scene/picture/{Picture,Post,FrameKeeper}.tsx`, `scene/picture/overlay.ts` | `scene/frame/*` (07), `scene/effects/FrameKeeper` (06), `scene/overlay.ts` (05) |
| storeys | `scene/shared.ts`, `scene/place.ts` (chunk), `scene/applyMode.ts`; `view/storeys.ts` pure | `scene/frame/*` |
| camera, input | `view/camera/*`, `scene/camera/CameraRig.tsx`, `scene/input/*` | |
| both floors | `view/both.ts`: 03's state + 06's `gapPx`, `makePull` + 07's `gapFull` | three copies |
| lights by the hour | `config/light.ts` | |
| new year | `config/season.ts` (06), asked in the order of `90-gaps-user.md` 1.7; the switch is `frontend/config.js:24` today | `config/features.ts` (15) |
| looks | `config/wear.ts` (data, `partsOf`, `putOn`, `asWorn`, `lookOf`, `poolOf`) as 11 | `sim/looks.ts` (04) |
| robots' pictures | `view/robots/*`, `config/robotFrames.ts` | `scene/dress.ts`, `scene/pictures.ts` |
| profile | `config/profile.ts`, `view/profile.ts` | `sim/visitor.ts` |

---

## 8. To be decided by people

| who | question | build with |
|---|---|---|
| lead | MapControls off, own gestures (6.1): the plan's word was MapControls | 03 |
| lead | Colours not managed (1.1), against `90-gaps-user.md` | 07 |
| lead | Lambert that equals an unlit colour (2.1): keep it for later shadows on furniture, or a basic material | Lambert |
| owner | Cast shadows at all; .22; sofas and bags by the map and not by paint | .22, shown beside the old map |
| owner | Snow under the plates and behind walls | yes |
| owner | All laptops breathe, not 70 of 308 | yes |
| owner | Text of the card without WebGL 2, and of `Среднее` | 12's |

## 9. Not verified
- Nothing here was seen on a GPU: no shader, material or renderOrder table has been compiled. 3.5's 0.16 s and 2.1's look are arithmetic.
- That `postprocessing` leaves colours alone was read, not run: check one flat grey (128) through `Post` first.
- Triangles of merged chairs are an upper bound (10 a box). The total of both floors, 214k (07), includes them.
- Checked and **consistent** across the specs: people 55 / 48, camera (30°, 45°+a, zoom 42.4264·z, distance 200, near 1, far 400), STOREY 3.84, WALL_H 1.6, HUD 76, tip's and card's places, plates' colours, intro's table and `INTRO_END` 3213.6 ms, snow's numbers, the key `office-v2-floor`, 53 things, 21 looks.
