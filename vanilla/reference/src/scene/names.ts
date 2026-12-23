// @ts-nocheck
// Over the map, in screen pixels: the rooms' plates and the cards they open (the lesson on, the next one), the
// people's names, the beacon over a person or a room looked for (goRoom, goPerson). app.js's state: state.js.
import { SHOW_TEACHER_NAMES } from "../config/features";
import { WALL_H } from "../office/storeys";
import { setFloor } from "./floors";
import { stage } from "./stage";
import { sim } from "../view/session";
import { hhmm, dayOf, minutesOf, onDay } from "../config/schedule";
import { ZPX, ROBOT_H, px } from "../office/projection";
import { rgbOf, mixRgb, rgba } from "../config/colour";
import { ru, groupKey, nameKey } from "../config/words";
import { overHead } from "./pictures";
import { office, says } from "../sim/lessons";
import { popPlate } from "./intro";
import { endBoth } from "./both";
import { wavePlate } from "./lessonwave";
import { FOCUS, focusRoom, followPerson, focusedRoom, focusDim, focusSide, cardPlace } from "./focus";

// The room names over everything, in screen pixels (crisp at any zoom): the name on a dark rounded plate with the
// room's own colour as a small mark, the plan's name under it in a quieter line. They shrink and fade when far out.
// a card's shadow drawn as a few pale layers below it, each a little wider and lower (s: how far it falls)
// (a blurred canvas shadow costs a third of the frame rate)
function softShadow(x, y, w, h, r, s) {
  for (const [g, a] of [
    [s * 2.2, 0.05],
    [s * 1.3, 0.07],
    [s * 0.5, 0.1],
  ]) {
    stage.ctx.fillStyle = `rgba(8, 16, 38, ${a})`;
    stage.ctx.beginPath();
    stage.ctx.roundRect(x - g * 0.5, y + g * 0.4, w + g, h + g, r + g * 0.5);
    stage.ctx.fill();
  }
}
// colours from a room's own: a pale glass of it for the plate, a deep shade of it for the writing
const WHITE = [255, 255, 255],
  INK = [27, 33, 48];
// who is in a room now (by name): students, teachers, staff
function insideOf(name) {
  const c = { student: 0, teacher: 0, staff: 0 };
  for (const rb of stage.world.robots) {
    if (rb.out || rb.gone) continue;
    const r = stage.world.L.byId[rb.room];
    if (!r || r.name !== name) continue;
    if (rb.staff) c.staff++;
    else if (rb.teacher || rb.lessonTeacher) c.teacher++;
    else c.student++;
  }
  return c;
}
// a room's next lesson that day after the moment shown (kept for the minute)
let nextKept = { key: "", lesson: null };
function nextLessonOf(room) {
  if (!sim.schedule()) return null;
  const at = sim.picked() || new Date(),
    day = dayOf(at),
    m = minutesOf(at),
    key = `${room}|${day}|${m}`;
  if (nextKept.key !== key)
    nextKept = { key, lesson: onDay(sim.schedule(), day).find(l => l.room === room && l.from > m) || null };
  return nextKept.lesson;
}

// The room plates: small pills of pale glass in the room's own colour (the floor shows through), its name in a deep shade
// of it; a room with a lesson on adds a green "till" tag. Under the pointer (a tap on a phone) a plate opens into a card:
// the lesson, its teacher, who is in the room now, how many came of how many, or the next lesson if the room is free.
// The floor small on the screen (zoomed out, a phone): smaller pills, none drawn over another, no names over the
// teachers' heads (close in they all fit).
// A card opens and closes over a short time (cardAnim: plate -> how far open, 0..1), growing out of its pill and back.
const cardAnim = new Map(),
  CARD_TIME = 0.18,
  calm = matchMedia("(prefers-reduced-motion: reduce)");
let cardClock = 0;
export let plates = [],
  cardBox = null; // the plates drawn this frame (screen boxes), the card of the one under the pointer (app.plateHover)
