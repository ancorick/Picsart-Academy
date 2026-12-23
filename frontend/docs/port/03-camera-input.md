# 03. Camera, projection, input, picking

Old sources (all under `frontend/v2/`): `projection.js`, `camera.js`, `input.js`, `focus.js` (state part), `names.js` (goRoom 75-111, goPerson 117, trackPerson 136-156, floorOfPerson 579), `app.js` (frame 370-410, resize 430-438, setFloor 455-483), `both.js`, `building.js` (shiftOf 77, bothGeom 136, swapShown 153), `gl/gl.js` cornersOf 393, view() to 475, `floorfade.js` fitOf 53, `floorbuild.js` beginBuild 48, `minimap.js`, `sheet.js`, `admin.js` 57-84, `viewers.js` 205-233.

Everything marked **[run]** was checked by running the old modules and three 0.187 in node, not only read.

Units: *tile* = 1/1.6 m (`M = S = 1.6` tiles per metre). *Camera space* = pixels of the screen at zoom 1, y down, before the pan. `W`, `H` = CSS pixels.

---

## 1. What it does (checklist)

### Mouse
- [ ] Any button pressed on the map and moved drags the map 1:1 under the hand (`input.js:226-270, 324-354`). There is no button filter outside the editor: left, middle and right all drag. Cursor `grab`, `grabbing` while pressed (class `drag` on `#map`, `style.css:18-29`).
- [ ] Let go while moving: the map glides on, about 0.4 s time constant. Not when the last move was 60 ms or more before the release, nor when the speed is 60 px/s or less, nor when the drag was 6 px or less in all.
- [ ] Past the floor's box the drag gives (rubber): 0.55 of the hand at first, less and less further out. Let go: the camera comes back to the edge with no bounce.
- [ ] Wheel: smooth zoom, the floor point under the pointer stays under it. Trackpad pinch (wheel with ctrl) zooms faster per unit.
- [ ] Wheel turned on *out* at the furthest zoom: after 260 px of it, both floors at once (see Both).
- [ ] Double click: zoom x2 round the pointer. Not in the editor, not with both floors.
- [ ] Pointer over a room's plate: it opens into a card; the card stays while the pointer is on plate or card. Over a person: the tip with who it is. Both looked at anew every 120 ms with the pointer standing still, so the tip follows someone walking.
- [ ] Click (moved < 6 px in all) on a plate: flight to the room, the rest dims. The same plate again: let go. A click on the open *card* of the room looked at does nothing.
- [ ] Click on a person: they hop, the camera flies to them (zoom at least 1.8) and goes with them.
- [ ] Click anywhere else: let go of the room or person.
- [ ] Clicking the floor of a room does **not** select the room. Rooms are picked by plates only.
- [ ] Pressing the map at all stops a flight, glide, zoom, whole-floor following and person following at once (`camera.stop()`).

### Fingers
- [ ] One finger drags; a tap = click, and shows the tip of who was tapped.
- [ ] Two fingers: pinch zooms round the point between them and moves with it, at once (no smoothing).
- [ ] Two fingers turned by more than 0.2 rad (0.45 rad if they went apart or together by |ln(d/d0)| > 0.22 at that moment): the building turns with them round the point between them. Let go: it goes on to the nearest quarter. 8 ms buzz when the nearest quarter changes. Not in the editor.
- [ ] One of two fingers lifted: the other goes on dragging (never counts as a tap: `moved: 99`).
- [ ] Tap, then a second one within 320 ms and 40 px, held and dragged: zoom round the *first* tap's place, down closer, up further, e^(0.01 * px) (100 px = 2.72x), at once. Not in the editor, not with both floors.
- [ ] A finger down forgets where a mouse was left (no tip comes up there).
- [ ] Phone (`max-width: 600px`): a tap beside an open panel shuts it and does nothing else, unless the editor is open with an item chosen as the finger came down (then the item is let go, the panel stays). Then a tap beside the lessons' sheet shuts it (`tapBeside`). A drag or pinch still moves the map under a panel.

### Keys (`input.js:186-225`), all by `e.code` so any layout works
| Key | Does |
|---|---|
| arrows, WASD (held) | pan 700 px/s on the screen; lets a followed person go; does not stop a zoom from starting, but cancels one going on each frame |
| Q / E | turn -90 / +90 degrees |
| `+` `=` NumpadAdd / `-` `_` NumpadSubtract | zoom x1.5 / ÷1.5 round (W/2, (H-HUD)/2) |
| 0, F | let go, whole floor |
| 1, 2 (Digit or Numpad) | let go, that floor; with both floors: leave to that floor |
| 3, B | both floors in and out |
| Escape | let go; with both floors: also leave to the floor it was entered from |

