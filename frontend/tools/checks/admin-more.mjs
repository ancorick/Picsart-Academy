// The page "Управление" pressed twice, answered late, left open over midnight, by an admin and by a teacher; the schedule's
// page by days. Nothing here waits for a time: an answer is held back in the page (__hold) till the check lets it go (__free),
// the page's clock is the check's own (__shift, __tick).
import { NOW, sleep } from "../lib/chrome.mjs";

const PASSWORD = "only-for-this-check",
  HOUR = 3600_000;

/** Before the page's own scripts: its clock at `now`, its requests in our hands, its windows (alert, confirm) written down. */
const HANDS = (now = NOW) => `(() => {
  const D = Date, F = window.fetch.bind(window), every = window.setInterval.bind(window), ticks = [];
  let off = ${now} - D.now();
  window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } };
  window.setInterval = (f, ms, ...a) => { if (ms >= 60000) ticks.push(f); return every(f, ms, ...a); };
  window.__shift = ms => { off += ms; };
  window.__tick = () => { ticks.forEach(f => f()); };
  window.__told = [];
  window.alert = t => { __told.push(String(t)); };
  window.confirm = t => { __told.push(String(t)); return true; };

  let busy = 0, holds = [];
  window.__held = [];
  window.__sent = [];
  /** [what a request begins with, "GET /api/say"; status, 0: no answer at all; the answer] */
  window.__wrong = [];
  window.fetch = async (url, o = {}) => {
    const what = (o.method ?? "GET") + " " + decodeURIComponent(String(url).replace(/^https?:\\/\\/[^/]+(\\/backend)?/, "")), wait = holds.some(h => what.startsWith(h));
    __sent.push(what);
    busy++;
    try {
      const bad = __wrong.find(w => what.startsWith(w[0]));
      if (bad && !bad[1]) throw new TypeError("Failed to fetch");
      const r = bad ? new Response(JSON.stringify(bad[2] ?? { error: "сломано нарочно" }), { status: bad[1] }) : await F(url, o);
      await r.clone().arrayBuffer();
      if (wait) { busy--; await new Promise(go => __held.push({ what, go })); busy++; }
      return r;
    } finally { busy--; }
  };
  window.__hold = (...what) => { holds = what; };
  /** n: only that one of the answers held, the others wait on */
  window.__free = n => { if (n === undefined) { holds = []; __held.splice(0).forEach(h => h.go()); } else __held.splice(n, 1)[0].go(); };
  /** every request answered (but those held), and the page drawn after it */
  window.__quiet = async () => { for (let n = 0; n < 5; n = busy ? 0 : n + 1) await new Promise(requestAnimationFrame); return true; };

  window.__$ = s => document.querySelector(s);
  window.__row = (list, name) => [...document.querySelectorAll(list + " tr, " + list + " li")].find(r => r.querySelector("b, span")?.textContent === name);
  window.__button = (list, name, text) => [...__row(list, name)?.querySelectorAll("button") ?? []].find(b => b.textContent.trim() === text);
  window.__put = (el, v, type = "input") => {
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v);
    el.dispatchEvent(new Event(type, { bubbles: true }));
  };
  // the service asked past the page, as whoever is signed in
  window.__api = async (method, path, body, token) => {
    const base = new URL(location.href).searchParams.get("backend"),
      r = await F(base + "/api" + path, { method, headers: { "content-type": "application/json", authorization: "Bearer " + (token ?? localStorage.getItem("office-admin-token@" + base)) }, body: body && JSON.stringify(body) });
    return { status: r.status, body: await r.json() };
  };
})();`;

// (by the attribute: what is put away goes on folding for a while)
const seen = s => `(__$(${JSON.stringify(s)})?.hidden === false)`;
/** What the checks of the panel do with a page. */
function tools(p) {
  const $ = JSON.stringify,
    t = {
      quiet: () => p.eval(`__quiet()`),
      /** waited for; false when it did not come in 15 s */
      till: js => p.waitFor(() => p.eval(`!!(${js})`).catch(() => false), Boolean, 15000),
      async must(js) {
        if (!(await t.till(js))) throw new Error(`waited in vain for: ${js}`);
      },
      /** done in the page, and all that follows it over */
      async act(js) {
        await p.eval(`{ ${js}; } 1`);
        await t.quiet();
      },
      put: (s, v, type) => t.act(`__put(__$(${$(s)}), ${$(v)}, ${$(type ?? "input")})`),
      push: s => t.act(`__$(${$(s)}).click()`),
      async press(list, name, text) {
        await t.must(`__button(${$(list)}, ${$(name)}, ${$(text)})`);
        await t.act(`__button(${$(list)}, ${$(name)}, ${$(text)}).click()`);
      },
      hold: (...what) => p.eval(`__hold(...${$(what)}); 1`),
      held: n => t.must(`__held.length >= ${n}`),
      free: n => t.act(`__free(${n ?? ""})`),
      api: async (method, path, body, token) =>
        JSON.parse(
          await p.eval(
            `__api(${$(method)}, ${$(path)}, ${body === undefined ? "undefined" : $(body)}, ${token ? $(token) : "undefined"}).then(r => JSON.stringify(r))`,
          ),
        ),
      async signIn(login, password) {
        await t.must(seen("#login"));
        await t.put("#login [name=login]", login);
        await t.put("#login [name=password]", password);
        await t.push("#login [type=submit]");
      },
      async admin() {
        await t.signIn("admin", PASSWORD);
        await t.must(seen("#panel"));
        await t.quiet();
      },
    };
  return t;
}
const enc = encodeURIComponent,
  manage = (name, run) => ({
    name: `manage: ${name}`,
    path: "admin/",
    service: true,
    sites: ["new"],
    before: HANDS(),
    run: (p, report) => run(tools(p), report, p),
  });

