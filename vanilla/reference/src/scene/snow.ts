// @ts-nocheck
// The New Year's look: snow in the office, from the 1st of December to the 15th of January. The snow is a thing of
// the floor, as the furniture is: every flake falls to a point of the shown floor (app.js gives the points, anywhere in
// the rooms) from over it, a storey or two up, and is gone when it lands; dragged or zoomed, the map
// takes its snow with it, the flakes growing and shrinking as everything does. The flakes are spread over the whole
// floor whatever part of it is on the screen (those off it fall unseen), so the snow is all there when the camera
// moves away or back. So it snows on the building, a little round it, and nowhere else. It has depth: small soft specks falling slowly, small flakes, a few big ones (six arms with twigs) that tumble
// as they fall; a wind that rises and drops sways them. Quiet on purpose: pale, under the buttons and the panels (and
// the layer takes no pointer), none at all for those who ask for less motion, and nothing is drawn while the page is
// hidden. Turned off in config.js (NEW_YEAR).
import { NEW_YEAR } from "../config/backend";
import { LQ } from "../config/features";
import { officeMap } from "../view/officeMap";
import { popSnow } from "./intro";

const FROM = [12, 1],
  TO = [1, 15]; // [month, day], both included
function inSeason(d = new Date()) {
  const m = d.getMonth() + 1,
    day = d.getDate();
  return m === FROM[0] ? day >= FROM[1] : m === TO[0] && day <= TO[1];
}
function wanted() {
  let q = null;
  try {
    q = new URLSearchParams(location.search).get("snow");
  } catch {
    /* no address */
  }
  if (q === "0" || LQ) return false;
  if (q === "1") return true;
  return NEW_YEAR && inSeason() && !matchMedia("(prefers-reduced-motion: reduce)").matches;
}

