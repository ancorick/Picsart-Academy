// The logs' third page: what people did since the page was opened, the newest first.
import { memo, useSyncExternalStore } from "react";
import { lifeLog, type LogEntry } from "../../view/lifeLog";
import { useOffice } from "../../view/store";
import { clockText, EXITS, whyText } from "./logText";

/** so many rows at most: more are counted, not shown */
const SHOWN = 250;

function What({ e }: { e: LogEntry }) {
  if (e.type === "in")
    return (
      <>
        <span className="lg-in"> вошёл в здание</span>
        {` через ${EXITS[e.floor]}`}
      </>
    );
  if (e.type === "out")
    return (
      <>
        <span className="lg-off"> вышел из здания</span>
        {` через ${EXITS[e.floor]}`}
        {e.from && <small>{` · из ${e.from}`}</small>}
        <small> · отсутствует на уроке</small>
      </>
    );
  const why = whyText(e.why);
  return (
    <>
      {" "}
      <span>{e.from || "?"}</span>
      <span className="arr"> → </span>
      <span>{e.to}</span>
      {why && <small>{why}</small>}
    </>
  );
}
const FeedRow = memo(function FeedRow({ e }: { e: LogEntry }) {
  return (
    <li>
      <time>{clockText(e.at)}</time>
      <span className="lg-fl">{`${e.floor} эт`}</span> <b className={e.who.kind}>{e.who.name}</b>
      {e.who.role && <small>{` (${e.who.role})`}</small>}
      <What e={e} />
    </li>
  );
});

interface FeedTabProps {
  onlyFloor: boolean;
  onOnlyFloor(on: boolean): void;
}
export function FeedTab({ onlyFloor, onOnlyFloor }: FeedTabProps) {
  const all = useSyncExternalStore(lifeLog.subscribe, lifeLog.items),
    floor = useOffice((s) => s.floor),
    list = onlyFloor ? all.filter((e) => e.floor === floor) : all;
  return (
    <>
      <div className="lg-row">
        <span className="lg-note">{`Последние ${list.length} (с открытия страницы).`}</span>
        <label className="lg-check">
          <input type="checkbox" checked={onlyFloor} onChange={(e) => onOnlyFloor(e.target.checked)} />
          {" только этот этаж"}
        </label>
      </div>
      {list.length > 0 ? (
        <ol className="lg-feed">
          {list.slice(0, SHOWN).map((e) => (
            <FeedRow key={e.seq} e={e} />
          ))}
        </ol>
      ) : (
        <p className="lg-note">
          Пока никто не переходил между комнатами. Человечки начнут ходить через несколько секунд.
        </p>
      )}
    </>
  );
}
