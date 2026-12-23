// The addresses: a link to a room, the wardrobe as a step of the browser's history.
export default [
  {
    name: "a link to a room",
    url: "&room=Alan%20Turing",
    async run(p, report) {
      await p.ready();
      const link = async () => {
        const s = await p.state(),
          c = await p.cam();
        return { room: s.room, floor: s.floor, z: c.z, fit: c.fit, panel: await p.eval(`!!document.querySelector(".now")`) };
      };
      await p.waitFor(link, r => r.panel && r.room);
      await p.still();
      const r = await link();
      report("a link to a room of the other floor opens on it", r.room === "Alan Turing" && r.floor === 2 && r.z > r.fit * 1.3, r);
      report("the lessons' panel is there", r.panel);
      await p.picture(p.out("link-room.png"));
    },
  },
  {
    name: "the wardrobe's address",
    async run(p, report) {
      await p.ready();
      const r = await p.eval(`(async () => {
        const sl = ms => new Promise(r => setTimeout(r, ms)), q = s => document.querySelector(s), out = [],
          is = () => (q("#wardrobe")?.open ? "open" : "shut") + (/[?&]wardrobe(&|$)/.test(location.search) ? "+" : "-"),
          go = async () => { q("#settings-btn").click(); await sl(30); q("[data-open=me]").click(); await sl(30); },
          // (as it should be, and so a moment later too)
          to = async want => { for (let k = 0; k < 80 && is() !== want; k++) await sl(50); await sl(150); out.push(is()); };
        const n = history.length;
        await go(); await to("open+");
        history.back(); await to("shut-");
        history.forward(); await to("open+");
        q(".wd-shut").click(); await to("shut-");
        await go(); await to("open+");
        q("#wardrobe").requestClose(); await to("shut-"); out.push(history.length - n);
        // (a busy phone: the word that the panel is shut comes late, "forward" pressed before it; and opened again at once)
        const d = q("#wardrobe"), late = e => { if (e.late) return; e.stopImmediatePropagation(); setTimeout(() => d.dispatchEvent(Object.assign(new Event("close"), { late: true })), 400); };
        await go(); await to("open+");
        d.addEventListener("close", late, true);
        history.back(); await to("shut-");
        history.forward(); await to("open+"); await sl(400); await to("open+");
        q(".wd-shut").click(); await to("shut-"); await sl(500);
        d.removeEventListener("close", late, true);
        await go(); await to("open+");
        q(".wd-shut").click(); await go(); await sl(300); await to("open+");
        q(".wd-shut").click(); await to("shut-");
        return out.join();
      })()`);
      report('the wardrobe\'s address: "back" shuts it, "forward" opens it', r === "open+,shut-,open+,shut-,open+,shut-,1,open+,shut-,open+,open+,shut-,open+,open+,shut-", r);
    },
  },
  {
    name: "a link to the wardrobe",
    url: "&wardrobe",
    async run(p, report) {
      await p.ready();
      const is = open =>
        p.waitFor(
          () => p.eval(`!!document.querySelector("#wardrobe")?.open + location.search`),
          v => v.startsWith(open),
        );
      const r = [await is("true")];
      await p.again();
      r.push(await is("true"));
      await p.eval(`history.back()`);
      r.push(await is("false"));
      report(
        "a link to the wardrobe opens it over the map, loaded anew too",
        r[0].startsWith("true?") && r[1] === r[0] && r[2] === `false${r[0].slice(4).replace("&wardrobe", "")}`,
        r.join(" | "),
      );
    },
  },
];
