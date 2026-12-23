// Input: the buttons at the bottom, the keys, the pointer (drag to pan, pinch and wheel to zoom, a click on a person
// or a room) and the tip that shows what is under the pointer. app.js's state: state.js.
import { app } from "./state.js";
import { edHook, adminOpen, editEvent, selId } from "./admin.js";
import { NARROW, panelOpen, shutPanels } from "./timebox.js";
import { tapBeside } from "./sheet.js";
import { tapHop } from "./taphop.js";
import { FOCUS, focusedRoom, focusedPerson, followPerson, unfocus } from "./focus.js";
import { goRoom, trackPerson } from "./names.js";
import { BOTH, bothOn, bothHover, floorAt, enterBoth, leaveBoth, toggleBoth } from "./both.js";
import { FEATURES } from "./features.js";

const KEYS = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
  KeyA: "left",
  KeyD: "right",
  KeyW: "up",
  KeyS: "down",
};

// drag to pan (it glides on when let go), two fingers to pinch, the wheel to zoom round the pointer
const ptrs = new Map();
let drag = null,
  pinch = null;
let up;
// (the admin panel open with an item chosen as the map was pressed: a tap beside it on a phone lets the item go, the
// panel stays, as with Escape)
let hadSel = false;
// A phone's fingers (FEATURES.twist). Two fingers turned: the building turns with them, round the point between them,
// once they have turned by TURN_AT (by TURN_AT_ZOOM if they have gone apart or together a good deal first: that is a
// pinch, and a pinch always turns the fingers a little); let go, the turn goes on to the nearest quarter (camera.js).
// A tap, then a second one held and dragged: a zoom with one finger, round the place tapped, down closer, up further.
const TWIST = FEATURES.twist,
  TURN_AT = 0.2,
  TURN_AT_ZOOM = 0.45,
  // (the turn of the fingers to the camera's own: turned clockwise on the screen, the building goes clockwise)
  TURN_SIGN = 1;
const wrap = a => a - Math.round(a / (2 * Math.PI)) * 2 * Math.PI;
const buzz = ms => {
  try {
    navigator.vibrate?.(ms); // (a phone that can; an iPhone cannot, and says nothing)
  } catch {
    /* not allowed here */
  }
};
let lastTap = null, // the last tap of a finger: { t, x, y }
  oneZoom = null, // the second tap held: { y, z, sx, sy }
  oneZoomAt = 0; // … and when it last zoomed: the double tap's own zoom is then not made over it
let pull = 0, // the wheel turned out at the furthest zoom, so far (both.js)
  pullAt = 0,
  hush = 0;

