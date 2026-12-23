// The furniture's editor («Админ») by a real mouse and real keys: every type drawn, an item dragged and walked round, its
// numbers and its keys, undo to the beginning, the list out and in as text, a chair taken from under somebody, the other
// floor with the panel open, the pointer at each of the four turns. (Its buttons alone: editor.mjs.)
// What the editor has is read from its own panel and from the floor made of it (__office.world.L), never from its store.
import { sleep } from "../lib/chrome.mjs";

const PANEL = ".house-admin:not([hidden])";
const CTRL = { modifiers: 2 },
  SHIFT = { modifiers: 8 };

/** The editor's hand. */
function editing(p) {
  const e = {
    rev: () => p.eval(`__office.world.rev`),
    /** what `act` does makes the floor anew */
    async made(act) {
      const was = await e.rev();
      await act();
      return (await p.waitFor(e.rev, v => v !== was, 8000)) !== was;
    },
    /** a real press in the middle of the panel's thing: a selector, and its words when there are several */
    async on(selector, words = "") {
      const at = await p.json(`(() => {
        const el = [...document.querySelectorAll(${JSON.stringify(selector)})].find(b => b.textContent.includes(${JSON.stringify(words)}) && b.getClientRects().length);
        if (!el) return null;
        el.scrollIntoView({ block: "center" });
        const r = el.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
        return { x, y, free: el.contains(document.elementFromPoint(x, y)) };
      })()`);
      if (!at?.free) throw new Error(`the panel's ${selector} "${words}" cannot be pressed: ${JSON.stringify(at)}`);
      await p.click(at.x, at.y);
    },
    async toggle(on) {
      await e.on("[data-act=admin]");
      await p.waitFor(() => p.eval(`!!document.querySelector("${PANEL}")`), v => v === on, 5000);
      await sleep(350); // (it grows out of its button, and goes back into it)
    },
    async open(n) {
      await p.home(n);
      await e.toggle(true);
    },
    mode: words => e.on(`${PANEL} .ha-modes button`, words),
    /** The list of types: its own window is the system's, no page's mouse reaches it. */
    type: id => p.eval(`(() => { const s = document.querySelector("${PANEL} select"); s.focus(); s.value = ${JSON.stringify(id)}; s.dispatchEvent(new Event("change", { bubbles: true })); return s.value; })()`),
    list: () => p.json(`[...document.querySelectorAll("${PANEL} .ha-item")].map(b => b.textContent)`),
    /** the item chosen: its name, its numbers by their labels; null: none */
    chosen: () =>
      p.json(`(() => { const s = document.querySelector("${PANEL} .ha-sel");
        return s && { name: s.querySelector("b").textContent, ...Object.fromEntries([...s.querySelectorAll("input")].map(i => [i.ariaLabel, i.value === "" ? null : +i.value])) }; })()`),
    /** the field of that label, all in it selected */
    async field(label) {
      await e.on(`${PANEL} .ha-fields label`, label);
      await p.eval(`document.activeElement.select(); 1`);
    },
    write: text => p.send("Input.insertText", { text }),
    enter: () => p.press("Enter", "Enter", 13, { text: "\r" }),
    undo: () => p.press("z", "KeyZ", 90, CTRL),
    async text() {
      await e.on(`${PANEL} button`, "Экспорт");
      return p.eval(`document.querySelector("${PANEL} textarea").value`);
    },
    async take(text) {
      await e.on(`${PANEL} textarea`);
      await p.eval(`document.activeElement.select(); 1`);
      await e.write(text);
      await e.on(`${PANEL} button`, "Импорт");
    },
    io: () => p.eval(`document.querySelector("${PANEL} textarea").value`),
    /** a metre of the plan on the screen */
    async at(x, y, h = 0) {
      const [X, Y] = await p.json(`__office.project(${x} * __office.M, ${y} * __office.M, ${h})`);
      return { x: X, y: Y };
    },
    /** `n` places of the plan with nothing round them, seen, and the map under the pointer there: mx, my metres, x, y the screen's. gap: from one to the next */
    free: (n, room = 1.3, gap = 3) =>
      p.json(`(() => {
        const o = __office, { M } = o, L = o.world.L, got = [];
        const inRoom = (x, y) => L.rooms.some(r => (x - ${room}) * M > r.i0 && (x + ${room}) * M < r.i0 + r.w && (y - ${room}) * M > r.j0 && (y + ${room}) * M < r.j0 + r.d);
        for (let y = 1; y < 60 && got.length < ${n}; y += 0.5) for (let x = 1; x < 80 && got.length < ${n}; x += 0.5) {
          if (got.some(g => Math.hypot(g.mx - x, g.my - y) < ${gap}) || !inRoom(x, y)) continue;
          if (L.objects.some(q => Math.abs(q.ci / M - x) < q.L / M / 2 + ${room} && Math.abs(q.cj / M - y) < q.D / M / 2 + ${room})) continue;
          const [X, Y] = o.project(x * M, y * M);
          if (X > 60 && Y > 90 && document.elementFromPoint(X, Y)?.closest("#map")) got.push({ mx: x, my: y, x: X, y: Y });
        }
        return got;
      })()`),
    object: id => p.json(`__office.world.L.objects.find(o => o.id === ${JSON.stringify(id)}) ?? null`),
    /** the item of that number in the panel's list, from 0, pressed there */
    async item(k) {
      await p.eval(`document.querySelectorAll("${PANEL} .ha-item")[${k}].dataset.pressed = "yes"; 1`);
      await e.on(`${PANEL} .ha-item[data-pressed]`);
      await p.eval(`delete document.querySelector("${PANEL} [data-pressed]").dataset.pressed; 1`);
    },
    async drag(from, to, steps = 6) {
      await p.move(from.x, from.y);
      await p.mouse("mousePressed", from.x, from.y, { buttons: 1, clickCount: 1 });
      for (let k = 1; k <= steps; k++) await p.mouse("mouseMoved", from.x + ((to.x - from.x) * k) / steps, from.y + ((to.y - from.y) * k) / steps, { buttons: 1 });
      await p.mouse("mouseReleased", to.x, to.y, { clickCount: 1 });
    },
  };
  return e;
}
const arrow = (p, way, more) => p.press(`Arrow${way}`, `Arrow${way}`, { Left: 37, Up: 38, Right: 39, Down: 40 }[way], more);
const near = (a, b, by = 0.011) => Math.abs(a - b) < by;

