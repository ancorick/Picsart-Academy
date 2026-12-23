# 17. Checks: how the site is verified, before and after the rewrite

Old code: `tools/check.mjs` (CK, 1156 lines), `tools/stamp.mjs`, `frontend/v2/app.js` (the `__office` hook), `frontend/v2/snow.js` (`__snow`).
Already written for the new site: `new/tools/parity.mjs` (PR), `new/tools/lib/chrome.mjs` (CH), `new/tools/lib/stand.mjs` (ST).
Marks: **[run]** measured by me (node, or pictures already in `new/tools/out/parity`), **[deduced]** read from code, not run, **[proposed]** a number I chose. No browser was started for this spec: code blocks for the page are **not run**.

What this area gives:

| tool | question it answers | runs on |
|---|---|---|
| `npm test` (vitest) | are the rules right (plan, sim, wear, camera numbers) | node |
| `tools/check.mjs` | does the page work (real clicks, keys, fingers) | new; old with `--site old` |
| `tools/parity.mjs` | does it look and read the same | both side by side |
| `tools/bench.mjs` | how fast, how heavy | new; old with `--site old` |
| `tools/golden.mjs` | writes the numbers of the old code that must stay equal | old modules in node |

---

## 1. What it does: every old check

Run: `node tools/check.mjs [--backend URL] [--old] [--one] [--only NAME]`, env `CHROME`. Pages run side by side, `min(4, floor(cores/3))`, at least 1 (CK:55); a page may take 300 s (CK:56). Window 1600x900, phone 440x950, DPR 1, `mobile: false`. Address `/?test[&old][&backend=]` (CK:164). Its server answers 404 for a missing file and remembers it, except `/_vercel/` (CK:155); `&lost=FILE` cuts the connection for that file during the first 8 s (CK:147). A page is ready when `__office.view` is there and `#boot` is gone, up to 30 s. Any exception or `console.error` fails the page (CK:~983). `p.still()` = the same `[x, y, z, a, bothLift()]` for 6 frames in a row, 30 s at most (CK:1037).

- [ ] 1. **Scripts parse** (CK:72): `node --check` on every script of `frontend/`, `backend/lib`, `server.js`.
- [ ] 2. **Backend's own checks** (CK:90): `backend/check.mjs`, 120 s; skipped without `backend/node_modules`.
- [ ] 3. **Page "the long run"** (CK:176):
  - as the page opens everybody at a chair sits on it: per floor more than 5 sit, 0 stand at a chair (people not moving, not workers, within 0.3 tile of a chair of the plan);
  - two floors, at least 45 people each (really 55 and 48);
  - SWEEP (CK:995) gives no error: floor 2, floor 1 (2.5 s each), 3000 steps of 0.1 s of both floors and the stairs, `[data-act=time]`, `#tb-slider` = 600, 990, 1100 with a bubbling `input` (900 ms each), `.tb-now`, `[data-act=admin]` open 1.2 s and shut, `[data-act=left]` x4, `in`, `out`, `fit` (700 ms each), floor 2 `right` x4, floor 1, `.tb-close`; then `[data-act=in]` must raise `cam.z` within 10 s;
  - stairs, an absent student of floor 2 (CK:1105): is seen `up > flight > down > away > down > flight > up`, comes back, no copy left; largest step between two looks < 0.3 m, largest at a change of place < 0.6 m;
  - stairs, a floor 2 teacher with a lesson on floor 1: teaches, is home again, the name on exactly 1 person at the end and at most 1 at every moment;
  - pictures `floor1.png`, `floor2.png`.
- [ ] 4. **"a link to a room"** `&room=Alan%20Turing` (CK:219): floor 2, that room focused, `z > 1.3 * fitZ`; the lessons' panel `.now` is there; no errors.
- [ ] 5. **"the wardrobe's address"** (CK:237): the row of states (dialog open, `wardrobe` in the address) over open, shut, back, forward is exactly `open+,shut-,open+,shut-,open+,shut-,1,open+,shut-,open+,open+,shut-,open+,open+,shut-` (`1` = history grew by one). Pressed: `#settings-btn`, `[data-open=me]`, `.wd-shut`, `requestClose()`. The steps themselves: 14-ui-wardrobe-editor.md.
- [ ] 6. **"a link to the wardrobe"** `&wardrobe` (CK:271): open; open after a reload with the same address; `history.back()` shuts it and drops `&wardrobe`.
- [ ] 7. **"one's own person"** (CK:292): things put on through `[data-tab]`, `[data-thing]`, `.wd-dots.on [data-color]`; undo and redo (`aria-label` «Отменить», «Вернуть»), `.wd-strip` leaves «без вещей» and is disabled; saving with only one name adds nobody and `#wd-last-err` is not empty; saved, the person appears within 1 tile of the main door as `Арам Петросян,jeans:blue,hoodie:red,headphones:black,false` and is the same after a reload.
  - wardrobe data: each of the 53 things has its json (at least 60 keys in `s`, some `f`), its sheets `-s`, `-stand` and one a side, exactly 5 colours, all known; each of the 21 looks goes on whole;
  - everyone has a look of their own, the same at every visit: more than 20 people, the list equal after a reload, more than 3 different numbers of things.
