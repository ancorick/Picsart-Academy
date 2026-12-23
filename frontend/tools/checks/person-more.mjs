// One's own person by the hand: made, found, dressed anew, taken away; what the browser kept of them, good or broken; on a
// phone; on the stairs and past the lessons. (tools/checks/person.mjs: the short of it, by the page's own presses.)
import { MEMBER, NOW, sleep, SOON } from "../lib/chrome.mjs";

const KEY = "office-v2-me",
  WAIT = 8000;
/** what the browser has from before, as the old site wrote it; once: a page loaded anew has what it left itself */
const kept = text => `try { if (!sessionStorage.kept) { sessionStorage.kept = 1; localStorage.setItem("${KEY}", ${JSON.stringify(text)}); } } catch {}`;
/** the made-up service's account (tools/lib/chrome.mjs), as its name stands in the two fields */
const ACCOUNT = `${MEMBER.first}|${MEMBER.last}`;
const ARAM = { first: "Арам", last: "Петросян", wear: ["jeans:blue", "hoodie:red"] };

const ALL = `[...__office.worlds.values()].flatMap(w => w.robots).concat(__office.flyers)`;
/** everything there is to know of them at once */
const SEEN = `(() => {
  const q = s => document.querySelector(s), shown = s => !!q(s)?.getClientRects().length, d = q("#wardrobe"), a = document.activeElement,
    me = ${ALL}.filter(r => r.me), s = __office.state();
  return {
    open: !!d?.open, address: /[?&]wardrobe(&|$)/.test(location.search), naming: shown("#wd-first") && getComputedStyle(q("#wd-first")).visibility !== "hidden",
    focus: a?.id || a?.className || "", errors: [q("#wd-first-err")?.textContent, q("#wd-last-err")?.textContent].join("|"),
    typed: [q("#wd-first")?.value, q("#wd-last")?.value].join("|"), look: q(".wd-look")?.getAttribute("aria-label")?.replace("Ваш робот: ", ""),
    who: shown(".wd-who") ? q(".wd-who").textContent : "", tab: q(".wd-tab[aria-selected=true]")?.dataset.tab,
    back: !q("[aria-label='Отменить']")?.disabled, ahead: !q("[aria-label='Вернуть']")?.disabled,
    kept: localStorage.getItem("${KEY}"), me: me.length, name: me[0]?.name ?? "", wear: me[0]?.wear.join() ?? "", at: me[0] ? [me[0].i, me[0].j] : null,
    person: s.person,
  };
})()`;

