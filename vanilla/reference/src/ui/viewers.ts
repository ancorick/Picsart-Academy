// @ts-nocheck
// Who else is looking at the map now (FEATURES.viewers): a small coloured dot on the floor where each of the others
// looks, and a pill at the top saying how many are looking, «Смотрят: N». The dots have no names: nobody is known, to
// this page or to the service (backend/lib/viewers.js); a dot's colour comes from the random number its connection has
// for as long as it lasts.
// What this page says of itself: the floor shown and the point of it looked at, the pointer over the map on a
// computer, the middle of the map on a phone; at most five times a second, and only when it has moved. Nothing else,
// and nothing is kept: no name, no account, no cookie.
// The pill is the "eye": pressed, the others' dots are hidden here and this page's own point is no longer sent (the
// others' maps lose its dot); the count stays. Pressed again, both are back. The choice is kept in this browser.
// The service asleep or out of reach, or the whole thing turned off there: no pill, no dots, the map as it is; it is
// tried again a few times, more and more seldom (six in a minute and a half, as long as a sleeping service takes to
// wake), and then left alone until the tab is looked at anew. A tab not looked at leaves, and comes back when it is.
// Both floors shown at once (both.js): no dots, and this page is on no floor for the others.
import { stage } from "../scene/stage";
import { FEATURES } from "../config/features";
import { officeMap } from "../view/officeMap";
import { BACKEND } from "../config/backend";

const KEY = "office-viewers-eye";
const SEND_MS = 220, // between two of this page's points
  STEP = 0.15, // tiles: less than that is not a move
  STILL_S = 12, // a dot that has not moved for so long is faint
  GONE_S = 90, // … and for so long: gone
  MOST = 60; // dots at once
const calm = matchMedia("(prefers-reduced-motion: reduce)"),
  touch = matchMedia("(hover: none)");

if (FEATURES.viewers) start();

