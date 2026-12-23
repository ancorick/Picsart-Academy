# 90. What a visitor or the owner would miss: gaps, errors and contradictions in specs 01-17

Checked against the old site: `README.md`, `frontend/index.html`, `v2/index.html`, `manifest.json`, `config.js`, `vercel.json` (both), `netlify.toml`, `serve.json`, `v2/features.js`,
`v2/style.css`, the last 60 commit messages, and the modules `app input both focus names place viewers search settings timebox hello hudin boot appmode logs sheet morph minimap me wardrobe wear snow light taphop schedule-data`.
Two scripts compared every Russian string, every class and id of `style.css`, every storage key, address parameter, DOM event and key code with the text of the specs.
Paths: `X.js` = `frontend/v2/X.js` unless said otherwise. Every fact of section 1 was read in the old code; section 2 compares the specs with each other.

**Result of the scripts.** All texts on the map, in the panels and on the two pages are in the specs word for word, except: the names in `wear.js:31-173` (`config/wear.ts` is copied whole, 14 and 11 say so) and
`house-editor.js:39` `Админ · редактор карты`, a default title never shown (`admin.js:169` always passes `Админ · 1 этаж` / `Админ · 2 этаж`): do not port it. All storage keys, address parameters, classes and ids are named somewhere.

---

## 1. Findings

### 1.1 Leaving "both floors" is not `setFloor` (specs 12 §3.4, 03 §3.5, 06 §3.7) - wrong, visible

12 (line 499) sends every way out through `setFloor(n)` ("`setFloor` from both leaves to that floor"), while 03 (line 342) and 06 (line 501) define `setFloor(n)` as `endBoth()` + the new floor built piece by piece.
Joined as written, a click on a floor in "both" would cut to a cross-fade and build the floor anew. The old site has **two** ways out:

| | `leaveBoth(n = style)` `both.js:75-96` | `endBoth()` `both.js:98-105` |
|---|---|---|
| who | click or tap on a floor `input.js:396-400`; buttons `1`, `2` `input.js:174`; keys 1, 2 `:210`; Escape `:209`; 3, B `:208`; the button `1+2` `:173` | `goRoom` `names.js:76`, `trackPerson` `names.js:137`, the editor opened `admin.js:177`, `setFloor` itself `app.js:456` |
| picture | floors come together in 760 ms, nothing built, no frame kept (only when it ends on floor 2: a cross-fade at the very end, `both.js:120`) | at once, the old frame fading out |
| floor shown | becomes `n` with the picture not moving (`swapShown`), stored in `office-v2-floor` | not changed by itself |
| camera | `fitView` (flight; at once with reduced motion) | whoever called it moves it |

- With no `n` (Escape, 3, B, `1+2`) it goes back to **the floor it was entered from** (`style`), not to the last one pointed at.
- While the floors are still coming together (`!on`, `e > 0`) a floor button is an ordinary `setFloor`: `endBoth` + build.

**Do:** `commands.leaveBoth(n?: FloorNo)` in `view/commands.ts`. `showBoth(false)` = `leaveBoth()`. The scene's `setFloor` keeps `endBoth` inside. Hud, keys and the tap call `leaveBoth(n)` when `both` is on. The test hook's `setFloor` (17: "as the floor's button") does the same.

### 1.2 The button `1+2` is a toggle (spec 12 §3.4) - incomplete
`toggleBoth = on ? leaveBoth() : enterBoth()` (`both.js:107`, `input.js:173`). 12 says only `both → showBoth()`. Entering does nothing with the editor open or with fewer than two floors made (`both.js:59`).
Every floor button calls `unfocus()` first (`input.js:171`); the key and the wheel do not, `enterBoth` does it itself.

