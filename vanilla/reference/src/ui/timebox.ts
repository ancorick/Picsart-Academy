// @ts-nocheck
// The day and time chooser (the map shows the office at a moment picked), and the buttons' panels: the time box, the
// logs and the admin panel are one at a time (one opened shuts the others); on a narrow screen the lesser buttons in a
// menu. app.js's state: state.js.
import { stage } from "../scene/stage";
import { sim } from "../view/session";
import { hhmm, dayOf, minutesOf, weekdayOf } from "../config/schedule";
import { adminBtn, editors, adminOpen } from "./admin";
import { morph } from "./morph";
import { sheet, opened } from "./sheet";

// ---------- the day and time chooser ----------
// "Время" opens a small box: a day and a time of day (Yerevan time). The rooms then show what is on at that moment and
// people go there; "Сейчас" goes back to the present.
const timeBtn = document.getElementById("time-btn"),
  timeBox = document.getElementById("timebox"),
  tbDate = /** @type {HTMLInputElement} */ (document.getElementById("tb-date")),
  tbSlider = /** @type {HTMLInputElement} */ (document.getElementById("tb-slider")),
  tbTime = document.getElementById("tb-time"),
  tbNote = document.getElementById("tb-note");

const DAY_RU = { Sun: "Вс", Mon: "Пн", Tue: "Вт", Wed: "Ср", Thu: "Чт", Fri: "Пт", Sat: "Сб" };

const atMoment = (day, minutes) => new Date(`${day}T${hhmm(minutes)}:00+04:00`);
// Yerevan is UTC+4 all year
function pickMoment(day, minutes) {
  if (!day || !Number.isFinite(minutes)) return;
  sim.picked() = atMoment(day, Math.max(0, Math.min(1439, minutes)));
  tbDate.value = day;
  tbSlider.value = String(Math.max(360, Math.min(1380, minutes)));
  showMoment();
  stage.syncLessons();
}

function showMoment() {
  const now = sim.picked() || new Date(),
    day = dayOf(now),
    mins = minutesOf(now);
  tbTime.textContent = hhmm(mins);
  timeBtn.textContent = sim.picked() ? `${DAY_RU[weekdayOf(day)]} ${hhmm(mins)}` : "Сейчас";
  const live = stage.world && stage.world.live ? stage.world.live.size : 0;
  tbNote.textContent = !sim.schedule()
    ? "Расписание ещё загружается…"
    : live
      ? `В это время идут занятия в комнатах: ${[...app.world.live.keys()].join(", ")}.`
      : "В это время на этом этаже занятий нет.";
}

// The three panels (the time, the logs, the admin panel) are one at a time, on any screen: opening one shuts the one
// open before. Escape shuts the time box, then the logs (the admin panel takes it first, to deselect).

const shutTime = () => {
  // (the focus inside it, by Escape or its ×: back on its button, not lost to the page)
  const back = timeBox.contains(document.activeElement);
  timeBox.hidden = true;
  timeBtn.setAttribute("aria-expanded", "false");
  if (back) timeBtn.focus();
};
let shutAdmin;

// (on a narrow screen the lesser buttons, the logs, the admin panel and the management page, sit in a menu over the
// "more" button: it opens and shuts by the button, and shuts when one of them is chosen or the map is touched)
const moreBtn = document.getElementById("more-btn"),
  moreMenu = document.getElementById("more-menu");

const shutMore = () => {
  moreMenu.classList.remove("open");
  moreBtn.setAttribute("aria-expanded", "false");
};

// A phone: the panels are sheets over the map, and a tap on the map beside one shuts it (input.js asks, a tap only:
// a drag or a pinch still moves the map under it). The focus in it, a field's keyboard up, goes with it, not to the
// panel's button.
export const NARROW = matchMedia("(max-width: 600px)");
export const panelOpen = () => !timeBox.hidden || !stage.logs.el.hidden || adminOpen();
export function shutPanels() {
  if (document.activeElement instanceof HTMLElement && document.activeElement.closest(".house-admin, .logs, .timebox"))
    document.activeElement.blur();
  shutTime();
  stage.logs.toggle(false);
  shutAdmin();
}