- [ ] 8. **"a lost picture"** `&wear=hoodie:red,jeans:blue&lost=hoodie-s.webp` (CK:370): all people are drawn at once without the hoodie, later all dressed; the file's connection was cut exactly once.
- [ ] 9. **"the lessons"** (CK:388, 1060): 12 min of 4 lessons on floor 1 by hand (7200 steps of 0.1 s, `setLessons` every 4 s; at step 2410 12 people of floor 2 come up): somebody at each (more than 3 rooms, all > 0), nobody leaves one, at most 2 outside their room, never two in one place (0.3 tile). Then the admin panel is opened, which makes the floor anew: more than 50 people kept, nobody moved by more than 4 tiles, nobody who sat stands.
- [ ] 10. **"the editor"** (CK:408, 996, 1017). Chairs, both floors, each 4th own chair: taken away, its place goes and no other; moved by 0.3 m, exactly 1 place on it; all put back, the count is as before; more than 5 tried. Panel, both floors: first `.ha-item` chosen, copy / turn / remove (`.ha-sel .ha-row button` 1, 0, 2) make the floor anew 3 times, more than 100 solids each time, items +1 and back, length and width change places.
- [ ] 11. **"the hand"** (CK:434): at 2.5x zoom a drag of 160,80 px moves the camera by more than 50, 25; wheel -400 zooms by more than 1.3; ArrowRight moves by more than 5 and stops when let go; key 2 shows floor 2; somewhere on the floor (20 px grid, x 300..1300, y 200..760) the mouse shows `.tip`.
- [ ] 12. **"looking closely"** (CK:488): click on the plate «Kitchen»: focused, dimming 1, `z > 1.3 fitZ`; Escape: free, dimming 0; click on a standing person: followed, the camera tracks, `z > 1.3 fitZ`; a drag lets go.
- [ ] 13. **"both floors at once"** (CK:545): key Digit3 (also typed «փ»): both boxes inside `[0, 0, W, H - 76]`, floor 2's bottom above floor 1's top + 1 px; click on floor 2 opens it; key again, Escape returns to the floor before.
- [ ] 14. **"the search"** (CK:592): Ctrl+K opens `.search` with the field focused; `turing` gives a first `.sr-list li` beginning «Alan Turing»; Enter: floor 2, focused, `z > 1.3 fitZ`, search shut. `html.night` is there at 22:30 and at 12:00.
- [ ] 15. **"snow"** `&snow=1` (CK:627): spread of x (5 %..95 %) of the flakes > 300 px; zoom x5 for 1.5 s and back: within 1 s again > 0.8 of it.
- [ ] 16. **"snow, both floors"** (CK:651): entered from either floor: > 100 flakes, <= 2 % land outside both floors (pad `70 * z`), each floor gets > 15 %.
- [ ] 17. **"a phone"** (CK:675): no errors; the first moments: ink = share of pixels that are not sky; still picture > 0.1, two frames after `intro()` < 0.15 of it, at 0.9 s more than at the start, at the end within 5 %, over within 5 s more.
- [ ] 18. **"a phone's fingers"** (CK:717): a tap on a plate focuses the room and opens its card; a tap on nothing shuts both; a mouse over a person shows the tip; a finger put elsewhere hides it and leaves no standing pointer.
- [ ] 19. **"a phone's double press"** (CK:759): two taps 60 ms apart on `.wd-shut`: the wardrobe shuts and only one click is heard under it; a tap later is heard.
- [ ] 20. **Every file asked for is there** (CK:803).

Never covered: `schedules/`, `admin/`, `?lq`, the viewers' count, logs, phone sheets, small map, morphing panels, loss of the WebGL context, reduced motion, turning, the hour's light, memory.

`tools/stamp.mjs` (build step of the old site): adds `?v=<commit>` to every script and style address and `modulepreload` links to the main page. Vite's hashed names and its own preload do both: **not ported**. The hosts' build command changes to `npm run build`, folder `dist` (15-pages-api.md).

---

## 2. Data and formulas

### 2.1 The old hook
`frontend/v2/app.js:588-615`, only with `?test`:
```js
__office = { worlds, flyers, flightSteps, STAIR, M, cam, camera, setFloor, marks, intro: () => startIntro(true), get view, get world, look(a, i, j, z, h = 0) }
look: camera.stop(); cam.a = cam.aTo = a; setTurn(a); [x, y] = px(i, j, h); cam.x = x; cam.y = y; cam.z = z
```
`__snow(ground)` (`snow.js:238`): screen `[x, y]` of each flake, or of the point it will land on. `__gl` (`gl/gl.js:198`): renderer, scene, camera. `?test` also switches off the first moments (back with `&intro`), the greeting, the light version (`features.js:114`).

Old checks also import modules that the new build does not have: `focus.js` (`focusedRoom`, `focusDim`, `focusedPerson`), `state.js` (`app`: `plates`, `cardBox`, `plateHover`, `hoverAt`, `tip`, `W`, `H`, `HUD`, `pickedAt`, `buildFloor`), `both.js` (`bothOn`, `bothShown`, `bothLift`), `building.js` (`bothGeom`), `gl/gl.js` (`frame(true)`), `intro.js` (`introTick`), `wear.js`, `/house-floor.js`.

### 2.2 Spaces used by all tools
Camera space of the old map, px at zoom 1, for the turn `a` about the shown floor's centre `CX, CY`:
```
x = i - CX, y = j - CY;  u = x cos a - y sin a;  v = x sin a + y cos a
X = (u - v) * 30;   Y = (u + v) * 15 - h * 24
sx = W/2 + (X - cam.x) * cam.z;   sy = H/2 + (Y - cam.y) * cam.z
```
`M` = 1.6 tiles in a metre, `HUD` = 76 px, `cam.z` at most 5, a robot is 80.625 px high at zoom 1 (0.84 of it sitting). How three.js gets the same picture: 03-camera-input.md. **The hook speaks this space only**: `cam` is the live `{x, y, z, a, aTo}` of `view/camera`.

### 2.3 The bug in today's parity.mjs: pictures of nothing pass
`STOP` holds the page's clock at 60000 (ST:36), at a moment when it really shows about 12000. For scenes that press something, PR then calls `__hold(null)`: the clock goes **back** by 48 s. `app.js` takes `dt = min(0.1, now - last)`, i.e. -48, the camera's flight runs backwards. **[run]** (old `camera.js` in node, one frame of dt -48): `cam.y` 553929, `cam.z` 2590; 2.5 s later `z` still 2327. So `both-old.png` and `both-new.png` are both empty sky and the scene passes with 0.000 %. Same for every scene with `js` that ends in a flight.

Fix in ST `BEFORE` (time never goes back, `__hold(null)` goes on from the held moment):
```js
let shift = 0, hold = null;
const at = () => hold ?? now() + shift;
performance.now = at;
window.requestAnimationFrame = f => raf(() => f(at()));
window.__hold = t => {
  if (t === null) { if (hold !== null) { shift = hold - now(); hold = null; } }
  else hold = Math.max(t, at());
  return hold ?? at();
};
```
Both pages get one value: `T = 1000 * (Math.ceil(max(at of page 1, at of page 2) / 1000) + 1)`.

Other faults of it, all to be fixed in the rewrite of the tool:

