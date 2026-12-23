// @ts-nocheck
// The admin panel on the map: v1's editor (house-editor.js) per floor, the floor made anew from its items at each
// change, the item chosen and the one about to be placed outlined over the map. app.js's state: state.js.
import { EXITS, M } from "../office/storeys";
import { PIECE } from "../office/walls";
import { load } from "../scene/pictures";
import { pathOf } from "../scene/shapes";
import { stage } from "../scene/stage";
import { sim } from "../view/session";
import { endBoth } from "../scene/both";
import { createEditor } from "./editor";
import { createCrowd } from "../sim/crowd";
import { ZPX, px, depth, unproject } from "../office/projection";

// ---------- the admin panel ----------
// v1's editor (house-editor.js), the same items and the same browser storage per floor: place, move, resize, turn and
// delete furniture and walls. Here the floor is rebuilt from its items at each change (at most once a frame while
// dragging), the people keep walking; the selected item and the one about to be placed are outlined over the map.
export let edHook = null,
  selId = null,
  ghost = null;

export const adminBtn = document.querySelector("[data-act=admin]");
let hostOf;
let host;

export const editors = {};

export const adminOpen = () => !!(edHook && edHook.active());

export function applyCustom() {
  const { objs, quick } = stage.pendingCustom,
    old = stage.world;
  stage.pendingCustom = null;
  stage.world = stage.buildFloor(old.n, objs);
  sim.worlds.set(stage.world.n, stage.world); // (before the names and the lessons are given: to this floor's people, not the old's)
  // the same people go on: while an item is dragged by the old floor's places and paths; once it is dropped by the new
  // one's, whoever sits or stands somewhere staying there while the place is there still (crowd.js)
  stage.world.robots = old.robots;
  stage.world.live = old.live;
  if (quick) stage.world.crowd = old.crowd;
  else {
    stage.world.crowd = createCrowd(
      stage.world.L,
      stage.world.robots,
      Math.random,
      EXITS[stage.world.n],
      e => stage.logEvent(stage.world.n, e),
      stage.stairsOf(stage.world.n),
    );
    if (sim.schedule()) stage.nameTeachers();
    stage.world.crowd.setLessons(stage.world.live || new Map());
  }
  stage.view = null;
}
let heightOf;

// the front-most editor item whose box covers the point (camera space): its floor, its sides or its top
function pickCustom(X, Y) {
  stage.setTurn(stage.cam.a);
  let best = null,
    bestKey = -Infinity;
  for (const o of stage.world.L.objects) {
    if (!o.custom) continue;
    const h = heightOf(o),
      x0 = o.ci - o.L / 2 - 0.05,
      x1 = o.ci + o.L / 2 + 0.05,
      y0 = o.cj - o.D / 2 - 0.05,
      y1 = o.cj + o.D / 2 + 0.05;
    let hit = false;
    for (let z = 0, steps = Math.max(1, Math.ceil(h / 0.2)); z <= steps && !hit; z++) {
      const [i, j] = unproject(X, Y + ((h * z) / steps) * ZPX);
      hit = i >= x0 && i <= x1 && j >= y0 && j <= y1;
    }
    if (!hit) continue;
    const key = (o.flat ? 0 : 1000) + depth(o.ci, o.cj);
    if (key > bestKey) {
      bestKey = key;
      best = o;
    }
  }
  return best ? best.id : null;
}

export function editEvent(e) {
  stage.setTurn(stage.cam.a);
  const X = stage.cam.x + (e.clientX - stage.W / 2) / stage.cam.z,
    Y = stage.cam.y + (e.clientY - stage.H / 2) / stage.cam.z,
    [i, j] = unproject(X, Y);
  return { i, j, hit: pickCustom(X, Y) };
}

// a box's outline (and a pale fill for the item about to be placed), in camera space
function outline(o, fill) {
  const h = Math.max(heightOf(o), 0.03),
    x0 = o.ci - o.L / 2,
    x1 = o.ci + o.L / 2,
    y0 = o.cj - o.D / 2,
    y1 = o.cj + o.D / 2;
  const c = [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ],
    lo = c.map(p => px(p[0], p[1], 0)),
    hi = c.map(p => px(p[0], p[1], h));
  const z = stage.cam.z;
  stage.ctx.save();
  if (fill) {
    stage.ctx.fillStyle = fill;
    for (let k = 0; k < 4; k++) {
      const m = (k + 1) % 4;
      stage.ctx.fill(pathOf([lo[k], lo[m], hi[m], hi[k]]));
    }
    stage.ctx.fill(pathOf(hi));
  }
  stage.ctx.setLineDash([6 / z, 4 / z]);
  stage.ctx.lineWidth = 2 / z;
  stage.ctx.strokeStyle = "#ffffff";
  stage.ctx.stroke(pathOf(lo));
  stage.ctx.stroke(pathOf(hi));
  const v = new Path2D();
  for (let k = 0; k < 4; k++) {
    v.moveTo(lo[k][0], lo[k][1]);
    v.lineTo(hi[k][0], hi[k][1]);
  }
  stage.ctx.stroke(v);
  stage.ctx.restore();
}

export function drawEditing() {
  if (!adminOpen()) return;
  stage.setTurn(stage.cam.a);
  // (in camera space again: the room names left the canvas in screen pixels)
  const [k, e, f] = stage.base;
  stage.ctx.setTransform(k, 0, 0, k, e, f);
  const sel = selId && stage.world.L.objects.find(o => o.custom && o.id === selId);
  if (sel) outline(sel);
  if (ghost) outline(ghost, "rgba(56,189,248,.35)");
}

// (what the stretch did as the page started, called by app.js where it was)
export function setupAdmin() {
  hostOf = n => () => (stage.world && stage.world.n === n ? host : null);

  host = {
    get layout() {
      return stage.world.L;
    },
    setCustom(objs, quick = false) {
      stage.pendingCustom = { objs, quick: quick && !(stage.pendingCustom && !stage.pendingCustom.quick) };
    },
    setEditor(h) {
      edHook = h;
      if (!h) {
        stage.editing = false;
        stage.cv.style.cursor = "";
      }
    },
    setGhost(g) {
      ghost = g;
      if (g && g.piece !== "box") load(g.piece);
    },
    setSelected(id) {
      selId = id;
    },
  };

  for (const n of [1, 2]) {
    const f = stage.FLOORS[n];
    editors[n] = createEditor(hostOf(n), {
      key: f.key,
      defaults: f.defaults,
      title: n === 1 ? "Админ · 1 этаж" : "Админ · 2 этаж",
      temporary: true,
    });
    editors[n].setButton(adminBtn);
    document.body.append(editors[n].el);
  }

  adminBtn.addEventListener("click", () => {
    endBoth(); // (both floors at once, both.js: the editor is one floor's)
    editors[stage.world.n].toggle();
  });

  // how tall an item stands (tiles), for finding it under the pointer and outlining it
  heightOf = o =>
    o.flat
      ? 0.03
      : o.piece === "box"
        ? (o.H || 20) * 0.03 * M
        : ((PIECE[o.piece] && PIECE[o.piece].h) || 0.9) * M;
}
