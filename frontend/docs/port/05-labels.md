# 05 Labels: everything written or marked over the map

Sources (old site, `frontend/v2/`): `names.js`, `focus.js`, `both.js` (plates), `input.js` (tip, hover), `minimap.js`; helpers `intro.js` (popPlate), `lessonwave.js` (wavePlate), `pictures.js:513` (overHead), `view.js:268-285` = `gl/gl.js` `view()` (the list of plates), `lessons.js` (says, live), `words.js`, `colour.js`, `schedule-data.js`. In the shipped WebGL version all of this is painted each frame on the 2D canvas `#map` lying over the WebGL canvas (`gl/gl.js:321-331`).

Units used below
- **camera px**: pixels of the picture at zoom 1 (`projection.js`: PX = 30 per tile along the floor axes, ZPX = 24 per tile of height). **screen px**: CSS pixels. `screen = (W/2 + (X - cam.x)*z, H/2 + (Y - cam.y)*z)`.
- `z` is the OLD zoom everywhere in this file. All thresholds are in it. With a true orthographic camera at elevation 30 deg and one world unit = one tile, one tile is `30*sqrt(2) = 42.4264` px at z = 1, so `z = pxPerWorldUnit / 42.4264`.
- Height trap for the whole project: a true 30 deg camera shows one unit of height as `42.4264*cos(30) = 36.742` px, the old map as 24. World `y = heightInTiles * 0.6532` reproduces the old picture. Labels must use the same conversion as the geometry (one shared function).
- `M = 1.6` tiles per metre. `ROBOT_H = 80.625` camera px. `WALL_H = 1.6` tiles, `BACK_H = 3.84` tiles.
- `HUD = max(76, covered)`: height of the bottom strip; `covered` is what a phone's sheet covers (`app.js:115`).
- `calm` = `prefers-reduced-motion: reduce`.
- Colour helpers (`colour.js`): `mix(a,b,t) = round(a+(b-a)*t)` per channel in sRGB; INK = 27,33,48; WHITE = 255,255,255; an invalid colour becomes 148,163,184.

Zoom reached in practice (floor boxes 2414x1299 and 2342x1263 camera px, plus wall thickness): whole-floor zoom is about 0.73 at 1920x1080, 0.60 at 1600x900, 0.57 at 1440x900, 0.46 at 1280x720, about 1.0 at 2560x1440; phone home zoom about 0.44-0.50. So on ordinary screens the page opens in the "tight" mode (z < 0.85): 9 px plates, no teachers' names, no bubbles. Zoom range: 0.6 x fit .. 5.

---

## 1. What it does (checklist)

### 1.1 Room plates
- [ ] One pill per room NAME of the shown floor, at the room's label point on the floor (height 0). A room built of several rectangles is named once, at the piece marked `sub` if there is one. Rooms with `noName` have none (floor 2's hallway).
- [ ] Two extra marks on floor 1, hanging 1.5 m over the floor: `CEO` (20.4, 1.1 m) and `Technical Specialist` (24.0, 0.45 m), hue `#fbbf24` (`floor.js:1570`).
- [ ] The list, its order (= drawing order, later on top; also collision priority, earlier wins): see 2.1.
- [ ] The pill: pale glass of the room's colour, thin ring, colour dot, name. With a lesson on: a green tag `до HH:MM` at the right end; when tight only a small green dot.
- [ ] Shown at every zoom. Text 9 px when tight, else 10..15 px growing with zoom.
- [ ] Tight only: a plate overlapping an already placed one is not drawn and cannot be hovered. Close in nothing is hidden.
- [ ] "Plain" plates (caption, plan or name contains "Staff Only", any case: `Storage`, `Staff Only`; both marks) never open, are not under the pointer, but do take part in collisions.
- [ ] A lesson starting while the map is open: the plate jumps (520 ms). First moments and a floor change: plates grow in with a spring.
- [ ] Not drawn at all while both floors are asked for (`bothOn`); back at once when leaving.
- [ ] Not tinted by the hour's light, not dimmed by the room focus except: other rooms' plates get alpha x (1 - 0.55*dim).

### 1.2 The open card
- [ ] A plate under the pointer (after a tap on a phone) opens into a card in 180 ms, growing out of its pill, and closes back into it. Several may be moving at once (one closing, one opening).
- [ ] While the pointer is on the card it stays open. The focused room's card stays open when nothing else is hovered.
- [ ] Fixed text size at any zoom. Content in 2.3. A lesson shows a progress bar along the foot.
- [ ] Focused room on a screen at least 900 px wide: the card stands beside the room, clear of the lessons' panel `.now`; else over its plate.

### 1.3 Names over heads
- [ ] Teachers only: `rb.lessonTeacher || (rb.teacher && rb.realName)`, with `rb.person`, only when z >= 0.85. White pill, amber dot.
- [ ] The visitor's own person (`rb.me`): at every zoom, pill of `rb.color` (`#6366f1`), dot `#c7d2fe`, white text.
- [ ] Students, staff and workers have no name over the head.
- [ ] Not for people `out`, on the stairs between floors, or of the other floor. Under the room plates. Do not hop with the person (tap hop, lesson wave).

