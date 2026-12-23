# 06. Effects: first moments, floor changes, both floors, snow, small life

Old code: `frontend/v2/` (paths below are relative to it; `gl/x.js` is `frontend/v2/gl/x.js`; `index.html` and `config.js` are in `frontend/`, `check.mjs` in `tools/`). `new/src/scene/{intro,floorbuild,floorfade,both,lessonwave,taphop,scenes,snow,celestial}.ts`, `scene/gl/{intro,scenes}.ts`, `office/life.ts` are the mechanical TypeScript copies of the same files. This spec replaces them: delete them when the modules of section 3 are in.

Units used here:

- `px` = "camera pixels": screen pixels at zoom 1. `cam.z` turns them into CSS pixels.
- tile = 1 world unit on the plan (x = plan i, z = plan j). M = 1.6 tiles per metre.
- `u` = world unit. The axonometry is an orthographic camera 30° over the horizon, so 1 u along the camera's right = 42.426 px (`PX·√2`), 1 u of world y = 36.742 px. The old picture draws a tile of height as 24 px, so to look the same **world y = height in tiles × YK, YK = 24 / 36.742 = 0.6532**. The projection area owns YK; every height below is given in px or metres and in u with this YK.
- `rise(px) = px / 36.742` (world y), `side(px) = px / 42.426` (world, along the camera's right).

---

## 1. What it does (checklist)

### 1.1 Loading card, first moments, buttons, greeting (in this order)

1. The page opens with a card over the whole screen: "Picsart Academy · AI Office", "Загружаем офис…", a bar never narrower than 4% that fills as pictures arrive (`index.html:13-21`, `boot.js:14-30`). After 15 s the text becomes "Грузится дольше обычного: проверьте связь или обновите страницу".
2. When everything asked for is here, more than 3 frames were drawn and 250 ms were quiet (or 12 s passed, whatever came), the card fades in 0.4 s and leaves the DOM after 0.7 s. Under it is an **empty navy screen** (`#16233b`): the map is not there yet.
3. In the same frame three things start (`app.js:390-403`): the first moments (intro), the bottom buttons, the greeting's timer.
4. Intro, 3.2 s in all: the floor grows out of its middle (starts at 0.32 s) with one overshoot; walls and glass rise from their foot line, middle first (0.72 s); furniture grows from its own foot (1.06 s); the flight of stairs is built from the bottom up; people grow from their feet (1.6 s); room plates and names grow about their middle (2.06 s); snow last (2.2 s). Everything goes a little past its size and settles. No two things at the same distance start on one beat.
5. Shades on the floor (along walls, window light, under sofas) appear with what casts them, not with the bare floor.
6. The buttons come group after group from 0.25 s, not after the map: in hand within a second.
7. On a first visit on a computer the greeting card comes 3.2 s after the card (UI area).
8. People of a lesson already going are in their places at once if the schedule arrives before people begin to appear; later than that they walk (section 2.2).

### 1.2 Changing the floor

1. Up (1 → 2): the first floor stays exactly where it was on the screen and the camera then glides to the second floor's fit (0.55 s); the old frame fades in 0.46 s; the second floor is built over it: floor, walls, things, people, plates. 1.94 s.
2. Down (2 → 1): the part of the first floor seen through the void stays standing; the rest is built round it. 1.72 s.
3. The snow does not grow again on a floor change.
4. The turn snaps to the nearest quarter, the tip goes away, the floor's button is marked, the floor is remembered in `office-v2-floor`.

### 1.3 Both floors at once

1. Button "1+2" (title "Оба этажа сразу (3)", aria-label "Оба этажа"), key 3, key B, or the wheel turned on outwards past the furthest zoom.
2. The second floor lifts off the first until its bottom edge clears the first's top edge by 26 px (0.76 s, gently in and out). Entered from the first floor, the second comes down from beyond the top of the screen.
3. The camera fits both. By each floor a pill: "1 этаж" in bold, then "N чел.". No room plates, no names, no minimap, no viewers' dots.
4. The floor under the pointer has a lighter pill; the cursor is a hand; a click goes to that floor. Keys 1/2, the floor buttons, Escape, 3 or B also leave.
5. Turning, dragging and zooming work; double click zoom does not.

### 1.4 A lesson begins

A wave runs along the longer side of the room in 0.65 s: tables, chairs, things and people hop once (0.28 m), with a small second hop; the room's plate gives one bounce. Walls and glass stay.

### 1.5 A tap on a person

They hop (0.6 m, 0.46 s, then a small second hop), and the tip pops from its corner.

### 1.6 Small scenes and small life

1. Two people standing within 1.4 m now and then talk: a white bubble with three dots by one head, then by the other's, changing every 3.2 s.
2. A teacher standing at their lesson now and then writes: a white card beside them, three lines written one after another, then clean again.
3. Kitchen, floor 1: steam over the kettle and the coffee press, about three quarters of the time.
4. Plants lean a little, each in its own time. The bouquet in Аудитория 3 (`vase.js`) sways.
5. A laptop with a person at it has a lit screen that breathes and now and then brightens for 0.4 s.

### 1.7 Snow

From 1 December to 15 January inclusive: 150 to 400 flakes, most of them faint specks, a few large turning six-armed flakes, falling onto the floor of the office (all over it, whatever is on the screen) from a little over the walls, swaying with a slow wind, melting at the end.

### 1.8 What switches what off

| Effect | Flag (`features.js`) | `prefers-reduced-motion` | `?test` | light version (old LQ) | other |
|---|---|---|---|---|---|
| intro | `intro` | off | off, `?intro` puts it back | off | `__office.intro()` starts it by force |
| stairs step by step | `stairSteps` | with intro | with intro | off | |
| buttons one by one | `hudIn` | off | off | off | |
| floor built | `floorBuild` | off (instant) | off (falls to the fade) | off | |
| floor cross-fade | `floorFade` | off (instant) | on | off | used only where `floorBuild` does not act |
| both floors | `both` | on, at once | on | off | needs both floors made |
| lesson wave, plate bounce | `lessonWave` | off | on | off | |
| tap hop, tip pop | `tapHop` | off | on | off | |
| talk, writing | `scenes` | off | on | off | below zoom 0.75; on the part seen below floor 2 |
| steam, plants, screens | `life` | **on** (no check in the old code) | on | off | |
| snow | `NEW_YEAR` in `config.js:21-24` | off | on in season | off | `?snow=0` off, `?snow=1` on at any date, also with reduced motion |

`?test` = `SHOWN` false (`intro.js:16`).

### 1.9 Not effects, or dead

- **`celestial.js` is not a sky.** It is a canvas-drawn person ("Celestial Bot", white and gold, a halo and wings) for one name (`pictures.js:132`), used only with `FEATURES.whiteRobots` off (`pictures.js:503`). The white robots stay, so it is dead: do not port it, nor its halo bob.
- **There is no sky, sun, moon or star anywhere.** The background is flat `#16233b`. The only time of day is the tint of `light.js` (light area). A sky by the hour was rejected by the user.
- `dusk.js` is one line: with `FEATURES.nightGlass` the root element gets the class `night` at start, **at any hour**. A check wants it at 12:00 and at 22:30.
- `masterwalk.js` has no effects of its own: steps are in the pictures (people area).
- There is no cat, drone or other small moving thing. ("cat-ears" is a wardrobe item.)
- The cleaner's dust and the technician's sparks (`scenes.js:77-126`) are never drawn for white robots (`scenes.js:67`). Do not port.
- Removed by the user, never to come back: snow gathering on roofs, walls bouncing after a turn, evening room lights, the loading card turning into the floor, reflections of people.

---

## 2. Data and formulas

### 2.1 Intro (`intro.js:16-35, 80-260`)

`PLAN` (ms; `at` = first one begins, `spread` = how much later the farthest begins, `time` = how long one takes, `damp`):

| kind | at | spread | time | damp |
|---|---|---|---|---|
| floor | 320 | 0 | 850 | 5.2 |
| wall | 720 | 420 | 620 | 4.6 |
| thing | 1060 | 680 | 560 | 4.4 |
| person | 1600 | 480 | 520 | 4.2 |
| plate | 2060 | 320 | 460 | 4.6 |
| snow | 2200 | 420 | 480 | 4.4 |

```
STAIR_AT = 140    STAIR_STEP = 150 (ms per tile of height)    JITTER = 80    LAG = 0.07
END = max(at + spread + time * 1.07) + 80 = 3213.6 ms            // the snow's row is the longest

spring(p, damp) = 0                                   p <= 0
                = 1                                   p >= 1
                = 1 - exp(-damp*p) * cos(2.5*PI*p)    else        // 1 at p=.2, peak 1.15..1.21 near .34, dip .96...98 near .74, exactly 1 at p=1
beat(i, j) = fract(sin(i*12.9898 + j*78.233) * 43758.5453) * 80   // ms; fract(v) = v - floor(v)
far(i, j)  = min(1, hypot(i - cx, j - cz) / reach)
reach      = max(1, half the diagonal of the rooms' box)          // floor 1: centre 24.561,15.68, reach 29.14; floor 2: 24.561,14.473, reach 28.51
```

Start of a thing with footprint middle (i, j): `at + spread*far + beat`. Scale `v = spring((clock - start) / time, damp)`; nothing drawn at v ≤ 0.

- **floor**: about the floor's centre; screen width `spring(p, 5.2)`, screen height `spring(p - 0.07, 5.2)`. Pictures lying on the floor (rugs) use the width for both.
- **wall** (`intro.js:168-201`): source not `block`, and kind `pane`, `recwall`, `recend`, or `box` with `wall`, `glass` or `tall`. Height only, from the foot line.
- **thing**: everything else. Uniform, about (footprint middle, its foot height).
- **stairs** (`stairSteps`, source has `flight`): start = 1060 + 140 + footHeightTiles·150; no `far`, no `beat`. The flight must be split in parts of about four steps (`stairs.js:407`).
- **person**: uniform about the feet; (i, j) = where they stand when first seen in this intro (kept, they may walk).
- **plate, name**: uniform about its own middle; delay `320 * min(1, d / 840)`, d = px between the plate and the floor's centre on the screen at zoom 1; no `beat`.
- **snow**: (i, j) = the landing point.
- **shades on the floor** (`popGround`, `intro.js:148`): alpha = `clamp((clock - at - spread*far - beat) / (time * 0.6))`. Along a wall and window light: the wall's row. A sofa's shadow: the thing's row.

Variants, `startIntro(force, how)`:

| | rate | from (ms) | floor | lower part | snow | standing |
|---|---|---|---|---|---|---|
| first moments | 1 | 0 | grows | grows | grows | none |
| up, 1 → 2 (`floorbuild.js:63`) | 1.5 | 300 | grows | as it is | as it is | none |
| down, 2 → 1 | 1.5 | 640 | as it is | (none) | as it is | `inPart`: whatever stands in LOWER_PART ± 0.15 m is there at once |

`clock = from + elapsed * rate`. With the lower part "as it is", what of the first floor lies under a built second floor does not grow.

### 2.2 What waits for the intro

| What | Rule | Source |
|---|---|---|
| lesson people put in place at once, not walking | only on the first look at the lessons and only while the card is up or `clock < 1600` (`nobodyYet`) | `teachers.js:52`, `intro.js:71` |
| lesson wave, tap hop lift | no lift while the intro goes | `gl/people.js:952` |
| talk bubbles, writing card, laptop glow | not while that person's scale < 1 (skipped in the intro) | |
| speech bubbles over heads | only once `popPlate >= 1` | `names.js:290` |
| greeting | 3200 ms after the card (300 with `?hello`) | `hello.js:117` |
| `?open=` | 1200 ms after start, then polled each 300 ms | `appmode.js:66` |
| slow device watch | starts 3500 ms after the card; not while hidden, turning, editing, both floors, gap > 250 ms | `app.js:419-422` |
| the other floor's wear pictures | 6000 ms after start, not on a touch device | `app.js:584` |
| pictures nobody sees yet | held until the card goes (`releaseAhead`) | `boot.js:26` |

### 2.3 Buttons (`hudin.js`, `style.css:60-80`)

`.hud` gets `--hud-at: 250ms` (120ms with the intro off) and class `hud-in`; `.group` children: `hud-pop 0.4s cubic-bezier(.3,1.55,.5,1) both`, delays +0 / 60 / 120 / 180 ms. Class removed at the last group's `animationend`, or after 4500 ms.

### 2.4 Floor change (`floorbuild.js`, `app.js:443-483`)

```
marks: 9 points of floor 1, (u, v) in {.1,.5,.9}² over LOWER_PART = [5.1, 8.68, 24.99, 19.6] m, projected before (a) and after (b) the change
fitOf(a, b): b = s*a + t by least squares, no turn; null when the spread <= 1 or the numerator <= 0
start camera: cam.x += ((W/2)*(s-1) + tx) / cam.z;  cam.y += ((H/2)*(s-1) + ty) / cam.z;  cam.z /= s;  then flyTo(the fit): .55 s, quadratic in-out
old frame over the new one: k = cam.z / z0;  x' = k*x + (W/2)*(1-k) + (x0 - cam.x)*cam.z   (y the same)
                            alpha = 1 - p*p*(3 - 2*p),  p = elapsed / 460 ms
```

Nine points, not two: under floor 2 the part is stretched east-west by up to 1.03 m (`fitX`, `office/storeys.ts`), so no two points say it all.

Cross-fade (`floorfade.js`): 520 ms, `e` = cubic in-out, the new frame over the old one with alpha `min(1, 1.15*e)`. With marks both frames also move as one (scale `s^e`). In production this moving variant is reached only under `?test`; the plain one (no marks) is used by both floors.

### 2.5 Both floors (`both.js`, `building.js:108-163`)

```
TIME = 760 ms, e moves by dt/760 (dt <= 100 ms), k = cubic in-out(e)
full = max(0, box2.bottom + 26 - box1.top)  px, with floor 2 in its place one storey up (3.84 tiles = 92.16 px)
entered from / going to floor 2:  gap = full * k
entered from / going to floor 1:  gap = full + (1-k)*far,  far = 1.15*H / min(cam.z, homeZ) + 0.5*(height of box2)
```

`full` for the present plan at quarter turns 0/1/2/3: 1029 / 1213 / 1044 / 1218 px (28.0 / 33.0 / 28.4 / 33.1 u of world y). It changes continuously during a turn: recompute while turning.

Fit at 1600×900: floor 1 zoom .638 / .596 (even / odd turns), floor 2 .658 / .613, both .347 / .299.

Wheel (`input.js:436-457`): `dy` in px (lines ×16, pages ×H); outward, no ctrl, `cam.z <= minZ*1.003`, not both, editor shut: add up, restart after a pause > 500 ms; at ≥ 260 enter; then further outward wheel is swallowed for 700 ms, each event prolonging it by 250 ms.

Keys by `e.code` (`Digit3`, `Numpad3`, `KeyB`): they work with a Russian or Armenian layout. A check sends "փ" with `Digit3`.

Entering is refused when: already in, the editor is open, fewer than two floors made. (`busy()` also refuses during the intro, but only the 2D draw ever sets it: on the WebGL map entering during the intro works. Keep it allowed.)

Entering: let go of the followed person, hide the tip and the room card, fit both (whole box on a phone too). Leaving to floor n: n becomes the shown floor with the picture not moving, remembered in `office-v2-floor`, cursor cleared, fit n, buttons marked. `endBoth()` (floor change, `goRoom`, following a person, opening the editor): at once, plain cross-fade.

Plain cross-fades are needed at three moments: entering from floor 2 (its first-floor part becomes the whole, unstretched first floor), arriving back at floor 2, `endBoth()`.

Plates (`both.js:149-199`), CSS px, W and H the screen:

```
f = 14 (12 if W < 700); pad = .85f; h = 2.1f; radius h/2
text: "N этаж" weight 700 size f, gap .7f, "M чел." weight 500 size f-1; font "Golos Text"
x = clamp(x0 - .45w, 10, W - w - 10);  y = (y0+y1)/2 - h - max(36, .2*(y1-y0))     // x0,y0,x1,y1: the floor's box on the screen
fill rgba(15,23,42,.82), line 1px rgba(148,163,184,.35), text #f8fafc and rgba(203,213,225,.9)
hover: fill rgba(30,41,70,.96), line rgba(165,180,252,.9)
alpha = k, not drawn at <= .02; gone at once when leaving
M = people of that floor not out, not gone, not absent
```

Floor under the pointer: floor 2's box first, then floor 1's.

### 2.6 Lesson wave (`lessonwave.js`)

```
RUN = 650 ms   HOP = 400 ms   HIGH = .28 m = 10.75 px = .2926 u   end = 650 + 400*1.6 = 1290 ms
hop(p) = sin(PI*p) for 0<p<1;  .22*sin(2*PI*(p-1)) for 1<=p<1.5;  else 0
far = (position along the longer side - its start) / its length    // of the union box of all rooms of that name
lift(i, j) = hop((t - far*650) / 400) * HIGH     only where i, j is inside a room's rectangle shrunk by .25 tile
plate scale = 1 + .32*exp(-3.5p)*sin(2.5*PI*p),  p = t / 520 ms
```

A thing is lifted by the middle of its footprint, as a whole, with its shadow and the laptops on it. Trigger: every 400 ms compare the names in `world.live` with the last look at that floor; a new name starts a wave; the first look never does. `live` itself is refreshed every 4 s.

### 2.7 Tap hop (`taphop.js`, `input.js:405`, `style.css:223-234`)

`TIME = 460 ms, HIGH = .6 m = 23.04 px = .6271 u; lift = p<1 ? sin(PI*p) : .25*sin(2*PI*(p-1))`, over at p = 1.5 (690 ms). Not when the tap hit a plate, with the editor open, or with both floors shown. A second tap restarts it. Tip: class `pop`, `tip-pop .42s cubic-bezier(.3,1.6,.5,1)` from scale .55 and opacity 0, origin 0 0; removed after 450 ms.

### 2.8 Talk and writing (`scenes.js:13-34, 132-214`)

```
seed(person): h = 7; each char of (id || person): h = (h*31 + code) % 9973;  seed = h / 9973
onNow(t, seed, period, part): p = fract(t/period + seed); p > part ? 0 : min(1, p*period/.9, (part-p)*period/.9)
still(p): not moving, sitting, out, gone, on the flight, or an editor's ghost
```

t in seconds. Shown at `cam.z >= .75`.

**Pairs**: go through the floor's people in order; still, not staff, not in a lesson, not a lesson's teacher; each takes the first later one not yet taken within 1.4 m = 2.24 tiles.

**Talk**: s = seed of the pair's first; on = onNow(t, s, 14, .5); q = (t + 20s)/3.2; even floor(q): the first speaks, odd: the second; alpha = on·min(1, f/.15, (1-f)/.15), f = fract(q). Bubble by the speaker, `side` = towards the other on the screen: 19×10 px pill, middle x = side·27.69 px from the feet, bottom 66.1 px over the feet; fill rgba(255,255,255,.95), line .8 px rgba(100,116,139,.45). Tail (`scenes.js:140-144`): with tx = middle x − 4.5·side and by = the bubble's bottom, the triangle (tx − 2.5, by − .5), (tx − 3·side, by + 4), (tx + 2.5, by − .5), y down. Dots: r 1.3 px at −5, 0, +5, `#64748b`, alpha × (.35 + .65·max(0, sin(2.4t − .7k))).

**Writing**: person is `lessonTeacher` with a `lesson`; on = onNow(t, seed, 16, .55). Card 26×18 px, corner 2.5, middle x = +40.4 px (always to the right for white robots: `rb.right` is never false), top 76.6 px over the feet; fill rgba(248,250,252,.96), line .9 px rgba(71,85,105,.55). c = fract((t + 30·seed)/6). Line k = 0,1,2: written part w = clamp((c − .22k)/.2); from 4 px off the left edge, length 18·(.8, .6, .7)[k]·w, y = top + 5 + 4.5k, width 1.1, colour `person.color || "#2563eb"`, wobble y += .6·sin(.9·x + k).

### 2.9 Steam, plants, screens (`life.js`, `kitchen.js:266-276`)

**Steam**, metres of floor 1's plan, height over the floor: kettle (30.295, 4.95, 1.15) seed 1; coffee press (30.275, 3.96, 1.09) seed 2. (Export them from the kitchen model as `EMITTERS`; do not retype.)

```
rise = .42 m = 16.13 px;  w = .22*rise = 3.55 px
on = clamp(2*sin(.13t + 2.4*seed) + 1.3)                 // a turn of 48 s, off for about a quarter of it
puff k = 0..3:  p = fract(.3t + k/4 + .13*seed)
  x = sin(1.7t + 2.1k + seed)*w*p,  y = rise*p,  radius = w*(.3 + .7p),  alpha = .6*on*sin(PI*p)
  white; rim #8f9bb0, width max(.15, .12w) = .43 px, at .45 of the alpha
```

**Plants** (`plants.js:320-345`): lean = `.028*sin(1.25t + 1.7*seed) + .01*sin(2.9t + 2.3*1.7*seed)`; a point moves along the screen's right by lean × its px over the pot's rim; under the rim nothing moves. In world units: `lean * (y - rimY) * .866` along the camera's right (36.742/42.426 = .866).

**Bouquet** (`vase.js:325-377`): heads ±.012 m on both plan axes at 1.1 and .83 rad/s, leaves ±.06 rad at 1.3 rad/s, redrawn 15 times a second.

**Screen glow** (`life.js:79`, `gl/people.js:432-490`): only a laptop with a part of role `front` and colour `#3e5c84`, with a person sitting at it (within .95 tile on its open side, looked up every 110 ms), the face to the camera.

```
ph = (7.1*i + 3.7*j) % 6.28                              // i, j: the laptop's place, tiles
a  = .4 + .12*sin(1.7t + ph) + (sin(.9t + 3*ph) > .985 ? .25 : 0)
colour = mix(#3e5c84, rgb(170,210,255), a)               // mixed in sRGB, unlit
```

### 2.10 Snow (`snow.js`)

Season: month 12 day ≥ 1, or month 1 day ≤ 15, the visitor's local date.

```
n = clamp(round(W*H/3800), 150, 400)                     // CSS px
k = random^1.9;  far = k < .3  (about 53% of them)
half size r   = far ? 2.4 + 8k : 3.6 + 11(k-.3)          // CSS px, times big
speed v       = 11 + 22k                                 // px/s
alpha a       = far ? .5 + 1.2k : .55 + .55(k-.3)
from          = 110..250 px over the floor
near = .5+.5k;  sway = (3..9)*(.5+k) px;  ph 0..2PI;  f .25...7 rad/s;  rot 0..2PI;  spin ±.5 rad/s;  tum 0..2PI;  tumV .4..1.3 rad/s
each frame: dt <= .05 s, nothing while the page is hidden
  big  = clamp(sqrt(cam.z), .55, 1.9)
  wind = 5*sin(.11c) + 4*sin(.037c + 1.3) px;   gust = 1 + .18*sin(.19c + .6)          // c: seconds of snow
  up  -= v*gust*dt;     x += (sin(ph)*sway + wind*near) * cam.z * min(1, up/40)
  alpha = min(1,a) * min(1, (from-up)/30 + .03, up/12)
  size  = r*big*spring of 2.1;   near ones: first flattened along their own y by .45 + .55*|cos(tum)|, then turned by rot
```

Landed: a new random flake from the top. First ones start anywhere on their way. Far ones are drawn first. Colours are not tinted by the hour.

Landing point (`app.js:191-231`): a room by its area, a point in it, then ±3.5 tiles of jitter. On floor 2: with weight .7 × area of LOWER_PART also the first floor's part (not under a room of floor 2, up to 6 tries; jitter ±.6). With both floors: over both, by area (1574.9 and 912.5 tiles²).

Pictures, in a 56×56 field, middle 0, R = 28:

- speck: radial, white 1 at 0, white .85 at .35, rgba(150,175,220,.3) at .6, rgba(150,175,220,0) at 1.
- three flakes, 6 arms at 60°: arm length 19, 19, 15. Twigs [distance, t], each a pair of strokes from (d, 0) to (d + .75t, ±t): kind 0 [8,5] [13,4]; kind 1 [12,5]; kind 2 [11,3.5]. Hexagon in the middle, radius 3, 5 (turned 30°), 7. Round caps and joins, white; first pass width 2.3 with a shadow rgba(70,100,165,.7) blur 5, second pass width 2 without.

---

## 3. In the new architecture

### 3.1 Files

```
config/season.ts                NEW_YEAR, inSeason(date), snowWanted(query, calm, quality)          pure, test
config/features.ts (exists)     flags of 1.8; LQ branch removed
view/calm.ts                    isCalm(): one matchMedia, also written into uCalm
view/timeline.ts                PLAN, STAIR_AT, STAIR_STEP, spring, beat, farOf, introStart, hopOf, plateBounce   pure, test
view/intro.ts                   the intro's clock: start, tick, state, nobodyYet                    pure, test
view/floorChange.ts             marks, fitOf, startPose                                             pure, test
view/both.ts                    gap, state machine, wheel accumulator                               pure, test
view/lessonWaves.ts             which lesson has just begun; the going waves                        pure, test
sim/talkers.ts                  pairs of people standing together, seedOf                           pure, test
scene/effects/clock.ts          the shared uniforms
scene/effects/things.ts         per-thing data textures
scene/effects/thingChunk.ts     GLSL: pop, hop, sway, glow; patchThings(material)
scene/effects/FrameKeeper.tsx   the last frame kept and faded
scene/effects/Snow.tsx  scene/effects/snowField.ts (pure, test)
scene/effects/SmallScenes.tsx   talk, writing, steam in one mesh
ui/boot/Boot.tsx  ui/boot/useHudIn.ts
```

`view/*` and `sim/talkers.ts` have no three.js. `scene` reads them, the UI does too (plates, HUD, tests).

### 3.2 Draw calls

| Mesh | Draw calls | When |
|---|---|---|
| snow | 1 | in season |
| talk + writing + steam | 1 | High and Medium |
| old frame | 1, full screen, no depth | 0.46 to 0.52 s after a change |
| both floors' plates | in the label system's calls | both floors |
| intro, wave, plants, screen glow | 0 | inside the building's own materials |

### 3.3 Shared uniforms

```ts
// scene/effects/clock.ts: module objects, the same reference in every material
export const U = {
  uTime:   { value: 0 },            // seconds, sceneTime of the app; stops while the page is hidden
  uCalm:   { value: 0 },            // 1: reduced motion
  uRight:  { value: new Vector3() }, // the camera's right on the floor: (cos a - sin a, 0, -sin a - cos a) / √2, a: the turn
  uPx:     { value: 1 },            // world units (sideways) of one CSS pixel: 1 / (42.426 * cam.z)
  uSway:   { value: 1 },            // 0 on Low: plants, bouquet and screens still
};
/** One set for each storey: its own materials, the same programs (customProgramCacheKey). */
export interface StoreyUniforms {
  uIntro: { value: number };        // ms of the intro's clock; -1: this storey is as it is
  uStand: { value: number };        // 1: things of the part seen from floor 2 stand from the start (going down)
  uThings: { value: DataTexture };  // written once when the floor is built
  uLive: { value: DataTexture };    // hops, lit screens
  uShade: { value: number };        // 0..1: this storey's cast shadows during its intro
  uShadowShift: { value: Vector3 }; // where this storey lay when the shadow map was taken, less where it is now (trap 6)
}
export const storeyU: Record<FloorNo, StoreyUniforms>;
```

Two storeys need two values of `uIntro`: going up, the first floor's part below stays as it is while the second floor is built over it.

One place writes them, once a frame, right after the camera has moved. Order of a frame:

`camera → both (gap) → intro clock → waves → uniforms → instanced people, labels → render + post → FrameKeeper.draw → FrameKeeper.copy + the floor swap, if asked for`.

### 3.4 Per-thing data (the core of the intro, wave, sway and glow)

Everything on a floor stays merged in a few meshes. Each vertex has one extra attribute `aThing` (float, the thing's number); each thing has a record in a texture, written **once when the floor is built**.

```ts
// scene/effects/things.ts
export type Grow = 0 /* never: always there */ | 1 /* wall: height only */ | 2 /* thing: uniform */ | 3 /* shade: alpha */;
export interface ThingRecord {
  /** middle of the footprint and the foot, world units, in the floor's own space */
  x: number; y: number; z: number;
  grow: Grow;
  /** ms of the intro's clock it begins at (view/timeline.ts introStart); time and damp follow from the kind */
  start: number; time: number; damp: number;
  /** stands in the part of floor 1 seen from floor 2: there at once when going down */
  inPart: boolean;
  /** hops in a lesson's wave: things and furniture, not walls, glass, floor, stairs */
  hops: boolean;
  /** plants: the seed and the pot's rim (world y); 0: does not sway */
  sway: number; rim: number;
}
/** uThings: RGBA32F, NearestFilter, 3 texels per thing in a row of a 3*N x rows sheet (N <= 680 a row for 2048). */
export function packThings(list: ThingRecord[]): DataTexture;
/** uLive: RGBA32F, one texel per thing: r = when its hop begins (seconds of uTime; -1e4: none), g = screen lit 0..1, b, a: free (focus dimming may use b). */
export class LiveThings { constructor(n: number); hop(id: number, at: number): void; lit(id: number, on: boolean): void; flush(): void; texture: DataTexture }
```

- A thing whose parts must behave differently gets several records with the **same pivot and start**: the plant on a table (`workrow.ts` foliage) and the laptop on it are records of their own, grow with the table and hop with it.
- `LiveThings` keeps one Float32Array; `flush()` sets `needsUpdate` only if something changed. Some 1500 things (an estimate) = 24 KB, a few times a minute.
- Editor: a floor rebuilt makes new textures of its new list; dispose the old ones. While an item is dragged only its own small mesh changes, not the textures.
- The first floor's part under floor 2 uses floor 1's textures; its stretch is the storeys area's (things keep their size: the shift is of the pivot, not of each vertex).

```glsl
// scene/effects/thingChunk.ts, put in by onBeforeCompile (as ai-brain-town's patchShift does): after <begin_vertex>
attribute float aThing;
uniform sampler2D uThings, uLive;  uniform float uIntro, uTime, uStand, uSway;  uniform vec3 uRight;
// (sketch: grow, inPart and hops are unpacked from A.w)
varying float vGlow;  varying float vShade;

float popOf(float p, float damp) { return p <= 0. ? 0. : p >= 1. ? 1. : 1. - exp(-damp * p) * cos(7.8539816 * p); }
float hopOf(float p) { return p <= 0. || p >= 1.5 ? 0. : p < 1. ? sin(3.14159265 * p) : .22 * sin(6.2831853 * (p - 1.)); }

vec3 thingAt(vec3 p) {
  int id = int(aThing + .5);  int row = textureSize(uThings, 0).x / 3;
  ivec2 c = ivec2((id % row) * 3, id / row);
  vec4 A = texelFetch(uThings, c, 0);                 // x, y, z, grow + 8*inPart + 16*hops
  vec4 B = texelFetch(uThings, c + ivec2(1, 0), 0);   // start, time, damp, sway
  // sway before the pop, so a growing plant does not swing wider
  if (uSway > 0. && B.w > 0.) { float q = 1.7 * B.w, rim = texelFetch(uThings, c + ivec2(2, 0), 0).x;
    p += uRight * .866 * max(0., p.y - rim) * (.028 * sin(1.25*uTime + q) + .01 * sin(2.9*uTime + 2.3*q)); }
  if (uIntro >= 0.) { float v = uStand > 0. && inPart ? 1. : popOf((uIntro - B.x) / B.y, B.z);
    p = grow == wall ? vec3(p.x, A.y + (p.y - A.y) * v, p.z) : A.xyz + (p - A.xyz) * v; }
  if (hops) p.y += .2926 * hopOf((uTime - texelFetch(uLive, ivec2(id % 2048, id / 2048), 0).r) / .4);
  return p;
}
```

At v = 0 the triangles collapse to a point: nothing is rasterised, no discard needed. Normals: walls are axis-aligned, things scale evenly, so the normals stay right.

The same chunk goes into: solids, edge lines, glass, decals on walls, contact shades (these take `vShade` = the alpha of 2.1 and do not scale).

**The floor** is a group, not a shader. With r = `uRight` and f = (cos a + sin a, 0, cos a - sin a) / √2 (down the screen, on the plan), a point d from the floor's centre goes to `r * sx * dot(d, r) + f * sy * dot(d, f)`; sx = `spring(p, 5.2)`, sy = `spring(p - .07, 5.2)`. As a matrix round the centre:

```
m_xx = sx*r.x² + sy*f.x²    m_xz = m_zx = sx*r.x*r.z + sy*f.x*f.z    m_zz = sx*r.z² + sy*f.z²    m_yy = 1
```

`matrixAutoUpdate = false`, the numbers written in place, only while the intro goes. Rugs and pictures on the floor are a second group with sy = sx. At sx ≤ 0 or sy ≤ 0: `visible = false`.

**People**: instance attribute `aPop` (1 number), computed on the CPU for the people of the floor only while the intro goes; `aLift` (world y) from the hop and the wave. Both live in the people area's instance buffer.

**Plates and names**: the label system multiplies its scale by `platePop(px from the centre) * plateBounce(room)`.

**Shadow map**: taken once, before the intro, with everything in place. During the intro ramp the storey's `uShade`: 0 until clock 1500, smoothly to 1 at 2700; on a floor change by the same clock. It goes in by replacing `directionalLightShadow.shadowIntensity` with `directionalLightShadow.shadowIntensity * uShade` in `ShaderChunk.lights_fragment_begin` (in `onBeforeCompile` the includes are still names: put the changed chunk in place of the `#include`). Not `light.shadow.intensity` itself: that is one number for both storeys, and going up the shades of the first floor's part, which stays, would blink. Never re-render the map in the intro.

### 3.5 The clocks

```ts
// view/timeline.ts
export const PLAN: Record<"floor" | "wall" | "thing" | "person" | "plate" | "snow", { at: number; spread: number; time: number; damp: number }>;
export const INTRO_END: number;                                   // 3213.6
export function spring(p: number, damp: number): number;
export function beat(i: number, j: number): number;
export function farOf(i: number, j: number, floor: { centre: Vec2; reach: number }): number;
export function introStart(kind: "wall" | "thing" | "person" | "snow", i: number, j: number, floor: { centre: Vec2; reach: number }): number;
export function stairStart(footTiles: number): number;
export function hopOf(p: number, second: number): number;         // second: .22 the wave, .25 the tap
export function plateBounce(ms: number): number;

// view/intro.ts
export interface IntroHow { rate: number; from: number; floor: boolean; lower: boolean; snow: boolean; standPart: boolean }
export const FIRST: IntroHow; export const UP: IntroHow; export const DOWN: IntroHow;
export interface Intro {
  /** ms of its clock; -1: not going */
  readonly clock: number;
  readonly how: IntroHow;
  start(how?: IntroHow): void;
  /** once a frame. Real time, but never more than 100 ms a frame */
  tick(dtMs: number): void;
  nobodyYet(): boolean;
}
```

The step is capped at 100 ms because the first frames after the card take 0.3 to 0.5 s: with the bare clock the floor, which begins at 0.32 s, can appear half grown. The whole thing then lasts a little longer on a slow machine; the buttons (CSS) keep their own time.

Before the card goes the scene draws at least two whole frames under it with `uIntro = -1` (materials compiled with `gl.compileAsync`, textures up, shadow map taken, post chunk loaded). In the frame the card goes `uIntro` becomes 0.

### 3.6 Loading card

```ts
// app/boot.ts
export interface BootTask { name: string; weight: number; promise: Promise<unknown> }
export function boot(tasks: BootTask[]): void;     // drives #boot-bar, then commands.reveal()
```

Keep in `index.html` (not React): `#boot`, `#boot-text`, `#boot-bar`, the 15 s inline script, so the card is there before any JavaScript. Tasks: atlases of the people, wear of the shown floor, font, both floors' geometry, `compileAsync`, one full frame. Gone when all are done, or 12 s after start. A failed picture counts as done. `reveal()` sets `ready` in the store; Boot adds `.done`, removes the element after 700 ms.

`useHudIn(ready)`: adds the class and `--hud-at`, removes it (2.3).

### 3.7 Floor change

```ts
// view/floorChange.ts
export function marksOf(project: (i: number, j: number, out: Vec2) => void, out: Float32Array): void;   // 9 points
export function fitOf(a: Float32Array, b: Float32Array): { s: number; tx: number; ty: number } | null;
export function startPose(fit: Fit, home: Cam, W: number, H: number): Cam;

// scene/effects/FrameKeeper.tsx
export interface FrameKeeper {
  /** After this frame is on the screen: copy it, then run swap (the store changes, the camera is placed). */
  change(swap: () => void, how: { ms: number; ease: "smooth" | "cubic"; follow: boolean }): void;
  drop(): void;
}
```

- `copyFramebufferToTexture` into a `FramebufferTexture` of the drawing buffer's size, straight after the last pass drew to the screen, in the same task. (three always asks for an alpha channel in the canvas, so RGBA fits.) Made at the first change, freed 2 s after use or on a resize.
- Drawn after the post pass: one quad, raw `ShaderMaterial`, no tone mapping, no colour conversion (the copy already is what the screen shows), `depthTest: false`, alpha from 2.4 (`smooth`) or `1 - min(1, 1.15*e)` (`cubic`).
- `follow` true: the quad follows the camera by the formula of 2.4 (floor built). false: it stays (both floors).
- The moving cross-fade of `floorfade.js` (marks, `s^e`) is **not ported**: production never shows it. With `floorBuild` off, or under `?test`: the plain cross-fade.
- Both floors' geometry is built at boot, so a swap only changes visibility. Without that the first built frame is 100 ms and more.
- Labels, if they are DOM, are not in the copy: hide them at the swap; they grow back from clock 2060.

`commands.setFloor(n)`: endBoth → marks → snap the turn → fit → marks → `keeper.change`. Reduced motion: only the swap.

### 3.8 Both floors

The world is fixed: floor 1 stands at y = 0; floor 2's group at y = STOREY·YK (2.508 u) and moved on the plan by −UNDER so the two line up. `both` changes one number, the y of floor 2's group: `+ rise(gap)`.

```ts
// view/both.ts
export interface BothState { on: boolean; e: number; from: FloorNo; far: number }
export function gapPx(s: BothState, full: number): number;
export function tickBoth(s: BothState, dtMs: number): "settled" | "parting" | "together";   // "together" once, in the frame e reaches 0
export function fullGap(box1: Rect, box2: Rect): number;
export function makePull(): (dy: number, now: number, atEdge: boolean) => "enter" | "swallow" | "zoom";
```

- Boxes: project all room corners (16 rooms × 4 corners × heights 0 and 2.4 m) of each floor into preallocated arrays; only when the turn changes. The plan's own bounding box is too large at a turn.
- `uShown` of floor 1: seen from floor 2 alone it is the part, stretched; with both it is whole and unstretched. The swap happens under a cross-fade (`keeper.change`, `follow: false`).
- The camera always aims in world space of the shown floor; leaving to the other floor changes `floor` in the store and the camera's target by the storey's offset (with the gap of that moment), so the picture does not move.
- People on the flight between the floors all belong to floor 1's flight while both are shown.
- `BothPlates`: two labels in the label system (kind `floor`), numbers of 2.5; the count read once a second, drawn anew only when it changes.
- The hover and the click test the projected boxes, no raycast.

### 3.9 Lesson wave and tap hop

```ts
// view/lessonWaves.ts
export interface Wave { floor: FloorNo; room: string; at: number; rects: Rect[]; alongX: boolean; lo: number; len: number }
export function createLessonWatch(): {
  /** at each new `live` of a floor. loaded: the schedule has come. shown: this floor is on the screen now */
  look(floor: FloorNo, live: Iterable<string>, loaded: boolean, shown: boolean): string[];
};
export function waveDelay(w: Wave, i: number, j: number): number | null;    // seconds; null: not in the room
```

- Called when the lessons are refreshed (an event of the sim), not by a poll in the frame.
- A wave starts: for each thing of the floor with `hops` whose middle is in the room, `live.hop(id, now + delay)`; `flush()`. From then on it is the shader's. No list walked per frame.
- People: each frame, only while a wave goes (1.29 s): `lift = hopOf(...)` for people of the floor. Tap: a small array of {person, since}; empty nearly always.
- The first look after the schedule has come, after a floor change and during the intro only records names: no wave.

### 3.10 Small scenes

`SmallScenes.tsx`: one `InstancedBufferGeometry` quad, capacity 64, one `ShaderMaterial` that draws all kinds as distance fields; `transparent`, `depthTest`, no `depthWrite`, `toneMapped: false`.

```ts
// per instance, written only when the list changes (100 ms tick) and while that person hops
aAt: vec4   // feet x, y, z (world), kind: 0 talk first, 1 talk second, 2 writing, 3 steam
aWho: vec4  // seed, side (-1 | 1) or the puff's number, 0, 0
aInk: vec3  // the writing's colour, sRGB
// sim/talkers.ts
export function seedOf(p: { id?: string; person?: string }): number;
export function talkers(people: readonly Person[], out: Pair[]): number;    // fills out, gives the number; no allocation
```

- `talkers` runs on the sim's 100 ms step only when somebody of the floor started or stopped (else the pairs cannot change); 91 people, worst case 4000 distance tests.
- All of 2.8 and 2.9 that depends on t is in the vertex shader (on/off, whose turn) and the fragment shader (dots, lines). An instance that is off gets a zero size.
- Quads stand upright facing the camera: x along `uRight` by `side(px)`, y along world y by `rise(px)`; then the whole quad moved 0.3 u towards the camera so that it lies over its own person. (In an orthographic view that does not move it on the screen.)
- Steam: 8 instances, always in the list on floor 1.
- Zoom below .75: `mesh.visible = false` for talk and writing (count only the steam).

### 3.11 Snow

One draw call, nothing per flake on the CPU.

```ts
// scene/effects/snowField.ts   (pure; the same arithmetic as the shader, for tests and __snow)
export interface Flakes { a: Float32Array /* k, cell 0..3, from, offset */; b: Float32Array /* sway, ph, f, seedInt */; c: Float32Array /* rot, spin, tum, tumV */; n: number }
export function makeFlakes(n: number, random: () => number): Flakes;                  // sorted far to near
export const LAND = 1024;                                                             // rows of the landing table
export function landing(rooms: SnowRooms, random: () => number, out: Float32Array): void;   // x, y, z, 1 if it rides on floor 2
export function flakeAt(f: Flakes, i: number, fall: number, clock: number, land: Float32Array, ground: boolean, out: Vec3): void;
```

```glsl
uniform float uFall;    // ∫ gust dt, seconds, from the CPU
uniform float uClock, uBig, uUpper /* y of floor 2's group beyond its storey */;
float gone  = v * uFall + offset;                       // px fallen since the start
float turn  = floor(gone / from);   float up = from - (gone - turn * from);
int   row   = (seedInt + int(turn) * 613) & 1023;       // whole numbers: the TS mirror gives the same row
vec4  land  = texelFetch(uLand, ivec2(row, 0), 0);
vec3  at    = land.xyz + vec3(0, up / 36.742 + land.w * uUpper, 0) + uRight * side((sin(uClock*f + ph)*sway + wind*near) * min(1., up/40.));
vec2  q     = corner * r * uBig * pop;                  // CSS px; near ones turned and flattened first
at += uRight * q.x * uPx + vec3(0, q.y * uPx * 1.1547, 0);   // 1.1547 = 42.426/36.742
at += toCamera * 2. * r * uBig * uPx * 1.1547;               // else the floor cuts the lower half at landing
```

- `wind` and `uBig` are computed once per frame on the CPU. `dt` ≤ .05 s, no step while hidden.
- `uFall` grows for days on a wall screen: when it passes 3600, move it into `offset` and `seedInt` (one pass over n flakes) and start from 0, or single precision shows after about a week.
- The landing table is made anew when the floor, `both` or the rooms (editor) change. That respreads all flakes at once, as the old one does.
- `pop`: the spring with `start` from the landing point, computed in the shader from `uIntro`, the floor's centre and reach. When `how.snow` is false: 1.
- Atlas: one canvas, 4 cells of 128 px (2× the old pictures and a margin of 8), mipmaps, premultiplied alpha, sRGB.
- `depthTest: true`, `depthWrite: false`, `toneMapped: false`, `renderOrder` after glass and people, before the labels. Flakes behind a wall are hidden by it.
- Not tinted by the hour, kept out of the bloom (see 4.13).
- `n` from the screen's size at start and on resize: `geometry.instanceCount`, buffers always made for 400.
- Under `?test`: `globalThis.__snow(ground = false)` gives `[x, y][]` on the screen for all n flakes.

### 3.12 Sway, bouquet, screen glow

- Plants: the thing's record (`sway` = seed, `rim`). `uSway` = 0 on Low.
- Bouquet: the same record: it leans as one. The old separate sway of each head is ≤ .6 px at zoom 1.
- Screen: the vertices of the screen face carry a material flag (colour alpha or `aRole` = 1). In the fragment: `mix(sRGB(#3e5c84), sRGB(170,210,255), a * lit)`, unlit, converted to linear. `lit` from `uLive.g`; `ph` from the record's x, z. The people area says who sits: once per 110 ms tick at most, on changes only.

### 3.13 Quality

| | High | Medium | Low | reduced motion |
|---|---|---|---|---|
| intro, floor build, both, waves, hops | yes | yes | yes | no; both: at once |
| snow | n | n | none | none (`?snow=1`: yes) |
| talk, writing | yes | yes | no | no |
| steam, plants, screens | yes | yes | no | yes, as now |

The old light version had none of the first row: there every frame of it cost canvas painting. Here it costs a uniform. `quality` changes at run time: `Snow` and `SmallScenes` unmount, `uSway` = 0.

### 3.14 Tests

vitest: `spring` (0, 1, first crossing at .2, peak < 1.22), `INTRO_END`, `introStart` in the middle and at a corner; intro clock with a 400 ms frame; `fitOf` (exact similarity, degenerate → null); `gapPx` at e = 0, 1 for both ways; wheel pull (259 no, 260 yes, 501 ms pause, swallowing); lesson watch (first look, late schedule, other floor, back); `talkers` (order, staff, 2.24 tiles, nobody twice); `inSeason` (30 Nov, 1 Dec, 15 Jan, 16 Jan); `flakeAt` (up within 0..from, landing row stable within a cycle, new one after), `landing` (all rows inside a room ± 3.5, shares by area ± 5%).

Site check (the old ones import `/v2/*.js`; the new ones need `__office`): `__office.intro()`, `__office.introGoing()`, `__office.both()` → `{ on, boxes }`, `__snow`. Kept meaning: the intro starts with < 15% of the ink, grows, ends within 5% of the still picture, is over in 5 s (`check.mjs:687-697`); key 3 with a foreign layout, click, Escape (`:551-580`); snow spread keeps > 80% after zoom ×5 and back (`:629-642`); with both floors ≥ 15% of the flakes on each, ≤ 2% beside, n > 100 (`:659`); class `night` at noon and at 22:30 (`:614`).

---

## 4. Traps

1. **The card may not turn into the map.** Five tries were thrown away: the frames right after the card last 0.3 to 0.5 s, so anything timed across it jumps. The card only fades; the map starts from nothing.
2. **`uIntro` must be 0 in the very frame the card starts to fade**, and −1 in the warm-up frames under it. The other way round the finished map flashes.
3. **Overshoot is fine here because it happens once.** Do not put a spring on turns, both floors, the camera or anything that repeats: the wall bounce was removed for that.
4. **Billboards that face the camera squarely are cut by what stands behind them.** A quad perpendicular to the view keeps the depth of its feet, but an upright figure's head is nearer to the camera; a wall less than .95 tile behind a person would cut the head off. Use upright quads (x along the camera's right, y along world y, height px / 36.742). Same size on the screen, right depth. Same for bubbles, cards, snow.
5. **What lies below the feet's line is cut by the floor.** Move the quad towards the camera by 2 × that length.
6. **One shadow map and two storeys.** Floor 2 stands over floor 1: in one map its slab puts the whole first floor in the shade, and a storey that moves apart drags its shadows off. Take the map with floor 2 pushed aside on the plan (for example +60 in x, only while the map is taken) and add `uShadowShift` (that push, less the gap of now) to `worldPosition` in floor 2's materials between `<worldpos_vertex>` and `<shadowmap_vertex>` (the latter reads `worldPosition`). One light, one map, each storey only its own shade, any gap.
7. **Static shadows in the intro** lie on a bare floor unless `uShade` is ramped (3.4).
8. **Late schedule = every room waves.** `live` is an empty map first and fills when the slow schedule comes; the old code then waved everywhere. Watch only from `schedule != null`.
9. **A lesson begun while the other floor was shown** waved on return (old behaviour, reads as a glitch over a building floor). Record it silently.
10. **`Date`-like times in float32.** Hop times go to the GPU in seconds of `uTime` (from page start), never `performance.now()` ms.
11. **The old frame must be copied in the task it was drawn in.** The canvas has no preserved buffer: after the task it is empty. Hence `change(swap)` instead of `keep()` in the click handler. With the resolution lowered by Auto quality the copy has the old size: `drop()` on resize.
12. **Auto quality must not measure** in the first 3.5 s after the card, during a floor change, a turn, with both floors shown, or across a gap > 250 ms: it would drop everyone to Low at start.
13. **Whites and post.** Snow, bubbles, cards and plates are sRGB literals. An ACES curve greys them, bloom makes snow and screens glow (the user removed glowing evening rooms). Draw them after the merged pass, or use a neutral curve and a bloom threshold above 1.
14. **Glass and snow** are both see-through; snow goes after glass (renderOrder), else panes cut flakes out.
15. **The intro and the editor.** An edit during the intro makes new records: starts are functions of the place, so nothing restarts. The editor's quick rebuild must not start an intro.
16. **Both floors: `floor` in the store is still one floor** (the one entered from). Panels list its rooms. Do not make it null.
17. **`?test` turns off** intro, floor build and HUD entry but leaves wave, hops, scenes, life and both: the checks depend on both halves.

Hacks not to port: the dry Proxy canvas that reads the intro's transform per thing per frame (`gl/intro.js`); the 2D sheet with the scenes repainted and uploaded each frame (`gl/scenes.js`); the second canvas over the map for snow (it falls over walls and over the plates); `WeakMap` of starts; `app.base` and `drawUnder`; `slot`, `lowerMode`, `setCentre`/`setStretch` juggling in `building.js:108-163`; the forced reflow in `taphop.js:25` (use a `key` or the Web Animations API); the per-frame `Map` of talkers keyed by the frame's number.

Per-frame allocations in the old code to leave out: `officeMap.at` returns an array per flake (400 a frame); `flakes.sort` whenever one lands; `bothGeom` builds 4 to 8 arrays several times a frame; `waves.filter`; `new Set(live.keys())` every 400 ms; template-string colours in `screenGlow`; laptop glow quads.

---

## 5. Open questions

1. **Snow and the plates.** Old: the snow falls over the plates and over the walls. Recommended: in the scene with depth, behind walls when it is behind them, under the plates (more readable). Visible difference, small.
2. **A person's shadow in a hop.** Old: it rises with them. Recommended: it stays on the floor, as it does for real; the follow ring too.
3. **Shadows of things in the lesson wave.** The shadow map is static, so the furniture's shade stays while it hops 0.28 m for 0.4 s. Accept.
4. **Small life with reduced motion.** Old code keeps it on (probably an oversight). Recommended: keep; the motion is under 1 px. If the answer is no: `uSway = uCalm ? 0 : 1`, no steam.
5. **A wave when the time box is moved.** Old: choosing another moment waves in every room whose lesson is new. Recommended: keep for one room, but no wave when more than 3 begin at once by the time box (nine rooms jumping looks like a fault). When several lessons really begin at one time, keep all.
6. **A lesson right after another in the same room** gives no wave, since the room's name stays in `live`. Recommended: compare the lesson, not only the room.
7. **Intro on Low.** The old light version had none. Recommended: keep it, and measure on a weak phone.
8. **Tone mapping.** Recommended to the post area: `NEUTRAL` or none, not ACES (trap 13).
9. **YK.** All heights here assume world y = tiles × .6532. If the projection area keeps true metres instead (taller look, or another camera angle), only `rise()` and the four constants .2926, .6271, .866, 1.1547 change: keep them derived from one export.
