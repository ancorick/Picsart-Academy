// @ts-nocheck
// Admin panel: place, move, resize and delete walls, benches and tables on the map by hand.
// Items are saved in this browser (localStorage); Export / Import moves them to another one.
import { ITEM_TYPES, S, defaultItems, customObject, fixItems } from "../config/plan/floors";

// The key changes with every new default layout; the earlier versions stay in the browser untouched.
const KEY = "office-floor-items-v28";
const SNAP = 0.1; // metres
const snap = v => Math.round(v / SNAP) * SNAP;
const r2 = v => Math.round(v * 100) / 100;

const h = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === "class") n.className = v;
    else n.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) n.append(c);
  return n;
};

function load(key) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || "null");
    if (Array.isArray(raw)) return fixItems(raw).filter(valid);
  } catch (e) {
    /* fall through */
  }
  return null;
}
const valid = it =>
  it && ITEM_TYPES[it.type] && [it.x, it.y, it.L, it.D].every(Number.isFinite) && it.L > 0 && it.D > 0;

// opts: key (localStorage key), defaults (the standard items), title (the panel header), temporary (nothing is kept in
// the browser: the changes last until the page is reloaded, then the standard layout is back). The defaults are the first floor's.
export function createEditor(getHouse, opts = {}) {
  const key = opts.key || KEY,
    defaults = opts.defaults || defaultItems,
    title = opts.title || "Админ · редактор карты";
  const temporary = !!opts.temporary;
  let items = (!temporary && load(key)) || defaults();
  let open = false,
    mode = "select",
    type = "white",
    sel = null,
    drag = null,
    seq = 0;
  const history = [];
  const body = h("div", { class: "ha-body" });
  const close = h("button", { type: "button", class: "ha-close", "aria-label": "Закрыть админ-панель" }, "×");
  const el = h(
    "section",
    { class: "house-admin", "aria-label": "Админ-панель", hidden: true },
    h("div", { class: "ha-head" }, h("b", {}, title), close),
    body,
  );
  close.addEventListener("click", () => toggle(false));

  const newId = () => {
    let id;
    do id = `i${Date.now().toString(36)}${++seq}`;
    while (items.some(i => i.id === id));
    return id;
  };
  const get = id => items.find(i => i.id === id);
  const house = () => getHouse();
  const snapshot = () => {
    history.push(JSON.stringify(items));
    if (history.length > 60) history.shift();
  };

  // quick: while an item is dragged, the walking grid is not rebuilt at every step (it is on drop)
  function commit(save = true, quick = false) {
    const hs = house();
    if (hs)
      hs.setCustom(
        items.map(it => customObject(it, hs.layout)),
        quick,
      );
    if (save && !temporary) {
      try {
        localStorage.setItem(key, JSON.stringify(items));
      } catch (e) {
        /* storage full or blocked */
      }
    }
  }
  function select(id) {
    sel = id;
    const hs = house();
    if (hs) hs.setSelected(id);
    const it = id && get(id);
    if (it) type = it.type;
    paint();
  }
  function ghostOf(item) {
    const hs = house();
    if (hs) hs.setGhost(item ? { ...customObject(item, hs.layout), custom: false, id: "ghost" } : null);
  }

  // The item a drag from (x0, y0) to (x, y) makes, or null while it is too small.
  function shape(x0, y0, x, y) {
    const t = ITEM_TYPES[type];
    if (t.mode === "sprite") return { type, x: x0, y: y0, L: t.L, D: t.D };
    if (t.mode === "rect") {
      const dx = Math.abs(x - x0),
        dy = Math.abs(y - y0);
      if (dx < 0.3 && dy < 0.3)
        return { type, x: x0, y: y0, L: t.L || t.size, D: t.D || t.size, ...(t.seats ? { seats: t.seats } : {}) };
      // (a side drawn shorter than 0.2 m keeps the standard size, centred on where the drag started: a drag along one
      // direction drew nothing at all)
      const L = dx < 0.2 ? t.L || t.size : dx,
        D = dy < 0.2 ? t.D || t.size : dy;
      return {
        type,
        x: dx < 0.2 ? x0 : (x0 + x) / 2,
        y: dy < 0.2 ? y0 : (y0 + y) / 2,
        L,
        D,
        ...(t.seats ? { seats: t.seats } : {}),
      };
    }
    const dx = Math.abs(x - x0),
      dy = Math.abs(y - y0);
    if (Math.max(dx, dy) < 0.3) return null;
    return dx >= dy ? { type, x: (x0 + x) / 2, y: y0, L: dx, D: t.t } : { type, x: x0, y: (y0 + y) / 2, L: t.t, D: dy };
  }
  const metres = ev => [snap(ev.i / S), snap(ev.j / S)];

  const hook = {
    active: () => open,
    cursor: () => (mode === "draw" ? "crosshair" : "default"),
    // in draw mode a single object follows the pointer so you see where it will stand
    hover(ev) {
      if (mode !== "draw" || !ev || ITEM_TYPES[type].mode === "line") return ghostOf(null);
      const [x, y] = metres(ev);
      ghostOf(shape(x, y, x, y));
    },
    down(ev) {
      const [x, y] = metres(ev);
      if (mode === "draw") {
        drag = { kind: "draw", x0: x, y0: y };
        ghostOf(shape(x, y, x, y));
        return true;
      }
      if (!ev.hit) {
        select(null);
        return false;
      }
      const it = get(ev.hit);
      select(it.id);
      drag = { kind: "move", dx: ev.i / S - it.x, dy: ev.j / S - it.y, moved: false };
      return true;
    },
    move(ev) {
      if (!drag) return;
      const [x, y] = metres(ev);
      if (drag.kind === "draw")
        return ghostOf(
          shape(
            drag.x0,
            drag.y0,
            ITEM_TYPES[type].mode === "sprite" ? drag.x0 : x,
            ITEM_TYPES[type].mode === "sprite" ? drag.y0 : y,
          ),
        );
      const it = get(sel);
      if (!it) return;
      const nx = r2(snap(ev.i / S - drag.dx)),
        ny = r2(snap(ev.j / S - drag.dy));
      if (nx === it.x && ny === it.y) return;
      if (!drag.moved) {
        snapshot();
        drag.moved = true;
      }
      it.x = nx;
      it.y = ny;
      commit(false, true);
    },
    up(ev) {
      if (!drag) return;
      const d = drag;
      drag = null;
      if (d.kind === "draw") {
        const t = ITEM_TYPES[type],
          [x, y] = metres(ev),
          s = t.mode === "sprite" ? shape(d.x0, d.y0, d.x0, d.y0) : shape(d.x0, d.y0, x, y);
        ghostOf(null);
        if (s) {
          snapshot();
          items.push({ id: newId(), ...s, x: r2(s.x), y: r2(s.y), L: r2(s.L), D: r2(s.D) });
          commit();
          select(items[items.length - 1].id);
        }
        return;
      }
      if (d.moved) {
        commit();
        paint();
      }
    },
  };

  function field(label, key, it, step = 0.05, placeholder = "") {
    const input = h("input", {
      type: "number",
      step: String(step),
      value: it[key] ?? "",
      placeholder,
      "aria-label": label,
    });
    input.addEventListener("change", () => {
      const v = input.value === "" ? undefined : Number(input.value);
      if (
        key === "H"
          ? v !== undefined && !(v > 0)
          : key === "lift"
            ? v !== undefined && !Number.isFinite(v)
            : !(v > 0) && key !== "x" && key !== "y"
      )
        return paint();
      if (key !== "H" && key !== "lift" && !Number.isFinite(v)) return paint();
      snapshot();
      if (v === undefined) delete it[key];
      else it[key] = v;
      commit();
      paint();
    });
    return h("label", {}, h("span", {}, label), input);
  }

  function undo() {
    const last = history.pop();
    if (!last) return;
    items = JSON.parse(last);
    if (sel && !get(sel)) sel = null;
    commit();
    select(sel);
  }
  function remove() {
    if (!sel) return;
    snapshot();
    items = items.filter(i => i.id !== sel);
    commit();
    select(null);
  }

  function paint() {
    const it = sel && get(sel);
    const groups = [...new Set(Object.values(ITEM_TYPES).map(t => t.group))];
    const typeSel = h(
      "select",
      { "aria-label": "Тип" },
      groups.map(g =>
        h(
          "optgroup",
          { label: g },
          Object.entries(ITEM_TYPES)
            .filter(([, t]) => t.group === g)
            .map(([k, t]) => h("option", { value: k, ...(k === type ? { selected: true } : {}) }, t.name)),
        ),
      ),
    );
    typeSel.addEventListener("change", () => {
      type = typeSel.value;
      if (it) {
        snapshot();
        it.type = type;
        commit();
      }
      paint();
    });
    const modeBtn = (id, text, tip) => {
      const b = h("button", { type: "button", class: "ha-btn", "aria-pressed": String(mode === id), title: tip }, text);
      b.addEventListener("click", () => {
        mode = id;
        ghostOf(null);
        paint();
      });
      return b;
    };
    const btn = (text, fn, cls = "") => {
      const b = h("button", { type: "button", class: `ha-btn ${cls}`.trim() }, text);
      b.addEventListener("click", fn);
      return b;
    };
    const t = ITEM_TYPES[type];
    const io = h("textarea", {
      class: "ha-io",
      rows: "5",
      spellcheck: "false",
      "aria-label": "JSON",
      placeholder: "JSON для импорта или результат экспорта",
    });
    body.replaceChildren(
      h(
        "div",
        { class: "ha-modes" },
        modeBtn("select", "Выбрать и двигать", "Клик по предмету выбирает его, перетаскивание двигает"),
        modeBtn("draw", "Рисовать", "Тяните мышью по карте"),
      ),
      h("label", { class: "ha-type" }, h("span", {}, "Тип"), typeSel),
      h(
        "p",
        { class: "ha-hint" },
        mode === "draw"
          ? t.mode === "line"
            ? "Тяните мышью по карте: появится полоса нужной длины. Направление выбирается по большему сдвигу."
            : t.mode === "rect"
              ? "Клик ставит предмет стандартного размера, перетаскивание рисует прямоугольник."
              : t.wall
                ? "Клик ставит декор на стену. Повернуть переключает северную и западную стену, подъём меняется в панели."
                : "Клик ставит предмет. Размер, поворот и положение меняются в панели."
          : "Клик по предмету выбирает его, тянуть можно мышью, стрелки двигают на 0.1 м (Shift ×5). Пустое место тянет карту. Shift или правая кнопка тянут карту всегда.",
      ),
      it
        ? h(
            "div",
            { class: "ha-sel" },
            h("b", {}, `${ITEM_TYPES[it.type].name}`),
            h(
              "div",
              { class: "ha-fields" },
              field("X, м", "x", it),
              field("Y, м", "y", it),
              field("Длина, м", "L", it),
              field("Ширина, м", "D", it),
              ITEM_TYPES[it.type].seats
                ? field("Ноутбуков с каждой стороны", "seats", it, 1, String(ITEM_TYPES[it.type].seats))
                : null,
              ITEM_TYPES[it.type].mode !== "sprite"
                ? field("Высота", "H", it, 1, String(ITEM_TYPES[it.type].H))
                : ITEM_TYPES[it.type].wall
                  ? field("Подъём", "lift", it, 1, String(ITEM_TYPES[it.type].lift))
                  : null,
            ),
            h(
              "div",
              { class: "ha-row" },
              btn("Повернуть", () => {
                snapshot();
                [it.L, it.D] = [it.D, it.L];
                if (ITEM_TYPES[it.type].mode === "sprite") it.flip = !it.flip;
                commit();
                paint();
              }),
              btn("Дублировать", () => {
                snapshot();
                const c = { ...it, id: newId(), x: r2(it.x + 0.5), y: r2(it.y + 0.5) };
                items.push(c);
                commit();
                select(c.id);
              }),
              btn("Удалить", remove, "danger"),
            ),
          )
        : h("p", { class: "ha-hint" }, "Ничего не выбрано."),
      temporary &&
        h(
          "p",
          { class: "ha-hint" },
          "Изменения временные: после перезагрузки страницы вернётся стандартная расстановка.",
        ),
      h(
        "div",
        { class: "ha-list-head" },
        h("b", {}, `Предметы · ${items.length}`),
        btn("Отменить", undo),
        btn("Сбросить", () => {
          if (!confirm("Вернуть стандартную расстановку? Ваши предметы пропадут.")) return;
          snapshot();
          items = defaults();
          commit();
          select(null);
        }),
      ),
      h(
        "ol",
        { class: "ha-list" },
        items.map((i, n) => {
          const b = h(
            "button",
            { type: "button", class: "ha-item", "aria-current": String(i.id === sel) },
            `${n + 1}. ${ITEM_TYPES[i.type].name} · ${r2(i.x)}, ${r2(i.y)}`,
          );
          b.addEventListener("click", () => select(i.id));
          return h("li", {}, b);
        }),
      ),
      h(
        "div",
        { class: "ha-row" },
        btn("Экспорт", () => {
          io.value = JSON.stringify(items, null, 1);
          io.select();
          if (navigator.clipboard) navigator.clipboard.writeText(io.value).catch(() => {});
        }),
        btn("Импорт", () => {
          try {
            const data = JSON.parse(io.value);
            if (!Array.isArray(data) || !data.every(valid)) throw new Error("bad");
            snapshot();
            items = data.map(i => ({ ...i, id: i.id || newId() }));
            commit();
            select(null);
          } catch (e) {
            io.value = "Не получилось: нужен JSON-список предметов с type, x, y, L, D.";
          }
        }),
      ),
      io,
    );
  }

  // Keyboard: Delete removes, arrows nudge, Ctrl+Z undoes, Escape deselects. Capture phase, so the map's own
  // arrow-key panning does not also fire.
  function onKey(e) {
    if (!open || el.hidden || !el.getClientRects().length || e.altKey || e.metaKey) return;
    if (e.target.closest && e.target.closest("input, textarea, select")) return;
    const it = sel && get(sel);
    const step = (e.shiftKey ? 5 : 1) * SNAP;
    const arrows = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (e.ctrlKey && e.key.toLowerCase() === "z") {
      e.preventDefault();
      return undo();
    }
    if (e.ctrlKey) return;
    if (it && arrows[e.key]) {
      e.preventDefault();
      snapshot();
      it.x = r2(it.x + arrows[e.key][0]);
      it.y = r2(it.y + arrows[e.key][1]);
      commit();
      return paint();
    }
    if (it && (e.key === "Delete" || e.key === "Backspace")) {
      e.preventDefault();
      return remove();
    }
    if (e.key === "Escape" && sel) {
      e.preventDefault();
      select(null);
    }
  }
  window.addEventListener("keydown", onKey, true);

  function toggle(on = !open) {
    open = on;
    el.hidden = !on;
    if (button) button.setAttribute("aria-expanded", String(on));
    const hs = house();
    if (hs) {
      hs.setEditor(on ? hook : null);
      if (!on) {
        hs.setGhost(null);
        hs.setSelected(null);
      }
    }
    if (on) {
      commit(false);
      paint();
    } else {
      sel = null;
      drag = null;
    }
  }
  let button = null;
  const setButton = b => {
    button = b;
    b.setAttribute("aria-expanded", "false");
  };
  // Called once the map exists: puts the saved items on it.
  const attach = () => commit(false);
  const destroy = () => window.removeEventListener("keydown", onKey, true);
  return { el, toggle, setButton, attach, destroy };
}
