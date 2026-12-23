// The buttons at the bottom: the floors, the turn, the zoom, the panels. The logs and the management page are a signed-in
// admin's and a teacher's, the editor an admin's; on a phone they sit in a menu over "⋯", the search with them (with neither
// there is no menu, the search is in the row). Nobody signed in is led to the page where one signs in: its address is /admin.
// It stands before every panel in Shell: a panel chosen in the menu grows out of its item there, so the menu's own way
// back must have begun (it keeps the item on the screen) when the panel looks where its button is.
import type { MouseEvent } from "react";
import { commands } from "../view/commands";
import { office, useOffice } from "../view/store";
import { useMorph } from "./hooks/useMorph";
import { buttonOf, isPhone, panelEl, panelRef, shutPanel, togglePanel } from "./panels";
import { momentLabel } from "./shell/moment";
import { pressBoth, pressFit, pressFloor, pressSearch } from "./shell/press";

const MENU = { from: () => buttonOf("more"), when: isPhone };

/** After the item's own press: a panel it opened has taken the menu's place already. */
function chosen(e: MouseEvent): void {
  if (office().panel === "more" && e.target instanceof Element && e.target.closest("button, a")) shutPanel("swap");
}

export function Hud() {
  const floor = useOffice((s) => s.floor),
    both = useOffice((s) => s.both),
    panel = useOffice((s) => s.panel),
    moment = useOffice((s) => s.moment),
    staff = useOffice((s) => s.staff),
    admin = useOffice((s) => s.admin),
    menu = panel === "more";
  useMorph(panelEl("more"), menu, MENU);
  return (
    <div className="hud">
      <div className="group floors" role="tablist" aria-label="Этажи">
        <button type="button" data-floor="1" aria-selected={!both && floor === 1} aria-label="1 этаж" onClick={() => pressFloor(1)}>
          1<span className="word"> этаж</span>
        </button>
        <button type="button" data-floor="2" aria-selected={!both && floor === 2} aria-label="2 этаж" onClick={() => pressFloor(2)}>
          2<span className="word"> этаж</span>
        </button>
        <button
          type="button"
          data-floor="both"
          aria-selected={both}
          aria-label="Оба этажа"
          title="Оба этажа сразу (3)"
          onClick={pressBoth}
        >
          1+2
        </button>
      </div>
      <div className="group icons">
        <button type="button" data-act="left" title="Повернуть влево (Q)" aria-label="Повернуть влево" onClick={() => commands.turn(-1)}>
          ⟲
        </button>
        <button type="button" data-act="right" title="Повернуть вправо (E)" aria-label="Повернуть вправо" onClick={() => commands.turn(1)}>
          ⟳
        </button>
      </div>
      <div className="group icons">
        <button type="button" className="wide" data-act="out" aria-label="Отдалить" onClick={() => commands.zoom(1 / 1.5)}>
          −
        </button>
        <button type="button" data-act="fit" title="Весь этаж" aria-label="Весь этаж" onClick={pressFit}>
          ▢
        </button>
        <button type="button" className="wide" data-act="in" aria-label="Приблизить" onClick={() => commands.zoom(1.5)}>
          +
        </button>
      </div>
      <div className="group panels">
        <button
          type="button"
          data-act="search"
          title="Поиск: комната или человек (Ctrl K)"
          aria-label="Поиск"
          onClick={pressSearch}
        >
          <svg className="ic" viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="8.5" cy="8.5" r="5.5" />
            <path d="m13 13 4 4" />
          </svg>
        </button>
        <button
          type="button"
          className="dot"
          data-act="time"
          id="time-btn"
          aria-expanded={panel === "time"}
          aria-controls="timebox"
          title="Выбрать день и время: кто на каких занятиях"
          onClick={() => togglePanel("time")}
        >
          {momentLabel(moment)}
        </button>
        {staff && (
          <button
            type="button"
            className="more-btn"
            id="more-btn"
            aria-expanded={menu}
            aria-controls="more-menu"
            aria-label="Ещё: поиск, логи, админ, управление"
            onClick={() => togglePanel("more")}
          >
            ⋯
          </button>
        )}
        <div className={menu ? "more open" : "more"} id="more-menu" ref={panelRef("more")} onClick={chosen}>
          {staff && (
            <>
              <button type="button" className="dot m-only" data-act="search" onClick={pressSearch}>
                Поиск
              </button>
              <button
                type="button"
                className="dot"
                data-act="logs"
                id="logs-btn"
                aria-expanded={panel === "logs"}
                aria-controls="logs"
                title="Логи: занятость комнат, расписание дня, кто куда вышел и вошёл"
                onClick={() => togglePanel("logs")}
              >
                Логи
              </button>
              {admin && (
                <button
                  type="button"
                  className="dot"
                  data-act="admin"
                  aria-expanded={panel === "admin"}
                  title="Админ-панель: редактор карты"
                  onClick={() => togglePanel("admin")}
                >
                  Админ
                </button>
              )}
              <a className="dot" href="admin/" title={admin ? "Люди, курсы, посещаемость, аккаунты" : "Курсы, посещаемость"}>
                Управление
              </a>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
