# 07 Frame: the renderer, the two floors, the passes

Old sources (all under `frontend/v2/`): `gl/gl.js`, `gl/scene.js` (projection, light, passes), `gl/drawn.js`, `gl/ground.js` (order only), `gl/nogl.js`, `building.js`, `both.js`, `floorbuild.js`, `floorfade.js`, `flights.js`, `light.js`, `alike.js`, `floor.js` 1351-1434 and 1581-1593, `pictures.js` 360-460, `app.js` 164-167, 370-483. New: `new/src/office/storeys.ts`.

Marks: **[run]** = I ran the old modules (stub DOM) or three 0.187 in node and got this number. **[lib]** = read in the sources in `new/node_modules`. **[est]** = my estimate, not measured. Nothing here was seen in a browser.

Units: a **tile** is the unit of the plan; `M = 1.6` tiles per metre. "px at zoom 1" = the old camera pixel. Neighbours used here: `03-camera-input.md` (camera model, `FrameDriver`), `05-labels.md` (overlay pass), `06-effects.md` (`view/both.ts`, `FrameKeeper`, intro).

---

## 1. What it does

- [ ] One building of two floors. One floor is shown at a time, or both at once.
- [ ] **Floor 1 shown:** all of floor 1, nothing of floor 2. Its flight of stairs goes up and ends in the air at a storey's height.
- [ ] **Floor 2 shown:** all of floor 2; through the void in its floor a part of floor 1 is seen a storey down (Ada Lovelace, the Hall east of it with the stairs and tech support, Study Place), alive: people walk there, laptops are open, lessons go on. Nothing else of floor 1 is seen (`building.js:52-58`).
- [ ] The walls of floor 1 round the void reach up to floor 2's floor while they stand at the back of the view (`floor.js:1363-1395`).
- [ ] The flight between the floors looks like one thing from both floors: floor 2's landing is its top.
- [ ] **Both at once:** the whole of each floor, floor 2 over floor 1, 26 px at zoom 1 between them on the screen at any turn (`building.js:109`). Everybody on the stairs is on floor 1's flight.
- [ ] The floors part and close in 760 ms. Entered from floor 2: it rises. Entered from floor 1: floor 2 comes down from over the screen. The way back is the same (`both.js:16-40`).
- [ ] Leaving "both" to the other floor does not move the picture at the moment of the change (`building.js:152-163`).
- [ ] The hour tints the whole picture, the sky too, but not the plates, names, tips (`building.js:217-225`). At night it is (190,200,236)/255, by day nothing.
- [ ] Behind the building: flat sky `#16233b` (`app.js:180`), multiplied by the tint.
- [ ] Sharp on dense screens: resolution up to 2 device px per CSS px, 1.5 on Low (`app.js:432`).
- [ ] Laptops are open in front of people sitting at them and closed elsewhere, looked at every 110 ms (`gl/gl.js:202-226`).
- [ ] The graphics context lost and given back: the map goes on, no reload. Lost and not given back within 5 s of the page being **visible**: the page says so (`gl/gl.js:157-171`; the old one reloaded with `?old`).
- [ ] No WebGL 2: the page says so instead of an empty screen.
- [ ] `<html class="night">` is set at start, at any hour: that is the panels' dark glass, nothing in the scene (`dusk.js`).
- [ ] The map is not shown half-made: the card stays until everything is built and compiled.

---

## 2. Data and formulas

### 2.1 Heights and the vertical scale
| name | tiles | metres | world y (x 0.6531973) | where |
|---|---|---|---|---|
| WALL_H, a cut wall | 1.6 | 1.0 | 1.0451 | `app.js:165` |
| FOLD_TO | 1.92 | 1.2 | 1.2541 | `gl/gl.js:180` |
| BACK_H = STOREY | 3.84 | 2.4 | 2.50828 | `app.js:166` |
| WALL_T | 0.22 | | (plan) | `app.js:167` |
| top of the flight's glass | 5.36 | 3.35 | 3.5011 | **[run]** |
| highest thing of floor 2 | 3.81 | | 2.488 | **[run]** |

`HEIGHT_SCALE = 24/(15*sqrt(6)) = 0.6531972647`. The camera of 03 (elevation 30 deg, azimuth `a + 45 deg`, zoom `42.4264 * cam.z`) with this scale gives the old picture: 1400 random points at 7 turns, largest difference 1.3e-11 px **[run]**.

Occlusion is also the same. The old depth was `u + v + 1.25*h` (`gl/scene.js` camOf). Along one view ray it is a constant times the true distance: 1 old unit = **0.458384** world units (2000 rays, exact to 1e-12) **[run]**. So the old biases convert: people's 0.7 = 0.321, LOW_D 2 = 0.917. (Only along one ray. Between different pixels the two depths are not proportional; do not compare them.)

