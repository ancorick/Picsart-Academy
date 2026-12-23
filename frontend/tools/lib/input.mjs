// A visitor's hand on a page of chrome.mjs: a real mouse, keys and fingers (Chrome's own input, so pointer capture and the
// like work as with a hand), and the waiting for what should follow. Everything is asked of window.__office, version 3
// (docs/port/17-checks.md 3.1), the same on both sites; the old one's page gets it from hook-old.mjs.
import { writeFileSync } from "node:fs";
import { sleep } from "./chrome.mjs";
import { adapt } from "./hook-old.mjs";

/** Asked again till it is as it should be: what an animation comes to is waited for, not a time. The last answer, right or not. */
export async function waitFor(ask, good = Boolean, ms = 30000) {
  for (const end = Date.now() + ms; ; await sleep(80)) {
    const v = await ask();
    if (good(v) || Date.now() > end) return v;
  }
}

// the same view for six frames one after another: the camera has come to rest, the floors have parted or come together
const STILL = `(async () => {
  const o = __office, c = o.cam, end = performance.now() + 30000;
  for (let was = "", n = 0; n < 6; ) {
    if (performance.now() > end) throw new Error("the camera did not come to rest in 30 s: " + was);
    await new Promise(r => requestAnimationFrame(r));
    const now = [c.x, c.y, c.z, c.a, o.state().both.lift].join();
    n = now === was ? n + 1 : 0;
    was = now;
  }
  return true;
})()`;

// what was asked for and did not come; the service's own answers and Vercel's script (there on Vercel only) aside
const LOST_FILES = `performance.getEntriesByType("resource").filter(e => e.responseStatus >= 400 && !/\\/backend\\/|\\/_vercel\\/|\\/api\\//.test(e.name)).map(e => e.name)`;

/**
 * @param page of chrome.mjs, standing at about:blank
 * @param {{ url: string, old: boolean }} at the address to open, and whether it is the old site's
 */
export function hand(page, { url, old }) {
  const { send } = page,
    lost = new Set(),
    json = async js => JSON.parse(await page.eval(`JSON.stringify(${js})`));

  const p = {
    ...page,
    old,
    json,
    waitFor,
    /** addresses of files that were asked for and are not there */
    lost,
    async noteLost() {
      for (const f of await page.eval(LOST_FILES).catch(() => [])) lost.add(f);
    },
    state: () => json("__office.state()"),
    cam: () => json("(({ x, y, z, a }) => ({ x, y, z, a, floor: __office.state().floor, fit: __office.camera.fitZ() }))(__office.cam)"),
    still: () => page.eval(STILL),
    frames: n => page.eval(`new Promise(ok => { let n = ${n}; requestAnimationFrame(function next() { --n > 0 ? requestAnimationFrame(next) : ok(1); }); })`),

    /** The address opened, not waited for. */
    open: () => send("Page.navigate", { url }),
    /** The map stands and the loading card has gone. */
    async ready() {
      if (old) await adapt(page);
      const up = await waitFor(() => page.eval(`!!window.__office?.view && !document.getElementById("boot")`).catch(() => false));
      // (signed in, tools/check.mjs: the service's answer brings the admin's buttons, a moment later on a busy computer)
      const signed = `!localStorage.getItem("office-admin-token@" + new URLSearchParams(location.search).get("backend")) || !!document.querySelector(".hud [data-act=admin]")`;
      if (up) return void (await waitFor(() => page.eval(signed).catch(() => true), Boolean, 5000));
      const how = await page.eval(`[location.href, document.readyState, "bar " + document.getElementById("boot-bar")?.style.width, performance.getEntriesByType("resource").length + " files", "hook " + !!window.__office].join(", ")`).catch(String);
      throw new Error(`the map did not open in 30 s: ${how} ${page.errors.slice(0, 3).join(" | ")}`);
    },
    /** The page loaded anew, and the map up in it. (asked for a moment later: the answer would be lost with the page) */
    async again() {
      await p.noteLost();
      await page.eval(`window.__before = true; setTimeout(() => location.reload(), 50); 1`);
      if (!(await waitFor(() => page.eval(`!window.__before`).catch(() => false)))) throw new Error("the page was not loaded anew");
      await p.ready();
    },
    /** Floor n, whole on the screen, come to rest. */
    async home(n) {
      await page.eval(`__office.setFloor(${n}); __office.camera.fitView(true); 1`);
      await waitFor(() => p.state(), s => s.floor === n && !s.both.shown);
      await sleep(900); // (the floors cross over)
      await p.still();
    },

    mouse: (type, x, y, more = {}) => send("Input.dispatchMouseEvent", { type, x, y, button: "left", ...more }),
    move: (x, y) => p.mouse("mouseMoved", x, y, { button: "none" }),
    async click(x, y) {
      await p.move(x, y);
      await p.mouse("mousePressed", x, y, { buttons: 1, clickCount: 1 });
      await p.mouse("mouseReleased", x, y, { clickCount: 1 });
    },
    key: (type, key, code, vk, more = {}) => send("Input.dispatchKeyEvent", { type, key, code, windowsVirtualKeyCode: vk, ...more }),
    async press(key, code, vk, more) {
      await p.key("keyDown", key, code, vk, more);
      await p.key("keyUp", key, code, vk, more);
    },
    /** fingers down now: [{ x, y }]; none: lifted */
    touch: (type, touchPoints) => send("Input.dispatchTouchEvent", { type, touchPoints }),
    async tap(x, y, ms = 40) {
      await p.touch("touchStart", [{ x, y }]);
      await sleep(ms);
      await p.touch("touchEnd", []);
    },
    /** A field's value as if typed: a component that holds its field hears nothing else (17, trap 7). */
    set: (selector, value) =>
      page.eval(`(() => { const el = document.querySelector(${JSON.stringify(selector)});
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, ${JSON.stringify(String(value))});
        el.dispatchEvent(new Event("input", { bubbles: true })); return true; })()`),
    /** A button pressed by the page's own click(): for what is behind it, not for the hand. */
    push: selector => page.eval(`document.querySelector(${JSON.stringify(selector)}).click(); true`),

    async picture(file) {
      writeFileSync(file, Buffer.from(await page.shot(), "base64"));
    },
    /** The map's picture (without the page's panels) kept in the page by a name; its share of pixels that are not sky. */
    keep: name =>
      page.eval(`(() => {
        const c = __office.shot(), d = c.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;
        (window.__kept ??= {})[${JSON.stringify(name)}] = d;
        let n = 0, all = 0;
        for (let k = 0; k < d.length; k += 4 * 53) { all++; if (Math.abs(d[k] - d[0]) + Math.abs(d[k + 1] - d[1]) + Math.abs(d[k + 2] - d[2]) > 36) n++; }
        return n / all;
      })()`),
    /** % of the pixels in which two kept pictures differ */
    differ: (a, b) =>
      page.eval(`(() => {
        const x = __kept[${JSON.stringify(a)}], y = __kept[${JSON.stringify(b)}];
        if (x.length !== y.length) return 100;
        let n = 0;
        for (let k = 0; k < x.length; k += 4) if (Math.max(Math.abs(x[k] - y[k]), Math.abs(x[k + 1] - y[k + 1]), Math.abs(x[k + 2] - y[k + 2])) > 12) n++;
        return (400 * n) / x.length;
      })()`),
  };
  return p;
}
