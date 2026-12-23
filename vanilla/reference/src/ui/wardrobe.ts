// @ts-nocheck
// "My person" (FEATURES.profile, me.js): a panel over the whole screen, opened from the settings (settings.js). At the
// left the robot, large, as it would be, turned round by the hand or by its buttons, with a step back, a step forward and
// everything off at once; under it the things it has on by name, and the five colours of the one chosen (the last put
// on, or the one whose name is pressed). At the right, by tabs, what there is to put on, each on a tile of its own on the
// robot itself: whole looks, then the things of wear.js's list one by one, from near by (a new line there is a tile here).
// A tile pressed is put on, pressed again it is taken off; what cannot be worn with it comes off.
// Save: the first time it asks for the name and the surname, in the colours' place; then the name is under the robot, and
// pressed it may be written anew, the person shown on the map or taken off it.
// Nothing changes on the map before Save; shut without it, all is as it was.
// It has an address of its own, ?wardrobe, a step of the browser's history: "back" (a phone's too) shuts the panel and
// leaves the page open, "forward" opens it again; the page opened with that address opens it once the map is up.
import { PIECES } from "../config/pieces";
import { robotPicture } from "../scene/pictures";
import { WEAR, LOOKS, SHELVES, COLORS, partsOf, shadeOf, putOn, asWorn } from "../config/wear";
import { morph } from "./morph";
import { PROFILE, NAME_MAX, profile, fullName, tidy, isName, saveMe, showMe, removeMe } from "../sim/me";

/**
 * @param {string} tag @param {Record<string, string>} [attrs] @param {(Node | string)[]} kids
 * @returns {any}
 */