/** The hand on the wardrobe; finger: taps in the mouse's place. */
function at(p, finger = false) {
  // where a thing is once it stands still (no panel it is in still grows) and nothing lies over it; scrolled to, as one would
  const place = async s => {
    let was = "";
    const xy = await p.waitFor(
      async () => {
        const v = await p.eval(`(async () => {
          await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
          const el = [...document.querySelectorAll(${JSON.stringify(s)})].find(e => e.getClientRects().length);
          if (!el || el.disabled || document.getAnimations().some(a => a.playState === "running" && a.effect?.target?.contains(el) && a.effect.target !== el)) return null;
          el.scrollIntoView({ block: "center", inline: "nearest" });
          const b = el.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2, top = document.elementFromPoint(x, y);
          return el === top || el.contains(top) || top?.contains(el) && top.matches("label, button") ? [x, y] : null;
        })()`);
        const same = v && String(v) === was;
        was = String(v);
        return same ? v : null;
      },
      Boolean,
      WAIT,
    );
    if (!xy)
      throw new Error(
        `nothing to press at ${s}: ${await p.eval(`(() => { const e = document.querySelector(${JSON.stringify(s)}), b = e?.getBoundingClientRect(), t = b && document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return e ? [b.x, b.y, b.width, b.height, e.disabled ? "off" : "on", "under", t?.outerHTML.slice(0, 80)].join(" ") : "none such"; })()`)}`,
      );
    return xy;
  };
  const h = {
    place,
    seen: () => p.json(SEEN),
    till: good => p.waitFor(h.seen, good, WAIT),
    /** is it so, soon */
    is: async good => !!good(await h.till(good)),
    async press(s) {
      const [x, y] = await place(s);
      await (finger ? p.tap(x, y) : p.click(x, y));
    },
    type: text => p.send("Input.insertText", { text }),
    enter: () => p.press("Enter", "Enter", 13, { text: "\r" }),
    escape: () => p.press("Escape", "Escape", 27),
    async write(s, text) {
      await h.press(s);
      await p.eval(`document.activeElement.select?.(); 1`);
      await h.type(text);
    },
    /** both names rubbed out, the first to be written */
    async empty() {
      await p.eval(`for (const s of ["#wd-last", "#wd-first"]) { const e = document.querySelector(s); e.value = ""; e.focus(); } 1`);
    },
    async wardrobe() {
      await h.press("#settings-btn");
      await h.press("[data-open=me]");
      if (!(await h.is(v => v.open))) throw new Error("the wardrobe did not open");
    },
    shut: () => h.is(v => !v.open && !v.address),
    /** what the search has for it: [name, what they are] */
    async find(text) {
      if (finger) {
        await h.press("#more-btn");
        await h.press("[data-act=search]");
      } else await p.press("k", "KeyK", 75, { modifiers: 2 });
      await p.waitFor(() => p.eval(`document.activeElement === document.querySelector(".search input")`), Boolean, WAIT);
      await h.type(text);
      return p.json(`[...document.querySelectorAll("#sr-list li")].map(l => (l.children.length ? [...l.children].map(c => c.textContent) : [l.textContent]))`);
    },
  };
  return h;
}
/** The names of what did not hold. */
const wrong = r => Object.keys(r).filter(k => r[k] !== true);
/**
 * The robot's picture in the panel, small: 32 by 32 squares, how light each is. (Not the pixels themselves: read back time
 * and again, a canvas goes from the graphics card to the processor, and its edges are smoothed another way there.)
 */
const LOOK = `(() => {
  const c = document.querySelector(".wd-look"), { width: w, height: h } = c, d = c.getContext("2d").getImageData(0, 0, w, h).data, N = 32, sum = new Array(N * N).fill(0);
  for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k += 4) sum[((y * N / h) | 0) * N + ((x * N / w) | 0)] += (d[k] + d[k + 1] + d[k + 2]) * d[k + 3] / 765;
  return sum.map(v => Math.round(v * N * N / w / h));
})()`;
/** how far two of them are from each other, 0..255: the same picture is under 0.2, the next side over 1 */
const apart = (a, b) => a.reduce((n, v, k) => n + Math.abs(v - b[k]), 0) / a.length,
  alike = (a, b) => !!a && !!b && apart(a, b) < 0.4;
/** the same picture three times over: it is drawn as it will be */
async function lookOf(p) {
  let was = null,
    n = 0;
  return p.waitFor(
    async () => {
      const v = await p.eval(LOOK);
      n = String(v) === String(was) ? n + 1 : 0;
      was = v;
      return n > 2 ? v : null;
    },
    v => v !== null,
    WAIT,
  );
}

