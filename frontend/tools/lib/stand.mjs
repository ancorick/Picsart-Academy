// What makes two pages comparable (the same clock, held and moved by hand, the same random numbers, the same people in
// the same places) and what judges the two pictures. Used by parity.mjs. Limits and their reasons: docs/port/17-checks.md 2.5.
import { deflateSync, inflateSync } from "node:zlib";
import { NOW } from "./chrome.mjs";

// The page's clock never goes back: let go, it goes on from the moment it was held at. (Gone back by 48 s, the old
// camera flew out of the building and both pictures were empty sky, "the same".)
export const BEFORE = `(() => {
  let s = 20261215;
  Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const now = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window), D = Date;
  let shift = 0, hold = null;
  const at = () => hold ?? now() + shift;
  performance.now = at;
  window.requestAnimationFrame = f => raf(() => f(at()));
  window.Date = class extends D { constructor(...a) { a.length ? super(...a) : super(${NOW}); } static now() { return ${NOW}; } };
  window.__hold = t => {
    if (t !== null) hold = Math.max(t, at());
    else if (hold !== null) { shift = hold - now(); hold = null; }
    return at();
  };
  window.__in = (ms, what, p) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("not in " + ms + " ms: " + what)), ms))]);
  addEventListener("DOMContentLoaded", () => { const c = document.createElement("style"); c.textContent = "*,*::before,*::after{animation:none!important;transition:none!important;caret-color:transparent!important} .no-map :is(#map,#map *,#map-ground,#map-gl,body>canvas,.minimap,.room-card,.room-card *){visibility:hidden!important}"; document.head.append(c); });
})()`;

/** The clock runs, everything asked for has come and nothing moves any more (what is on its way goes by the real time). */
export const REST = `(async () => {
  __hold(null);
  await __in(45000, "the map at rest", __office.settled());
  for (let k = 0; k < 60 && document.getAnimations().some(a => a.playState === "running"); k++) await new Promise(r => setTimeout(r, 50));
  return __hold(null);
})()`;

/** The held clock taken from `t` on by ten steps of 100 ms, a frame each: who stands turns round to the end. */
export const TICK = t => `(async () => {
  for (let k = 0; k <= 10; k++) { __hold(${t} + 100 * k); await new Promise(r => requestAnimationFrame(r)); }
  return 1;
})()`;

/** Everybody: on the floors and on the stairs. */
export const TAKE = `JSON.stringify([...__office.worlds.values()].flatMap(w => w.robots).concat(__office.flyers))`;

/** The map alone, without the page, on the page's own colour (base64 PNG). bare: no people, words, glow, soft shadows. */
export const MAP_SHOT = bare => `(() => {
  const o = __office, on = ${!bare};
  o.show({ people: on, labels: on, post: on, shadows: on });
  const m = o.shot(), c = Object.assign(document.createElement("canvas"), { width: m.width, height: m.height }), g = c.getContext("2d");
  g.fillStyle = getComputedStyle(document.body).backgroundColor; g.fillRect(0, 0, c.width, c.height); g.drawImage(m, 0, 0);
  o.show({ people: true, labels: true, post: true, shadows: true });
  return c.toDataURL("image/png").split(",")[1];
})()`;

/** What the hook tells of the picture; the rooms' corners on the screen. */
export const FACTS = `JSON.stringify((() => {
  const o = __office, s = o.state(), n = o.world.n;
  return {
    cam: { ...o.cam }, plates: o.plates(), people: o.people(),
    state: { floor: s.floor, W: s.W, H: s.H, hud: s.hud, dpr: s.dpr, quality: s.quality, both: s.both.on, room: s.room, person: s.person, card: s.card, tip: s.tip },
    boxes: o.bothBoxes(),
    rooms: o.world.L.rooms.map(r => ({ name: r.name || r.id, at: [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => o.project(r.i0 + r.w * (0.05 + 0.9 * a), r.j0 + r.d * (0.05 + 0.9 * b), 0, n)) })),
  };
})())`;