Ignored: when `e.defaultPrevented` (the editor's capture-phase handler took it: arrows move the item, Delete, Ctrl+Z, Escape with an item chosen), with ctrl/meta/alt, in `input, textarea, select`; all but the arrows also on `e.repeat`. `blur` clears the held keys. Order: Escape/0/F/1/2 call `letGo()` first, then 3/B, then the rest.

### Buttons (`.hud`, `input.js:167-185`)
`data-act` left -1, right +1, in 1.5, out 1/1.5, fit = `unfocus()` + `fitView()`. `data-floor`: `unfocus()`, then `both` toggles, a number leaves both to that floor, or `setFloor` if another floor.

### Camera as a whole
- [ ] Opens on the last floor (`localStorage "office-v2-floor"`, "2" or else 1), whole floor in the screen; an upright phone closer in.
- [ ] Turn at (nearly) whole-floor zoom: the floor stays fitted while it turns. Closer in: the point at the middle of the screen stays.
- [ ] Window resized while fitted (within 2 % of the home zoom): fitted again at once. Else the middle of the screen stays.
- [ ] A sheet open on a phone: the view rises by half of what it covers, and every flight aims at the middle of what is left.
- [ ] Floor change: always lands at the new floor's whole view, same quarter; the first floor starts where it was on the screen.
- [ ] `prefers-reduced-motion`: no glide, no rubber (edge is a wall), sheet rise at once, both floors at once with no parting, no hop. Flights, zoom smoothing and turns stay animated (that is what the old code does).

---

## 2. Data and formulas

### 2.1 The old projection (`projection.js:32-53`)
`PX = 30`, `ZPX = 24`, `ROBOT_H = 86*30/32 = 80.625` camera px. `(CX, CY)` = centre of the shown floor's rooms' box; `c = cos a`, `s = sin a`.
```
dx = i - CX; dy = j - CY; u = dx*c - dy*s; v = dx*s + dy*c
X = (u - v)*PX;  Y = (u + v)*PX/2 - h*ZPX
screen: sx = W/2 + (X - cam.x)*cam.z;  sy = H/2 + (Y - cam.y)*cam.z
back, at h = 0: p = X/PX, q = 2Y/PX, u = (p+q)/2, v = (q-p)/2; i = CX + u*c + v*s; j = CY - u*s + v*c
back, at height h: i += 0.8*h*(c + s); j += 0.8*h*(c - s)      (0.8 = ZPX/PX)
depth to the eye: u + v (larger = nearer)
```
Centres **[run]**: floor 1 `(24.5608, 15.68)` (rooms x 0..49.1215, y 0..31.36), floor 2 `(24.5608, 14.4727)` (y 0..28.9454).

### 2.2 The three.js camera that gives the same pixels
```
WORLD_ZOOM   = PX*sqrt(2)          = 42.42640687   camera.zoom = cam.z * WORLD_ZOOM
ELEVATION    = 30 deg exactly      (polar 60 deg)  because floor depth is squashed by exactly 1/2 = sin 30
AZIMUTH      = 45 deg + a          (three's Spherical theta, from +z towards +x)
HEIGHT_SCALE = ZPX/(PX*sqrt(1.5))  = 0.6531972647  world y = h * HEIGHT_SCALE
frustum      = left -W/2, right W/2, top H/2, bottom -H/2   (CSS px)
target       = (i, 0, j) of the floor point at (cam.x, cam.y), the "back, at h = 0" formula
position     = target + D*(cos30*sin(az), sin30, cos30*cos(az)),  D = 200, near 1, far 400
rotation     = Euler(-30deg, az, 0, "YXZ")   (same quaternion as lookAt)
```
Why the height scale: a true orthographic camera at 30 degrees shows a tile of height as 42.43*cos30 = 36.74 px, the old map as 24. 24/36.74 = 0.6532.

**[run]** 2 floors, 14 turns each (all four quarters several times round, and angles between), 400 random points each with random pan and zoom: largest difference between `Vector3.project(camera)` and the old formula **2.6e-11 px**.

How to apply `HEIGHT_SCALE`: one root `<group scale={[1, HEIGHT_SCALE, 1]}>` round the whole building. Everything under it is then written in plain tiles, y = height in tiles. Turning things about y commutes with this scale, three's normal matrix takes care of the normals. Do not bake it into some geometries and not others.

*Alternative, checked, not recommended:* no height scale, elevation `atan(PX/sqrt2/ZPX)` = 41.4729 deg, top/bottom of the frustum multiplied by 1.3245324 (K/Kv, Kv = 32.0312). Same pixels (5.5e-11), a metric world, but non-square pixels, which breaks every "size in pixels" shader and helper.

Consequences for others, all **[run]** to 1e-10 px:
- A picture standing upright at foot (i, j, h), a point `rx` right and `up` over the foot in camera px: `(i + cos(az)*rx/WORLD_ZOOM, h + up/ZPX, j - sin(az)*rx/WORLD_ZOOM)` in the root group. So a standing person is `ROBOT_H/ZPX = 3.359` tiles high. A quad facing the camera instead: offsets in view space `rx/WORLD_ZOOM`, `up/WORLD_ZOOM` (view units are square), at the foot's depth.
- The other floor: a group at `(UNDER[0]*M*k, -k*(STOREY + lift/ZPX), UNDER[1]*M*k)` in tiles (x, height, z), `k = +1` for the first floor while the second is shown, `-1` for the second while the first is shown. `UNDER = [-0.65, -1.51]` m, so (-1.04, .., -2.416) tiles for k = 1; `STOREY = 3.84` tiles. The first floor's part seen from the second also has x stretched (`STRETCH`, storeys area).

### 2.3 The floor's box and the zooms
`bb = [x0, y0, x1, y1]` in camera space: corners of all rooms (w, d > 0) and of all wall boxes, at heights 0 and `BACK_H = 3.84` (`gl/gl.js:430-441`). Keep the convex hull of the corners per floor (about a dozen points) and project it for the turn now.

Constants: `HUD = 76` px, `Z_MAX = 5`.
```
fitZ  = min((W-60)/(x1-x0), (H-HUD-50)/(y1-y0))
minZ  = 0.6*fitZ (0.12 with no floor);  clampZ(z) = clamp(z, minZ, 5)
homeZ = fitZ, but on an upright phone (W < 700 and H > 1.2*W, not with both floors):
        max(fitZ, min(3.2*fitZ, 1.8*(H-HUD-50)/(y1-y0), 5))
```
**[run]** (walls taken as ±0.11 round the rooms):

| floor, quarter | box w x h | fitZ 1600x900 | 1920x1080 | 440x950 fit → home |
|---|---|---|---|---|
| 1, q0 and q2 | 2428 x 1169 | 0.634 | 0.766 | 0.157 → 0.501 |
| 1, q1 and q3 | 2153 x 1306 | 0.593 | 0.730 | 0.176 → 0.565 |
| 2, q0 and q2 | 2355 x 1050 | 0.654 | 0.790 | 0.161 → 0.516 |
| 2, q1 and q3 | 1915 x 1270 | 0.610 | 0.751 | 0.198 → 0.635 |

The box is **not** symmetric round 0 (floor 1 q0: -1214, -699, 1214, 470).

### 2.4 Movements (`camera.js`), dt in seconds, at most 0.1
| What | Rule |
|---|---|
| clamp | the screen's middle `(cam.x, cam.y)` stays in `[x0, y0, x1, y1 + lift/z]`; off while past the edge by hand or throw |
| drag | `pull(-dx/z, -dy/z)` |
| rubber `give` | past by `out`, span = W/z (or H/z): each px of the hand moves `0.55*(1 - min(1,\|out\|/span))^2`; coming back in with the same stiffness, then 1:1 (`camera.js:53-78`) |
| back to the edge | only with no hand on: `out *= exp(-dt/0.11)`; done under 0.5 px on the screen with no glide |
| hand's speed | per move: `v = v/2 + (d/max(4 ms, dt_event))*1000/2` px/s |
| glide | `cam -= v*dt/z`; `v *= exp(-dt/0.4)`; outside the box `exp(-dt/0.045)`; ends under 8 px/s |
| zoomAt(f, sx, sy) | goal `clampZ((goal so far or cam.z)*f)`, remembers the camera-space point under (sx, sy); ln z eases with `1 - exp(-14*dt)`, x and y computed so that point stays; ends within 0.2 % |
| wheel | `dy` px (lines x16, pages x H): `f = exp(-dy*0.0018)`, with ctrl `exp(-dy*0.01)` |
| turn(k) | `aTo += k*90deg`, ends flight and glide; each frame `a += (aTo - a)*min(1, 8*dt)`, snaps under 0.003 rad; the floor point at the screen's middle stays |
| whole-floor follow | set at turn() when no zoom is going and `z <= 1.1*fitZ`: each frame `k = min(1, 10*dt)` towards `fitZ` of the box *as turned now*, its centre x, centre y `+ (HUD/2 - 10 + lift)/z`; ends when the turn is over and z within 0.2 % |
| twist(a, sx, sy) | `a` is the hand's, `aTo = round(a/90deg)*90deg`, the floor point under (sx, sy) stays; untwist: turn() easing goes on |
| fitView(now) | to box centre x, centre y `+ (HUD/2 - 10)/z`, z = homeZ |
| flight | 0.55 s, x, y, z each linear in `e = t<.5 ? 2t^2 : 1-(2-2t)^2/2`; ends are given without the sheet's lift, which is added every frame |
| keys | `700*dt/z` per axis, drops a zoom going on |
| person kept in view | after the flight, each frame `k = min(1, 4*dt)` towards the point below |
| sheet cover(px) | `lift` eases to `cover/2` with `1 - exp(-dt/0.09)` (at once with reduced motion or under 0.5 px); `cam.y += step/z` unless a flight is on; a zoom's `sy -= step` |

Angle: `a` grows without limit; positive = clockwise on the screen (E, ⟳). Fingers turned clockwise turn the building clockwise (`TURN_SIGN = 1`).

What ends what: `stop()` (any press on the map, minimap press, editor press) ends flight, glide, zoom, follow, track. `stopPan()` (arrow keys, unfocus) the same but not the zoom. `zoomAt` ends flight and follow, **not** track: wheel while following a person keeps following. `turn` ends flight and glide, not track.

### 2.5 Golden numbers for tests **[run]**
Box `[-1000,-500,1000,500]`, centre (20, 15), W 1600, H 900, 60 frames a second, rubber on:
- fitZ 0.77, minZ 0.462; fitView: x 0, y 36.3636, z 0.77. At 440x950: fitZ 0.19, homeZ 0.608, y 46.0526.
- z 1, x 990, `pull(100,0)` → 1049.5; nine more → 1415.4241; ninety more → 2243.3363; then `pull(-100,0)` → 2240.6033.
- Let go at 1194.6226: after 6 frames 1078.4116, 12: 1031.5913, 30: 1002.066, home at frame 41.
- `glide(1000,0)` from 0: travels -405.14 px. `glide(2500,0)` from x -900: furthest -1052.21, rests at -1000.
- `zoomAt(1.5, 400, 300)` from (0,0,1): frame 1 z 1.088, x -32.3678, y -12.1379; done at frame 23: x -133.3333, y -50. Two calls at once: z 2.25.
- `flyTo(400,100,2)`: frame 8 z 1.1175, 16 z 1.4702, done at 33.
- `turn(1)` at z 2, (300,100): frame 1 a 0.2094, x 251.8619, y 129.0015; done at frame 44 at (-200, 150).
- `twist(0.5, 400, 300)` at z 2, (0,0): (96.3973, -38.7612), aTo 0; then `twist(0.9, ..)`: (193.177, -49.9534), aTo 1.5708.
- `cover(400)` at z 2: rests at y 100. Right held 1 s at z 1: x 700.

### 2.6 Flights to a room and to a person
**Room** (`names.js:75-111`): end both floors; `key = nameKey(name)`; the shown floor is searched first, then the others; `setFloor` if on another. Box in camera space of the four corners of *every* room with that name: x as is, y from `Y - WALL_H*ZPX` (38.4 px) to `Y`.
```
side = W >= 900 ? 330 : 0
fit  = min(2.4, (W - 120 - side)/(x1-x0), (H - HUD' - 170)/(y1-y0))      HUD' = max(76, covered)
z    = max(fit, min(cam.z, homeZ))
flyTo((x0+x1)/2 + side/2/z, (y0+y1)/2, z)
```
Then the plate's card opens (`plateHover = name`) and `focusRoom(name)`. Returns the room's own name or false.

**Person** (`trackPerson(rb, close)`): `close` = 1.8 by a click, 2.2 by search, link, «мой персонаж». End both; floor of the person: 0 when gone or out, on the flight `s > 0.5 ? 2 : 1`. Point = `px(i, j, h)` moved up by `0.45*ROBOT_H = 36.28` px. `flyTo(point, max(cam.z, close))`, then kept on it. When they are gone: tracking ends, and so does the follow.

**Let go** of a person: when tracking has ended for any reason (drag, arrows, a press on the map), when they leave the building, by Escape, by any `letGo`. Of a room: by the same plate, a click elsewhere, Escape, 0, F, 1, 2, another floor shown. Dimming goes 0..1 in 0.22 s, smoothstep, to 0.5 darkness (drawing: focus area).

### 2.7 Both floors (`both.js`, `building.js:77-168`)
- Parting: 760 ms, `e` 0..1 linear in time (dt at most 100 ms), eased `t<.5 ? 4t^3 : 1-(2-2t)^3/2`.
- `full` = the lift at which the second floor's bottom is 26 px over the first's top on the screen: `max(0, b2.bottom + 26 - b1.top)` with the floors a bare storey apart. **[run]** 1035.5 px (43.1 tiles) in q0, 1219 q1, 1051 q2, 1224 q3; whole pair 2428 x 2245 (q0) or 2153 x 2602 (q1), fitZ at 1600x900 0.345 / 0.297.
- Style 2 (entered from, or going back to, floor 2): lift = `full*ease(e)`. Style 1: lift = `full + (1 - ease(e))*far`, `far = 1.15*H/min(cam.z, homeZ) + (b2 height)/2`: the second floor comes from over the screen.
- The camera's box while *asked for* = union of both at full lift, `whole = true` (no closer phone home). On leaving it is the one floor's box at once.
- Enter: not in the editor, not in the first moments, both floors made; `unfocus()`, tip and card off, `fitView(calm)`. Leave to n: if n is not the shown one, it is made the shown one with the picture unchanged (2.8), kept in `office-v2-floor`, then `fitView(calm)`.
- `endBoth()` (floor set, place flown to, editor opened): at once, frames cross-faded.
- By the wheel: only when `cam.z <= 1.003*minZ`, no ctrl, dy > 0, not in the editor. Sum of dy over events less than 500 ms apart; at 260: enter, and for 700 ms (each further outward event +250 ms) outward wheel is ignored.

### 2.8 The shown floor swapped without moving the picture **[run, 4.5e-11 px]**
Old shown s, new shown n, `k = n === 1 ? 1 : -1`:
```
shift = px_s(UNDER*M*k) - px_n(0,0)      (px_f: projected round floor f's centre)
cam.x -= shift.x;  cam.y -= shift.y + k*(STOREY*ZPX + lift)
```

### 2.9 Floor change (`app.js:455-483`, `floorbuild.js:48-67`)
Nine marks of the first floor's part (0.1, 0.5, 0.9 across `LOWER_PART` = 5.1, 8.68, 24.99, 19.6 m) are taken on the screen before and after; `fitOf` = least squares scale and shift. Camera set to the new fit, then moved back so the first floor stays where it was: `cam.x += ((W/2)*(s-1) + tx)/z`, `cam.y += ((H/2)*(s-1) + ty)/z`, `z /= s`, then a 0.55 s flight to the fit. With the frames faded instead (reduced motion, checks): no flight.
**[run]** at 1600x900: s = 1.055 (q0, q2), 1.053 (q1, q3) with the stretch, worst mark 13.5 px off. Without the stretch s = 1.031 / 1.029 (exactly the ratio of the fits), 0 px off.

### 2.10 Texts of the tip (`input.js:117-161`)
Two lines: `b` title, `span` text; dot colour `--dot`.
- Staff: name / `{role} · {room}` (no dot-part without a room name); `#34d399`.
- Worker, visitor's own person: the person's name (`Клинер`, `Техник`, `Робот`, or the visitor's). Named teacher or lesson teacher: their name. Other teacher `Учитель`, else `Студент`.
- Second line for all these: `{это вы · }{room}{ · на уроке}{ · идёт}`.
- Dot: own person, teacher, lesson teacher: their colour or `#f59e0b`; else `#818cf8`.
- Vase: `Ваза с цветами` / `нарисована в коде · Аудитория 3`, `#f472b6` (dead: see Open questions).
- Place: left `clamp(x+14, 4, W-w-6)`; top `y+14`, or `max(4, y-h-10)` where it would reach the bottom `HUD'` px. Hidden for the person followed, over a plate, in the editor, with both floors.

---

## 3. New architecture

### 3.1 MapControls: what it does and does not
Measured by driving three-stdlib 2.36.1's `MapControls` (what drei 10.7.9 mounts) with synthetic events on this camera **[run]**:

| Behaviour | MapControls with an orthographic camera at 30 deg |
|---|---|
| drag (default) | hand 100,100 px → map 100,**50**: it pans along the ground without undoing the foreshortening. Right only with `screenSpacePanning`, which lifts the target off the floor (2.9 tiles for 100 px at zoom 0.7), so it must be slid back along the view line |
| `enableDamping` | the map follows at 12 % of the hand each frame: it lags; inertia depends on the frame rate |
| wheel | the same step (x1.0526) for a deltaY of 4 and of 400; not smooth. Trackpads fly |
| Shift/Ctrl + left drag | turns into rotate; with rotate off, nothing moves. The editor's text promises «Shift или правая кнопка тянут карту всегда» |
| two fingers, one lifted | the remaining finger moves nothing until lifted |
| rubber edge, limits, twist to quarters, one-finger zoom, flights | none |

**Recommendation:** gestures are ours (a port of `input.js` over a pure camera model); `MapControls` is mounted **disabled**, only as the holder of `target` in the tree (or not at all: it adds nothing else):
```tsx
<MapControls ref={controls} makeDefault enabled={false} enableDamping={false}
  minPolarAngle={Math.PI/3} maxPolarAngle={Math.PI/3} />
```
Its `update()` runs in its own `useFrame(-1)` and only repeats the same `lookAt`; so the rig must set `target` *and* `position` before that (our priority is -100). If the lead insists on MapControls doing the drag: `enableRotate={false} enableZoom={false} screenSpacePanning`, all three mouse buttons `PAN`, `touches={{ONE: TOUCH.PAN}}`; `onChange` turns the target's move into camera space, puts it through `model.pull`, and writes the pose back; Shift-drag, the second finger, the lifted finger, wheel and glide still have to be ours, and both listeners then see every press. Not worth it.

### 3.2 Modules
Layer `view/` (no three.js, no React; tested by vitest):
```ts
// view/camera/projection.ts
export const PX = 30, ZPX = 24, ROBOT_H = 80.625;
export const WORLD_ZOOM = PX * Math.SQRT2;
export const HEIGHT_SCALE = ZPX / (PX * Math.sqrt(1.5));
export const ELEVATION = Math.PI / 6, AZIMUTH0 = Math.PI / 4;
export type V2 = [number, number];
/** the turn now and the shown floor's centre; one mutable object of the page */
export interface Turn { c: number; s: number; cx: number; cy: number }
export function setTurn(t: Turn, a: number, centre: Vec2): void;
export function project(t: Turn, i: number, j: number, h: number, out: V2): V2;      // camera space
export function groundAt(t: Turn, X: number, Y: number, h: number, out: V2): V2;     // back, at height h
export function nearness(t: Turn, i: number, j: number): number;                     // u + v

// view/camera/model.ts : the port of camera.js, same state (old units), same numbers
export interface Cam { x: number; y: number; z: number; a: number; aTo: number }
export interface CameraEnv {
  W: number; H: number;
  /** the floor's box for the turn `a`, written into out; false: no floor. whole: both floors asked for */
  box(a: number, out: Float64Array): boolean;
  readonly whole: boolean;
  readonly calm: boolean;
  turn: Turn; centre: Vec2;
}
export type TrackPoint = (out: V2) => boolean;    // false: gone
export class CameraModel {
  constructor(cam: Cam, env: CameraEnv);
  fitZ(): number; minZ(): number; homeZ(): number; clampZ(z: number): number;
  resize(W: number, H: number): void;             // fitted within 2 % before → fitView(true)
  move(dt: number): void;                         // before the people are placed
  settle(dt: number): void;                       // after: follow, track
  fitView(now?: boolean): void;
  flyTo(x: number, y: number, z: number, track?: TrackPoint | null): void;
  zoomAt(f: number, sx: number, sy: number): void;
  setZoomAt(z: number, sx: number, sy: number): void;   // at once: pinch, one-finger zoom
  turn(k: -1 | 1): void; twist(a: number, sx: number, sy: number): void; untwist(): void;
  pull(dx: number, dy: number): void; hold(on: boolean): void; glide(vx: number, vy: number): void;
  stop(): void; stopPan(): void; cover(px: number): void; lookAt(X: number, Y: number): void;  // minimap
  readonly keys: Set<"left" | "right" | "up" | "down">;
  readonly covered: number; readonly tracking: boolean; readonly following: boolean;
  readonly moving: boolean;                       // anything on its way (checks, quality metering)
  toScreen(X: number, Y: number, out: V2): V2; toCamera(sx: number, sy: number, out: V2): V2;
}

// view/camera/bounds.ts
export function floorHull(floor: FloorModel): Float64Array;              // i,j pairs; made once per floor build
export function hullBox(t: Turn, hull: Float64Array, h0: number, out: Float64Array): Float64Array;
export function bothBoxes(...): { b1: Float64Array; b2: Float64Array; full: number };   // 2.7
export function swapShift(...): void;                                     // 2.8
export function fitOf(a: Float64Array, b: Float64Array): { s: number; tx: number; ty: number } | null;

// view/camera/places.ts : goRoom / trackPerson / floorOfPerson of 2.6
// view/both.ts         : on, e, style, far, tick(dt), lift(), enter(), leave(n), end()
// view/focus.ts        : room {key, floor, on, v}, person; focusRoom, followPerson, unfocus, dim(), tick(dt)
// view/screen.ts       : what is drawn in pixels, for picking: plates: PlateBox[], plateCount, cardBox, hoverAt, plateHover
```
Keep the camera's state in the old camera-space units. The plates, minimap, viewers' dots, snow, focus outline and the checks all compute with it; the limits and fits are boxes in it.

Layer `scene/`:
```tsx
// scene/camera/CameraRig.tsx : no draw calls
<Canvas id="map" orthographic camera={{ manual: true, near: 1, far: 400 } as never} ...>
export function applyPose(cam: Cam, t: Turn, W: number, H: number, three: OrthographicCamera, target: Vector3): void;
```
`applyPose` is 2.2 written out: frustum from W, H (updateProjectionMatrix only if zoom or size changed), `target` and `position` set, `rotation.set(-ELEVATION, AZIMUTH0 + cam.a, 0, "YXZ")`, `updateMatrixWorld()`. `manual: true` keeps fiber from writing the frustum on its own schedule.

```ts
// scene/input/gestures.ts : pointer, wheel, dblclick on the map's element
export function attachGestures(el: HTMLElement, model: CameraModel, act: GestureActs): () => void;
export interface GestureActs {
  tap(sx: number, sy: number, touch: boolean): void;  hover(sx: number, sy: number): void;  leave(): void;
  editor: EditorHook | null;        // down returns true when it takes the press
  bothByWheel(dy: number, e: WheelEvent): boolean;
}
// scene/input/keys.ts : attachKeys(model, commands)
// scene/input/pick.ts : no three.js, no allocation
export function personAt(sx: number, sy: number): Person | null;
export function plateAt(sx: number, sy: number): { key: string; card: boolean } | null;
export function floorAt(sx: number, sy: number): 0 | FloorNo;
export function groundUnder(sx: number, sy: number, out: V2): boolean;  // editor, viewers
export function itemAt(sx: number, sy: number): string | null;
// scene/input/hover.ts : what the tip says; writes view/screen.ts and store.tip only when it changes
// scene/FrameDriver.tsx : the frame's order, 3.4
```
`ui/`: `Hud`, `Tip` (class `tip`, `hidden`, `pop`), `Minimap`, `sheet` call `commands.*` (`setFloor, showBoth, endBoth, turn, zoom, fit, letGo, goRoom, goPerson, followPerson, forget, cover` exist in `src/view/commands.ts`; add `lookAt(X, Y)` for the minimap).

The element: `<Canvas id="map">` puts the id on fiber's wrapper `div`; its inline `position: relative` must be overridden (`style={{ position: "fixed", inset: 0 }}`). Then `e.target.id === "map"` (`viewers.js:210`) must become `closest("#map")`. Anything drawn over it (label canvas) has `pointer-events: none`. Put the old `aria-label` on it.

### 3.3 Picking: all screen-space or analytic, no Raycaster
| Thing | Test (old rule kept) |
|---|---|
| card, plate | rectangles in CSS px as drawn; the card first, then the **last** plate drawn that holds the point |
| person | circle: centre `(X, Y - h/2)`, radius `h/2` camera px, `h` = 80.625 standing, 67.725 sitting; of those hit, the greatest `u + v`. Only people of the shown floor, in the building, drawn (not on the flight, not of the other floor, not of the part below). Things in front do not hide them from the pointer |
| vase | circle (dead code) |
| floors in "both" | bounding rectangles of both at the lift now, the second first |
| editor item | the pixel's ray against each custom item's box, below |
| floor point | `groundUnder` = ray against y = 0 |

Ray in plan coordinates: `P(h) = g + h*d`, `g = groundAt(X, Y, 0)`, `d = (0.8(c+s), 0.8(c-s))`, h in tiles. Against `Raycaster` + `Plane`: 1.4e-13 tiles **[run]**. Item box: `ci ± (L/2 + 0.05)`, `cj ± (D/2 + 0.05)`, h from 0 to its height (flat 0.03; piece `box` `(H||20)*0.03*1.6`; else `(PIECE[piece].h || 0.9)*1.6`): slab test. The winner: greatest `(flat ? 0 : 1000) + nearness(ci, cj)`. The old code stepped h by 0.2 tiles; the slab is the same without gaps.

Why no meshes: about 150 circles tested 8 times a second cost nothing, and a raycast would change what is hit (a person behind a desk is pickable today). Give no scene object an `onClick`/`onPointer*`: fiber then has nothing to intersect.

### 3.4 One frame (`FrameDriver`, one `useFrame(cb, -100)`)
```
dt = min(0.1, delta)
1 model.move(dt)
2 editor's pending items → floor rebuilt (once a frame at most)
3 sim clock advance (fixed 100 ms steps), people sampled at renderTime into typed arrays
4 both.tick(dt) → place of the other floor's group
5 setTurn(cam.a); model.settle(dt)      (track reads the sampled positions, not the sim's last step)
6 focus.tick(dt)                         (room let go if its floor is not shown; person if gone or not tracking)
7 applyPose
then priority 0: people, labels, snow, minimap read the same cam;  composer at 1
every 120 ms, if hoverAt: hover(...)
```
Old order: `app.js:370-410`. One driver rather than priorities spread over components.

### 3.5 Floor change with the new model
`setFloor(n)`: end both; marks before; shown = n; `cam.a = cam.aTo =` nearest quarter; `fitView(true)`; marks after; `fitOf`; camera moved back by 2.9; `flyTo(fit)`; keep the floor; editor of the old floor shut and the new one's opened if it was open. **`setFloor(n, { keep: true })`** for a followed person: 2.8's swap instead of a fit, tracking left on, zoom kept.

---

## 4. Traps

1. **Do not port the global turn and centre** (`setTurn`/`setCentre`/`setStretch` mutated and put back round every draw). One `Turn` for the shown floor; other floors are groups.
2. **Do not port writes into the people** (`rb.hit`, `rb.at`, `rb.d`, `rb.z`, `rb.was`): the scene only reads the sim. Picking computes from the sampled positions.
3. **The old site loses a followed person who takes the stairs.** `trackPerson`'s point calls `setFloor`, which with `floorBuild` calls `camera.flyTo(home)`, and that sets `track = null`. Reproduced **[run]**: tracking false on the next frame, the camera goes to the whole floor. With frames faded (checks, reduced motion) it works, so the checks do not see it. The comments say it should follow: port the intention (`keep: true`).
4. **Following uses interpolated positions.** The sim steps at 10 Hz: tracking raw positions shakes the whole picture.
5. `min(1, 8*dt)`, `min(1, 4*dt)`, `min(1, 10*dt)` depend a little on the frame rate. Keep for parity at 60; the golden numbers assume it.
6. Pull must be applied in the event, not saved for the frame, or the hand's place on the floor drifts at the edge.
7. `homeZ` and not `fitZ` for opening, fit and resize; `fitZ` for `minZ` and whole-floor follow. On a phone at home zoom (3.2x) a turn is round the middle, not a follow.
8. The sheet's lift is in `cam.y` all the time; flights' ends are without it. Forgetting one of the two puts rooms under the sheet.
9. Tap order matters: phone panel shut → sheet beside → hover → both → plate → person → let go. `hover()` must run before the let-go, and let-go must look again at what is under a *mouse* so an open card does not blink (`input.js:84-87`).
10. `pointercancel` is not a tap. `pointerleave` clears the hover only for a mouse (a finger's tip must stay).
11. Wheel listener `{ passive: false }`; `touch-action: none` on the map.
12. Two gesture handlers on one element (ours and an enabled MapControls) both move the camera: MapControls stays disabled.
13. `W`, `H` for the model and the frustum must be the same numbers in the same frame, from `useThree(s => s.size)`; hence `manual`.
14. Per frame: no arrays, closures, `Math.hypot`, `[...values()]`; `out` parameters everywhere. The old hover built DOM nodes 8 times a second: compare first, write only on a change; the tip's position goes straight to its style.
15. Level of detail and label sizes go by `cam.z` (camera distance is constant).
16. Moving the other floor's group (both floors) makes a shadow map taken once wrong: the shadows area must take it anew or keep one per floor.
17. The checks read `__office.cam.{x,y,z,a}`, `camera.fitView/fitZ/stop/tracking`, `setFloor`, `look(a,i,j,z,h)`, `world.n`, and module state (`focusedRoom`, `focusDim`, `focusedPerson`, `plates`, `cardBox`, `hoverAt`, `plateHover`, people's hit circles, `bothOn/bothShown/bothLift/bothGeom`). With `?test`, publish all of these on `__office`: there are no `/v2/*.js` modules to import any more.

Tests to write: 2.2 against 2.1 (all quarters), all of 2.5, 2.8, slab against a plane, `fitOf`, both's wheel counter, tap/hold/twist sequences on a fake element.

---

## 5. Open questions

1. **MapControls.** The decision says MapControls; measured, it can do correctly none of the old behaviours but a plain drag. Recommend: own gestures, MapControls disabled or left out. Needs the lead's yes.
2. **Vase.** `makeVase` is called nowhere; `vaseHit` is always null. Recommend leaving out the vase, its tip and its texts.
3. **Right button.** The old page drags with it and then the browser's menu opens. Recommend `preventDefault` on `contextmenu` only after a drag of more than 6 px.
4. **Right or middle click counts as a tap** (selects a room). Recommend keeping taps to `button === 0`; not visible to anyone who does not try it.
5. **Low quality:** the old light version did not turn. The new Low is the same scene: turning stays on, and the first-visit card keeps its Q/E line.
6. **Stretch** of the first floor's part under the second: needed, since without it the flight of floor 1 (x 16.475..17.575 m) and the opening of floor 2 (17.5..18.51 m in floor 1's plan) are about 1 m apart. With it a followed person's point jumps about 1.6 tiles at the change of floor; tracking eases it out in about a quarter second. Storeys area decides; the camera works with either.
7. Box of 2.3: numbers in the table take walls as ±0.11 tiles round rooms; the real wall boxes come from the floor model and may differ by a pixel or two.