if (wanted()) {
  const cv = document.createElement("canvas");
  cv.setAttribute("aria-hidden", "true");
  cv.style.cssText = "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2";
  document.body.append(cv);
  const g = cv.getContext("2d");
  let W = 0,
    H = 0,
    dpr = 1,
    flakes = [],
    last = 0,
    clock = 0;
  const rnd = (a, b) => a + Math.random() * (b - a);
  // The pictures, each drawn once. A flake: white, with a soft cool shade round it instead of a drawn rim (it shows
  // over the light floors, and reads as light on snow, not as an outline). R: a picture's half size.
  const R = 28;
  const sprite = paint => {
    const c = document.createElement("canvas");
    c.width = c.height = R * 2;
    const q = c.getContext("2d");
    q.translate(R, R);
    q.lineCap = "round";
    q.lineJoin = "round";
    paint(q);
    return c;
  };
  // three kinds of flake: six arms with side twigs; arms with a star in the middle; a plate with short arms
  const FLAKES = [0, 1, 2].map(kind =>
    sprite(q => {
      const arms = () => {
        q.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3,
            cx = Math.cos(a),
            sy = Math.sin(a),
            L = kind === 2 ? 15 : 19;
          const at = (d, w = 0) => [cx * d - sy * w, sy * d + cx * w];
          q.moveTo(0, 0);
          q.lineTo(...at(L));
          for (const [d, t] of kind === 0
            ? [
                [8, 5],
                [13, 4],
              ]
            : kind === 1
              ? [[12, 5]]
              : [[11, 3.5]]) {
            q.moveTo(...at(d));
            q.lineTo(...at(d + t * 0.75, t));
            q.moveTo(...at(d));
            q.lineTo(...at(d + t * 0.75, -t));
          }
        }
        const h = kind === 2 ? 7 : kind === 1 ? 5 : 3;
        for (let k = 0; k <= 6; k++) {
          const a = (k * Math.PI) / 3 + (kind === 1 ? Math.PI / 6 : 0);
          q[k ? "lineTo" : "moveTo"](Math.cos(a) * h, Math.sin(a) * h);
        }
        q.stroke();
      };
      q.shadowColor = "rgba(70, 100, 165, .7)";
      q.shadowBlur = 5;
      q.strokeStyle = "#ffffff";
      q.lineWidth = 2.3;
      arms();
      q.shadowBlur = 0;
      q.strokeStyle = "#ffffff";
      q.lineWidth = 2;
      arms();
    }),
  );
  // a far speck: a soft white dot fading out to its edge, a faint cool ring round it
  const SPECK = sprite(q => {
    const gr = q.createRadialGradient(0, 0, 0, 0, 0, R);
    gr.addColorStop(0, "rgba(255,255,255,1)");
    gr.addColorStop(0.35, "rgba(255,255,255,.85)");
    gr.addColorStop(0.6, "rgba(150,175,220,.3)");
    gr.addColorStop(1, "rgba(150,175,220,0)");
    q.fillStyle = gr;
    q.beginPath();
    q.arc(0, 0, R, 0, 6.2832);
    q.fill();
  });
  // A flake by how near it is (k: 0 far .. 1 near): far ones are specks, small, slow and faint, the nearest are big
  // flakes, faster and clearer; most are far, a few near. Each sways and (a flake) turns and tumbles at its own pace.
  // It falls to a point of the floor (i, j) from `from` over it (the map's own pixels, as high as the walls and a
  // little more) down to it; up: how high it is now. begun: somewhere on its way already (the first ones).
  const flake = begun => {
    const k = Math.pow(Math.random(), 1.9),
      far = k < 0.3,
      map = officeMap;
    // (anywhere on the floor, on the screen or not: the snow is the floor's, not the window's)
    let spot = null;
    const p = map ? map.spot() : null;
    if (p) {
      // (and a little round the building too, over the dark; on the first floor's part under the second: within it)
      const round = p[2] === 1 ? 0.6 : 3.5;
      spot = [p[0] + rnd(-round, round), p[1] + rnd(-round, round), p[2]];
    }
    const from = rnd(110, 250);
    return {
      i: spot ? spot[0] : 0,
      j: spot ? spot[1] : 0,
      where: spot ? spot[2] : 0, // 0 the floor shown, 1 the first floor's part under the second, 2 the other floor
      floor: map ? map.floor : 0,
      both: map ? map.both : false,
      none: !spot,
      up: begun ? rnd(0, from) : from,
      from,
      k,
      far,
      pic: far ? SPECK : FLAKES[Math.floor(Math.random() * FLAKES.length)],
      r: far ? 2.4 + k * 8 : 3.6 + (k - 0.3) * 11,
      v: 11 + k * 22,
      a: far ? 0.5 + k * 1.2 : 0.55 + (k - 0.3) * 0.55,
      near: 0.5 + k * 0.5,
      sway: rnd(3, 9) * (0.5 + k),
      ph: rnd(0, 6.28),
      f: rnd(0.25, 0.7),
      rot: rnd(0, 6.28),
      spin: rnd(-0.5, 0.5),
      tum: rnd(0, 6.28),
      tumV: rnd(0.4, 1.3),
    };
  };
  function size() {
    dpr = Math.min(2, devicePixelRatio || 1);
    W = innerWidth;
    H = innerHeight;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    // (a phone's small screen gets more for its size: by the area alone it had too few to read as snow)
    const n = Math.max(150, Math.min(400, Math.round((W * H) / 3800)));
    while (flakes.length < n) flakes.push(flake(true));
    flakes.length = n;
    flakes.sort((p, q) => p.k - q.k); // (the far ones first: the near ones over them)
  }
  function frame(t) {
    requestAnimationFrame(frame);
    if (document.hidden) {
      last = 0;
      return;
    }
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    clock += dt;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const map = officeMap,
      zoom = map ? map.zoom : 1,
      big = Math.max(0.55, Math.min(1.9, Math.sqrt(zoom)));
    // the wind: two slow waves, now to one side, now to the other, now still; a gust lifts the fall a little too
    const wind = Math.sin(clock * 0.11) * 5 + Math.sin(clock * 0.037 + 1.3) * 4,
      gust = 1 + 0.18 * Math.sin(clock * 0.19 + 0.6);
    let sorted = true;
    for (let k = 0; k < flakes.length; k++) {
      let f = flakes[k];
      // (the map not there yet: tried again; landed: a new one from above, somewhere else on the floor)
      // (another floor shown: its flakes fall on that floor's own plan, the old ones are of the other's; both floors
      // shown at once, or one again: the snow spread anew over what is shown)
      if (f.none || f.floor !== map.floor || f.both !== map.both) {
        f = flakes[k] = flake(true);
        sorted = false;
        if (f.none) continue;
      }
      f.up -= f.v * gust * dt;
      f.ph += f.f * dt;
      if (f.up <= 0) {
        f = flakes[k] = flake(false);
        sorted = false;
        if (f.none) continue;
      }
      let [x, y] = map.at(f.i, f.j, f.up, f.where);
      // (off the screen: it falls on where it is, unseen)
      if (x < -60 || x > W + 60 || y < -60 || y > H + 60) continue;
      // (swayed by the wind while it is high, straight down to its point at the last)
      x += (Math.sin(f.ph) * f.sway + wind * f.near) * zoom * Math.min(1, f.up / 40);
      // (in the map's first moments the snow comes after the floor and what stands on it, each flake growing into its
      // size as they do: intro.js)
      const pop = popSnow(f.i, f.j);
      if (pop <= 0) continue;
      const z = (f.r / R) * big * pop;
      // (it comes out of the air at the top of its fall, and melts in the last of it)
      g.globalAlpha = Math.min(1, f.a) * Math.min(1, (f.from - f.up) / 30 + 0.03, f.up / 12);
      if (f.far) {
        g.setTransform(dpr * z, 0, 0, dpr * z, dpr * x, dpr * y);
        g.drawImage(f.pic, -R, -R);
        continue;
      }
      // (turning in its plane, and tumbling: seen now flat, now nearly edge on)
      f.rot += f.spin * dt;
      f.tum += f.tumV * dt;
      const c = Math.cos(f.rot),
        n = Math.sin(f.rot),
        flat = 0.45 + 0.55 * Math.abs(Math.cos(f.tum));
      g.setTransform(dpr * z * c, dpr * z * n, -dpr * z * n * flat, dpr * z * c * flat, dpr * x, dpr * y);
      g.drawImage(f.pic, -R, -R);
    }
    if (!sorted) flakes.sort((p, q) => p.k - q.k);
    g.globalAlpha = 1;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  addEventListener("resize", size);
  // (the site's checks, tools/check.mjs: where on the screen the flakes are now; ground: where each will land)
  if (new URLSearchParams(location.search).has("test"))
    globalThis.__snow = (ground = false) =>
      flakes.filter(f => !f.none).map(f => officeMap.at(f.i, f.j, ground ? 0 : f.up, f.where));
  size();
  requestAnimationFrame(frame);
}