/**
 * The page round the map: the boxes and the marks of what has an id or data-, the words, the order of the focus. The
 * open room's card and the small map are the map's: the old page draws them into the picture. (data-seen: the old
 * wardrobe's own note to itself.)
 */
export const DOM = `JSON.stringify((() => {
  const card = document.querySelector(".room-card"), box = {}, times = {}, r2 = v => Math.round(v * 100) / 100, seen = e => e.checkVisibility({ visibilityProperty: true });
  for (const e of document.querySelectorAll("body *")) {
    if (e.matches("#root,canvas,script,style,#boot,#boot *,#map,#map *")) continue;
    const data = [...e.attributes].filter(a => a.name.startsWith("data-") && a.name !== "data-seen").map(a => "[" + a.name + "=" + a.value + "]").sort().join("");
    if ((!e.id && !data) || !seen(e)) continue;
    const name = e.id ? "#" + e.id : e.localName + data, k = (times[name] = (times[name] ?? 0) + 1), b = e.getBoundingClientRect();
    const marks = [...e.attributes].filter(a => /^(aria-|title$|placeholder$|role$|type$)/.test(a.name)).map(a => a.name + "=" + a.value).sort();
    if (e.disabled) marks.push("disabled");
    if ("value" in e && e.localName !== "li" && e.localName !== "button") marks.push("value=" + e.value);
    box[k > 1 ? name + "~" + k : name] = { at: [b.x, b.y, b.width, b.height].map(r2), marks: marks.join(" ") };
  }
  const focus = [...document.querySelectorAll("a[href],button,input,select,textarea,[tabindex]")].filter(e => seen(e) && !e.disabled && e.tabIndex >= 0 && !e.closest("[inert]") && !e.matches("canvas,#map"))
    .map(e => (e.getAttribute("aria-label") || e.textContent || e.id).trim().replace(/\\s+/g, " ").slice(0, 50));
  if (card) card.style.visibility = "hidden";
  const text = document.body.innerText;
  if (card) card.style.visibility = "";
  return { box, focus, words: text.split("\\n").map(t => t.trim().replace(/\\s+/g, " ")).filter(Boolean) };
})())`;

// ---------------------------------------------------------------- pictures
/** @typedef {{ w: number, h: number, rgb: Uint8Array }} Picture */

/** A PNG of Chrome's (8 bits, RGB or RGBA, not interlaced). @param {string} base64 @returns {Picture} */
export function png(base64) {
  const f = Buffer.from(base64, "base64"),
    data = [];
  let w = 0,
    h = 0,
    n = 4;
  for (let at = 8; at < f.length; ) {
    const size = f.readUInt32BE(at),
      kind = f.toString("latin1", at + 4, at + 8),
      body = f.subarray(at + 8, at + 8 + size);
    if (kind === "IHDR") {
      [w, h, n] = [body.readUInt32BE(0), body.readUInt32BE(4), { 2: 3, 6: 4 }[body[9]]];
      if (!n || body[8] !== 8 || body[12]) throw new Error("a PNG of a kind not known here");
    } else if (kind === "IDAT") data.push(body);
    at += size + 12;
  }
  const raw = inflateSync(Buffer.concat(data)),
    line = w * n,
    rgb = new Uint8Array(w * h * 3);
  let up = new Uint8Array(line),
    now = new Uint8Array(line);
  for (let y = 0, at = 0, to = 0; y < h; y++) {
    const kind = raw[at++];
    for (let k = 0; k < line; k++) {
      const a = k < n ? 0 : now[k - n],
        b = up[k];
      let add = 0;
      if (kind === 1) add = a;
      else if (kind === 2) add = b;
      else if (kind === 3) add = (a + b) >> 1;
      else if (kind === 4) {
        const c = k < n ? 0 : up[k - n],
          da = Math.abs(b - c),
          db = Math.abs(a - c),
          dc = Math.abs(a + b - 2 * c);
        add = da <= db && da <= dc ? a : db <= dc ? b : c;
      }
      now[k] = raw[at++] + add;
    }
    for (let k = 0; k < line; k += n) (rgb[to++] = now[k]), (rgb[to++] = now[k + 1]), (rgb[to++] = now[k + 2]);
    [up, now] = [now, up];
  }
  return { w, h, rgb };
}
const CRC = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n;
});
/** @param {Picture} p */
export function toPng({ w, h, rgb }) {
  const chunk = (kind, body) => {
    const c = Buffer.concat([Buffer.alloc(4), Buffer.from(kind, "latin1"), body, Buffer.alloc(4)]);
    let sum = ~0;
    for (let k = 4; k < c.length - 4; k++) sum = CRC[(sum ^ c[k]) & 255] ^ (sum >>> 8);
    c.writeUInt32BE(body.length, 0);
    c.writeUInt32BE(~sum >>> 0, c.length - 4);
    return c;
  };
  const head = Buffer.from([0, 0, 0, 0, 0, 0, 0, 0, 8, 2, 0, 0, 0]),
    raw = Buffer.alloc((w * 3 + 1) * h);
  head.writeUInt32BE(w, 0);
  head.writeUInt32BE(h, 4);
  for (let y = 0; y < h; y++) raw.set(rgb.subarray(y * w * 3, (y + 1) * w * 3), y * (w * 3 + 1) + 1);
  const start = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([start, chunk("IHDR", head), chunk("IDAT", deflateSync(raw, { level: 3 })), chunk("IEND", Buffer.alloc(0))]);
}