### 1.3 A tap on a person never leaves a tip on the screen (specs 03 §1 "Fingers", 06 §1.5 and §2.7, 12 §3.4 "Tip") - wrong
`input.js:395-415`, one handler, one task: `hover()` shows the tip → `tapHop(rb)` adds `pop` → `trackPerson(rb, 1.8)`, `followPerson(rb)` → `tip.hidden = true`. Nothing is painted in between.
What the visitor sees: the hop, the ring under the feet, the dotted way, the dark plate over the head, the camera coming to at least zoom 1.8. 05 §1.7 has it right.
**Do:** drop `pop` (class, 450 ms timer, `tip-pop` keyframes at `style.css` `.tip.pop`) and the words "shows the tip of who was tapped" (03:28), "the tip pops" (06:48). A finger therefore never sees a tip; only a mouse does.

### 1.4 The double tap's own zoom after a one-finger zoom (spec 03 §1 "Fingers", §2) - missing
Without this guard every "tap, tap and hold, drag" ends with one more x2 jump when the finger is let go.
- `dblclick` is ignored while `now - oneZoomAt < 600` ms; `oneZoomAt` = time of the last move that zoomed (`input.js:344, 431`).
- The zoom begins only after 6 px of movement in all (`:335`), but is reckoned from where the finger came down: `z = z0 * exp(0.01 * (y - y0))`, `z0` the zoom at the second press.
- It uses `clampCam` (hard edge), not the rubber `pull` of a drag (`:343`).
- A second tap that did not move is an ordinary tap, and the browser's `dblclick` then zooms x2.
- A tap that has zoomed is not the "first tap" of the next one (`lastTap = null` when moved ≥ 6 px, `:376`); a second finger down cancels it (`:253`).

### 1.5 The bouquet does not exist (spec 06 §1.6.4 line 55, §2.9 line 255, §3.3 line 340, §3.12 line 599) - wrong
`makeVase` (`vase.js:72`) has no caller, no solid of kind `vase` is ever made, `vaseHit` stays null. 01, 03, 05, 09 and 17 say so; 06 plans to port it. Drop it, with its tip texts `Ваза с цветами`, `нарисована в коде · Аудитория 3`.

### 1.6 Icons not given (specs 13 §3, 12 §2) - missing
12 gives the search button and the arrows, 14 the wardrobe's. These four are only "svg …":