| # | fault | fix |
|---|---|---|
| P2 | nothing checks that the old picture shows anything | FAIL when less than 20 % of the old picture differs from the sky (`#16233b` x tint) for map scenes |
| P3 | `GIVE` finds people by id per floor: who is on the other floor or on the stairs is lost silently; ids repeat on the two floors | key `floor/id` fixed at page load; people of the page who are not in the list are hidden; the counts must agree or the scene fails |
| P4 | limit 0.05 % of pixels | right for DOM scenes, meaningless for the map with another renderer: 2.5 |
| P5 | scenes `light`, `old-map`, `old-map-turn1` | drop (not ported) |
| P6 | `sleep(5000)` after opening, `sleep(1800)` between looks | `settled()` + "two pictures in a row are equal" (3.5) |
| P7 | standing people turn one side (1/8) in 70 ms of the clock (`masterwalk.js:92-102`); held, they never finish turning after `look` | step the held clock 10 times by 100 ms, a frame each, before the picture |
| P8 | only the new page's errors are looked at, and "Failed to load resource" is dropped | also `site.missing` (404s) of the new page |
| P9 | animations and transitions are off by CSS, but WAAPI (`morph`) and `setTimeout` go by real time | wait until `document.getAnimations().length === 0` |

### 2.4 How far apart two renderers of the same scene are
**[run]** Measured on pictures that are in `new/tools/out/parity`: the old WebGL map against the old 2D map, which the owner accepted as the same. This is the yardstick. People stood in different places in them.

| measure | floor 2, turn 0 | floor 1, turn 1 | another turn / the same page again |
|---|---|---|---|
| pixels with a channel off by > 12 | 11.82 % | 7.29 % | 0.00 % (mechanical copy) |
| ΔE76 of the mean colour of 32 px tiles: p50 | 0.75 | 0.57 | day against evening: 14.95 |
| p75 | 1.57 | 1.70 | |
| p90 | 4.30 | 4.05 | |
| p95 | 6.69 | 6.84 | |
| edges (Sobel > 120) of one found within 2 px in the other, both ways | 0.979, 0.976 | 0.966, 0.981 | |
| outline of the building (flood of the sky from the border, tolerance 4): IoU | 0.9992 | 0.9994 | another turn: 0.57 |
| outline, left border: median / p95 / largest offset | 0-1 / 1 / 2 px | | |

People do not change the outline (IoU 1.0000 with and without them). "Something is missing here": edge recall per 48 px tile that has at least 60 edge pixels. Between the two old renderers 2 of 317 and 2 of 250 tiles are under 0.5 (people who had moved); with all people taken away 13 are under 0.7 and 20-23 under 0.8. So it finds a missing chair.

### 2.5 What must be equal, and how near
**Exactly equal** (a difference is a bug):
- the plan of both floors: rooms, 91 and 81 seats, 130 and 97 spots (bare plan **[run]**; with the standard items see 10-floor-plan.md), default items, chairs' places after an edit;
- wear: 53 things, 21 looks, colours, `lookOf(id)` of every person (e.g. `lookOf("student-1")` = `rain-boots:red` **[run]**); a person's wear in the page by `floor/id`;
- 55 and 48 people;
- `cam` after `look(...)`: the same five numbers (it is the same formula); `project(i, j, h)` within 0.01 px;
- the set of rooms' plates and their texts; the picture's name of every given person (`front-left-sit`, `right-walk3`, ...);
- every text and `aria-label` of the DOM, the order of focus, `disabled`, `hidden`, the row of the wardrobe's history;
- storage keys and what is in them (15-pages-api.md, 12-ui-shell.md).

**Not equal by decision:** the sim's life itself. 11-sim.md changes the order of choices (8 path searches a step, no ghosts), so the same seed gives another life than the old code. The old crowd is deterministic for a seed **[run]**, but a trace against it is of no use. Instead: the new sim against itself (11-sim.md test 15) and against these bands **[run]** (old crowd, bare plans, 5 seeds, 20 min, no lessons, step 0.1 s):

| | floor 1 | floor 2 |
|---|---|---|
| walking at a moment, mean | 13.9-14.6 % | 9.7-10.8 % |
| walking, largest | 31.6-35.3 % | 23.4-27.9 % |
| sitting, mean | 80.9-82.4 % | 85.4-86.9 % |
| walks a person begins in a minute | 0.63-0.66 | 0.64-0.67 |
| tiles a walk | 16.8-17.1 | 11.6-12.6 |
| people on the floor, from the start's | -6 .. +6 | -6 .. +5 |

Accept in the new sim: means within a quarter of the band's middle.

**Within a tolerance** (all **[proposed]**, from 2.4):

| what | how measured | limit |
|---|---|---|
| camera after `fitView(true)` | numbers | x, y 0.1; z 1e-4 |
| rooms' plates | box from `plates()` | centre 1 px; height 1 px; width 1 px with the same font, else 6 % |
| people given by `give` | `people()` | feet 0.5 px, height 0.5 px, hit circle 0.5 px |
| DOM boxes (`getBoundingClientRect` of every element with an id or a `data-` attribute) | numbers | 0.5 px |
| panels, map hidden in both | pixels off by > 12 | 0.05 %; logs 3 % (times) |
| outline, `show({ people: false, labels: false, post: false, shadows: false })` | flood fill | IoU >= 0.998; p95 <= 1 px; largest <= 3 px |
| colour, bare (post and shadows off) | ΔE76, 32 px tiles | p50 <= 2, p75 <= 4, p90 <= 8 |
| colour, bare, a room's floor (the room's rectangle shrunk to 0.9, through `project`) | ΔE76 of the mean | each room <= 4 |
| colour, bare, whole picture | mean of L, a, b | 1.5, 1, 1 |
| colour, as a visitor sees it (High) | the same | p50 <= 5, p75 <= 8, p90 <= 14; a room <= 6; means 3, 2, 2 |
| edges, bare | within 2 px, both ways | warn < 0.90, fail < 0.85 |
| something missing, bare | 48 px tiles with recall < 0.5 | warn: listed with the room's name; fail when more than 3 % of the tiles |
| High against Low of the new site, bare | as "bare" | p50 <= 1 |

ΔE76: sRGB → linear → XYZ (D65) → Lab, Euclidean distance; a tile's colour is the mean of its **linear** pixels. Skip tiles where more than 60 % is sky in both.

What is meant to differ and must not be "fixed" to pass: soft shadows and glow (as a visitor sees it), furniture behind a wall now hidden by depth, snow under the plates (06), a hop's shadow staying on the floor (06).

### 2.6 Many people
**[run]** Old crowd in node, clones as free walkers (`worker: true`, no seat), 60 s to settle, then 120 s:

