// @ts-nocheck
// The people of a floor in v2: nobody has a place of their own. Every chair, standing place and coffee point of the floor
// is anybody's: a person sits or stands somewhere for a while, then walks to another free place anywhere on the floor
// (any room, classrooms too), teachers alike.
// Lessons (from the schedule) take that over: a lesson's own people, the same ones every time (picked by the group's
// name: ten students; by the teacher's name: the teacher), hurry to its room (turning round if they were on their way
// elsewhere) and sit there until it ends; the teacher walks to and fro in front of the class, stopping a few
// seconds here and there, now and then a while at the teacher's desk if the room has one. Everybody else walks out
// of a room while a lesson is on in it and does not go in. Then they are free again.
// A lesson has as many students as its group has (the office's numbers, backend: expected), ten if nobody said; of
// them those marked absent (present: how many came) are not there: they walk out of the building (to the floor's exit:
// the main door, the stairs) and are gone until the lesson is over or the mark is taken back, then they walk in again.
// The office's staff (setStaff) are people of the floor with their names and roles; they keep out of the lessons.
// The visitor's own person (rb.me, me.js) comes in by join and lives as anybody free: no lesson takes them, nor the staff.
import { walkGridAll, findPath, nearestFree, roomAtPoint, SPEED, CELL } from "./walk";

// (how long a person stays where they sat down or stopped, seconds: long enough that at any moment only a few of the
// floor's people are on their way somewhere, not a quarter of them crossing the hall)
const SIT = [45, 150],
  STAND = [10, 30],
  WORK = [4, 12], // a worker's stop (the cleaner, the repairman, the robot about the floor: floor.js WORKERS)
  CUP = 0.3, // of the people standing somewhere, about so many with a cup of coffee (all of them in a kitchen)
  STUDENTS = 10,
  STARTS_PER_STEP = 3;
// a lesson's people hurry to it; the teacher paces slowly in front of the class, stopping a few seconds now and then
const TRIP = 0.035; // of the times somebody free sets off: to the other floor
const RUSH = 2.6,
  PACE = 0.6,
  PAUSE = [3, 8],
  AT_DESK = [10, 25],
  M = 1.6; // M: tiles per metre of the plan
const hash = s => {
  let h = 2166136261;
  for (let k = 0; k < s.length; k++) h = Math.imul(h ^ s.charCodeAt(k), 16777619);
  return h >>> 0;
};

