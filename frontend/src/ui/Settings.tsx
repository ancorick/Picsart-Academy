// The settings: a round button at the top left and a small card under it, a list of what there is to set: the picture's
// quality (a page of its own in the same card), the visitor's account (ui/account, a window) and, once they are signed in,
// their own person (ui/wardrobe, over the whole screen).
import { useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { fullName } from "../config/profile";
import { setQualityMode, type QualityMode } from "../view/quality";
import { isLocked } from "../view/member";
import { office, setOffice, useOffice } from "../view/store";
import { useMorph } from "./hooks/useMorph";
import { buttonOf, panelEl, panelRef, shutPanel, togglePanel } from "./panels";

const CHOICES: readonly { mode: QualityMode; name: string; hint: string }[] = [
  { mode: "auto", name: "Авто", hint: "Сайт сам выбирает по скорости устройства" },
  { mode: "high", name: "Высокое", hint: "Полная карта: повороты, анимации, снег" },
  { mode: "medium", name: "Среднее", hint: "Та же карта, тени и свечение проще" },
  { mode: "low", name: "Низкое", hint: "Облегчённая карта для слабых устройств" },
];
const GROW = { from: () => buttonOf("settings") };
const GEAR =
  "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h0a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h0a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v0a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z";

/** The focus on its button first: that is where it comes back to when what is opened is shut. */
function toWardrobe(): void {
  shutPanel("swap");
  buttonOf("settings")?.focus();
  setOffice({ wardrobe: true });
}
function toAccount(): void {
  shutPanel("swap");
  buttonOf("settings")?.focus();
  setOffice({ door: office().member ? "me" : "login" });
}

export function Settings() {
  const open = useOffice((s) => s.panel === "settings"),
    // (the choice that is kept: what the address asks for this visit is not one)
    mode = useOffice((s) => s.qualityMode),
    low = useOffice((s) => s.quality === "low"),
    profile = useOffice((s) => s.profile),
    mine = useOffice((s) => s.mine),
    member = useOffice((s) => s.member),
    locked = useOffice(isLocked);
  const [page, setPage] = useState<"list" | "quality">("list"),
    [was, setWas] = useState(open);
  const back = useRef<HTMLButtonElement>(null),
    row = useRef<HTMLButtonElement>(null);
  // (opened, it is at its list from its first frame: the card grows to that page's size)
  if (open !== was) {
    setWas(open);
    if (open) setPage("list");
  }
  useMorph(panelEl("settings"), open, GROW);
  const toQuality = (): void => {
    flushSync(() => setPage("quality"));
    back.current?.focus();
  };
  const toList = (): void => {
    flushSync(() => setPage("list"));
    row.current?.focus();
  };
  return (
    <>
      <button
        type="button"
        className="settings-btn"
        id="settings-btn"
        title="Настройки"
        aria-label="Настройки"
        aria-expanded={open}
        aria-controls="settings"
        onClick={() => togglePanel("settings")}
      >
        <Lines box={24} size={20}>
          <circle cx="12" cy="12" r="3.2" />
          <path d={GEAR} />
        </Lines>
      </button>
      <section className="settings" id="settings" aria-label="Настройки" hidden={!open} ref={panelRef("settings")}>
        <div className="st-page" data-page="list" hidden={page !== "list"}>
          <b className="st-head">Настройки</b>
          <div className="st-list">
            <button type="button" className="st-row" data-open="quality" ref={row} onClick={toQuality}>
              <span>Качество картинки</span>
              <small>{CHOICES.find((c) => c.mode === mode)?.name}</small>
              <Arrow d="m8 4.5 5.5 5.5L8 15.5" />
            </button>
            <button type="button" className="st-row" data-open="account" onClick={toAccount}>
              <span>{member ? "Аккаунт" : "Войти в аккаунт"}</span>
              <small>{member ? fullName(member) : "Или создать новый"}</small>
              <Arrow d="m8 4.5 5.5 5.5L8 15.5" />
            </button>
            <button type="button" className="st-row" data-open="me" disabled={locked} onClick={toWardrobe}>
              <span>Мой персонаж</span>
              <small>{locked ? "Сначала войдите в аккаунт" : !profile ? "Добавить себя" : mine === "pending" ? "Заявка ждёт решения" : mine === "declined" ? "Заявка отклонена" : fullName(profile)}</small>
              <Arrow d="m8 4.5 5.5 5.5L8 15.5" />
            </button>
          </div>
        </div>
        <div className="st-page" data-page="quality" hidden={page !== "quality"}>
          <div className="st-top">
            <button type="button" className="st-back" aria-label="Назад к настройкам" ref={back} onClick={toList}>
              <Arrow d="m12 4.5-5.5 5.5 5.5 5.5" />
            </button>
            <b className="st-head">Качество картинки</b>
          </div>
          <div className="st-list" role="radiogroup" aria-label="Качество картинки">
            {CHOICES.map((c) => (
              <button
                type="button"
                key={c.mode}
                data-quality={c.mode}
                role="radio"
                aria-checked={c.mode === mode}
                onClick={() => setQualityMode(c.mode)}
              >
                <span>{c.name}</span>
                <small>{c.hint}</small>
              </button>
            ))}
          </div>
          <p className="st-note">{low ? "Сейчас показана облегчённая карта." : "Сейчас показана полная карта."}</p>
        </div>
      </section>
    </>
  );
}

function Lines({ box, size, children }: { box: number; size: number; children: ReactNode }) {
  return (
    <svg
      viewBox={`0 0 ${box} ${box}`}
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}
const Arrow = ({ d }: { d: string }) => (
  <Lines box={20} size={18}>
    <path d={d} />
  </Lines>
);
