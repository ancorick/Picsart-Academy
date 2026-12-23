// @ts-nocheck
// The stairs between v2's two floors, walked (app.js draws them; crowd.js sends people to them and takes them back).
// worlds: floor -> { robots, crowd, live, L }; M: tiles per metre; FLIGHT: the flight (app.js); logEvent(floor, e).
export function createFlights({ worlds, M, FLIGHT, logEvent }) {
  // The flight is one thing on both floors (flightOf: in the first floor's plan against Ada Lovelace's east wall, x
  // 16.475..17.575 m, its top at y 12.25 m, FLIGHT.run long, FLIGHT.rise high; the second floor's landing is its top).
  // Somebody going to the other floor walks to the flight's end on their floor (crowd.js: a trip), there leaves that
  // floor's people and walks the flight, step by step, as one of the first floor's sights (the first floor draws them
  // on its flight; seen from the second floor they show down the opening, with the first floor's part), and at the
  // other end joins that floor's people. Nobody is on two floors, and nobody appears from nowhere. A floor whose lessons
  // are short of students calls some from the other floor: those run.
  // (ends: where the way begins and ends, 0 the foot of the flight .. 1 its top: it goes on level a little past both, to
  // where the floors' people stand when they come to the stairs, so nobody jumps on to the flight or off it)
  const STAIR = {
    i: (16.475 + 0.55) * M,
    top: 12.25 * M,
    bottom: (12.25 + FLIGHT.run) * M,
    rise: FLIGHT.rise * M,
    ends: [-0.16, 1.066],
  };
  const STAIR_ENDS = {
    1: [16.475 + 0.55, 12.25 + FLIGHT.run * (1 - STAIR.ends[0])],
    2: [(FLIGHT.x0 + FLIGHT.x1) / 2, FLIGHT.top + FLIGHT.run * (1 - STAIR.ends[1])],
  };
  const flyers = []; // { rb, s (0 foot .. 1 top), dir (1 up, -1 down), speed (of the way per second), hurry }
  let peopleAt = null; // floor -> how many people it began with (the trips keep near it)
  // A stand-in of somebody of the second floor leaving the building or coming back (the second floor's way out is the
  // stairs: they walk down them and out of the main door, or in at the door and up): it looks as they do and walks the
  // first floor and the flight for them, while they are away from their own floor; at the top they take over again.
  const standIn = (rb, absent) => ({
    ...rb,
    id: `${rb.id}~`,
    ghost: true,
    ghostOf: rb,
    absent,
    gone: false,
    out: false,
    coming: false,
    place: null,
    sitAt: null,
    pose: null,
    onFlight: false,
    z: 0,
    trip: false,
    called: false,
    lesson: null,
    lessonTeacher: false,
    staff: null,
    path: null,
    moving: false,
    hit: null,
    walk3d: null,
    was: null,
    ord: null,
  });
  const onStairs = (rb, n, hurry) => {
    const dir = n === 1 ? 1 : -1,
      len = Math.hypot(STAIR.bottom - STAIR.top, STAIR.rise);
    flyers.push({ rb, s: STAIR.ends[n === 1 ? 0 : 1], dir, speed: (1.3 * (hurry ? 2.2 : 0.85)) / len, hurry });
    Object.assign(rb, { moving: true, onFlight: true, sitAt: null, scoot: null, out: false, ord: null, was: null });
  };
  function stairsOf(n) {
    return {
      n,
      at: STAIR_ENDS[n],
      // a named teacher of the other floor whose lesson here begins: sent here (true: on the way; now: here at once,
      // the person given back; false: not there, or busy with a lesson of their own there)
      fetch(name, now) {
        const a = worlds.get(n),
          b = worlds.get(3 - n);
        if (!a || !b) return false;
        if (flyers.some(f => f.rb.realName === name && !f.rb.ghost && (f.dir > 0 ? 2 : 1) === n)) return true;
        const rb = b.robots.find(r => r.teacher && !r.ghost && r.realName === name);
        if (!rb || rb.lesson || rb.lessonTeacher || rb.gone) return false;
        if (!now) return b.crowd.send(rb);
        b.crowd.take(rb);
        const [x, y] = STAIR_ENDS[n];
        a.crowd.give(rb, x * M, y * M);
        return rb;
      },
      // this floor's named teachers on the other floor or on the way there
      abroad() {
        const b = worlds.get(3 - n);
        return [...(b ? b.robots : []), ...flyers.map(f => f.rb)].filter(r => r.realName && r.base === n && !r.ghost);
      },
      // (a trip only while the floors stay about as full as they began, and the flight is not crowded)
      may() {
        const a = worlds.get(n),
          b = worlds.get(3 - n);
        if (!a || !b || flyers.length >= 3) return false;
        if (!peopleAt) peopleAt = { 1: worlds.get(1).robots.length, 2: worlds.get(2).robots.length };
        const going = flyers.filter(f => (f.dir > 0 ? 1 : 2) === n).length;
        return a.robots.length - going > peopleAt[n] - 5;
      },
      go(rb, hurry, from) {
        const a = worlds.get(n),
          b = worlds.get(3 - n);
        if (!a || !b || !worlds.get(1)) return false;
        a.crowd.take(rb);
        onStairs(rb, n, hurry || !!rb.ghost);
        logEvent(n, {
          type: "move",
          rb,
          from: from || `${n} этаж`,
          to: `лестница, на ${3 - n} этаж`,
          why: rb.ghost ? "absent" : hurry ? "lesson" : "walk",
        });
        return true;
      },
      // (the second floor: its way out is the stairs) somebody gone out at the stairs' top: down the flight, their
      // stand-in on to the main door; somebody back: their stand-in in at the main door and up (true: on the way; null:
      // not yet, the one going out still on the way; false: no first floor)
      ...(n === 2
        ? {
            leave(rb) {
              onStairs(standIn(rb, true), 2, true);
            },
            enter(rb) {
              const w1 = worlds.get(1);
              if (!w1) return false;
              if (flyers.some(f => f.rb.ghostOf === rb)) return null;
              const g = w1.robots.find(r => r.ghostOf === rb);
              if (g) {
                g.absent = false;
                g.turnBack = true;
                return true;
              }
              const d = w1.crowd.door();
              if (!d) return false;
              const s = standIn(rb, false);
              w1.crowd.give(s, d.i, d.j, true);
              logEvent(1, { type: "in", rb: s, to: (w1.L.byId[s.room] || {}).name });
              return true;
            },
            lost(g) {
              const rb = g.ghostOf,
                [x, y] = STAIR_ENDS[2];
              rb.coming = false;
              worlds.get(2).crowd.give(rb, x * M, y * M);
            },
          }
        : {}),
    };
  }
  // where a person on the flight is, in the first floor's plan (upper: in the second floor's, a storey under its floor
  // at the foot)
  function flightPoint(f, upper = false) {
    const rb = f.rb,
      up = Math.max(0, Math.min(1, f.s)); // (level before the foot and past the top)
    if (upper) {
      rb.i = ((FLIGHT.x0 + FLIGHT.x1) / 2) * M;
      rb.j = (FLIGHT.top + FLIGHT.run * (1 - f.s)) * M;
      rb.z = -STAIR.rise * (1 - up);
      return;
    }
    rb.i = STAIR.i;
    rb.j = STAIR.bottom + (STAIR.top - STAIR.bottom) * f.s;
    rb.z = STAIR.rise * up;
  }
  // Seen from the second floor: the lower half of the flight is the first floor's part's (drawn under the second floor,
  // behind its railings and its floor's edge); from half way up a person's head is over the second floor's floor, so
  // from there they are drawn with the second floor's people (drawn with the part below, the second floor's floor and
  // walls lay over them).
  const FLIGHT_UPPER = 0.5;
  function flightSteps(dt) {
    for (let k = flyers.length - 1; k >= 0; k--) {
      const f = flyers[k],
        [foot, top] = STAIR.ends;
      f.s += f.dir * f.speed * dt;
      if (f.s > foot && f.s < top) {
        flightPoint(f);
        continue;
      }
      // off the flight: one of the floor's people from here
      flyers.splice(k, 1);
      const n = f.dir > 0 ? 2 : 1,
        w = worlds.get(n),
        rb = f.rb,
        [x, y] = STAIR_ENDS[n];
      rb.onFlight = false;
      rb.z = 0;
      if (!w) continue;
      // (a stand-in: up, the one it stood for takes over at the top; down, it walks on to the main door)
      if (rb.ghost) {
        if (f.dir > 0) {
          const real = rb.ghostOf;
          real.coming = false;
          real.z = 0;
          w.crowd.give(real, x * M, y * M);
        } else {
          w.crowd.give(rb, x * M, y * M, true);
          rb.absent = true;
        }
        continue;
      }
      w.crowd.give(rb, x * M, y * M, f.hurry);
      if (f.hurry && w.live) w.crowd.setLessons(w.live); // (called to a lesson: its group takes them in)
    }
    // a floor whose lessons are short of students calls some from the other floor (every few seconds, a few at a time)
    callClock -= dt;
    if (callClock > 0 || worlds.size < 2) return;
    callClock = 4;
    for (const n of [1, 2]) {
      const a = worlds.get(n),
        b = worlds.get(3 - n),
        onWay =
          flyers.filter(f => f.hurry && (f.dir > 0 ? 2 : 1) === n).length +
          b.robots.filter(rb => rb.called && rb.trip && !rb.teacher).length;
      const want = Math.min(4, a.crowd.short() - a.crowd.spare() - onWay);
      if (want > 0) b.crowd.call(want);
    }
  }
  let callClock = 6;
  return { STAIR, STAIR_ENDS, flyers, stairsOf, flightPoint, FLIGHT_UPPER, flightSteps };
}