| people x | in all | ms a step, floor 1 / 2 | worst step |
|---|---|---|---|
| 1 | 98 | 0.028 / 0.014 | |
| 5 | ~490 | 0.363 / 0.276 | |
| 10 | ~980 (1030 in the page) | 0.896 / 0.657 | 6.4 / 3.8 |
| 20 | ~1960 | 21.1 / 14.7 | **jam: nobody moves any more**, there are not enough places |

At x10 about 45 % walk at a moment. So 10 is the top.

### 2.7 Weights and times to compare with
- Old site, all scripts: 107 modules, 2,108,860 bytes, 665,456 gzipped (level 9, each by itself, not minified) **[run]**.
- Mechanical copy (`new/dist` today): `index` 197,973 + three's chunk 163,189 gzipped, css 9,665 **[run]**.
- Sample project (its `stack.txt`, `PROGRESS.md`): a frame 1.7-2.2 ms at 2560x1440 in its stress scene, <= 59 draw calls, <= 141k triangles, 395 KB gzip, 3-14 KB allocated a frame, first scene ~0.4 s.
- Expected here (07-frame.md, 3.6): ~35 draw calls, 214k triangles with both floors, +80..190k in a frame that takes the shadow map.

---

## 3. In the new architecture

### 3.1 The hook: one contract for both sites
`src/app/testHook.ts`, layer app (it may read every layer). Loaded with a dynamic `import()` only when the address has `test`; `window.__office` is set **before** `#boot` goes. This list wins over the smaller wishes in 03 (trap 17), 06 (3.14), 07 (3.10), 11 (trap 14): same facts, one shape.

```ts
// src/app/testHook.ts
export type Pt = [number, number];
export interface PersonView {           // a plain copy made when read; the old field names
  key: string;                          // "1/student-12": floor and id as the page began. Unique; stays when they change floor
  id: string; floor: 0 | 1 | 2;         // 0: on the stairs
  i: number; j: number; z: number;      // tiles, on that floor's plan; the stairs: floor 1's
  moving: boolean; out: boolean;        // out: gone from the building (not drawn)
  seat: { flip: boolean; back: boolean; sofa: boolean } | null;    // sits (or slides along a bench): which way
  cup: boolean; way: number | null; gone: number;                  // heading (rad), tiles walked since setting off
  teacher: boolean; worker: boolean; staff: boolean; me: boolean;
  name: string; wear: string[];         // the name as shown; what they are to wear
}
export interface PersonSeen {           // drawn in the last frame, on the shown floor
  key: string; x: number; y: number;    // feet, CSS px
  h: number;                            // the robot's height, px
  frame: string;                        // "front-left-sit", "right-walk3", "back-coffee", "front-stand"
  worn: string[];                       // what is really on the picture (a thing not loaded is missing here)
  hit: { x: number; y: number; r: number } | null;
}
export interface WorldView {
  readonly n: 1 | 2;
  readonly L: FloorPlan;                // rooms, seats, spots, objects, byId
  readonly robots: PersonView[];        // made anew at each read; who is on this floor now, those gone included
  readonly lessons: ReadonlyMap<string, { group: string; teacher: string; people: string[] /* keys */ }>;
  readonly solids: number; readonly rev: number;       // rev: +1 each time the floor is made anew
  readonly door: Pt | null;             // the main door, tiles (floor 1)
}
export interface HookState {
  floor: 1 | 2; W: number; H: number; hud: number; dpr: number;
  ready: boolean; boot: "on" | "fading" | "gone"; intro: boolean;
  quality: "high" | "medium" | "low"; auto: boolean;
  both: { on: boolean; shown: boolean; lift: number | null };
  room: string | null; dim: number; person: string | null;         // focused room, dimming 0..1, followed person's key
  tracking: boolean; following: boolean; moving: boolean;          // the camera
  card: string | null; hoverAt: Pt | null; tip: string | null;     // the open room card, the standing pointer, the tip's text
  lost: boolean;                        // the WebGL context
}
export interface OfficeHook {
  readonly v: 3;
  readonly view: object | null;         // null until the map is drawn (CH ready())
  readonly M: 1.6;
  readonly worlds: ReadonlyMap<1 | 2, WorldView>;
  readonly world: WorldView;            // the shown one
  readonly flyers: PersonView[];        // on the stairs (a copy; `give` empties the stairs)
  readonly cam: { x: number; y: number; z: number; a: number; aTo: number };   // LIVE and writable, old camera space
  readonly camera: { stop(): void; fitView(now?: boolean): void; fitZ(): number; homeZ(): number; minZ(): number };
  setFloor(n: 1 | 2): void;             // as the floor's button
  look(a: number, i: number, j: number, z: number, h?: number): void;          // 2.1, at once, on the shown floor
  project(i: number, j: number, h?: number, floor?: 1 | 2): Pt;                // CSS px
  state(): HookState;
  plates(): { key: string; text: string; x: number; y: number; w: number; h: number }[];
  people(): PersonSeen[];
  bothBoxes(): { b1: number[]; b2: number[] } | null;                          // screen px [x0, y0, x1, y1]
  snow(ground?: boolean): Pt[];
  // --- setting things ---
  still(on: boolean): void;             // life stands: no steps, people drawn at their last step (interpolation 1)
  step(seconds: number): void;          // both floors and the stairs, round(seconds * 10) steps of 100 ms, at once
  give(list: PersonView[]): void;       // these people, there, so; the others hidden. Only after still(true); not undone
  moment(at: Date | null): void;        // as the time box, without it
  quality(q: "high" | "medium" | "low" | "auto"): void;
  intro(): void;                        // the first moments by force
  show(what: Partial<Record<"people" | "labels" | "post" | "shadows" | "snow" | "effects", boolean>>): void;
  // --- waiting and looking ---
  settled(): Promise<void>;
  shot(): HTMLCanvasElement;            // a frame drawn now and copied in the same task (07, 3.10)
  loseContext(): { restore(): void };   // WEBGL_lose_context
  stats(): { calls: number; triangles: number; programs: number; geometries: number; textures: number;
    cpuMs: number; gpuMs: number | null; stepMs: number; buffer: Pt };
}
```
Exact meaning where it matters:
- `settled()` resolves when all hold for 3 frames in a row: no picture or sheet asked for and not come (or given up), nothing in the compose worker, `Post` loaded or not wanted, `compileAsync` done, floor change and `both` at rest, the camera at rest. It must work with the clock held: count frames, not ms.
- `give`: for each entry write both bodies (`was = now`, so `bodyAt` gives the same at any `a`), pose from `seat / cup / moving / out`, `path` empty, `wait` = Infinity, `wear` if it differs. `way` and `gone` go to the scene's pose state too, so the leg shown is `floor(gone / STRIDE * 8 + .5) % 8` with the old `STRIDE` = `0.8 * 181.3 * 80.625 / 465 / (30 * sqrt 2)` = 0.5928 tiles.
- `people()` is filled from the numbers the scene has just written for the frame, not worked out a second time: otherwise it proves nothing.
- `show` sets `visible` or the uniform; it must not unmount (no compile). `post: false` = the plain picture. `labels` = plates, names, dimming.
- `stats()` reads `view/frameStats` (16-sample.md) and `gl.info` after the frame's last pass.
- For debugging by hand only: `__office.raw = { sim, clock, gl, scene, camera }`. No tool may read it.
- The address: `?test` = no first moments (unless `&intro`), no greeting, quality High unless `?lq` says other. It changes nothing else: no slower or simpler code path.