// (what the stretch did as the page started, called by app.js where it was)
export function setupTimeBox() {
  // (each grows out of its button, morph.js; a panel whose button is in the shut "more" menu on a phone: out of the
  // "more" button)
  const seen = b => (b && b.getClientRects().length ? b : moreBtn);
  morph(timeBox, { from: () => timeBtn });
  morph(moreMenu, {
    from: () => moreBtn,
    shown: () => moreMenu.classList.contains("open"),
    when: () => NARROW.matches,
  });
  morph(stage.logs.el, { from: () => seen(document.getElementById("logs-btn")) });
  for (const n of [1, 2]) if (editors[n]) morph(editors[n].el, { from: () => seen(adminBtn) });
  // (a phone: the time box and the logs sheets pulled by their heads, the logs up to the whole screen, sheet.js; the
  // lessons' sheet opened, place.js, the panel open here is shut: one at a time)
  sheet(timeBox, {
    handles: [/** @type {HTMLElement} */ (timeBox.querySelector(".tb-head"))],
    shown: () => !timeBox.hidden,
    shut: () => shutTime(),
  });
  sheet(stage.logs.el, {
    handles: [stage.logs.el.querySelector(".lg-head")],
    shown: () => !stage.logs.el.hidden,
    shut: () => stage.logs.toggle(false),
    tall: true,
  });
  opened(el => {
    if (!el.matches(".logs, .timebox") && panelOpen()) shutPanels();
  });
  timeBtn.addEventListener("click", () => {
    const open = timeBox.hidden;
    timeBox.hidden = !open;
    timeBtn.setAttribute("aria-expanded", String(open));
    if (open) {
      const now = sim.picked() || new Date();
      tbDate.value = dayOf(now);
      tbSlider.value = String(Math.max(360, Math.min(1380, minutesOf(now))));
      showMoment();
    }
  });

  timeBox.querySelector(".tb-close").addEventListener("click", shutTime);

  tbSlider.addEventListener("input", () => pickMoment(tbDate.value || dayOf(new Date()), +tbSlider.value));

  tbDate.addEventListener("change", () => pickMoment(tbDate.value, +tbSlider.value));

  timeBox.querySelector(".tb-now").addEventListener("click", () => {
    sim.picked() = null;
    tbDate.value = dayOf(new Date());
    tbSlider.value = String(Math.max(360, Math.min(1380, minutesOf(new Date()))));
    showMoment();
    stage.syncLessons();
  });

  for (const b of /** @type {NodeListOf<HTMLElement>} */ (timeBox.querySelectorAll(".tb-step")))
    b.addEventListener("click", () => {
      const now = sim.picked() || new Date(),
        t = new Date(+now + +b.dataset.step * 60_000);
      pickMoment(dayOf(t), minutesOf(t));
    });

  // the box follows what the map shows (a floor switch, a new schedule)
  setInterval(() => {
    if (!timeBox.hidden) showMoment();
  }, 1500);

  shutAdmin = () => {
    if (adminOpen()) editors[stage.world.n].toggle(false);
  };

  document.getElementById("logs-btn").addEventListener("click", () => {
    if (!stage.logs.el.hidden) {
      shutTime();
      shutAdmin();
    }
  });

  timeBtn.addEventListener("click", () => {
    if (!timeBox.hidden) {
      stage.logs.toggle(false);
      shutAdmin();
    }
  });

  adminBtn.addEventListener("click", () => {
    if (adminOpen()) {
      stage.logs.toggle(false);
      shutTime();
    }
  });

  // (a panel open, the logs, the admin panel or the time box: it shuts and the menu opens where it was at the same
  // press, never under a panel)
  moreBtn.addEventListener("click", () => {
    const open = !moreMenu.classList.contains("open");
    if (open) shutPanels();
    moreMenu.classList.toggle("open", open);
    moreBtn.setAttribute("aria-expanded", String(open));
  });

  moreMenu.addEventListener("click", e => {
    if (/** @type {Element} */ (e.target).closest("button, a")) shutMore();
  });

  // (a press anywhere but on the menu and its button shuts it: the map, the other buttons, a panel)
  addEventListener("pointerdown", e => {
    const t = /** @type {Node} */ (e.target);
    if (moreMenu.classList.contains("open") && !moreMenu.contains(t) && !moreBtn.contains(t)) shutMore();
  });

  addEventListener("keydown", e => {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    if (moreMenu.classList.contains("open")) shutMore();
    else if (!timeBox.hidden) shutTime();
    else if (!stage.logs.el.hidden) stage.logs.toggle(false);
  });
}
