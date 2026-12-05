// The day and time chooser (the map shows the office at a moment picked), and the buttons' panels: on a narrow
// screen the time box, the logs and the admin panel share one place and one shuts the others; the lesser buttons in a
// menu. app.js's state: state.js.
import { app } from "./state.js";
import { hhmm, dayOf, minutesOf, weekdayOf } from "../schedule-data.js";
import { adminBtn, editors, adminOpen } from "./admin.js";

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
  app.pickedAt = atMoment(day, Math.max(0, Math.min(1439, minutes)));
  tbDate.value = day;
  tbSlider.value = String(Math.max(360, Math.min(1380, minutes)));
  showMoment();
  app.syncLessons();
}

function showMoment() {
  const now = app.pickedAt || new Date(),
    day = dayOf(now),
    mins = minutesOf(now);
  tbTime.textContent = hhmm(mins);
  timeBtn.textContent = app.pickedAt ? `${DAY_RU[weekdayOf(day)]} ${hhmm(mins)}` : "Сейчас";
  const live = app.world && app.world.live ? app.world.live.size : 0;
  tbNote.textContent = !app.schedule
    ? "Расписание ещё загружается…"
    : live
      ? `В это время идут занятия в комнатах: ${[...app.world.live.keys()].join(", ")}.`
      : "В это время на этом этаже занятий нет.";
}

// On a narrow screen the three panels (the time, the logs, the admin panel) share one place over the buttons: opening
// one shuts the others. Escape shuts the time box, then the logs (the admin panel takes it first, to deselect).
const narrow = matchMedia("(max-width: 600px)");

const shutTime = () => {
  timeBox.hidden = true;
  timeBtn.setAttribute("aria-expanded", "false");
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

// (what the stretch did as the page started, called by app.js where it was)
export function setupTimeBox() {
  timeBtn.addEventListener("click", () => {
    const open = timeBox.hidden;
    timeBox.hidden = !open;
    timeBtn.setAttribute("aria-expanded", String(open));
    if (open) {
      const now = app.pickedAt || new Date();
      tbDate.value = dayOf(now);
      tbSlider.value = String(Math.max(360, Math.min(1380, minutesOf(now))));
      showMoment();
    }
  });

  timeBox.querySelector(".tb-close").addEventListener("click", () => {
    timeBox.hidden = true;
    timeBtn.setAttribute("aria-expanded", "false");
  });

  tbSlider.addEventListener("input", () => pickMoment(tbDate.value || dayOf(new Date()), +tbSlider.value));

  tbDate.addEventListener("change", () => pickMoment(tbDate.value, +tbSlider.value));

  timeBox.querySelector(".tb-now").addEventListener("click", () => {
    app.pickedAt = null;
    tbDate.value = dayOf(new Date());
    tbSlider.value = String(Math.max(360, Math.min(1380, minutesOf(new Date()))));
    showMoment();
    app.syncLessons();
  });

  for (const b of /** @type {NodeListOf<HTMLElement>} */ (timeBox.querySelectorAll(".tb-step")))
    b.addEventListener("click", () => {
      const now = app.pickedAt || new Date(),
        t = new Date(+now + +b.dataset.step * 60_000);
      pickMoment(dayOf(t), minutesOf(t));
    });

  // the box follows what the map shows (a floor switch, a new schedule)
  setInterval(() => {
    if (!timeBox.hidden) showMoment();
  }, 1500);

  shutAdmin = () => {
    if (adminOpen()) editors[app.world.n].toggle(false);
  };

  document.getElementById("logs-btn").addEventListener("click", () => {
    if (narrow.matches && !app.logs.el.hidden) {
      shutTime();
      shutAdmin();
    }
  });

  timeBtn.addEventListener("click", () => {
    if (narrow.matches && !timeBox.hidden) {
      app.logs.toggle(false);
      shutAdmin();
    }
  });

  adminBtn.addEventListener("click", () => {
    if (narrow.matches && adminOpen()) {
      app.logs.toggle(false);
      shutTime();
    }
  });

  moreBtn.addEventListener("click", () => {
    const open = !moreMenu.classList.contains("open");
    moreMenu.classList.toggle("open", open);
    moreBtn.setAttribute("aria-expanded", String(open));
  });

  moreMenu.addEventListener("click", e => {
    if (/** @type {Element} */ (e.target).closest("button, a")) shutMore();
  });

  app.cv.addEventListener("pointerdown", shutMore);

  addEventListener("keydown", e => {
    if (e.key !== "Escape" || e.defaultPrevented) return;
    if (moreMenu.classList.contains("open")) shutMore();
    else if (!timeBox.hidden) shutTime();
    else if (!app.logs.el.hidden) app.logs.toggle(false);
  });
}