export default [
  {
    name: "a person made from nothing",
    async run(p, report) {
      await p.ready();
      const h = at(p),
        r = {};
      await h.wardrobe();
      await h.press("[data-tab=clothes]");
      await h.press("[data-thing=hoodie]");
      r["under the account's name"] = await h.is(v => v.who === ACCOUNT.replace("|", " ") && !v.naming);
      await h.press(".wd-who");
      r["another name can be written"] = await h.is(v => v.open && v.naming && v.typed === ACCOUNT && v.focus === "wd-first" && v.errors === "|" && !v.me && !v.kept);
      await h.empty();
      await h.press(".wd-save");
      r["both are missed"] = await h.is(v => v.errors === "Напишите имя|Напишите фамилию" && v.focus === "wd-first" && !v.me);
      await h.type("Анна");
      r["typing takes the word back"] = await h.is(v => v.errors === "|Напишите фамилию");
      await h.enter();
      r["Enter goes on to the surname"] = await h.is(v => v.open && v.focus === "wd-last" && !v.me);
      await h.enter();
      r["Enter without a surname saves nothing"] = await h.is(v => v.open && v.errors === "|Напишите фамилию" && v.focus === "wd-last" && !v.me && !v.kept);
      await h.type("я");
      await h.enter();
      r["one letter is no name"] = await h.is(v => v.open && v.errors === "|Хотя бы две буквы" && !v.me);
      await h.escape();
      r["Escape: from the names to the colours"] = await h.is(v => v.open && !v.naming && v.focus === "wd-save");
      await h.press(".wd-who");
      r["and the account's name again"] = await h.is(v => v.naming && v.typed === ACCOUNT);
      await h.write("#wd-first", "Анна");
      await h.write("#wd-last", "Ян");
      // (life stands while they are saved: where they came in is seen on any computer)
      await p.eval(`__office.still(true); 1`);
      await h.enter();
      r["Enter saves and shuts"] = await h.is(v => !v.open && !v.address && v.me === 1 && v.name === "Анна Ян" && v.wear.startsWith("hoodie:"));
      const way = await p.json(`(() => {
        const o = __office, me = () => ${ALL}.find(r => r.me), door = o.worlds.get(1).door, out = { most: 0, moved: 0, floor: me()?.floor };
        let was = me();
        out.door = Math.hypot(was.i - door[0], was.j - door[1]);
        for (let k = 0; k < 300; k++) { o.step(.1); const now = me(); if (now.floor === was.floor) out.most = Math.max(out.most, Math.hypot(now.i - was.i, now.j - was.j)); was = now; }
        out.moved = Math.hypot(was.i - door[0], was.j - door[1]);
        o.still(false);
        return out;
      })()`);
      r["in at the main door"] = way.floor === 1 && way.door < 1;
      r["they walk in from there"] = way.most > 0 && way.most < 0.7 && way.moved > 1;
      r["the camera is with them"] = await h.is(v => v.person === "me");
      report("a person made from nothing: the names asked for, Save by Enter, in by the main door on foot", !wrong(r).length, { wrong: wrong(r), way });

      const f = {};
      await p.eval(`__office.camera.fitView(true); 1`);
      await h.escape();
      f["let go of"] = await h.is(v => v.person === null);
      const found = await h.find("анн");
      f.found = found[0]?.join() === "Анна Ян,это вы";
      await h.press("#sr-0");
      f["followed from the search"] = await h.is(v => v.person === "me");
      if (!f["followed from the search"]) f.why = await p.json(`({ open: !document.querySelector(".search").hidden, focus: document.activeElement?.outerHTML.slice(0, 90), state: __office.state() })`);
      const near = await p.waitFor(
        () => p.json(`(() => { const o = __office, me = o.people().find(r => r.key === "me"), s = o.state(); return me ? { x: me.x / s.W, y: me.y / s.H, z: o.cam.z, worn: me.worn.join() } : null; })()`),
        v => v && v.x > 0.3 && v.x < 0.7 && v.y > 0.2 && v.y < 0.8 && v.z > 2 && v.worn,
        WAIT,
      );
      f["in the middle, near, dressed"] = !!near && near.x > 0.3 && near.x < 0.7 && near.y > 0.2 && near.y < 0.8 && near.z > 2 && near.worn.startsWith("hoodie:");
      await p.picture(p.out("person-followed.png"));
      report("one's own person found by the search and followed", !wrong(f).length, { wrong: wrong(f), found, near, why: f.why });
    },
  },
  {
    // the real service: an application, a yes, clothes changed by the admin, deleted by the admin
    name: "a person let in by an admin",
    before: SOON,
    service: true,
    async run(p, report) {
      await p.ready();
      const h = at(p),
        r = {},
        base = await p.eval(`new URLSearchParams(location.search).get("backend")`),
        call = async (method, path, body, token) =>
          (await fetch(base + "/api" + path, { method, headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) })).json(),
        { token } = await call("POST", "/auth/login", { login: "admin", password: "only-for-this-check" }),
        said = () => p.eval(`document.querySelector(".wd-state")?.textContent ?? ""`),
        // (the page asks by itself)
        soon = good => p.waitFor(h.seen, good, 75000).then(v => !!good(v)),
        mine = await call("POST", "/member/register", { first: "Анна", last: "Ян", password: "1234" });
      await p.eval(`localStorage.setItem(${JSON.stringify(`office-member@${base}`)}, ${JSON.stringify(JSON.stringify({ token: mine.token, ...mine.member }))}); 1`);
      await p.again();
      await h.wardrobe();
      await h.press("[data-tab=clothes]");
      await h.press("[data-thing=hoodie]");
      r["the button says what it does"] = !!(await p.waitFor(() => p.eval(`document.querySelector(".wd-save").textContent === "Отправить заявку"`), Boolean, WAIT));
      await p.picture(p.out("person-apply.png"));
      await h.press(".wd-save");
      r["sent: the panel stays and says so"] = !!(await p.waitFor(said, t => t.startsWith("Заявка отправлена"), WAIT)) && (await h.is(v => v.open && !v.naming && !v.me && v.who === "Анна Ян"));
      await p.picture(p.out("person-pending.png"));
      const [c] = (await call("GET", "/characters", undefined, token)).characters;
      r["the button is for changes now"] = await p.eval(`document.querySelector(".wd-save").textContent === "Сохранить"`);
      r["the service has it"] = c?.status === "pending" && c.first === "Анна";
      await h.press(".wd-shut");
      await p.again();
      r["not on the map after a reload either"] = await h.is(v => !v.me && !!v.kept);
      await call("PATCH", `/characters/${c.id}`, { status: "approved" }, token);
      r["let in: on the map by itself"] = await soon(v => v.me === 1 && v.name === "Анна Ян");
      await call("PATCH", `/characters/${c.id}`, { wear: ["cap:red"] }, token);
      await p.again();
      r["dressed by the admin"] = await h.is(v => v.wear === "cap:red");
      await call("DELETE", `/characters/${c.id}`, undefined, token);
      await p.again();
      r["deleted by the admin: gone here too"] = await h.is(v => v.me === 0 && v.kept === null);
      await h.wardrobe();
      r["and told so"] = (await said()).startsWith("Администратор удалил");
      report("one's own person and the admin: sent, waits, let in, dressed, deleted", !wrong(r).length, { wrong: wrong(r) });
    },
  },
  {
    name: "a person changed and taken away",
    before: kept(JSON.stringify(ARAM)),
    async run(p, report) {
      await p.ready();
      const h = at(p),
        r = {},
        asWas = v => !v.open && !v.address && v.wear === ARAM.wear.join() && v.kept === JSON.stringify(ARAM) && v.me === 1;
      r["the old site's person is here"] = await h.is(v => v.me === 1 && v.name === "Арам Петросян" && v.wear === ARAM.wear.join());
      for (const [how, go] of [
        ["×", () => h.press(".wd-shut")],
        ["Escape", h.escape],
        ["back", () => p.eval(`history.back(); 1`)],
      ]) {
        await h.wardrobe();
        r[`${how}: opened as kept`] = await h.is(v => v.who === "Арам Петросян" && v.look === "Джинсы, синий; Худи, красный" && !v.back && v.tab === "looks");
        await h.press("[data-tab=head]");
        await h.press("[data-thing=cap]");
        r[`${how}: tried on`] = await h.is(v => /Кепка/i.test(v.look) && v.back);
        await go();
        r[`${how}: nothing changed`] = await h.is(asWas);
      }
      await h.wardrobe();
      await h.press("[data-tab=clothes]");
      await h.press("[data-thing=jeans]");
      await p.eval(`__office.still(true); 1`);
      const stood = (await h.seen()).at;
      await h.press(".wd-save");
      r["saved: dressed where they are"] = await h.is(v => !v.open && v.wear === "hoodie:red" && v.me === 1 && String(v.at) === String(stood) && v.person === "me");
      await p.eval(`__office.still(false); 1`);
      await p.again();
      r["there again after a reload, dressed so"] = await h.is(v => v.me === 1 && v.name === "Арам Петросян" && v.wear === "hoodie:red");
      report("one's own person changed: shut without Save (×, Escape, back) nothing is, saved it is and stays", !wrong(r).length, { wrong: wrong(r), stood });

      const d = {};
      await h.wardrobe();
      await h.press(".wd-who");
      d["the names open"] = await h.is(v => v.naming && v.typed === "Арам|Петросян");
      await h.press(".wd-more button:first-child");
      d["shown on the map"] = await h.is(v => !v.open && v.person === "me");
      await h.wardrobe();
      await h.press(".wd-who");
      await h.press(".wd-danger");
      d["gone from the map and the storage"] = await h.is(v => v.open && v.me === 0 && v.kept === null && v.person === null && v.who === "");
      d["the draft stays"] = await h.is(v => v.naming && v.typed === "Арам|Петросян" && v.look === "Худи, красный" && v.focus === "wd-first");
      await h.press(".wd-shut");
      d.shut = await h.shut();
      d["not found"] = (await h.find("Арам")).join() === "Ничего не нашлось";
      await h.escape();
      await p.again();
      d["nobody after a reload"] = await h.is(v => v.me === 0 && v.kept === null);
      report("one's own person deleted: gone from the map, the search and the browser", !wrong(d).length, wrong(d));
    },
  },
  {
    name: "a person's steps, sides and tabs",
    async run(p, report) {
      await p.ready();
      const h = at(p),
        r = {},
        label = async () => (await h.seen()).look;
      await h.wardrobe();
      await h.press("[data-tab=clothes]");
      const seen = [await label()];
      for (const s of ["[data-thing=hoodie]", "[data-thing=jeans]", ".wd-dots [data-color]:not([aria-pressed=true])", "[data-thing=sneakers]"]) {
        await h.press(s);
        await h.till(v => v.look !== seen.at(-1));
        seen.push(await label());
      }
      r["every press is a step"] = new Set(seen).size === 5;
      const walk = async (name, to) => {
        const got = [];
        for (const want of to) {
          await h.press(`[aria-label='${name}']`);
          got.push(await h.is(v => v.look === want));
        }
        return got.every(Boolean);
      };
      r["back to the first"] = await walk("Отменить", seen.slice(0, -1).reverse());
      r["no further back; the focus on the other one"] = await h.is(v => !v.back && v.ahead) && (await p.eval(`document.activeElement.getAttribute("aria-label")`)) === "Вернуть";
      r["forward to the last"] = await walk("Вернуть", seen.slice(1));
      r["no further forward"] = await h.is(v => v.back && !v.ahead) && (await p.eval(`document.activeElement.getAttribute("aria-label")`)) === "Отменить";
      await walk("Отменить", [seen[3]]);
      await h.press("[data-thing=tee]");
      r["a new choice drops what was ahead"] = await h.is(v => /Футболка/.test(v.look) && !v.ahead);

      // all off: in the press itself, and nothing on the robot moves after it
      const full = await lookOf(p),
        on = await label();
      await p.eval(`document.addEventListener("click", () => { const said = document.querySelector(".wd-look").getAttribute("aria-label"); requestAnimationFrame(() => requestAnimationFrame(() => {
        window.__off = { said, moves: document.getAnimations().filter(a => a.effect?.target?.closest?.(".wd-stage")).length, look: ${LOOK} }; })); }, { once: true }); 1`);
      await h.press(".wd-strip");
      const off = await p.waitFor(() => p.json(`window.__off ?? null`), Boolean, WAIT),
        bare = await lookOf(p);
      r["all off at once"] = !!off && /без вещей/.test(off.said) && !off.moves && alike(off.look, bare) && !alike(bare, full);
      r["then the step back has the focus"] = (await p.eval(`document.activeElement.getAttribute("aria-label")`)) === "Отменить";
      await h.press("[aria-label='Отменить']");
      r["and puts it all on again"] = await h.is(v => v.look === on) && (await p.waitFor(() => lookOf(p), v => alike(v, full), WAIT).then(v => alike(v, full)));
      report("the wardrobe's steps: back and forward to both ends, everything off at once", !wrong(r).length, { wrong: wrong(r), seen, off: off && [off.said, off.moves, apart(off.look, bare)], bareToFull: apart(bare, full) });

      const t = {},
        [x, y] = await h.place(".wd-look"),
        drag = async dx => {
          await p.move(x, y);
          await p.mouse("mousePressed", x, y, { buttons: 1, clickCount: 1 });
          for (let k = 1; k <= 8; k++) await p.mouse("mouseMoved", x + (dx * k) / 8, y, { buttons: 1 });
          await p.mouse("mouseReleased", x + dx, y, { clickCount: 1 });
          return lookOf(p);
        };
      const front = await lookOf(p),
        one = await drag(50),
        two = await drag(50);
      t["the hand turns it"] = !alike(front, one) && !alike(one, two) && !alike(front, two);
      await h.press("#wardrobe [aria-label='Повернуть влево']");
      t["a button, one side back"] = alike(await p.waitFor(() => lookOf(p), v => alike(v, one), WAIT), one);
      t["and the hand to the front"] = alike(await drag(-50), front);
      t["less than a side: nothing"] = alike(await drag(30), front);
      t["all the way round"] = alike(await drag(8 * 48 + 4), front);
      await p.move(x + 200, y);
      t["let go of, it does not turn"] = alike(await lookOf(p), front);
      report("the robot turned by dragging it", !wrong(t).length, { wrong: wrong(t), sides: [apart(front, one), apart(one, two), apart(front, two)] });

      const k = {},
        ids = ["looks", "clothes", "extras", "head", "jewels"],
        arrow = async (d, want) => {
          await p.press(d > 0 ? "ArrowRight" : "ArrowLeft", d > 0 ? "ArrowRight" : "ArrowLeft", d > 0 ? 39 : 37);
          return h.is(v => v.tab === want && v.focus === `wd-tab-${want}`);
        };
      await h.press("[data-tab=looks]");
      const cam = await p.cam();
      k.right = true;
      for (const id of [...ids.slice(1), ids[0]]) k.right &&= await arrow(1, id);
      k["left, round"] = (await arrow(-1, "jewels")) && (await arrow(-1, "head"));
      k["things of that tab"] = await p.eval(`!!document.querySelector("#wd-shelf [data-thing=cap]") && document.querySelector("#wd-shelf").getAttribute("aria-labelledby") === "wd-tab-head"`);
      const after = await p.cam();
      k["the map under it stays"] = cam.x === after.x && cam.y === after.y && cam.a === after.a;
      report("the wardrobe's tabs by the arrows, round both ways", !wrong(k).length, wrong(k));
    },
  },
  {
    name: "a person's odd names",
    async run(p, report) {
      await p.ready();
      const h = at(p),
        r = {};
      await h.wardrobe();
      await h.press(".wd-who");
      for (const bad of ["<b>Кот</b>", '"Кот"', "Кот2", "&lt;Кот"]) {
        await h.write("#wd-first", bad);
        await h.write("#wd-last", "Кот");
        await h.press(".wd-save");
        r[`${bad} is told off`] = await h.is(v => v.open && v.errors === "Только буквы|" && v.focus === "wd-first" && !v.me);
      }
      await h.write("#wd-first", "   Հովհաննես-Կոստանդին   Մեսրոպ Մաշտոց");
      await h.write("#wd-last", "О'Щщщщщщщщщщщщщщщщщщщщщщщщщщщщщ");
      const typed = (await h.seen()).typed.split("|");
      await h.press(".wd-save");
      const v = await h.till(v => !v.open && v.me === 1),
        mine = JSON.parse(v.kept ?? "{}");
      r["cut to 24"] = typed.every(s => s.length === 24) && mine.first?.length <= 24 && mine.last?.length === 24;
      r["Armenian, long: as written"] = v.name === `${mine.first} ${mine.last}` && v.name.startsWith("Հովհաննես-Կոստանդին") && v.name.includes("О'Щщщ");
      const found = await h.find("հովհ");
      r.found = found[0]?.[0] === v.name;
      const fits = s => p.eval(`(() => { const e = document.querySelector("${s}"), b = e.getBoundingClientRect(), o = e.parentElement.getBoundingClientRect(); return b.width > 0 && b.left >= o.left - 1 && b.right <= o.right + 1; })()`);
      r["within the search's card"] = await fits("#sr-0");
      await p.picture(p.out("person-long-search.png"));
      await h.escape();
      await h.press("#settings-btn");
      await h.place("[data-open=me]");
      r["within the settings' row"] = await fits("[data-open=me] small");
      await p.picture(p.out("person-long-settings.png"));
      await h.press("[data-open=me]");
      r["within the wardrobe"] = await h.is(w => w.who === v.name) && (await fits(".wd-who"));
      await h.place(".wd-who");
      await p.picture(p.out("person-long.png"));
      await h.escape();
      await h.shut();
      report("odd names: signs told off, long and Armenian ones shown as text and in their places", !wrong(r).length, { wrong: wrong(r), typed, name: v.name, found: found.slice(0, 2) });

      // what the browser kept, broken by somebody or something: nobody, and the page as ever
      const b = {},
        GOOD = { first: "Ева", last: "Ли" };
      await p.eval(`localStorage.setItem("${KEY}", "{"); 1`);
      await p.again();
      b["the service has them whole"] = await h.is(w => w.me === 1 && w.name === v.name && w.kept === v.kept);
      // (with another account, that has nobody: one the service was never told of)
      await p.eval(`for (const k of Object.keys(localStorage)) if (k.startsWith("office-me-key")) localStorage.removeItem(k); else if (k.startsWith("office-member")) localStorage.setItem(k, localStorage.getItem(k).replace(/"token":"/, '$&another-')); 1`);
      for (const [name, text, want] of [
        ["not JSON", "{", null],
        ["a list", "[1]", null],
        ["tags", JSON.stringify({ first: "<img src=x onerror=window.__bad=1>", last: "<b>Кот</b>", wear: [] }), null],
        ["wear no list", JSON.stringify({ ...GOOD, wear: "tuxedo" }), ""],
        ["wear of anything", JSON.stringify({ ...GOOD, wear: [null, 7, { a: 1 }, "no:red", "tuxedo:black", "hoodie:nocolour", "jeans:blue"] }), "jeans:blue,hoodie:"],
      ]) {
        await p.eval(`localStorage.setItem("${KEY}", ${JSON.stringify(text)}); 1`);
        await p.again();
        const v = await h.seen();
        b[name] = want === null ? v.me === 0 : v.me === 1 && v.name === "Ева Ли" && (want ? v.wear.startsWith(want) : v.wear === "");
      }
      b["no tag of it ran"] = await p.eval(`!window.__bad`);
      report("a broken record of one's own person: nobody, or what of it is good", !wrong(b).length, wrong(b));
    },
  },
  {
    name: "a person on a phone",
    size: { w: 390, h: 844, dpr: 2, mobile: true },
    async run(p, report) {
      await p.ready();
      await p.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
      const h = at(p, true),
        r = {};
      await h.wardrobe();
      const front = await lookOf(p),
        [x, y] = await h.place(".wd-look"),
        swipe = async (dx, dy) => {
          await p.touch("touchStart", [{ x, y }]);
          for (let k = 1; k <= 6; k++) await p.touch("touchMove", [{ x: x + (dx * k) / 6, y: y + (dy * k) / 6 }]);
          await p.touch("touchEnd", []);
          await sleep(400); // (a tap right after it Chrome may take for the end of the same gesture)
        };
      await swipe(70, 0);
      r["a finger turns the robot"] = !alike(await p.waitFor(() => lookOf(p), v => !alike(v, front), WAIT), front);
      await h.press("[data-tab=clothes]");
      await h.press("[data-thing=hoodie]");
      r["put on"] = await h.is(v => /Худи/.test(v.look));
      await h.press(".wd-who");
      r["the names open"] = await h.is(v => v.naming && v.focus === "wd-first" && !v.me);
      await h.empty();
      await p.picture(p.out("person-phone-names.png"));
      await h.type("Нарек");
      await h.press("#wd-last");
      await h.type("Ли");
      await p.eval(`__office.still(true); 1`);
      await h.press(".wd-save");
      r["in, and shut"] = await h.is(v => !v.open && !v.address && v.me === 1 && v.name === "Нарек Ли");
      const door = await p.eval(`(() => { const w = __office.worlds.get(1), me = w.robots.find(r => r.me); return me ? Math.hypot(me.i - w.door[0], me.j - w.door[1]) : 99; })()`);
      r["at the main door"] = door < 1;
      await p.eval(`__office.still(false); 1`);
      r.followed = await h.is(v => v.person === "me");
      await sleep(600); // (a second tap so soon is not the map's: ui/wardrobe/deaf.ts)
      const found = await h.find("Нарек Л");
      r.found = found[0]?.join() === "Нарек Ли,это вы";
      await h.press("#sr-0");
      r["followed from the search"] = await h.is(v => v.person === "me");
      await h.wardrobe();
      await p.picture(p.out("person-phone.png"));
      r["nothing wider than the screen"] = await p.eval(`document.querySelector(".wd-body").scrollWidth <= innerWidth && document.documentElement.scrollWidth <= innerWidth`);
      await p.eval(`history.back(); 1`);
      r["the phone's back shuts it"] = await h.is(v => !v.open && !v.address && v.me === 1);
      await h.wardrobe();
      await h.press(".wd-who");
      await h.press(".wd-danger");
      r.deleted = await h.is(v => v.me === 0 && v.kept === null);
      await h.press(".wd-shut");
      r.shut = await h.shut();
      report("one's own person on a phone, by fingers: dressed, named, in, found, taken away", !wrong(r).length, { wrong: wrong(r), door, found });
    },
  },
  {
    name: "a person on the stairs and at no lesson",
    before: kept(JSON.stringify(ARAM)),
    async run(p, report) {
      await p.ready();
      // life by hand, as fast as it goes: till they have been up and down again
      const way = await p.eval(`(async () => {
        const o = __office, floors = [], all = () => ${ALL}.find(r => r.me), out = { most: 0 };
        o.still(true);
        let was = all(), s = 0;
        const been = () => floors.includes(2) && floors.at(-1) === 1;
        for (const end = performance.now() + 15000; s < 4 * 3600 && !been() && performance.now() < end; s += .5) {
          o.step(.5);
          const now = all();
          if (!now) { out.lost = s; break; }
          if (now.floor === was.floor) out.most = Math.max(out.most, Math.hypot(now.i - was.i, now.j - was.j));
          if (now.floor !== floors.at(-1)) floors.push(now.floor);
          was = now;
          if (!(s % 60)) await new Promise(r => setTimeout(r));
        }
        return { ...out, floors, minutes: s / 60 };
      })()`);
      report("one's own person takes the stairs up and down as others do, on foot", way.lost === undefined && way.floors.join("").startsWith("1020") && way.floors.at(-1) === 1 && way.most < 3, way);
      const at = [];
      for (const hours of [-1, 0, 1.2, 14]) {
        await p.eval(`__office.moment(new Date(${NOW} + ${hours} * 3600e3)); 1`);
        await p.waitFor(() => p.eval(`[...__office.worlds.values()].some(w => w.lessons.size) === ${hours < 10}`), Boolean, WAIT);
        at.push(
          await p.json(`(() => {
            const o = __office, W = [...o.worlds.values()], out = { lessons: 0, called: 0, taken: 0, sat: 0 };
            for (let k = 0; k < 180; k++) {
              o.step(1);
              const live = W.flatMap(w => [...w.lessons].map(([room, l]) => ({ n: w.n, room, l })));
              out.lessons = live.length;
              out.called = live.reduce((n, { l }) => n + l.people.length, 0);
              if (live.some(({ l }) => l.people.includes("me"))) out.taken++;
              const me = ${ALL}.find(r => r.me);
              // (a while after the bell: who sat in that room has gone)
              if (k > 90 && !me.moving && live.some(({ n, room }) => n === me.floor && o.worlds.get(n).L.rooms.some(r => r.name === room && me.i > r.i0 && me.i < r.i0 + r.w && me.j > r.j0 && me.j < r.j0 + r.d))) out.sat++;
            }
            return out;
          })()`),
        );
      }
      report("no lesson takes one's own person, nor do they sit in its room", at[1].called > 5 && at.every(a => !a.taken && !a.sat), at);
    },
  },
];
