import { tr } from "../../config/lang";
import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { COLORS, partsOf, shadeOf } from "../../config/wear";
import { act, inSight } from "./dom";
import { paint, showColors, useDraft, worn } from "./draft";

type Dot = CSSProperties & { "--dot": string };

/** What is on, by name, and the five colours of one of them. */
export function Worn() {
  const wear = useDraft(worn),
    painted = useDraft((s) => s.painted),
    round = useDraft((s) => s.round),
    chips = useRef<HTMLDivElement>(null),
    on = wear.flatMap((w) => partsOf(w) ?? []),
    now = on.find((p) => p.id === painted);
  useLayoutEffect(() => {
    const row = chips.current,
      chip = row?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (row && chip) inSight(row, chip);
  }, [wear, painted, round]);
  return (
    <div className="wd-paint">
      <div className="wd-chips" role="group" aria-label={tr("Что надето")} ref={chips}>
        {on.map(({ t }) => (
          <button key={t.id} type="button" className="wd-chip" data-of={t.id} aria-pressed={t.id === painted} onClick={() => act(() => showColors(t.id))}>
            {t.name}
          </button>
        ))}
      </div>
      <div className="wd-dots on" role="group" aria-label={now ? tr("Цвет: {0}", now.t.name) : tr("Цвет")}>
        {now?.t.colors.map((color) => {
          const [name] = COLORS[color],
            style: Dot = { "--dot": shadeOf(now.t, color).split("*")[0] ?? "" };
          return (
            <button
              key={`${now.id}:${color}`}
              type="button"
              className="wd-dot"
              aria-label={name}
              title={name}
              data-color={color}
              aria-pressed={color === now.color}
              style={style}
              onClick={() => act(() => paint(color))}
            />
          );
        })}
      </div>
    </div>
  );
}