// L: the floor; robots: its people (made from L.seats); rng: random numbers
// exit: [x, y] in metres, where people leave the floor (and come in again)
// log: called with what people do for the logs panel: { type: "move" (from one room to another) | "out" (left the
// building) | "in" (came in), rb, from, to (room names), why: "lesson" | "lesson-end" | "clear" | "absent" | "walk" }
// stairs: { n (this floor), at: [x, y] in metres (the end of the flight on this floor), go(rb) -> true if the stairs
// took the person, ... }: now and then somebody free walks to the stairs and on to the other floor (app.js walks them
// along the flight and gives them to that floor's crowd: give); a floor short of students for its lessons calls some
// from the other (call).
// Named teachers belong to a floor (base: the floor whose schedule named them) and walk to their lessons on the other
// one (stairs.fetch: that floor sends them, send), going home again after (a guest: on the floor not theirs).
// Where the floor's way out is the stairs (stairs.leave / enter: the second floor), whoever leaves the building walks
// down the flight and out of the main door, and comes back in the same way: a stand-in of theirs (ghost) walks the
// first floor, while they themselves are away from their own floor.
export function createCrowd(L, robots, rng = Math.random, exit = null, log = null, stairs = null) {
  const floor = stairs ? stairs.n : 0;
  const isGuest = rb => !!(rb.realName && rb.base && floor && rb.base !== floor);
  /** @param {number[]} range  [from, to] */
  const between = ([a, b]) => a + rng() * (b - a);
  const nameOf = id => (L.byId[id] || {}).name;
  // every place: the chairs people sat on (a teacher's one marked), the empty chairs, standing and coffee places
  const places = [
    ...L.seats.map(s => ({
      kind: s.standing ? "stand" : "desk",
      i: s.i,
      j: s.j,
      room: s.room,
      flip: s.flip,
      back: s.back,
      teacher: !!s.teacher && !s.standing,
    })),
    ...L.spots.map(s => ({ ...s, kind: s.kind === "desk" ? "desk" : "stand", coffee: s.kind === "coffee" })),
  ];
  const held = new Map(); // place -> the person sitting there or walking to it
  const sizeOf = new Map(); // room name -> how many places it has
  for (const p of places) {
    const r = (L.byId[p.room] || {}).name;
    sizeOf.set(r, (sizeOf.get(r) || 0) + 1);
  }
  let grid = null,
    lessons = new Map(); // lessons: room name -> { lesson, students: Set, teacher }
  const gridOf = () => grid || (grid = walkGridAll(L));
  // Nobody stands by a chair closer than a body and a chair take: seen from the side such a person stands "on" the
  // chair (the feet at the height of its seat). A place to stand that close to a chair (the plan's, with a chair put
  // there since) moves to the nearest clear floor of its room; whoever starts there starts at the new place.
  const chairs = L.objects.filter(o => o.piece === "chair" && !o.flat && !o.noDraw);
  const CLEAR = 1.5;
  const chairGap = (i, j) => {
    let d = Infinity;
    for (const o of chairs) d = Math.min(d, Math.hypot(o.ci - i, o.cj - j));
    return d;
  };
  for (const p of places) {
    if (p.kind !== "stand" || chairGap(p.i, p.j) >= CLEAR) continue;
    const g = gridOf();
    let best = null,
      bd = Infinity;
    for (let y = 0; y < g.nj; y++)
      for (let x = 0; x < g.ni; x++) {
        if (!g.free[y * g.ni + x] || (g.soft && g.soft[y * g.ni + x])) continue;
        const i = g.r.i0 + (x + 0.5) * CELL,
          j = g.r.j0 + (y + 0.5) * CELL,
          d = Math.hypot(i - p.i, j - p.j);
        if (d >= bd || d > 6 || chairGap(i, j) < CLEAR) continue;
        const r = roomAtPoint(L, i, j);
        if (r && nameOf(r.id) === nameOf(p.room)) {
          bd = d;
          best = [i, j, r.id];
        }
      }
    if (best) {
      p.from = [p.i, p.j];
      [p.i, p.j, p.room] = best;
    }
  }

  // everybody starts where the plan put them, at their chair, for a while (their place by the seat they were made from,
  // rb.seat: not everybody of the plan is here, floor.js, so not by their turn in the list)
  const placeOf = new Map(L.seats.map((s, k) => [s, places[k]]));
  // (a place shut in by the furniture or a wall is nobody's: whoever went there never got out, or went through the wall.
  // But a room shut whole, an item put across its door in the admin panel, keeps its places for its lessons: p.shut)
  const g0 = gridOf(),
    all = [...places],
    size = [];
  for (const v of g0.part) if (v >= 0) size[v] = (size[v] || 0) + 1;
  const main = size.indexOf(Math.max(...size.filter(Boolean))); // (the floor one can walk all over: its largest part)
  {
    const out = new Set(
        all.filter(p => {
          const c = nearestFree(g0, p.i, p.j);
          return !c || g0.part[c[1] * g0.ni + c[0]] !== main;
        }),
      ),
      open = new Set(all.filter(p => !out.has(p)).map(p => nameOf(p.room)));
    for (const p of out) p.shut = true;
    places.splice(0, places.length, ...all.filter(p => !p.shut || !open.has(nameOf(p.room))));
  }
  const shut = new Set(places.filter(p => p.shut).map(p => nameOf(p.room))); // (the rooms shut whole, by name)
  // (the floor made anew by the admin panel, the same people on it: whoever sat or stood somewhere is there still, if
  // the place is, or the floor under them; the others go on from where they are)
  const again = rb => {
    const q = rb.moving ? null : rb.place;
    if (!q) return null;
    const x = Math.floor((q.i - g0.r.i0) / CELL),
      y = Math.floor((q.j - g0.r.j0) / CELL);
    return (
      all.find(p => p.kind === q.kind && Math.hypot(p.i - q.i, p.j - q.j) < 0.05) ||
      (q.kind === "stand" && g0.free[y * g0.ni + x] ? q : null)
    );
  };
  robots.forEach((rb, k) => {
    const start = !rb.no,
      p = (start ? placeOf.get(rb.seat) : again(rb)) || null;
    if (p && p.from) {
      rb.i = p.i;
      rb.j = p.j;
      rb.room = p.room;
    }
    if (!rb.no) rb.no = k + 1; // (a number of their own, for the logs: "Студент 12")
    Object.assign(rb, {
      seat: null,
      life: null,
      moving: false,
      pose: null,
      path: null,
      pathAt: 0,
      place: p,
      sitAt: p && p.kind === "desk" ? p : null,
      wait: start ? rng() * 90 : p ? rb.wait : rng() * 2,
      start,
      trip: false,
      called: false,
      turnBack: false,
      person: rb.lessonTeacher ? rb.personWas : rb.person,
      lesson: null,
      lessonTeacher: false,
    });
    if (p && !p.front && !p.exit) held.set(p, rb);
  });

  // standing room on a room's floor, for a lesson with more people than the room has chairs: its walkable cells
  const floorOf = new Map();
  function roomFloor(room) {
    if (floorOf.has(room)) return floorOf.get(room);
    const g = gridOf(),
      ids = new Set(L.rooms.filter(r => r.name === room).map(r => r.id)),
      cells = [];
    for (let y = 0; y < g.nj; y++)
      for (let x = 0; x < g.ni; x++) {
        const at = y * g.ni + x;
        // (nobody stands on a chair, nor in a corner shut in; of a room shut whole, all its floor)
        if (!g.free[at] || !(g.part[at] === main || shut.has(room)) || (g.soft && g.soft[at])) continue;
        const i = g.r.i0 + (x + 0.5) * CELL,
          j = g.r.j0 + (y + 0.5) * CELL,
          r = roomAtPoint(L, i, j);
        if (r && ids.has(r.id)) cells.push({ kind: "stand", i, j, room: r.id, floor: true });
      }
    // (clear of the chairs, where the room has such floor: else as far from them as it has)
    const clear = [CLEAR, 1.0].map(c => cells.filter(p => chairGap(p.i, p.j) >= c)).find(l => l.length >= 6) || cells;
    floorOf.set(room, clear);
    return clear;
  }
  // The front of a class: the strip of floor before its students, across the way they look (from the chairs' own
  // ways), through the teacher's standing place if the room has one, else 1.2 m beyond the front row; at most 3 m to
  // either side of it. A lesson's teacher walks about there.
  const frontOf = new Map();
  function classFront(room) {
    if (frontOf.has(room)) return frontOf.get(room);
    const ids = new Set(L.rooms.filter(r => r.name === room).map(r => r.id));
    const desks = places.filter(p => p.kind === "desk" && !p.teacher && ids.has(p.room));
    let cells = [];
    if (desks.length) {
      let fi = 0,
        fj = 0;
      for (const p of desks) {
        const s = p.back ? -1 : 1;
        if (p.flip) fi += s;
        else fj += s;
      }
      const f = Math.abs(fi) >= Math.abs(fj) ? [Math.sign(fi) || 1, 0] : [0, Math.sign(fj) || 1],
        side = [-f[1], f[0]];
      const along = q => q.i * f[0] + q.j * f[1],
        across = q => q.i * side[0] + q.j * side[1];
      const own = L.seats.find(s => s.teacher && s.standing && ids.has(s.room));
      const at = own ? along(own) : Math.max(...desks.map(along)) + 1.2 * M;
      const mid = own ? across(own) : desks.reduce((a, p) => a + across(p), 0) / desks.length;
      const strip = w =>
        roomFloor(room).filter(c => Math.abs(along(c) - at) <= w && Math.abs(across(c) - mid) <= 3 * M);
      cells = strip(0.4 * M);
      if (cells.length < 3) cells = strip(0.8 * M);
      // (standing there they face the students: against the way those look)
      cells = cells.map(c => ({ ...c, front: true, flip: f[0] !== 0, back: f[0] + f[1] > 0 }));
    }
    frontOf.set(room, cells);
    return cells;
  }
  // the next stop of a teacher pacing in front of the class: not right where they stand
  function frontPlace(rb, room) {
    const near = [...held.keys()].filter(p => nameOf(p.room) === room),
      clear = classFront(room).filter(c => near.every(p => Math.hypot(p.i - c.i, p.j - c.j) > 0.9)),
      off = d => clear.filter(c => Math.hypot(c.i - rb.i, c.j - rb.j) > d * M),
      far = off(1.2),
      cells = far.length ? far : off(0.5); // (little of it clear: a step or two)
    return cells.length ? cells[Math.floor(rng() * cells.length)] : null;
  }
  // the classrooms (and the meeting rooms lessons are held in): a teacher goes in only for their own lesson
  const isClass = id => {
    const r = L.byId[id] || {};
    return /^(Classroom|Meeting room)/.test(r.caption || r.plan || "");
  };
  const lessonRoomOf = p => (lessons.has(nameOf(p.room)) ? nameOf(p.room) : null);
  // A teacher's own room (the room named after them, as Vardan Grigoryan's studio): theirs between lessons, nobody
  // else goes in. homes: room name -> the teacher there (set with the names, setTeachers)
  let homes = new Map();
  const homeOf = rb => {
    for (const [room, t] of homes) if (t === rb) return room;
    return null;
  };
  function release(rb) {
    if (rb.place && held.get(rb.place) === rb) held.delete(rb.place);
    rb.place = null;
    rb.sitAt = null;
  }
  // the floor's way out: the free cell nearest the exit given (anybody may stand there; it is nobody's place)
  let door;
  function exitPlace() {
    if (door !== undefined) return door;
    door = null;
    if (!exit) return door;
    const g = gridOf(),
      [ti, tj] = [exit[0] * M, exit[1] * M];
    let bd = Infinity;
    for (let y = 0; y < g.nj; y++)
      for (let x = 0; x < g.ni; x++) {
        if (!g.free[y * g.ni + x] || (g.soft && g.soft[y * g.ni + x])) continue; // (nobody stands on a chair)
        const i = g.r.i0 + (x + 0.5) * CELL,
          j = g.r.j0 + (y + 0.5) * CELL,
          d = Math.hypot(i - ti, j - tj);
        if (d < bd) {
          const r = roomAtPoint(L, i, j);
          if (r) {
            bd = d;
            door = { kind: "stand", i, j, room: r.id, exit: true };
          }
        }
      }
    return door;
  }
  // the stairs' end on this floor: the free cell nearest it (anybody may stand there, as at the exit)
  let stairsAt;
  function stairsPlace() {
    if (stairsAt !== undefined) return stairsAt;
    stairsAt = null;
    if (!stairs) return stairsAt;
    const g = gridOf(),
      [ti, tj] = [stairs.at[0] * M, stairs.at[1] * M];
    let bd = Infinity;
    for (let y = 0; y < g.nj; y++)
      for (let x = 0; x < g.ni; x++) {
        if (!g.free[y * g.ni + x] || (g.soft && g.soft[y * g.ni + x])) continue;
        const i = g.r.i0 + (x + 0.5) * CELL,
          j = g.r.j0 + (y + 0.5) * CELL,
          d = Math.hypot(i - ti, j - tj);
        if (d < bd) {
          const r = roomAtPoint(L, i, j);
          if (r) {
            bd = d;
            stairsAt = { kind: "stand", i, j, room: r.id, exit: true, stairs: true };
          }
        }
      }
    return stairsAt;
  }
  // who may go to the other floor: a student or a teacher free of lessons (a teacher with a room of their own goes only
  // when called to a lesson there, send), not one of the office's staff, not somebody leaving or away
  const mayTravel = rb => !rb.staff && !rb.worker && !rb.absent && !rb.lesson && !rb.gone && !rb.ghost && !rb.coming;
  // a person leaves this floor for good (the stairs took them) / comes to it at a point of the floor, and goes on
  // from there as anybody (hurry: called to a lesson, they set off at once)
  function take(rb) {
    release(rb);
    const k = robots.indexOf(rb);
    if (k >= 0) robots.splice(k, 1);
    for (const l of lessons.values()) {
      l.students.delete(rb);
      l.absent.delete(rb);
      if (l.teacher === rb) l.teacher = null;
    }
    Object.assign(rb, {
      moving: false,
      path: null,
      pathAt: 0,
      sitAt: null,
      pose: null,
      lesson: null,
      lessonTeacher: false,
      trip: false,
      turnBack: false,
      leaving: false,
      lessonId: null,
    });
  }
  function give(rb, i, j, hurry = false) {
    const r = roomAtPoint(L, i, j);
    Object.assign(rb, {
      i,
      j,
      room: r ? r.id : rb.room,
      place: null,
      sitAt: null,
      pose: null,
      moving: false,
      path: null,
      pathAt: 0,
      out: false,
      gone: false,
      absent: false,
      lesson: null,
      lessonTeacher: false,
      trip: false,
      called: false,
      wait: hurry ? 0 : rng() * 0.4,
      leaving: hurry,
      ord: null,
      was: null,
      fresh: true,
    });
    if (!robots.includes(rb)) robots.push(rb);
  }
  // one more person of the floor (me.js): in at its door, on from there as anybody; else at a free place already
  function join(rb, atDoor) {
    const d = exitPlace() || places[0];
    rb.no = robots.length + 1;
    give(rb, d.i, d.j);
    const p = atDoor ? null : wanderPlace(rb);
    if (p) put(rb, p);
    else if (log) log({ type: "in", rb, to: nameOf(rb.room) });
  }
  // a teacher of this floor sent to the stairs at a run: a lesson of theirs on the other floor begins (true: on the way)
  function send(rb) {
    if (rb.trip && rb.called) return true;
    const p = stairsPlace();
    if (!p || !mayTravel(rb)) return false;
    if (!go(rb, p, RUSH, "lesson")) return false;
    rb.trip = true;
    rb.called = true;
    return true;
  }
  // up to n free students sent to the stairs at a run (the other floor's lessons want them); how many went
  function call(n) {
    const p = stairsPlace();
    let sent = 0;
    if (!p) return 0;
    for (const rb of robots) {
      if (sent >= n) break;
      if (rb.teacher || rb.me || rb.trip || !mayTravel(rb)) continue;
      if (go(rb, p, RUSH, "lesson")) {
        rb.trip = true;
        rb.called = true;
        sent++;
      }
    }
    return sent;
  }
  // send a person to a place; false if there is no way there
  function go(rb, p, speed = 1, why = "walk") {
    const path = findPath(gridOf(), [rb.i, rb.j], [p.i, p.j]);
    if (!path) return false;
    release(rb);
    rb.trip = false;
    rb.why = why;
    rb.place = p;
    if (!p.front && !p.exit) held.set(p, rb);
    rb.speed = SPEED * speed;
    rb.path = [...path, [p.i, p.j]];
    rb.pathAt = 0;
    rb.moving = true;
    rb.pose = null;
    return true;
  }
  // a free place for a person to wander to: anywhere but a room with a lesson on, a near one about half the time
  // (a teacher's desk is only for the teacher at a lesson; a teacher keeps out of the classrooms between lessons)
  function wanderPlace(rb) {
    if (rb.worker) return workerPlace(rb);
    // (a teacher with a room of their own stays in it, from place to place there)
    const home = homeOf(rb);
    if (home) {
      const own = places.filter(
        p => nameOf(p.room) === home && !lessonRoomOf(p) && (!held.has(p) || held.get(p) === rb) && p !== rb.place,
      );
      if (own.length) return own[Math.floor(rng() * own.length)];
    }
    const free = places.filter(
      p =>
        !held.has(p) &&
        !p.teacher &&
        !p.shut &&
        !lessonRoomOf(p) &&
        !(rb.teacher && isClass(p.room)) &&
        !(homes.has(nameOf(p.room)) && homes.get(nameOf(p.room)) !== rb),
    );
    if (!free.length) return null;
    const sit = rng() < 0.8,
      pool = free.filter(p => (p.kind === "desk") === sit);
    const list = pool.length ? pool : free;
    // Of a handful of free places picked at random, the one in the emptiest room (people with a place there, to how
    // many places it has), a near one rather than a far one, and not one right beside somebody standing: the people
    // spread over the rooms by how much room each has, instead of gathering in the hall they all pass through.
    const full = new Map();
    for (const p of held.keys()) {
      const r = nameOf(p.room);
      full.set(r, (full.get(r) || 0) + 1);
    }
    let best = null,
      bs = Infinity;
    for (let k = 0; k < 8; k++) {
      const p = list[Math.floor(rng() * list.length)],
        r = nameOf(p.room);
      let s = (full.get(r) || 0) / (sizeOf.get(r) || 1) + Math.hypot(p.i - rb.i, p.j - rb.j) / 160 + rng() * 0.08;
      if (p.kind !== "desk")
        for (const q of held.keys())
          if (q.kind !== "desk" && q.room === p.room && Math.hypot(q.i - p.i, q.j - p.j) < 1.4 * M) {
            s += 0.5;
            break;
          }
      if (s < bs) {
        bs = s;
        best = p;
      }
    }
    return best;
  }
  // A worker's next stop (the cleaner, the repairman, the robot about the floor): a spot of open floor in any room
  // without a lesson on, the rooms by how much floor they have, a near one rather than a far one, nobody's place
  function workerPlace(rb) {
    const rooms = [...new Set(L.rooms.filter(r => r.name && !r.hole).map(r => r.name))].filter(
      n => !lessons.has(n) && !shut.has(n),
    );
    let best = null,
      bs = Infinity;
    for (let k = 0; k < 6 && rooms.length; k++) {
      const cells = roomFloor(rooms[Math.floor(rng() * rooms.length)]);
      if (!cells.length) continue;
      const c = cells[Math.floor(rng() * cells.length)];
      if (c === rb.place || [...held.keys()].some(p => Math.hypot(p.i - c.i, p.j - c.j) < 0.9)) continue;
      const s = Math.hypot(c.i - rb.i, c.j - rb.j) / 160 + rng() * 0.3;
      if (s < bs) {
        bs = s;
        best = c;
      }
    }
    return best;
  }
  // (standing somewhere, not at a lesson: a cup of coffee in hand now and then, always at a coffee point or in a kitchen)
  const cupAt = (rb, p) =>
    !!p &&
    !rb.worker &&
    !rb.lesson &&
    p.kind !== "desk" &&
    (p.coffee || /kitchen/i.test(nameOf(p.room) || "") || rng() < CUP);
  // the place a lesson's person goes to in its room (the teacher: the teacher's desk if the room has one)
  function lessonPlace(rb, room) {
    const free = places.filter(p => nameOf(p.room) === room && (!held.has(p) || held.get(p) === rb)),
      near = [...held.keys()].filter(p => nameOf(p.room) === room && held.get(p) !== rb),
      apart = (from, p) => from.every(q => Math.hypot(q.i - p.i, q.j - p.j) > 0.9);
    if (rb.lessonTeacher) {
      const own = free.filter(p => p.teacher);
      if (own.length && (rng() < 0.35 || !classFront(room).length)) return own[0];
      const front = frontPlace(rb, room);
      if (front) return front;
      if (own.length) return own[0];
      if (rb.place && nameOf(rb.place.room) === room) return rb.place;
      const stand = free.filter(p => p.kind === "stand" && apart(near, p));
      if (stand.length) return stand[Math.floor(rng() * stand.length)];
    } else {
      const desks = free.filter(p => p.kind === "desk" && !p.teacher);
      if (desks.length) return desks[Math.floor(rng() * desks.length)];
    }
    // no chair left: stands on the room's floor, away from the others there, and from their teacher, whose place is not
    // held; out of the strip in front of the class too, where the teacher walks about, while there is other floor
    const t = (lessons.get(room) || {}).teacher;
    if (t && t !== rb && t.place) near.push(t.place);
    const clear = roomFloor(room).filter(c => apart(near, c)),
      front = rb.lessonTeacher ? [] : classFront(room),
      open = clear.filter(c => apart(front, c));
    if (open.length) return open[Math.floor(rng() * open.length)];
    // (none left: as far from it as there is)
    const far = c => Math.min(...front.map(q => Math.hypot(q.i - c.i, q.j - c.j)));
    return clear.sort((a, b) => far(b) - far(a))[0] || null;
  }

  // the lessons on now: Map(room name -> lesson). Each gets its people; those of a lesson that ended are free again.
  // Put everybody where the lessons on now want them, at once (a floor just shown, the page just opened, a moment
  // picked): every lesson's people at their places in its room, nobody else in a room with a lesson on.
  function put(rb, p) {
    release(rb);
    rb.place = p;
    if (!p.front && !p.exit) held.set(p, rb);
    rb.i = p.i;
    rb.j = p.j;
    rb.room = p.room;
    rb.out = false;
    rb.gone = false;
    rb.moving = false;
    rb.path = null;
    rb.pathAt = 0;
    rb.turnBack = false;
    rb.sitAt = p.kind === "desk" ? p : null;
    rb.pose = rb.sitAt ? "desk" : null;
    rb.wait = rb.lesson ? (rb.lessonTeacher ? between(PAUSE) : 2) : between(rb.worker ? WORK : rb.sitAt ? SIT : STAND);
    rb.cup = cupAt(rb, p);
  }
  function settle() {
    const roomHere = rb => {
      const r = roomAtPoint(L, rb.i, rb.j);
      return r && lessons.has(r.name) ? r.name : null;
    };
    for (const rb of robots) {
      if (rb.lesson || rb.ghost) continue;
      if ((rb.place && lessonRoomOf(rb.place)) || roomHere(rb)) {
        release(rb);
        const p = wanderPlace(rb);
        if (p) put(rb, p);
      }
    }
    const out = exitPlace();
    for (const l of lessons.values())
      for (const rb of l.absent)
        if (out) {
          put(rb, out);
          rb.gone = true;
          rb.out = true;
        }
    for (const [room, l] of lessons)
      for (const rb of [l.teacher, ...l.students]) {
        if (!rb) continue;
        if (rb.place && nameOf(rb.place.room) === room && !rb.moving) {
          rb.turnBack = false;
          continue;
        }
        const p = lessonPlace(rb, room);
        if (p) put(rb, p);
      }
  }

  function setLessons(live, now = false) {
    const next = new Map(),
      busy = new Set();
    const students = robots.filter(rb => !rb.teacher && !rb.staff && !rb.worker && !rb.me && !rb.ghost),
      teachers = robots.filter(rb => rb.teacher && !rb.ghost);
    // (who is at a lesson stays at it while it is on, whoever comes to the floor meanwhile)
    const idOf = room => `${room}|${live.get(room).group}|${live.get(room).from}`,
      on = new Set([...live.keys()].map(idOf));
    const pick = (list, key, n, room) => {
      const id = idOf(room);
      return list
        .filter(rb => !busy.has(rb) && (!on.has(rb.lessonId) || rb.lessonId === id))
        .sort(
          (a, b) =>
            +(b.lessonId === id) - +(a.lessonId === id) ||
            (a.lessonId === id ? +!!a.absent - +!!b.absent : 0) || // (who came before who is marked absent)
            hash(key + a.id) - hash(key + b.id),
        )
        .slice(0, n);
    };
    for (const [room, lesson] of live) {
      // the teacher: the one of this floor with the lesson's teacher's name, else one picked by it (who takes the name
      // for the lesson)
      const name = clean(lesson.teacher);
      let own = name && teachers.find(rb => rb.realName === name && !busy.has(rb));
      // (on the other floor: called here, the lesson waiting for them; with the lessons put in place at once, here at once)
      let called = false;
      if (!own && name && stairs && stairs.fetch) {
        const r = stairs.fetch(name, now);
        if (r === true) called = true;
        else if (r) own = r;
      }
      const teacher = called
        ? null
        : own ||
          pick(
            teachers.filter(rb => !rb.realName),
            lesson.teacher || room,
            1,
            room,
          )[0] ||
          pick(teachers, lesson.teacher || room, 1, room)[0] ||
          pick(students, `t:${lesson.teacher}`, 1, room)[0] ||
          null;
      if (teacher) busy.add(teacher);
      // the group: as many as it has (else ten), the first `present` of them here, the rest absent
      const size = Number.isFinite(lesson.expected) ? lesson.expected : STUDENTS;
      const group = pick(students, lesson.group || room, size, room),
        here = Number.isFinite(lesson.present) ? Math.min(lesson.present, group.length) : group.length;
      for (const rb of group) busy.add(rb);
      next.set(room, { lesson, students: new Set(group.slice(0, here)), absent: new Set(group.slice(here)), teacher });
    }
    for (const rb of robots) {
      if (rb.ghost) continue;
      // (absent from a lesson: on the way out, or gone; back again: walks in from the exit)
      const off = [...next.values()].some(l => l.absent.has(rb));
      if (off !== !!rb.absent) {
        rb.absent = off;
        rb.wait = Math.min(rb.wait, rng() * 1.5);
        if (off && rb.moving) rb.turnBack = true;
      }
      const to = [...next].find(([, l]) => l.teacher === rb || l.students.has(rb));
      const of = to || [...next].find(([, l]) => l.absent.has(rb));
      rb.lessonId = of ? idOf(of[0]) : null;
      const room = to ? to[0] : null;
      if (rb.lesson === room) continue;
      // a lesson begins or ends for this person: they move on at once
      // (a lesson over: its people hurry out of the room too)
      rb.leaving = !room && !!rb.lesson;
      rb.lesson = room;
      rb.wait = room ? rng() * 0.5 : rng() * 2;
      if (room && rb.moving) rb.turnBack = true; // on the way somewhere else: turns to the lesson at once
      if (rb.lessonTeacher) {
        rb.person = rb.personWas;
        rb.lessonTeacher = false;
      }
      if (room && to[1].teacher === rb) {
        rb.personWas = rb.person;
        rb.person = clean(to[1].lesson.teacher) || rb.person;
        rb.lessonTeacher = true;
      }
    }
    lessons = next;
    if (now) {
      settle();
      return;
    }
    for (const rb of robots)
      if (!rb.lesson && !rb.moving && rb.place && lessonRoomOf(rb.place)) rb.wait = Math.min(rb.wait, rng() * 3);
  }

  // Each step only a few people set off (finding a way costs); whoever cannot go now (no free place, no way) tries
  // again a moment later instead of holding the others up, and the turn goes round so nobody waits for good.
  let turn = 0,
    clock = 0;
  function step(dt) {
    clock += dt;
    let starts = STARTS_PER_STEP;
    const n = robots.length;
    turn = (turn + 1) % Math.max(1, n);
    for (let k = 0; k < n; k++) {
      const rb = robots[(turn + k) % n];
      if (!rb) continue; // (somebody took the stairs this step: the list is one shorter)
      if (rb.gone) {
        // gone (absent): stays away while marked so; then comes in at the exit and goes on from there (where the way
        // out is the stairs: in at the main door of the first floor and up the flight, coming: on the way)
        if (rb.absent || rb.coming) continue;
        if (stairs && stairs.enter) {
          const e = stairs.enter(rb);
          if (e !== false) {
            if (e) rb.coming = true;
            continue;
          }
        }
        rb.gone = false;
        rb.out = false;
        rb.wait = 0;
        if (log) log({ type: "in", rb, to: nameOf(rb.room) });
      }
      if (rb.moving && !(rb.turnBack && starts > 0)) {
        walk(rb, dt);
        continue;
      }
      if (rb.turnBack) {
        rb.turnBack = false;
        rb.wait = 0;
      }
      // (a worker, nobody's chair theirs: from the first moment at a spot of open floor somewhere)
      if (rb.worker && !rb.place && rb.start) {
        const p = workerPlace(rb);
        if (p) put(rb, p);
        continue;
      }
      // one who is always in one place (a resident, setStaff: sitting or standing there; post: that place, not the
      // plan's own `stay` of a seat): there for good; given that
      // place as the page opens, they are there from the start, later they walk to it
      if (rb.post && !rb.absent && !rb.lesson && !rb.ghost) {
        if (rb.place === rb.post) {
          if (rb.post.kind === "stand") {
            rb.flip = rb.post.flip;
            rb.back = rb.post.back;
          }
          continue;
        }
        if (clock < 3 && rb.start) {
          seatAt(rb, rb.post);
          continue;
        }
        rb.wait -= dt;
        if (rb.wait > 0 || starts <= 0) continue;
        starts--;
        if (!go(rb, rb.post, 1, "walk")) rb.wait = 2;
        continue;
      }
      // a stand-in coming back in: up the stairs at a run (no way there: it is done, and the one it stands for comes in
      // at the stairs' end of their floor)
      if (rb.ghost && !rb.absent) {
        const p = stairsPlace();
        if (p && go(rb, p, RUSH, "absent")) {
          rb.trip = true;
          continue;
        }
        take(rb);
        if (stairs && stairs.lost) stairs.lost(rb);
        continue;
      }
      // a teacher in a classroom with no lesson of theirs there goes out soon (hurrying)
      if (!rb.lesson && rb.teacher && rb.place && isClass(rb.place.room) && rb.wait > 1) {
        rb.wait = 0.3 + rng();
        rb.leaving = true;
      }
      rb.wait -= dt;
      if (rb.wait > 0 || starts <= 0) continue;
      let p,
        speed = 1,
        why = "walk";
      if (rb.absent) {
        // absent: out of the building, hurrying
        p = exitPlace();
        if (!p) {
          rb.gone = true;
          rb.out = true;
          continue;
        }
        if (rb.place === p && !rb.moving) {
          rb.gone = true;
          rb.out = true;
          if (log) log({ type: "out", rb, from: nameOf(rb.room) });
          continue;
        }
        speed = RUSH;
        why = "absent";
      } else if (rb.lesson) {
        rb.fresh = false;
        const there = rb.place && nameOf(rb.place.room) === rb.lesson;
        if (rb.lessonTeacher && there) {
          // the teacher at the lesson: on to another spot in front of the class, now and then a while at their desk
          const own = places.find(
            q => q.teacher && nameOf(q.room) === rb.lesson && (!held.has(q) || held.get(q) === rb),
          );
          p = own && !rb.sitAt && rng() < 0.2 ? own : frontPlace(rb, rb.lesson);
          if (!p) {
            rb.wait = 5;
            continue;
          }
          speed = PACE;
        } else {
          // a lesson's person not yet there hurries to its room and stays there
          if (there) {
            rb.wait = 2;
            continue;
          }
          p = lessonPlace(rb, rb.lesson);
          if (p === rb.place) {
            rb.wait = 2;
            continue;
          }
          speed = RUSH;
          why = "lesson";
        }
      } else {
        // anybody else: out of a room with a lesson on at once (hurrying), otherwise when they have sat or stood long enough
        if (rb.leaving || (rb.place && lessonRoomOf(rb.place))) {
          speed = RUSH;
          why = rb.leaving ? "lesson-end" : "clear";
        }
        rb.leaving = false;
        // (now and then to the other floor, by the stairs; a teacher of the other floor home again: after their lesson
        // here, or after a while here, not as soon as they came)
        const home = isGuest(rb) && !rb.fresh;
        rb.fresh = false;
        const trip =
          stairs && mayTravel(rb) && (home || (!homeOf(rb) && !isGuest(rb) && rng() < TRIP && stairs.may(rb)))
            ? stairsPlace()
            : null;
        p = trip || wanderPlace(rb);
        if (trip) {
          starts--;
          if (go(rb, p, speed, why)) rb.trip = true;
          else rb.wait = 1 + rng() * 2;
          continue;
        }
      }
      starts--;
      if (!p || !go(rb, p, speed, why)) rb.wait = 1 + rng() * 2;
    }
  }
  function walk(rb, dt) {
    let left = (rb.speed || SPEED) * dt;
    while (left > 0 && rb.pathAt < rb.path.length) {
      const [ti, tj] = rb.path[rb.pathAt],
        di = ti - rb.i,
        dj = tj - rb.j,
        d = Math.hypot(di, dj);
      if (d <= left) {
        rb.i = ti;
        rb.j = tj;
        rb.pathAt++;
        left -= d;
        continue;
      }
      rb.i += (di / d) * left;
      rb.j += (dj / d) * left;
      left = 0;
    }
    const r = roomAtPoint(L, rb.i, rb.j);
    if (r) {
      if (log && !rb.worker && r.id !== rb.room && r.name !== nameOf(rb.room))
        log({ type: "move", rb, from: nameOf(rb.room), to: r.name, why: rb.why || "walk" });
      rb.room = r.id;
      rb.out = false;
    }
    if (rb.pathAt < rb.path.length) return;
    // arrived: sits at a chair, stands at any other place (at the exit, absent: gone)
    rb.moving = false;
    rb.path = null;
    const p = rb.place;
    if (p && p.exit && rb.absent) {
      if (log) log({ type: "out", rb, from: nameOf(rb.room) });
      if (rb.ghost) {
        take(rb);
        return;
      } // (a stand-in out of the door: done)
      rb.gone = true;
      rb.out = true;
      rb.sitAt = null;
      rb.pose = null;
      if (stairs && stairs.leave) stairs.leave(rb); // (the way out the stairs: down them, and out below)
      return;
    }
    // at the stairs, on the way to the other floor: the stairs take them from here (unless a lesson called meanwhile)
    if (p && p.stairs && rb.trip) {
      const hurry = !!rb.called,
        from = nameOf(rb.room);
      rb.trip = false;
      if ((rb.ghost || mayTravel(rb)) && stairs.go(rb, hurry, from)) return;
    }
    rb.sitAt = p && p.kind === "desk" ? p : null;
    rb.pose = rb.sitAt ? "desk" : null;
    rb.wait = between(rb.worker ? WORK : rb.sitAt ? SIT : STAND);
    rb.cup = cupAt(rb, p);
    if (rb.lessonTeacher && rb.lesson && p && nameOf(p.room) === rb.lesson)
      rb.wait = between(rb.sitAt ? AT_DESK : PAUSE);
    if (!rb.lesson && p && lessonRoomOf(p)) rb.wait = rng() * 2; // came in just as a lesson began there: goes out
  }
  // The teachers' own names (the schedule's teachers of this floor, the busiest first, as many as it has teachers): each
  // teacher keeps one for good, shown over their head; own: room name -> teacher's name, the room theirs.
  function setTeachers(names, own = new Map()) {
    // (a teacher of the other floor here is not this floor's; one of this floor's over there keeps their name)
    const teachers = robots.filter(rb => rb.teacher && !rb.ghost && !isGuest(rb));
    const want = names.map(clean).filter(Boolean);
    // (who already has a name still wanted keeps it; the others in a stable order get the rest)
    const kept = new Set(teachers.filter(rb => rb.realName && want.includes(rb.realName)).map(rb => rb.realName));
    if (stairs && stairs.abroad)
      for (const rb of stairs.abroad()) if (want.includes(rb.realName)) kept.add(rb.realName);
    for (const rb of teachers) rb.base = floor;
    const left = want.filter(n => !kept.has(n));
    for (const rb of [...teachers].sort((a, b) => hash(String(a.id)) - hash(String(b.id)))) {
      if (rb.realName && kept.has(rb.realName)) continue;
      rb.realName = left.shift() || null;
      if (!rb.lessonTeacher) rb.person = rb.realName || rb.person;
      else rb.personWas = rb.realName || rb.personWas;
    }
    homes = new Map();
    for (const [room, n] of own) {
      const rb = teachers.find(t => t.realName === clean(n));
      if (rb) homes.set(room, rb);
    }
  }
  // The office's staff of this floor (backend /api/office: { id, name, roleLabel }): each takes one of the floor's
  // people (not a teacher) for good, by their id, and is shown by name and role; those no longer listed are plain
  // people again.
  function seatAt(rb, p) {
    release(rb);
    const r = roomAtPoint(L, p.i, p.j);
    const sit = p.kind === "desk";
    Object.assign(rb, {
      i: p.i,
      j: p.j,
      room: r ? r.id : rb.room,
      place: p,
      sitAt: sit ? p : null,
      pose: sit ? "desk" : null,
      moving: false,
      path: null,
      pathAt: 0,
      trip: false,
      was: null,
    });
    if (!sit) {
      rb.flip = p.flip;
      rb.back = p.back;
    }
    held.set(p, rb);
  }
  // A resident's place (stay: { i, j, flip, back, stand }, sitting or standing there for good): one place per resident,
  // kept by them.
  const stays = new Map();
  const stayPlace = (id, s) => {
    if (!s) return null;
    let p = stays.get(id);
    if (!p || p.i !== s.i || p.j !== s.j) {
      const r = roomAtPoint(L, s.i, s.j);
      stays.set(
        id,
        (p = {
          kind: s.stand ? "stand" : "desk",
          i: s.i,
          j: s.j,
          flip: s.flip,
          back: s.back,
          room: r ? r.id : null,
          stay: true,
        }),
      );
    }
    return p;
  };
  function setStaff(list) {
    const want = new Map(list.map(p => [String(p.id), p]));
    for (const rb of robots)
      if (rb.staff && !want.has(rb.staff.id)) {
        rb.person = rb.staffWas;
        rb.staff = null;
        rb.post = null;
      }
    const taken = new Set(robots.filter(rb => rb.staff).map(rb => rb.staff.id));
    const free = () =>
      robots.filter(rb => !rb.teacher && !rb.staff && !rb.worker && !rb.me && !rb.lesson && !rb.absent && !rb.ghost);
    for (const [id, p] of want) {
      const own = robots.find(rb => rb.staff && rb.staff.id === id);
      const stay = stayPlace(id, p.stay);
      if (own) {
        own.staff = { id, name: p.name, role: p.roleLabel || p.role || "" };
        own.person = p.name;
        own.post = stay;
        continue;
      }
      if (taken.has(id)) continue;
      // (a resident: the one nearest their place, so the walk there is short)
      const near = rb => (stay ? Math.hypot(rb.i - stay.i, rb.j - stay.j) : 0);
      const rb = free().sort((a, b) => near(a) - near(b) || hash(id + a.id) - hash(id + b.id))[0];
      if (!rb) break;
      rb.staffWas = rb.person;
      rb.staff = { id, name: p.name, role: p.roleLabel || p.role || "" };
      rb.person = p.name;
      rb.post = stay;
      if (stay && held.has(stay) && held.get(stay) !== rb) {
        const o = held.get(stay);
        release(o);
        o.wait = 0;
      }
      if (stay) rb.wait = 0;
    }
  }
  return {
    step,
    setLessons,
    setTeachers,
    setStaff,
    lessons: () => lessons,
    take,
    give,
    join,
    call,
    send,
    door: () => exitPlace(),
    // (how many students the lessons on now are short of, and how many free ones the floor has)
    short: () => {
      let n = 0;
      for (const l of lessons.values()) {
        const want = Number.isFinite(l.lesson.expected) ? l.lesson.expected : STUDENTS;
        n += Math.max(0, want - l.students.size - l.absent.size);
      }
      return n;
    },
    spare: () => robots.filter(rb => !rb.teacher && !rb.me && !rb.trip && mayTravel(rb)).length,
  };
}
// a name as the schedule has it, its spaces tidied (some are written with a space at the end)
const clean = s => (s ? String(s).split(/\s+/).filter(Boolean).join(" ") : "");