### 3.2 The same contract on the old page
`tools/lib/hook-old.mjs`: a script run in the old page once it is ready. It adds what is missing to the old `__office`, so check, parity and bench have one code. The checks are first made to pass on the old site (`--site old`), then run on the new one: a failure is then the new site's, not the port's of the check. The heart of it (**not run**):
```js
export const ADAPT = `(async () => {
  const o = window.__office; if (!o || o.v) return 1;
  const root = new URL(".", document.querySelector('script[src*="v2/app.js"]').src), get = f => import(new URL(f, root).href);
  const [{ app }, F, B, G, I, MW, GL] = await Promise.all(["state.js","focus.js","both.js","building.js","intro.js","masterwalk.js","gl/gl.js"].map(get));
  const W = [...o.worlds.values()], keys = new WeakMap();
  for (const w of W) for (const r of w.robots) keys.set(r, w.n + "/" + r.id);
  const keyOf = r => r && (keys.get(r.ghostOf ?? r) ?? "me"), scr = (x, y) => [app.W / 2 + (x - o.cam.x) * o.cam.z, app.H / 2 + (y - o.cam.y) * o.cam.z];
  const seatOf = r => { const s = r.moving ? r.scoot : r.sitAt; return s ? { flip: !!s.flip, back: !!s.back, sofa: !!s.sofa } : null; };
  const view = (r, floor) => ({ key: keyOf(r), id: String(r.id), floor, i: r.i, j: r.j, z: r.z || 0, moving: !!r.moving, out: !!r.out, seat: seatOf(r), cup: !!r.cup,
    way: r.walk3d?.way ?? null, gone: r.walk3d?.gone ?? 0, teacher: !!r.teacher, worker: !!r.worker, staff: !!r.staff, me: !!r.me, name: r.realName || r.person || "", wear: [...(r.wear || [])] });
  ...
  o.state = () => ({ floor: o.world.n, W: app.W, H: app.H, hud: app.HUD, room: F.focusedRoom(), dim: F.focusDim(), person: keyOf(F.focusedPerson()) ?? null,
    both: { on: B.bothOn(), shown: B.bothShown(), lift: B.bothLift() }, card: app.cardBox?.key ?? null, hoverAt: app.hoverAt, tip: app.tip.hidden ? null : app.tip.textContent, ... });
  o.people = () => o.world.robots.filter(r => r.hit).map(r => { const [x, y] = scr(...r.at), [hx, hy] = scr(r.hit.x, r.hit.y); return { key: keyOf(r), x, y, h: 2 * r.hit.r * o.cam.z,
    frame: MW.masterPose(r).name.slice(9), worn: (r.wear || []).filter(w => !(r.shown?.lacks || []).some(f => f.startsWith(w.split(":")[0]))), hit: { x: hx, y: hy, r: r.hit.r * o.cam.z } }; });
  o.step = s => { for (let k = Math.round(s * 10); k--;) { for (const w of W) w.crowd.step(.1); o.flightSteps(.1); } };
  o.shot = () => GL.frame(true);
  o.v = 3; return 1;
})()`;
```
Notes for whoever writes it: the modules must be served without `?v=` stamps (else a second copy of each is loaded); `masterPose` counts how far a person has gone, a second call in the same frame adds 0, so it is safe only between frames; `hit` is half the **picture's** height, sitting pictures are lower: compare `h` old against new by the same rule; the plates have no text in the old state (`names.js:396`): collect it by wrapping `fillText` of `#map`'s 2D context for one frame and give each string to the box it falls in; `show({ labels: false })` = `#map { opacity: 0 }` (it must keep taking the pointer), `people: false` = `out` with the old value kept; `worlds`' own `robots` stay the live objects in the old page, so tools use `take()` = `W.flatMap(w => w.robots.map(r => view(r, w.n)))` + the flyers with floor 0.

### 3.3 The ported checks
Layout: `tools/check.mjs` (the runner and the report, about 200 lines), `tools/checks/*.mjs`, one file a page: `export default { name, url, size, run(p, report) }`. `tools/lib/chrome.mjs` gets the input helpers of CK: `mouse`, `touch`, `key` (`Input.dispatchMouseEvent`, `dispatchTouchEvent`, `dispatchKeyEvent`), `still()` (now from `state()` and `cam`), and `set(selector, value)`:
```js
Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true }));
```
then **wait** with `until` for what should follow. With that no `flushSync` is needed in the page for the checks' sake (12, trap 7; 13, trap 2).

