// The mouse and the keys on the map: moving it, looking closely, both floors, the search.
import { sleep } from "../lib/chrome.mjs";

const escape = p => p.press("Escape", "Escape", 27);
/** someone standing still and whole on the screen, clear of the plates, no one else near where the pointer would find them */
const PERSON = `(() => {
  const o = __office, s = o.state(), plates = o.plates(), on = (x, y) => plates.some(q => x >= q.x - 4 && x <= q.x + q.w + 4 && y >= q.y - 4 && y <= q.y + q.h + 4),
    still = new Set(o.world.robots.filter(r => !r.moving && !r.worker).map(r => r.key)), all = o.people().filter(r => r.hit),
    r = all.find(({ key, hit: h }) => still.has(key) && h.x > 200 && h.x < s.W - 400 && h.y > 150 && h.y < s.H - 200 && !on(h.x, h.y) && document.elementFromPoint(h.x, h.y)?.closest("#map") &&
      !all.some(b => b.key !== key && Math.hypot(b.hit.x - h.x, b.hit.y - h.y) < b.hit.r + h.r));
  return r ? { key: r.key, x: r.hit.x, y: r.hit.y } : null;
})()`;

export default [
  {
    // a drag pans, the wheel zooms, the arrows move, a number changes the floor, the pointer over the floor shows who is there
    name: "the hand",
    async run(p, report) {
      await p.ready();
      await p.home(1);
      const r = {};
      await p.eval(`__office.camera.stop(); __office.cam.z *= 2.5; 1`);
      await sleep(300);
      await p.still();
      let a = await p.cam();
      await p.mouse("mousePressed", 800, 450, { buttons: 1, clickCount: 1 });
      for (let k = 1; k <= 8; k++) await p.mouse("mouseMoved", 800 - k * 20, 450 - k * 10, { buttons: 1 });
      // (looked at with the hand still on the map: let go, it glides on, which passed for a drag)
      let b = await p.waitFor(p.cam, b => b.x - a.x > 50 && b.y - a.y > 25);
      r.drag = b.y - a.y > 25 ? Math.round(b.x - a.x) : 0;
      await p.mouse("mouseReleased", 640, 370, { clickCount: 1 });
      await p.still(); // (it glides on after the hand)
      a = await p.cam();
      await p.mouse("mouseWheel", 800, 450, { deltaX: 0, deltaY: -400, button: "none" });
      b = await p.waitFor(p.cam, b => b.z / a.z > 1.3);
      r.wheel = b.z / a.z;
      await p.still();
      a = await p.cam();
      await p.key("rawKeyDown", "ArrowRight", "ArrowRight", 39);
      b = await p.waitFor(p.cam, b => b.x - a.x > 8);
      await p.key("keyUp", "ArrowRight", "ArrowRight", 39);
      r.key = Math.round(b.x - a.x);
      await p.still(); // (let go, it moves the map no more: still() gives up after 30 s)
      await p.press("2", "Digit2", 50, { text: "2" });
      r.floor = (await p.waitFor(p.cam, b => b.floor === 2)).floor;
      await p.home(2);
      r.tip = "";
      for (let y = 200; y < 760 && !r.tip; y += 20)
        for (let x = 300; x < 1300 && !r.tip; x += 20) {
          await p.move(x, y);
          await p.frames(1);
          r.tip = (await p.state()).tip ?? "";
        }
      const seen = await p.eval(`(() => { const t = document.querySelector(".tip"); return !!t && !t.hidden && t.textContent.length > 0; })()`);
      report("the hand: drag, wheel, arrows, a floor's number, the tip", r.drag > 50 && r.wheel > 1.3 && r.key > 5 && r.floor === 2 && !!r.tip && seen, r);
    },
  },
  {
    name: "looking closely",
    async run(p, report) {
      await p.ready();
      await p.home(1);
      const state = async () => {
          const s = await p.state(),
            c = await p.cam();
          return { room: s.room, dim: s.dim, person: s.person, tracking: s.tracking, near: c.z > c.fit * 1.3 };
        },
        at = async good => good(await p.waitFor(state, good)),
        r = {};
      const plate = await p.json(`__office.plates().find(q => q.key === "Kitchen") ?? null`);
      if (plate) await p.click(plate.x + plate.w / 2, plate.y + plate.h / 2);
      r.plate = plate?.text;
      r.room = await at(a => a.room === "Kitchen" && a.dim === 1 && a.near);
      await p.still();
      await p.picture(p.out("focus-room.png"));
      await escape(p);
      r.left = await at(a => a.room === null && a.dim === 0);
      await p.home(1);
      const who = await p.waitFor(() => p.json(PERSON));
      if (who) await p.click(who.x, who.y);
      r.person = !!who && (await at(a => a.person === who.key && a.tracking && a.near));
      await sleep(1000);
      await p.picture(p.out("focus-person.png"));
      await p.mouse("mousePressed", 500, 300, { buttons: 1, clickCount: 1 });
      for (let k = 1; k <= 6; k++) {
        await p.mouse("mouseMoved", 500 + k * 12, 300 + k * 6, { buttons: 1 });
        await sleep(30);
      }
      await p.mouse("mouseReleased", 572, 336, { clickCount: 1 });
      r.dragged = await at(a => a.person === null && !a.tracking);
      report("looking closely: a room by its plate and Escape, a person by a click and a drag", r.room && r.left && r.person && r.dragged, { ...r, who });
    },
  },
  {
    // the key 3 parts them, each whole on the screen; a click on a floor goes to it
    name: "both floors at once",
    async run(p, report) {
      await p.ready();
      await p.home(1);
      const state = () => p.json(`(({ both, floor, W, H, hud }) => ({ on: both.on, shown: both.shown, n: floor, W, H: H - hud, boxes: __office.bothBoxes() }))(__office.state())`),
        parted = async () => {
          const a = await p.waitFor(state, a => a.on);
          await sleep(500);
          await p.still();
          return a.on;
        },
        r = {};
      await p.press("3", "Digit3", 51);
      await parted();
      let a = await state();
      const inside = q => q[0] >= 0 && q[1] >= 0 && q[2] <= a.W && q[3] <= a.H;
      // (the second over the first and clear of it)
      r.boxes = a.boxes;
      r.apart = a.on && !!a.boxes && inside(a.boxes.b1) && inside(a.boxes.b2) && a.boxes.b2[3] < a.boxes.b1[1] + 1;
      await p.picture(p.out("both-floors.png"));
      if (a.boxes) {
        const [x0, y0, x1, y1] = a.boxes.b2;
        await p.click((x0 + x1) / 2, (y0 + y1) / 2);
      }
      const on = n => a => !a.on && !a.shown && a.n === n;
      r.second = on(2)(await p.waitFor(state, on(2)));
      await p.still();
      // (the key by where it is, not by what it types: the Armenian layout's top row types letters)
      await p.press("փ", "Digit3", 51);
      r.armenian = await parted();
      await escape(p);
      r.back = on(2)(await p.waitFor(state, on(2)));
      report(
        "both floors at once: the key 3 (in the Armenian layout too) parts them whole on the screen, a click on a floor and Escape go back",
        r.apart && r.second && r.armenian && r.back,
        r,
      );
    },
  },
  {
    // Ctrl+K, a room of the other floor typed, Enter: the camera on it
    name: "the search",
    async run(p, report) {
      await p.ready();
      await p.home(1);
      const r = {},
        yes = js => p.waitFor(() => p.eval(js)),
        open = `(() => { const s = document.querySelector(".search"); return !!s && !s.hidden && s.offsetWidth > 0; })()`;
      await p.press("k", "KeyK", 75, { modifiers: 2 });
      r.open = await yes(`${open} && document.activeElement === document.querySelector(".search input")`);
      await p.set(".search input", "turing");
      r.found = await yes(`!!document.querySelector(".sr-list li")?.textContent.startsWith("Alan Turing")`);
      await p.press("Enter", "Enter", 13);
      const there = s => s.room === "Alan Turing" && s.floor === 2 && s.near && !s.open;
      r.went = there(await p.waitFor(async () => ({ ...(await p.state()), near: await p.eval(`__office.cam.z > __office.camera.fitZ() * 1.3`), open: await p.eval(open) }), there));
      // (the panels are dark at any hour)
      r.night = [];
      for (const at of ["22:30", "12:00"]) {
        await p.eval(`__office.moment(new Date("2026-12-11T${at}:00+04:00")); 1`);
        await sleep(1500);
        r.night.push(await p.eval(`document.documentElement.classList.contains("night")`));
      }
      report("the search: Ctrl+K, a room of the other floor found and flown to; the glass dark at night and by day", r.open && r.found && r.went && r.night.every(Boolean), r);
    },
  },
];