### 1.4 Speech bubbles
- [ ] z >= 0.85, a teacher or a member of staff whose name (spaces single, lower case) has a line in `says` (today's `/api/office`, `says: {name: text}`; new text within a minute). Not for students, workers, `me`.
- [ ] White comic bubble with the person's colour, opening quote, tail to the head, at most 3 lines, slowly bobbing. Over the names, under the room plates.

### 1.5 Room looked at (focus)
- [ ] A click/tap on a plate or its card, the lessons' panel, the search, `?room=`: the camera goes there, the rest dims to 50 % of rgb(7,12,30) in 220 ms, a 2 px line of the room's colour runs round it, the card stays open.
- [ ] Left by: Escape, 0/F, 1, 2, a floor button, "whole floor", a click elsewhere on the map, the same plate again (not the card), a person followed, both floors, a floor change, the admin panel. Its card shuts with it (unless a mouse is on the plate: then hover is re-evaluated at once, `input.js:84`).

### 1.6 Person followed
- [ ] A click/tap on a person, the search, a teacher's name in the panel, `?who=`: camera follows; ring under the feet (not while seated); dotted way to where they go with a small ring at its end; a dark plate over the head: who and what they do.
- [ ] The marks lie on the floor under the furniture; the same marks shine through everything at 45 %.
- [ ] Left by everything in 1.5 (a floor change from the keys or buttons calls `letGo` first), by a drag, arrow keys, and when they leave the building. (A drag or the arrows do NOT let a room go.) On the stairs or for a moment on a hidden floor: nothing is marked, the following goes on.

### 1.7 Tip `.tip`
- [ ] Mouse over a person (or a tap): name line with a dot, second line. Texts in 2.6. Follows the pointer; re-evaluated every 120 ms while the mouse stands still (people walk under it).
- [ ] Hidden: over a plate or card, over the followed person, while pressing, in both-floors mode, with the admin panel open, after a floor change, when the mouse leaves the map.
- [ ] After a tap/click on a person the tip gets `.tip.pop` (420 ms) for 450 ms, but in the same handler the person becomes the followed one and the tip is hidden (`input.js:413-415`). So with focus on, the pop is never seen: only the hop is. Port the class toggle only if focus can be switched off.

### 1.8 Both floors: two plates
- [ ] `2 этаж` + `N чел.`, `1 этаж` + `N чел.`, by the left corner of each floor; the floor under the pointer has a brighter plate. Fade in with the parting, vanish at once on leaving.

### 1.9 Minimap `.minimap`
- [ ] Bottom left, only while the whole floor is not on the screen and not in both mode. Rooms in their colours turned with the camera, rooms with a lesson ringed green, a white frame of what is on screen. Click or drag moves the camera there at once.

### 1.10 Dead in the old site, do not port
- The **beacon** (pulsing ring for 9 s, `names.js:171-201`) is only used when `FEATURES.focus` is false. It never is.
- The **vase tip** (`Ваза с цветами` / `нарисована в коде · Аудитория 3`, `input.js:117`): no solid of kind `vase` is created anywhere any more, `vaseHit` stays empty.
- `SHOW_TEACHER_NAMES` is constantly true. All `LQ` branches.

---

## 2. Data and formulas

### 2.1 Plates list (`view.js:268`, values computed from `house-floor.js`)
Filter `rooms.filter(r => (r.label || r.card) && !r.noName)`, one per name (prefer `sub`), in the rooms' order. Position `r.label` else the middle. `hue = r.tint.slice(0,7)`, `plan = r.caption || r.plan`. `plain = /staff only/i.test(caption||plan + " " + name)`.

Floor 1 (metres; tiles = x1.6)

| # | name | plan line | hue | at | plain |
|---|---|---|---|---|---|
| 1 | David Blackwell | Classroom | #22C55E | 2.70, 5.60 | |
| 2 | Vardan Grigoryan | Teacher | #8B5CF6 | 1.70, 8.30 | |
| 3 | Storage | Staff Only | #A1887F | 2.20, 13.00 | yes |
| 4 | Ada Lovelace | Classroom | #FB923C | 14.90, 15.40 | |
| 5 | Hall | (same as name: not shown) | #94A3B8 | 18.80, 12.00 | |
| 6 | Study Place | (same) | #F59E0B | 23.40, 10.70 | |
| 7 | Kitchen | Classroom | #38BDF8 | 28.20, 2.40 | |
| 8 | Staff Only | (same) | #F472B6 | 28.00, 8.20 | yes |
| 9 | Grace Hopper | Classroom | #A78BFA | 7.30, 6.15 | |
| 10 | Work Space | (same) | #06B6D4 | 20.30, 3.10 | |
| 11 | Green Space | (same) | #EAB308 | 10.80, 0.75 | |
| 12 | CEO (mark, +1.5 m) | | #fbbf24 | 20.40, 1.10 | yes |
| 13 | Technical Specialist (mark, +1.5 m) | | #fbbf24 | 24.00, 0.45 | yes |

Floor 2

| # | name | plan line | hue | at |
|---|---|---|---|---|
| 1 | Alan Turing | Classroom 4 | #22C55E | 2.70, 3.60 |
| 2 | Work Space | (same) | #94A3B8 | 10.30, 3.60 |
| 3 | Donald Knuth | Classroom 3 | #FB923C | 20.90, 3.60 |
| 4 | Claude Shannon | Classroom 2 | #FACC15 | 27.00, 3.60 |
| 5 | Аудитория 20 | Call room 1 | #818CF8 | 1.15, 6.90 |
| 6 | Аудитория 21 | Call room 2 | #6366F1 | 1.15, 8.50 |
| 7 | William Shockley | Classroom 5 | #8B5CF6 | 2.20, 14.00 |
| 8 | Proxima | Meeting room 1 | #F472B6 | 5.90, 9.40 |
| 9 | Darth Vader | Meeting room 2 | #EC4899 | 10.00, 9.40 |
| 10 | Sirius | Meeting room 3 | #DB2777 | 14.80, 9.40 |

The hallway of floor 2 has no plate but its `name` is `Аудитория 22`; that text appears in the tip, in the followed person's plate and in the search.

### 2.2 The pill (`names.js:225-448`)
Font of everything on the map: `"Golos Text", Inter, "Segoe UI", sans-serif`; `textBaseline = middle`, text drawn at `cy + 0.5`.

```
tight = z < 0.85
big   = min(15, max(tight ? 9 : 10, 11*z))     small = max(8, 0.82*big)
dot = 0.5*big   gap = 0.45*big   h = big*(tight ? 1.75 : 2.05)   padX = 0.42*h
tag  = lesson && !tight ? "до HH:MM" : ""       wTag = tag ? width(600 small, tag) + 1.7*small : 0
w = padX + dot + gap + width(600 big, name) + (tag ? 1.2*gap + wTag : 0)
    + (lesson && tight ? gap + 0.8*dot : 0) + padX*(tag ? 0.6 : 1)
x = round(sx - w/2)   y = round(sy - h/2)      // centred on the projected point
```
Culling: `sx < -300 || sx > W+300 || sy < -120 || sy > H+120` (before the collision test).
Collision (tight only, plates without a card animation): strict rectangle overlap with any placed one -> skip.

| big | small | dot | gap | h | padX | text x | w without name | tag h |
|---|---|---|---|---|---|---|---|---|
| 9 tight | 8 | 4.5 | 4.05 | 15.75 | 6.61 | 15.16 | 21.78 (+7.65 lesson) | |
| 10 | 8.2 | 5 | 4.5 | 20.5 | 8.61 | 18.11 | 26.72 | 15.5 |
| 11 | 9.02 | 5.5 | 4.95 | 22.55 | 9.47 | 19.92 | 29.39 | 17.05 |
| 12 | 9.84 | 6 | 5.4 | 24.6 | 10.33 | 21.73 | 32.06 | 18.6 |
| 13 | 10.66 | 6.5 | 5.85 | 26.65 | 11.19 | 23.54 | 34.74 | 20.15 |
| 14 | 11.48 | 7 | 6.3 | 28.7 | 12.05 | 25.35 | 37.41 | 21.7 |
| 15 | 12.3 | 7.5 | 6.75 | 30.75 | 12.91 | 27.16 | 40.08 | 23.25 |

Paint, in this order:
1. soft shadow, `s = tight ? 0.6 : 1.2`: for `[g, a]` in `[2.2s, .05] [1.3s, .07] [0.5s, .10]` a rounded rect `(x - g/2, y + 0.4g, w+g, h+g, r + g/2)` of `rgba(8,16,38,a)`. No blur, ever.
2. pill, radius h/2, `rgba(mix(hue,WHITE,.8), .8)`; ring `rgba(hue,.5)` 1 px on `(x+.5, y+.5, w-1, h-1)`.
3. dot: centre `(x + padX + dot/2, cy)`, radius dot/2, fill hue, 1 px stroke `rgba(mix(hue,INK,.4), .5)`.
4. name at `x + padX + dot + gap`, `600 big`, colour `mix(hue, INK, .78)`.
5. tag: `th = h - .5*big`, `tx = x + w - .6*padX - wTag + .2*gap`, width `wTag - .2*gap`, radius th/2, `rgba(34,197,94,.9)`; white dot at `tx + .6*small`, radius `.18*small`; white text `600 small` at `tx + 1.05*small`. Or (tight) a dot `#22c55e` radius `.4*dot` at `x + w - padX - .4*dot`.

Animations, both scale about the plate's own middle:
- intro (`intro.js:246`): `v = spring((clock - 2060 - 320*r)/460)`, `r = min(1, camera px distance from the floor's centre / 840)`, `spring(p) = 1 - e^(-4.6p) cos(2.5 pi p)` (max 1.187 at p = .33, under 1 again for .6 < p < 1), 0 before, 1 after. On a floor change the intro clock runs x1.5 from 300 (going up) or 640 (going down): plates come 1173-1693 ms or 947-1467 ms after the change.
- lesson begun (`lessonwave.js:323`): `1 + .32 e^(-3.5p) sin(2.5 pi p)`, p over 520 ms (max 1.175). Not with `calm`. Only for a lesson that appears in `world.live` after the floor was first looked at.

Lesson data: `world.live: Map<roomName, Lesson>`, refreshed every 4 s and on a moment picked. `hhmm(m)` = two digits each.

### 2.3 The card (`names.js:453-575`)
Opening: per card `t += min(.1, dt)/0.18` while it is the hovered one, else `-=`; removed at 0; `calm`: at once. `e = t*t*(3-2t)`. The pill is drawn with alpha `1 - e`.

Rows (B = 14, S = 12.5, pad = 14). `lesson` = live lesson; `next` = the day's first lesson in the room with `from > now` (Yerevan minutes, moment shown).

| row | text | font | colour | height |
|---|---|---|---|---|
| title | name, dot radius 4.5 at pad+4.5, text at pad+15 | 700 15 | mix(hue,INK,.8) | 22.5 |
| plan | plan line, if set and not equal to the name | 400 12.5 | #7b8498 | 18.75 |
| rule | 1 px line, rgba(hue,.3) | | | 10 |
| lesson tag | `Идёт урок · 10:00–11:30` (en dash) in a pill #22c55e: height 21.25, width text+22.5, white dot r 2.3 at +8.75, text at +15 | 600 12.5 | #fff | 26.25 |
| group | `lesson.group`, trimmed, if set | 600 13.5 | #1b2130 | 22.4 |
| teacher | `Учитель: ${teacher}` if set | 400 12.5 | #4b5468 | 20 |
| came | `Пришли ${present ?? expected} из ${expected}` if `expected` is finite | 400 12.5 | #4b5468 | 20 |
| free (no lesson, next exists) | `Свободна · следующий урок в 14:00` | 500 12.5 | #4b5468 | 20 |
| next (if next.group) | `${group}` + (teacher ? ` · ${teacher}` : ``) | 400 12.5 | #7b8498 | 20 |
| inside | `Сейчас внутри: ` + list or `никого` | 500 12.5 | #1b2130 | 21.25 |

No lesson and no next one today: nothing is said between the rule and "Сейчас внутри".
List: people of this floor not `out`/`gone` whose room's NAME is this one: staff -> `сотрудник/сотрудника/сотрудников`; `teacher || lessonTeacher` -> `учитель/учителя/учителей`; all others (workers and `me` too) -> `студент/студента/студентов`; order student, teacher, staff, joined by `, `, zero counts left out (`ru()` in words.js).

`cw = clamp(max(width(name)+16.8, rows (tag +22.5)) + 28, 220, 380)`; longer text is cut, no wrap. `ch = 28 + 22.5 + sum of rows + (lesson ? 6 : 0)`.
Progress (lesson): 4 px along the foot, track `rgba(34,197,94,.18)`, done part `#22c55e`, `clamp((now-from)/max(1,to-from), 0, 1)`.

Place: over the plate `x = round(max(8, min(W-cw-8, sx-cw/2)))`, `y = round(max(8, min(H-HUD-ch, plate.y-4)))`; or beside (2.5).
On the way: every side of the box and the radius (`h/2 -> 14`) are mixed pill -> card by `e`; fill `mix(hue,WHITE, .8->.9)` alpha `.8->.97`; ring `rgba(hue,.55)` 1 px; shadow s `1.2->4`; box alpha `min(1,1.6e)`; writing alpha `max(0,(e-.3)/.7)`, keeping its place relative to the box's top-left corner, clipped by the box.
Pointer rectangle of the card (`cardBox`) is the FINAL rectangle from the first frame.

### 2.4 Names and bubbles (`names.js:253-367`)
Head point: `sy = screenY(feet) - 74.175*z - 8` (`overHead = 0.92*ROBOT_H`, the same standing and seated; feet at the floor's height under them).

Name: `f = min(13, max(9, 10z))`, `d = .45f`, `w = width(600 f) + 1.3f + d + .4f`, `h = 1.8f`, centred on the head point, x not rounded; shadow s = 1; fill `rgba(255,255,255,.92)`; dot radius d/2 at `x + .65f + d/2`, `#f59e0b`; text `#1b2130` at `x + .65f + d + .4f` (no +0.5). `me`: see 1.3. Culling: x beyond 100, y beyond 40 px.

Bubble: `f = min(13, max(9.5, 10.5z))`, font `600 f`, `maxW = 15f`, greedy wrap by spaces, over 3 lines: third = `slice(0,-2) + "…"`.
```
named = teacher shown by name      nameH = named ? name.h + 4 : 0
base = screenY(feet) - 74.175z - 8 - (named ? nameH/2 : -4) - 7
q = 1.15f  lh = 1.4f  bw = maxLine + 1.9f + q  bh = lines*lh + 1.05f  r = min(1.1f, bh/2)  tail = .85f
bob = sin(ms/900 + no*1.7) * 1.6   (px; period 5.65 s)
bx = round(sx - bw/2)   by = base - tail - bh + bob + 4   tx = sx - .2f   bot = by + bh
```
So the tail's tip (`base + 4 + bob`) is 5 px over the name pill's top; without a name it is 1 px under the head point, i.e. 7 px over the overHead line.
Outline: rounded box; along the foot from the right `lineTo(tx+.75f, bot)`, `quad(tx+.35f, bot+.45tail, tx-.1f, bot+tail)`, `quad(tx-.15f, bot+.35tail, tx-.55f, bot)`. Shadow s = 2.4 on the box moved 1 px down. Fill: vertical gradient `rgba(255,255,255,.98)` -> `rgba(mix(hue,WHITE,.86),.98)`. Stroke 1.5 px `rgba(mix(hue,INK,.12),.9)`, round joins. Quote `“` `800 1.9f` `rgba(hue,.95)` at `(bx+.6f, by+.52f+.5lh+.42f)`. Text colour `mix(mix(hue,INK,.35), INK, .75)`, line k at `by+.52f+lh(k+.5)`; one line: centred at `bx+.75f+q+tw/2`; several: left at `bx+.75f+q`. `hue = rb.color || #f59e0b`.

| f | maxW | w without text | h 1/2/3 lines | tail |
|---|---|---|---|---|
| 10 | 150 | 30.5 | 24.5 / 38.5 / 52.5 | 8.5 |
| 11 | 165 | 33.55 | 26.95 / 42.35 / 57.75 | 9.35 |
| 12 | 180 | 36.6 | 29.4 / 46.2 / 63 | 10.2 |
| 13 | 195 | 39.65 | 31.85 / 50.05 / 68.25 | 11.05 |

### 2.5 Focus (`focus.js`)
Constants: DIM .5, TIME .22 s, SIDE 330, WIDE 900. `v` goes 0..1 by `min(.1,dt)/.22` (`calm`: at once), `dim = v*v*(3-2v)`. Refocusing the same room keeps `v`; another room starts at 0.

Camera to a room (`goRoom`, names.js:75): name compared by `nameKey`; the shown floor first, then the others (then `setFloor`). Box of the room's rectangles in camera px, 38.4 px (`WALL_H*ZPX`) added upwards. `side = W >= 900 ? 330 : 0`; `fit = min(2.4, (W-120-side)/bw, (H-HUD-170)/bh)`; `z = max(fit, min(cam.z, homeZ))`; target `x = middle + side/2/z`, `y = middle`; flight 550 ms (camera area).
Camera to a person: point `(feet, 36.28 camera px up)`, zoom at least 2.2 (search, link, panel) or 1.8 (click); follows to the other floor keeping the zoom.

Outline of the room (`outlinesOf`): polygons in camera px.
- pieces: every rectangle with this name and not `hole`; holes: rooms whose `nested` is one of the pieces' ids, another name, not `hole`.
- each polygon = convex hull of: the 4 floor corners at height 0 and the same moved up `1.12*ROBOT_H = 90.3` camera px; and for every standing thing with a footprint `[x0,x1,y0,y1,z0,z1]` cut to the rectangle grown by 0.32 tiles (0.2 m): its 4 corners at height z1.
- lit region = union(pieces) minus union(holes). Dim = everything else.
- line 2 px, round joins, `rgba(mix(hue,WHITE,.35), .9*dim)`: a piece's outline where outside the other pieces and outside the holes grown by 2.5 px; a hole's outline where outside the other holes and inside some piece shrunk by 2.5 px ("grown" = each vertex moved from the centroid).
- `box` = screen box of all pieces.

Card beside (`cardPlace`): only if focused, W >= 900. gap 18, top 12, foot = `H-HUD-ch-8`, `y = clamp(box middle - ch/2, 12, foot)`. Try `x = box.right+18`, then `x = box.left-18-cw`; reject if `x < 12` or `x+cw > W-12`. If it meets `.now` (grown by 8 px): `y = panel.bottom + 12`. Reject if `y > foot`. Both rejected: over the plate.

Person: `hue = worker || !color ? #94a3b8 : color`; line colour `L = mix(hue,WHITE,.25)`.
- ring at the feet (not when `sitAt && !moving`): ellipse 17 x 8.5 camera px = a circle on the floor of radius **0.4007 tile**; fill `rgba(hue,.22)`, line `rgba(L,.95)`, `max(1.5/z, 2.2)` camera px wide. Stays on the floor when they hop.
- way (`moving`, `pathAt < path.length`): polyline from the path's end back to `path[pathAt]`, then the feet. Dots 3.2 camera px across every 11.01 camera px of the line's length on the screen, counted from the END (so they lie still), `rgba(L,.95)`. At the end a ring 9 x 4.5 = radius **0.2121 tile**, fill `rgba(hue,.25)`, line 2 camera px `rgba(L,.95)`.
- the same way and ring over everything with alpha .45 (ring line `max(1.5, 2.2z)` screen px).
- plate (`focus.js:391-433`): `named = me or teacher shown by name`.
  - who: staff -> name; worker or named -> `person`; teacher -> `Учитель`; else `Студент`.
  - does, first that fits: moving to a named room other than here: `идёт в ${room}`; moving: `идёт`; `lesson`: `на уроке`; `sitAt`: `сидит`; the room's name; nothing.
  - text: named -> does; does -> `${who} · ${does}`; else who. Empty -> no plate.
  - `f = 12`, 600; `h = 22.8`; `d = 6`; `w = width + 18 + 6 + 5.4`; `x = round(clamp(sx-w/2, 6, W-w-6))`; `y = round(headY - nameH - h/2)`, `nameH = named ? name.h + 5 : 0`, headY = the head point of 2.4.
  - shadow rect `(x-1, y+1.5, w+2, h+2)` `rgba(8,16,38,.18)`; fill `rgba(mix(INK,hue,.12), .94)`; dot radius 3 at `x+9+3`, `mix(hue,WHITE,.2)`; white text at `x+9+6+5.4`, `+.5`.
- let go when gone from the building or when the camera no longer tracks.

### 2.6 Pointer and tip (`input.js`)
Under the pointer, in this order: the open card's rectangle -> its room (`card: true`); plates, the LAST match wins; a person: distance from the circle's middle `(feet, h/2 up)` less than `h/2` camera px, h = 80.6 standing, 67.7 seated (WebGL version: by the picture's height, 1-3 % more), nearest to the eye (largest `depth = u + v`) wins. No plates in both mode.
`plateHover = plate ? plate.key : focusedRoom`. Cursor `pointer` over a plate/person/floor (both), else empty (CSS: grab).

Tip texts (dot colour in CSS variable `--dot`):

| who | `<b>` | `<span>` | dot |
|---|---|---|---|
| staff | name | `${role}` + (room ? ` · ${room}`) | #34d399 |
| worker | `person` (Клинер, Техник, Робот...) | common line | #818cf8 |
| me | full name | common line | their colour |
| teacher with a name | `person` | common line | `color` or #f59e0b |
| teacher without | `Учитель` | common line | `color` or #f59e0b |
| anybody else | `Студент` | common line | #818cf8 |

Common line: `${me ? "это вы · " : ""}${room name}${lesson ? " · на уроке" : ""}${moving ? " · идёт" : ""}`.
Place: `left = max(4, min(px+14, W-w-6))`; `top = py+14+h > H-HUD ? max(4, py-h-10) : py+14`. Styles exist: `style.css:182-233`, `.night .tip`.
A finger down forgets the mouse's place (`hoverAt = null`). A tap runs `hover` at its point once.

### 2.7 Both floors' plates (`both.js:149`)
Only while `on` and `a = ease(e) > .02` (cubic in-out over 760 ms). `f = W < 700 ? 12 : 14`, `pad = .85f`, `h = 2.1f`, `w = 2pad + width(700 f, "2 этаж") + .7f + width(500 f-1, "48 чел.")`. With the floor's screen box: `x = clamp(x0 - .45w, 10, W-w-10)`, `y = (y0+y1)/2 - h - max(36, .2(y1-y0))`. Fill `rgba(15,23,42,.82)`, hovered `rgba(30,41,70,.96)`; 1 px line `rgba(148,163,184,.35)`, hovered `rgba(165,180,252,.9)`; name `#f8fafc`; count `rgba(203,213,225,.9)`. Count = robots not `out`, `gone`, `absent`. Alpha a.

### 2.8 Minimap (`minimap.js`, `style.css:1521-1577`)
`<canvas class="minimap" role="img" aria-label="Мини-карта этажа: нажмите, чтобы перейти туда">`; 204x120 (max-width 600: 148x88); class `on` shows it (CSS transition 250 ms). PAD 8.
`bb` = box in camera px of rooms and walls at heights 0 and BACK_H at the current turn. Seen `v = [x-W/2/z, y-H/2/z, x+W/2/z, y+(H/2-HUD)/z]`. Hidden if both mode or v covers bb within 4.
`s = min((cw-16)/bw, (ch-16)/bh)`, centred. Every room rectangle of the plan (order of the plan): fill hue alpha .9; line `rgba(22,35,59,.55)` .7 px, with a lesson `#4ade80` 1.6 px; round joins. Frame cut to 1 px from the edges: fill `rgba(255,255,255,.16)`, line white 1.6 px.
Redrawn only when `floor|turn|size|bb|rounded v|live rooms` changed. Pointer down (captured) and move: stop all camera motion, screen middle to that point, clamp.

---

## 3. New architecture

### 3.1 Decisions per element

| element | where | why |
|---|---|---|
| room plates, names, bubbles, followed person's plate, both plates | ONE instanced mesh, one atlas, scene/labels | they move with the camera and people every frame |
| open card | DOM, `ui/map/RoomCards.tsx`, placed by the scene through a per-frame channel | fixed text size, rows, at most 2-3 at once |
| tip, minimap | DOM, `ui/map/` | already DOM; styles and checks exist |
| dimming, room line, x-ray way | meshes in the overlay scene | over the finished picture, under the labels |
| way and ring on the floor | instanced mesh in the main scene, depth test on | furniture must cover them |

### 3.2 The overlay pass (needed from the render/quality area)
Labels must NOT go through bloom, vignette, tone mapping or the hour's tint (white pills would glow, colours would shift). So there is a second `Scene`, `overlay`, drawn straight to the canvas after the picture is finished, at all quality levels:

```ts
// scene/overlay.ts
export const overlay = new Scene();            // no background
export const overlayCamera = new Camera();     // identity: the shaders write clip space themselves
/** The last useFrame of the frame, priority 2 (post-processing or the plain render is 1). */
export function renderOverlay(gl: WebGLRenderer): void {
  const auto = gl.autoClear;
  gl.autoClear = false;
  gl.setRenderTarget(null);
  gl.clearDepth();                             // depth is reused as the dim mask
  gl.render(overlay, overlayCamera);
  gl.autoClear = auto;
}
```
Any `useFrame` with a positive priority switches off R3F's own render, so on Low somebody must call `gl.render(scene, camera)` at priority 1. Overlay materials output raw sRGB values: no `tonemapping_fragment`, no `colorspace_fragment`, blending as on the old 2D canvas.

renderOrder in the overlay: 0 mask pieces, 1 mask holes, 2 dim quad, 3 room line, 4 way + ring at .45, 5 labels, 6 the editor's marks (old order: over the plates), 7 the kept frame of the floor left (over everything, `floorbuild.js` drawLeft).

### 3.3 Frame order
`useFrame` priorities: sim -30, camera -20, people -10, **labels and focus -5**, picture 1, overlay 2. Labels read the camera AFTER it moved in the same frame, else they swim.

### 3.4 view/ (shared, no three.js)

```ts
// view/frame.ts: plain mutable object, written by the scene each frame, never in zustand
export interface FrameView {
  /** the point of the camera plane at the screen's middle, camera px; old zoom; turn now and turning to */
  x: number; y: number; z: number; a: number; aTo: number;
  W: number; H: number; dpr: number; hud: number;
  floor: FloorNo; both: boolean;
  /** the shown floor's box, camera px */
  bb: [number, number, number, number];
}
export const frame: FrameView;
/** Called by the scene once per frame when labels are placed; listeners write to the DOM directly. */
export function emitFrame(): void;
export function onFrame(fn: () => void): () => void;
/** Rect of the lessons' panel, written by ui/ (ResizeObserver + on open/close), read by the card's placement. */
export const panelRect: { on: boolean; left: number; top: number; right: number; bottom: number };

// view/cards.ts: a fixed pool, no allocation
export interface CardSlot {
  room: string; on: boolean; hue: string;
  e: number;                                    // 0 pill .. 1 card (already smoothstepped)
  px: number; py: number; pw: number; ph: number; // the pill, screen px
  x: number; y: number;                         // the card's corner, written by the scene
  w: number; h: number;                         // the card's size, written by ui after layout (0: not laid out yet)
}
export const cardSlots: readonly CardSlot[];    // 4

// view/texts.ts: pure, unit-tested, used by scene and ui
export function plateTag(l: Lesson | undefined): string;                    // "до 11:30"
export function doing(rb: Person, roomById: (id: string) => Room | undefined): string;
export function personPlate(rb: Person, roomById: (id: string) => Room | undefined): string;
export function tipOf(rb: Person, roomById: (id: string) => Room | undefined): { dot: string; title: string; text: string };
export type CardRow =
  | { kind: "plan" | "group" | "teacher" | "came" | "free" | "next" | "inside"; text: string }
  | { kind: "rule" } | { kind: "tag"; text: string };
export function cardRows(world: World, room: PlateInfo, items: ScheduleItem[] | null, at: Date): { rows: CardRow[]; done: number | null };
```
Store fields (zustand, discrete changes only): `openRoom: string | null` (old `plateHover`), `cards: readonly string[]` (rooms whose card exists now; set only when the set changes), `tip: {dot,title,text} | null`, `focusRoom: string | null`. The tip's coordinates go through `frame`-like mutable `tipAt {x,y}`, not the store.
Commands needed: `goRoom`, `goPerson`, `followPerson`, `letGo`, `forget` (exist in the draft), plus `lookAt(i, j)`: stop all camera motion, floor point to the screen's middle, clamp (minimap).

### 3.5 scene/labels

```ts
// scene/labels/layout.ts: pure, vitest
export const TIGHT = 0.85;
export const plateSize = (z: number) => (z < TIGHT ? 9 : clamp(Math.round(11 * z), 10, 15));
export const nameSize = (z: number) => clamp(Math.round(10 * z), 9, 13);
export const bubbleSize = (z: number) => clamp(Math.round(10.5 * z), 10, 13);
export interface PlateMetrics { small: number; dot: number; gap: number; h: number; padX: number }
export function plateMetrics(big: number, tight: boolean): PlateMetrics;    // 2.2, h rounded to whole px
/** Marks in `shown` the plates not covered by an earlier one. rects: x,y,w,h per plate, UNROUNDED. */
export function placeTight(rects: Float32Array, n: number, exempt: Uint8Array, shown: Uint8Array): void;
export function cardOver(W: number, H: number, hud: number, sx: number, plateY: number, cw: number, ch: number, out: Vec2): void;
export function cardBeside(box: Rect, W: number, H: number, hud: number, cw: number, ch: number, panel: typeof panelRect, out: Vec2): boolean;
export function wrap(text: string, max: number, width: (s: string) => number): string[]; // at most 3 lines, "…"

// scene/labels/atlas.ts
export interface Sprite {
  u0: number; v0: number; u1: number; v1: number;
  w: number; h: number;        // whole sprite, device px
  ox: number; oy: number;      // from the sprite's corner to the shape's corner, device px
  sw: number; sh: number;      // the shape, CSS px
  gen: number;                 // valid while equal to atlas.gen
}
export class LabelAtlas {
  constructor(side: 1024 | 2048);
  readonly texture: CanvasTexture; gen: number;
  /** draw gets a context with its origin at the shape's corner, scaled by `scale`. */
  add(sw: number, sh: number, margin: Margin, scale: number, draw: (g: CanvasRenderingContext2D) => void): Sprite;
  flush(gl: WebGLRenderer): void;   // uploads the dirty rectangles only
  reset(): void;                    // full, font loaded, dpr changed: gen++, everything painted anew on demand
  dispose(): void;
}

// scene/labels/paint.ts: the drawing of 2.2, 2.4, 2.5, 2.7 on a 2D context, word for word
export function paintPlate(g: CanvasRenderingContext2D, m: PlateMetrics, w: number, name: string, tag: string, live: boolean, hue: Rgb, tight: boolean): void;
export function paintName(...): void; export function paintBubble(...): void;
export function paintPersonPlate(...): void; export function paintFloorPlate(...): void;

// scene/labels/LabelLayer.tsx
export function LabelLayer(): null;   // builds the mesh, adds it to `overlay`, one useFrame(-5)
```

The mesh: `InstancedBufferGeometry` of a unit quad (0..1, y down), capacity 128, instanced attributes `aRect vec4` (left, top, width, height in DEVICE px), `aUv vec4`, `aAlpha float`, `DynamicDrawUsage`, `frustumCulled = false`. Instance order = drawing order: followed person's plate, names (robots' order), bubbles (robots' order), room plates (list order), both plates.

```glsl
// vertex
vUv = mix(aUv.xy, aUv.zw, position.xy); vA = aAlpha;
vec2 p = aRect.xy + position.xy * aRect.zw;
gl_Position = vec4(p.x / uScreen.x * 2.0 - 1.0, 1.0 - p.y / uScreen.y * 2.0, 0.0, 1.0);
// fragment
gl_FragColor = texture2D(uMap, vUv) * vA;     // premultiplied
```
Material: `ShaderMaterial`, `transparent`, `premultipliedAlpha: true`, `depthTest: false`, `depthWrite: false`. Texture: `premultiplyAlpha = true`, `flipY = false`, `NoColorSpace`, linear filters, no mipmaps, 2 px gutters.

Placement is done on the CPU (unlike the sample's Labels.tsx, whose anchors never move): collisions, clamps and the pointer need the rectangles anyway, and it is at most ~60 instances.
- Snapping: `left = round(x*dpr)` for plates, both plates, person's plate and standing people. NOT for walking people and bubbles (they would step), nor while a scale is not 1.
- Sprites are painted at scale `dpr` when snapped, `max(2, dpr)` for names and bubbles (no blur at half pixels on dpr 1).
- Scale about the middle (intro, lesson jump): multiply width/height, keep the centre.
- Sizes in whole pixels (one sprite per size step) instead of the old continuous growth: text stays crisp.
- Each label object keeps `sprites: (Sprite | null)[]` by size step, cleared when its text changes. No string keys per frame.
- Plates' hit list: a preallocated `PlateHit[]` (`key,x,y,w,h`, `n`; only plates drawn this frame, without the plain ones) exported for input: `plateAt(sx, sy): { key: string; card: boolean } | null`.

Atlas budget at dpr 2: 13 plates x 7 sizes about 1.4 Mpx + 20 names x 5 sizes about 0.9 Mpx: 2048x2048 (16 MB). dpr 1: 1024x1024. Shelf packing, `reset()` when full. After the first frame paint the other sizes of the shown floor in idle time (2 ms slices), so zooming never paints many at once.
Partial upload: a second `CanvasTexture` over the same canvas that is never rendered, then `gl.copyTextureToTexture(source, atlas.texture, region, region.min)`; checked in three 0.187 (`WebGLRenderer.js:3368`): with a source unknown to the renderer it is a `texSubImage2D` of the region. Needs `flipY = false`. First use: `gl.initTexture(atlas.texture)`.

Draw calls: 1 always.

### 3.6 scene/focus

```ts
// scene/focus/outline.ts: pure, vitest
export interface RoomOutline { pieces: Float32Array[]; holes: Float32Array[]; lines: Float32Array } // camera px; lines: x0,y0,x1,y1...
export function roomOutline(plan: FloorPlan, prints: readonly Footprint[], room: string, turn: Turn, margin: number): RoomOutline;
// scene/focus/trail.ts: pure
/** Dots from the path's end to the feet; returns how many. out: x, y, z world per dot. */
export function trailDots(path: readonly Vec2[], from: number, i: number, j: number, turn: Turn, heightAt: (i: number, j: number) => number, out: Float32Array): number;
// scene/focus/RoomDim.tsx, scene/focus/PersonTrail.tsx: components returning null / primitives
```
- `lines`: cut each polygon edge against the other convex polygons (Cyrus-Beck, intervals on 0..1), keep the parts of 2.5. Drawn as instanced capsules, 2 screen px wide, antialiased by distance in the fragment shader. No canvas clipping.
- Geometry stays in camera px; the shader applies `cam.x, cam.y, z, W, H`. Rebuilt only when the room, the plan or the turn changes (each frame of a turn), or z changed by more than 25 % (the 2.5 px margin).
- Dim mask without a stencil (three's default is `stencil: false`): after `clearDepth`, pieces (triangle fans) with `colorWrite: false, depthFunc: AlwaysDepth` at depth .5; holes the same at depth .999; then a full-screen quad at depth .75, `depthFunc: LessDepth`, `depthWrite: false`, colour rgb(7,12,30), alpha `.5*dim`.
- Trail: one instanced quad mesh (kinds: dot, ring), shared by two `Mesh`es: main scene (depth test on, before people) and overlay (alpha .45). Rings lie flat at `floor + 0.02`. Dots face the camera (old dots are round on the screen, 3.2*z px) and take the depth of their centre moved 0.1 tile to the eye, else the floor cuts their lower half.
- Recount the dots only when the path object, `pathAt`, or the turn changes; while walking only the count shrinks. Capacity 512.

Draw calls: room focus 3-4 (mask, holes, quad, line), person 2, none otherwise.

### 3.7 ui/map

```tsx
export function RoomCards(): JSX.Element;   // useOffice(s => s.cards).map(room => <RoomCard key room/>)
function RoomCard(props: { room: string }): JSX.Element;
export function Tip(): JSX.Element;         // <div className="tip" hidden={!tip}>: always in the DOM
export function Minimap(): JSX.Element;     // <canvas className="minimap" .../>, 2D, drawn in onFrame
```
`RoomCard`: outer `div.room-card` (`position: fixed; left:0; top:0; z-index: 1; pointer-events: none; overflow: hidden`), inner `div.rc-in` (`position:absolute; left:0; top:0; width:max-content; min-width:220px; max-width:380px; padding:14px; white-space:nowrap`), rows with fixed `height`/`line-height` from 2.3, font `"Golos Text", Inter, "Segoe UI", sans-serif`.
- After each content change `useLayoutEffect` writes the inner size to its `CardSlot`; the scene keeps `e = 0` until `w > 0`.
- `onFrame`: if the slot changed, write `transform: translate()`, `width`, `height`, `border-radius`, `opacity`, background and the inner opacity directly. No React state per frame.
- Shadow as CSS without blur, equal to the three layers at s = 4: `0 7.92px 0 4.4px rgba(8,16,38,.05), 0 4.68px 0 2.6px rgba(8,16,38,.07), 0 1.8px 0 1px rgba(8,16,38,.1), inset 0 0 0 1px rgba(hue,.55)` (general: spread g/2, offset .9g).
- Content through the 200 ms summary; the row list is compared before setting state.
- `z-index: 1`: under viewers' dots and snow (2), HUD, minimap, `.now` (3), tip (4), as the canvas was. It is NOT part of `.night`: the card is pale at any hour.

`Tip`: position written in `onFrame`/pointermove straight to `style.left/top` after measuring `offsetWidth/offsetHeight` when the text changed. `.pop` is re-triggered by removing the class, reading `offsetWidth`, adding it; removed after 450 ms.

### 3.8 What this area needs from others
- office: `FloorModel.plates: PlateInfo[]` (`{ key, name, plan, hue, i, j, h, plain }`, 2.1, built once per plan) and footprints of all standing things for a turn (walls' tops depend on the turn), rebuilt when the editor changes the floor.
- camera: `frame`, `lookAt`, `tracking`, `Turn { c, s, cx, cy }` and `toCam(turn, i, j, h, out)`; render position of a person interpolated between 100 ms steps, the SAME values the people mesh uses.
- app: fonts loaded before the first paint (Golos 400, 500, 600, 700, cyrillic + latin), `atlas.reset()` if they come later; canvas CSS size matched to device pixels (sample's `PixelFit`), else snapping is useless at 125 % scaling.

---

## 4. Traps

Behaviour
1. Card and plate rectangles win over people; the card's rectangle counts at its final size at once. If the growing DOM card took pointer events, the map would get `pointerleave` and the card would flicker: keep `pointer-events: none`.
2. A tap: `hover()` runs before the click logic and would keep the focused room's card open; letting go must clear `openRoom` and then re-evaluate a standing mouse (`letGo`, input.js:84). Two past bugs (commit 7c1bd8c); `tools/check.mjs` "a phone's fingers" covers both.
3. A finger down must forget the last mouse position, or the tip of whoever walks under it keeps appearing.
4. Collision results flicker if computed from rounded positions while panning. Use unrounded ones. Order is fixed; never sort by distance.
5. A hovered or focused plate is exempt from collisions in both directions.
6. Names stay when the person hops: use the feet without the hop's lift.
7. `rb.out`, `gone`, `absent` mean different things: names/card skip `out` (card also `gone`); the floors' count also skips `absent`.
8. Changing the shown floor drops the room focus but not a followed person (the camera itself switches the floor).
9. `.tip` must exist with the `hidden` attribute: checks read `document.querySelector(".tip").hidden`. Test hooks to keep: plates with their rectangles, card rectangle, focused room, dim value, followed person, tracking.
10. Lesson texts use Yerevan minutes and the PICKED moment, not the clock.

Old hacks NOT to port
- The text width cache by string key, `measureText` per frame, `roundRect` paths per frame: replaced by sprites.
- `dimSheet`: a screen-size 2D canvas repainted on every camera move.
- `grown()` clipping with even-odd clips; `panelBox()` querying the DOM from drawing code every 300 ms (scene may not touch ui's DOM: `panelRect`).
- Way and ring painted into the ground canvas, which made the whole ground repaint while the person walks.
- `popPlate(...) < 1` hides a bubble twice during the spring (it dips under 1 for .6 < p < 1): show bubbles once p >= 1.
- The `app` object with getters, `lowerMode`, `target`.

Performance
- Zero allocations per frame here: no `map/filter/spread`, no template strings, no `[x, y]` pairs. Text and sprites change only on data changes (lesson set, 200 ms summary, person's `doing` compared as a string at most 5 times a second).
- Do not set `texture.needsUpdate` for one new sprite: a 2048 canvas upload is several ms. After a lost context do a full upload.
- Canvas 2D context of the atlas with `willReadFrequently: true` (it is only uploaded, never shown).
- Never set zustand state from `useFrame` except when the set of open cards changes.
- Budget: under 0.2 ms CPU per frame, 1 draw call idle, at most 5 focused.

Tests (vitest): sizes at z = .5, .849, .85, .91, 1.2, 1.4, 5; `placeTight` order; `cardBeside` right/left/under the panel/none; `wrap` (long word, 4+ lines); all texts of 2.3, 2.5, 2.6; `trailDots` stay put while the feet advance; `roomOutline` of Hall (6 pieces, 3 holes: Grace Hopper, Work Space, Green Space).

---

## 5. Open questions

1. **Font.** The old map asks for Golos Text but never loads it, nor Inter: on Windows people see Segoe UI. With the bundled Golos the letters get different and probably somewhat wider (not measured), so a few more plates may hide at the first zoom. Recommendation: Golos, as decided by the stack; compare floor 1 at the first zoom with the old site once and, if more plates hide than before, narrow the 9 px plates by `ctx.letterSpacing = "-0.2px"`.
2. **Whole-pixel sizes** make plates grow in 1 px steps while zooming. Recommendation: accept; it is the price of crisp text.
3. **Bubble over the followed person's plate.** In the old site they overlap when a followed teacher or member of staff has a line. Recommendation: raise the bubble by 26.8 px (plate height + 4) while they are followed.
4. **The way over raised floor.** The old way is drawn at height 0; in Ada Lovelace's tiers a real depth buffer would hide it. Recommendation: `heightAt(i, j) + 0.02`.
5. **Hidden plates pop** in and out at once in tight mode. Recommendation: leave as is; no fade.
6. **Snow** was a DOM canvas over the plates. If it becomes part of the 3D scene it goes under them. Recommendation: under is better for reading; the snow area decides.
7. **Walls' height in the room outline** depends on which walls stand tall at the turn. If the new walls change height with the turn, the footprints must follow the same rule, otherwise the lit region misses the top of the back wall.