| old check | now |
|---|---|
| 1 scripts parse | `tsc --noEmit`, `vite build`; and no `@ts-nocheck` left in `src` (grep) |
| 2 backend | the same line, unchanged |
| 3 seated, 45 people | vitest on the sim before `seen()`; page: `people().length` + `robots.length` |
| 3 SWEEP | page, the same presses; `step(300)` in place of the 3000 steps |
| 3 stairs, 9 lessons | **vitest** (11-sim.md 3.9, tests 3, 5, 7, 10, 11). **[run]** the old scenarios give the same results at a 0.1 s step: largest step 0.211 m (0.106 at 0.05 s), at a change of place 0.46 (0.352), so the limits 0.3 and 0.6 stay; lessons `came` 12, 5, 5, 5, left 0, away 0, in one place 0. Page: one lesson, `moment()` to it, `step(60)`, somebody of it in the room |
| 9 floor made anew | vitest (11, test 14); page: `rev` +1, `robots` keys the same, nobody > 4 tiles off |
| 4, 5, 6 addresses | the same |
| 7 own person | the same; the wardrobe's files and looks → vitest (`config/wear.test.ts` reads `public/piecesV2/wear`) |
| 7 the same look at every visit | page: `robots` key + wear, equal after a reload |
| 8 lost picture | the same through `people()[].worn` against `robots[].wear` |
| 10 chairs | vitest in `office/` |
| 10 panel | the same; "made anew" = `world.rev` |
| 11 hand, 12 closely, 13 both, 14 search | the same through `cam`, `state()`, `plates()`, `people()[].hit`, `bothBoxes()` |
| 14 night | class `night` at 22:30 and at noon: the same (the panels are dark at any hour) |
| 15, 16 snow | the same through `snow()`, which reads the TypeScript twin of the shader (`snowField.ts`, 06 3.11) |
| 17 first moments | no race any more: hold the clock, `intro()`, then ink at +33, +900, +4000 ms. Same limits |
| 18, 19 fingers | the same |
| 20 files | the same |
| `--old`, `?old`, `?lq` = 2D, `frame(true)`, `marks`, the vase | gone |

New checks:
- [ ] **no WebGL2**: `HTMLCanvasElement.prototype.getContext` returns null for `webgl2` before the page's scripts: the card with its text is there, `#boot` is gone, search and schedule still open, no exception.
- [ ] **context lost**: `loseContext()`, 500 ms, `restore()`: `settled()`, and the picture with life still differs from the one before by <= 0.05 % of pixels. Lost and not restored for 6 s: the card.
- [ ] **quality**: high → medium → low → high: no error, each picture not empty, the last equal to the first (<= 0.05 %), `programs` not growing on the second round.
- [ ] **no leak**: 20 changes of floor, 20 rebuilds by the editor, 5 openings of the wardrobe: `geometries`, `textures` equal to those after the first round.
- [ ] **turning**: `[data-act=left]` x4 returns to the same picture (<= 0.05 %, life still).
- [ ] **reduced motion** (`Emulation.setEmulatedMedia`): floor change and both at once, no intro, no snow.
- [ ] **nothing asked for later**: after `settled()` + 8 s, 60 s of life with turns and zooms ask for no new file but the wear of people who changed floor.
- [ ] `schedules/` and `admin/` open with no error and no 404 against the real `backend/server.js` (15-pages-api.md).
- [ ] **layers**: vitest reads the imports of `src/**` and fails on config ← office ← sim ← events ← view ← {scene, ui} ← app turned round, on scene ↔ ui, on `three` in office / sim / config / events, on `Math.random`, `Date`, `performance` in sim.

### 3.4 Golden numbers
`tools/golden.mjs` (node, run once by hand while the old site is there) imports the old modules and writes json files that the tests read, so the tests do not need `frontend/`:

| file | from |
|---|---|
| `src/office/golden/plan.json` | `floorLayout()`, `floorLayout2()`: rooms, seats, spots, counts of objects; `defaultItems()`, `defaultItems2()` |
| `src/config/golden/wear.json` | `WEAR`, `COLORS`, `LOOKS`; `lookOf(id)` for all ids of both floors |
| `src/view/camera/golden.json` | `createCamera` with the numbers of 03 |
| `src/scene/people/golden.json` | `masterPose(...).name` for every side x turn x pose |

**[run]** `house-floor.js`, `house-walk.js`, `v2/{wear,projection,camera,crowd,flights,masterwalk,light}.js` load in node with three stubs: `localStorage`, `location = { search: "" }`, `matchMedia`. `pictures.js`, `floor.js` and everything that draws do not.