/** % of the picture that is not of the colour of its corner: nothing drawn is 0. @param {Picture} p */
export function drawn({ rgb }) {
  let n = 0;
  for (let k = 0; k < rgb.length; k += 3) if (Math.abs(rgb[k] - rgb[0]) > 4 || Math.abs(rgb[k + 1] - rgb[1]) > 4 || Math.abs(rgb[k + 2] - rgb[2]) > 4) n++;
  return (300 * n) / rgb.length;
}

/** % of the pixels with a channel off by more than `most`, and where. @param {Picture} a @param {Picture} b */
export function pixels(a, b, most = 12) {
  const box = [Infinity, Infinity, -1, -1];
  let n = 0;
  for (let k = 0; k < a.rgb.length; k += 3) {
    if (Math.abs(a.rgb[k] - b.rgb[k]) <= most && Math.abs(a.rgb[k + 1] - b.rgb[k + 1]) <= most && Math.abs(a.rgb[k + 2] - b.rgb[k + 2]) <= most) continue;
    n++;
    const x = (k / 3) % a.w,
      y = Math.floor(k / 3 / a.w);
    box[0] = Math.min(box[0], x);
    box[1] = Math.min(box[1], y);
    box[2] = Math.max(box[2], x);
    box[3] = Math.max(box[3], y);
  }
  return { share: (100 * n) / (a.w * a.h), box: n ? box : null };
}

const LINEAR = Float64Array.from({ length: 256 }, (_, v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4)),
  cube = t => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
