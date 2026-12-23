import { tr } from "../../config/lang";
import { useRef, useState, type RefObject } from "react";
import { fullName, nameError, tidy } from "../../config/profile";
import { goBy, removeProfile, saveProfile, showMe } from "../../view/profile";
import { office, useOffice, type OfficeState } from "../../view/store";
import { act } from "./dom";
import { begin, canRedo, canUndo, draft, forgetKept, keptNow, nameIt, put, say, step, useDraft, worn } from "./draft";
import { ICONS, Icon, IconButton } from "./Icon";
import { Mine } from "./Mine";
import { Names } from "./Names";
import { Stage } from "./Stage";
import { Worn } from "./Worn";

/** How things stand with the admin. */
const STATE: Readonly<Partial<Record<NonNullable<OfficeState["mine"]>, string>>> = {
  pending: tr("Заявка отправлена. Персонаж появится на карте, когда администратор её одобрит."),
  declined: tr("Администратор отклонил заявку. Измените персонажа и отправьте её снова."),
  removed: tr("Администратор удалил вашего персонажа. Можно создать нового."),
};

/** The left of the panel: the robot, whose it is, its colours or its names, Save. */
export function Side({ save, leave }: { save: RefObject<HTMLButtonElement | null>; leave(): void }) {
  const undo = useRef<HTMLButtonElement>(null),
    redo = useRef<HTMLButtonElement>(null),
    first = useRef<HTMLInputElement>(null),
    last = useRef<HTMLInputElement>(null),
    who = useRef<HTMLButtonElement>(null),
    back = useDraft(canUndo),
    ahead = useDraft(canRedo),
    bare = useDraft((s) => worn(s).length === 0),
    naming = useDraft((s) => s.naming),
    kept = useDraft((s) => s.kept),
    named = useDraft((s) => s.kept ?? s.named),
    mine = useOffice((s) => s.mine),
    asks = useOffice((s) => s.approval === true && (!kept || (s.mine !== "approved" && s.mine !== "pending")));
  /** what went wrong with the service; busy: it is being asked */
  const [failed, setFailed] = useState(""),
    busy = useRef(false);
  async function send(work: () => Promise<void>): Promise<void> {
    if (busy.current) return; // (pressed twice)
    busy.current = true;
    act(() => setFailed(""));
    try {
      await work();
    } catch (e) {
      act(() => setFailed(e instanceof Error ? e.message : String(e)));
    } finally {
      busy.current = false;
    }
  }

  const go = (d: -1 | 1): void => {
    act(() => step(d));
    // (no further that way: the button is off, and the focus goes to the other one, not lost to the map under the panel)
    if (undo.current?.disabled && !redo.current?.disabled) redo.current?.focus();
    else if (redo.current?.disabled && !undo.current?.disabled) undo.current?.focus();
  };
  const strip = (): void => {
    act(() => put([])); // (a step as any other: the step back puts it all on again)
    undo.current?.focus();
  };
  const ask = (on: boolean): void => {
    act(() => nameIt(on));
    if (on) first.current?.focus();
  };
  const keep = (): void => {
    if (!first.current || !last.current) return;
    if (!draft().naming && !draft().kept && !draft().named) return ask(true);
    const a = nameError(first.current.value, "first"),
      b = nameError(last.current.value, "last");
    act(() => say({ first: a, last: b }));
    if (a || b) return (a ? first : last).current?.focus();
    const p = { first: tidy(first.current.value), last: tidy(last.current.value), wear: worn(draft()) },
      { round } = draft();
    void send(async () => {
      const { mine } = await saveProfile(p);
      // (shut while the service was asked: it stays shut)
      if (draft().round !== round || !office().wardrobe) return;
      if (mine === null || mine === "approved") {
        leave();
        showMe();
        return;
      }
      // (not on the map yet: the panel stays, and says why)
      act(() => keptNow(p, office().others));
      save.current?.focus();
    });
  };
  const show = (): void => {
    leave();
    showMe();
  };
  /** Another of one's own is gone by, and is on the robot. */
  const change = (id: string): void => {
    act(() => {
      goBy(id);
      setFailed("");
      begin(office().profile, office().others);
    });
    who.current?.focus();
  };
  /** One more: a bare robot, its name to be written. */
  const more = (): void => {
    act(() => {
      setFailed("");
      begin(null, office().others, office().profile);
    });
    if (first.current) first.current.value = "";
    if (last.current) last.current.value = "";
    ask(true);
  };
  const away = (): void => {
    void send(async () => {
      await removeProfile(); // (the draft stays: taken away by mistake, they are one Save from being back)
      act(forgetKept);
      first.current?.focus();
    });
  };
  return (
    <div className={naming ? "wd-side naming" : "wd-side"}>
      <header className="wd-head">
        <h2 id="wd-title">{tr("Мой персонаж")}</h2>
        <div className="wd-steps">
          <IconButton name={tr("Снять всё")} d={ICONS.strip} className="wd-strip" disabled={bare} onClick={strip} />
          <IconButton name={tr("Отменить")} d={ICONS.undo} ref={undo} disabled={!back} onClick={() => go(-1)} />
          <IconButton name={tr("Вернуть")} d={ICONS.redo} ref={redo} disabled={!ahead} onClick={() => go(1)} />
        </div>
      </header>
      <Stage />
      <Mine onChange={change} onMore={more}>
        <button
          type="button"
          className="wd-quiet wd-who"
          ref={who}
          aria-expanded={naming}
          aria-controls="wd-form"
          hidden={!named}
          onClick={() => ask(!naming)}
        >
          <span>{named && fullName(named)}</span>
          <Icon d={ICONS.pencil} size={16} />
        </button>
      </Mine>
      <div className="wd-foot">
        <Worn />
        <Names first={first} last={last} onSave={keep} onShow={show} onDelete={away} />
      </div>
      <p className={failed ? "wd-state wd-bad" : "wd-state"} role="status">
        {failed || (mine && (kept || mine === "removed") && STATE[mine])}
      </p>
      <div className="wd-send">
        <button
          type="button"
          className="wd-quiet wd-back"
          onClick={() => {
            ask(false);
            save.current?.focus();
          }}
        >
          {tr("Назад")}
        </button>
        <button type="submit" form="wd-form" className="wd-save" ref={save}>
          {asks ? tr("Отправить заявку") : tr("Сохранить")}
        </button>
      </div>
    </div>
  );
}
