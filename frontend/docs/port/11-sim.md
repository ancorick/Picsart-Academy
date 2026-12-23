# 11 — sim: the life of the building

Old files (paths from `frontend/`): `house-walk.js` (paths), `v2/crowd.js` (people of a floor), `v2/flights.js` (stairs),
`v2/lessons.js` (who is where by the schedule, staff), `v2/teachers.js` (names), `v2/me.js` (own person), `v2/floor.js:1179-1237`
(the people a floor begins with), `v2/masterwalk.js` (heading and phase of the walk), `v2/paint.js:278` (sliding along a bench),
`v2/wear.js` (looks), `schedule-data.js`. New files checked: `new/src/sim/{office,types,people}.ts`, `new/src/config/{schedule,people,wear}.ts`.

Units: **tiles**. `M = 1.6` tiles per metre (`house-floor.js:9`, `S`). `i` = plan x (world x), `j` = plan y (world z), `z` = height (world y).
Angles on the floor: `way = atan2(dj, di)`; 0 = +i, π/2 = +j.
A number marked **[measured]** comes from running the old code (both floors built, seeded random) in node for this spec; it is a
reference for acceptance, not a constant to code.

---

## 1. What it does (checklist)

People
- [ ] 103 people live in the building: floor 1 has 55 (43 students, 8 teachers, 4 workers), floor 2 has 48 (40, 5, 3) [measured]. The
      visitor's own person is one more. Nobody is created or destroyed while the page runs, except the own person.