const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  n.append(...kids);
  return n;
};
const icon = d =>
  `<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const button = (cls, text, attrs = {}) => h("button", { type: "button", class: cls, ...attrs }, text);
const iconButton = (name, d) => {
  const b = button("wd-icon", "", { "aria-label": name, title: name });
  b.innerHTML = icon(d);
  return b;
};
const same = (a, b) => a.join() === b.join();

// ---------- what is being made: a draft, till it is saved ----------
/** @type {string[][]} what it had on, step by step */
let steps = [[]];
let painted = ""; // the thing whose colours are shown
let at = 0,
  side = 0, // (which way it is turned: one of SIDES)
  tab = "looks";
const worn = () => steps[at];
const SIDES = ["front", "front-right", "right", "back-right", "back", "back-left", "left", "front-left"];
function put(list) {
  const next = asWorn(list);
  if (same(next, worn())) return;
  naming(false);
  steps = [...steps.slice(0, at + 1), next];
  at++;
  show();
}

// ---------- the robot drawn ----------
const TALL = 482; // the pictures' height; the feet stand at their anchor
// A small thing is shown from nearer, by its place: so many times larger, about this point of the robot (from the middle to
// the right and up from its feet, in its heights).
/** @type {Record<string, [number, number, number]>} */
const CLOSE = {
  top: [1.75, 0, 0.2],
  bottom: [2.1, 0, 0.15],
  feet: [2.4, 0, 0.09],
  bag: [1.6, 0, 0.27],
  back: [1.4, 0, 0.3],
  necklace: [2.1, 0, 0.33],
  tie: [2, 0, 0.3],
  eyes: [2, 0, 0.59],
  head: [1.45, 0, 0.7],
  ears: [1.5, 0, 0.62],
  earrings: [1.5, 0, 0.54],
  above: [1.8, 0, 0.84],
  hands: [2.2, 0.2, 0.2],
  wrists: [2.3, 0.2, 0.24],
  bracelets: [2.3, -0.2, 0.24],
};
/** @type {[number, number, number]} a whole look: all of it, with room for a hat */
const WHOLE = [0.86, 0, 0.5];
/** @type {any} */
let later = 0;
/** @type {Map<HTMLCanvasElement, () => boolean>} drawn as soon as their pictures are here */
const waiting = new Map();
function drawAll() {
  clearTimeout(later);
  for (const [c, draw] of waiting) if (!dialog.open || draw()) waiting.delete(c);
  if (waiting.size) later = setTimeout(drawAll, 100);
}
/**
 * The robot in `wear` seen from `side` on the canvas `c`, w by hh of the page's pixels, its feet `foot` over the canvas's
 * edge; close: see CLOSE.
 */
function robotOn(c, side, wear, w, hh, foot, close = null) {
  waiting.set(c, () => {
    const k = Math.min(3, devicePixelRatio || 1),
      name = `master3d-${side}-stand`,
      fit = ((hh - foot) * k) / PIECES[name].anchor[1],
      s = fit * (close ? close[0] : 1),
      pic = robotPicture(name, wear, TALL * s, true);
    if (!pic) return false;
    const m = pic.meta;
    c.width = Math.round(w * k);
    c.height = Math.round(hh * k);
    const g = c.getContext("2d"),
      x = c.width / 2 - (close ? close[1] * TALL * s : 0),
      y = close ? c.height / 2 + close[2] * TALL * s : c.height - foot * k;
    g.save();
    g.translate(x, y - 3 * s);
    g.scale(1, 0.24);
    const r = 105 * s,
      shade = g.createRadialGradient(0, 0, r * 0.3, 0, 0, r);
    shade.addColorStop(0, "rgb(4 8 20 / 0.5)");
    shade.addColorStop(1, "rgb(4 8 20 / 0)");
    g.fillStyle = shade;
    g.fillRect(-r, -r, 2 * r, 2 * r);
    g.restore();
    g.imageSmoothingQuality = "high";
    g.drawImage(pic, x - m.anchor[0] * s, y - m.anchor[1] * s, m.w * s, m.h * s);
    return !pic.rough; // (a sharper one on its way: drawn again then)
  });
}

// ---------- the left side ----------
const look = /** @type {HTMLCanvasElement} */ (h("canvas", { class: "wd-look", role: "img" })),
  turnLeft = iconButton("Повернуть влево", "M4 4.5v4h4M4.6 8.5A6.2 6.2 0 1 1 4 12"),
  turnRight = iconButton("Повернуть вправо", "M16 4.5v4h-4M15.4 8.5A6.2 6.2 0 1 0 16 12"),
  strip = iconButton(
    "Снять всё",
    "M8.2 5.2A1.8 1.8 0 1 1 10 7v1.2l6.9 4.9c.9.6.4 1.9-.6 1.9H3.7c-1 0-1.5-1.3-.6-1.9L10 8.2",
  ),
  undo = iconButton("Отменить", "M7 4 3.5 7.5 7 11M4 7.5h8a4 4 0 0 1 0 8H8"),
  redo = iconButton("Вернуть", "M13 4l3.5 3.5L13 11M16 7.5H8a4 4 0 0 0 0 8h4");
const turn = d => {
  side = (side + d + SIDES.length) % SIDES.length;
  showLook();
};
// (the robot's own way round: its face goes to the side of the screen the arrow points to)
turnLeft.addEventListener("click", () => turn(-1));
turnRight.addEventListener("click", () => turn(1));
// (the hand turns it too: a side for so many pixels of the way)
const SIDE = 48;
/** @type {number | null} */
let held = null;
look.addEventListener("pointerdown", e => {
  if (e.button) return;
  held = e.clientX;
  look.setPointerCapture(e.pointerId);
});
look.addEventListener("pointermove", e => {
  if (held === null) return;
  const d = Math.trunc((e.clientX - held) / SIDE);
  if (!d) return;
  held += d * SIDE;
  turn(d);
});
for (const end of ["pointerup", "pointercancel"]) look.addEventListener(end, () => (held = null));
const step = d => {
  at = Math.max(0, Math.min(steps.length - 1, at + d));
  show();
  // (no further that way: the button is off, and the focus goes to the other one, not lost to the map under the panel)
  if (undo.disabled && !redo.disabled) redo.focus();
  else if (redo.disabled && !undo.disabled) undo.focus();
};
undo.addEventListener("click", () => step(-1));
redo.addEventListener("click", () => step(1));

strip.classList.add("wd-strip");
strip.addEventListener("click", () => {
  put([]); // (a step as any other: the step back puts it all on again)
  undo.focus();
});

const nameField = (id, label, auto) => {
  const input = /** @type {HTMLInputElement} */ (
      h("input", {
        id: `wd-${id}`,
        name: id,
        type: "text",
        required: "",
        maxlength: String(NAME_MAX),
        autocomplete: auto,
        spellcheck: "false",
        "aria-describedby": `wd-${id}-err`,
      })
    ),
    err = h("small", { class: "wd-err", id: `wd-${id}-err`, role: "alert" });
  const say = text => {
    err.textContent = text;
    input.setAttribute("aria-invalid", String(!!text));
  };
  input.addEventListener("input", () => say(""));
  return {
    input,
    say,
    el: h("div", { class: "wd-field" }, h("label", { for: `wd-${id}` }, label), err, input),
    // (what is wrong with it said over it; true: nothing is)
    ok(empty) {
      const v = tidy(input.value);
      say(!v ? empty : isName(v) ? "" : /[^\p{L}\p{M}'’ʼ. -]/u.test(v) ? "Только буквы" : "Хотя бы две буквы");
      return isName(v);
    },
  };
};
const first = nameField("first", "Имя", "given-name"),
  last = nameField("last", "Фамилия", "family-name"),
  save = h("button", { type: "submit", form: "wd-form", class: "wd-save" }, "Сохранить"),
  back = button("wd-quiet wd-back", "Назад"),
  whoName = h("span"),
  who = h(
    "button",
    { type: "button", class: "wd-quiet wd-who", "aria-expanded": "false", "aria-controls": "wd-form" },
    whoName,
  ),
  find = button("wd-quiet", "Показать на карте"),
  away = button("wd-quiet wd-danger", "Удалить"),
  more = h("div", { class: "wd-more" }, find, away),
  note = h("p", { class: "wd-note" }, "Имя хранится только в этом браузере, другие посетители его не видят."),
  form = h("form", { class: "wd-names", id: "wd-form", novalidate: "" }, first.el, last.el, note, more);
first.input.enterKeyHint = "next";
last.input.enterKeyHint = "done";
let asking = false; // the names are being written, in the colours' place
/** @param {boolean} on */
function naming(on) {
  if (asking === on) return;
  asking = on;
  sidePane.classList.toggle("naming", on);
  who.setAttribute("aria-expanded", String(on));
  if (on) return;
  // (not saved: as they were)
  const p = profile();
  if (p) {
    first.input.value = p.first;
    last.input.value = p.last;
  }
  first.say("");
  last.say("");
}
who.addEventListener("click", () => {
  naming(!asking);
  if (asking) first.input.focus();
});
back.addEventListener("click", () => {
  naming(false);
  save.focus();
});
first.input.addEventListener("keydown", e => {
  if (e.key !== "Enter" || tidy(last.input.value)) return;
  e.preventDefault(); // (on to the surname, not saved yet)
  last.input.focus();
});
form.addEventListener("submit", e => {
  e.preventDefault();
  if (!asking && !profile()) {
    naming(true);
    first.input.focus();
    return;
  }
  const a = first.ok("Напишите имя"),
    b = last.ok("Напишите фамилию");
  if (!a || !b) return void (a ? last : first).input.focus();
  saveMe({ first: tidy(first.input.value), last: tidy(last.input.value), wear: worn() });
  leave();
  showMe();
});
find.addEventListener("click", () => {
  leave();
  showMe();
});
away.addEventListener("click", () => {
  removeMe(); // (the draft stays: taken away by mistake, they are one Save from being back)
  show();
  first.input.focus();
});

// ---------- the colours ----------
const chips = h("div", { class: "wd-chips", role: "group", "aria-label": "Что надето" }),
  dots = h("div", { class: "wd-dots on", role: "group" }),
  paint = h("div", { class: "wd-paint" }, chips, dots);
let chipsOf = "",
  dotsOf = "";
/** What is on, by name, and the colours of one of them. */
function showPaint() {
  const on = worn().map(w => /** @type {NonNullable<ReturnType<typeof partsOf>>} */ (partsOf(w)));
  for (const p of on) liked.set(p.id, p.color);
  // (the one chosen taken off: the top, or whatever else is on)
  const now = on.find(p => p.id === painted) || on.find(p => p.t.on === "top") || on[0];
  painted = now ? now.id : "";
  const ids = on.map(p => p.id).join();
  if (ids !== chipsOf) {
    chipsOf = ids;
    chips.replaceChildren(
      ...on.map(({ t }) => {
        const b = button("wd-chip", t.name, { "data-of": t.id });
        b.addEventListener("click", () => {
          painted = t.id;
          showPaint();
        });
        return b;
      }),
    );
  }
  for (const b of chips.children) {
    b.setAttribute("aria-pressed", String(b.dataset.of === painted));
    if (b.dataset.of === painted) inSight(chips, b);
  }
  if (painted !== dotsOf) {
    dotsOf = painted;
    dots.setAttribute("aria-label", now ? `Цвет: ${now.t.name}` : "Цвет");
    dots.replaceChildren(
      ...(now ? now.t.colors : []).map(color => {
        const name = COLORS[color][0],
          d = button("wd-dot", "", { "aria-label": name, title: name, "data-color": color });
        d.style.setProperty("--dot", shadeOf(now.t, color).split("*")[0]);
        d.addEventListener("click", () => put(putOn(worn(), `${now.id}:${color}`)));
        return d;
      }),
    );
  }
  for (const d of dots.children) d.setAttribute("aria-pressed", String(d.dataset.color === now?.color));
}

// ---------- the right side: the tabs and their tiles ----------
const saying = w => {
  const p = partsOf(w);
  return p ? `${p.t.name}, ${COLORS[p.color][0]}` : "";
};
const nameOf = list => (list.length ? list.map(saying).join("; ") : "без вещей");
// (the colour a thing was last put on in here: taken off and put on again, it is the same)
/** @type {Map<string, string>} */
const liked = new Map();
/** @type {[string, string][]} a tab: its id, its name */
const TABS = [["looks", "Образы"], ...SHELVES.map(([id, name]) => /** @type {[string, string]} */ ([id, name]))];
const tabs = h("div", { class: "wd-tabs", role: "tablist", "aria-label": "Гардероб" }),
  shelf = h("div", { class: "wd-shelf", id: "wd-shelf", role: "tabpanel" });
for (const [id, name] of TABS) {
  const b = button("wd-tab", name, { role: "tab", id: `wd-tab-${id}`, "data-tab": id, "aria-controls": "wd-shelf" });
  b.addEventListener("click", () => openTab(id));
  tabs.append(b);
}
tabs.addEventListener("keydown", e => {
  const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!d) return;
  e.preventDefault();
  const k = TABS.findIndex(t => t[0] === tab);
  openTab(TABS[(k + d + TABS.length) % TABS.length][0]);
  tabs.querySelector(`[data-tab="${tab}"]`).focus();
});
/** @type {(() => void)[]} each tile's look at what is on now */
let marks = [];
// A tile is drawn, and its pictures loaded, once it is scrolled to, or nearly.
/** @type {Map<Element, () => void>} */
const unseen = new Map();
const eye = new IntersectionObserver(
  all => {
    for (const { target, isIntersecting } of all) {
      if (!isIntersecting) continue;
      eye.unobserve(target);
      unseen.get(target)?.();
      unseen.delete(target);
    }
    drawAll();
  },
  // (what is scrolled is the shelf, or on a phone the whole panel)
  /** @type {any} */ ({ scrollMargin: "150px" }),
);
/** @param {HTMLElement} tile @param {() => void} draw */
function whenSeen(tile, draw) {
  if (tile.dataset.seen) return draw();
  unseen.set(tile, () => {
    tile.dataset.seen = "1";
    draw();
  });
  eye.observe(tile);
}
/** A whole look's tile. @param {string} name @param {string[]} wear */
function lookTile(name, wear) {
  const c = h("canvas", { "aria-hidden": "true" }),
    b = button("wd-tile", "");
  b.append(h("span", { class: "wd-pic" }, c), h("span", { class: "wd-name" }, name));
  b.addEventListener("click", () => put(wear));
  marks.push(() => b.setAttribute("aria-pressed", String(same(worn(), wear))));
  whenSeen(b, () => robotOn(c, "front", wear, c.clientWidth, c.clientHeight, 0, WHOLE));
  return b;
}
/** A thing's tile. @param {import("./wear.js").Thing} t */
function thingTile(t) {
  const c = h("canvas", { "aria-hidden": "true" }),
    b = button("wd-tile wd-near", "", { "data-thing": t.id });
  b.append(h("span", { class: "wd-pic" }, c), h("span", { class: "wd-name" }, t.name));
  const isOn = () => partsOf(worn().find(w => w.split(":")[0] === t.id) || "");
  b.addEventListener("click", () => {
    if (isOn()) return put(worn().filter(w => w.split(":")[0] !== t.id));
    painted = t.id;
    put(putOn(worn(), `${t.id}:${liked.get(t.id) || t.colors[0]}`));
  });
  let drawn = "";
  marks.push(() => {
    const on = isOn();
    const color = liked.get(t.id) || t.colors[0];
    b.setAttribute("aria-pressed", String(!!on));
    if (drawn === color) return;
    drawn = color;
    whenSeen(b, () =>
      robotOn(c, t.seen || "front", [`${t.id}:${color}`], c.clientWidth, c.clientHeight, 0, CLOSE[t.on]),
    );
  });
  return b;
}
/** One of a row in its middle, by the row's own scroll: the panel stays where it is. @param {any} row @param {any} b */
function inSight(row, b) {
  row.scrollLeft = b.offsetLeft - row.offsetLeft - (row.clientWidth - b.offsetWidth) / 2;
}
function openTab(id) {
  tab = id;
  for (const b of tabs.children) {
    b.setAttribute("aria-selected", String(b.dataset.tab === id));
    b.tabIndex = b.dataset.tab === id ? 0 : -1;
    if (b.dataset.tab === id) inSight(tabs, b);
  }
  shelf.setAttribute("aria-labelledby", `wd-tab-${id}`);
  marks = [];
  eye.disconnect();
  unseen.clear();
  const places = SHELVES.find(s => s[0] === id)?.[2];
  shelf.replaceChildren(
    ...(places
      ? places.flatMap(([place, name]) => {
          const here = WEAR.filter(t => t.on === place).map(thingTile);
          return here.length && name ? [h("h3", { class: "wd-part" }, name), ...here] : here;
        })
      : LOOKS.map(([name, wear]) => lookTile(name, wear))),
  );
  shelf.scrollTop = 0;
  for (const m of marks) m();
  drawAll();
}

// ---------- the panel ----------
const shut = iconButton("Закрыть", "m5 5 10 10M15 5 5 15");
shut.classList.add("wd-shut");
who.insertAdjacentHTML("beforeend", icon("m12.5 4.5 3 3L7 16H4v-3z").replace(/(width|height)="20"/g, '$1="16"'));
const sidePane = h(
  "div",
  { class: "wd-side" },
  h(
    "header",
    { class: "wd-head" },
    h("h2", { id: "wd-title" }, "Мой персонаж"),
    h("div", { class: "wd-steps" }, strip, undo, redo),
  ),
  h("div", { class: "wd-stage" }, look, h("div", { class: "wd-turn" }, turnLeft, turnRight)),
  who,
  h("div", { class: "wd-foot" }, paint, form),
  h("div", { class: "wd-send" }, back, save),
);
const body = h("div", { class: "wd-body" }, sidePane, h("div", { class: "wd-main" }, tabs, shelf));
const dialog = /** @type {HTMLDialogElement} */ (
  h("dialog", { class: "wardrobe", id: "wardrobe", "aria-labelledby": "wd-title", tabindex: "-1" }, body, shut)
);
shut.addEventListener("click", leave);
// (the map's keys, input.js, are not for what is typed or pressed here)
dialog.addEventListener("keydown", e => e.stopPropagation());
// (Escape, the names being written: back to the colours, not out of the panel)
dialog.addEventListener("cancel", e => {
  if (!asking) return;
  e.preventDefault();
  naming(false);
  save.focus();
});
document.body.append(dialog);
// Shut by a press: the second one of a double press, in the same place, is not for what is under the panel on the map,
// nor what comes after it, the finger's way and its letting go. Told by the time the press itself was made: a phone busy
// with the shutting hears of it late.
let left = -Infinity, // when it was shut by a press
  spot = [0, 0], // where it was pressed last
  deaf = false, // the last press is not the map's
  finger = -1; // ... and its pointer, while it is down
function leave() {
  left = performance.now();
  dialog.close();
}
const hush = e => {
  e.stopPropagation();
  e.preventDefault();
};
addEventListener(
  "pointerdown",
  e => {
    if (!e.isTrusted) return;
    deaf = !dialog.open && e.timeStamp - left < 500 && Math.hypot(e.clientX - spot[0], e.clientY - spot[1]) < 40;
    finger = deaf ? e.pointerId : -1;
    if (deaf) hush(e);
    else if (dialog.open) spot = [e.clientX, e.clientY];
  },
  true,
);
for (const t of ["pointermove", "pointerup", "pointercancel"])
  addEventListener(
    t,
    e => {
      if (/** @type {PointerEvent} */ (e).pointerId !== finger) return;
      hush(e);
      if (t !== "pointermove") finger = -1;
    },
    true,
  );
// (by a key, or by a script: no place of its own, detail 0)
for (const t of ["click", "dblclick"])
  addEventListener(t, e => deaf && e.isTrusted && /** @type {MouseEvent} */ (e).detail && hush(e), true);
morph(dialog, { from: () => document.getElementById("settings-btn"), shown: () => dialog.open });
// (whatever makes the robot's place larger or smaller: the window, a name's error on two lines)
new ResizeObserver(() => dialog.open && showLook()).observe(look);

function showLook() {
  const { width, height } = look.getBoundingClientRect();
  robotOn(look, SIDES[side], worn(), width, height, 26);
  look.setAttribute("aria-label", `Ваш робот: ${nameOf(worn())}`);
  drawAll();
}
function show() {
  undo.disabled = at === 0;
  redo.disabled = at === steps.length - 1;
  strip.disabled = !worn().length;
  const p = profile();
  more.hidden = who.hidden = !p;
  note.hidden = !!p;
  if (p) whoName.textContent = fullName(p);
  showPaint();
  for (const m of marks) m();
  showLook(); // (draws the tiles that have changed too)
}
/** The panel opened, with the profile as it is kept (none yet: a bare robot and a name to write). */
function open() {
  const p = profile();
  steps = [p ? p.wear : []];
  at = 0;
  side = 0;
  if (p) {
    first.input.value = p.first;
    last.input.value = p.last;
  }
  naming(false);
  painted = "";
  dialog.inert = false; // (opened again while it still goes back into its button, morph.js)
  dialog.showModal();
  openTab("looks");
  show();
  dialog.focus();
}

// ---------- its address ----------
const here = () => !!history.state?.wardrobe;
/** This page's address, with the panel open or without. @param {boolean} on */
function address(on) {
  const u = new URL(location.href);
  if (on) u.searchParams.set("wardrobe", "");
  else u.searchParams.delete("wardrobe");
  u.search = u.search.replace(/=(?=&|$)/g, "");
  return u;
}
function enter() {
  try {
    if (!here()) history.pushState({ ...history.state, wardrobe: true }, "", address(true));
  } catch {
    /* a file:// page: the panel without an address */
  }
}
/** The panel opened from the settings: a step on in the history. */
export function openWardrobe() {
  enter();
  open();
}
// (shut by its button, Escape or Save: the step back is made here; shut by "back" itself, it is made already. Both the
// word that it is shut and the step come a moment later, on a busy phone after the next press: one step only for each
// shutting, and none once it is open again, else the page itself was left)
let undone = false, // shut by "back"
  leaving = false; // a step back made here, on its way
dialog.addEventListener("close", () => {
  const made = undone || leaving;
  undone = false;
  if (made || dialog.open || !here()) return;
  leaving = true;
  history.back();
});
if (PROFILE) {
  addEventListener("popstate", () => {
    const ours = leaving;
    leaving = false;
    if (here() === dialog.open) return;
    if (!dialog.open) return void open();
    if (ours) return void enter(); // (opened again before the step back was made)
    undone = true;
    dialog.close();
  });
  if (new URLSearchParams(location.search).has("wardrobe")) {
    // (come by the link: the map is put behind it, for "back" to have where to go; loaded anew, it is there already)
    if (!here())
      try {
        history.replaceState(history.state, "", address(false));
      } catch {
        /* a file:// page */
      }
    enter();
    const up = () => {
      const boot = document.getElementById("boot");
      if (boot && !boot.classList.contains("done")) return void setTimeout(up, 100);
      if (here() && !dialog.open) open();
    };
    up();
  }
}
