// The first visit on a computer: a card says how the map is handled, once. Shut, or away by itself, it is kept as seen in
// this browser. ?hello shows it again whether seen or not.
import { tr } from "../config/lang";
import { useState } from "react";
import { FEATURES } from "../config/features";
import { office, useOffice, type OfficeState } from "../view/store";
import { CornerCard } from "./shell/CornerCard";
import { helloWanted, keepSeen, seen } from "./shell/hello";

const STAY_MS = 25_000,
  /** after the word to a newcomer (ui/account/invite.ts), or its moment gone by */
  AFTER_MS = 800,
  ASKED_MS = 300;

const ROWS: readonly (readonly [keys: readonly string[], what: string])[] = [
  [[tr("Мышь")], tr("тяни, чтобы двигать карту")],
  [[tr("Колесо")], tr("приблизить и отдалить")],
  [["Q", "E"], tr("повернуть здание")],
  [["1", "2"], tr("этаж")],
  [["3"], tr("оба этажа сразу")],
  [["F"], tr("весь этаж")],
  [["Ctrl", "K"], tr("поиск")],
];
/** one card at a time over the map */
const taken = (s: OfficeState): boolean => s.panel === "time" || s.panel === "logs" || s.panel === "admin";

export function Hello() {
  const up = useOffice((s) => s.boot !== "on" && s.nogl === null && s.greeted);
  return up ? <Card /> : null;
}
/** Made once the loading card goes and the newcomer was spoken to: the window and the address are asked then, once. */
function Card() {
  const [asked] = useState(() => new URLSearchParams(location.search)),
    [here, setHere] = useState(
      () =>
        !taken(office()) &&
        helloWanted({
          asked,
          on: FEATURES.hello,
          seen: seen(),
          mouse: matchMedia("(hover: hover) and (pointer: fine)").matches,
          width: innerWidth,
        }),
    ),
    leave = useOffice(taken);
  if (!here) return null;
  return (
    <CornerCard
      title={tr("Как управлять картой")}
      ok={tr("Понятно")}
      after={asked.has("hello") ? ASKED_MS : AFTER_MS}
      stay={STAY_MS}
      leave={leave}
      onShut={keepSeen}
      onGone={() => setHere(false)}
    >
      <ul>
        {ROWS.map(([keys, what]) => (
          <li key={what}>
            <span className="hl-keys">
              {keys.map((k) => (
                <kbd key={k}>{k}</kbd>
              ))}
            </span>
            <span>{what}</span>
          </li>
        ))}
      </ul>
      <p className="hl-foot">{tr("Наведи на человечка — узнаешь, кто это. Кнопка «Сейчас» покажет уроки в любой день и час.")}</p>
    </CornerCard>
  );
}
