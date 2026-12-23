// @ts-nocheck
// The frames' counter (?perf in the address): a small plate at the top of the screen with the frames a second as the
// browser gives them (over the last second), how long a frame took (the usual one and the longest of that second),
// which version of the map is shown and the canvas's size. It only counts the browser's frames; it draws nothing on
// the map.
import { LQ, quality } from "../config/features";

let on = false;
try {
  on = new URLSearchParams(location.search).has("perf");
} catch {
  /* no address */
}
if (on) {
  const el = document.createElement("div");
  el.className = "perf";
  el.setAttribute("aria-hidden", "true");
  document.body.append(el);
  const gaps = [];
  let last = 0,
    shown = 0;
  const frame = now => {
    requestAnimationFrame(frame);
    if (last) gaps.push([now, now - last]);
    last = now;
    while (gaps.length && now - gaps[0][0] > 1000) gaps.shift();
    if (now - shown < 250 || gaps.length < 2) return;
    shown = now;
    const ms = gaps.map(g => g[1]).sort((a, b) => a - b),
      span = now - gaps[0][0] + gaps[0][1],
      map = /** @type {HTMLCanvasElement} */ (document.getElementById("map")),
      how = { auto: "авто", high: "выбрано", low: "выбрано" }[quality];
    el.textContent =
      `${Math.round((gaps.length * 1000) / span)} кадров/с\n` +
      `кадр ${ms[ms.length >> 1].toFixed(1)} мс, худший ${ms[ms.length - 1].toFixed(1)} мс\n` +
      `${LQ ? "низкое" : "высокое"} качество (${how})\n` +
      `холст ${map.width}×${map.height}, экран ×${devicePixelRatio.toFixed(2).replace(/\.?0+$/, "")}`;
  };
  // (the page hidden: the browser stops the frames; the count starts anew when it is back)
  document.addEventListener("visibilitychange", () => {
    last = 0;
    gaps.length = 0;
  });
  requestAnimationFrame(frame);
}