function lab([r, g, b]) {
  const x = cube((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047),
    y = cube(0.2126729 * r + 0.7151522 * g + 0.072175 * b),
    z = cube((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const away = (a, b) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
export const part = (list, q) => (list.length ? list.toSorted((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * q))] : 0);

/** The mean colour (Lab) of the rows [y, x0, x1) of a picture. */
function mean({ w, rgb }, rows) {
  const s = [0, 0, 0];
  let n = 0;
  for (const [y, x0, x1] of rows)
    for (let k = (y * w + x0) * 3, end = (y * w + x1) * 3; k < end; k += 3, n++) {
      s[0] += LINEAR[rgb[k]];
      s[1] += LINEAR[rgb[k + 1]];
      s[2] += LINEAR[rgb[k + 2]];
    }
  return lab(s.map(v => v / Math.max(1, n)));
}
const block = (x, y, w, h) => Array.from({ length: h }, (_, k) => [y + k, x, x + w]);

/** Outside of the building: what the colour of the border's sky reaches from the border. @param {Picture} p */
export function sky({ w, h, rgb }) {
  const out = new Uint8Array(w * h),
    todo = [],
    is = k => Math.abs(rgb[k * 3] - rgb[0]) <= 4 && Math.abs(rgb[k * 3 + 1] - rgb[1]) <= 4 && Math.abs(rgb[k * 3 + 2] - rgb[2]) <= 4,
    go = k => void (!out[k] && is(k) && ((out[k] = 1), todo.push(k)));
  for (let x = 0; x < w; x++) go(x), go((h - 1) * w + x);
  for (let y = 0; y < h; y++) go(y * w), go(y * w + w - 1);
  while (todo.length) {
    const k = todo.pop(),
      x = k % w;
    if (x) go(k - 1);
    if (x < w - 1) go(k + 1);
    if (k >= w) go(k - w);
    if (k < w * (h - 1)) go(k + w);
  }
  return out;
}

/** The outlines: how much of the two buildings is common (IoU), how far the first pixels from the four sides are apart. */
export function outline(a, b, { w, h }) {
  let both = 0,
    any = 0;
  for (let k = 0; k < a.length; k++) (both += !a[k] && !b[k]), (any += !a[k] || !b[k]);
  const off = [];
  const along = (lines, length, at) => {
    for (let l = 0; l < lines; l++) {
      const first = s => {
        let k = 0;
        while (k < length && s[at(l, k)]) k++;
        return k;
      };
      const d = [first(a), first(b)];
      // (a line that only touches the building's corner, in one of them, is no offset; one that grazes it can still be
      // far off, a line or two of the five thousand: they are left out of `most`)
      if (Math.max(...d) < length) off.push(Math.abs(d[0] - d[1]));
    }
  };
  along(h, w, (y, k) => y * w + k);
  along(h, w, (y, k) => y * w + w - 1 - k);
  along(w, h, (x, k) => k * w + x);
  along(w, h, (x, k) => (h - 1 - k) * w + x);
  return { share: any / a.length, iou: any ? both / any : 1, p95: part(off, 0.95), most: part(off, 0.999) };
}

/** ΔE76 of the tiles' mean colours and of the whole picture's. sky: tiles that are sky in both are not looked at. */
export function colour(a, b, sa, sb, size = 32) {
  const off = [];
  for (let y = 0; y + size <= a.h; y += size)
    for (let x = 0; x + size <= a.w; x += size) {
      let n = 0;
      for (let j = y; j < y + size; j++) for (let k = j * a.w + x, end = k + size; k < end; k++) n += sa[k] & sb[k];
      if (n > 0.6 * size * size) continue;
      const rows = block(x, y, size, size);
      off.push(away(mean(a, rows), mean(b, rows)));
    }
  const all = [a, b].map(p => mean(p, block(0, 0, p.w, p.h)));
  return { p50: part(off, 0.5), p75: part(off, 0.75), p90: part(off, 0.9), whole: all[0].map((v, k) => Math.abs(v - all[1][k])) };
}

/** ΔE76 of what is inside a figure of four corners; null: too little of it is on the picture. */
export function inside(a, b, corners, dpr) {
  const rows = [],
    pts = corners.map(p => p.map(v => v * dpr));
  let n = 0;
  for (let y = Math.max(0, Math.ceil(Math.min(...pts.map(p => p[1])))); y < Math.min(a.h, Math.max(...pts.map(p => p[1]))); y++) {
    const cut = [];
    for (let k = 0; k < 4; k++) {
      const [p, q] = [pts[k], pts[(k + 1) % 4]];
      if (p[1] <= y !== q[1] <= y) cut.push(p[0] + ((y - p[1]) / (q[1] - p[1])) * (q[0] - p[0]));
    }
    const x0 = Math.max(0, Math.ceil(Math.min(...cut))),
      x1 = Math.min(a.w, Math.floor(Math.max(...cut)));
    if (x1 > x0) rows.push([y, x0, x1]), (n += x1 - x0);
  }
  return n < 400 ? null : away(mean(a, rows), mean(b, rows));
}

function edgesOf({ w, h, rgb }) {
  const g = new Float32Array(w * h),
    out = new Uint8Array(w * h);
  for (let k = 0; k < g.length; k++) g[k] = 0.299 * rgb[k * 3] + 0.587 * rgb[k * 3 + 1] + 0.114 * rgb[k * 3 + 2];
  for (let y = 1; y < h - 1; y++)
    for (let k = y * w + 1, end = y * w + w - 1; k < end; k++) {
      const x = g[k - w + 1] + 2 * g[k + 1] + g[k + w + 1] - g[k - w - 1] - 2 * g[k - 1] - g[k + w - 1],
        v = g[k + w - 1] + 2 * g[k + w] + g[k + w + 1] - g[k - w - 1] - 2 * g[k - w] - g[k - w + 1];
      if (x * x + v * v > 120 * 120) out[k] = 1;
    }
  return out;
}
/** Each mark made five pixels wide and high. */
function wider(e, w, h) {
  const row = new Uint8Array(e.length),
    out = new Uint8Array(e.length);
  for (let k = 2; k < e.length - 2; k++) row[k] = e[k - 2] | e[k - 1] | e[k] | e[k + 1] | e[k + 2];
  for (let k = 2 * w; k < w * (h - 2); k++) out[k] = row[k - 2 * w] | row[k - w] | row[k] | row[k + w] | row[k + 2 * w];
  return out;
}
/** The edges of one found within 2 px in the other, both ways, and the 48 px tiles where most of the first's are not. */
export function edges(a, b, size = 48) {
  const { w, h } = a,
    [ea, eb] = [edgesOf(a), edgesOf(b)],
    found = (e, near) => {
      let n = 0,
        ok = 0;
      for (let k = 0; k < e.length; k++) if (e[k]) n++, (ok += near[k]);
      return n ? ok / n : 1;
    },
    near = wider(eb, w, h),
    missing = [];
  let tiles = 0;
  for (let y = 0; y < h; y += size)
    for (let x = 0; x < w; x += size) {
      let n = 0,
        ok = 0;
      for (let j = y; j < Math.min(h, y + size); j++) for (let k = j * w + x, end = j * w + Math.min(w, x + size); k < end; k++) if (ea[k]) n++, (ok += near[k]);
      if (n < 60) continue;
      tiles++;
      if (ok / n < 0.5) missing.push([x, y]);
    }
  return { there: found(ea, near), back: found(eb, wider(ea, w, h)), tiles, missing, size };
}

/** A picture of another size, its nearest pixels: enough for the colours of tiles. @returns {Picture} */
export function sized(p, w, h) {
  const rgb = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = (Math.floor((y * p.h) / h) * p.w + Math.floor((x * p.w) / w)) * 3;
      rgb.set(p.rgb.subarray(k, k + 3), (y * w + x) * 3);
    }
  return { w, h, rgb };
}

/** The second picture grey, what differs in it red, frames round the tiles where something is missing. */
export function difference(a, b, tiles = [], size = 48) {
  const rgb = new Uint8Array(b.rgb.length);
  for (let k = 0; k < rgb.length; k += 3) {
    const bad = [0, 1, 2].some(c => Math.abs(a.rgb[k + c] - b.rgb[k + c]) > 12),
      v = (b.rgb[k] + b.rgb[k + 1] + b.rgb[k + 2]) / 9 + 150;
    rgb.set(bad ? [230, 90, 90] : [v, v, v], k);
  }
  const dot = (x, y) => x < b.w && y < b.h && rgb.set([0, 60, 255], (y * b.w + x) * 3);
  for (const [x, y] of tiles) for (let k = 0; k < size; k++) for (const t of [0, 1]) dot(x + k, y + t), dot(x + k, y + size - 1 - t), dot(x + t, y + k), dot(x + size - 1 - t, y + k);
  return { w: b.w, h: b.h, rgb };
}