### 3.5 parity.mjs, second version
Clock, random, `Date` as today with the fix of 2.3. One scene:
1. Open both pages (`?test&snow=0&backend=…`), `ready`, adapter on the old one, `settled`.
2. Hold both clocks at `T`; `still(true)` in both; `give(take(old))` to the new page; the numbers of people agree or FAIL.
3. Scene's floor and presses: `__hold(null)`, press, wait for `state()` to say so and no animations, hold again at a new common `T`.
4. `look` or `fitView(true)`; 10 times: `T += 100`, hold, one frame.
5. Shots until two in a row are byte-equal (at most 10, 300 ms apart), else FAIL "does not stand still".
6. Compare in this order, each with its own line in the report: **numbers** (cam, plates, people, DOM boxes and texts), **bare picture** (outline, colour, rooms, edges, missing), **full picture** (colour, rooms), **panels** with the map hidden (`#map, #map-ground, #map-gl { visibility: hidden }` in the old, the map's wrapper in the new).

Scenes: `floor{1,2}-turn{0..3}`; `people{1,2}` at turn 0, 1; near looks at zoom 2.4, turns 0 and 3: floor 1 ada 17,24, hall 32,22, kitchen 44,8, ceo 32,3; floor 2 west 8,6, turing 40,10, bay 32,14, stairs 28,19; `midway` (a = 0.4); `evening` (slider 1290); `both` from each floor; `ui-time`, `ui-logs`, `ui-admin`, `ui-search`, `ui-settings`, `ui-wardrobe`; `phone`, `phone-more` (390x844, DPR 2, mobile); `schedules`, `admin-page` (1600 and 390 wide). Added: zoom 0.36, 1 and 5 near ada; `focus-kitchen`; `follow`; `room-card`; `tip`; `medium`, `low` (new against new High, bare).
The report's last lines: a table scene x measure, and for "missing" tiles the room's name and `-diff.png` with frames round them.
Judging runs in node: `lib/png.mjs` (zlib + unfilter, 60 lines, no dependency) and `lib/compare.mjs`; no judge page is needed.

Order of use: numbers first. A wrong projection makes every picture differ, and pictures say it worst.

### 3.6 bench.mjs
`node tools/bench.mjs [--site old|new] [--dist DIR] [--only WORD] [--json FILE]`. Only the built site. Chrome with `free: true` (CH), pages one at a time, other programs shut. First line of the report: `UNMASKED_RENDERER_WEBGL`; if it says SwiftShader, GPU numbers are printed as "no graphics card" and not judged. Each scene: 3 s to settle, 4 s measured, 3 runs, the median run.

| metric | how | limit |
|---|---|---|
| CPU, ms a frame (p50, p95, worst) | the page's rAF callbacks timed by the script below | p50 + GPU p50 <= 16.7 in the stress scene; own goal 6 |
| page's work outside rAF | `Performance.getMetrics` before and after: `TaskDuration`, `ScriptDuration`, `LayoutDuration`, `RecalcStyleDuration` / frames | printed |
| GPU, ms a frame | `EXT_disjoint_timer_query_webgl2` round the whole frame, by the script below | see above |
| frames a second, uncapped | gaps between frames, p50 | printed. The only fair number for the old site: its 2D canvases are not in the GPU query |
| draw calls, triangles | a second pass with the counters on | <= 150, <= 300k; in a frame that takes the shadow map triangles are printed, not judged (5.5) |
| KB allocated a frame | `HeapProfiler.startSampling({ samplingInterval: 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true })`, 4 s, `stopSampling`: sum of `selfSize` / frames; the 10 largest functions by name | <= 20, fail at 60; standing picture |
| GPU memory | sum over `texImage*`, `texStorage*`, `renderbufferStorage*`, `bufferData` (own arithmetic) | printed, MB |
| JS, KB gzip | without `?test`: scripts from `performance.getEntriesByType("resource")` + the page's own, those started before the first scene, each `gzipSync(level 9)` in node | <= 600 |
| pictures, KB before the first scene | the same list, `.webp` | printed |
| time to the first scene | a `MutationObserver` on `#boot`: class `done`, then the next frame; without `?test`; from `navigationStart`; server on this computer, cache off | <= 3 s, own goal 1 s |
| the same, 10 Mbit/s, 40 ms | `Network.emulateNetworkConditions` | printed |
| a step of life, ms | `stats().stepMs`, average and worst | 0.3 / 4; stress 2 / 8 |
| floor change, both, wardrobe opening, a lesson beginning | the longest frame within 1.5 s of the press | <= 50 ms |

Scenes: whole floor 1, 2; near (17,24, zoom 2.4); both floors; turning (a frame's `aTo` step by `[data-act=right]` again and again: the shadow map every frame); zoom sweep 0.4..5; stress x5 and x10 whole and near; wardrobe open; logs open. Sizes 1920x1080 and 2560x1440 at DPR 1, phone 390x844 at DPR 3 with `Emulation.setCPUThrottlingRate` 4. Quality High everywhere, plus Medium and Low for "whole 1" and "stress x10 whole".

The script put in before the page's own (**not run**):
```js
(() => {
  const B = (window.__bench = { js: [], gap: [], gpu: [], calls: [], tris: [], count: false }), now = performance.now.bind(performance), raf = requestAnimationFrame.bind(window);
  let list = [], asked = false, id = 0, last = 0, c = 0, t = 0, ctx = null, ext = null, open = []; const dead = new Set();
  window.requestAnimationFrame = f => { list.push([++id, f]); if (!asked) { asked = true; raf(run); } return id; };
  window.cancelAnimationFrame = k => { if (list.some(e => e[0] === k)) dead.add(k); };
  function run(at) {
    asked = false; const now0 = now(), a = list; list = []; c = t = 0;
    const q = ext && !B.count && open.length < 8 ? ctx.createQuery() : null; if (q) ctx.beginQuery(ext.TIME_ELAPSED_EXT, q);
    for (const [k, f] of a) if (!dead.delete(k)) try { f(at); } catch (e) { reportError(e); }
    if (q) { ctx.endQuery(ext.TIME_ELAPSED_EXT); open.push(q); }
    B.js.push(now() - now0); if (last) B.gap.push(now0 - last); last = now0; if (B.count) { B.calls.push(c); B.tris.push(t); }
    while (open.length && ctx.getQueryParameter(open[0], ctx.QUERY_RESULT_AVAILABLE)) { const o = open.shift(); if (!ctx.getParameter(ext.GPU_DISJOINT_EXT)) B.gpu.push(ctx.getQueryParameter(o, ctx.QUERY_RESULT) / 1e6); ctx.deleteQuery(o); }
  }
  const P = WebGL2RenderingContext.prototype, real = P.getExtension, C = HTMLCanvasElement.prototype, make = C.getContext, T = "EXT_disjoint_timer_query_webgl2";
  C.getContext = function (kind, ...a) { const g = make.call(this, kind, ...a); if (kind === "webgl2" && g && g !== ctx) { ctx = g; ext = real.call(g, T); open = []; } return g; };
  P.getExtension = function (n) { return n === T ? null : real.call(this, n); };
  const tri = (m, n) => (m === 4 ? n / 3 : m === 5 || m === 6 ? n - 2 : 0);
  for (const [n, of] of [["drawArrays", a => tri(a[0], a[2])], ["drawElements", a => tri(a[0], a[1])], ["drawArraysInstanced", a => tri(a[0], a[2]) * a[3]], ["drawElementsInstanced", a => tri(a[0], a[1]) * a[4]]]) {
    const d = P[n]; P[n] = function (...a) { if (B.count) { c++; t += of(a); } return d.apply(this, a); };
  }
})();
```
- Only one `TIME_ELAPSED` query may be open in a context: that is why the page's own `FrameMeter` is told that the extension is not there. It then judges by the CPU alone, and quality must be fixed (`&test`, `quality("high")`), never Auto.
- The script takes the extension itself when a WebGL2 context is made, and keeps the latest one: the page first makes a throw-away context to ask whether there is WebGL2 (07, 3.10), then the map's. Works on the old site too, which never asks for the extension.
- `drawElements` of a context counts the composer's passes, the overlay and the shadow map too: that is wanted.
- `performance.now` has a 5 µs step only on isolated pages: the server sends `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp` for the bench (all files are its own); else 100 µs, too coarse for a step of 0.1 ms.
- The sampling heap profile slows frames: its own pass, no times from it.
- The result goes to `tools/out/bench/<site>-<date>.json`; with `--json` the table is compared with that file: worse by more than 15 % is marked.

### 3.7 `?stress[=N]`
```ts
// src/config/stress.ts
/** How many times the usual number of people. ?stress = 10; ?stress=5; 2..10. null: as usual. */
export function stressOf(search: string): number | null;   // clamp(round(N), 2, 10); not a number → 10
```
- `sim/people.ts` takes `times` (default 1): after the floor's own people, for `k = 1 .. times-1` a copy of each: `{ ...p, id: p.id + "*" + k, teacher: false, worker: true, staff: null, post: null, place: null }`, standing at the original's point, first `wait` = `rng() * 12` s, wear by `lookOf` of the **new** id (so there are ~1000 different outfits, the worst case for 04's textures). As workers they walk anywhere open and are taken for no lesson.
- `createOfficeSim({ ..., times })`. Capacity of the scene's instance buffers grows by doubling (04, 3.5).
- x10 = 1030 people, the scene's worst case; x5 = 515, close to 04's estimate of 552.
- Names only for people near the camera, as usual; the logs and the search will list them all: that is part of the test.
- The old site is loaded with the same number by script: the same copies pushed into `w.robots` of both floors before `ready` is over (`seat: null, desk: null, lesson: null`).
- Not linked anywhere in the page. Not saved.

### 3.8 Files
```
src/app/testHook.ts            the hook (only with ?test; own chunk)
src/config/stress.ts
src/layers.test.ts             who may import whom
src/office/{plan,chairs}.test.ts, src/config/wear.test.ts, src/view/camera/golden.test.ts, src/scene/people/pose.test.ts
src/sim/*.test.ts              11-sim.md 3.9; plus life.test.ts with the bands of 2.5
tools/check.mjs, tools/checks/*.mjs
tools/parity.mjs, tools/bench.mjs, tools/golden.mjs
tools/lib/{chrome,stand,hook-old,compare,png}.mjs
```
Draw calls of this area: none. Scripts in `package.json` exist already (`check`, `parity`, `bench`); add `golden`.

---

## 4. Traps

1. **A clock that goes back** (2.3). Also in the page itself: every module that takes `dt = now - last` must use `Math.max(0, ...)`. Today a negative `dt` breaks the old camera for good.
2. **An empty picture passes** any comparison of two pictures. Always ask first that the old one shows something.
3. **`event.timeStamp` and `performance.now()`** are one clock for the page and two for the tools (only the second is held and shifted). Do not subtract one from the other; the old double-press guard does (`wardrobe.js:491`), so it can only be tested with the clock untouched.
4. **`?test` must not be a different site.** If the hook makes the page do extra work each frame (arrays for `people()`), the bench measures the hook. `people()`, `plates()`, `robots` are made when asked, not every frame.
5. **The checks drove the old crowd by replacing its methods** (`w.crowd.step = () => {}`) and by writing into live people. The new sim's people have two bodies (`was`, `now`): writing one of them moves people by half. Only through `give`.
6. **People's keys.** The plan's ids repeat on the two floors (11-sim.md: "NOT unique"). Nothing outside may use `id` alone.
7. **React and events.** `el.value = x` + `input` is ignored by a controlled input; an `input` that does not bubble never arrives (CK:607 sends such a one). See 3.3.
8. **`#map` is the wrapper now** (03, 07). `getElementById("map").getContext` fails. Tools take the canvas by `#map canvas, canvas#map`.
9. **Fixed waits.** The old checks were flaky wherever they slept and then looked; a one-off failure there was once a real bug. Wait for the state (`until`), print what was seen last, never repeat a failed check silently.
10. **Pictures are not a unit test.** GPU, driver, fonts and Chrome's version change them. No reference pictures in the repository: old and new are always drawn in the same run on the same computer.
11. **Headless Chrome without `--use-angle=d3d11`** may take SwiftShader on Windows: then the times mean nothing and shadows look different.
12. **A hidden map and the bench.** With the wardrobe or a full sheet open the scene should not be drawn at all: draw calls there must be 0 or as before the opening, never more.
13. **Shaders compiled late** show as one long frame, not in the averages: look at the worst frame after each press.
14. **gl.info counts the last pass only** unless `autoReset = false` (07, trap 10). The bench counts by itself for this reason; compare the two once.
15. **The heap profile without the two `include…` flags** shows only what is still alive: near 0, and the page looks clean when it is not.

**Not to port:** the `dynamic import("/v2/…")` in checks; `__gl`; `marks`; the race-prone reading of the first moments two frames after the start; `--old`; `stamp.mjs`; the judge page in Chrome.

**Per frame:** nothing of this area runs in a frame but `stats` (plain numbers written into one object).

---

## 5. Open questions

1. **Live people in the hook, or copies?** Asked for: "worlds" with live robots, as parity uses them today. 11-sim.md gives people another shape. Recommended: copies with the old names, and `give` to write. parity.mjs and check.mjs then never touch the insides of either site.
2. **Who carries `#map`**: 03 and 07 put the id on fiber's wrapper and `#map-gl` on the canvas; 16 (3.2) gives `map` to the canvas. Recommended: the wrapper, as the pointer events and the class `drag` live there.
3. **Snow in front of the plates or under them** (06, question 1), **the font** (12: Golos is named in the old site and never loaded). Both change what "equal" means. Until decided the comparison uses `snow=0`, and plates' widths are judged with the 6 % limit. Recommended: the old look, no Golos, then the 1 px limit holds.
4. **Old faults that are repaired** (workers counted as students, 13; "Студент 12" twice, 11; a wave for each room when the time is moved, 06) make texts differ. Recommended: `tools/lib/known.mjs`, a list `{ scene, selector, why }` of allowed differences, printed each time, so none of them is forgotten or grows.
5. **300k triangles and the shadow map.** 07 expects 214k with both floors and up to 190k more in a frame that takes the shadow map, 404k: over the budget while turning. Recommended: judge frames without the shadow map by 300k, and turning by its time (<= 16.7 ms on the owner's card, High). If it fails: map only at the end of the turn on Medium (07, question 3).
6. **Limits of 2.5** are my proposals from two old pictures. Recommended: after the first complete frame of the new site look at the pairs with the owner once, then set the colour limits a quarter above what was accepted and never raise them without him.
7. **Safari.** Neither the old checks nor these run in WebKit (the owner has checked old WebKit builds by hand). Real risks there: `EXT_disjoint_timer_query` missing (Auto must judge by the CPU), context loss when the tab is put away, `OffscreenCanvas` 2D in workers from 16.4. Recommended: one pass by hand on an iPhone before the swap, with the list of section 1.
8. **When the old site goes.** parity and `hook-old.mjs` need `frontend/`. Recommended: after the swap keep the tag of the last old commit, and let parity take `--old-dir`, a checkout of it; the goldens stay in the repository.
