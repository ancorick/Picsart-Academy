// One's own person, everyone's look, a thing whose picture did not come.
import { sleep } from "../lib/chrome.mjs";

const LOOKS = `[...__office.worlds.values()].flatMap(w => w.robots).concat(__office.flyers).filter(r => !r.me).map(r => r.key + " " + r.wear)`;
// (on the new site only the teachers, and whoever gives a lesson, are dressed)
const TEACHERS = `[...__office.worlds.values()].flatMap(w => w.robots).concat(__office.flyers).filter(r => !r.me).every(r => !!r.wear.length === (r.teacher || [...__office.worlds.values()].some(w => [...w.lessons.values()].some(l => l.teacher === r.name))))`;
// (their name, what they have on, whether a lesson took them)
const ME = `(() => {
  const at = new Set([...__office.worlds.values()].flatMap(w => [...w.lessons.values()].flatMap(l => l.people)));
  return [...__office.worlds.values()].flatMap(w => w.robots).filter(r => r.me).map(r => [r.name, ...r.wear, at.has(r.key)].join());
})()`;

export default [
  {
    // no name, nobody added; both names, in by the door; dressed, in the colours chosen, what cannot be worn together not on
    // at once, a step back and forward over a colour; there after the page is loaded anew
    name: "one's own person",
    async run(p, report) {
      await p.ready();
      const r = await p.eval(`(async () => {
        const sl = ms => new Promise(r => setTimeout(r, ms)), q = s => document.querySelector(s), out = {},
          press = async s => { q(s).click(); await sl(60); },
          tab = id => press("[data-tab=" + id + "]"), thing = id => press("[data-thing=" + id + "]"),
          dot = c => press(".wd-dots.on [data-color=" + c + "]"), said = () => q(".wd-look").getAttribute("aria-label"),
          put = (s, v) => { const el = q(s); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
        await press("#settings-btn"); await press("[data-open=me]"); await sl(300);
        await tab("clothes"); await thing("tuxedo"); await thing("jeans"); await thing("hoodie"); await dot("red"); const red = said();
        await press("[aria-label='Отменить']"); out.undone = said() !== red;
        await press("[aria-label='Вернуть']"); out.redone = said() === red;
        await press(".wd-strip"); out.bare = /без вещей/.test(said()) && q(".wd-strip").disabled;
        await press("[aria-label='Отменить']");
        await tab("extras"); await thing("headphones"); await sl(500);
        await press(".wd-who"); put("#wd-first", " Арам "); put("#wd-last", ""); await press(".wd-save");
        out.half = ${ME}; out.asked = q("#wd-last-err").textContent;
        put("#wd-last", "Петросян"); q(".wd-save").click();
        for (let k = 0; k < 400 && !${ME}.length; k++) await sl(10);
        out.added = ${ME};
        const me = __office.worlds.get(1).robots.find(r => r.me), door = __office.worlds.get(1).door;
        out.door = me ? Math.hypot(me.i - door[0], me.j - door[1]) : null;
        return out;
      })()`);
      await sleep(300);
      await p.picture(p.out("me.png"));
      const before = await p.eval(LOOKS);
      await p.again();
      r.again = await p.waitFor(
        () => p.eval(ME),
        a => a.length,
      );
      const looks = await p.eval(LOOKS);
      report(
        p.old ? "everyone on the map has a look of their own, the same at every visit" : "the teachers are dressed, the same at every visit, and nobody else is",
        looks.length > 20 && looks.sort().join() === before.sort().join() && (p.old ? new Set(looks.map(l => l.split(",").length)).size > 3 : await p.eval(TEACHERS)),
        looks.slice(0, 3).join(" | "),
      );
      const want = "Арам Петросян,jeans:blue,hoodie:red,headphones:black,false";
      report(
        "one's own person: both names asked for, on the map as dressed, kept",
        r.undone && r.redone && r.bare && r.door !== null && r.door < 1 && !r.half.length && !!r.asked && r.added.join("; ") === want && r.again.join("; ") === want,
        r,
      );
    },
  },
  {
    // whoever has it on is there without it, and with it once it has come
    name: "a lost picture",
    url: "&wear=hoodie:red,jeans:blue",
    async prepare(p) {
      await p.send("Network.enable");
      await p.send("Network.setBlockedURLs", { urls: ["*hoodie-s.webp*"] });
      p.back = sleep(9000).then(() => p.send("Network.setBlockedURLs", { urls: [] }));
    },
    async run(p, report) {
      await p.ready();
      const worn = () =>
        p.json(`(() => {
          const l = __office.people(), wants = new Map(__office.world.robots.map(r => [r.key, r.wear]));
          return { people: l.length, bare: l.filter(r => !r.worn.length).length, whole: l.filter(r => r.worn.length === wants.get(r.key).length).length, hoods: l.filter(r => r.worn.some(w => w.startsWith("hoodie"))).length };
        })()`);
      const first = await p.waitFor(worn, r => r.people > 20 && r.bare === 0, 5000);
      await p.back;
      const then = await p.waitFor(worn, r => r.people > 20 && r.whole === r.people, 60000);
      report(
        "clothes whose picture did not come: everybody is there without them, dressed once it has come",
        first.people > 20 && first.bare === 0 && first.whole === 0 && first.hoods === 0 && then.people > 20 && then.whole === then.people,
        { first, then },
      );
      p.lost.clear();
    },
  },
];
