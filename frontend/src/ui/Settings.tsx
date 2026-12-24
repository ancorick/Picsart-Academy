// The settings: a round button at the top left and a small card under it, a list of what there is to set: the picture's
// quality and the site's language (each a page of its own in the same card), an admin's switch of the free turn, the visitor's account (ui/account, a window) and, once they are signed in,
// their own person (ui/wardrobe, over the whole screen).
import { lang, LANGS, tr } from "../config/lang";
import { useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { fullName } from "../config/profile";
import { setFreeTurn } from "../view/freeTurn";
import { chooseLang } from "../view/language";
import { setQualityMode, type QualityMode } from "../view/quality";
import { isLocked } from "../view/member";
import { office, setOffice, useOffice } from "../view/store";
import { useMorph } from "./hooks/useMorph";
import { buttonOf, panelEl, panelRef, shutPanel, togglePanel } from "./panels";

const CHOICES: readonly { mode: QualityMode; name: string; hint: string }[] = [
  { mode: "auto", name: tr("Авто"), hint: tr("Сайт сам выбирает по скорости устройства") },
  { mode: "high", name: tr("Высокое"), hint: tr("Полная карта: повороты, анимации, снег") },
  { mode: "medium", name: tr("Среднее"), hint: tr("Та же карта, тени и свечение проще") },
  { mode: "low", name: tr("Низкое"), hint: tr("Облегчённая карта для слабых устройств") },
];
type Sub = "quality" | "language";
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
    locked = useOffice(isLocked),
    admin = useOffice((s) => s.admin),
    free = useOffice((s) => s.freeTurn);
  const [page, setPage] = useState<"list" | Sub>("list"),
    [was, setWas] = useState(open);
  const card = useRef<HTMLElement>(null);
  /** the focus goes along: to the page's way back, from it to the row it was opened by */
  const focus = (what: string): void => card.current?.querySelector<HTMLElement>(what)?.focus();
  // (opened, it is at its list from its first frame: the card grows to that page's size)
  if (open !== was) {
    setWas(open);
    if (open) setPage("list");
  }
  useMorph(panelEl("settings"), open, GROW);
  const toPage = (to: Sub): void => {
    flushSync(() => setPage(to));
    focus(`[data-page="${to}"] .st-back`);
  };
  const toList = (): void => {
    const from = page;
    flushSync(() => setPage("list"));
    focus(`[data-open="${from}"]`);
  };
  const [ref] = useState(() => {
    const kept = panelRef("settings");
    return (el: HTMLElement | null): void => {
      card.current = el;
      kept(el);
    };
  });
  return (
    <>
      <button
        type="button"
        className="settings-btn"
        id="settings-btn"
        title={tr("Настройки")}
        aria-label={tr("Настройки")}
        aria-expanded={open}
        aria-controls="settings"
        onClick={() => togglePanel("settings")}
      >
        <Lines box={24} size={20}>
          <circle cx="12" cy="12" r="3.2" />
          <path d={GEAR} />
        </Lines>
      </button>
      <section className="settings" id="settings" aria-label={tr("Настройки")} hidden={!open} ref={ref}>
        <div className="st-page" data-page="list" hidden={page !== "list"}>
          <b className="st-head">{tr("Настройки")}</b>
          <div className="st-list">
            <button type="button" className="st-row" data-open="quality" onClick={() => toPage("quality")}>
              <span>{tr("Качество картинки")}</span>
              <small>{CHOICES.find((c) => c.mode === mode)?.name}</small>
              <Arrow d="m8 4.5 5.5 5.5L8 15.5" />
            </button>
            <button type="button" className="st-row" data-open="language" onClick={() => toPage("language")}>
              <span>{tr("Язык")}</span>
              <small>{LANGS.find((l) => l.id === lang)?.name}</small>
              <Arrow d="m8 4.5 5.5 5.5L8 15.5" />
            </button>
            <button type="button" className="st-row" data-open="account" onClick={toAccount}>
              <span>{member ? tr("Аккаунт") : tr("Войти в аккаунт")}</span>
              <small>{member ? fullName(member) : tr("Или создать новый")}</small>
              <Arrow d="m8 4.5 5.5 5.5L8 15.5" />
            </button>
            <button type="button" className="st-row" data-open="me" disabled={locked} onClick={toWardrobe}>
              <span>{tr("Мой персонаж")}</span>
              <small>{locked ? tr("Сначала войдите в аккаунт") : !profile ? tr("Добавить себя") : mine === "pending" ? tr("Заявка ждёт решения") : mine === "declined" ? tr("Заявка отклонена") : fullName(profile)}</small>
              <Arrow d="m8 4.5 5.5 5.5L8 15.5" />
            </button>
            {admin && (
              <button type="button" className="st-row st-switch" data-switch="free-turn" role="switch" aria-checked={free} onClick={() => setFreeTurn(!free)}>
                <span>{tr("Свободный поворот карты")}</span>
                <small>{tr("Правой кнопкой мыши или двумя пальцами")}</small>
                <i aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
        <div className="st-page" data-page="language" hidden={page !== "language"}>
          <Top title={tr("Язык")} onBack={toList} />
          <div className="st-list" role="radiogroup" aria-label={tr("Язык")}>
            {LANGS.map((l) => (
              <button type="button" key={l.id} data-lang={l.id} lang={l.id} role="radio" aria-checked={l.id === lang} onClick={() => chooseLang(l.id)}>
                <span>{l.name}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="st-page" data-page="quality" hidden={page !== "quality"}>
          <Top title={tr("Качество картинки")} onBack={toList} />
          <div className="st-list" role="radiogroup" aria-label={tr("Качество картинки")}>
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
          <p className="st-note">{low ? tr("Сейчас показана облегчённая карта.") : tr("Сейчас показана полная карта.")}</p>
        </div>
      </section>
    </>
  );
}

/** The head of a page opened from the list. */
const Top = ({ title, onBack }: { title: string; onBack(): void }) => (
  <div className="st-top">
    <button type="button" className="st-back" aria-label={tr("Назад к настройкам")} onClick={onBack}>
      <Arrow d="m12 4.5-5.5 5.5 5.5 5.5" />
    </button>
    <b className="st-head">{title}</b>
  </div>
);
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
