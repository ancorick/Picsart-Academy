// More of the addresses (README.md, the table), and what the browser and the service may be like: the storage shut or full of
// rubbish, no answer, a late one, the clock over a lesson's start and over midnight; the small map, the viewers' pill.
import { chrome, NOW, SCHEDULE, sleep, SOON } from "../lib/chrome.mjs";
import { hand } from "../lib/input.mjs";

// The page's own clock, set to a moment as it opens; __later(ms) moves it on. (Date only: frames and timers go as they go)
const clockAt = at => `(() => {
  const R = Date, from = performance.now();
  let more = ${at};
  const now = () => Math.round(more + performance.now() - from);
  window.Date = new Proxy(R, {
    construct: (T, a, N) => Reflect.construct(T, a.length ? a : [now()], N === window.Date ? T : N),
    apply: () => new R(now()).toString(),
    get: (T, k) => (k === "now" ? now : T[k]),
  });
  window.__later = ms => { more += ms; };
})();`;
// Both services of the schedule in the page itself, so that nothing of the network is asked: how each answers is __service's
// ("ok", "down", "500", "empty", "late": when __answer() is called, "silent": the office's own never, the classrooms' one at once);
// __asked: what was asked for; __dropped: a request was given up by the page.
const service = (how, list = SCHEDULE) => `(() => {
  const real = window.fetch.bind(window), late = new Promise(r => (window.__answer = r)), office = { groups: { "AI-1": { expected: 12, present: 9 } }, staff: [{ id: "s1", name: "Нарек Манукян", role: "admin", roleLabel: "Администратор", floor: 1 }], says: {} };
  window.__asked = [];
  window.__service = ${JSON.stringify(how)};
  window.fetch = async (what, more) => {
    const url = String(what?.url ?? what), which = url.match(/\\/api\\/(schedules|office)/)?.[1];
    if (/\\/api\\/live$/.test(url)) throw new TypeError("no viewers here");
    if (!which) return real(what, more);
    window.__asked.push(url);
    (what?.signal ?? more?.signal)?.addEventListener("abort", () => { window.__dropped = true; });
    if (window.__service === "late" || (window.__service === "silent" && !url.includes("?page="))) await late;
    if (window.__service === "down") throw new TypeError("Failed to fetch");
    if (window.__service === "500") return new Response("<h1>500</h1>", { status: 500 });
    return new Response(JSON.stringify(window.__service === "empty" ? [] : which === "office" ? office : ${JSON.stringify(list)}), { headers: { "Content-Type": "application/json" } });
  };
})();`;
/** the visitor's browser has this kept as the page opens the first time */
const kept = what =>
  `try { if (!sessionStorage.getItem("check")) { sessionStorage.setItem("check", "1"); for (const [k, v] of Object.entries(${JSON.stringify(what)})) localStorage.setItem(k, v); } } catch {}`;

/** The same site at another address, the map up in it. */
async function at(p, search) {
  await p.noteLost();
  await p.eval(
    `window.__before = true; setTimeout(() => { location.href = location.pathname + ${JSON.stringify(search)}; }, 0); 1`,
  );
  if (!(await p.waitFor(() => p.eval(`!window.__before`).catch(() => false))))
    throw new Error(`the page did not go to ${search}`);
  await p.ready();
}
const has = (p, selector) =>
  p.eval(
    `(() => { const e = document.querySelector(${JSON.stringify(selector)}); return !!e && !e.hidden && e.getClientRects().length > 0; })()`,
  );
const asks = (p, name) => p.eval(`new URLSearchParams(location.search).get(${JSON.stringify(name)})`);
const now = p =>
  p.eval(
    `({ count: document.querySelector(".nw-count")?.textContent ?? "", on: [...document.querySelectorAll(".nw-row.on .nw-main")].map(b => b.title.replace("Показать ", "")).sort().join(), text: document.querySelector(".nw-body")?.innerText.replace(/\\s+/g, " ").trim().slice(0, 120) ?? "" })`,
  );
