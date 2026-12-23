// A visitor's account on the map, with the office's real service under it: the word to a newcomer, signing up and on to the
// wardrobe, remembered after a reload, signing out and in again, one's own person shut till then.
import { sleep, SOON } from "../lib/chrome.mjs";

const WAIT = 12_000;
const SEEN = `(() => {
  const q = s => document.querySelector(s), t = s => q(s)?.textContent ?? "", d = q("#door"),
    all = [...__office.worlds.values()].flatMap(w => w.robots).concat(__office.flyers);
  return {
    door: d?.open ? q(".dr-body")?.dataset.page : null, title: t("#door-title"), bad: t(".dr-bad"), errors: [...document.querySelectorAll(".dr-err")].map(e => e.textContent).join("|"),
    typed: [...document.querySelectorAll(".dr-input input")].slice(0, 2).map(i => i.value).join("|"), focus: document.activeElement?.name || document.activeElement?.className || "",
    wardrobe: !!q("#wardrobe")?.open, who: q(".wd-who")?.hidden ? "" : t(".wd-who"), state: t(".wd-state"), save: t(".wd-save"),
    account: t("[data-open=account]"), me: t("[data-open=me]"), locked: q("[data-open=me]")?.disabled,
    here: all.filter(r => r.me).map(r => r.name).join(), wear: all.find(r => r.me)?.wear.join() ?? "", guests: all.filter(r => !r.me && r.key.startsWith("1/visitor-")).map(r => r.name).join(),
    fits: document.documentElement.scrollWidth <= innerWidth && (!d?.open || (d.getBoundingClientRect().left >= 0 && d.getBoundingClientRect().right <= innerWidth && d.scrollWidth <= d.clientWidth)),
  };
})()`;

