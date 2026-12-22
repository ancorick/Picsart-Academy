// @ts-check
// "My person" (FEATURES.profile, me.js): a panel over the whole screen, opened from the settings (settings.js). At the
// left the robot, large, as it would be, turned round by its buttons, with a step back and a step forward; under it the
// name and the surname, both asked for, and Save. At the right, by tabs, what there is to put on, each on a tile of its
// own on the robot itself: whole looks, then the things of wear.js's list one by one (a new line there is a tile here).
// A tile pressed is put on, pressed again it is taken off; what cannot be worn with it comes off. Under what is on, its
// five colours. The steps back and forward go over the colours too.
// Nothing changes on the map before Save; shut without it, all is as it was.
import { PIECES } from "../house-pieces.js";
import { robotPicture } from "./pictures.js";
import { WEAR, LOOKS, SHELVES, COLORS, partsOf, shadeOf, putOn, asWorn } from "./wear.js";
import { NAME_MAX, profile, tidy, isName, saveMe, showMe, removeMe } from "./me.js";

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
let at = 0,
  side = 0, // (which way it is turned: one of SIDES)
  tab = "looks";
const worn = () => steps[at];
const SIDES = ["front", "front-right", "right", "back-right", "back", "back-left", "left", "front-left"];
function put(list) {
  const next = asWorn(list);
  if (same(next, worn())) return;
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
  top: [1.35, 0, 0.42],
  bottom: [1.55, 0, 0.26],
  feet: [1.9, 0, 0.17],
  bag: [1.35, 0, 0.36],
  back: [1.35, 0, 0.42],
  necklace: [1.8, 0, 0.42],
  tie: [1.6, 0, 0.42],
  eyes: [1.3, 0, 0.64],
  head: [1.3, 0, 0.68],
  ears: [1.25, 0, 0.66],
  earrings: [1.3, 0, 0.62],
  above: [1.25, 0, 0.72],
};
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
  undo = iconButton("Отменить", "M7 4 3.5 7.5 7 11M4 7.5h8a4 4 0 0 1 0 8H8"),
  redo = iconButton("Вернуть", "M13 4l3.5 3.5L13 11M16 7.5H8a4 4 0 0 0 0 8h4");
const turn = d => {
  side = (side + d + SIDES.length) % SIDES.length;
  showLook();
};
// (the robot's own way round: its face goes to the side of the screen the arrow points to)
turnLeft.addEventListener("click", () => turn(-1));
turnRight.addEventListener("click", () => turn(1));
const step = d => {
  at = Math.max(0, Math.min(steps.length - 1, at + d));
  show();
  // (no further that way: the button is off, and the focus goes to the other one, not lost to the map under the panel)
  if (undo.disabled && !redo.disabled) redo.focus();
  else if (redo.disabled && !undo.disabled) undo.focus();
};
undo.addEventListener("click", () => step(-1));
redo.addEventListener("click", () => step(1));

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
    el: h("div", { class: "wd-field" }, h("label", { for: `wd-${id}` }, label), input, err),
    // (what is wrong with it said under it; true: nothing is)
    ok(empty) {
      const v = tidy(input.value);
      say(!v ? empty : isName(v) ? "" : "Только буквы, хотя бы две");
      return isName(v);
    },
  };
};
const first = nameField("first", "Имя", "given-name"),
  last = nameField("last", "Фамилия", "family-name"),
  save = h("button", { type: "submit", form: "wd-form", class: "wd-save" }, "Сохранить"),
  find = button("wd-quiet", "Показать на карте"),
  away = button("wd-quiet", "Удалить"),
  more = h("div", { class: "wd-more" }, find, away),
  form = h("form", { class: "wd-names", id: "wd-form", novalidate: "" }, first.el, last.el);