- [ ] Nobody has a place of their own. Each sits or stands somewhere for a while, then walks to another free place of the floor.
- [ ] Sitting lasts 45–150 s, standing 10–30 s. 80 % of the choices are a chair. At any moment (no lessons, an hour) about 75 % sit,
      7 % stand, 18 % walk (teachers' pacing and the workers included) [measured].
- [ ] A person standing has a cup of coffee: always at a coffee point or in a room named Kitchen, else 30 % of the times. Never a worker,
      never somebody at a lesson.
- [ ] Nobody teleports: every change of place is walked. (Exceptions, all before anybody is seen: section 2.9.)
- [ ] People do not avoid each other while walking (they pass through one another); two of them never sit or stand in one place.
- [ ] Nobody walks through furniture or walls: only the first and the last leg of a way may cross the chair/bench/sofa they leave or
      take. Glass doors (`passable`) are walked through. No door opens or shuts.
- [ ] On a bench a person moves sitting (slides), facing its table.

Lessons
- [ ] A lesson's people are the same ones at every visit (dealt by the group's name / the teacher's name).
- [ ] When a lesson begins they turn round at once, wherever they are, and hurry (2.6 × the usual speed) to its room; everybody else
      hurries out of it and nobody else comes in while it is on. Rooms fill in about 16 s, 26 s at most, all rooms at once [measured].
- [ ] Students sit on a random free chair of the room; with no chair left they stand on its floor, clear of each other and of the strip
      in front of the class.
- [ ] The teacher walks slowly (0.6 ×) in front of the class, 3–8 s at each stop, now and then 10–25 s at the teacher's desk.
- [ ] A group is as big as the office's numbers say (`expected`), 10 if they say nothing. If `present` is known, the rest are absent:
      they hurry out of the building and are gone until the lesson is over or the mark is taken back; then they walk in again.
- [ ] When a lesson ends its people hurry out of it and are free.
- [ ] The time slider moved: the same rules, by walking.

Teachers
- [ ] Each teacher bears a name of the schedule for good, on the floor where most of that teacher's lessons to come are.
- [ ] Between lessons a teacher does not sit or stand in a classroom or a meeting room (walking through one is allowed); one who finds
      themselves in one leaves within about 1.3 s, hurrying.
- [ ] A teacher whose name a room bears (Vardan Grigoryan) stays in that room between lessons; nobody else goes in.
- [ ] A named teacher whose lesson is on the other floor walks there by the stairs at a run, gives it, and goes home after it.
- [ ] A lesson whose teacher is nobody on the map is given by an unnamed teacher, else any free teacher, else a student, who bears the
      lesson's teacher's name while it is on.

Staff, workers, own person
- [ ] The office's staff are people of the floor with their names and roles; they never go to lessons nor to the other floor. At least 5
      staff are always there. Rafayel Zakharyan always stands by the hall's sofa on floor 1, turned to +i.
- [ ] Workers (Клинер, Техник, Робот; a second Клинер on floor 1) go from room to room without end, 4–12 s at each stop, never on a chair,
      never into a room with a lesson. They are not in the logs of movements.
- [ ] The own person comes in at the main door (or is somewhere on floor 1 when the page is opened again) and lives as anybody free, also
      by the stairs; never at a lesson, never staff, never called.

Stairs
- [ ] Now and then (3.5 % of the choices) somebody free goes to the other floor; the floors stay within 5 people of what they began with.
- [ ] A floor short of students for its lessons calls some from the other, who run.
- [ ] People on the flight are seen on it, step by step. An absent student of floor 2 goes down it and out of the main door, and comes back
      the same way.

The floor rebuilt (editor)
- [ ] While an item is dragged people go on by the old floor. When it is dropped whoever sits or stands stays, if the place is still there
      (within 0.05 tile, same kind) or, standing, the floor under them is still free; the others walk on from where they are. Who is at
      which lesson does not change.

Logs: every change of room, every leaving and entering of the building, with the reason (section 2.11).

---

## 2. Data and formulas

### 2.1 Constants

| name | value | where (old) | meaning |
|---|---|---|---|
| SPEED | 1.3 tiles/s (0.81 m/s) | house-walk.js:5 | walking |
| RUSH | × 2.6 → 3.38 tiles/s | crowd.js:26 | to a lesson, out of it, absent, called |
| PACE | × 0.6 → 0.78 tiles/s | crowd.js:27 | the teacher in front of the class |
| stairs | × 0.85 (1.105), hurry × 2.2 (2.86) tiles/s along the slope | flights.js:58 | |
| SIT / STAND / WORK | [45,150] / [10,30] / [4,12] s | crowd.js:18-20 | how long at a place |
| PAUSE / AT_DESK | [3,8] / [10,25] s | crowd.js:28-29 | the teacher's stops |
| CUP | 0.3 | crowd.js:21 | |
| STUDENTS | 10 | crowd.js:22 | a group with no numbers |
| TRIP | 0.035 | crowd.js:25 | chance of a trip per choice |
| CLEAR | 1.5 tiles | crowd.js:82 | a standing place this far from any chair |
| APART | 0.9 tiles | crowd.js:235,479,499 | people standing at a lesson, workers |
| CELL | 0.5 tile | house-walk.js:4 | grid |
| SOFT_COST | 8 | house-walk.js:304 | extra cost of a cell a chair stands on |
| STARTS_PER_STEP | 3 per **frame** per floor | crowd.js:23 | path searches; new value: section 3.6 |
| drift | 5 people; ≤ 2 on the flight before a free trip | flights.js:89-92 | |
| call | every 4 s (first after 6 s), ≤ 4 students | flights.js:199-212 | |

`between([a,b]) = a + rng()*(b-a)`. `hash(s)`: FNV-1a over UTF-16 units, seed 2166136261, prime 16777619, `>>> 0`
(golden: `hash("student-1") = 2762408754`, `hash("PA-1student-3") = 3565402663`).

### 2.2 The people a floor begins with (floor.js:1179-1237 = new/src/sim/people.ts)

- Of `L.seats`: every teacher, every `standing` or `patrol` seat, and every **other** sitting student in the plan's order
  (`student++ % 2 === 0`). `patrol` and `stay` of a seat mean nothing more in v2.
- Then the workers `WORKERS` (+ `WORKERS[0]` again on floor 1), ids `worker-1..`, `color "#94a3b8"`, `person` = the trade.
- Ids are the plan's (`student-12`, `teacher-3`) and **repeat on the two floors**. `no` = index in the floor's list + 1.
- Look: `lookOf("<floor>/<id>", poolOf(floor))` (wear.js:298), the same at every visit. Golden: `1/student-3` → `tuxedo:black, star:gold`;
  `2/student-1` → `sneakers:white, skirt:black, chain:violet`; `2/teacher-2` → `denim-jacket:sky, curls:white`. `?wear=a:b,c:d` dresses all
  the same.
- `rest`, `look`, `platform`, `tag`, `act`, `life` are fields of v1's life: dead.

### 2.3 Places (crowd.js:57-174)

A place: `{ kind: "desk" | "stand", i, j, room, flip, back, teacher?, coffee?, sofa? }`. Made from `L.seats` (kind "stand" if `standing`, else "desk";
`teacher` only for a teacher's seat that is not standing) and `L.spots` ("desk" stays; "stand" and "coffee" → "stand", `coffee` true for
the latter). Floor 1: 259 places, floor 2: 172 [measured].

1. **Standing places keep off chairs.** `chairGap` = distance to the nearest chair object (`piece "chair"`, not `flat`, not `noDraw`). A "stand" place with
   gap < 1.5 moves to the nearest free, not soft cell centre with gap ≥ 1.5, at most 6 tiles away, in a room of the same name (6 places of
   floor 1). Who starts there starts at the new point.
2. **Shut places.** `main` = the largest connected part of the grid. A place whose `nearestFree` cell is null or not in `main` is `shut`. If its room has
   other places that are not shut, it is dropped (3 on the two floors); if the whole room is shut (an item across its door), its places stay for its
   lessons only.
3. At the start each person holds the place of their seat, `wait = rng()*90`, sitting if it is a desk.

A place is held by one person (`held`), taken when they set off to it, released when they set off elsewhere. Never held: the main door, the stairs'
end, the teacher's spots in front of the class (`front`).

`sizeOf(room name)` = number of its places before step 2. Rooms are compared **by name**: a room of the plan may be several rectangles.

**Room's floor** `roomFloor(name)` (crowd.js:178): free, not soft cells of `main` (or any part if the room is shut) lying in the room, clear of chairs by 1.5; if
that leaves fewer than 6 cells, by 1.0; else all. Kept per room.

**Front of a class** `classFront(name)` (crowd.js:202): over the room's desks that are not the teacher's, sum the directions (`flip` → ±i, else ±j, minus if `back`);
the larger axis is `f`, `side = [-f1, f0]`. Line `at` = the teacher's standing seat's coordinate along `f` if the plan has one there, else max over the desks + 1.2 m
(1.92 tiles); middle `mid` = that seat's coordinate across, else the desks' mean. Cells of `roomFloor` with |along − at| ≤ 0.64 tile and |across − mid| ≤ 4.8 tiles; if fewer
than 3, |along − at| ≤ 1.28. Each such spot looks at the class: `flip = f0 !== 0`, `back = f0 + f1 > 0`.

**Main door / stairs' end**: the free, not soft cell centre nearest the given point: exits `{1: [18.32, 19.1], 2: [17.35, 10.7]}` m, stairs (2.8). Found
[measured]: door of floor 1 (29.25, 30.75) in `general-s`; floor 2 (27.75, 16.75) in `hall2-st`.

`isClass(room)`: `/^(Classroom|Meeting room)/.test(caption || plan)`. Note: floor 1's **Kitchen has caption "Classroom"**, so teachers keep out of it too, and lessons may be held there.

### 2.4 The walking grid (house-walk.js:84-233)

`i0 = floor(min room.i0) − 1`, same for j; `i1 = ceil(max) + 1`; cells of 0.5. 104 × 68 and 104 × 62 cells, origin (−1, −1) [measured].
`inRoom(r,i,j,pad)`: `u=i−i0, v=j−j0; u≥pad && v≥pad && u≤w−pad && v≤d−pad && u+v≥pad && u+v≤w+d−pad`.

A cell (centre `c`) is free when all hold:
- it is not in a **blocking box**: every object not `flat`, not a chair, not `code`, not `passable`; its footprint `[ci±L/2, cj±D/2]` widened to at least 0.6 across on each axis,
  then grown by 0.12 (strictly inside counts);
- it is in some room (kind ≠ "coming") and at least 0.45 inside **every** walled room it is in;
- it is not within 0.7 (`inRoom(r, c, −0.7)`) of a walled room it is not in.

Then the doors: for each walled room's door (`side, at, w` half-width, `open`), centre on the room's side; `half = w − (open ? 0 : 0.1)`. Cells with |along| ≤ half, |across| ≤ 1.0, not in a blocking
box and not `nearWall` become free. `nearWall`: within 0.45 of a side of any walled room (and `inRoom(q, −0.45)`, along the side from −0.45 to len + 0.45) unless some door of that side has
`|along − at| ≤ w − (open ? 0 : 0.25)`.

`part`: 4-connected components of the free cells (sizes [2627, 3, 2] and [1970, 14]). `soft`: cells inside a chair's footprint grown by 0.14 (chairs not `flat`, not `noDraw`): walkable, dear, never stood on.
`hard`: footprints of all objects not `flat`, not `code`, not chair/sofa/armchair (**`passable` ones included**, see trap 4.6).

`roomAt(i,j)`: the smallest-area room (kind ≠ "coming") containing the point, or null.

### 2.5 Finding a way (house-walk.js:235-417)

- `nearestFree(i, j, part?)`: rings of cells of radius 0..27 round the point's cell; the first ring with any candidate gives its nearest one by distance. Candidate: free, of `part` if
  given, and the straight step from (i,j) to its centre crosses no `hard` footprint shrunk by 0.02 (exact segment–box test; a box the point is inside does not count).
- `findPath(from, to)`: start cell = `nearestFree(from)`, goal = `nearestFree(to, part of start)`; either null → no way. A* over 8 neighbours, a diagonal only if both cells beside it are free; cost 1 or √2, + 8
  entering a soft cell; octile or Euclidean heuristic. If start and goal are found the path exists (same part).
- `simplify`: greedy: from each kept point the farthest later point with a clear line: sampled every CELL/3; each sample in a free, not soft cell and more than 0.1 outside every `hard` box. The first point
  (start cell's centre) is kept.
- The way walked = those points + the exact place `[p.i, p.j]`.

Length median 9.6 tiles, 95 % ≤ 35, max 68 [measured].

### 2.6 Walking (crowd.js:827)

`left = speed*dt`; go along the points, `pathAt++` at each reached exactly. After the move `room = roomAt(i,j)`; if its id and its name differ from before, log a "move" (not for workers). At the last point:
arrival (2.7). Height: `z = floor.heightAt(i, j)` (only Ada Lovelace's steps: row k = 3..6 is x 5.1 + (6 − k)·1.3 m, 1.3 m deep, (k − 2)·0.2 m high, within the room's y; else 0; lecture.js:495).

What the picture needs besides (masterwalk.js:58-103, now in the sim, section 3.4):
- `gone`: tiles walked since setting off, starting at `STRIDE/4` each time one sets off from standing or sitting (not when turned round while walking). `STRIDE = 0.8*181.3*80.625/465/(30*√2) = 0.5928` tiles is a cycle of 8 walk pictures (2 steps):
  picture `floor(gone/STRIDE*8 + 0.5) mod 8`.
- `way`: while walking, per piece of length d > 1e-5: `way += near(to − way)*(1 − exp(−d/0.16))`, `to` = its direction, `near` = shortest turn; at once if no way yet. Sitting: the place's
  `facing` at once. Standing at a `front` or a resident's place: turns to `facing` at π/4 per 70 ms. Standing elsewhere: keeps its way. Start: `facing(seat)`.
- `facing(p)`: flip ? (back ? π : 0) : (back ? −π/2 : π/2).
- Sliding: while moving, inside a bench's box (`L.benches`, floor.js:902: `{ b: [x0,y0,x1,y1], flip, back }`, 15 on floor 1, none on floor 2) the person is drawn sitting, `way = facing(bench)`.

### 2.7 A person's turn (crowd.js:675-825, 852-883)

The floor's people are taken in a turn that goes round (`turn = (turn+1) % n` each step), a limited number of path searches per step (`starts`). Per person, in this order:

1. **Gone** (absent, out of the building): stays while `absent`. Else comes in at the main door (2.10), log "in", `wait = 0`, goes on below.
2. **Moving**: walk, and that is all, unless `turnBack` (a lesson took them on their way) and a start is left: then they stop where they are, `wait = 0`, and choose anew.
3. **Worker with no place yet, at the very start**: put at a worker's spot (2.8 choice), done.
4. **Resident** (`post`, not absent, no lesson): at it → stays for good (looks as the place says). Else walk to it at SPEED (`wait` first; no way → `wait = 2`).
5. **Teacher in a classroom with no lesson** and `wait > 1`: `wait = 0.3 + rng()`, `leaving = true`.
6. `wait -= dt`; go on only if `wait ≤ 0` and a start is left.
7. **Absent**: at the door already → gone (log "out"); else to the main door at RUSH, why "absent".
8. **At a lesson** (`fresh = false`):
   - teacher in the room: the teacher's desk, if free and not sitting there now, with probability 0.2; else a front spot; none → `wait = 5`. Speed PACE, why "walk".
   - anybody already in the room: `wait = 2`.
   - else `lessonPlace` at RUSH, why "lesson"; if it is the place they have, `wait = 2`.
9. **Free**: if `leaving` or in a room with a lesson: RUSH, why "lesson-end" (leaving) or "clear"; else SPEED, "walk". `leaving = false`. Then, if they may travel (2.8) and (a guest teacher not `fresh`, or (not a
   guest, no home room, `rng() < 0.035`, `may()`)): to the stairs' end, `trip = true`. Else `wanderPlace`. `fresh = false`.
10. One start is spent. No place or no way: `wait = 1 + rng()*2`.

Setting off (`go`, crowd.js:400): find the way first; only then release the old place, hold the new one, `speed`, `why`, `moving = true`.

**Arrival**: absent at the door → log "out", gone. At the stairs' end with `trip` and still allowed → on to the flight (2.10); not allowed: the old code let them stand there 10-30 s, several on one point; the new one: `wait = 0`, choose at once. Else: sits if the place is a desk (`sitAt = place`), stands if not; `wait` = WORK for a worker, SIT
sitting, STAND standing; the lesson's teacher in its room: AT_DESK sitting, PAUSE standing; came in as a lesson began there: `rng()*2`. `cup` decided now (section 1).

### 2.8 Choices

**wanderPlace** (crowd.js:417). Worker → workerPlace. A teacher with a home room: a random free place of it (not the current one, no lesson there), if any. Else candidates = places not held, not `teacher`, not `shut`, not in a room
with a lesson, not in a class room for a teacher, not in somebody else's home room. `sit = rng() < 0.8`; of the candidates of that kind (all if none), 8 random draws, the least score wins:
`s = heldInRoom/sizeOfRoom + dist/160 + rng()*0.08 + (stand && somebody standing in the same room rectangle within 2.24 tiles ? 0.5 : 0)`.

**workerPlace** (crowd.js:469). 6 draws: a random room name with no lesson and not shut, a random cell of its `roomFloor`; skipped if it is their place or a held place is within 0.9; score `dist/160 + rng()*0.3`, the least wins.

**frontPlace** (crowd.js:233). Front spots at least 0.9 from every held place of the room; of those more than 1.92 tiles from the teacher, else more than 0.8, a random one; else null.

**lessonPlace** (crowd.js:496). Teacher: the free teacher's desk with probability 0.35 (always if the room has no front); else frontPlace; else the desk; else where they are if in the room; else a random free standing place 0.9 apart.
Student: a random free desk that is not the teacher's. Both, with none left: a random `roomFloor` cell ≥ 0.9 from every held place of the room and from the teacher's place, a student also ≥ 0.9 from the front strip; if that leaves
none, the cell farthest from the front; none at all → null (see open question 2).

**May travel**: not staff, not worker, not absent, not gone, no lesson, on their own floor. `may()` (free trips only): fewer than 3 on the flight, and (people on this floor now) − (those on the flight who left it) > (people it began with, counted at the first such question) − 5. (The old list no longer has the flyers when they are
subtracted, so they count twice: a little stricter than it says; harmless, keep.)

### 2.9 Lessons (crowd.js:580-669, lessons.js:95-113)

Every 4 s, on every change of the time slider and when the schedule or the numbers come, the rooms' lessons at the moment shown are given: `live: Map<room name, Lesson>` (`liveLessons`: that day's
lessons with `from ≤ minute < to`, the first per room), each with `expected` / `present` of `groups[groupKey(group)]` of that day. A floor takes those whose room name it has.

Assignment, per floor, over its people; id of a lesson = `room|group|from`:
1. `on` = ids of the lessons on now; `busy` = {}. `pick(list, key, n, room)`: people of `list` not busy and not kept by another lesson that is on; sorted by: at this lesson already first; of those, not absent first; then
   `hash(key + person.id)`; the first n.
2. For each lesson in the map's order. Teacher: (a) this floor's teacher named so; (b) a teacher of that name on the way here by the stairs → the lesson waits without one; on the other floor and free (no lesson, not gone) → sent here
   at a run (atOnce: put here); (c) `pick(unnamed teachers, teacher name || room, 1)`; (d) `pick(all teachers, …)`; (e) `pick(students, "t:" + teacher name, 1)`; (f) nobody.
3. Group: `pick(students, group || room, expected ?? 10)`; students = not teacher, staff, worker, own person. The first `present` (all if unknown) are at the lesson, the rest absent.
4. Each person whose state changed: absent changed → `wait = min(wait, rng()*1.5)`, and turned round if moving and now absent. Lesson changed → `leaving` if it ended, `wait = rng()*0.5` if it began, `rng()*2` if it ended, turned
   round if moving and it began. The teacher's stand-in takes the lesson's teacher's name (`personWas` kept, given back at the end).
5. Free people standing or sitting in a room with a lesson now: `wait = min(wait, rng()*3)`.

**At once** (only before anybody is seen): settled in place: free people out of lesson rooms to `wanderPlace`; the absent gone; teacher and group each at a `lessonPlace`, `wait` 3–8 s for the teacher, 2 s for a student.
"Before anybody is seen" is the page's card up, or the intro clock < 1600 ms (intro.js:71, `PLAN.person.at`). The old code had two more ad hoc cases: workers put at their first step (crowd.js:708) and a resident put at their
post in the first 3 s (crowd.js:724). The new one has a single rule (3.3, `seen()`).

**Shortage**: `short(n)` = Σ max(0, (expected ?? 10) − group − absent) of its lessons; `spare(n)` = its free students not on a trip. Every 4 s for n = 1, 2: `want = min(4, short − spare − already on the way)`; > 0 → that many free students
of the other floor (in its list's order, not the own person) run to the stairs (`trip, called`, why "lesson").

**Teachers' names** (teachers.js:11): over the schedule's items with an end day ≥ today (Yerevan), not teacher "Students", in a room of the map: count per teacher per floor. A room whose name is a teacher's name in any item of the schedule (past ones too) is that teacher's home room, and puts them on
its floor (they are listed even with no lesson to come). Others: the floor with most, a tie → the lower floor. Per floor in order: home first, then most lessons, then `localeCompare`. `setTeachers`: this floor's teachers (`base` = floor); those whose name is still wanted keep it (also those away
upstairs); the rest, by `hash(id)`, take the names left in order. The schedule is read again every 5 min.

**Staff** (lessons.js:55-92): list from `/api/office`; + Rafayel Zakharyan (`resident:rafayel-zakharyan`, floor 1, `stay: "sofa"`) unless the list or a teacher's real name has him (`nameKey`); then, while fewer than 5, in this order: Администратор (1), Координатор (2),
Менеджер по обучению (1), Методист (2), role "Персонал". Floor: `p.floor`, else (sum of the id's char codes % 2) + 1. `setStaff(floor)`: those no longer listed are plain people again; a listed one already there keeps it; else the free student
(not teacher, staff, worker, own, lesson, absent) nearest the post, or by `hash(id + person.id)` without one. The sofa's place: `L.bySofa` (33.308, 25.241), face (1, 0) → flip true, back false; whoever held it gets up.

### 2.10 The stairs and the way out (flights.js)

`FLIGHT = { x0: 16.85, x1: 17.86, top: 10.74, run: 4.1222, rise: 2.4 }` m. In floor 1's plan: `i = 27.24`, `j = 26.1956 − 6.5956 s`, `z = 3.84 clamp01(s)`; s = 0 the foot, 1 the top. In floor 2's plan: `i = 27.768`,
`j = 1.6 (10.74 + 4.1222 (1 − s))`, `z = −3.84 (1 − clamp01(s))`. The way goes from s = −0.16 to 1.066 (level beyond the steps). Its ends in tiles: floor 1 (27.24, 27.2508), floor 2 (27.768, 16.7487).
Slope length 7.632 tiles; `ds/dt = ±1.3 k / 7.632`: 8.5 s for the whole at a walk (k 0.85), 3.3 s in a hurry (k 2.2). Hurry: called, or absent, or coming back from it. In floor 2's view, people with s > 0.5 belong to its people (focus.js:83, `FLIGHT_UPPER`).
At the end they are the other floor's people, `wait = rng()*0.4` (hurry: 0, `leaving`), `fresh = true`, their lesson assigned at once.

An absent student of floor 2: to the stairs (log "out" of floor 2), down the flight in a hurry, through floor 1 at RUSH to the main door (log "out" of floor 1), gone. Back: in at the main door (log "in", floor 1), at RUSH to the stairs (log "move"
from the room to `лестница, на 2 этаж`, why "absent"), up, free. The mark taken back on the way: turns round (on the flight: after it). In the old code this was a second person, a "ghost" (standIn, flights.js:29); see 3.5.

### 2.11 Events (for the logs)

`{ type: "move" | "out" | "in", rb, from?, to?, why? }`, from/to = room names; why ∈ lesson | lesson-end | clear | absent | walk. On to the flight: "move", from = the room or `"<n> этаж"`, to = `"лестница, на <m> этаж"`, why
"lesson" (called), "absent", else "walk". The own person's first coming in at the door is an "in". About 65 events a minute without lessons [measured].

### 2.12 The own person (me.js)

`{ id: "me", me: true, color: "#6366f1", teacher: false }`, `person = first + " " + last`, `wear`. `join(atDoor)`: floor 1, `no` = people of the floor + 1; at the door → from the door as anybody (`wait = rng()*0.4`), log "in"; else put at a `wanderPlace` at once. Removing
releases their place, takes them off the flight too. The profile (localStorage `office-v2-me`, names' checks) is not the sim's (view or ui).

### 2.13 Schedule and looks

- `schedule-data.js`: the item's fields used: `_id, roomName, roomType, group, teacher, startDate, endDate, repeatDays ("Mon"…), isOneTime, studentEmployment`. A day has an item if one-time and it starts that day, or repeating and
  `first day ≤ day ≤ last day` and the weekday is in `repeatDays`; `to > from` required. Yerevan is UTC+4 all year (timebox.js relies on it): the day and the minute are plain arithmetic on +4 h, `Intl` is not needed.
- `wear.js`: `lookOf` dealing (CHANCE, RARE 0.07, MOST 4, POOL, ODD 2, NEVER, QUIET, METAL; style smart 18 %, season half and half) and its own dice (FNV + a mulberry-like mix). Copy verbatim: the looks must stay the same.

---

## 3. The new sim

### 3.1 Rules

- Fixed step `STEP_MS = 100`. No `Date`, `performance`, `Math.random`, `location`, `localStorage` in sim/. The moment shown comes in as data (`live` lessons).
- One `rng` (mulberry32, `createRng(seed)`), seeded by the caller: random per visit, fixed in the tests. Same seed + same commands at the same ticks = same life.
- Both floors are stepped in full, shown or not. Measured cost of the old code: 0.1 ms per step for both floors (median 0.02), i.e. 0.1 % of the time. A simplified step of the hidden floor would save nothing and is the easiest
  way to a teleport or a floor that "forgets": **do not do it**. (Floor 1 is also seen from floor 2 through the void, in the logs, the counts, "both floors".)

### 3.2 Files (each < 500 lines)

| file | what | from |
|---|---|---|
| `sim/rng.ts` | `createRng(seed): Rng`, `hashString(s)` | crowd.js:31 |
| `sim/types.ts` | Person, Body, Place, Lesson, LifeEvent, StaffMember, SimFloor | types.ts, reworked |
| `sim/grid.ts` | `buildGrid(L): Grid` (free, part, soft, hard, main), `roomAt`, `nearestFree` | house-walk.js:75-302 |
| `sim/path.ts` | `class PathFinder` (typed arrays, A*, simplify) | house-walk.js:304-417 |
| `sim/places.ts` | places of a floor, shut, chair gap, roomFloor, classFront, door, stairs' end, hold/release, counts per room | crowd.js:57-308 |
| `sim/choose.ts` | wanderPlace, workerPlace, frontPlace, lessonPlace | crowd.js:233-524 |
| `sim/walk.ts` | setting off, a tick of walking, heading, phase, sliding, `bodyAt` | crowd.js:400-414, 827-884, masterwalk.js:58-103, paint.js:278 |
| `sim/turn.ts` | a person's turn (2.7) | crowd.js:675-825 |
| `sim/lessons.ts` | assignment, at once, short/spare/call | crowd.js:526-669, flights.js:198-211 |
| `sim/roster.ts` | teachers' names (pure `teachersOf(items, today, floors)` + setTeachers), staff, residents | teachers.js, crowd.js:885-994, lessons.js:55-92 |
| `sim/stairs.ts` | the flight, boarding, arriving, `flightPoint(s, upper, out)` | flights.js |
| `sim/people.ts` | the people a floor begins with | as written; without `rest`, `look`, `tag`, `platform` |
| `sim/office.ts` | `createOfficeSim`: state, the order of a tick, commands, events | office.ts, reworked |
| `sim/clock.ts` | `SimClock` (stack.txt section 5; the sample's `src/app/simClock.ts`), pure, so in sim/ | — |
| `config/schedule.ts` | typed: `ScheduleItem`, `dayOf`, `minutesOf`, `weekdayOf`, `addDays`, `hhmm`, `onDay`, `roomsOf`, `liveLessons` | |
| `config/wear.ts` | data + pure functions (`partsOf`, `putOn`, `asWorn`, `lookOf`, `poolOf`, …); the address's `?wear=` read in app/ and passed in | wear.js |
| `config/people.ts` | WORKERS, WORKER_COLOR, ME_COLOR | as written |

Deleted: `sim/{lessons,teachers,me}.ts` as they are now (mechanical copies that import scene/ and ui/) and everything dead in `walk.ts`: `createLife` and all only it uses (`walkGrid`, REST, STAY, PATROL_*, ACTS, BREAK_*, ROAM_*, VISIT_STAY, CALM, BACK_IN, MAX_AWAY,
`atSeat`, `freeRests`, `pathLength`) and v1's drawing order (`drawOrder`, `relation`, `prepare`, `entry`, `box`, `mid`, `perch`). Live of its 965 lines: SOFT, CELL, SPEED, `walkGridAll`, `roomAtPoint`, `cellOf`, `centre`, `ok`, `clearStep`, `nearestFree`, `findPath`, `heap`, `simplify` (about 340 lines); no v2 file
imports anything else of it.

### 3.3 Public API

```ts
export interface OfficeSim {
  readonly time: number;                       // ms lived, a multiple of STEP_MS
  readonly people: readonly Person[];          // all, by uid; the own person, if any, is the last
  readonly floors: Readonly<Record<FloorNo, SimFloor>>;
  readonly flyers: readonly Person[];          // on the flight now
  readonly version: number;                    // +1 when lessons, names, staff or who is where by floor change (for the ui's digest)
  step(): void;                                // 100 ms of life
  seen(): void;                                // people are visible from now on: nobody is put anywhere any more
  setFloor(model: FloorModel): void;           // the floor dropped by the editor (not at each step of a drag)
  setLessons(live: ReadonlyMap<string, Lesson>): void;  // by room name, of both floors, at the moment shown
  setTeachers(t: Record<FloorNo, { names: string[]; homes: string[] }>): void; // roster.teachersOf(...)
  setStaff(list: readonly StaffMember[]): void;          // the office's list; residents and OFFICE_STAFF are added inside
  me(): Person | null;                         // the visitor's own person (names as in 13-ui-people.md)
  putMe(own: { person: string; wear: string[] }, atDoor: boolean): Person; // 2.12; there already: dressMe
  dressMe(own: { person: string; wear: string[] }): void;
  removeMe(): void;
  onEvent(fn: (floor: FloorNo, e: LifeEvent) => void): () => void;
}
export function createOfficeSim(o: { floors: Record<FloorNo, FloorModel>; seed: number; wearAll?: string[] | null }): OfficeSim;

export interface SimFloor {
  readonly n: FloorNo;
  readonly L: FloorPlan;                       // the plan people live by (after a drag: the new one)
  readonly robots: readonly Person[];          // who is on it now (somebody gone: on the floor they belong to)
  readonly live: ReadonlyMap<string, LessonOn>;// { lesson, students: Person[], absent: Person[], teacher: Person | null }
  roomAt(i: number, j: number): Room | null;
}
```

Commands take effect at once between two steps; the lessons are given to the sim every 4 s and on every change, and it assigns again only when something changed (a signature of `live` per floor, or its own `version`), at the start of the next step.
`setFloor` is what 14-ui-wardrobe-editor.md calls `remake` with `quick` false; a drag's steps do not reach the sim. `setLessons`, `setStaff` and the workers' first spots before `seen()` are put at once (2.9); after it everybody walks. app/ calls `seen()` when the card is gone and the intro clock reaches 1600 ms (or at once without an intro).

### 3.4 What is drawn: two bodies per person, interpolated

```ts
export const POSE = { out: 0, stand: 1, cup: 2, walk: 3, sit: 4, sofa: 5, slide: 6 } as const;
export type Pose = (typeof POSE)[keyof typeof POSE];
export interface Body { floor: 0 | FloorNo; i: number; j: number; z: number; s: number; way: number; gone: number; pose: Pose }

export interface Person {
  readonly uid: number;            // unique in the building, 0..: instance number, React key
  readonly id: string;             // the plan's id: only for hash and looks; NOT unique
  no: number; person: string; color: string; wear: readonly string[];
  teacher: boolean; worker: boolean; me: boolean;
  of: FloorNo;                     // whose people they are (lessons, trips)
  base: FloorNo | 0; realName: string | null; staff: StaffCard | null; post: Place | null;
  readonly was: Body; readonly now: Body;      // made once, written in place
  place: Place | null; sitAt: Place | null;    // sitAt: sits here now
  moving: boolean; path: Float64Array; pathN: number; pathAt: number; speed: number; why: Why;
  wait: number; cup: boolean; lesson: string | null; lessonId: string; lessonTeacher: boolean;
  absent: boolean; gone: boolean; leaving: boolean; trip: boolean; called: boolean; turnBack: boolean; fresh: boolean;
}
/** The body to draw between the last two steps (a = clock.carry / STEP_MS). Allocates nothing. */
export function bodyAt(p: Person, a: number, out: Body): Body;
```

- At the start of a step `was` = copy of `now`; then the step writes `now`. The picture shows the segment `was → now`: i, j, z, s, gone linear; `way` by the shortest turn; **`pose` and `floor` of `was`** (a person arriving is still walking until the step after,
  one getting up still sits). This is exact: every pose starts at the end of a segment. Latency ≤ 100 ms.
- `gone` is **not** reduced modulo STRIDE in the sim (a wrapped phase cannot be interpolated; at RUSH a step is 0.57 of a cycle); the picture's number is taken in the scene.
- Changing floor, coming in, being put: `snap(p)`: `was = now` at the new point. On a floor a step moves at most 0.338 tile; at the stairs' ends at most 0.35 in one common frame (to have it: the stairs' place is the flight's exact end (2.10),
  reached from the nearest free cell by the last leg; the old cell centres left up to 0.54 [measured]).
- Which of the eight pictures (side) depends on the camera: the scene's, from `way` and the azimuth, with a hysteresis of 0.72 of an eighth, and one side per 70 ms while standing (masterwalk.js:31-36).
- On the flight `floor = 0`, i, j, z in floor 1's plan; the scene may place by `s` (`flightPoint`).

### 3.5 One person, not a ghost

The old code had two people for an absent student of floor 2 (the real one "gone" on floor 2, a copy walking floor 1) because each floor had its own list. In the new sim a person has `now.floor` (where they are) and `of` (whose they are):
- `of` changes when a free or called person or a teacher boards the flight; an absent person's does not. Lessons pick by `of`; the turn, the grid and the places are of `now.floor`.
- `absent` on floor 2 → goal the stairs, then down, then (floor ≠ `of`) goal the main door; `!absent` and floor ≠ `of` → goal the stairs, up. `mayTravel` also needs `now.floor === of`.
- `gone`: `pose out`, in the list of floor `of` (the logs' «N ушли» as before).
- No way to the stairs for somebody off their floor (an item put across it): they become that floor's (`of = now.floor`). Nobody is moved without walking.
- Events stay as in 2.10-2.11 (two "out": floor 2 at the stairs, floor 1 at the door).

This removes `ghost, ghostOf, coming, lost, enter/leave/abroad` and a dozen `!r.ghost` filters outside the sim.

### 3.6 Order of a step, performance

1. `time += 100`; every person `was = now`. 2. If lessons are dirty: assign. 3. Floors 1 then 2: each person's turn, `turn` going round. 4. The flyers. 5. Each 4000 ms (first at 6000): the calls. Changes of a floor's list (boarding, gone, in) are queued and
applied after the loop.

- `MAX_STARTS = 8` path searches per floor per step (the old 3 per frame were 18 per 100 ms at 60 frames/s; 3 per step already gives the same filling time, 16.1 s against 15.4 [measured], but holds a whole class back by 0.7 s).
- `PathFinder`: typed arrays of the grid's size, a run counter instead of clearing, a binary heap in two arrays, no `Map`/`Set`. Prototype: 0.13 ms a way (p95 0.4, max 2 ms) against 1.3-1.5 ms of the old one [measured, same machine, node]. Buffers shared by both floors.
- A place's nearest free cell is worked out once with the grid (2 × `nearestFree` was 0.08 ms on floor 1); walkers start from their own cell when it is free, else `nearestFree`.
- A step in which nobody chooses allocates nothing; a choice uses scratch arrays of indices, not `filter`/spread. The way goes into the person's `Float64Array` (grown if longer than 64 points). Per-room counts of held places are kept as places are taken and released.
- `roomAt` per walker per step: 16 rooms, 0.08 µs: fine as it is. `heightAt` likewise.
- O(n²): none needed. The old ones: `[...held.keys()]` × 8 per choice, `setLessons` sorting with a string hash in the comparator (hash each person once per key instead), `placeStaff`.
- Building the grid costs 7-14 ms cold: at `setFloor`, not per drag step. Budget: ≤ 0.3 ms a step on average, ≤ 4 ms the worst (a lesson beginning).

### 3.7 Who drives it

app/ `SimDriver`: `clock.advance(delta)` in a `useFrame` before the scene's; at most 5 steps a frame, the rest dropped (hidden tab: life stands still, then goes on; as before). view/session: `setLessons` every 4 s and on each change of moment, schedule or numbers; the numbers
of **that moment's day** only (none for a day not known: `expected` undefined); the schedule every 5 min; today's numbers each minute. ui: a digest ≤ 5 times a second, only when `version` changed. The sim draws nothing: draw calls are the scene's (people: spec of the people area).

### 3.8 The typed modules already written: differences found

`sim/office.ts` (logic equal to lessons.js/teachers.js/admin.js/me.js, except):
1. Imports `type ScheduleItem` from `config/schedule`, which does not export it (hidden by `@ts-nocheck`). Add the interface.
2. `new Date()` in nameTeachers, syncLessons, moment; `rng = Math.random` by default. Move the moment out; require a seed.
3. The day's numbers are whatever was set last; the old code took those of the moment's day at every check. The caller must give the numbers with the lessons.
4. `l.expected = …` writes into the schedule's shared list (so did the old one, against its own comment, schedule-data.js:29). Copy the lesson.
5. No asking of the numbers again when they come (lessons.js:106): now the session's job.
6. `step(dt)` free; no previous body. 7. `remake(quick)`: during a drag the sim need not know; only `setFloor` on the drop.
8. `join` before a first floor exists returns false silently: make the sim with both floors in the constructor.

`sim/types.ts`: index signatures `[more: string]: unknown` on Person and World hide misspelt fields: remove. Missing: `fresh, why, lessonId`. `Crowd.call` returns the number sent (void there). `FloorPlan.benches?: Solid[]` is wrong: `{ b: Rect, flip, back }[]`. `Place` lacks `stay`. `realName?: string` must allow null.
`sim/people.ts`: equal to floor.js:1179-1237, order and random included. Drop the dead fields; add `uid`. `dressAll` reads the page's address when `config/wear.ts` is loaded: pass `wearAll`.
`config/people.ts`: equal. `config/wear.ts`: equal to wear.js; line 295 (`location.search`) must go. `config/schedule.ts`: equal, without loading (now events/schedule.ts).

### 3.9 Tests (vitest, `src/sim/*.test.ts`)

Fixture: both floors from office/ (built once per file; needs office/ free of the page: `office/models/stairs.ts:663` calls `document`), seed 1, a hand-made schedule. Helper `run(sim, seconds, check?)`.
1. grid: sizes 104×68, 104×62; main parts 2627 and 1970 free cells with the standard items; every place not shut has a cell in main; door cells of 2.3.
2. path: cost equals a plain Dijkstra on 500 random pairs; every corner of a way but the last is the centre of a free cell; no sample of a leg between corners (every CELL/3) lies in a `hard` box; a way exists for every pair of open places.
3. nobody teleports: 1 h with lessons coming and going: per person per step `hypot(now−was) ≤ 0.338 + 1e-9` on a floor; ≤ 0.286 along the slope on the flight; at a change of floor ≤ 0.35 in the common frame (floor 1's x through `STRETCH` + `UNDER`).
4. nobody in furniture: a moving person not on the first or last leg is never inside the footprint (shrunk by 0.02, not grown) of an object that is not flat, not `code`, not a chair, not `passable` (glass doors are walked through: the old code does it all the time); never outside all rooms. (Do not test "in a free cell": a straight leg clips the corner of a taken cell now and then, 0.03 % of the samples [measured].)
5. nobody in one place: of those not moving, no two within 0.3 (also with a group of 14 in Proxima; the old code stacked two at the stairs then).
6. counts: `people.length` constant, each on exactly one floor or the flight; floors within 5 of the start (without calls).
7. lessons fill: a lesson of 10 in each room of the floor: everybody who has a place in the room is there within 40 s, those called from the other floor within 80 s; who came stays to its end (same 24 s later than any re-sync); after the end nobody of it is in the room after 30 s.
8. rooms with a lesson: nobody else stands or sits in one longer than 3 s; nobody enters one to stay.
9. teachers: with no lesson, none stands or sits in a class room longer than 2 s; the home teacher stays in the home room; nobody else goes in.
10. a named teacher of floor 2 with a lesson on floor 1: goes down, gives it, `base` still 2, is home within 5 min after it; the name is on one person at every step.
11. absent: floor 1 and floor 2 student: out at the main door, gone, back in; events in order; the mark taken back half way.
12. names: `teachersOf` on a small schedule (home room, tie, a past end day, "Students"); a rename keeps the kept ones.
13. staff: 5 at least; resident within 0.05 of (33.308, 25.241) before `seen()`; after an edit of the floor too.
14. rebuild: 30 people sitting: `setFloor` with the same items moves nobody and changes no lesson; with one chair away only its person gets up.
15. determinism: two sims, same seed and commands: equal states after 10 min (a hash of all bodies); another seed differs.
16. pick: golden: with the floor's people of the plan, group "PA-1", 5 students → student-69, -79, -78, -61, -19 (floor 1).
17. looks: the golden ones of 2.2.
18. a long run: 8 h of lessons, no exception, all the above checked every 10 s, heap not growing.
19. clock: 5 steps at most, `renderTime` monotonic.

---

## 4. Traps

1. **Rush of the first moments.** Putting people is allowed only before `seen()`. Any later `put` is a teleport the user has complained of.
2. **Changing while iterating.** The old loop's `if (!rb) continue` hid people skipped when a list changed in it: queue the changes.
3. **Wait by time, never by step count**: SIT etc. are seconds; there are no per-frame chances in the old code, keep it so.
4. **Rooms by name, places by rectangle**: `sizeOf`, lessons, homes, "in the room" go by name; the crowding penalty of standers by the room's rectangle id. "Work Space" exists on both floors.
5. **Duplicate ids**: after a few trips one floor has two "student-7". Never key anything on `id` but the hash and the look.
6. **`hard` includes passable doors** (house-walk.js:109 has no `!o.passable`), so `nearestFree` and `simplify` treat a glass door as an obstacle although its cells are free. Keep it (paths then go through doors along the grid, which looks right), but do not use `hard` in the test of furniture.
7. **Exact arrivals**: the last point is the place itself; compare by `===`, so the way must be in Float64, not Float32.
8. **The front spots and the door are not held**: a teacher's spot must be looked at apart when a student picks standing room (crowd.js:515).
9. **After `setFloor`** places are new objects: compare a resident's post by coordinates, or he walks a step and back (the old code did). `lessonId` must be kept, `lesson` given anew without `leaving`.
10. **`take`/`give` cleared fields one by one**: a forgotten one is a bug seen minutes later. In the new sim one function `free(p)` resets them all.
11. **`absent` and `lesson` are different states of one lesson**: a group's absent count in the lesson's group (they are not free), but their `lesson` is null.
12. Not to be ported: the ghost, `clock < 3`, workers put in the loop, `hash` in a sort's comparator, `[...held.keys()]`, `Object.assign(rb, {...})` per event of a trip, lessons written into the schedule's list, two places of one kind with the same name but another object.
13. The sim's step must not run in React state updates; the scene reads `people` and never writes to them (the old scene kept `at, hit, lap, was, walk3d, ord, shown` on the person: now the scene's own arrays by `uid`).
14. The browser checks of the lessons and the stairs (`tools/check.mjs:1060-1149`, through `__office.worlds[n].crowd`) step the old sim by hand: their rules are tests 3, 5, 7, 10, 11, 14 now; the page's test rig need only offer `sim` and `clock`.

---

## 5. Open questions

1. **`no` of the logs** repeats on the two floors ("Студент 12" twice). Recommendation: unique in the building (floor 2 goes on from floor 1's last). The text stays "Студент N".
2. **More people than a room holds.** Proxima has 3 chairs and room for 5 standing [measured]; a group with no numbers is 10. Old: those with no place stay where they were (with "на уроке" in the tip), those who came up the stairs for it stood on one cell, on top of each other. Recommendation:
   keep the first; whoever has no place goes to the nearest free place outside a lesson and asks again every 5 s.
3. **A lesson in "Work Space"** would be on both floors (names, not floors, are matched). Recommendation: keep. I did not check the live schedule for such a room.
4. **`STARTS`** 8 per floor per step is my number, not the old one; if a lesson's start shows a wave rather than all at once, raise it.
5. Floors for the ghostless model (3.5) change which list a passing person is in; logs and "both floors" read `robots` and need no filter any more. If another area keeps `ghost` anyway, the sim must keep it too: decide once for all.