// The camera taken to a place (place.js: a link, the lessons' panel): a room's plate opens there; a person is kept in
// view (on to the other floor if they take the stairs) and ringed for a while.
let beacon = null; // { rb, until }
export function goRoom(name) {
  endBoth(); // (both floors at once, both.js: one again)
  const key = nameKey(name);
  for (const w of [stage.world, ...app.worlds.values()]) {
    const rs = w.L.rooms.filter(r => r.name && nameKey(r.name) === key);
    if (!rs.length) continue;
    if (w !== stage.world) setFloor(w.n);
    let x0 = Infinity,
      y0 = Infinity,
      x1 = -Infinity,
      y1 = -Infinity;
    for (const r of rs)
      for (const [i, j] of [
        [r.i0, r.j0],
        [r.i0 + r.w, r.j0],
        [r.i0, r.j0 + r.d],
        [r.i0 + r.w, r.j0 + r.d],
      ]) {
        const [x, y] = px(i, j, 0);
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y - WALL_H * ZPX);
        y1 = Math.max(y1, y);
      }
    // (looked at closely, focus.js: the rest of the floor dims, the card stands beside the room, in the width kept)
    // (On a narrow screen a wide room fitted whole is very small: the camera comes no further out than it stands, or
    // than the whole floor's zoom there.)
    const side = focusSide(),
      fit = Math.min(2.4, (stage.W - 120 - side) / (x1 - x0), (stage.H - stage.HUD - 170) / (y1 - y0)),
      z = Math.max(fit, Math.min(stage.cam.z, stage.camera.homeZ()));
    stage.camera.flyTo({ x: (x0 + x1) / 2 + side / 2 / z, y: (y0 + y1) / 2, z });
    stage.plateHover = rs[0].name;
    beacon = null;
    focusRoom(rs[0].name);
    return rs[0].name;
  }
  return false;
}
// a person by the name shown for them: a teacher's, one of the staff's, the visitor's own (me.js)
export const nameOfPerson = rb =>
  rb.staff ? rb.staff.name : (rb.me || rb.lessonTeacher || (rb.teacher && rb.realName)) && rb.person ? rb.person : "";
let floorOfPerson;
export function goPerson(name) {
  const key = nameKey(name);
  const all = [
    ...app.world.robots,
    ...[...app.worlds.values()].filter(w => w !== stage.world).flatMap(w => w.robots),
    ...app.flyers.map(f => f.rb),
  ];
  const rb = all.find(r => !r.ghost && !r.gone && nameOfPerson(r) && nameKey(nameOfPerson(r)) === key);
  if (!rb || !trackPerson(rb)) return false;
  // (followed, focus.js: a ring under their feet, their way, a plate over their head; without it: ringed for a while)
  if (FOCUS) followPerson(rb);
  else beacon = { rb, until: performance.now() + 9000 };
  stage.plateHover = null;
  return nameOfPerson(rb);
}
/**
 * The camera on a person and kept on them, on to the other floor if they take the stairs (false: they are not in the
 * building). @param {any} rb  @param {number} [close] the zoom to come to at least
 */