Lessons' panel, link button (`place.js:230`):
```html
<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6.5 9.5l3-3M7 4.5l1.2-1.2a2.6 2.6 0 0 1 3.7 3.7L10.7 8.2M9 11.5l-1.2 1.2a2.6 2.6 0 0 1-3.7-3.7l1.2-1.2" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>
```
Viewers' pill, its whole inside (`viewers.js:44`; note the space after the colon):
```html
<svg viewBox="0 0 20 20" aria-hidden="true"><path class="vw-lid" d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10Z"/><circle class="vw-iris" cx="10" cy="10" r="2.4"/><path class="vw-off" d="M4 3.5l12 13"/></svg><span class="vw-word">Смотрят: </span><b class="vw-n">1</b>
```
Search field (`search.js:147`; the same drawing as the button's, without `class="ic"`):
```html
<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5"/><path d="m13 13 4 4"/></svg>
```
Settings' gear (`settings.js:26`):
```html
<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
```

### 1.7 Which address wins for the snow (spec 06 §1 table line 76, §3.13) - order not given
`snow.js:22-32`, asked once when the page loads, in this order: `?snow=0` → none; light version → none, **even with `?snow=1`**; `?snow=1` → snow, over `NEW_YEAR = false`, the season and reduced motion; else `NEW_YEAR` and in season and no reduced motion.
Any other value (`?snow`, `?snow=2`) counts as not given. The season goes by the visitor's own clock (06:267), never by the time box and not by Yerevan.
In `snowWanted(query, calm, quality)`: Low = none in every case. A page left open over midnight does not begin or stop snowing.

### 1.8 `?wear=` with nothing after it (specs 04, 11, 12) - trap
`?wear=` means "everyone in nothing" and an absent `wear` means "their own looks" (`wear.js:294-301`). So test `get("wear") !== null`, never `if (wear)`, and keep an empty list as an answer: the old `SAME || lookOf(…)` works because `[]` is truthy; a test of its length would dress everyone again.
List rules (`asWorn`, `partsOf`, `putOn`): split by `,`; no colour or an unknown one → the thing's first colour; an unknown thing is skipped (`?wear=foo` = everyone in nothing); of two that cannot be worn together the **later** wins. The visitor's own person is not touched.

### 1.9 Small facts missing in 13
- The lessons' count: `String(now.length)`, so the text is `"0"` when nothing is on, hidden by `.now.quiet .nw-count`; it is `""` only until the schedule has come (`place.js` `paint`). 13:418 has `{n or ""}`: same look, other text for the text comparison of 17.
- The shade `.nw-shade` gets the class `shut` too, for the same 200 ms as the panel (`place.js` `shut()`), and the panel's inline `transform` is cleared first; with reduced motion or on a computer it shuts at once.
- Link button: when `navigator.share` fails with anything but `AbortError`, the link is **copied** as on a computer and the button says so (`place.js` `copy()`); `AbortError` = nothing at all. Share's title without a name is `document.title`.
- Viewers: the number shown is `max(1, floor(n))` (`viewers.js:163`). When the mouse leaves the window (`mouseleave` on `<html>`, `:215`) its point is forgotten, so nothing more is sent from a place where the mouse no longer is.

### 1.10 `style.css`: one file or four (12 §3.5 against 14 §3.1) - contradiction with a visible price
12: one file as it is, "the cascade depends on the order: base, phone, then the dark glass at the end". 14: `ui/wardrobe/wardrobe.css`, `ui/editor/editor.css`, `ui/panels.css`.
Checked: the phone's rules for `.house-admin, .logs, .timebox` (1043-1061) win over their base rules (501-536) by order alone, and `@keyframes pop-up` is defined twice (552, and 1055 inside the phone's `@media`): put before the first one, the phone's loses. The wardrobe's content is a lazy chunk (14 §3.3): its CSS would come after the first frame while `<dialog id="wardrobe">` is in the page from the start.
**Do:** 12's way, one `ui/style.css` in the old order. Only the wardrobe's block (1728-2409) may be a file of its own, imported eagerly from the same entry.

### 1.11 `/v2/*` must not be a *permanent* redirect (spec 15, appendix, lines 498-499) - trap for going back
15's plan for going back is "the root changed back". The old page loads `/v2/app.js`, `/v2/style.css` and all its modules from `/v2/…` (`frontend/index.html:9, 59-65`). A browser keeps a permanent redirect: a page of the old site still open or half loaded at the switch, asking for one of these files, would get `/` for it also after the return.
**Do:** `/v2`, `/v2/(.*)` with `"permanent": false`. (`/v1` is permanent today, leave.) Today `/v2/` goes by a `meta refresh` to `../` and loses the query; a redirect keeps it, which is better.

### 1.12 The new README - no spec has it
To write anew, not to copy. Untrue or gone in the old one: the last line about `v2/vase.js` ("floor 1, by the green armchairs"); "its items kept per floor" (`admin.js:170` `temporary: true`: a reload brings the standard furniture back); "no build step, no framework"; the table of `v2/*.js`; `Path2D`, "sorted back to front";
`AVATARS`, `celestial.js`, `.scarf.webp` (dead while everyone is the white robot); `?old`, `--old`, the light version as another page; `tools/stamp.mjs`.
To keep, in the owner's words where they exist: how to run and check, `/`, `/schedules?date=`, `/admin/`, links `?room=` / `?who=`, `?open=lessons|search|floor2`, `?wardrobe`, `?wear=`, `?snow=0|1`, `?backend=…|default`, `?hello`, `?intro`, `?perf`, `?test`, `?lq`; the controls; where the pictures come from (`robots/README.md`); how to turn the snow off (`NEW_YEAR`); how to publish; that a visitor's own person and names stay in their browser; that viewers are anonymous.

---