export default [
  manage("people", async (t, report, p) => {
    await t.admin();
    const named = async name => (await t.api("GET", `/people?all=1&q=${enc(name)}`)).body,
      form = () =>
        p.json(
          `{ open: ${seen("#p-form")}, title: __$("#p-form-title").textContent, name: __$("#p-form [name=name]").value, active: __$("#p-form [name=active]").checked, error: __$("#p-form .error").textContent }`,
        ),
      onMap = async name => (await t.api("GET", "/office")).body.staff.find(s => s.name === name) ?? null;

    await t.push("#p-new");
    await t.put("#p-form [name=name]", "Проверка Первая");
    await t.put("#p-form [name=floor]", "2", "change");
    await t.hold("POST /api/people");
    await p.eval(`{ const b = __$("#p-form [type=submit]"); b.click(); b.click(); } 1`);
    await t.held(1);
    await t.push("#p-form [type=submit]");
    await t.free();
    let r = { made: (await named("Проверка Первая")).length, form: await form() };
    report("«Сохранить» pressed three times makes one person", r.made === 1 && !r.form.open, r);
    r = await onMap("Проверка Первая");
    report("whoever is added to the staff is in what the map asks for", r?.floor === 2, r);

    await t.push("#p-new");
    await t.put("#p-form [name=name]", "Проверка Вторая");
    await t.hold("POST /api/people");
    await p.eval(`__$("#p-form [type=submit]").click(); 1`);
    await t.held(1);
    await t.press("#p-list", "Проверка Первая", "Изменить");
    await t.free();
    r = { form: await form(), listed: await t.till(`__row("#p-list", "Проверка Вторая")`) };
    report(
      "a late answer does not shut the form opened since",
      r.form.open && r.form.name === "Проверка Первая" && r.listed,
      r,
    );

    // (that form is still open)
    await t.press("#p-list", "Проверка Первая", "Убрать с места");
    r = { ticked: (await form()).active };
    await t.push("#p-form [type=submit]");
    r.kept = (await named("Проверка Первая"))[0]?.active;
    r.map = await onMap("Проверка Первая");
    report(
      "«Убрать с места» with their form open: saving it does not put them back",
      !r.ticked && r.kept === false && !r.map,
      r,
    );
    await t.push("#p-all");
    await t.press("#p-list", "Проверка Первая", "Вернуть");
    r = await onMap("Проверка Первая");
    report("«Вернуть» puts them back on the map", !!r, r);

    await t.press("#p-list", "Проверка Вторая", "Удалить");
    r = { asked: await p.eval(`__told.splice(0).join()`), left: (await named("Проверка Вторая")).length };
    report(
      "a person added by hand is asked about and deleted",
      r.asked.includes("Удалить «Проверка Вторая»") && !r.left,
      r,
    );

    r = (await t.api("GET", "/people?kind=teacher&all=1")).body.length;
    report("nobody of the list is taken from the schedule", r === 0, r);
  }),

  manage("teachers", async (t, report, p) => {
    await t.admin();
    await t.push(".tabs [data-tab=teachers]");
    await t.must(`__row("#t-list", "Ани Саргсян")`);
    const rowOf = name => p.eval(`__row("#t-list", ${JSON.stringify(name)})?.textContent ?? ""`),
      said = () => p.json(`{ done: __$("#t-form [role=status]").textContent, error: __$("#t-form .error").textContent }`);
    let r = { row: await rowOf("Ани Саргсян"), n: await p.eval(`__$("#t-list").children.length`) };
    report("the teachers of the schedule are listed", r.n === 6 && r.row.includes("нет на карте") && r.row.includes("AI-1"), r);
    await t.press("#t-list", "Ани Саргсян", "Добавить на карту");
    await t.put("#t-form [name=password]", "1234");
    await t.push("#t-form [type=submit]");
    await t.till(`__row("#t-list", "Ани Саргсян").querySelector(".gold")`);
    r = { ...(await said()), row: await rowOf("Ани Саргсян"), typed: await p.eval(`__$("#t-form [name=name]").value`) };
    report("one chosen in the list and added is a teacher, on the map", r.done.includes("учитель (имя есть в базе)") && !r.error && r.typed === "", r);
    await t.put("#t-form [name=name]", "Простой Человек");
    await t.put("#t-form [name=password]", "1234");
    await t.push("#t-form [type=submit]");
    await t.till(`__$("#t-form [role=status]").textContent.includes("Простой")`);
    r = await said();
    report("a name the table has not is an ordinary person", r.done.includes("обычный пользователь"), r);
    await t.put("#t-form [name=name]", "Ани Саргсян");
    await t.put("#t-form [name=password]", "1234");
    await t.push("#t-form [type=submit]");
    await t.till(`__$("#t-form .error").textContent`);
    r = await said();
    report("the same name again: it is told", r.error.includes("уже есть"), r);
    // an account with nobody on the map: one press, no password asked
    const { id } = (await t.api("GET", "/characters")).body.characters.find(c => c.last === "Саргсян");
    await t.api("DELETE", `/characters/${id}`);
    await t.push(".tabs [data-tab=teachers]");
    await t.till(`__row("#t-list", "Ани Саргсян").textContent.includes("персонажа на карте нет")`);
    await t.press("#t-list", "Ани Саргсян", "Добавить на карту");
    await t.till(`__row("#t-list", "Ани Саргсян").querySelector(".gold")`);
    r = (await t.api("GET", "/character/all")).body.characters.filter(c => c.name === "Ани Саргсян");
    report("one with an account and nobody on the map is put there by a press", r.length === 1 && r[0].teacher, r);
    // the line over a character is offered for the teachers of the table
    await p.eval(`__$("#say-who input").focus(); 1`);
    r = await p.eval(`__$("#say-list").textContent`);
    report("a line may be chosen for every teacher of the table", r.includes("Ани СаргсянУчитель") && r.includes("Давид АкопянУчитель"), r);
    await p.picture(p.out("teachers.png"));
  }),

  manage("groups", async (t, report, p) => {
    await t.admin();
    await t.push(".tabs [data-tab=courses]");
    const roster = () =>
        p.json(
          `{ group: __$("#r-group").textContent, list: [...document.querySelectorAll("#r-list li")].map(l => (l.querySelector("span") ?? l).textContent), error: __$("#roster .error").textContent }`,
        ),
      field = `__row("#c-list", "AI-1").querySelector("input[type=number]")`,
      expected = async () => (await t.api("GET", "/courses")).body.find(c => c.key === "AI-1").expected;

    await t.press("#c-list", "AI-1", "Студенты");
    await t.put("#r-add [name=name]", "Студент Первый");
    await t.hold("POST /api/courses");
    await p.eval(`{ const b = __$("#r-add [type=submit]"); b.click(); b.click(); } 1`);
    await t.held(1);
    await t.push("#r-add [type=submit]");
    await t.free();
    let r = { ...(await roster()), people: (await t.api("GET", "/people?kind=student")).body.length };
    report(
      "«Добавить в группу» pressed three times adds one student",
      r.people === 1 && r.list.join() === "Студент Первый" && !r.error,
      r,
    );

    await t.hold("GET /api/courses/AI-2/students");
    await t.press("#c-list", "AI-2", "Студенты");
    await t.held(1);
    r = { soon: await roster() };
    await t.free();
    r.late = await roster();
    report(
      "a group's list is never shown under another group's name",
      r.soon.group === "AI-2" && !r.soon.list.length && r.late.list.join().startsWith("Список пуст"),
      r,
    );

    await t.hold("GET /api/courses/AI-1/students");
    await t.press("#c-list", "AI-1", "Студенты");
    await t.held(1);
    await t.press("#c-list", "AI-2", "Студенты");
    await t.free();
    r = await roster();
    report(
      "nor when the other group's list comes late",
      r.group === "AI-2" && r.list.join().startsWith("Список пуст"),
      r,
    );

    await t.press("#c-list", "AI-1", "Студенты");
    await t.put("#r-add [name=name]", "Студент Второй");
    await t.hold("POST /api/courses");
    await p.eval(`__$("#r-add [type=submit]").click(); 1`);
    await t.held(1);
    await t.press("#c-list", "AI-2", "Студенты");
    await t.free();
    r = { ...(await roster()), first: (await t.api("GET", "/courses/AI-1/students")).body.length };
    report(
      "a student added late goes to the group they were added to",
      r.group === "AI-2" && r.list.join().startsWith("Список пуст") && r.first === 2,
      r,
    );

    // (the keys and not a value given: only so has the field a text that is no number)
    const type = async text => {
      await p.eval(`${field}.focus(); ${field}.select(); 1`);
      await p.send("Input.insertText", { text });
      await t.act(`${field}.blur()`);
    };
    await type("17");
    r = { number: await expected() };
    await type("1e");
    r.bad = await p.eval(`${field}.validity.badInput`);
    r.letter = await expected();
    await p.eval(`${field}.focus(); ${field}.select(); 1`);
    await p.press("Backspace", "Backspace", 8);
    await t.act(`${field}.blur()`);
    r.emptied = await expected();
    report(
      "the number of students: saved, not wiped by a letter, taken away by an empty field, after the letter too",
      r.number === 17 && r.bad && r.letter === 17 && r.emptied === null,
      r,
    );
  }),

  manage("attendance", async (t, report, p) => {
    await t.admin();
    for (const name of ["Студент Первый", "Студент Второй"]) await t.api("POST", "/courses/AI-1/students", { name });
    await t.api("PATCH", "/courses/AI-2", { expected: 14 });
    await t.push(".tabs [data-tab=attendance]");
    const form = () =>
        p.json(
          `{ date: __$("#a-date").value, title: __$("#a-title").textContent, count: __$("#a-count").textContent, present: __$("#a-num input").value, ticks: [...document.querySelectorAll("#a-roster input")].map(i => i.checked), error: __$("#a-form .error").textContent }`,
        ),
      mark = async (group, day = "2026-12-15") => (await t.api("GET", `/attendance/${group}/${day}`)).body,
      group = key => t.put("#a-group", key, "change");

    await group("AI-2");
    await t.hold("PUT /api/attendance");
    await t.put("#a-num input", "5");
    await p.eval(`__$("#a-form [type=submit]").click(); 1`);
    await t.held(1);
    await t.put("#a-num input", "7");
    await p.eval(`__$("#a-form [type=submit]").click(); 1`);
    await t.held(2);
    await t.free(1);
    await t.free(0);
    await t.free();
    let r = { form: await form(), kept: (await mark("AI-2")).present };
    report(
      "two saves in a row, the first one's answer the last: the second one stays",
      r.kept === 7 && r.form.count.startsWith("Присутствуют 7 из 14") && r.form.present === "7",
      r,
    );

    await t.hold("DELETE /api/attendance");
    await p.eval(`__$("#a-reset").click(); 1`);
    await t.held(1);
    await group("AI-1");
    await t.push("#a-roster input");
    await t.free();
    r = { form: await form(), kept: (await mark("AI-2")).marked };
    report(
      "«Сбросить» and another group picked: the other group stays, its ticks too",
      r.form.title.startsWith("AI-1 ") && r.form.ticks.join() === "false,true" && !r.kept,
      r,
    );
    await t.push("#a-form [type=submit]");
    r = { form: await form(), kept: await mark("AI-1") };
    report(
      "the ticks are saved",
      r.kept.absent.length === 1 && r.kept.present === 1 && r.form.count.startsWith("Присутствуют 1 из 2"),
      r,
    );

    // midnight: the page thinks it is Tuesday the 15th
    await t.push("#a-roster label:last-child input");
    await t.act(`__shift(${10 * HOUR}); __tick()`);
    r = { unsaved: await form() };
    await t.push("#a-form [type=submit]");
    r.saved = (await mark("AI-1")).absent.length;
    await t.act(`__tick()`);
    r.next = await form();
    report(
      "over midnight what is not saved stays, with its day",
      r.unsaved.date === "2026-12-15" && r.unsaved.ticks.join() === "false,false" && r.saved === 2,
      r,
    );
    report(
      "then the tab goes on to the new day by itself",
      r.next.date === "2026-12-16" && r.next.title === "AI-1 · 2026-12-16" && r.next.ticks.join() === "true,true",
      r.next,
    );
    await t.push("#a-roster input");
    await p.eval(`__shift(${24 * HOUR}); 1`);
    await t.push(".tabs [data-tab=attendance]");
    r = await form();
    report("and at a press on the tab", r.date === "2026-12-17" && r.title === "AI-1 · 2026-12-17", r);
    await t.put("#a-date", "2026-12-14");
    await t.act(`__shift(${24 * HOUR}); __tick()`);
    r = await form();
    report("a day picked by hand stays picked", r.date === "2026-12-14" && r.title === "AI-1 · 2026-12-14", r);
    await t.put("#a-date", "2026-12-20");
    r = { note: await p.eval(`__$("#a-note").textContent`), form: await p.eval(seen("#a-form")) };
    report("a day with no lessons says so", r.note.includes("нет занятий") && !r.form, r);
  }),

  manage("lines over the heads", async (t, report, p) => {
    await t.admin();
    const card = () =>
        p.json(
          `{ name: __$("#say-who input").value, text: __$("#say [name=text]").value, note: __$("#say-note").textContent, error: __$("#say > .error").textContent }`,
        ),
      onMap = async () => (await t.api("GET", "/office")).body.says,
      // (as by hand: the name typed, the field left)
      who = async name => {
        await p.eval(`{ const i = __$("#say-who input"); i.focus(); __put(i, ${JSON.stringify(name)}); i.blur(); } 1`);
        await t.quiet();
      },
      A = "Ани Саргсян",
      B = "Давид Акопян";
    await who(A);
    await t.put("#say [name=text]", "Сегодня без домашки");
    await t.push("#say [type=submit]");
    let r = { card: await card(), map: await onMap() };
    report(
      "a line written is in what the map asks for",
      r.map[A] === "Сегодня без домашки" && r.card.note.startsWith("Показано"),
      r,
    );

    await who(B);
    await t.hold(`GET /api/say?name=${A}`);
    await who(A);
    await t.held(1);
    await who(B);
    await t.free();
    r = await card();
    report(
      "a line that comes late is not put into another person's field",
      r.name === B && r.text === "" && r.note.includes(B),
      r,
    );

    await who(A);
    await t.put("#say [name=text]", "Консультации после 16:00");
    await t.hold("PUT /api/say");
    await p.eval(`__$("#say [type=submit]").click(); 1`);
    await t.held(1);
    await who(B);
    await t.put("#say [name=text]", "Пишу дальше");
    await t.free();
    r = { card: await card(), map: await onMap() };
    report(
      "nor one saved late, and what is being typed stays",
      r.card.name === B &&
        r.card.text === "Пишу дальше" &&
        r.card.note.includes(B) &&
        r.map[A] === "Консультации после 16:00" &&
        !(B in r.map),
      r,
    );

    await t.act(`__row("#say-now", ${JSON.stringify(A)}).querySelector(".say-del").click()`);
    r = { card: await card(), map: await onMap() };
    report(
      "× takes another's line off the map and leaves the field alone",
      !(A in r.map) && r.card.text === "Пишу дальше",
      r,
    );
  }),

  manage("characters", async (t, report, p) => {
    await t.admin();
    // (a character is made in a visitor's account)
    const { token } = (await t.api("POST", "/member/register", { first: "Арам", last: "Петросян", password: "of-the-check" })).body;
    const add = async first => (await t.api("POST", "/character", { first, last: "Петросян", wear: ["hoodie:red", "jeans:blue"] }, token)).body,
      of = async c => (await t.api("GET", "/characters")).body.characters.find(x => x.id === c.id) ?? null,
      row = name =>
        p.json(
          `(() => { const r = __row("#c-list", ${JSON.stringify(name)}); return !r ? null : { status: r.querySelector(".tag").textContent, buttons: [...r.querySelectorAll("button")].map(b => b.textContent).join() }; })()`,
        );
    const aram = await add("Арам"),
      ani = await add("Ани"),
      narek = await add("Нарек");
    await t.push(".tabs [data-tab=characters]");
    await t.must(`__row("#c-list", "Арам Петросян")`);
    const r = { row: await row("Арам Петросян"), count: await p.eval(`__$(".tabs .count")?.textContent`) };
    // (the robot itself, not an empty canvas)
    r.drawn = await t.till(
      `(() => { const c = __row("#c-list", "Арам Петросян").querySelector("canvas"), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 3; k < d.length; k += 4) if (d[k] > 200) n++; return n > d.length / 40; })()`,
    );
    await p.picture(p.out("characters.png"));
    report(
      "characters: those waiting are listed, counted on the tab, drawn",
      r.row?.status === "ждёт решения" && r.row.buttons === "Разрешить,Отклонить,Переодеть,Удалить" && r.count === "3" && r.drawn,
      r,
    );
    await t.press("#c-list", "Арам Петросян", "Разрешить");
    await t.press("#c-list", "Ани Петросян", "Отклонить");
    const s = { aram: (await of(aram)).status, ani: (await of(ani)).status, row: await row("Арам Петросян"), count: await p.eval(`__$(".tabs .count")?.textContent`) };
    report("characters: let in, declined", s.aram === "approved" && s.ani === "declined" && s.row.status === "разрешён" && s.count === "1", s);

    await t.press("#c-list", "Арам Петросян", "Переодеть");
    await t.must(`__$("#c-form")`);
    await t.push("#c-form [data-thing=hoodie]");
    await t.push("#c-form [data-thing=cap]");
    await p.eval(`new Promise(r => setTimeout(r, 1500))`);
    await p.picture(p.out("characters-dress.png"));
    await t.push("#c-form [type=submit]");
    const d = { wear: (await of(aram)).wear.map(w => w.split(":")[0]).sort().join(), form: await p.eval(`!!__$("#c-form")`) };
    report("characters: dressed by an admin", d.wear === "cap,jeans" && !d.form, d);

    await t.push("#c-approval");
    const o = { narek: (await of(narek)).status, next: (await add("Мгер")).status, told: await p.eval(`__told.at(-1)`), on: await p.eval(`__$("#c-approval").checked`) };
    report("characters: the approval off, all are in at once", o.narek === "approved" && o.next === "approved" && o.told.includes("(1)") && !o.on, o);
    await t.push("#c-approval");
    const back = { next: (await add("Лилит")).status, on: await p.eval(`__$("#c-approval").checked`) };
    report("characters: on again", back.next === "pending" && back.on, back);

    const one = await p.eval(`!!__$(".all-in button")`); // (one alone has a button of their own)
    const last = await add("Сона");
    await t.push(".tabs [data-tab=accounts]");
    await t.push(".tabs [data-tab=characters]");
    await t.must(`__$(".all-in button")`);
    await p.picture(p.out("characters-all.png"));
    await t.push(".all-in button");
    const all = { sona: (await of(last)).status, ani: (await of(ani)).status, told: await p.eval(`__told.at(-1)`), left: await t.till(`!__$(".all-in button")`) };
    report("characters: all who wait let in by one press", !one && all.sona === "approved" && all.told.includes("(2)") && all.left, { one, ...all });

    await p.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await t.press("#c-list", "Арам Петросян", "Переодеть");
    const phone = await p.eval(`document.documentElement.scrollWidth <= innerWidth`);
    const robot = await t.till(
      `(() => { const c = __$("#c-form canvas"), b = c.getBoundingClientRect(), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let k = 3; k < d.length; k += 4) if (d[k] > 200) n++; return n > d.length / 40 && b.top > 50 && b.bottom < innerHeight; })()`,
    );
    await p.eval(`new Promise(r => setTimeout(r, 1000))`);
    await p.picture(p.out("characters-phone.png"));
    await t.act(`[...document.querySelectorAll("#c-form button")].find(b => b.textContent === "Отмена").click(); scrollTo(0, 0)`);
    await p.picture(p.out("characters-phone-list.png"));
    report("characters: a phone: nothing wider than it, the robot in sight while dressed", robot && phone && (await p.eval(`document.documentElement.scrollWidth <= innerWidth`)));

    await t.press("#c-list", "Арам Петросян", "Удалить");
    report("characters: deleted", (await of(aram)) === null && (await row("Арам Петросян")) === null, await p.eval(`__told.at(-1)`));
  }),

  manage("the session", async (t, report, p) => {
    const at = () =>
      p.json(
        `{ login: ${seen("#login")}, panel: ${seen("#panel")}, error: __$("#login .error").textContent, told: __told, kept: Object.keys(localStorage).some(k => k.startsWith("office-admin-token")) }`,
      );
    await t.signIn("admin", "not-the-password");
    let r = await at();
    report("a wrong password is told", r.login && !r.panel && r.error === "Неверный логин или пароль", r);

    await p.eval(`__wrong = [["GET /api/auth/me", 500, { error: "Ошибка сервера" }]]; 1`);
    await t.signIn("admin", PASSWORD);
    r = { broken: await at() };
    await p.eval(`__wrong = [["GET /api/auth/me", 0]]; 1`);
    await t.push("#login [type=submit]");
    r.silent = await at();
    await p.eval(`__wrong = []; 1`);
    await t.push("#login [type=submit]");
    r.right = await at();
    report(
      "a right password and the service failing next: it is told, and the next press gets in",
      r.broken.login &&
        r.broken.error === "Ошибка сервера" &&
        r.silent.login &&
        r.silent.error.includes("не отвечает") &&
        r.right.panel &&
        !r.right.login,
      r,
    );

    await t.push("#p-new");
    await t.put("#p-form [name=name]", "Проверка Третья");
    await t.api("POST", "/auth/logout");
    await t.push("#p-form [type=submit]");
    r = await at();
    report(
      "the session over while saving: told once, and the login is there",
      r.login && !r.panel && !r.kept && r.told.join() === "Сессия закончилась, войдите снова",
      r,
    );
    await t.admin();
    r = { ...(await at()), made: (await t.api("GET", `/people?all=1&q=${enc("Проверка Третья")}`)).body.length };
    report("one comes in again; what was refused is not made", r.panel && !r.made && r.told.length === 1, r);
    await t.push("#logout");
    r = await at();
    report("«Выйти» forgets the session", r.login && !r.panel && !r.kept, r);
  }),

  manage("a teacher's account", async (t, report, p) => {
    await t.admin();
    const david = (await t.api("POST", "/people", { name: "Давид Акопян", kind: "staff" })).body;
    await t.push(".tabs [data-tab=people]");
    await t.quiet();
    await t.push(".tabs [data-tab=accounts]");
    await t.must(seen("#u-own"));
    const folded = await p.eval(`!__$("#u-logins").open`);
    await t.push("#u-logins > summary");
    await t.must(`__$("#u-logins").open`);
    await p.picture(p.out("accounts.png"));
    await t.put("#u-form [name=login]", "ani");
    await t.put("#u-form [name=password]", "ani-password");
    await t.put("#u-form [name=teacher]", "Ани Саргсян", "change");
    await t.hold("POST /api/accounts");
    await p.eval(`{ const b = __$("#u-form [type=submit]"); b.click(); b.click(); } 1`);
    await t.held(1);
    await t.push("#u-form [type=submit]");
    await t.free();
    let r = {
      made: (await t.api("GET", "/accounts")).body.filter(a => a.login === "ani").length,
      sent: await p.eval(`__sent.filter(s => s === "POST /api/accounts").length`),
      error: await p.eval(`__$("#u-form .error").textContent`),
      login: await p.eval(`__$("#u-form [name=login]").value`),
    };
    report("«Создать» pressed three times makes one account", r.made === 1 && r.sent === 1 && !r.error && !r.login, r);
    r = {
      onMap: (await t.api("GET", "/character/all")).body.characters.map(c => `${c.name},${c.teacher}`),
      left: await p.json(`[...__$("#u-form [name=teacher]").options].map(o => o.value)`),
    };
    report(
      "a teacher's account out of the table: on the map at once, offered no more",
      r.onMap.join() === "Ани Саргсян,true" && r.left.length === 6 && !r.left.includes("Ани Саргсян"),
      r,
    );
    // the same teacher among the accounts of the map: dressed from there
    await t.must(`__row("#m-list", "Ани Саргсян")?.querySelector(".gold")`);
    await t.press("#m-list", "Ани Саргсян", "Переодеть");
    await t.push(`[data-tab=accounts] [data-thing=cap]`);
    await t.push("[data-tab=accounts] .dress [type=submit]");
    await t.till(`!__$("[data-tab=accounts] .dress")`);
    r = { folded, wear: (await t.api("GET", "/character/all")).body.characters.map(c => c.wear.join()) };
    report("a teacher is among the accounts of the map and is dressed there, the logins are folded", folded && r.wear.length === 1 && r.wear[0].startsWith("cap:"), r);
    await p.eval(`__$(".members").scrollIntoView(); 1`);
    await sleep(1500);
    await p.picture(p.out("accounts-map.png"));
    r = await p.json(
      `{ own: !!__$("#u-own") && !__$("#u-list").textContent.includes("admin"), other: __button("#u-list", "ani", "Удалить").disabled }`,
    );
    report("one's own account cannot be deleted", r.own && !r.other, r);

    await t.push("#logout");
    await p.eval(`__sent.length = 0; 1`);
    await t.signIn("ani", "ani-password");
    await t.must(seen("#panel"));
    await t.quiet();
    r = await p.json(
      `{ who: __$("#who").textContent, tabs: [...document.querySelectorAll(".tabs button")].map(b => b.dataset.tab), names: !!__$("#say-who"), groups: [...__$("#a-group").options].map(o => o.value) }`,
    );
    await t.push(".tabs [data-tab=courses]");
    r.courses = await p.json(`[...document.querySelectorAll("#c-list b")].map(b => b.textContent)`);
    r.told = await p.json(`__told`);
    report(
      "a teacher has their own tabs and groups only",
      r.who === "Ани Саргсян · учитель" &&
        r.tabs.join() === "courses,attendance" &&
        !r.names &&
        r.groups.join() === "AI-1" &&
        r.courses.join() === "AI-1" &&
        !r.told.length,
      r,
    );

    r = {};
    for (const [method, path, body] of [
      ["GET", "/people"],
      ["GET", "/people?kind=teacher"],
      ["POST", "/people", { name: "Чужой", kind: "staff" }],
      ["PATCH", `/people/${david.id}`, { floor: 1 }],
      ["DELETE", `/people/${david.id}`],
      ["GET", "/accounts"],
      ["POST", "/accounts", { login: "second", password: "long-enough", role: "admin" }],
      ["PATCH", "/courses/AI-2", { expected: 1 }],
      ["GET", "/courses/AI-2/students"],
      ["POST", "/courses/AI-2/students", { name: "Чужой" }],
      ["GET", "/attendance/AI-2/2026-12-15"],
      ["PUT", "/attendance/AI-2/2026-12-15", { absent: [], present: 1 }],
      ["DELETE", "/attendance/AI-2/2026-12-15"],
    ])
      r[`${method} ${path.slice(0, 24)}`] = (await t.api(method, path, body)).status;
    report(
      "everything else is refused by the service",
      Object.values(r).every(s => s === 403),
      r,
    );
    r = { own: (await t.api("GET", "/courses/AI-1/students")).status };
    // (a name sent along is not listened to)
    await t.api("PUT", "/say", { text: "Моя строка", name: david.name });
    r.says = (await t.api("GET", "/office")).body.says;
    report(
      "a teacher's line is over their own head whatever name is sent",
      r.own === 200 && r.says["Ани Саргсян"] === "Моя строка" && !(david.name in r.says),
      r,
    );
  }),

  {
    name: "timetable: days",
    path: "schedules/",
    sites: ["new"],
    before: HANDS(),
    async run(p, report) {
      const t = tools(p),
        page = () =>
          p.json(
            `{ when: __$("#when").textContent, day: __$("#day-title").textContent, now: __$("#now").textContent, slots: document.querySelectorAll("#board .slot").length, live: document.querySelectorAll("#board .slot.live").length, line: !!__$(".nowline"), empty: __$("#board .empty")?.textContent ?? "", week: [...document.querySelectorAll("#week .dh")].map(d => d.textContent + (d.classList.contains("today") ? "*" : "")).join("|"), cells: [...document.querySelectorAll("#week .n")].filter(n => n.textContent === "1 занятие").length }`,
          ),
        /** the page at another ?date=, `script` run before it */
        go = async (date, script = "") => {
          const { result } = await p.send("Page.addScriptToEvaluateOnNewDocument", {
            source: `window.__here = ${JSON.stringify(date + script)}; ${script}`,
          });
          await p.eval(
            `{ const u = new URL(location.href); ${date === null ? `u.searchParams.delete("date")` : `u.searchParams.set("date", ${JSON.stringify(date)})`}; setTimeout(() => location.replace(u.href === location.href ? u.href + "&again" : u.href), 30); } 1`,
          );
          await t.must(
            `window.__here === ${JSON.stringify(date + script)} && __$("#when") && !__$("#when").textContent.startsWith("Загружаю")`,
          );
          await p.send("Page.removeScriptToEvaluateOnNewDocument", { identifier: result.identifier });
          return page();
        };
      await t.must(`__$("#board .slot")`);
      let r = await page();
      const today = r;
      report(
        "today: the lessons on, the line of now, the week round it",
        r.when.startsWith("Вторник, 15 декабря") &&
          r.day === "Сегодня" &&
          r.now.startsWith("14:10, идут 4 занятия в 4 из 6") &&
          r.slots === 6 &&
          r.live === 4 &&
          r.line &&
          r.week.split("|").length === 7 &&
          r.week.includes("15 дек.*") &&
          r.cells === 36,
        r,
      );
      r = await go("2026-12-23");
      report(
        "?date= of another week: its day and its week, no line of now",
        r.when.startsWith("Среда, 23 декабря") &&
          r.day.includes("23 дек") &&
          r.slots === 6 &&
          !r.live &&
          !r.line &&
          !r.now &&
          r.week.startsWith("пн, 21 дек.") &&
          !r.week.includes("*") &&
          r.cells === 36,
        r,
      );
      r = await go("2026-12-20");
      report(
        "?date= of a Sunday: no lessons, the last day of its week",
        r.when.startsWith("Воскресенье, 20 декабря") &&
          r.empty === "В этот день занятий нет." &&
          !r.slots &&
          r.week.startsWith("пн, 14 дек.") &&
          r.week.includes("15 дек.*"),
        r,
      );
      for (const wrong of ["2026-02-31", "2026-13-01", "завтра", ""]) {
        r = await go(wrong);
        report(`?date=${wrong} is today`, JSON.stringify(r) === JSON.stringify(today), r);
      }

      // a Sunday, 23:59 in Yerevan
      r = { before: await go(null, `__shift(${Date.parse("2026-12-20T19:59:00Z") - NOW});`) };
      await t.act(`__shift(120000); __tick()`);
      r.after = await page();
      await t.act(`__shift(${4 * HOUR}); __tick()`);
      r.utc = await page();
      report(
        "at midnight in Yerevan the day changes, and the week with it",
        r.before.when.startsWith("Воскресенье, 20 декабря") &&
          r.before.week.endsWith("20 дек.*") &&
          r.after.when.startsWith("Понедельник, 21 декабря") &&
          r.after.slots === 6 &&
          r.after.now.startsWith("00:01") &&
          r.after.week.startsWith("пн, 21 дек.*"),
        r,
      );
      report("and not at midnight in London", r.utc.when === r.after.when && r.utc.now.startsWith("04:01"), r.utc);

      const lesson = {
          _id: "x",
          roomName: "Alan Turing",
          roomType: "Classroom",
          group: "AI-1",
          teacher: "Ани Саргсян",
          studentEmployment: "Lesson",
          startDate: "2026-09-01T09:00:00.000Z",
          endDate: "2027-06-30T11:00:00.000Z",
          repeatDays: ["Tue"],
          isOneTime: false,
        },
        service = `["GET /api/schedules", 503]`,
        // (the classrooms service itself is asked page by page: never the real one from here)
        classrooms = (status, answer) => `["GET /api/schedules?page=", ${status}, ${JSON.stringify(answer ?? null)}]`;
      r = await go(null, `__wrong = [${classrooms(200, [lesson])}, ${service}];`);
      report(
        "the office's service down: the schedule is the classrooms service's own",
        r.slots === 1 && r.now.includes("идёт 1 занятие") && r.when.includes("1 помещение"),
        r,
      );
      r = await go(null, `__wrong = [${classrooms(0)}, ${service}];`);
      r.boards = await p.json(`[__$("#board").childElementCount, __$("#week").childElementCount]`);
      report(
        "both down: it is told, the page stands",
        r.when.startsWith("Не удалось загрузить расписание") &&
          r.when.includes("503") &&
          !r.slots &&
          r.day === "Сегодня" &&
          r.boards.join() === "0,0",
        r,
      );
      r = await go(null, `__wrong = [${classrooms(200, [])}, ["GET /api/schedules", 200, []]];`);
      report(
        "both with an empty schedule: told too, not shown as a day without lessons",
        r.when.startsWith("Не удалось загрузить расписание") && !r.empty,
        r,
      );
    },
  },
];