/** The map round a point kept by a name; and how many of its pixels are not as they were in another one. */
const KEEP = (name, x, y) => `(() => {
  const c = __office.shot(), k = c.width / innerWidth, d = c.getContext("2d").getImageData((${x} - 60) * k, (${y} - 90) * k, 120 * k, 130 * k).data;
  (window.__near ??= {})[${JSON.stringify(name)}] = d;
  return 1;
})()`;
const CHANGED = (a, b) => `(() => {
  const x = __near[${JSON.stringify(a)}], y = __near[${JSON.stringify(b)}];
  let n = 0;
  for (let k = 0; k < x.length; k += 4) if (Math.abs(x[k] - y[k]) + Math.abs(x[k + 1] - y[k + 1]) + Math.abs(x[k + 2] - y[k + 2]) > 24) n++;
  return n;
})()`;
/**
 * Life goes on by its own steps, whatever the computer: the longest way made in one of them (tiles, by whom), who came
 * into the box of that item (those in it from the start aside), how many passed beside it, who sits where there is no seat.
 */
const LIFE = (seconds, id = null) => `(() => {
  const o = __office, L = o.world.L, box = L.objects.find(q => q.id === ${JSON.stringify(id)}), at = new Map(), inside = new Set(), into = new Set(), beside = new Set(), air = new Set();
  const far = { by: 0, who: "" };
  const deep = (r, d) => box && Math.abs(r.i - box.ci) < box.L / 2 - d && Math.abs(r.j - box.cj) < box.D / 2 - d;
  for (const r of o.world.robots) { at.set(r.key, r); if (deep(r, 0.1)) inside.add(r.key); }
  for (let k = 0; k < ${seconds} * 10; k++) {
    o.step(0.1);
    for (const r of o.world.robots) {
      const was = at.get(r.key), by = was && !was.out && !r.out ? Math.hypot(r.i - was.i, r.j - was.j) : 0;
      if (by > far.by) Object.assign(far, { by, who: r.key });
      at.set(r.key, r);
      if (!deep(r, 0.1)) inside.delete(r.key);
      else if (!inside.has(r.key)) into.add(r.key);
      if (r.moving && deep(r, -1.5)) beside.add(r.key);
      if (r.seat && !r.moving && !L.places.some(q => Math.hypot(q.i - r.i, q.j - r.j) < 0.3)) air.add(r.key);
    }
  }
  return { far, into: [...into], beside: beside.size, air: [...air] };
})()`;