export function trackPerson(rb, close = 2.2) {
  endBoth(); // (both floors at once, both.js: one again)
  const n = floorOfPerson(rb);
  if (n && n !== stage.world.n) setFloor(n);
  const point = () => {
    const at = floorOfPerson(rb);
    if (!at) return null;
    if (at !== stage.world.n) {
      const z = stage.cam.z;
      setFloor(at);
      stage.cam.z = z;
    }
    const [x, y] = px(rb.i, rb.j, rb.z || 0);
    return [x, y - ROBOT_H * 0.45];
  };
  const p = point();
  if (!p) return false;
  stage.camera.flyTo({ x: p[0], y: p[1], z: Math.max(stage.cam.z, close) }, point);
  return true;
}
// the day's lessons in the map's rooms, at the moment shown, with their floors and the groups' numbers
export function lessonsNow() {
  if (!sim.schedule()) return null;
  const at = sim.picked() || new Date(),
    day = dayOf(at),
    floorOf = new Map(),
    o = office.get(day);
  for (const w of sim.worlds.values())
    for (const r of w.L.rooms) if (r.name && !floorOf.has(r.name)) floorOf.set(r.name, w.n);
  const list = onDay(sim.schedule(), day)
    .filter(l => floorOf.has(l.room))
    .map(l => ({ ...l, floor: floorOf.get(l.room), numbers: (o && o.groups[groupKey(l.group)]) || null }));
  return { at, picked: !!sim.picked(), minutes: minutesOf(at), list };
}
// the ring round the feet of the person the camera was taken to: it pulses, and fades at the end of its time
function drawBeacon() {
  if (!beacon) return;
  const now = performance.now(),
    { rb } = beacon;
  if (now > beacon.until || !rb.at || rb.out || floorOfPerson(rb) !== stage.world.n) {
    if (now > beacon.until || !floorOfPerson(rb)) beacon = null;
    return;
  }
  const z = stage.cam.z,
    sx = stage.W / 2 + (rb.at[0] - stage.cam.x) * z,
    sy = stage.H / 2 + (rb.at[1] - stage.cam.y) * z;
  const left = Math.min(1, (beacon.until - now) / 1200),
    hue = rgbOf(rb.color || "#f59e0b");
  stage.ctx.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);
  for (let k = 0; k < 2; k++) {
    const t = (now / 1300 + k / 2) % 1,
      r = (16 + t * 26) * z;
    stage.ctx.globalAlpha = (1 - t) * 0.85 * left;
    stage.ctx.strokeStyle = rgba(hue);
    stage.ctx.lineWidth = Math.max(1.5, 2.4 * z);
    stage.ctx.beginPath();
    stage.ctx.ellipse(sx, sy, r, r / 2, 0, 0, Math.PI * 2);
    stage.ctx.stroke();
  }
  stage.ctx.globalAlpha = 0.9 * left;
  stage.ctx.fillStyle = rgba(hue, 0.25);
  stage.ctx.beginPath();
  stage.ctx.ellipse(sx, sy, 15 * z, 7.5 * z, 0, 0, Math.PI * 2);
  stage.ctx.fill();
  stage.ctx.globalAlpha = 1;
}
// In the first moments a plate comes growing about its own middle (intro.js): the canvas (screen pixels) scaled by v
// about (sx, sy); popAt: so for the plate at `at` of camera space, false while it is not there yet
function scaleAbout(v, sx, sy) {
  const d = stage.dpr;
  stage.ctx.setTransform(d * v, 0, 0, d * v, d * sx * (1 - v), d * sy * (1 - v));
}
function popAt(at, sx, sy) {
  const v = popPlate(at);
  if (v > 0 && v !== 1) scaleAbout(v, sx, sy);
  return v > 0;
}
// (a text's width in a font, measured once: the plates ask for the same ones every frame)
const textW = new Map();
function widthOf(f, text) {
  const key = `${f}|${text}`;
  let w = textW.get(key);
  if (w === undefined) {
    if (textW.size > 3000) textW.clear();
    stage.ctx.font = f;
    textW.set(key, (w = stage.ctx.measureText(text).width));
  }
  return w;
}
export function drawNames() {
  drawBeacon();
  const { z } = stage.cam;
  stage.ctx.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);
  stage.ctx.textAlign = "left";
  stage.ctx.textBaseline = "middle";
  const tight = z < 0.85,
    taken = [];
  const big = Math.min(15, Math.max(tight ? 9 : 10, 11 * z)),
    small = Math.max(8, big * 0.82),
    dot = big * 0.5,
    gap = big * 0.45;
  const font = (w, px) => `${w} ${px}px "Golos Text", Inter, "Segoe UI", sans-serif`;
  plates = [];
  const opens = [],
    lit = focusedRoom(),
    dimmed = lit ? focusDim() : 0;
  cardBox = null;
  // (the cards' opening and closing, by the clock)
  const nowMs = performance.now(),
    step = calm.matches ? 1 : Math.min(0.1, (nowMs - cardClock) / 1000) / CARD_TIME;
  cardClock = nowMs;
  if (stage.plateHover != null && !cardAnim.has(stage.plateHover)) cardAnim.set(stage.plateHover, 0);
  for (const [key, t] of cardAnim) {
    const v = key === stage.plateHover ? Math.min(1, t + step) : t - step;
    if (v <= 0) cardAnim.delete(key);
    else cardAnim.set(key, v);
  }
  // the teachers, by name over their heads, always (the students have no names): small white pills, an amber dot;
  // under the rooms' plates. The visitor's own person (me.js): in their own colour, and from afar too
  for (const rb of stage.world.robots) {
    if (
      !(rb.me || (!tight && SHOW_TEACHER_NAMES && (rb.lessonTeacher || (rb.teacher && rb.realName)))) ||
      !rb.person ||
      !rb.at ||
      rb.out
    )
      continue;
    const sx = stage.W / 2 + (rb.at[0] - stage.cam.x) * z,
      sy = stage.H / 2 + (rb.at[1] - stage.cam.y) * z - overHead(rb) * z - 8;
    if (sx < -100 || sx > stage.W + 100 || sy < -40 || sy > stage.H + 40) continue;
    if (!popAt(rb.at, sx, sy)) continue;
    const f = Math.min(13, Math.max(9, 10 * z)),
      d = f * 0.45;
    const w = widthOf(font(600, f), rb.person) + f * 1.3 + d + f * 0.4,
      x = sx - w / 2,
      hh = f * 1.8;
    stage.ctx.font = font(600, f);
    softShadow(x, sy - hh / 2, w, hh, hh / 2, 1);
    stage.ctx.fillStyle = rb.me ? rb.color : "rgba(255, 255, 255, .92)";
    stage.ctx.beginPath();
    stage.ctx.roundRect(x, sy - hh / 2, w, hh, hh / 2);
    stage.ctx.fill();
    stage.ctx.fillStyle = rb.me ? "#c7d2fe" : "#f59e0b";
    stage.ctx.beginPath();
    stage.ctx.arc(x + f * 0.65 + d / 2, sy, d / 2, 0, Math.PI * 2);
    stage.ctx.fill();
    stage.ctx.fillStyle = rb.me ? "#ffffff" : "#1b2130";
    stage.ctx.fillText(rb.person, x + f * 0.65 + d + f * 0.4, sy);
    stage.ctx.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);
  }
  // what a teacher or a member of staff wrote to show over their character: a speech bubble over the head (over the
  // teacher's name), its tail pointing down at them; long lines wrap, up to three
  if (!tight && says.size)
    for (const rb of stage.world.robots) {
      if (!rb.at || rb.out || rb.gone || popPlate(rb.at) < 1) continue;
      const named = SHOW_TEACHER_NAMES && (rb.lessonTeacher || (rb.teacher && rb.realName)) && rb.person;
      const who = rb.staff ? rb.staff.name : named ? rb.person : "",
        text = who && says.get(groupKey(who).toLowerCase());
      if (!text) continue;
      const f = Math.min(13, Math.max(9.5, 10.5 * z)),
        nameH = named ? Math.min(13, Math.max(9, 10 * z)) * 1.8 + 4 : 0;
      const sx = stage.W / 2 + (rb.at[0] - stage.cam.x) * z,
        base = stage.H / 2 + (rb.at[1] - stage.cam.y) * z - overHead(rb) * z - 8 - (named ? nameH / 2 : -4) - 7;
      if (sx < -160 || sx > stage.W + 160 || base < -20 || base > stage.H + 120) continue;
      const ft = font(600, f),
        maxW = f * 15,
        lines = [];
      let line = "";
      for (const word of text.split(" ")) {
        const next = line ? `${line} ${word}` : word;
        if (line && widthOf(ft, next) > maxW) {
          lines.push(line);
          line = word;
        } else line = next;
      }
      lines.push(line);
      if (lines.length > 3) {
        lines.length = 3;
        lines[2] = `${lines[2].slice(0, -2)}…`;
      }
      // A speech bubble as in a comic: white, paling into the person's own colour (the scarf's) at the foot, a rim and
      // opening quotes of that colour, a curved tail leaning to the head, one outline round the box and the tail; it
      // sways a little, each to its own beat.
      const hue = rgbOf(rb.color || "#f59e0b"),
        deep = mixRgb(hue, INK, 0.35),
        q = f * 1.15;
      const lh = f * 1.4,
        tw = Math.max(...lines.map(l => widthOf(ft, l))),
        bw = tw + f * 1.9 + q,
        bh = lines.length * lh + f * 1.05,
        r = Math.min(f * 1.1, bh / 2);
      const bob = Math.sin(performance.now() / 900 + (rb.no || 0) * 1.7) * 1.6,
        tail = f * 0.85;
      const bx = Math.round(sx - bw / 2),
        by = base - tail - bh + bob + 4,
        bot = by + bh,
        tx = sx - f * 0.2;
      const shape = () => {
        stage.ctx.beginPath();
        stage.ctx.moveTo(bx + r, by);
        stage.ctx.arcTo(bx + bw, by, bx + bw, bot, r);
        stage.ctx.arcTo(bx + bw, bot, bx, bot, r);
        stage.ctx.lineTo(tx + f * 0.75, bot);
        stage.ctx.quadraticCurveTo(tx + f * 0.35, bot + tail * 0.45, tx - f * 0.1, bot + tail);
        stage.ctx.quadraticCurveTo(tx - f * 0.15, bot + tail * 0.35, tx - f * 0.55, bot);
        stage.ctx.arcTo(bx, bot, bx, by, r);
        stage.ctx.arcTo(bx, by, bx + bw, by, r);
        stage.ctx.closePath();
      };
      softShadow(bx, by + 1, bw, bh, r, 2.4);
      const g = stage.ctx.createLinearGradient(0, by, 0, bot);
      g.addColorStop(0, "rgba(255, 255, 255, .98)");
      g.addColorStop(1, rgba(mixRgb(hue, WHITE, 0.86), 0.98));
      shape();
      stage.ctx.fillStyle = g;
      stage.ctx.fill();
      stage.ctx.strokeStyle = rgba(mixRgb(hue, INK, 0.12), 0.9);
      stage.ctx.lineWidth = 1.5;
      stage.ctx.lineJoin = "round";
      stage.ctx.stroke();
      // the opening quotes, in the colour, a little above the first line's middle
      stage.ctx.font = font(800, f * 1.9);
      stage.ctx.fillStyle = rgba(hue, 0.95);
      stage.ctx.textAlign = "left";
      stage.ctx.fillText("\u201C", bx + f * 0.6, by + f * 0.52 + lh * 0.5 + f * 0.42);
      stage.ctx.font = ft;
      stage.ctx.fillStyle = rgba(mixRgb(deep, INK, 0.75));
      stage.ctx.textAlign = lines.length > 1 ? "left" : "center";
      const lx = lines.length > 1 ? bx + f * 0.75 + q : bx + f * 0.75 + q + tw / 2;
      lines.forEach((l, k) => stage.ctx.fillText(l, lx, by + f * 0.52 + lh * (k + 0.5)));
      stage.ctx.textAlign = "left";
    }
  for (const n of stage.view.names) {
    const sx = stage.W / 2 + (n.at[0] - stage.cam.x) * z,
      sy = stage.H / 2 + (n.at[1] - stage.cam.y) * z;
    if (sx < -300 || sx > stage.W + 300 || sy < -120 || sy > stage.H + 120) continue;
    // (growing into its place in the first moments, intro.js; jumping as its lesson begins, lessonwave.js)
    const pop = popPlate(n.at) * wavePlate(n.key);
    if (pop <= 0) continue;
    const l = stage.world.live && stage.world.live.get(n.key),
      hue = rgbOf(n.hue);
    const tag = l && !tight ? `до ${hhmm(l.to)}` : "";
    const wName = widthOf(font(600, big), n.name);
    const wTag = tag ? widthOf(font(600, small), tag) + small * 1.7 : 0;
    const h = big * (tight ? 1.75 : 2.05),
      padX = h * 0.42;
    const w =
      padX +
      dot +
      gap +
      wName +
      (tag ? gap * 1.2 + wTag : 0) +
      (l && tight ? gap + dot * 0.8 : 0) +
      padX * (tag ? 0.6 : 1);
    const x = Math.round(sx - w / 2),
      y = Math.round(sy - h / 2);
    if (tight && !cardAnim.has(n.key)) {
      if (taken.some(([a, b, c, d]) => x < c && a < x + w && y < d && b < y + h)) continue;
      taken.push([x, y, x + w, y + h]);
    }
    if (!n.plain) plates.push({ key: n.key, x, y, w, h });
    // (opening into its card: the pill fades as the card grows out of it)
    const at = n.plain ? 0 : cardAnim.get(n.key) || 0,
      e = at * at * (3 - 2 * at);
    if (at > 0) opens.push({ n, x, y, w, h, hue, l, sx, e });
    if (e >= 1) continue;
    // (a room looked at closely, focus.js: the other rooms' plates pale with the floor)
    stage.ctx.globalAlpha = (1 - e) * (dimmed && n.key !== lit ? 1 - 0.55 * dimmed : 1);
    if (pop !== 1) scaleAbout(pop, sx, sy);
    // the pill: pale glass of the room's colour, a thin ring of it
    softShadow(x, y, w, h, h / 2, tight ? 0.6 : 1.2);
    stage.ctx.fillStyle = rgba(mixRgb(hue, WHITE, 0.8), 0.8);
    stage.ctx.beginPath();
    stage.ctx.roundRect(x, y, w, h, h / 2);
    stage.ctx.fill();
    stage.ctx.strokeStyle = rgba(hue, 0.5);
    stage.ctx.lineWidth = 1;
    stage.ctx.beginPath();
    stage.ctx.roundRect(x + 0.5, y + 0.5, w - 1, h - 1, h / 2);
    stage.ctx.stroke();
    const cy = y + h / 2;
    stage.ctx.fillStyle = rgba(hue);
    stage.ctx.beginPath();
    stage.ctx.arc(x + padX + dot / 2, cy, dot / 2, 0, Math.PI * 2);
    stage.ctx.fill();
    stage.ctx.strokeStyle = rgba(mixRgb(hue, INK, 0.4), 0.5);
    stage.ctx.stroke();
    stage.ctx.fillStyle = rgba(mixRgb(hue, INK, 0.78));
    stage.ctx.font = font(600, big);
    stage.ctx.fillText(n.name, x + padX + dot + gap, cy + 0.5);
    if (tag) {
      // the lesson's "till": a green tag at the end of the pill
      const th = h - big * 0.5,
        tx = x + w - padX * 0.6 - wTag + gap * 0.2,
        ty = cy - th / 2;
      stage.ctx.fillStyle = "rgba(34, 197, 94, .9)";
      stage.ctx.beginPath();
      stage.ctx.roundRect(tx, ty, wTag - gap * 0.2, th, th / 2);
      stage.ctx.fill();
      stage.ctx.fillStyle = "#ffffff";
      stage.ctx.beginPath();
      stage.ctx.arc(tx + small * 0.6, cy, small * 0.18, 0, Math.PI * 2);
      stage.ctx.fill();
      stage.ctx.font = font(600, small);
      stage.ctx.fillText(tag, tx + small * 1.05, cy + 0.5);
    } else if (l) {
      stage.ctx.fillStyle = "#22c55e";
      stage.ctx.beginPath();
      stage.ctx.arc(x + w - padX - dot * 0.4, cy, dot * 0.4, 0, Math.PI * 2);
      stage.ctx.fill();
    }
    if (pop !== 1) stage.ctx.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0);
  }
  stage.ctx.globalAlpha = 1;
  for (const o of opens) drawPlateCard(o, font);
}
// The plate under the pointer, opened into a card over everything: its writing at a fixed size, whatever the zoom.
function drawPlateCard({ n, x, y, w, h, hue, l, sx, e }, font) {
  const B = 14,
    S = 12.5,
    pad = 14,
    deep = rgba(mixRgb(hue, INK, 0.8)),
    soft = "#4b5468",
    muted = "#7b8498";
  const rows = []; // [text, weight, size, colour, height, kind]
  if (n.plan && n.plan !== n.name) rows.push([n.plan, 400, S, muted, S * 1.5]);
  const c = insideOf(n.key),
    who = [];
  if (c.student) who.push(ru(c.student, "студент", "студента", "студентов"));
  if (c.teacher) who.push(ru(c.teacher, "учитель", "учителя", "учителей"));
  if (c.staff) who.push(ru(c.staff, "сотрудник", "сотрудника", "сотрудников"));
  if (l) {
    rows.push(["", 0, 0, "", 10, "rule"]);
    rows.push([`Идёт урок · ${hhmm(l.from)}–${hhmm(l.to)}`, 600, S, "#ffffff", S * 2.1, "tag"]);
    if (l.group) rows.push([String(l.group).trim(), 600, B - 0.5, "#1b2130", B * 1.6]);
    if (l.teacher) rows.push([`Учитель: ${String(l.teacher).trim()}`, 400, S, soft, S * 1.6]);
    if (Number.isFinite(l.expected))
      rows.push([`Пришли ${l.present ?? l.expected} из ${l.expected}`, 400, S, soft, S * 1.6]);
  } else {
    const nx = nextLessonOf(n.key);
    rows.push(["", 0, 0, "", 10, "rule"]);
    if (nx) rows.push([`Свободна · следующий урок в ${hhmm(nx.from)}`, 500, S, soft, S * 1.6]); // (no lesson left today: nothing said)
    if (nx && nx.group)
      rows.push([
        `${String(nx.group).trim()}${nx.teacher ? ` · ${String(nx.teacher).trim()}` : ""}`,
        400,
        S,
        muted,
        S * 1.6,
      ]);
  }
  rows.push([`Сейчас внутри: ${who.length ? who.join(", ") : "никого"}`, 500, S, "#1b2130", S * 1.7]);
  // the size, the place (opening from the plate, kept on the screen)
  stage.ctx.font = font(700, B + 1);
  let cw = stage.ctx.measureText(n.name).width + B * 1.2;
  for (const [t, wt, sz, , , kind] of rows)
    if (t) {
      stage.ctx.font = font(wt, sz);
      cw = Math.max(cw, stage.ctx.measureText(t).width + (kind === "tag" ? S * 1.8 : 0));
    }
  cw = Math.min(Math.max(cw + pad * 2, 220), 380);
  const ch = pad * 2 + (B + 1) * 1.5 + rows.reduce((a, r) => a + r[4], 0) + (l ? 6 : 0);
  // (the room looked at closely: its card beside it, focus.js)
  const beside = cardPlace(n.key, cw, ch);
  const cx = beside ? beside[0] : Math.round(Math.max(8, Math.min(stage.W - cw - 8, sx - cw / 2))),
    cy = beside ? beside[1] : Math.round(Math.max(8, Math.min(stage.H - stage.HUD - ch, y - 4)));
  if (n.key === stage.plateHover) cardBox = { key: n.key, x: cx, y: cy, w: cw, h: ch };
  // the box on its way from the pill to the card (e: how far), its writing showing as it grows
  const mix = (a, b) => a + (b - a) * e,
    bx = mix(x, cx),
    by = mix(y, cy),
    bw = mix(w, cw),
    bh = mix(h, ch),
    br = mix(h / 2, 14);
  stage.ctx.globalAlpha = Math.min(1, e * 1.6);
  softShadow(bx, by, bw, bh, br, mix(1.2, 4));
  stage.ctx.fillStyle = rgba(mixRgb(hue, WHITE, mix(0.8, 0.9)), mix(0.8, 0.97));
  stage.ctx.beginPath();
  stage.ctx.roundRect(bx, by, bw, bh, br);
  stage.ctx.fill();
  stage.ctx.strokeStyle = rgba(hue, 0.55);
  stage.ctx.lineWidth = 1;
  stage.ctx.beginPath();
  stage.ctx.roundRect(bx + 0.5, by + 0.5, bw - 1, bh - 1, br);
  stage.ctx.stroke();
  stage.ctx.save();
  stage.ctx.beginPath();
  stage.ctx.roundRect(bx, by, bw, bh, br);
  stage.ctx.clip();
  stage.ctx.globalAlpha = Math.max(0, (e - 0.3) / 0.7);
  stage.ctx.translate(bx - cx, by - cy); // (the writing keeps its place in the box as it grows)
  // the name, its colour as a dot
  let line = cy + pad + (B + 1) * 0.75;
  stage.ctx.fillStyle = rgba(hue);
  stage.ctx.beginPath();
  stage.ctx.arc(cx + pad + 4.5, line, 4.5, 0, Math.PI * 2);
  stage.ctx.fill();
  stage.ctx.fillStyle = deep;
  stage.ctx.font = font(700, B + 1);
  stage.ctx.fillText(n.name, cx + pad + 15, line + 0.5);
  line = cy + pad + (B + 1) * 1.5;
  for (const [t, wt, sz, col, rh, kind] of rows) {
    const mid = line + rh / 2;
    if (kind === "rule") {
      stage.ctx.fillStyle = rgba(hue, 0.3);
      stage.ctx.fillRect(cx + pad, Math.round(mid) - 0.5, cw - pad * 2, 1);
    } else if (kind === "tag") {
      stage.ctx.font = font(wt, sz);
      const tw = stage.ctx.measureText(t).width + S * 1.8,
        th = S * 1.7;
      stage.ctx.fillStyle = "#22c55e";
      stage.ctx.beginPath();
      stage.ctx.roundRect(cx + pad, mid - th / 2, tw, th, th / 2);
      stage.ctx.fill();
      stage.ctx.fillStyle = "#ffffff";
      stage.ctx.beginPath();
      stage.ctx.arc(cx + pad + S * 0.7, mid, 2.3, 0, Math.PI * 2);
      stage.ctx.fill();
      stage.ctx.fillText(t, cx + pad + S * 1.2, mid + 0.5);
    } else {
      stage.ctx.fillStyle = col;
      stage.ctx.font = font(wt, sz);
      stage.ctx.fillText(t, cx + pad, mid + 0.5);
    }
    line += rh;
  }
  if (l) {
    // along the foot: how much of the lesson has gone
    const done = Math.max(
      0,
      Math.min(1, (minutesOf(sim.picked() || new Date()) - l.from) / Math.max(1, l.to - l.from)),
    );
    stage.ctx.fillStyle = "rgba(34, 197, 94, .18)";
    stage.ctx.fillRect(cx, cy + ch - 4, cw, 4);
    stage.ctx.fillStyle = "#22c55e";
    stage.ctx.fillRect(cx, cy + ch - 4, cw * done, 4);
  }
  stage.ctx.restore();
  stage.ctx.globalAlpha = 1;
}

// (what the stretch did as the page started, called by app.js where it was)
export function setupNames() {
  floorOfPerson = rb => {
    for (const w of sim.worlds.values()) if (w.robots.includes(rb)) return rb.gone || rb.out ? 0 : w.n;
    const f = sim.flyers.find(f => f.rb === rb);
    return f ? (f.s > sim.flights.FLIGHT_UPPER ? 2 : 1) : 0;
  };
  if (document.fonts && document.fonts.addEventListener)
    document.fonts.addEventListener("loadingdone", () => textW.clear());
}
