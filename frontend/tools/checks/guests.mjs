// People made on other devices, and by this browser under another name, on this map: with the office's real service under
// it, its admin and the other devices played from here.
import { sleep, SOON } from "../lib/chrome.mjs";

const WAIT = 20_000;
const SEEN = `(() => {
  const all = [...__office.worlds.values()].flatMap(w => w.robots).concat(__office.flyers), q = s => document.querySelector(s);
  return {
    guests: all.filter(r => !r.me && r.key.startsWith("1/visitor-")).map(r => r.name).sort().join(), wear: all.find(r => r.name === "Арам П.")?.wear.join(),
    me: all.filter(r => r.me).map(r => r.name).join(), at: all.filter(r => r.me || r.key.startsWith("1/visitor-")).map(r => [r.floor, r.i, r.j]),
    others: [...document.querySelectorAll(".wd-other")].map(b => b.textContent).join(), who: q(".wd-who")?.textContent, open: !!q("#wardrobe")?.open,
    state: q(".wd-state")?.textContent, wide: document.documentElement.scrollWidth <= innerWidth,
  };
})()`;

async function devices(p) {
  const base = await p.eval(`new URL(location.href).searchParams.get("backend")`);
  const call = async (method, path, body, token) =>
    (
      await fetch(`${base}/api${path}`, {
        method,
        headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}) },
        body: body && JSON.stringify(body),
      })
    ).json();
  const { token } = await call("POST", "/auth/login", { login: "admin", password: "only-for-this-check" });
  /** somebody with an account of their own, on a device of their own */
  const sign = (first, last) => call("POST", "/member/register", { first, last, password: "1234" });
  return {
    base,
    sign,
    make: async (first, last, wear) => call("POST", "/character", { first, last, wear }, (await sign(first, last)).token),
    admin: (method, path, body) => call(method, path, body, token),
    all: async () => (await call("GET", "/characters", undefined, token)).characters,
  };
}
const guests = (name, size) => ({
  name,
  size,
  sites: ["new"],
  service: true,
  url: "&guest",
  before: SOON,
  async run(p, report) {
    await p.ready();
    const them = await devices(p),
      seen = () => p.json(SEEN),
      till = good => p.waitFor(seen, good, WAIT),
      press = s => p.eval(`document.querySelector(${JSON.stringify(s)}).click(); 1`),
      write = (first, last) => p.eval(`document.querySelector("#wd-first").value = "${first}"; document.querySelector("#wd-last").value = "${last}"; 1`);
    const aram = await them.make("Арам", "Петросян", ["hoodie:red", "jeans:blue"]);
    await them.make("Ани", "Карапетян", []);
    await them.admin("PATCH", `/characters/${aram.id}`, { status: "approved" });
    let v = await till(o => o.guests);
    report(`${name}: one let in is on this map, one waiting is not`, v?.guests === "Арам П." && v.wear === "jeans:blue,hoodie:red", v);
    await sleep(4000);
    await p.picture(p.out(`${name}-in.png`));
    await them.admin("PUT", "/characters/approval", { on: false });
    v = await till(o => o.guests.includes("Ани"));
    report(`${name}: the approval off, the other is there too`, v?.guests === "Ани К.,Арам П.", v);

    // this browser's own two
    const { token, member } = await them.sign("Тигран", "Оганян");
    await p.eval(`localStorage.setItem(${JSON.stringify(`office-member@${them.base}`)}, ${JSON.stringify(JSON.stringify({ token, ...member }))}); 1`);
    await p.open();
    await p.ready();
    await p.eval(`document.querySelector("#settings-btn").click(); document.querySelector("[data-open=me]").click(); 1`);
    await till(o => o.open);
    await press(".wd-save");
    v = await till(o => o.me && !o.open);
    report(`${name}: one's own is in`, v?.me === "Тигран Оганян", v);
    await p.eval(`document.querySelector("#settings-btn").click(); document.querySelector("[data-open=me]").click(); 1`);
    await till(o => o.open);
    await press(".wd-who");
    await sleep(400);
    await p.picture(p.out(`${name}-names.png`));
    await write("Лев", "Оганян");
    await press(".wd-save");
    v = await till(o => o.me === "Лев Оганян" && !o.open);
    report(`${name}: another name is one more, the first stays`, v?.guests === "Ани К.,Арам П.,Тигран Оганян" && (await them.all()).length === 4, v);
    await p.eval(`document.querySelector("#settings-btn").click(); document.querySelector("[data-open=me]").click(); 1`);
    const was = await till(o => o.open && o.others);
    await sleep(400);
    await p.picture(p.out(`${name}-mine.png`));
    await press(".wd-other");
    v = await till(o => o.me === "Тигран Оганян");
    const far = Math.max(...v.at.map(([f, i, j]) => Math.min(...was.at.map(([g, a, b]) => (f === g ? Math.hypot(i - a, j - b) : 99)))));
    report(`${name}: the other gone by, nobody jumps`, v.who === "Тигран Оганян" && v.others === "Лев Оганян" && v.guests.includes("Лев Оганян") && far < 4 && v.wide, { ...v, far });
    await press("[aria-label='Ещё один персонаж']");
    await sleep(400);
    await p.picture(p.out(`${name}-more.png`));
    v = await seen();
    report(`${name}: one more is a bare robot with no name, the way back is there`, (await p.eval(`document.querySelector("#wd-first").value`)) === "" && v.others === "Тигран Оганян,Лев Оганян" && v.who === "", v);

    await p.open(); // (loaded anew)
    await p.ready();
    v = await till(o => o.guests.split(",").length === 3);
    report(`${name}: loaded anew, all are there`, v?.me === "Тигран Оганян" && v.guests === "Ани К.,Арам П.,Лев Оганян", v);
    const lev = (await them.all()).find(c => c.first === "Лев");
    await them.admin("DELETE", `/characters/${aram.id}`);
    await them.admin("DELETE", `/characters/${lev.id}`);
    v = await p.waitFor(seen, o => o.guests === "Ани К.", 65_000);
    report(`${name}: deleted by the admin, they are gone`, v?.guests === "Ани К.", v);
  },
});
/** A crowd of them: the building's own nameless go, as many as came, and the names do not hide the floor (the pictures). */
const crowd = (name, size) => ({
  name,
  size,
  sites: ["new"],
  service: true,
  url: "&guest",
  before: SOON,
  async run(p, report) {
    await p.ready();
    const them = await devices(p),
      N = 45,
      count = () =>
        p.json(`(() => {
          const all = [...__office.worlds.values()].flatMap(w => w.robots).concat(__office.flyers), real = all.filter(r => r.key.startsWith("1/visitor-"));
          return { real: real.length, out: all.filter(r => r.out).length, inside: all.filter(r => !r.out).length };
        })()`);
    const was = await count();
    await them.admin("PUT", "/characters/approval", { on: false });
    for (let k = 0; k < N; k += 5)
      await Promise.all([0, 1, 2, 3, 4].map(q => them.make(`Студент${"абвгд"[q]}`, `${"АБВГДЕЖЗИ"[k / 5]}ов`, ["hoodie:red"])));
    await p.waitFor(() => p.json(`JSON.parse(localStorage.getItem("office-guests") ?? "[]").length`), n => n === N, 70_000);
    await p.open(); // (loaded anew: they are inside from the start)
    await p.ready();
    const now = await p.waitFor(count, o => o.real === N, WAIT);
    report(`${name}: as many of the nameless are gone, the building is as full as it was`, now?.real === N && now.out - was.out === N && now.inside === was.inside, { was, now });
    await p.home(1);
    await sleep(1500);
    await p.picture(p.out(`${name}-far.png`));
    for (let k = 0; k < 3; k++) {
      await p.eval(`document.querySelector("[data-act=in]").click(); 1`);
      await sleep(700);
    }
    await p.picture(p.out(`${name}-near.png`));
  },
});
/** A teacher of the schedule is not on the map till they make themselves; then they are there once, on everybody's. */
const teacher = {
  name: "a teacher's own person",
  sites: ["new"],
  service: true,
  url: "&guest",
  before: SOON,
  async run(p, report) {
    await p.ready();
    const them = await devices(p),
      here = () =>
        p.json(`(() => {
          const all = [...__office.worlds.values()].flatMap(w => w.robots).concat(__office.flyers), q = s => document.querySelector(s);
          return {
            all: all.length, named: all.filter(r => /^Давид А/.test(r.name)).map(r => ({ me: r.me, teacher: r.teacher, wear: r.wear.join() })),
            open: !!q("#wardrobe")?.open,
          };
        })()`),
      one = (o, wear, me) => o.named.length === 1 && o.named[0].me === me && o.named[0].wear === wear;
    const was = await here();
    report("a teacher of the schedule is nobody on the map by themselves", !was.named.length && was.all > 20, was);
    // on another device
    const { token, member } = await them.sign("Давид", "Акопян"),
      made = await (
        await fetch(`${them.base}/api/character`, {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
          body: JSON.stringify({ first: "Давид", last: "Акопян", wear: ["cap:red"] }),
        })
      ).json();
    await them.admin("PATCH", `/characters/${made.id}`, { status: "approved" });
    let v = await p.waitFor(here, o => one(o, "cap:red", false), 65_000);
    report("a teacher's own person: on others' maps they are one, dressed as they chose", !!v && one(v, "cap:red", false), { was, v: v ?? (await here()) });
    // signed in to here, and saved once more
    await p.eval(`localStorage.setItem(${JSON.stringify(`office-member@${them.base}`)}, ${JSON.stringify(JSON.stringify({ token, ...member }))}); 1`);
    await p.open();
    await p.ready();
    v = await p.waitFor(here, o => one(o, "cap:red", true), WAIT);
    report("a teacher's own person: signed in they are it, and there is one", !!v && one(v, "cap:red", true), v ?? (await here()));
    await p.eval(`document.querySelector("#settings-btn").click(); document.querySelector("[data-open=me]").click(); 1`);
    await p.waitFor(here, o => o.open, WAIT);
    await p.eval(`document.querySelector(".wd-save").click(); 1`);
    v = await p.waitFor(here, o => !o.open, WAIT);
    await sleep(2500);
    v = await here();
    report("a teacher's own person: saved again there is still one", one(v, "cap:red", true), v);
    await p.picture(p.out("a teacher's own person.png"));
  },
};
/** Put on the map by an admin: whose name the table of teachers has is golden there, anybody else is as any other. */
const golden = (name, size) => ({
  name,
  size,
  sites: ["new"],
  service: true,
  url: "&guest",
  before: SOON,
  async run(p, report) {
    await p.ready();
    const them = await devices(p),
      here = () => p.json(`[...__office.worlds.values()].flatMap(w => w.robots).concat(__office.flyers).filter(r => r.me || r.key.includes("visitor-")).map(r => [r.name, r.teacher, r.me].join()).sort()`),
      put = (first, last) => them.admin("POST", "/members", { first, last, password: "1234" });
    await put("Ани", "Саргсян");
    await put("Простой", "Человек");
    const want = ["Ани Саргсян,true,false", "Простой Ч.,false,false"].join("; ");
    let v = await p.waitFor(here, o => o.join("; ") === want, WAIT);
    report(`${name}: the one of the table is a teacher, the other is not`, v?.join("; ") === want, v ?? (await here()));
    await sleep(1500);
    await p.picture(p.out(`${name}.png`));
    // signed in as the teacher: their own person is golden too
    const { token, member } = await (
      await fetch(`${them.base}/api/member/login`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ first: "Ани", last: "Саргсян", password: "1234" }) })
    ).json();
    await p.eval(`localStorage.setItem(${JSON.stringify(`office-member@${them.base}`)}, ${JSON.stringify(JSON.stringify({ token, ...member }))}); 1`);
    await p.open();
    await p.ready();
    v = await p.waitFor(here, o => o.includes("Ани Саргсян,true,true"), WAIT);
    report(`${name}: signed in they are the same one, a teacher still`, v?.length === 2, v ?? (await here()));
    await p.eval(`(() => { const r = [...__office.worlds.values()].flatMap(w => w.robots).find(r => r.me); return 1; })()`);
    await sleep(1500);
    await p.picture(p.out(`${name}-own.png`));
  },
});
export default [golden("a golden name"), golden("a golden name on a phone", { w: 390, h: 844, dpr: 2, mobile: true }), teacher, crowd("a crowd of persons"), crowd("a crowd of persons on a phone", { w: 390, h: 844, mobile: true }), guests("other people's persons"), guests("other people's persons on a phone", { w: 390, h: 844, mobile: true })];