export default [
  {
    name: "furniture: every type drawn",
    sites: ["new"],
    async run(p, report) {
      await p.ready();
      const e = editing(p);
      await p.eval(`__office.still(true); __office.show({ people: false, labels: false, snow: false, effects: false }); 1`);
      await e.open(1);
      await e.mode("Рисовать");
      const [spot] = await e.free(1, 1.6),
        to = await e.at(spot.mx + 1.6, spot.my),
        types = await p.json(`[...document.querySelectorAll("${PANEL} option")].map(o => ({ id: o.value, name: o.textContent, wall: o.parentElement.label === "Декор на стену" }))`),
        before = await e.list(),
        wrong = [],
        unseen = [],
        look = async name => {
          await p.move(1500, 100); // (off the map: nothing goes with the mouse)
          await p.frames(3);
          await p.eval(KEEP(name, spot.x, spot.y));
        };
      await look("bare");
      for (const t of types) {
        await e.type(t.id);
        const strip = (await p.eval(`document.querySelector("${PANEL} .ha-type + .ha-hint").textContent`)).startsWith("Тяните");
        const made = await e.made(() => (strip ? e.drag(spot, to) : p.click(spot.x, spot.y)));
        const it = await e.chosen(),
          list = await e.list(),
          { id, o } = await p.json(`(() => { const o = __office.world.L.objects.filter(o => o.custom).at(-1); return { id: o?.id, o }; })()`),
          M = await p.eval(`__office.M`);
        const right =
          made && it?.name === t.name && list.length === before.length + 1 && near(it["X, м"], spot.mx + (strip ? 0.8 : 0), 0.06) && near(it["Y, м"], spot.my, 0.06) &&
          (!strip || near(it["Длина, м"], 1.6, 0.11)) && o && near(o.L / M, it["Длина, м"]) && near(o.D / M, it["Ширина, м"]) && near(o.ci / M, it["X, м"]) && near(o.cj / M, it["Y, м"]);
        if (!right) wrong.push({ type: t.id, made, it, id, n: list.length });
        await p.press("Escape", "Escape", 27); // (without its outline)
        await look(t.id);
        const n = await p.eval(CHANGED("bare", t.id));
        // (what hangs on a wall is never drawn, the old map did not either)
        if (n > 25 === t.wall) unseen.push([t.id, n]);
        if (!(await e.made(e.undo))) wrong.push({ type: t.id, undo: false });
      }
      report("the editor: every type offered is drawn by the mouse where it was put, of its size", types.length > 30 && !wrong.length, { types: types.length, wrong });
      report("the editor: every type put down is seen on the map, what hangs on a wall is not", !unseen.length, unseen);
      await look("again");
      const left = await p.eval(CHANGED("bare", "again"));
      report("the editor: undone, the map is as it was", left < 10 && (await e.list()).join() === before.join(), { left });
    },
  },
  {
    name: "furniture: moved, its numbers and keys",
    sites: ["new"],
    async run(p, report) {
      await p.ready();
      const e = editing(p),
        r = {};
      await p.eval(`__office.still(true); 1`);
      await e.open(1);
      const first = await e.text(),
        [spot] = await e.free(1, 1.6);
      await e.type("table");
      await e.mode("Рисовать");
      await e.made(() => p.click(spot.x, spot.y));
      await e.mode("Выбрать и двигать");
      let rev = await e.rev();
      const was = await e.chosen(),
        away = await e.at(spot.mx + 1, spot.my - 0.6);
      await e.drag(spot, away, 12);
      await p.waitFor(e.rev, v => v > rev, 8000);
      await sleep(150);
      const now = await e.chosen();
      report("the editor: an item goes with the mouse, the floor is made anew once", near(now["X, м"], was["X, м"] + 1, 0.11) && near(now["Y, м"], was["Y, м"] - 0.6, 0.11) && (await e.rev()) === rev + 1, { was, now, made: (await e.rev()) - rev });

      // the numbers: Enter, the focus gone, the field's own arrow; what is no number for it goes back
      const give = async (label, text, how = e.enter) => {
        await e.field(label);
        rev = await e.rev();
        if (text) await e.write(text);
        else await p.press("Delete", "Delete", 46);
        await how();
        await sleep(120);
        return { v: (await e.chosen())[label], made: (await e.rev()) - rev };
      };
      const H = () => p.eval(`__office.world.L.objects.filter(o => o.custom).at(-1).H`),
        usual = await H();
      r.x = await give("X, м", "4.25");
      r.y = await give("Y, м", "7.5", () => p.press("Tab", "Tab", 9));
      r.L = await give("Длина, м", "1.5", () => arrow(p, "Up"));
      r.minus = await give("Ширина, м", "-3");
      r.none = await give("Ширина, м", "");
      r.high = { ...(await give("Высота", "40")), H: await H() };
      r.own = { ...(await give("Высота", "")), H: await H() };
      report(
        "the editor: its numbers are taken by Enter, Tab and the field's arrows, a wrong one goes back",
        r.x.v === 4.25 && r.x.made === 1 && r.y.v === 7.5 && r.y.made === 1 && near(r.L.v, 1.55) && r.minus.v === was["Ширина, м"] && r.none.v === was["Ширина, м"] && !r.minus.made && !r.none.made && r.high.H === 40 && r.own.v === null && r.own.H === usual,
        r,
      );
      // undo with the focus still in the field: of the editor once its number is taken, of the field while it is written
      await give("X, м", "5");
      const taken = await p.eval(`document.activeElement.ariaLabel`),
        back = await e.made(e.undo),
        x = (await e.chosen())["X, м"];
      await e.field("X, м");
      await e.write("6");
      rev = await e.rev();
      await e.undo();
      await sleep(200);
      const typed = (await e.rev()) - rev;
      await p.eval(`document.activeElement.blur(); 1`);
      await sleep(100);
      report("the editor: Ctrl+Z after Enter in a number undoes it, with something typed there it is the field's", taken === "X, м" && back && x === 4.25 && typed === 0, { taken, back, x, typed });

      // the type changed by the keyboard: the keys are the item's at once
      await p.eval(`document.querySelector("${PANEL} select").focus(); 1`);
      const other = await e.made(() => arrow(p, "Down")),
        a = await e.chosen();
      await e.made(() => arrow(p, "Right"));
      const b = await e.chosen();
      await e.made(() => arrow(p, "Up", SHIFT));
      const c = await e.chosen();
      await e.made(e.undo);
      const d = await e.chosen(),
        n = (await e.list()).length;
      await e.made(() => p.press("Delete", "Delete", 46));
      const gone = [(await e.list()).length, await e.chosen()];
      await e.made(e.undo);
      report(
        "the editor: the type changed, then arrows, Shift+arrow, Ctrl+Z and Delete at once",
        other && a.name !== was.name && near(b["X, м"], a["X, м"] + 0.1) && near(c["Y, м"], b["Y, м"] - 0.5) && near(d["Y, м"], b["Y, м"]) && gone[0] === n - 1 && gone[1] === null && (await e.list()).length === n,
        { a, b, c, d, gone, n },
      );

      // a held arrow: the floor is made once more, as it is let go
      await e.item(n - 1);
      rev = await e.rev();
      const from = await e.chosen();
      for (let k = 0; k < 8; k++) await p.key("keyDown", "ArrowLeft", "ArrowLeft", 37, { autoRepeat: k > 0 });
      await p.key("keyUp", "ArrowLeft", "ArrowLeft", 37);
      await sleep(150);
      const held = await e.chosen();
      report("the editor: a held arrow takes the item along", near(held["X, м"], from["X, м"] - 0.8) && (await e.rev()) === rev + 2, { from, held, made: (await e.rev()) - rev });

      await e.made(() => e.on(`${PANEL} .ha-row button`, "Повернуть"));
      const turned = await e.chosen();
      await e.made(() => e.on(`${PANEL} .ha-row button`, "Дублировать"));
      const copy = await e.chosen(),
        more = (await e.list()).length;
      await e.made(() => e.on(`${PANEL} .ha-row button`, "Удалить"));
      report(
        "the editor: turned, copied, taken away by its buttons",
        turned["Длина, м"] === held["Ширина, м"] && turned["Ширина, м"] === held["Длина, м"] && near(copy["X, м"], turned["X, м"] + 0.5) && near(copy["Y, м"], turned["Y, м"] + 0.5) && more === n + 1 && (await e.list()).length === n,
        { held, turned, copy },
      );

      const steps = [];
      for (let k = 0; k < 60 && (steps.at(-1) ?? "") !== first; k++) {
        await p.eval(`document.activeElement.blur(); 1`); // (the text given out has the focus)
        await e.undo();
        steps.push(await e.text());
      }
      const same = steps.at(-1) === first;
      rev = await e.rev();
      await p.eval(`document.activeElement.blur(); 1`);
      await e.undo();
      await sleep(150);
      report("the editor: undone step by step to the beginning, and no further", same && steps.length > 15 && (await e.rev()) === rev && (await e.text()) === first, { steps: steps.length, same });
    },
  },
  {
    name: "furniture: as text, and on both floors",
    sites: ["new"],
    async run(p, report) {
      await p.ready();
      const e = editing(p),
        FLOOR = `JSON.stringify([__office.world.L.objects, __office.world.L.things.length, __office.world.L.walls.length, __office.world.L.places.map(q => [q.i, q.j])])`,
        title = () => p.eval(`document.querySelector("${PANEL} .ha-head b").textContent`);
      await p.eval(`__office.still(true); window.confirm = () => true; 1`);
      await e.open(2);
      await e.type("sofa");
      await e.mode("Рисовать");
      const [spot] = await e.free(1, 1.1);
      await e.made(() => p.click(spot.x, spot.y));
      const text = await e.text(),
        list = await e.list(),
        floor = await p.eval(FLOOR);
      for (const k of [0, 5, 40]) {
        await e.item(k);
        await e.made(() => p.press("Delete", "Delete", 46));
      }
      const less = (await e.list()).length,
        taken = await e.made(() => e.take(text));
      report("the editor: the list given out and taken back is the same floor", JSON.parse(text).length === list.length && less === list.length - 3 && taken && (await e.list()).join() === list.join() && (await p.eval(FLOOR)) === floor && (await e.text()) === text, { items: list.length, less, taken });

      const one = JSON.parse(text)[0],
        bad = ["", "{", "{}", "[1]", JSON.stringify([{ ...one, type: "constructor" }]), JSON.stringify([{ ...one, L: -1 }]), JSON.stringify([one, { ...one, x: "4" }])],
        wrong = [],
        rev = await e.rev();
      for (const b of bad) {
        await e.take(b || " ");
        const said = await e.io();
        if (!said.startsWith("Не получилось")) wrong.push([b.slice(0, 40), said.slice(0, 60)]);
      }
      report("the editor: a broken text is said to be so and changes nothing", !wrong.length && (await e.rev()) === rev && (await e.list()).join() === list.join() && (await p.eval(FLOOR)) === floor, wrong);

      // over to the other floor with the panel open, and back
      await e.item(list.length - 1);
      const go = async n => {
        await e.on(`[data-floor="${n}"]`);
        await p.waitFor(() => p.state(), s => s.floor === n);
        await sleep(900);
        await p.still();
      };
      await go(1);
      const f1 = { title: await title(), items: (await e.list()).length, chosen: await e.chosen() },
        [there] = await e.free(1, 1.1);
      await e.type("plant-t");
      await e.mode("Рисовать");
      f1.made = await e.made(() => p.click(there.x, there.y));
      f1.after = (await e.list()).length;
      await go(2);
      const f2 = { title: await title(), same: (await e.list()).join() === list.join(), chosen: await e.chosen() };
      report("the editor goes over to the other floor, each has its own furniture", f1.title.endsWith("1 этаж") && f1.items !== list.length && !f1.chosen && f1.made && f1.after === f1.items + 1 && f2.title.endsWith("2 этаж") && f2.same && !f2.chosen, { f1, f2 });

      // shut: the mouse and the keys are the map's; opened again: all of it is there
      await e.item(list.length - 1);
      const r0 = await e.rev();
      await e.on(`${PANEL} .ha-close`);
      await p.waitFor(() => p.eval(`!document.querySelector("${PANEL}")`));
      await sleep(350);
      await p.eval(`document.activeElement?.blur?.(); 1`);
      await p.press("Delete", "Delete", 46);
      await e.undo();
      await p.click(spot.x, spot.y);
      await sleep(400);
      await p.press("Escape", "Escape", 27);
      const quiet = (await e.rev()) === r0;
      await e.toggle(true);
      const again = { same: (await e.list()).join() === list.join(), chosen: await e.chosen(), floor: (await p.eval(FLOOR)) === floor };
      report("the editor shut leaves the map alone, opened again has everything", quiet && again.same && !again.chosen && again.floor, { quiet, again });

      const reset = await e.made(() => e.on(`${PANEL} button`, "Сбросить")),
        usual = (await e.list()).length,
        undone = await e.made(() => e.on(`${PANEL} button`, "Отменить"));
      report("the editor: the standard furniture back, and that undone", reset && usual === list.length - 1 && undone && (await e.list()).join() === list.join(), { reset, usual, undone });
    },
  },
  {
    name: "furniture: with people about",
    sites: ["new"],
    async run(p, report) {
      await p.ready();
      const e = editing(p);
      await p.eval(`__office.still(true); 1`);
      await e.open(1);
      // the busiest place with nothing on it: a table is dragged there
      const busy = await p.json(`(() => {
        const o = __office, { M } = o, L = o.world.L, heat = new Map();
        for (let k = 0; k < 900; k++) { o.step(0.1); for (const r of o.world.robots) if (r.moving && !r.out) { const c = Math.round(r.i / M) + "," + Math.round(r.j / M); heat.set(c, (heat.get(c) ?? 0) + 1); } }
        for (const [c, n] of [...heat].sort((a, b) => b[1] - a[1])) {
          const [x, y] = c.split(",").map(Number), [X, Y] = o.project(x * M, y * M);
          if (L.objects.some(q => Math.abs(q.ci / M - x) < q.L / M / 2 + 1.5 && Math.abs(q.cj / M - y) < q.D / M / 2 + 1)) continue;
          if (document.elementFromPoint(X, Y)?.closest("#map")) return { mx: x, my: y, x: X, y: Y, n };
        }
        return null;
      })()`);
      const [spot] = await e.free(1, 1.1);
      await e.type("table");
      await e.mode("Рисовать");
      await e.made(() => p.click(spot.x, spot.y));
      await e.mode("Выбрать и двигать");
      const where = `Object.fromEntries(__office.world.robots.map(r => [r.key, [r.i, r.j]]))`,
        before = await p.json(where),
        moved = await e.made(() => e.drag(spot, busy, 10)),
        after = await p.json(where),
        thrown = Object.keys(before).filter(k => after[k] && Math.hypot(after[k][0] - before[k][0], after[k][1] - before[k][1]) > 0.1),
        id = await p.eval(`__office.world.L.objects.filter(o => o.custom).at(-1).id`),
        at = await e.chosen(),
        life = await p.json(LIFE(90, id));
      report("the editor: people walk round what was put in their way", moved && near(at["X, м"], busy.mx, 0.11) && near(at["Y, м"], busy.my, 0.11) && !thrown.length && !life.into.length && life.beside > 0 && life.far.by < 1.2 && !life.air.length, { busy, thrown, life });

      // the chair somebody sits on taken away (few sit on the plan's own chairs: life goes on till there are two)
      const all = JSON.parse(await e.text()),
        sitters = (
          await p.json(`(() => { const o = __office, L = o.world.L;
            for (let k = 0, out = []; ; k++, o.step(10)) {
              out = [];
              for (const r of o.world.robots) if (r.seat && !r.moving && !r.teacher && !r.staff) {
                const c = L.objects.find(q => q.custom && q.seat && Math.hypot(q.ci - r.i, q.cj - r.j) < 0.45);
                if (c) out.push({ key: r.key, i: r.i, j: r.j, id: c.id });
              }
              if (out.length > 1 || k === 60) return out;
            } })()`)
        ).filter(s => all.some(i => i.id === s.id)),
        some = [...new Set([sitters[0], sitters[sitters.length >> 1], sitters.at(-1)])].filter(Boolean),
        stood = [];
      for (const s of some) {
        const who = `(() => { const r = __office.world.robots.find(r => r.key === ${JSON.stringify(s.key)}); return r ? { i: r.i, j: r.j, seat: r.seat } : null; })()`;
        // (an earlier one's life went on meanwhile: this one may have left the chair)
        const was = await p.json(who);
        if (!was?.seat || Math.hypot(was.i - s.i, was.j - s.j) > 0.1) continue;
        await e.item(all.findIndex(i => i.id === s.id));
        const gone = await e.made(() => p.press("Delete", "Delete", 46)),
          then = await p.json(who),
          // (life stands: the map shows the step before till the next one)
          first = await p.json(LIFE(0.1));
        await p.frames(4);
        const frame = await p.eval(`__office.people().find(r => r.key === ${JSON.stringify(s.key)})?.frame ?? ""`),
          later = await p.json(LIFE(40)),
          end = await p.json(who);
        const right =
          gone && !(await e.object(s.id)) && then && !then.seat && Math.hypot(then.i - s.i, then.j - s.j) < 0.1 && frame !== "" && !/sit|sofa/.test(frame) &&
          Math.max(first.far.by, later.far.by) < 1.2 && !later.air.length && (!end || Math.hypot(end.i - s.i, end.j - s.j) > 0.5);
        const back = (await e.made(e.undo)) && !!(await e.object(s.id));
        stood.push({ right, back, key: s.key, then, frame, far: later.far, air: later.air, end });
      }
      report("the editor: the chair under somebody taken away, they stand up where they are and go", stood.length > 0 && stood.every(s => s.right), { sitters: sitters.length, stood });
      report("the editor: the chair is back by Ctrl+Z", stood.length > 0 && stood.every(s => s.back));
    },
  },
  {
    name: "furniture: the four turns",
    sites: ["new"],
    async run(p, report) {
      await p.ready();
      const e = editing(p),
        turns = [];
      await p.eval(`__office.still(true); 1`);
      await e.open(2);
      const ids = JSON.parse(await e.text()).map(i => i.id);
      for (let turn = 0; turn < 4; turn++) {
        if (turn) {
          await e.on("[data-act=right]");
          await sleep(200);
          await p.still();
        }
        // of the items those whose middle no other one covers, by the outlines of their boxes on the screen
        const seen = await p.json(`(() => {
          const o = __office, all = o.world.L.objects.filter(q => q.custom && q.id).map(q => {
            const h = q.flat ? 0.03 : q.H * 0.03 * o.M, c = [];
            for (const i of [-1, 1]) for (const j of [-1, 1]) for (const z of [0, h]) c.push(o.project(q.ci + (i * q.L) / 2, q.cj + (j * q.D) / 2, z));
            const X = c.map(a => a[0]), Y = c.map(a => a[1]);
            return { id: q.id, piece: q.piece, at: o.project(q.ci, q.cj, h), box: [Math.min(...X) - 4, Math.min(...Y) - 4, Math.max(...X) + 4, Math.max(...Y) + 4] };
          });
          return all.filter(q => !all.some(w => w !== q && q.at[0] > w.box[0] && q.at[0] < w.box[2] && q.at[1] > w.box[1] && q.at[1] < w.box[3]) && document.elementFromPoint(...q.at)?.closest("#map"));
        })()`);
        const some = seen.filter((_, k) => k % Math.max(1, Math.floor(seen.length / 8)) === 0).slice(0, 8),
          missed = [];
        for (const s of some) {
          await p.click(...s.at);
          const k = await p.eval(`[...document.querySelectorAll("${PANEL} .ha-item")].findIndex(b => b.getAttribute("aria-current") === "true")`);
          if (ids[k] !== s.id) missed.push({ want: s.id, piece: s.piece, got: ids[k] ?? null });
        }
        // one put down stands under the mouse, and is dragged where the mouse goes
        const [spot] = await e.free(1, 1.3),
          to = await e.at(spot.mx + 0.5, spot.my + 0.5);
        await p.press("Escape", "Escape", 27);
        await e.type("round");
        await e.mode("Рисовать");
        await e.made(() => p.click(spot.x, spot.y));
        const put = await e.chosen();
        await e.mode("Выбрать и двигать");
        await e.made(() => e.drag(spot, to));
        const now = await e.chosen(),
          stands = near(put["X, м"], spot.mx, 0.06) && near(put["Y, м"], spot.my, 0.06),
          goes = near(now["X, м"], spot.mx + 0.5, 0.11) && near(now["Y, м"], spot.my + 0.5, 0.11);
        await e.made(e.undo);
        await e.made(e.undo);
        turns.push({ a: (await p.cam()).a, tried: some.length, missed, stands, goes });
      }
      report("the editor: at each of the four turns the item under the mouse is the one chosen", turns.every(t => t.tried > 3 && !t.missed.length) && new Set(turns.map(t => t.a.toFixed(1))).size === 4, turns);
      report("the editor: at each of the four turns an item stands and goes where the mouse is", turns.every(t => t.stands && t.goes), turns);
    },
  },
];