// the hint by the pointer, kept on the screen (over the pointer near the bottom, where the buttons are)
function placeTip(sx, sy) {
  app.tip.hidden = false;
  const w = app.tip.offsetWidth,
    h = app.tip.offsetHeight;
  app.tip.style.left = `${Math.max(4, Math.min(sx + 14, app.W - w - 6))}px`;
  app.tip.style.top = `${sy + 14 + h > app.H - app.HUD ? Math.max(4, sy - h - 10) : sy + 14}px`;
}
// the person at a point of the screen (the nearest to the eye of those there)
function personAt(sx, sy) {
  const X = app.cam.x + (sx - app.W / 2) / app.cam.z,
    Y = app.cam.y + (sy - app.H / 2) / app.cam.z;
  let rb = null;
  for (const r of app.world.robots)
    if (r.hit && Math.hypot(r.hit.x - X, r.hit.y - Y) < r.hit.r && (!rb || r.d > rb.d)) rb = r;
  return rb;
}
// the room's plate at a point of the screen (the last drawn is on top), or its open card (card: true); null: none
function plateAt(sx, sy) {
  const c = app.cardBox;
  if (c && sx >= c.x && sx <= c.x + c.w && sy >= c.y && sy <= c.y + c.h) return { key: c.key, card: true };
  let plate = null;
  for (const p of app.plates) if (sx >= p.x && sx <= p.x + p.w && sy >= p.y && sy <= p.y + p.h) plate = p;
  return plate ? { key: plate.key, card: false } : null;
}
// What is looked at closely let go (focus.js: a room's card shuts with it) with a mouse staying where it is: what is
// under it is looked at anew at once, so the card of a plate it is on stays open (left to the frame's next look,
// app.js, it would shut for a moment and open again).
function letGo() {
  unfocus();
  if (app.hoverAt) hover(app.hoverAt[0], app.hoverAt[1]);
}
// the person under the pointer
export function hover(sx, sy) {
  if (!app.world || drag || pinch || adminOpen()) return;
  // (both floors at once, both.js: the floor under the pointer, a click goes to it)
  if (bothOn()) {
    app.tip.hidden = true;
    app.plateHover = null;
    return bothHover(sx, sy);
  }
  // a room's plate under the pointer opens, and an open card stays open while the pointer is on it; with neither
  // under it, the card of the room looked at closely stays (focus.js)
  const plate = plateAt(sx, sy);
  app.plateHover = plate ? plate.key : focusedRoom();
  if (plate) {
    app.cv.style.cursor = "pointer";
    app.tip.hidden = true;
    return;
  }
  const X = app.cam.x + (sx - app.W / 2) / app.cam.z,
    Y = app.cam.y + (sy - app.H / 2) / app.cam.z,
    rb = personAt(sx, sy);
  const v = app.world.vaseHit,
    onVase = !rb && v && Math.hypot(v.x - X, v.y - Y) < v.r;
  app.cv.style.cursor = rb || onVase ? "pointer" : "";
  // (the person followed has their plate over their head: no tip beside it, focus.js)
  if (rb && rb === focusedPerson()) {
    app.tip.hidden = true;
    return;
  }
  if (onVase) {
    app.tip.style.setProperty("--dot", "#f472b6");
    app.tip.replaceChildren(
      Object.assign(document.createElement("b"), { textContent: "Ваза с цветами" }),
      Object.assign(document.createElement("span"), { textContent: "нарисована в коде · Аудитория 3" }),
    );
    placeTip(sx, sy);
    return;
  }
  if (!rb) {
    app.tip.hidden = true;
    return;
  }
  const room = app.world.L.byId[rb.room] || {};
  // (the dot before the name, as on the plates: a teacher's in their colour, the staff green, a student violet)
  app.tip.style.setProperty(
    "--dot",
    rb.staff ? "#34d399" : rb.me || rb.teacher || rb.lessonTeacher ? rb.color || "#f59e0b" : "#818cf8",
  );
  if (rb.staff) {
    app.tip.replaceChildren(
      Object.assign(document.createElement("b"), { textContent: rb.staff.name }),
      Object.assign(document.createElement("span"), {
        textContent: `${rb.staff.role}${room.name ? " · " + room.name : ""}`,
      }),
    );
    placeTip(sx, sy);
    return;
  }
  app.tip.replaceChildren(
    Object.assign(document.createElement("b"), {
      textContent:
        // (a worker: their trade, "Клинер"; the visitor's own person: their name)
        rb.worker || rb.me
          ? rb.person
          : (rb.lessonTeacher || (rb.teacher && rb.realName)) && app.SHOW_TEACHER_NAMES
            ? rb.person
            : rb.teacher
              ? "Учитель"
              : "Студент",
    }),
    Object.assign(document.createElement("span"), {
      textContent: `${rb.me ? "это вы · " : ""}${room.name || ""}${rb.lesson ? " · на уроке" : ""}${rb.moving ? " · идёт" : ""}`,
    }),
  );
  placeTip(sx, sy);
}