## 2. Specs that contradict each other where it can be seen

Each needs **one** choice before work starts. "Take" = my recommendation; the measure is the decision "as close to the old picture as possible".

| # | what | who says what | take |
|---|---|---|---|
| 1 | **Colours** | 07 (177, 377): `legacy linear flat`, colour management off, everything in plain sRGB numbers. 01 §3.4, 02, 04 §3.5, 06, 16 §3: managed; their shaders turn the result linear and end with `colorspace_fragment` | managed: five specs' formulas stand on it (01's correction gives the old shades to 6e-6). Then 07's intensities 1.7279/1.7279 and factors 1.17/1.042/.922 are void, 01's 0.8432/2.7229 stand. Mixed, everything is wrong by a gamma. 07's point stays true: half-transparent things (glass, painted shade, plates' shadows) blend in linear on High/Medium (float buffer) and in sRGB on Low; compare one glass wall on both levels early |
| 2 | **Tone curve** | 07: LINEAR. 01: none. 16: `HueClip` above 1. 06: NEUTRAL or none. 04: Neutral "if checked". 02 and 16 calculated that NEUTRAL darkens all dark floors | none below 1, `HueClip` above. Not NEUTRAL, not ACES |
| 2a | **The hour's tint: laid twice** | 02 §3.4: on High and Medium an effect over the finished picture. 01 §3.4, 04 (396), 07 (307): `uTint` in both lights, in every unlit material and in the background, on all levels. Built as written, the night (190,200,236) is squared to (142,157,218) and jumps when the level changes | the uniforms (01, 04, 07) on every level, no effect. It also leaves the snow, bubbles and plates untinted, as 06 (592) and 05 (30) want. Up to 3 of 255 off in the dark (02's number): accept |
| 3 | **Vignette** | 07: darkness 0.25. 16: 0. The old map has none | 0 |
| 4 | **What glows** | 07: rim light, lit screens and lamps over 1. 02 (359): the rim's haze is painted, bloom must not add to it. 06 trap 13: screens must not glow. The evening light of the rooms was made twice and taken away for good (commit `7dcea7b`: "the evening light spoilt the picture") | nothing of the rooms glows by itself in the first version: laptop screens and the rim at ≤ 1; only the lit sign and LED lines of the reception may go a little over 1, shown to the owner at the night hour before it is kept |
| 5 | **Where the light comes from** | 07: turns with the camera. 01: stands still in the world, the old shades corrected in the vertex colour. 08 Q3: fixed, "sides will differ" | 01's shades (the old ones at every turn) **with 07's turning light for the cast shadow**. 01's formula divides by what Lambert will multiply with, so it holds for any direction if `LIGHT_DIR` is a uniform moved together with the light (my reading of the formula, not run). With a fixed light the sides always say "light from the right", and at the three other turns the shadows disagree with them. The price: 01 takes the map once (walls cast as 1 m high), 07 in every frame of a turn; on Medium only at the turn's end (07 Q3) |
| 6 | **Cast shadows of furniture** (new: the old tables and chairs have none) | 01: .3, ground only, painted sofa and bag shadows go. 02: .22. 07: .3, all painted ones stay. Low: 02 paints .12 under tables, 01 nothing | .22, ground only, the painted ones under sofa and bags off where the map is on (else double). Low: nothing under tables, as the old map |
| 7 | **Line round the walls' tops** `rgba(80,90,110,.35)` | 01 (24, 143): kept, with its rules. 10 Q4: leave it out | keep: it is on every wall of the old picture |
| 8 | **Letters on the map** | 05 Q1: Golos. 16 Q3, 17 Q3: as it really looks. 12 Q4: panels stay, labels decide. Checked: `names.js` and `both.js` name `"Golos Text", Inter, "Segoe UI"`; the map page loads neither of the first two (no `@font-face`, no font link). Only `/schedules` loads Golos, from Google (`schedules/index.html:11`) | the old look on the map: `Inter, "Segoe UI", sans-serif`, no font files, `"Golos Text"` taken out of the list (else a bundled Golos is picked up by itself). `@fontsource/golos-text` is imported by the schedules' entry only (15:435). Then nothing on the map waits for fonts (05:446, 01:440) |
| 9 | **Snow and the plates** | old: over everything of the map, under buttons and panels (`z-index: 2`, `snow.js:36`). 05 Q6, 06 Q1: in the scene, behind walls, under the plates | in the scene, but the owner should see it once; it is the one deliberate difference in December, that is now |
| 10 | **The first floor's part seen from the second** | 06 (389): things keep their size, only their point moves. 07 (Q6): stretched per vertex (up to 9 % in x) | per vertex: things on tables and at walls stay in place, as in the old WebGL map |
| 11 | **Editor: something put into a room that has its own model** | 10 Q1, 14: shown. Old: it vanishes | shown; tell the owner |
| 12 | **Editor's furniture that was a picture** (sofa, armchair, shelf, board, plant …; none on the standard floors) | 01, 09, 10: plain stand-ins first, models where one exists | agreed; one list, 10's `office/models/simple.ts` |
| 13 | **"No WebGL 2" card** | 12 Q2 and 07 Q9 give two different texts | 12's text (it says what to do); title `WebGL недоступен` and `Закрыть` as today. Needs the owner's word |
| 14 | **Mark "found slow"** `office-v2-light` | 12: Auto starts from it for 7 days and writes it. 07 (339): dropped | 12 |