form.addEventListener("submit", e => {
  e.preventDefault();
  const a = first.ok("Напишите имя"),
    b = last.ok("Напишите фамилию");
  if (!a || !b) return void (a ? last : first).input.focus();
  saveMe({ first: tidy(first.input.value), last: tidy(last.input.value), wear: worn() });
  dialog.close();
  showMe();
});
find.addEventListener("click", () => {
  dialog.close();
  showMe();
});
away.addEventListener("click", () => {
  removeMe(); // (the draft stays: taken away by mistake, they are one Save from being back)
  show();
  first.input.focus();
});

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
/** A whole look's tile. @param {string} name @param {string[]} wear */
function lookTile(name, wear) {
  const c = h("canvas", { "aria-hidden": "true" }),
    b = button("wd-tile wd-hill", "");
  b.append(h("span", { class: "wd-pic" }, c), h("span", { class: "wd-name" }, name));
  b.addEventListener("click", () => put(wear));
  marks.push(() => b.setAttribute("aria-pressed", String(same(worn(), wear))));
  robotOn(c, "front", wear, 150, 160, 14);
  return b;
}
/** A thing's tile, its colours under it while it is on. @param {import("./wear.js").Thing} t */
function thingTile(t) {
  const c = h("canvas", { "aria-hidden": "true" }),
    b = button("wd-tile", "", { "data-thing": t.id });
  b.append(h("span", { class: "wd-pic" }, c), h("span", { class: "wd-name" }, t.name));
  const isOn = () => partsOf(worn().find(w => w.split(":")[0] === t.id) || "");
  b.addEventListener("click", () =>
    put(
      isOn()
        ? worn().filter(w => w.split(":")[0] !== t.id)
        : putOn(worn(), `${t.id}:${liked.get(t.id) || t.colors[0]}`),
    ),
  );
  const dots = t.colors.map(color => {
    const d = button("wd-dot", "", { "aria-label": COLORS[color][0], title: COLORS[color][0], "data-color": color });
    d.style.setProperty("--dot", shadeOf(t, color).split("*")[0]);
    d.addEventListener("click", () => put(putOn(worn(), `${t.id}:${color}`)));
    return d;
  });
  const row = h("div", { class: "wd-dots", role: "group", "aria-label": `Цвет: ${t.name}` }, ...dots);
  let drawn = "";
  marks.push(() => {
    const on = isOn();
    if (on) liked.set(t.id, on.color);
    const color = liked.get(t.id) || t.colors[0];
    b.setAttribute("aria-pressed", String(!!on));
    row.classList.toggle("on", !!on);
    for (const d of dots) d.setAttribute("aria-pressed", String(!!on && d.dataset.color === color));
    if (drawn === color) return;
    drawn = color;
    robotOn(c, t.seen || "front", [`${t.id}:${color}`], 172, 184, 14, CLOSE[t.on]);
  });
  return h("div", { class: "wd-item" }, b, row);
}
function openTab(id) {
  tab = id;
  for (const b of tabs.children) {
    b.setAttribute("aria-selected", String(b.dataset.tab === id));
    b.tabIndex = b.dataset.tab === id ? 0 : -1;
    if (b.dataset.tab === id) b.scrollIntoView({ block: "nearest", inline: "center" });
  }
  shelf.setAttribute("aria-labelledby", `wd-tab-${id}`);
  marks = [];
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
const dialog = /** @type {HTMLDialogElement} */ (
  h(
    "dialog",
    { class: "wardrobe", id: "wardrobe", "aria-labelledby": "wd-title", tabindex: "-1" },
    h("header", { class: "wd-head" }, h("h2", { id: "wd-title" }, "Мой персонаж"), tabs, shut),
    h(
      "div",
      { class: "wd-side" },
      h("div", { class: "wd-stage" }, look, h("div", { class: "wd-tools" }, turnLeft, turnRight, h("i"), undo, redo)),
      form,
      h("div", { class: "wd-send" }, save),
      more,
      h("p", { class: "wd-note" }, "Профиль хранится только в этом браузере. Другие посетители его не видят."),
    ),
    shelf,
  )
);
shut.addEventListener("click", () => dialog.close());
// (the map's keys, input.js, are not for what is typed or pressed here)
dialog.addEventListener("keydown", e => e.stopPropagation());
document.body.append(dialog);
addEventListener("resize", () => dialog.open && showLook());

function showLook() {
  const { width, height } = look.getBoundingClientRect();
  robotOn(look, SIDES[side], worn(), width, height, 16);
  look.setAttribute("aria-label", `Ваш робот: ${nameOf(worn())}`);
  drawAll();
}
function show() {
  undo.disabled = at === 0;
  redo.disabled = at === steps.length - 1;
  more.hidden = !profile();
  for (const m of marks) m();
  showLook(); // (draws the tiles that have changed too)
}
/** The panel opened, with the profile as it is kept (none yet: a bare robot and a name to write). */
export function openWardrobe() {
  const p = profile();
  steps = [p ? p.wear : []];
  at = 0;
  side = 0;
  if (p) {
    first.input.value = p.first;
    last.input.value = p.last;
  }
  first.say("");
  last.say("");
  dialog.showModal();
  dialog.scrollTop = 0;
  openTab("looks");
  show();
  // (not on a phone: its keyboard would come up at once)
  if (!p && matchMedia("(hover: hover)").matches) first.input.focus();
  else dialog.focus();
}
