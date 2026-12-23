// "Смотрят: N", beside the settings' button (on a phone in the other corner, the eye and the number only). It is the eye:
// pressed, the others' dots are hidden here and this page's own point is no longer sent; the count stays. The questions
// to the service and the choice kept in this browser: app/live.ts, which follows `viewers.eye`.
import { tr } from "../../config/lang";
import { setOffice, useOffice } from "../../view/store";

const flipEye = (): void => setOffice((s) => ({ viewers: { ...s.viewers, eye: !s.viewers.eye } }));

export function ViewersPill() {
  const n = useOffice((s) => s.viewers.n),
    eye = useOffice((s) => s.viewers.eye),
    who = tr("Карту сейчас смотрят: {0}", n ?? 1);
  return (
    <button
      type="button"
      className="viewers"
      hidden={n === null}
      aria-pressed={eye}
      aria-label={tr("{0}. Показывать зрителей и себя", who)}
      title={
        eye
          ? tr("{0}. Точки на карте: другие зрители, без имён. Нажмите, чтобы скрыть их и не показывать себя", who)
          : tr("{0}. Вы скрыты и не видите других. Нажмите, чтобы вернуть точки", who)
      }
      onClick={flipEye}
    >
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path className="vw-lid" d="M2 10s3-5.5 8-5.5S18 10 18 10s-3 5.5-8 5.5S2 10 2 10Z" />
        <circle className="vw-iris" cx="10" cy="10" r="2.4" />
        <path className="vw-off" d="M4 3.5l12 13" />
      </svg>
      <span className="vw-word">{`${tr("Смотрят:")} `}</span>
      <b className="vw-n">{n ?? 1}</b>
    </button>
  );
}