// (what the stretch did as the page started, called by app.js where it was)
export function setupInput() {
  document.querySelector(".hud").addEventListener("click", e => {
    const b = /** @type {Element} */ (e.target).closest("button");
    if (!b) return;
    if (b.dataset.floor) {
      unfocus(); // (a person followed is let go: the camera would bring their floor back)
      // (both floors at once, both.js: its own button; from it a floor's button goes to that floor)
      if (b.dataset.floor === "both") toggleBoth();
      else if (bothOn()) leaveBoth(+b.dataset.floor);
      else if (+b.dataset.floor !== app.world.n) app.setFloor(+b.dataset.floor);
      return;
    }
    const act = b.dataset.act;
    if (act === "fit") unfocus();
    if (act === "left") app.turn(-1);
    if (act === "right") app.turn(1);
    if (act === "in") app.zoomAt(1.5, app.W / 2, (app.H - app.HUD) / 2);
    if (act === "out") app.zoomAt(1 / 1.5, app.W / 2, (app.H - app.HUD) / 2);
    if (act === "fit") app.fitView();
  });
  addEventListener("keydown", e => {
    if (e.defaultPrevented) return; // the admin panel used it (arrows move the selected item)
    if (
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      (e.target instanceof Element && e.target.closest("input, textarea, select"))
    )
      return;
    if (KEYS[e.code]) {
      app.keys.add(KEYS[e.code]);
      app.camera.stopPan();
      e.preventDefault();
      return;
    }
    if (e.repeat) return;
    // (the digits by the key, the top row's or the number pad's, whatever the layout: in the Armenian one the top row
    // types letters, and in no layout does it matter what is written on the key)
    const d = /^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1] ?? (/^\d$/.test(e.key) ? e.key : "");
    // (a room or a person looked at closely, focus.js: Escape lets go; so do the whole floor and the other floor)
    if (e.key === "Escape" || d === "0" || e.code === "KeyF" || d === "1" || d === "2") letGo();
    // (both floors at once, both.js: 3 or B in and out, Escape out, 1 and 2 to that floor)
    if (BOTH && (d === "3" || e.code === "KeyB")) return toggleBoth();
    if (bothOn() && e.key === "Escape") return leaveBoth();
    if (bothOn() && (d === "1" || d === "2")) return leaveBoth(+d);
    if (e.code === "KeyQ") app.turn(-1);
    else if (e.code === "KeyE") app.turn(1);
    else if (e.key === "+" || e.key === "=" || e.code === "NumpadAdd")
      app.zoomAt(1.5, app.W / 2, (app.H - app.HUD) / 2);
    else if (e.key === "-" || e.key === "_" || e.code === "NumpadSubtract")
      app.zoomAt(1 / 1.5, app.W / 2, (app.H - app.HUD) / 2);
    else if (d === "0" || e.code === "KeyF") app.fitView();
    else if (d === "1" || d === "2") {
      if (+d !== app.world.n) app.setFloor(+d);
    }
  });
  addEventListener("keyup", e => {
    if (KEYS[e.code]) app.keys.delete(KEYS[e.code]);
  });
  addEventListener("blur", () => app.keys.clear());
  app.cv.addEventListener("pointerdown", e => {
    // (A finger has no place of its own over the map. Where a mouse was left, on a computer with a touch screen or
    // before the page was made a phone's, is not looked at any more till the mouse moves: looked at at every frame,
    // app.js, it kept the tip of whoever came under it coming up, and the card of the plate there open.)
    if (e.pointerType === "touch") app.hoverAt = null;
    hadSel = adminOpen() && !!selId;
    // the admin panel: a click picks or places, a drag moves or draws (Shift or the right button pan the map always)
    if (adminOpen() && e.button === 0 && !e.shiftKey && !ptrs.size && edHook.down(editEvent(e))) {
      unfocus();
      app.editing = true;
      app.cv.setPointerCapture(e.pointerId);
      app.tip.hidden = true;
      app.camera.stop();
      return;
    }
    app.cv.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    app.camera.stop();
    app.camera.hold(true); // (the hand has the map: past the edge it stays where the hand has it, camera.js)
    app.tip.hidden = true;
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()],
        ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      // (ang: the line between the fingers; rot: how far it has turned since they came down; turning: the building
      // is turning with them, from the camera's turn `from` and the fingers' `rot0` it began at)
      pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, z: app.cam.z, ang, rot: 0, turning: false };
      drag = null;
      oneZoom = null;
    } else {
      drag = { x: e.clientX, y: e.clientY, t: performance.now(), vx: 0, vy: 0, moved: 0 };
      // (a second tap of a finger where the first was, soon after it: held and dragged it zooms)
      oneZoom =
        TWIST &&
        e.pointerType === "touch" &&
        ptrs.size === 1 &&
        !adminOpen() &&
        !bothOn() &&
        lastTap &&
        drag.t - lastTap.t < 320 &&
        Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 40
          ? { y: e.clientY, z: app.cam.z, sx: lastTap.x, sy: lastTap.y }
          : null;
    }
    app.cv.classList.add("drag");
  });
  app.cv.addEventListener("pointermove", e => {
    if (app.editing) return edHook && edHook.move(editEvent(e));
    if (adminOpen() && !ptrs.size) {
      unfocus(); // (the admin panel has the map: nothing is looked at closely)
      app.cv.style.cursor = edHook.cursor();
      edHook.hover(editEvent(e));
      app.tip.hidden = true;
      return;
    }
    if (!ptrs.has(e.pointerId)) {
      app.hoverAt = [e.clientX, e.clientY];
      hover(e.clientX, e.clientY);
      return;
    }
    ptrs.set(e.pointerId, [e.clientX, e.clientY]);
    if (pinch && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()],
        d = Math.hypot(a[0] - b[0], a[1] - b[1]),
        mx = (a[0] + b[0]) / 2,
        my = (a[1] + b[1]) / 2;
      const z = app.clampZ((pinch.z * d) / pinch.d),
        wx = app.cam.x + (mx - app.W / 2) / app.cam.z,
        wy = app.cam.y + (my - app.H / 2) / app.cam.z;
      app.cam.z = z;
      // (where the pinch takes the camera, from where it is: the edge gives to two fingers as to one, camera.js)
      let tx = wx - (mx - app.W / 2) / z - app.cam.x,
        ty = wy - (my - app.H / 2) / z - app.cam.y;
      if (pinch.mx !== undefined) {
        tx -= (mx - pinch.mx) / z;
        ty -= (my - pinch.my) / z;
      }
      pinch.mx = mx;
      pinch.my = my;
      app.camera.pull(tx, ty);
      if (TWIST && ptrs.size === 2 && !adminOpen()) {
        const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
        pinch.rot += wrap(ang - pinch.ang);
        pinch.ang = ang;
        if (!pinch.turning && Math.abs(pinch.rot) > (Math.abs(Math.log(d / pinch.d)) > 0.22 ? TURN_AT_ZOOM : TURN_AT)) {
          pinch.turning = true;
          pinch.rot0 = pinch.rot;
          pinch.from = app.cam.a;
          pinch.to = app.cam.aTo;
        }
        if (pinch.turning) {
          app.camera.twist(pinch.from + TURN_SIGN * (pinch.rot - pinch.rot0), mx, my);
          // (into the next quarter's half: that is where it will go when let go)
          if (app.cam.aTo !== pinch.to) buzz(8);
          pinch.to = app.cam.aTo;
        }
      }
      return;
    }
    if (!drag) return;
    const now = performance.now(),
      dx = e.clientX - drag.x,
      dy = e.clientY - drag.y,
      dtm = Math.max(4, now - drag.t);
    if (oneZoom) {
      // the second tap held and dragged: the zoom follows the finger, the place tapped staying where it is
      drag.moved += Math.abs(dx) + Math.abs(dy);
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.t = now;
      if (drag.moved < 6) return;
      const { sx, sy } = oneZoom,
        z = app.clampZ(oneZoom.z * Math.exp((e.clientY - oneZoom.y) * 0.01)),
        wx = app.cam.x + (sx - app.W / 2) / app.cam.z,
        wy = app.cam.y + (sy - app.H / 2) / app.cam.z;
      app.cam.z = z;
      app.cam.x = wx - (sx - app.W / 2) / z;
      app.cam.y = wy - (sy - app.H / 2) / z;
      app.clampCam();
      oneZoomAt = now;
      return;
    }
    app.camera.pull(-dx / app.cam.z, -dy / app.cam.z);
    // the hand's speed in screen pixels per second, smoothed
    drag.vx = drag.vx * 0.5 + (dx / dtm) * 1000 * 0.5;
    drag.vy = drag.vy * 0.5 + (dy / dtm) * 1000 * 0.5;
    drag.x = e.clientX;
    drag.y = e.clientY;
    drag.t = now;
    drag.moved += Math.abs(dx) + Math.abs(dy);
  });
  up = e => {
    if (app.editing) {
      app.editing = false;
      if (edHook) edHook.up(editEvent(e));
      return;
    }
    ptrs.delete(e.pointerId);
    // a tap (a finger has no hover): opens the plate tapped, or shows who was tapped
    const tap = drag && drag.moved < 6 && !ptrs.size && e.type === "pointerup";
    if (
      drag &&
      ptrs.size === 0 &&
      drag.moved > 6 &&
      performance.now() - drag.t < 60 &&
      Math.hypot(drag.vx, drag.vy) > 60
    )
      app.camera.glide(drag.vx, drag.vy);
    drag = null;
    oneZoom = null;
    // (a finger's tap kept for the next one: a second tap held zooms; a tap that has zoomed is not a first one)
    lastTap = tap && e.pointerType === "touch" ? { t: performance.now(), x: e.clientX, y: e.clientY } : null;
    if (ptrs.size < 2) {
      if (pinch && pinch.turning) app.camera.untwist(); // (on to the nearest quarter, camera.js)
      pinch = null;
    }
    if (ptrs.size === 1) {
      const [p] = ptrs.values();
      drag = { x: p[0], y: p[1], t: performance.now(), vx: 0, vy: 0, moved: 99 };
    }
    if (!ptrs.size) {
      app.cv.classList.remove("drag");
      app.camera.hold(false);
    }
    // (a phone: a tap beside the panel open shuts it, and only that, timebox.js; the admin panel's own taps, on its
    // items or drawing, went to it above)
    if (tap && NARROW.matches && panelOpen() && !hadSel) return shutPanels();
    // (and the lessons' sheet, at its lower height with the map live over it, sheet.js)
    if (tap && tapBeside()) return;
    // (a press hides the tip: a tap or a click shows it again, of what is under it)
    if (tap) hover(e.clientX, e.clientY);
    if (tap && bothOn() && !adminOpen()) {
      const n = floorAt(e.clientX, e.clientY);
      if (n) leaveBoth(n);
      return;
    }
    if (tap && app.world && !adminOpen()) {
      const plate = plateAt(e.clientX, e.clientY),
        rb = plate ? null : personAt(e.clientX, e.clientY);
      // (a person tapped hops, their name popping out: taphop.js)
      if (rb) tapHop(rb);
      // Looked at closely (focus.js). A plate or the card it opened under the pointer: its room, the rest of the
      // floor dimmed (its plate again lets it go, its card stays); a person: the camera goes with them; anywhere
      // else: let go. (Let go, the room's card shuts: hover() just above kept it open, the room being looked at
      // still, and a finger has no move after it to shut it by.)
      if (FOCUS && plate) {
        if (focusedRoom() !== plate.key) goRoom(plate.key);
        else if (!plate.card) letGo();
      } else if (FOCUS && rb) {
        if (trackPerson(rb, 1.8)) followPerson(rb);
        app.tip.hidden = true;
      } else if (FOCUS && !plate) letGo();
    }
  };
  app.cv.addEventListener("pointerup", up);
  app.cv.addEventListener("pointercancel", up);
  // (a finger lifted leaves the map too: what its tap opened stays open, till a tap elsewhere)
  app.cv.addEventListener("pointerleave", e => {
    if (!ptrs.size && e.pointerType === "mouse") {
      app.hoverAt = null;
      app.plateHover = focusedRoom();
      app.tip.hidden = true;
      if (adminOpen()) edHook.hover(null);
    }
  });
  app.cv.addEventListener("dblclick", e => {
    if (performance.now() - oneZoomAt < 600) return; // (the second tap was held and dragged: its zoom is made)
    if (!adminOpen() && !bothOn()) app.zoomAt(2, e.clientX, e.clientY);
  });
  app.cv.addEventListener(
    "wheel",
    e => {
      e.preventDefault();
      // lines and pages count as pixels; a trackpad pinch comes as a wheel with ctrl held
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? app.H : 1);
      // (the wheel turned on out past the furthest zoom: both floors at once, both.js)
      const now = performance.now();
      if (BOTH && !bothOn() && !e.ctrlKey && dy > 0 && app.cam.z <= app.camera.minZ() * 1.003 && !adminOpen()) {
        pull = now - pullAt > 500 ? dy : pull + dy;
        pullAt = now;
        if (pull >= 260) {
          pull = 0;
          hush = now + 700;
          enterBoth();
        }
        return;
      }
      pull = 0;
      // (the same turn of the wheel going on once they are apart: not a zoom further out)
      if (now < hush && dy > 0) return void (hush = now + 250);
      app.zoomAt(Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0018)), e.clientX, e.clientY);
    },
    { passive: false },
  );
}