### Names that differ for one thing (not visible, but they stop the parts from fitting)

| thing | said | take |
|---|---|---|
| `id="map"` | 03, 07, 17: fiber's wrapper. 12, 16: the canvas | the wrapper (`#map canvas` for tools); `aria-label`, cursor and `.drag` on it; `e.target.closest("#map")` |
| open panel in the store | 12: `panel` (with `more`), `lessons`, `search`, `wardrobe`. 13: `panel` (no `more`), `nowOpen`, `searchOpen`. 14: `admin: boolean`. 05: `openRoom`, `cards`, `focusRoom` | 12's names; `admin` = `panel === "admin"`; 05's three are the map's own and stay |
| what changes each frame, for the UI | `view/pose.ts` (12), `view/frame.ts` (05), `view/stage.ts` (13), `view/screen.ts` (03) | one file, `view/screen.ts`: size, HUD, camera, plates, card, hover |
| tip, minimap | `ui/Tip.tsx`, `ui/Minimap.tsx` (12); `ui/map/` (05) | 12 |
| loading count | `view/loading.ts` + `ui/boot.ts` (12); `app/boot.ts` (06) | 12: the scene may not import `app/` |
| the visitor's person | `sim/visitor.ts` + `view/profile.ts` (14); `view/profile.ts` + a sim command (13) | 14 |
| `NEW_YEAR` | `config/season.ts` (06); `config/features.ts` (15) | `config/season.ts` |

---

## 3. Questions only the owner can answer

Everything here changes something he can see. None is needed to begin; each has a default to build with.

1. **New words** (12 Q2): the hint of `Среднее`, the card without WebGL 2, the message when the graphics card is lost. Default: 12's texts.
2. **Snow** under the plates and behind the walls instead of over everything. Default: yes, shown to him.
3. **Shadows** under tables and chairs, which the old map never had. Default: weak, .22, side by side with the old map before it is kept.
4. **Glow** (bloom) at all: the old map has none, and the evening light of the rooms was taken away as spoiling the picture. Default: only the reception's sign and LED, or off.
5. **Old faults repaired** that change texts (17 Q4): workers counted as students in a room's card, `Студент 12` on both floors, waves in many rooms when the time box is moved, a followed person lost on the stairs. Default: repair, listed in `tools/lib/known.mjs`.
6. `Мой персонаж`: nothing changes; saved persons (`office-v2-me`) must come over as they are, name and clothes. Worth a line in the acceptance list: open the new site in the browser that has one.