const account = (name, size) => ({
  name,
  size,
  sites: ["new"],
  service: true,
  url: "&guest&invite",
  before: SOON,
  async run(p, report) {
    await p.ready();
    const seen = () => p.json(SEEN),
      till = good => p.waitFor(seen, good, WAIT),
      is = async good => !!good(await till(good)),
      press = s => p.eval(`document.querySelector(${JSON.stringify(s)}).click(); 1`),
      type = text => p.send("Input.insertText", { text }),
      into = async (field, text) => {
        await p.eval(`(() => { const e = document.querySelector(".dr-input [name=${field}]"); e.focus(); e.select(); })(); 1`);
        await type(text);
      },
      enter = () => p.press("Enter", "Enter", 13, { text: "\r" }),
      wrong = r => Object.keys(r).filter(k => r[k] !== true),
      base = await p.eval(`new URL(location.href).searchParams.get("backend")`),
      call = async (method, path, body, token) =>
        (await fetch(`${base}/api${path}`, { method, headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) })).json(),
      { token } = await call("POST", "/auth/login", { login: "admin", password: "only-for-this-check" });

    const r = {};
    r["the word to a newcomer"] = await is(v => v.door === "invite" && v.title === "Впервые у нас?" && v.fits);
    await sleep(2500);
    await p.picture(p.out(`${name}-invite.png`));
    await press(".dr-main");
    r["on to signing up, the name first"] = await is(v => v.door === "register" && v.focus === "first");
    await enter();
    r["nothing written: told"] = await is(v => v.errors === "Напишите имя|Напишите фамилию|Придумайте пароль" && v.focus === "first");
    await type("Анна");
    await into("last", "Ян");
    await into("password", "123");
    await enter();
    r["a password too short: told"] = await is(v => v.errors === "||Не короче 4 символов" && v.focus === "password");
    await p.picture(p.out(`${name}-register.png`));
    await into("password", "1234");
    await enter();
    r["signed up: the wardrobe, under the account's name"] = await is(v => !v.door && v.wardrobe && v.who === "Анна Ян" && v.save === "Отправить заявку");
    await press("[data-tab=clothes]");
    await press("[data-thing=hoodie]");
    await press(".wd-save");
    r["Save asks for no name"] = await is(v => v.wardrobe && v.state.startsWith("Заявка отправлена") && v.save === "Сохранить");
    const [c] = (await call("GET", "/characters", undefined, token)).characters;
    r["the service has them"] = c?.first === "Анна" && c.last === "Ян" && c.status === "pending";
    await press(".wd-shut");
    await call("PATCH", `/characters/${c?.id}`, { status: "approved" }, token);
    r["let in: on the map by itself"] = !!(await p.waitFor(seen, v => v.here === "Анна Ян", 40_000)).here;
    report(`${name}: from the word to a newcomer to one's own person on the map`, !wrong(r).length, { wrong: wrong(r), now: wrong(r).length ? await seen() : "" });

    const s = {};
    await p.eval(`history.replaceState(null, "", location.href.replace("&invite", "")); 1`);
    await p.again();
    s["loaded anew: signed in, on the map, no word"] = await is(v => v.here === "Анна Ян" && !v.door && v.account.includes("Анна Ян") && !v.locked);
    await press("#settings-btn");
    await sleep(500);
    await p.picture(p.out(`${name}-settings-in.png`));
    await press("[data-open=account]");
    s["one's account"] = await is(v => v.door === "me" && v.fits);
    await sleep(400);
    await p.picture(p.out(`${name}-me.png`));
    await press("#door-leave");
    s["signed out: their person is everybody's, one's own is shut"] = await is(v => !v.door && !v.here && v.guests.startsWith("Анна") && v.locked && v.me.includes("Сначала войдите") && v.account.includes("Войти в аккаунт"));
    await press("#settings-btn");
    await sleep(500);
    await p.picture(p.out(`${name}-settings-out.png`));
    await press("[data-open=me]");
    s["shut is shut"] = await is(v => !v.wardrobe && !v.door);
    await p.again();
    s["loaded anew: signed out still"] = await is(v => !v.here && v.locked);
    await press("#settings-btn");
    await press("[data-open=account]");
    await is(v => v.door === "login");
    await into("first", "анна");
    await into("last", "Ян");
    await into("password", "4321");
    await enter();
    s["a wrong password: told"] = await is(v => v.door === "login" && v.bad === "Неверное имя, фамилия или пароль");
    await sleep(300);
    await p.picture(p.out(`${name}-login.png`));
    await press("[data-to=register]");
    s["to signing up, what was typed is there"] = await is(v => v.door === "register" && v.typed === "анна|Ян" && !v.bad);
    await enter();
    s["the name is somebody's: told"] = await is(v => v.bad.startsWith("Такой аккаунт уже есть"));
    await press("[data-to=login]");
    await is(v => v.door === "login");
    await into("password", "1234");
    await enter();
    s["signed in: their person is one's own again, dressed"] = await is(v => !v.door && !v.wardrobe && v.here === "Анна Ян" && v.wear.startsWith("hoodie:") && !v.guests);
    // an admin gives a new password: signed out here by itself
    const [m] = await call("GET", "/members", undefined, token);
    await call("PATCH", `/members/${m.id}`, { password: "another" }, token);
    await p.again();
    s["a new password from an admin: out"] = await is(v => v.locked && !v.here);
    report(`${name}: remembered, signed out and in again`, !wrong(s).length, { wrong: wrong(s), now: wrong(s).length ? await seen() : "" });

    // the wardrobe's own address, nobody signed in
    const a = {};
    await p.eval(`history.replaceState(null, "", location.href + "&wardrobe"); 1`);
    await p.again();
    a["one signs in first"] = await is(v => v.door === "login" && !v.wardrobe);
    await into("first", "Анна");
    await into("last", "Ян");
    await into("password", "another");
    await enter();
    a["and is in the wardrobe"] = await is(v => v.wardrobe && !v.door && v.who === "Анна Ян");
    report(`${name}: the wardrobe's address leads through signing in`, !wrong(a).length, { wrong: wrong(a), now: wrong(a).length ? await seen() : "" });
  },
});
/** A teacher's account on the map: the logs and the page "Управление" with it, nothing of an admin's; gone with it. */
const teacher = {
  name: "a teacher's account",
  sites: ["new"],
  service: true,
  url: "&guest",
  before: SOON,
  async run(p, report) {
    await p.ready();
    const base = await p.eval(`new URL(location.href).searchParams.get("backend")`),
      call = async (method, path, body, token) =>
        (await fetch(`${base}/api${path}`, { method, headers: { "content-type": "application/json", authorization: `Bearer ${token}` }, body: body && JSON.stringify(body) })).json(),
      { token } = await call("POST", "/auth/login", { login: "admin", password: "only-for-this-check" }),
      { id } = await call("POST", "/people", { name: "Мария Учительница", kind: "teacher" }, token);
    await call("POST", "/accounts", { login: "maria", password: "secret-88", role: "teacher", personId: id }, token);
    const seen = () =>
        p.json(`({ buttons: [...document.querySelectorAll("#more-menu .dot:not(.m-only)")].map(e => e.textContent.trim()).join(), logs: document.querySelector("#logs")?.hidden === false, door: !!document.querySelector("#door")?.open })`),
      is = async good => !!good(await p.waitFor(seen, good, WAIT)),
      press = s => p.eval(`document.querySelector(${JSON.stringify(s)}).click(); 1`),
      r = {};
    r["nobody signed in: no buttons"] = await is(v => v.buttons === "");
    await press("#settings-btn");
    await press("[data-open=account]");
    await is(v => v.door);
    if (await p.eval(`!!document.querySelector("[data-to=login]")`)) await press("[data-to=login]");
    for (const [field, text] of [["first", "Мария"], ["last", "Учительница"], ["password", "secret-88"]]) {
      await p.eval(`document.querySelector(".dr-input [name=${field}]").focus(); 1`);
      await p.send("Input.insertText", { text });
    }
    await p.press("Enter", "Enter", 13, { text: "\r" });
    r["signed in: the logs and the page, no editor"] = await is(v => v.buttons === "Логи,Управление" && !v.door);
    await press("#logs-btn");
    r["the logs open"] = await is(v => v.logs);
    await sleep(500);
    await p.picture(p.out("teacher-map.png"));
    await p.again();
    r["loaded anew: still there"] = await is(v => v.buttons === "Логи,Управление");
    const map = await p.eval("location.href");
    await p.eval(`location.href = new URL("admin/" + location.search, location.href).href; 1`);
    const tabs = () => p.json(`({ tabs: [...document.querySelectorAll("nav.tabs [role=tab]")].map(e => e.textContent).join(), say: document.querySelectorAll("#panel > .card").length })`).catch(() => ({ tabs: "" }));
    const t = await p.waitFor(tabs, v => v.tabs !== "", WAIT);
    r["the page: the courses and the attendance only"] = t.tabs === "Курсы,Посещаемость" && t.say === 0;
    await sleep(500);
    await p.picture(p.out("teacher-page.png"));
    await p.eval(`location.href = ${JSON.stringify(map)}; 1`);
    await sleep(500);
    await p.ready();
    await is(v => v.buttons === "Логи,Управление");
    await press("#settings-btn");
    await press("[data-open=account]");
    await is(v => v.door);
    await press("#door-leave");
    r["signed out: no buttons, no session"] = (await is(v => v.buttons === "")) && (await p.eval(`!Object.keys(localStorage).some(k => k.startsWith("office-admin-token"))`));
    const wrong = Object.keys(r).filter(k => r[k] !== true);
    report("a teacher's account: the logs, the courses, the attendance", !wrong.length, { wrong, now: wrong.length ? [await seen(), t] : "" });
  },
};
export default [account("an account"), account("an account on a phone", { w: 390, h: 844, dpr: 2, mobile: true }), teacher];