### 2.2 Where the floors lie
World frame = floor 1's plan in tiles, x = i, z = j, y = height. Floor 2's origin in it:
```
FLOOR_2_AT = (-UNDER[0]*M, STOREY, -UNDER[1]*M) = (+1.04, 3.84, +2.416) tiles     UNDER = [-0.65, -1.51] m
```
Because the frame is floor 1's, UNDER disappears from floor 1 altogether: the part under floor 2 needs only the stretch below.

### 2.3 The part of floor 1 seen from floor 2
```
LOWER_PART = [5.1, 8.68, 24.99, 19.6] m = [8.16, 13.888, 39.984, 31.36] tiles   (x0, y0, x1, y1)
```
- A thing belongs to it if the **middle of its footprint** is inside, with a tolerance of 0.15 m = 0.24 tile (`building.js:747`, `gl/gl.js:184-196`). A person: exact rectangle, no tolerance (`gl/gl.js:197`).
- **[run]** 472 things belong to it. **None of them crosses the edge, and none outside reaches in.** The rooms in it are five whole ones: `lecture`, `general-ln`, `general-s`, `general-e`, `reception`. So the part is a clean subset: no geometry has to be cut at its edge.
- Things flagged `mainOnly` (floor 1's own flight, 13 pieces) are only for floor 1 seen by itself or both at once; `lowerOnly` (`flightUp`, 13 pieces) only for the part (`floor.js:1351-1357`, `pictures.js:441-448`).

**The stretch** (`building.js:35-50`, in `storeys.ts` as `fitX`), needed because the floors' plans do not match: floor 1's flight is at x 16.475..17.575 m, floor 2's opening over it at 17.5..18.51 m in the same frame.
```
x (tiles) <= 26.36:  x' = 8.16 + (x - 8.16)  * 1.0901099      (12.4 / 11.375)
x         >  26.36:  x' = 28.0 + (x - 26.36) * 0.9453905      (8.05 / 8.515)
```
| x, m | 5.1 | 10 | 16.4 | 16.475 | 17.025 (middle of the flight) | 17.575 | 21.75 | 24.99 |
|---|---|---|---|---|---|---|---|---|
| moved, tiles | 0 | 0.706 | 1.629 | 1.640 | 1.592 | 1.544 | 1.179 | 0.896 |

It is applied to **every vertex** (`gl/scene.js` `place(p)`), so things there are 9 % wider or 5 % narrower. The comment "Things keep their size" in `building.js:39` is true only for flat pictures (people, sprites). Not used with both floors at once.

**Walls round the void** (`floor.js:1363-1395`), only in the part, "raise": they stand up to BACK_H while at the back (rule of 2.5 with the normal given) instead of being cut at 1.6. In metres: `x 5.1, y 10.1..19.6`, n (-1,0); `y 10.1, x 5.1..16.4`, n (0,-1); `y 9.39, x 21.75..24.99`, n (0,-1); and always up, at any turn: `x 24.99, y 8.68..9.39`. 34 pieces, 1 of them "always" **[run]**.
In every mode: Ada Lovelace's east wall (x 16.4) has the normal (1,0), and from y 12.2 to 16.4 m (along the flight) it is always BACK_H tall (`floor.js:1396-1434`, 6 pieces `tall`).

### 2.4 The flight (`flights.js:13-60`, `storeys.ts`)
```
FLIGHT  x 16.85..17.86, top y 10.74, run 14*5.3/18 = 4.1222 m, rise 2.4 m, 14 steps      (floor 2's plan)
STAIR   i = 27.24, top j = 19.6, bottom j = 26.1956, rise 3.84 tiles, ends s = -0.16 .. 1.066   (floor 1's plan)
length  hypot(6.5956, 3.84) = 7.632 tiles;  s per second 0.1448 walking, 0.3747 hurrying
```
A person on it: `s` 0 foot .. 1 top, level before the foot and past the top. In world: `x = fit(27.24) = 28.832` in mode "two", 27.24 in "one" and "both"; `z = bottom + (top - bottom)*s`; `h = 3.84*clamp(s,0,1)`. The old code used floor 2's coordinates for `s > 0.5`; the two differ by 0.024 tile, so one formula is enough.

### 2.5 What depends on the turn (`gl/scene.js` SHAPE)
`t(n) = (n.x*VC - n.y*VS, n.x*VS + n.y*VC)`, `VC = cos a`, `VS = sin a`, `s(k) = k*k*(3-2k)`:
```
rise(n)      = 1.6 + 2.24 * s(clamp(-(t.x+t.y)/0.7, 0, 1))         top of an outer wall; a corner: the higher of its two
frontness(f) = s(clamp((t.x+t.y+0.3)/0.6, 0, 1))                   folding parts: top = 1.92 + (top-1.92)*frontness; roofs fade
```
A thing hung on a wall is not drawn while the wall is lower than its top - 0.01. A laptop's screen face is drawn only at frontness >= 0.5. (Details: the solids and walls areas. Here it matters that **geometry, and so the shadow map, changes with the turn**.)

### 2.6 The gap with both floors at once
`building.js:136-151` in closed form, checked against it at 8 turns, equal to 0.1 px **[run]**. `c = VC + VS`, `d = VC - VS`, corners in world tiles:
```
gap (tiles) = max(0, 0.625*( max over HULL2 (x*c + z*d) - min over HULL1 (x*c + z*d) ) + 26/24)
HULL1 = (-.11,-.11) (49.232,-.11) (49.232,14.391) (40.09,31.47) (-.11,31.47)
HULL2 = (.93,2.306) (50.272,2.306) (50.272,16.807) (8.274,31.471) (.93,31.471)
```
(the hulls as they are today; compute them from the floor model: corners of all rooms with w, d > 0 and of all wall boxes.)

| turn | 0 | 45 | 90 | 135 | 180 | 225 | 270 | 315 |
|---|---|---|---|---|---|---|---|---|
| gap, tiles | 43.14 | 45.61 | 50.80 | 26.86 | 43.79 | 43.78 | 51.01 | 29.00 |
| world y | 28.18 | 29.80 | 33.18 | 17.55 | 28.60 | 28.59 | 33.32 | 18.94 |

Floor 2 stands at `STOREY + gapNow`. `gapNow` from 760 ms easing `k`: from/to floor 2 `gap*k`; from/to floor 1 `gap + (1-k)*far/24`, `far = 1.15*H/min(cam.z, homeZ) + 0.5*(height of floor 2's box, px)` (`both.js:34-55`).

### 2.7 Light
Old formulas (`gl/scene.js:278-305`), `n` = face normal as (u, v, h), i.e. turned with the camera:
```
model 1 (furniture pieces)   k = 0.55 + 0.55*max(0, (0.45*nu - 0.55*nv + nh)/1.2263)      exactly Lambert
model 0 (walls, boxes)       sides k = 0.78 + 0.14*(0.55*nu - 0.8*nv);  top 1.04 (walls 0.92)
model 2                      colour as it is
```
| face | model 1 | model 0 | model 0 / model 1 |
|---|---|---|---|
| +u (right front) | 0.752 | 0.857 | 1.140 |
| +v (left front) | 0.550 | 0.668 | 1.215 |
| top | 0.998 | 1.040 (wall 0.92) | 1.042 (0.922) |

So one ambient and one directional light do it. three divides Lambert by pi **[lib]**, hence **both intensities = 0.55*pi = 1.7279**. The light comes from `L = (0.45, -0.55, 1)/1.2263` in (u, v, h); in world, for the turn `a`:
```
toLight = normalize( 0.45*VC - 0.55*VS,  1,  -0.45*VS - 0.55*VC )
```
It turns with the camera, as the old light did: the right front sides are always lighter than the left ones.
Boxes and walls (model 0) use the same material with their vertex colour multiplied once at build: sides x1.17 (error -3.7..+2.7 %), tops x1.042 and clamped to white, wall tops x0.922.

**Hour** (`light.js:6-17`): minute → tint, sun. 0 and 330: (190,200,236), 0. 420: (234,236,241), .55. 540 and 960: white, 1. 1080: white, .85. 1170: (240,242,247), .35. 1230: (216,221,239), .08. 1290 and 1440: (190,200,236), 0. Linear between, rounded; no tint when all three >= 252. Yerevan time or the chosen moment; looked up every 3 s (`building.js:235-241`).

### 2.8 The old frame, for comparison (`gl/gl.js:229-331`, renderOrder in `gl/scene.js`)
Two canvases under a third: `#map-ground` (2D: sky, building's shadow, rim light, floors, rugs, painted shades), `#map-gl` (WebGL), `#map` (2D: plates, names, focus; takes the pointer). WebGL, one pass, own projection, no lights: -1 floor into depth and stencil only; 1 bean bags' shades; 2 solids; 3 edge lines; 4.5 people's blots, screen glows; 5 + k*1e-6 people far to near, one mesh each; 5.9 small scenes; 6 the sheet of hand-drawn things; 9 booths' roofs; 10 glass; 11 glass lines. The part under floor 2 again, where the stencil is not set. Uniforms: VC, VS, centre, cam x/y/z, W, H, tint, heights, fit, part, column, other floor, pop, grain. MSAA of the context.

| | floor 1 | floor 2 |
|---|---|---|
| solids / flats / people | 1037 / 103 / 55 | 813 / 400 / 48 |
| triangles | 111 321 | 102 320 |

**[run]** The part: 51 183 triangles, 24 of the 55 people. `docs/visual-perf-plan.md` 116-134 gives 7 ms a frame, standing and turning, at 1440x900 on an RTX 5050; that is the display's own cap, so the true cost of the old frame is lower and **not known**.

---

## 3. New architecture

### 3.1 The tree
```
<div id="map">                       fiber's wrapper: pointer events, cursor, .drag, aria-label (03, 3.2)
  <canvas id="map-gl" aria-hidden>   the only canvas of the map

<OfficeCanvas>                       scene/OfficeCanvas.tsx
  <FrameDriver/>                     03: camera, sim, both, applyPose
  <CameraRig/>
  <Lights/>                          outside the scaled group
  <group name="building" scale={[1, HEIGHT_SCALE, 1]}>
    <FloorGroup n={1}/>              at (0, 0, 0), never moves
    <FloorGroup n={2}/>              at (1.04, STOREY + gapNow, 2.416)
    <People/> <Marks/> <SmallScenes/> <Snow/>      both floors in one mesh each, placed by placeOf()
  </group>
  <Picture/>                         draws the frame (priority 1), then the overlay (05) at priority 2
  <ContextWatch/> <Warmup/> <FrameMeter/>
```
Floor 1 is fixed and **only floor 2's y changes** with the gap, whichever floor is shown. The picture is the same as the old one because the camera looks at the plane of the shown floor: `target.y = (shown === 2 ? STOREY + gapNow : 0) * HEIGHT_SCALE`, and its x, z are the shown floor's own point plus that floor's origin.

### 3.2 Canvas
```tsx
// scene/OfficeCanvas.tsx
<Canvas id="map" legacy linear flat orthographic
  camera={{ manual: true, near: 1, far: 400 } as never}
  frameloop="always" dpr={[1, QUALITY[quality].maxDpr]}
  shadows="percentage"
  gl={{ antialias: true, powerPreference: "high-performance" }}
  style={{ position: "fixed", inset: 0 }}
  onCreated={({ gl }) => {
    gl.domElement.id = "map-gl"; gl.domElement.setAttribute("aria-hidden", "true");
    gl.debug.checkShaderErrors = import.meta.env.DEV; }} />
```
- **`legacy linear flat`: colours are not converted anywhere.** `ColorManagement` off, output `LinearSRGB`, no tone mapping in the materials **[lib]**. All old colours, shade factors, tints and transparent layers were tuned on plain 0..255 values; this gives the same numbers, and transparent things blend the same with and without post-processing. All textures `NoColorSpace`. Second gain: a material's program does not depend on being drawn to the canvas or to the composer's buffer (`WebGLPrograms.js:217, 375`), so turning post on or off compiles nothing.
- `PCFSoftShadowMap` is gone in 0.187; `"percentage"` is PCF.
- No stencil, no alpha, no logarithmic depth. Distance 200, near 1, far 400: things reach at most about 90 towards the camera (both floors, floor 2 coming from over the screen) **[est]**.
- Background: `scene.background` = sky x tint.
- `PixelFit` from the sample as it is.

### 3.3 Modes
```ts
// view/storeys.ts   (no three.js, tested)
export type FrameMode = "one" | "two" | "both";
export function frameMode(shown: FloorNo, bothShown: boolean): FrameMode;      // bothShown: on, or still closing
export function floorHeight(n: FloorNo, gap: number): number;                   // tiles: 0, or STOREY + gap
export function gapFull(hull1: Float64Array, hull2: Float64Array, c: number, d: number): number;   // 2.6; hull2 in world tiles
/** A point of floor n (tiles, height h) in the building's group. Used for people, labels, rings, snow, picking. */
export function placeOf(n: FloorNo, i: number, j: number, h: number, mode: FrameMode, gap: number, out: Vec3): Vec3;
```
```ts
placeOf: n === 2 ? [i + 1.04, h + STOREY + gap, j + 2.416] : [mode === "two" ? fitTiles(i) : i, h, j]
```
| | "one" | "two" | "both" |
|---|---|---|---|
| floor 1's group | whole | the part | whole |
| stretch, raised walls | no | yes | no |
| flight | own (`mainOnly`) | `flightUp` (`lowerOnly`) | own |
| kept under floor 2's floor (`uTop`) | no | yes | yes, rises with the gap |
| floor 2's group | hidden | whole | whole, raised by the gap |
| people | floor 1, flight | floor 2; floor 1 in the exact rectangle; flight | all |
| building's painted shadow (ground area) | yes | no | yes |
| room plates and names | floor 1's | floor 2's | none; two floor plates (05) |

### 3.4 The part without second meshes
Each merged geometry of floor 1 has its index in three blocks; the mode picks a range, so it stays one mesh, one buffer, one draw call:
```
index = [ A: outside the part, and mainOnly | B: in the part | C: lowerOnly ]
"one", "both": setDrawRange(0, A+B)          "two": setDrawRange(A, B+C)
```
```ts
// scene/frame/floorGeometry.ts : what every builder of floor meshes returns
export interface FloorMesh { geometry: BufferGeometry; a: number; b: number; c: number }   // counts of indices
export function mergeFloor(parts: FloorPart[]): FloorMesh;       // sorts by where(), merges, winds by the normals (trap 17)
export function where(fp: Footprint, flags: { mainOnly?: boolean; lowerOnly?: boolean }): "A" | "B" | "C";
```
Floor 2 has only A. This also applies to the floor polygons, rugs, painted shades, edge lines, glass.

`flightUp` must be cut on the CPU at height `STOREY - 0.04` when it is built, with the face cutter that `stairsDown` already uses (`pictures.js:400-430`): above that, floor 2 draws the same flight itself. In the old site the stencil and LOW_D hid this.

### 3.5 The shared vertex chunk
One chunk in every material that draws the building, and in their depth material for shadows. It is the only place where the stretch exists on the GPU.
```ts
// scene/frame/place.ts
export interface FloorUniforms {
  uFit: { value: number };          // 1: the part under floor 2
  uTop: { value: number };          // tiles, floor 1 only: STOREY + gapNow - 0.04 while floor 2 is there; 1000 otherwise
  uAside: { value: Vector3 };       // shadows only, 3.7
}
export const SHARED: { uTurn: { value: Vector2 /* VC, VS */ }; uTint: { value: Color } };
export function patchPlace(m: Material, u: FloorUniforms): void;   // onBeforeCompile + customProgramCacheKey("place")
```
```glsl
float fitX(float x) { return x <= 26.36 ? 8.16 + (x - 8.16) * 1.0901099 : 28.0 + (x - 26.36) * 0.9453905; }
vec3 placeAt(vec3 p) { if (uFit > .5) p.x = fitX(p.x); p.y = min(p.y, uTop); return p; }
// after <begin_vertex>:  shape by the turn (2.5) -> pop, hop, sway (06, 3.4) -> placeAt, last
```
`min(p.y, uTop)` keeps wall tops (exactly STOREY high) out of floor 2's floor plane, and the intro's overshoot (up to 19 % on walls) from coming through it. It rises with the gap, so floor 1's own flight (5.36 high) is whole again as soon as the floors have parted by 1.6 tiles. Floor 2's floor mesh gets a band 0.04 tile high down its outer edge and round the void, so no slit is seen at zoom 5.
Two material instances per kind (floor 1, floor 2) with their own uniforms and one program. Normals are not corrected for the stretch (at most 9 %, axis-aligned faces are exact).

### 3.6 Meshes, materials, draw calls
| per floor | material | calls |
|---|---|---|
| floor with its texture, rugs, painted shades | unlit x tint | 1-2 |
| solids | `MeshLambertMaterial`, vertex colours (trap 16), patched; attribute `aLit`: 1 lit, 0 as it is, above 1 glows (lit screens, lamps) | 1 |
| edge lines | unlit x tint, polygonOffset | 1 |
| glass, roofs that fade | Lambert, transparent, no depth write, `forceSinglePass` | 1 |
| glass lines | unlit, transparent | 1 |

Order: opaque as three sorts them; then `renderOrder` 1 painted shades, 2 blots and rings, 3 people (alpha test, depth write), 4 small scenes, 5 glass, 6 glass lines, 7 rim light, 8 snow. No order between floors is needed: depth decides.

| | "one" | "two" | "both" | |
|---|---|---|---|---|
| building | 5-6 | 10-12 | 10-12 | **[est]** |
| people, blots, scenes, snow, rim | 5-7 | 5-7 | 5-7 | **[est]** |
| overlay (05) | 1-5 | 1-5 | 1-2 | 05 |
| post, High / Medium | 13 / 11 | 13 / 11 | 13 / 11 | bloom 6 / 5 levels, final pass |
| shadow map, only when taken | 1-2 | 2 | 2 | |
| **calls in all** | **~30** | **~35** | **~35** | budget 150 |
| **triangles** | **111 k** | **153 k** | **214 k** | old geometry **[run]**; budget 300 k |

When the shadow map is taken the casters are drawn once more (+80..190 k in that frame).

### 3.7 Light and the shadow map
```tsx
// scene/frame/Lights.tsx
<ambientLight intensity={1.7279} />  <directionalLight intensity={1.7279} castShadow={shadowMap > 0} />
export const shadow = { ask(): void };     // the map is taken anew in the next frame
```
Every frame in which `cam.a` changed: position = target + `toLight`*100, light camera fitted, `needsUpdate = true`. `shadow.autoUpdate = false`.

**When it is taken:** the turn changed (every frame of a turn: walls rise and sink, the light turns); the mode changed (stretch); a floor rebuilt by the editor; quality changed; context restored; once in the warm-up. **Not** for the gap, people, hops, the intro.

**Each floor has its shade only on itself.** Otherwise floor 2's slab puts all of floor 1 in the shade and the shade slides away as the floors part (06, trap 6). While the map is taken floor 2 is moved aside on the plan, and the same shift is given back when the map is read:
```
floor 1: uAside = 0        floor 2: uAside = (0, -(STOREY + gapNow)*HEIGHT_SCALE, 36)     world units
depth material:   gl_Position = projectionMatrix * viewMatrix * (modelMatrix * vec4(transformed, 1.) + vec4(uAside, 0.))
main material, right before <shadowmap_vertex>:
  #ifdef USE_SHADOWMAP
    worldPosition.xyz += uAside;
  #endif
```
In `MeshLambertMaterial` nothing after that line but the shadow reads `worldPosition` **[lib]**. With 36 along z the two floors fit a light box of at most 83 x 70 units at any turn (54 along x: 107 x 77) **[run]**, i.e. 49 map points per tile at 4096. The light camera's box: the 10 hull points (floor 2's with `uAside`) at y 0 and 3.51 in light space, plus 1.

Values to start from, not tried: `shadow.intensity 0.3`, `bias -0.0006`, `normalBias 0.02`, `radius` as in the sample. Casters: solids only. Not casters: floor, glass, lines, people (they have their blot), rim. All painted shades of the ground stay, on every level: Low has only them.
`shadow.intensity` is a uniform: the intro ramps it (06).

### 3.8 Passes
```tsx
// scene/frame/Picture.tsx
Low:            useFrame(({ gl, scene, camera }) => gl.render(scene, camera), 1)
High, Medium:   <Post/> (lazy chunk), EffectComposer at priority 1, multisampling 4, HalfFloat, no stencil
                one EffectGroup: ScaledBloom, Vignette, ToneMapping; dithering on
```
| effect | value |
|---|---|
| bloom | threshold 1.05, smoothing 0.18, intensity 0.6, radius 0.66, mipmap blur; 6 levels, on Medium half size and 5 |
| vignette | offset 0.32, darkness 0.25 at most (the old site has none) |
| tone mapping | **`ToneMappingMode.LINEAR`**, exposure 1: a clamp, as the old site has |

Lit things stay at or under 1, so only what is made brighter than that glows: rim light, lit screens, lamps. ACES and NEUTRAL shift the old palette: on these unmanaged colours NEUTRAL turns white 255 into 222 and the sky `#16233b` into `#0c1931` (computed from its formula).

Then, in this order: the overlay (plates, names, dimming; 05) and the kept frame (06), both straight to the canvas, after everything here.

**Tint** is not an effect (Low has none): `SHARED.uTint`, the colour of both lights and the background are set together when `lightAt` gives something new. Unlit materials multiply by `uTint`; the overlay does not.

### 3.9 Order of one frame
| priority | what |
|---|---|
| -100 | `FrameDriver` (03, 3.4): `model.move`, editor's rebuild, sim, `both.tick` → `gapNow`, `floor2.position.y`, `uAside`, `uTop`; `setTurn` → `SHARED.uTurn`; `settle`; `applyPose` |
| -20 | `Lights`: if the turn changed or `ask()` was called |
| -10 | people, blots, rings, small scenes: instance buffers from `placeOf` |
| -5 | labels, focus |
| 1 | `Picture` (the shadow map is taken inside `render`) |
| 2 | overlay, then `FrameKeeper` |

A change of floor or mode happens **between** frames, inside `keeper.change(swap)` (06, 3.7): draw range, `uFit`, `uTop`, visibility, the camera's target and `shadow.ask()` in one go. React is not involved: `FloorGroup` subscribes to nothing, `applyMode(mode)` sets the objects.
```ts
// scene/frame/applyMode.ts
export function applyMode(mode: FrameMode, f1: FloorObjects, f2: FloorObjects): void;
```

### 3.10 Start, loss, no WebGL
- `view/webgl.ts`: `export function hasWebgl2(): boolean` (a throw-away canvas, `getContext("webgl2")`), asked before the scene chunk is loaded. False → `ui/NoWebgl.tsx`, card of `.hello` look (`section.hello[role=status]`, `.hl-head > b + button.hl-x`, `p.hl-foot`, `button.hl-ok`), and the boot card goes. Panels, search and schedule go on working.
- `Warmup`: both floors built; `gl.compileAsync(scene, camera)` with both groups visible; `Post` loaded; the shadow map taken; two whole frames under the card, one of them in mode "both"; then `ready` (06, 3.6).
- `ContextWatch`: as the sample's (`restores` counter → `Post key`, `shadow.ask()`, gpu timer, `FrameKeeper.drop()`), plus the 5 s clock. The clock runs only while the page is visible: started at `webglcontextlost`; when it ends with the page hidden it starts anew; started anew at `visibilitychange` to visible. At its end: the same card, whose button reloads the page.
- Test hook (`?test`): `__office.shot(): HTMLCanvasElement` = `advance(performance.now())`, then `drawImage(gl.domElement)` into a 2D canvas in the same task. It replaces `gl.js frame(true)` in `tools/check.mjs:683`.

### 3.11 Quality
| | High | Medium | Low | old |
|---|---|---|---|---|
| dpr at most | 2 | 2 | 1.5 | 2, light 1.5 |
| shadow map | 4096 | 2048 | none | none |
| bloom, vignette | full | half size | none | none |
| anti-aliasing | MSAA 4 in the buffer | same | canvas MSAA | canvas MSAA |

Auto by the sample's rule (time of work, not frame rate). It does not measure during the first 3.5 s, with the page hidden, a gap over 250 ms, a turn, the editor open, both floors shown (`app.js:414-429`). Key `office-v2-quality`: `high`, `medium`, `low`; absent = Auto. `office-v2-light` is dropped.

### 3.12 Rebuilding a floor (editor)
`floor.ts` gives a new `{ solids, flats, … }` → `FloorGroup.rebuild(model)` makes new geometries, swaps them into the same meshes, disposes the old ones, `applyMode`, `shadow.ask()`. Materials stay. Hulls are computed anew. At most once a frame. The other floor is not touched.

### 3.13 Tests (vitest)
`fitTiles` at the 8 points of 2.3 and back; `gapFull` at the 8 turns of 2.6; `placeOf` (flight's top in "two" = floor 2's landing within 0.03 tile); every thing and room of the part does not cross the rectangle (guards 3.4 against edits of the plan); `where()`; `frameMode`; the clock of 3.10; `toLight` at the four quarters gives the table of 2.7.

---

## 4. Traps

1. **Colours made before the canvas exists.** `legacy` takes effect when fiber configures the canvas. `new Color("#…")` at the top of a module runs earlier, with colour management still on, and comes out darker. Set `ColorManagement.enabled = false` in the first lines of the page's entry (`src/app/entry.ts` today), before any scene module is imported.
2. **The old GL draws both flights at once.** `gl/scene.js` never looks at `mainOnly` / `lowerOnly` (only `drawn.js:219`, `ground.js:399`, `view.js:71` do): 13 + 13 nearly coincident pieces. Not noticed there. In a real depth buffer it flickers: use the ranges of 3.4.
3. **Wall tops are exactly in floor 2's floor plane** (BACK_H = STOREY). Without `uTop` they flicker through floor 2's floor.
4. **Shadows of thin things vanish.** For front-sided materials three draws back faces into the shadow map **[lib]**. The old builders have almost no undersides (112 and 120 of about 95 700 solid triangles a floor **[run]**), so table tops cast nothing. Set `material.shadowSide = FrontSide` and rely on the bias.
5. **`customDepthMaterial`** must be set on every casting mesh, with the same chunk and the same uniform objects, else shadows stay where the unstretched, unsunk walls would be.
6. **Things that go into walls.** The old GL had 174 + 98 pairs put whole before or behind a wall by the painter's rule (`CLAMP_FS`), and 32 boxes that clamp people. With a real depth buffer the part inside the wall is simply hidden. Not to port. The furniture area moves the few that look wrong (an offset of about 0.03 tile in the data).
7. **People are upright pictures at their feet's depth.** The bias to port is 0.321 world units towards the camera (old 0.7), not 0.7.
8. **The clip `outside()`** (`gl/scene.js:322-347`) only takes away strips about 0.11 tile wide of the outer walls and a little bare floor. Not to port.
9. **Bounds.** The stretch moves vertices by up to 1.64 tiles and floor 2 moves by the gap: `frustumCulled = false` on the building's meshes and on the people.
10. **Two passes and `gl.info`.** The composer, the overlay and the shadow map are separate `render` calls: `gl.info.autoReset = false`, reset once a frame, else the counters show the last pass.
11. **Turning quality from High to Low compiles** every lit material again (shadows are part of the program, `WebGLPrograms.js:495, 589`). Compile both variants in the warm-up, or `compileAsync` before the switch.
12. **Shared material.** A plain mesh and an `InstancedMesh` must not share one (stack rules).
13. **Room for errors in `fitX`:** two copies exist, TypeScript and GLSL. Print the GLSL constants from `storeys.ts`, do not type them.
14. **`swapShown` in the old code also refits** (`leaveBoth` → `fitView`). The picture is unchanged only in the frame of the change; then the camera flies for 0.55 s.
15. **`#map` is no longer a canvas.** `getElementById("map").getContext` in the checks and `e.target.id === "map"` (`viewers.js:210`) break (see 03).
16. **Vertex colours above 1.** The x1.17 of the sides does not fit normalised 8-bit colours: a white wall's side would stay 14 % too dark. Store colour / 1.25 and set `material.color` to (1.25, 1.25, 1.25).
17. **The winding of the old faces cannot be trusted.** 11 690 of 95 781 solid triangles of floor 1 and 11 292 of 95 650 of floor 2 are wound against their own normal **[run]**; the old materials were all `DoubleSide` and lit by the stored normal. On top of that, going from (i, j, h) to (x = i, y = h, z = j) mirrors the axes and turns every triangle over. A `DoubleSide` Lambert flips the normal by the winding, so these faces would be lit from the wrong side; a `FrontSide` one would lose them. `mergeFloor` compares each triangle with its normal and swaps two indices where they disagree; then `FrontSide` everywhere but glass. Triangles of no area (8 606 on floor 1) are dropped there.

**Hacks not to port:** the clip-space depth with LOW_D and `uBias`; the stencil; `drawStorey`'s swapping of `app.world`, `app.view`, `app.cam`, `setCentre`, `setStretch`, `lowerMode`; `shiftOf`; the ground on a canvas of its own; the 2048 px sheet of hand-drawn things repainted at every move of the camera (`drawn.js`); one mesh and one material per person; snapshots of three canvases (`frame(true)`); `alike.js` (pictures of like things while turning: a 2D matter, merging does it); `toOld`; `watchPace`'s reload; the pop texture's camera-space maps.

**Per frame, allocate nothing:** old `bothGeom` made 4-8 arrays several times a frame, `clampsOf` and `popsOf` walked all solids. New: `gapFull` only when the turn changed; light box likewise; no `Vector3` in callbacks; no `Math.hypot`.

---

## 5. Open questions

1. **Colours unmanaged (`legacy linear flat`) or managed.** Recommended: unmanaged. Managed is the modern way but moves every tuned shade and makes glass and painted shades blend differently on Low and High.
2. **Tone mapping.** Asked for as part of the pass; the old site has none. Recommended: LINEAR. If a filmic look is wanted later, it is one constant.
3. **"The shadow map is taken once" and walls that rise with the turn.** Taken once it is wrong after the first turn. Recommended: once per standing view, every frame of a turn (about 0.7 s). If that is slow on Medium: only at the end of the turn, with `shadow.intensity` lowered during it.
4. **Light fixed to the building or to the camera.** Recommended: to the camera, as in the old site. Fixed would save the new maps for the light but not for the walls.
5. **How strong the shadows are.** The old site has only painted ones. Recommended: 0.3 with the painted ones left; look at both together once, and if the back walls' foot gets too dark, lower the map, not the paint.
6. **Stretch per vertex or per thing.** 06 (3.4) says the pivot is moved and things keep their size. Recommended: per vertex. It is what the old GL did, walls need it anyway, things standing against a wall or on a table stay in place, and it needs no per-thing data. 06 should follow.
7. **Floor 2's change of floor 1 (part ↔ whole)** happens under the kept frame's fade (06), as in the old site. Alternative without a snapshot: `uFit` running 0..1 in 460 ms while the rest of floor 1 sinks. Recommended: the kept frame.
8. **The rim light seen from floor 2** depends on the view in the old site (`view.js:387-585`, `ground.js:68-230`): floor 2's edge is dark over the part, the part's own cut sides light up when they face the camera. Recommended: fixed geometry per floor plus one for the part, hidden by depth; the ground area decides.
9. **Words of the card without WebGL.** The old text («В этом браузере не работает WebGL, поэтому открыта прежняя версия карты.», title «WebGL недоступен», button «Понятно», cross «Закрыть») speaks of a version that no longer exists. Proposed: title and cross kept; text «В этом браузере не работает WebGL 2, поэтому карту показать нельзя.»; after a loss «Видеокарта перестала отвечать. Обновите страницу.» with the button «Обновить». The owner should confirm these words.
10. **Low quality turns.** The old light version did not. Recommended: it turns.
11. **`HEIGHT_SCALE`** is in 03's `view/camera/projection.ts`. Recommended: put it in `office/storeys.ts` (the lowest layer that needs it) and re-export it.