const lessons = p => p.eval(`[1, 2].flatMap(n => [...__office.worlds.get(n).lessons.keys()]).sort().join()`);
/** the life goes on: somebody walked meanwhile */
const alive = p =>
  p.eval(`(async () => {
    const where = () => [1, 2].flatMap(n => __office.worlds.get(n).robots.map(r => r.i + r.j)).join();
    const was = where();
    __office.step(5);
    return where() !== was;
  })()`);
const ON = "Ada Lovelace,Alan Turing,Claude Shannon,Vardan Grigoryan"; // at NOW

export default [
  {
    name: "a link to a person",
    sites: ["new"],
    before: clockAt(NOW) + service("ok"),
    url: `&who=${encodeURIComponent("Ани Саргсян")}`,
    async run(p, report) {
      await p.ready();
      const who = () =>
        p.eval(
          `(() => { const s = __office.state(), all = [1, 2].flatMap(n => __office.worlds.get(n).robots); return { name: all.find(r => r.key === s.person)?.name ?? null, tracking: s.tracking, floor: s.floor, at: all.find(r => r.key === s.person)?.floor ?? null }; })()`,
        );
      const found = r => r.name !== null && r.tracking && r.floor === r.at;
      const teacher = await p.waitFor(who, found, 12000);
      report(
        "a link to a teacher: the camera is with them, on their floor",
        found(teacher) && teacher.name === "Ани Саргсян",
        teacher,
      );
      await at(p, `?test&who=${encodeURIComponent(" нарек   МАНУКЯН ")}`);
      const staff = await p.waitFor(who, found, 12000);
      report(
        "a link to one of the staff, however the name is written",
        found(staff) && staff.name === "Нарек Манукян",
        staff,
      );
      await at(p, `?test&who=${encodeURIComponent("Никто Такой")}`);
      await p.waitFor(
        () => lessons(p),
        l => l === ON,
        12000,
      );
      await sleep(1500);
      const nobody = { ...(await who()), room: (await p.state()).room, alive: await alive(p) };
      report(
        "a link to nobody of the building: the map as it opens",
        nobody.name === null && !nobody.tracking && nobody.room === null && nobody.alive,
        nobody,
      );
    },
  },
  {
    name: "a link to no room",
    sites: ["new"],
    before: clockAt(NOW) + service("ok"),
    url: "&room=No%20Such%20Room",
    async run(p, report) {
      await p.ready();
      await sleep(1500);
      const look = async () => {
        const s = await p.state(),
          c = await p.cam();
        return {
          room: s.room,
          card: s.card,
          floor: s.floor,
          whole: Math.abs(c.z / c.fit - 1) < 0.35,
          alive: await alive(p),
        };
      };
      const wrong = await look();
      report(
        "a link to a room that is not there: the map as it opens",
        wrong.room === null && wrong.card === null && wrong.whole && wrong.alive,
        wrong,
      );
      await at(p, "?test&room=%E0%A4%A&who=");
      await sleep(1200);
      const odd = await look();
      report("a broken link: the same", odd.room === null && odd.whole && odd.alive, odd);
      await at(p, "?test&room=%20alan%20%20TURING");
      const r = await p.waitFor(
        () => p.state(),
        s => s.room !== null,
        8000,
      );
      report("a room's name in other letters and spaces", r.room === "Alan Turing" && r.floor === 2, {
        room: r.room,
        floor: r.floor,
      });
    },
  },
  {
    name: "the ways in by ?open",
    sites: ["new"],
    before: clockAt(NOW) + service("ok") + kept({ "office-now-open": "0" }),
    url: "&open=lessons",
    async run(p, report) {
      await p.ready();
      const r = {
        lessons: await p.waitFor(() => has(p, ".now.open .nw-row"), Boolean, 8000),
        left: await asks(p, "open"),
      };
      report("?open=lessons opens the folded lessons, its word leaves the address", r.lessons && r.left === null, r);
      await at(p, "?test&open=search");
      const s = {
        open: await p.waitFor(() => has(p, ".search"), Boolean, 8000),
        typed: await p.waitFor(
          () => p.eval(`document.activeElement?.matches(".search input") ?? false`),
          Boolean,
          3000,
        ),
        left: await asks(p, "open"),
      };
      report("?open=search opens the search, the keys go to it", s.open && s.typed && s.left === null, s);
      await at(p, "?test&open=floor2");
      const f = await p.waitFor(
        () => p.state(),
        v => v.floor === 2,
        8000,
      );
      report("?open=floor2 opens floor 2", f.floor === 2 && (await asks(p, "open")) === null, { floor: f.floor });
      await p.eval(`localStorage.setItem("office-now-open", "0"); localStorage.setItem("office-v2-floor", "1"); 1`);
      await at(p, "?test&open=nonsense");
      await sleep(2000);
      const n = {
        floor: (await p.state()).floor,
        search: await has(p, ".search"),
        lessons: await has(p, ".now.open"),
        left: await asks(p, "open"),
      };
      report("?open with another word opens nothing", n.floor === 1 && !n.search && !n.lessons && n.left === null, n);
    },
  },
  {
    name: "?hello and ?wear",
    sites: ["new"],
    before: clockAt(NOW) + service("ok") + kept({ "office-v2-hello": "1" }),
    url: "&hello&wear=hoodie:red,no-such:red,,hoodie:sky,jeans:no-such,:",
    async run(p, report) {
      await p.ready();
      const card = await p.waitFor(() => has(p, ".hello.on"), Boolean, 8000);
      await p.push(".hello .hl-x");
      const gone = await p.waitFor(() => p.eval(`!document.querySelector(".hello")`), Boolean, 4000);
      report("?hello shows the first visit's card though it was seen, and it shuts", card && gone, { card, gone });
      const looks = () =>
        p.eval(`[...new Set([1, 2].flatMap(n => __office.worlds.get(n).robots.map(r => [...r.wear].sort().join())))]`);
      const odd = await looks();
      report(
        "?wear with things and colours there are not: what is right of it, on everyone",
        odd.length === 1 && odd[0] === "hoodie:sky,jeans:blue",
        odd.slice(0, 4),
      );
      for (const [ask, what] of [
        ["wear=", "nothing in it"],
        ["wear=%00,constructor:red,__proto__,::,", "rubbish in it"],
      ]) {
        await at(p, `?test&${ask}`);
        const none = await looks();
        report(`?wear with ${what}: everyone in nothing`, none.length === 1 && none[0] === "", none.slice(0, 4));
      }
    },
  },
  {
    name: "?lq",
    sites: ["new"],
    before: clockAt(NOW) + service("ok") + kept({ "office-v2-quality": "medium" }),
    url: "&lq",
    async run(p, report) {
      await p.ready();
      const how = async () => {
        const s = await p.state();
        return `${s.quality} ${s.auto ? "auto" : "chosen"} ${await p.eval(`localStorage.getItem("office-v2-quality")`)}`;
      };
      const r = [await how()];
      await at(p, "?test&lq=0");
      r.push(await how());
      await at(p, "?test&lq=auto");
      r.push(await how());
      report(
        "?lq, ?lq=0, ?lq=auto: low, high, by itself; the choice kept stays",
        r[0] === "low chosen medium" && r[1] === "high chosen medium" && / auto medium$/.test(r[2]),
        r,
      );
      await p.eval(`__office.quality("low"); 1`);
      const chosen = { how: await how(), lq: await asks(p, "lq") };
      report(
        "another quality chosen: ?lq leaves the address, the choice is kept",
        chosen.how === "low chosen low" && chosen.lq === null,
        chosen,
      );
    },
  },
  {
    name: "?snow",
    sites: ["new"],
    before: `${clockAt(NOW)} if (location.search.includes("summer")) __later(${-200 * 864e5});${service("ok")}`,
    url: "&snow=0",
    async run(p, report) {
      await p.ready();
      const flakes = async some =>
        p.waitFor(
          () => p.eval(`__office.snow().length`),
          n => (some ? n > 0 : false),
          some ? 8000 : 1200,
        );
      const r = { 0: await flakes(false) };
      await at(p, "?test&snow=nonsense");
      r.december = await flakes(true);
      await at(p, "?test&summer&snow=1");
      r["1 in May"] = await flakes(true);
      await at(p, "?test&summer&snow=nonsense");
      r["nonsense in May"] = await flakes(false);
      report(
        "?snow=0 none, ?snow=1 even in May, another word: by the season",
        r["0"] === 0 && r.december > 0 && r["1 in May"] > 0 && r["nonsense in May"] === 0,
        r,
      );
    },
  },
  {
    name: "?backend=default",
    sites: ["new"],
    before: clockAt(NOW) + service("ok"),
    async run(p, report) {
      await p.ready();
      const kept = () => p.eval(`localStorage.getItem("office-backend")`),
        asked = () => p.eval(`__asked.find(u => u.includes("/api/schedules"))`);
      const r = [await kept(), await asked()];
      await at(p, "?test");
      r.push(await kept(), await asked());
      report(
        "another service is remembered",
        !!r[0] && r[1] === `${r[0]}/api/schedules` && r[2] === r[0] && r[3] === r[1],
        r,
      );
      await at(p, "?test&backend=default");
      const d = [await kept(), await asked()];
      report(
        "?backend=default forgets it: the site's own is asked",
        d[0] === null && !!d[1] && d[1] !== r[1] && d[1].endsWith("/api/schedules"),
        d,
      );
    },
  },
  {
    name: '"back" after panels',
    sites: ["new"],
    before: clockAt(NOW) + service("ok"),
    async run(p, report) {
      await p.ready();
      await p.waitFor(() => has(p, ".nw-row.on"), Boolean, 8000);
      const n = await p.eval(`history.length`);
      for (const act of ["search", "time", "logs"]) {
        await p.eval(`document.querySelector(".hud [data-act=${act}]").click(); 1`);
        await sleep(400);
        await p.press("Escape", "Escape", 27);
        await sleep(300);
      }
      await p.eval(`document.querySelector('.nw-main[title="Показать Alan Turing"]').click(); 1`);
      const room = await p.waitFor(() => asks(p, "room"), Boolean, 5000),
        steps = (await p.eval(`history.length`)) - n;
      report(
        'panels and rooms make no step for "back", the room is in the address',
        steps === 0 && room === "Alan Turing",
        { steps, room },
      );
      await p.waitFor(
        () => p.state(),
        s => s.room === "Alan Turing",
        5000,
      );
      const is = () =>
        p.eval(
          `(document.querySelector("#wardrobe")?.open ? "open " : "shut ") + new URLSearchParams(location.search).get("room")`,
        );
      await p.eval(
        `document.querySelector("#settings-btn").click(); setTimeout(() => document.querySelector("[data-open=me]").click(), 50); 1`,
      );
      const r = [await p.waitFor(is, v => v.startsWith("open"), 5000)];
      await p.eval(`history.back(); 1`);
      r.push(await p.waitFor(is, v => v.startsWith("shut"), 5000));
      await p.eval(`history.forward(); 1`);
      r.push(await p.waitFor(is, v => v.startsWith("open"), 5000));
      await p.eval(`history.back(); 1`);
      r.push(await p.waitFor(is, v => v.startsWith("shut"), 5000));
      const s = await p.state();
      report(
        '"back" out of the wardrobe leaves the room looked at and its address',
        r.join() === "open Alan Turing,shut Alan Turing,open Alan Turing,shut Alan Turing" &&
          s.room === "Alan Turing" &&
          s.floor === 2,
        { r, room: s.room },
      );
    },
  },
  {
    name: "the storage is shut",
    sites: ["new"],
    before: `${clockAt(NOW)}${service("ok")}for (const k of ["localStorage", "sessionStorage"]) Object.defineProperty(window, k, { get() { throw new DOMException("The operation is insecure.", "SecurityError"); } });`,
    async run(p, report) {
      await p.ready();
      const on = await p.waitFor(
        () => lessons(p),
        l => l === ON,
        10000,
      );
      report("the storage shut: the map and the lessons are there", on === ON && (await alive(p)), on);
      await p.push(".nw-head");
      const folded = await p.waitFor(
        () => has(p, ".now.open"),
        v => !v,
        3000,
      );
      await p.push("[data-floor='2']");
      const floor = (
        await p.waitFor(
          () => p.state(),
          s => s.floor === 2,
          5000,
        )
      ).floor;
      await p.eval(`__office.quality("low"); 1`);
      const quality = (await p.state()).quality;
      report("the storage shut: what is chosen holds for the visit", !folded && floor === 2 && quality === "low", {
        folded,
        floor,
        quality,
      });
    },
  },
  {
    name: "rubbish in the storage",
    sites: ["new"],
    before:
      clockAt(NOW) +
      service("ok") +
      kept({
        "office-v2-quality": "ultra",
        "office-v2-light": "99999999999999",
        "office-v2-hello": "{",
        "office-v2-floor": "7",
        "office-now-open": "null",
        "office-viewers-eye": "{}",
        "office-v2-me": '{"first":{"a":1},"last":["x"],"wear":"hoodie"}',
        "office-v2-floor1-items-r1": "[[[",
      }),
    async run(p, report) {
      await p.ready();
      const on = await p.waitFor(
        () => lessons(p),
        l => l === ON,
        10000,
      );
      const look = async () => ({
        floor: (await p.state()).floor,
        panel: await has(p, ".now.open"),
        me: await p.eval(`[1, 2].some(n => __office.worlds.get(n).robots.some(r => r.me))`),
        eye: await p.eval(`document.querySelector(".viewers").getAttribute("aria-pressed")`),
      });
      const r = await look();
      report(
        "rubbish under every key: all as at a first visit",
        on === ON && r.floor === 1 && r.panel && !r.me && r.eye === "true",
        { on, ...r },
      );
      // (a time to come is no time this device was found slow at)
      await at(p, "?test&lq=auto");
      const q = await p.state(),
        small = await p.eval(`(navigator.deviceMemory ?? 8) <= 2 || navigator.hardwareConcurrency <= 2`);
      report("a wrong date of a slow device does not make the picture low", q.auto && (small || q.quality !== "low"), {
        quality: q.quality,
        auto: q.auto,
      });
      for (const bad of ["не адрес", "http://", "{"]) {
        await p.eval(
          `localStorage.setItem("office-backend", ${JSON.stringify(bad)}); localStorage.setItem("office-v2-me", "{\\"first\\":"); 1`,
        );
        await at(p, "?test");
        const l = await p.waitFor(
          () => lessons(p),
          v => v === ON,
          10000,
        );
        report(
          `"${bad}" kept for the service's address: the map lives, the lessons come`,
          l === ON && (await alive(p)),
          l,
        );
      }
    },
  },
  ...[
    ["down", "the service does not answer"],
    ["500", "the service answers 500"],
    ["empty", "the service gives an empty list"],
  ].map(([how, name]) => ({
    name,
    sites: ["new"],
    before: clockAt(NOW) + service(how),
    async run(p, report) {
      await p.ready();
      await p.waitFor(
        () => p.eval(`__asked.filter(u => u.includes("/api/schedules")).length`),
        n => n > 1,
        8000,
      );
      await sleep(600);
      const r = {
        asked: await p.eval(`__asked.filter(u => u.includes("/api/schedules")).length`),
        lessons: await lessons(p),
        alive: await alive(p),
        panel: (await now(p)).text,
      };
      report(
        `${name}: both are asked, once each; the office lives on without lessons`,
        r.asked === 2 && r.lessons === "" && r.alive && !!r.panel,
        r,
      );
      await p.press("k", "KeyK", 75, { modifiers: 2 });
      await p.set(".search input", "turing");
      const found = await p.waitFor(
        () => p.eval(`document.querySelector(".sr-list li")?.textContent ?? ""`),
        Boolean,
        3000,
      );
      await p.press("Enter", "Enter", 13);
      const s = await p.waitFor(
        () => p.state(),
        v => v.room === "Alan Turing",
        5000,
      );
      report(`${name}: the search goes to a room`, found.startsWith("Alan Turing") && s.room === "Alan Turing", {
        found,
        room: s.room,
      });
    },
  })),
  {
    name: "the service answers late",
    sites: ["new"],
    before: clockAt(NOW) + service("late"),
    async run(p, report) {
      await p.ready();
      await sleep(1500);
      const was = { ...(await now(p)), lessons: await lessons(p), alive: await alive(p) };
      report(
        "no answer yet: the map is open and lives, the panel says that the schedule is on its way",
        was.lessons === "" && was.alive && was.text.includes("загружается"),
        was,
      );
      await p.eval(`__service = "ok"; __answer(); 1`);
      const on = await p.waitFor(
          () => lessons(p),
          l => l === ON,
          5000,
        ),
        is = await p.waitFor(
          () => now(p),
          v => v.count === "4",
          3000,
        );
      report("the late answer: the lessons are on, in the panel too", on === ON && is.count === "4" && is.on === ON, {
        on,
        ...is,
      });
    },
  },
  {
    name: "the service is silent",
    sites: ["new"],
    before: clockAt(NOW) + service("silent"),
    async run(p, report) {
      await p.ready();
      const on = await p.waitFor(
          () => lessons(p),
          l => l === ON,
          12000,
        ),
        is = await p.waitFor(
          () => now(p),
          v => v.count === "4",
          3000,
        ),
        r = { on, count: is.count, dropped: await p.eval(`!!window.__dropped`), alive: await alive(p) };
      report(
        "the office's service silent: the lessons come from the classrooms' one, the silent one is waited for still",
        r.on === ON && r.count === "4" && !r.dropped && r.alive,
        r,
      );
      await p.eval(`__answer(); 1`);
      await sleep(800);
      report("the silent one awake at last: all stays as it is", (await lessons(p)) === ON && (await alive(p)));
    },
  },
  {
    name: "the service is silent, schedules/",
    sites: ["new"],
    path: "schedules/",
    before: clockAt(NOW) + service("silent"),
    async run(p, report) {
      const text = () => p.eval(`document.body?.innerText.replace(/\\s+/g, " ").trim() ?? ""`).catch(() => ""),
        first = await p.waitFor(text, t => t.includes("Загружаю расписание"), 8000),
        then = await p.waitFor(text, t => t.includes("Alan Turing"), 12000);
      report(
        "schedules/ with the office's service silent: the board comes from the classrooms' one",
        first.includes("Загружаю") && then.includes("Alan Turing") && !then.includes("Загружаю"),
        then.slice(0, 160),
      );
    },
  },
  {
    name: "the clock over a lesson's start",
    sites: ["new"],
    before: clockAt(Date.parse("2026-12-15T14:50:00+04:00")) + service("ok"),
    async run(p, report) {
      await p.ready();
      const before = "Ada Lovelace,Alan Turing",
        after = "Ada Lovelace,Grace Hopper";
      const was = {
        on: await p.waitFor(
          () => lessons(p),
          l => l === before,
          10000,
        ),
        panel: await p.waitFor(
          () => now(p),
          v => v.on === before,
          3000,
        ),
      };
      report("ten minutes to three: two lessons on", was.on === before && was.panel.on === before, was);
      await p.eval(`__later(10 * 60000 + 5000); 1`);
      const is = {
        on: await p.waitFor(
          () => lessons(p),
          l => l === after,
          5000,
        ),
        panel: await p.waitFor(
          () => now(p),
          v => v.on === after,
          3000,
        ),
      };
      report(
        "three o'clock: one has ended, another begun, by themselves",
        is.on === after && is.panel.on === after,
        is,
      );
      const there = await p.eval(`(() => {
        for (let k = 0; k < 40; k++) {
          __office.step(5);
          for (const n of [1, 2]) {
            const w = __office.worlds.get(n), l = w.lessons.get("Grace Hopper"), r = w.L.rooms.find(q => q.name === "Grace Hopper");
            if (!l || !r) continue;
            const all = w.robots.filter(q => l.people.includes(q.key)), inside = all.filter(q => q.i >= r.i0 && q.i <= r.i0 + r.w && q.j >= r.j0 && q.j <= r.j0 + r.d).length;
            if (all.length && inside === l.people.length) return { people: l.people.length, inside, seconds: 5 * (k + 1) };
          }
        }
        return { people: 0 };
      })()`);
      report("the lesson begun: its people have come", there.people > 0, there);
    },
  },
  {
    name: "the clock over midnight",
    sites: ["new"],
    before:
      clockAt(Date.parse("2026-12-15T23:55:00+04:00")) +
      service("ok", [
        {
          ...SCHEDULE[0],
          startDate: "2026-09-01T19:00:00.000Z",
          endDate: "2027-06-30T19:59:00.000Z",
          repeatDays: ["Tue"],
        },
        // (00:02 in Yerevan is the day before by UTC)
        {
          ...SCHEDULE[1],
          startDate: "2026-09-01T20:02:00.000Z",
          endDate: "2027-06-30T21:30:00.000Z",
          repeatDays: ["Wed"],
        },
      ]),
    async run(p, report) {
      await p.ready();
      const was = {
        on: await p.waitFor(
          () => lessons(p),
          l => l === "Alan Turing",
          10000,
        ),
        panel: await p.waitFor(
          () => now(p),
          v => v.on === "Alan Turing",
          3000,
        ),
      };
      report(
        "five minutes to midnight in Yerevan: Tuesday's lesson is on",
        was.on === "Alan Turing" && was.panel.on === "Alan Turing",
        was,
      );
      await p.eval(`__later(10 * 60000); 1`);
      const is = {
        on: await p.waitFor(
          () => lessons(p),
          l => l === "Ada Lovelace",
          5000,
        ),
        panel: await p.waitFor(
          () => now(p),
          v => v.on === "Ada Lovelace",
          3000,
        ),
      };
      is.asked = await p.waitFor(
        () => p.eval(`__asked.filter(u => u.includes("/api/office")).map(u => u.split("date=")[1]).join()`),
        v => v.includes("2026-12-16"),
        6000,
      );
      report(
        "past midnight: Wednesday's lesson, and Wednesday's numbers asked for",
        is.on === "Ada Lovelace" &&
          is.panel.on === "Ada Lovelace" &&
          is.asked.startsWith("2026-12-15") &&
          is.asked.includes("2026-12-16"),
        is,
      );
      report("past midnight: the office lives on", await alive(p));
    },
  },
  {
    name: "the small map",
    sites: ["new"],
    before: clockAt(NOW) + service("ok"),
    async run(p, report) {
      await p.ready();
      await p.home(1);
      const box = await p.eval(
        `(() => { const e = document.querySelector(".minimap"), r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, on: e.classList.contains("on"), hit: document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === e }; })()`,
      );
      report("the whole floor on the screen: no small map, and nothing of it under the hand", !box.on && !box.hit, box);
      for (let k = 0; k < 3; k++) await p.push("[data-act=in]");
      await p.waitFor(() => p.eval(`document.querySelector(".minimap").classList.contains("on")`), Boolean, 4000);
      await p.still();
      await sleep(400); // (it slides in)
      const r = await p.eval(
        `(() => { const b = document.querySelector(".minimap").getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; })()`,
      );
      const click = async (u, v) => {
        await p.click(r.x + r.w * u, r.y + r.h * v);
        await p.waitFor(
          () => p.state(),
          s => !s.moving,
          5000,
        );
        await p.still();
        return p.cam();
      };
      const left = await click(0.4, 0.5),
        middle = await click(0.5, 0.5),
        right = await click(0.6, 0.5),
        low = await click(0.5, 0.6),
        step = right.x - left.x;
      const good =
        step > 0 &&
        Math.abs(left.x + right.x - 2 * middle.x) < step * 0.04 &&
        Math.abs(low.x - middle.x) < step * 0.04 &&
        low.y > middle.y &&
        Math.abs(left.z - low.z) < 0.001;
      report("a click on the small map takes the camera there", good, {
        left: left.x,
        middle: middle.x,
        right: right.x,
        down: low.y - middle.y,
      });
      await p.move(r.x + r.w * 0.5, r.y + r.h * 0.5);
      await p.mouse("mousePressed", r.x + r.w * 0.5, r.y + r.h * 0.5, { buttons: 1, clickCount: 1 });
      // (out of it with the button held: still its own)
      for (const u of [0.52, 0.55, 0.58, 0.6])
        await p.mouse("mouseMoved", r.x + r.w * u, r.y + r.h * 0.5, { buttons: 1 });
      await p.mouse("mouseReleased", r.x + r.w * 0.6, r.y + r.h * 0.5, { clickCount: 1 });
      await p.still();
      const drag = await p.cam();
      await p.move(r.x + r.w * 0.4, r.y + r.h * 0.5);
      await p.frames(4);
      const after = await p.cam();
      report(
        "dragged on it the camera goes along, let go it stays",
        Math.abs(drag.x - right.x) < step * 0.04 && after.x === drag.x && (await p.state()).room === null,
        { drag: drag.x, right: right.x, after: after.x },
      );
    },
  },
  {
    name: "the viewers' pill",
    before: SOON,
    sites: ["new"],
    service: true,
    async run(p, report) {
      await p.ready();
      const other = await chrome();
      try {
        const page = await other.page("about:blank"),
          q = hand(page, { url: await p.eval(`location.href`), old: false });
        await page.send("Emulation.setFocusEmulationEnabled", { enabled: true });
        await page.send("Page.addScriptToEvaluateOnNewDocument", { source: SOON });
        await q.open();
        await q.ready();
        const pill = o =>
          o.eval(
            `(() => { const e = document.querySelector(".viewers"); return { n: e.hidden ? null : e.querySelector(".vw-n").textContent, eye: e.getAttribute("aria-pressed"), dots: document.querySelectorAll(".viewer-dots i:not(.out)").length }; })()`,
          );
        const both = async good => {
          const r = [];
          for (const o of [p, q]) r.push(await o.waitFor(() => pill(o), good, 10000));
          return r;
        };
        await p.home(1);
        await q.home(1);
        const n = await both(v => v.n === "2");
        report(
          "two pages open: both say so",
          n.every(v => v.n === "2"),
          n,
        );
        // (each hand over the map, moved till the other has it: said once a second here)
        const wave = async (o, seen, good) => {
          for (let k = 0; k < 60; k++) {
            await o.move(700 + (k % 5) * 25, 420);
            await sleep(150);
            const v = await pill(seen);
            if (good(v)) return v;
          }
          return pill(seen);
        };
        // (whoever has not had the pointer over the map is on no floor yet, and is told of nobody)
        await q.move(720, 420);
        await q.move(700, 420);
        const seen = [await wave(p, q, v => v.dots === 1), await wave(q, p, v => v.dots === 1)];
        report(
          "each sees the other's dot, not its own",
          seen.every(v => v.dots === 1),
          seen,
        );
        // the dot is where the hand is: on the same floor seen the same way, the same point of the screen
        await p.move(760, 430);
        const place = await q.waitFor(
          () =>
            q.eval(
              `(() => { const r = document.querySelector(".viewer-dots i:not(.out)")?.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : [0, 0]; })()`,
            ),
          ([x, y]) => Math.hypot(x - 760, y - 430) < 12,
          5000,
        );
        report("the dot is where the other's pointer is", Math.hypot(place[0] - 760, place[1] - 430) < 12, place);
        await p.push(".viewers");
        const off = [
          await p.waitFor(
            () => pill(p),
            v => v.eye === "false" && v.dots === 0,
            5000,
          ),
          await q.waitFor(
            () => pill(q),
            v => v.dots === 0,
            5000,
          ),
        ];
        await p.move(800, 440);
        await sleep(3000);
        off.push(await pill(q));
        const keptOff = await p.eval(`localStorage.getItem("office-viewers-eye")`);
        report(
          "the pill turned off: no dots here, this one's gone there, both counted still",
          off[0].eye === "false" &&
            off[0].dots === 0 &&
            off[1].dots === 0 &&
            off[2].dots === 0 &&
            off.every(v => v.n === "2") &&
            keptOff === "0",
          { off, keptOff },
        );
        await p.push(".viewers");
        const on = [
          await wave(p, q, v => v.dots === 1),
          await p.waitFor(
            () => pill(p),
            v => v.dots === 1,
            5000,
          ),
        ];
        report("turned on again: both are seen again", on.every(v => v.dots === 1) && on[1].eye === "true", on);
        await q.push("[data-floor='2']");
        const apart = await p.waitFor(
          () => pill(p),
          v => v.dots === 0,
          5000,
        );
        report("the other gone to floor 2: no dot of theirs here", apart.dots === 0 && apart.n === "2", apart);
        await page.close();
        const alone = await p.waitFor(
          () => pill(p),
          v => v.n === "1",
          8000,
        );
        report("the other page shut: one is left", alone.n === "1" && !q.errors.length, {
          ...alone,
          errors: q.errors.slice(0, 2),
        });
      } finally {
        await other.close();
      }
    },
  },
];