function start() {
  let eye = true;
  try {
    eye = localStorage.getItem(KEY) !== "0";
  } catch {
    /* storage blocked: shown */
  }
  // ---- the pill
  const pill = document.createElement("button");
  pill.type = "button";
  pill.className = "viewers";
  pill.hidden = true;
  pill.innerHTML =
    '<svg viewBox="0 0 20 20" aria-hidden="true"><path class="vw-lid" d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10Z"/><circle class="vw-iris" cx="10" cy="10" r="2.4"/><path class="vw-off" d="M4 3.5l12 13"/></svg><span class="vw-word">Смотрят: </span><b class="vw-n">1</b>';
  const num = /** @type {HTMLElement} */ (pill.querySelector(".vw-n"));
  const layer = document.createElement("div");
  layer.className = "viewer-dots";
  layer.setAttribute("aria-hidden", "true");
  document.body.append(layer, pill);
  let n = 1;
  const label = () => {
    num.textContent = String(n);
    pill.setAttribute("aria-pressed", String(eye));
    const who = `Карту сейчас смотрят: ${n}`;
    pill.title = eye
      ? `${who}. Точки на карте: другие зрители, без имён. Нажмите, чтобы скрыть их и не показывать себя`
      : `${who}. Вы скрыты и не видите других. Нажмите, чтобы вернуть точки`;
    pill.setAttribute("aria-label", `${who}. Показывать зрителей и себя`);
  };
  label();

  // ---- the others' dots
  /** @type {Map<number, { el: HTMLElement, x: number, y: number, tx: number, ty: number, at: number }>} */
  const dots = new Map();
  let floor = 0, // the floor the dots are on
    frame = 0;
  const clear = () => {
    for (const d of dots.values()) d.el.remove();
    dots.clear();
  };
  const lose = id => {
    const d = dots.get(id);
    if (!d) return;
    dots.delete(id);
    d.el.classList.add("out");
    setTimeout(() => d.el.remove(), 250);
  };
  const put = (id, x, y) => {
    let d = dots.get(id);
    if (!d) {
      if (dots.size >= MOST) return;
      const el = document.createElement("i");
      // (a colour of its own from its number: the golden angle keeps neighbours apart)
      el.style.setProperty("--h", String(Math.round((id * 137.508) % 360)));
      layer.append(el);
      d = { el, x, y, tx: x, ty: y, at: 0 };
      dots.set(id, d);
    }
    d.tx = x;
    d.ty = y;
    d.at = performance.now();
    if (!frame) frame = requestAnimationFrame(draw);
  };
  let last = 0;
  function draw(t) {
    frame = 0;
    const map = officeMap,
      dt = Math.min(0.1, (t - last) / 1000 || 0.016);
    last = t;
    if (!map || !eye || map.both || map.floor !== floor) clear();
    if (!dots.size || !map) return;
    const k = calm.matches ? 1 : 1 - Math.exp(-dt / 0.14);
    for (const [id, d] of dots) {
      const age = (t - d.at) / 1000;
      if (age > GONE_S) {
        lose(id);
        continue;
      }
      d.x += (d.tx - d.x) * k;
      d.y += (d.ty - d.y) * k;
      const [sx, sy] = map.at(d.x, d.y, 0, 0);
      d.el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
      d.el.classList.toggle("still", age > STILL_S);
    }
    frame = requestAnimationFrame(draw);
  }

  // ---- the service
  /** @type {WebSocket | null} */
  let ws = null;
  let me = 0,
    fails = 0, // tries in a row that came to nothing
    wait = 3000,
    /** @type {any} */
    again = 0,
    /** @type {any} */
    held = 0,
    sent = null; // this page's point as it was last said: [f, x, y]
  const say = m => {
    if (ws && ws.readyState === 1) ws.send(JSON.stringify(m));
  };
  function connect() {
    clearTimeout(again);
    if (ws || document.hidden) return;
    let s;
    try {
      s = new WebSocket(`${BACKEND.replace(/^http/, "ws")}/api/live`);
    } catch {
      return; // (an address that is not one: no viewers)
    }
    ws = s;
    s.onmessage = e => {
      let m;
      try {
        m = JSON.parse(e.data);
      } catch {
        return;
      }
      if (!m || typeof m !== "object") return;
      if (m.t === "hi") {
        me = m.id;
        sent = null;
        // (let in and kept for a while: it works, the next loss is tried from the start again; let in and shut at
        // once, over and over, counts as tries that came to nothing)
        clearTimeout(held);
        held = setTimeout(() => {
          fails = 0;
          wait = 3000;
        }, 10_000);
        if (!eye) say({ t: "eye", on: false });
      }
      if ((m.t === "hi" || m.t === "n") && Number.isFinite(m.n)) {
        n = Math.max(1, Math.floor(m.n));
        pill.hidden = false;
        label();
      } else if (m.t === "at" && Array.isArray(m.l) && eye && sent && sent[0] && m.f === sent[0]) {
        // (of the floor shown only: one sent before the service knew of a change of floor is of the floor left)
        floor = sent[0];
        for (const d of m.l)
          if (Array.isArray(d) && d[0] !== me && Number.isFinite(d[1]) && Number.isFinite(d[2])) put(d[0], d[1], d[2]);
      } else if (m.t === "gone") lose(m.id);
    };
    s.onclose = () => {
      if (ws !== s) return;
      ws = null;
      clearTimeout(held);
      pill.hidden = true;
      clear();
      // (asleep, out of reach, full, turned off: tried again later, each time twice as late; after six tries that came
      // to nothing, no more)
      if (!document.hidden && ++fails < 6) again = setTimeout(connect, wait * (0.75 + Math.random() / 2));
      wait = Math.min(300_000, wait * 2);
    };
    s.onerror = () => {};
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      clearTimeout(again);
      if (ws) ws.close();
    } else {
      wait = 3000;
      fails = 0;
      connect();
    }
  });

  // (the page left: its connection with it, at once)
  addEventListener("pagehide", () => {
    clearTimeout(again);
    if (ws) ws.close();
  });

  // ---- this page's point
  /** @type {[number, number] | null} the pointer over the map (a computer) */
  let mouse = null;
  addEventListener(
    "pointermove",
    e => {
      if (e.pointerType !== "mouse") return;
      const on = e.target instanceof Element && e.target.id === "map";
      mouse = on ? [e.clientX, e.clientY] : null;
    },
    { passive: true },
  );
  document.documentElement.addEventListener("mouseleave", () => (mouse = null));
  setInterval(() => {
    const map = officeMap;
    if (!ws || ws.readyState !== 1 || !me || !eye || !map || !map.ready()) return;
    const f = map.both ? 0 : map.floor;
    // (a phone has no pointer: the middle of what is seen of the map, over the buttons or a sheet)
    const at = touch.matches ? [stage.W / 2, (stage.H - stage.HUD) / 2] : mouse;
    if (!f) {
      if (!sent || sent[0]) say({ t: "at", f: 0, x: 0, y: 0 });
      sent = [0, 0, 0];
      return;
    }
    if (!at) return;
    const p = map.under(at[0], at[1]);
    if (!p) return;
    if (sent && sent[0] === f && Math.hypot(p[0] - sent[1], p[1] - sent[2]) < STEP) return;
    if (!sent || sent[0] !== f) clear(); // (another floor: its dots come with the answer)
    sent = [f, p[0], p[1]];
    say({ t: "at", f, x: Math.round(p[0] * 10) / 10, y: Math.round(p[1] * 10) / 10 });
  }, SEND_MS);

  pill.addEventListener("click", () => {
    eye = !eye;
    try {
      localStorage.setItem(KEY, eye ? "1" : "0");
    } catch {
      /* not kept */
    }
    say({ t: "eye", on: eye });
    sent = null; // (back: this page's point said anew, the floor's dots come with the answer)
    if (!eye) clear();
    label();
  });

  // (once the map is up: the page's first moments are the map's own)
  const begin = () => (officeMap && officeMap.ready() ? connect() : setTimeout(begin, 500));
  setTimeout(begin, 1500);
}
