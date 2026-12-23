import { tr } from "../../config/lang";
import type { CSSProperties, RefObject } from "react";
import { kindOf, place, roomTypeText, slotHint, slotText, type Board, type Slot } from "./board";

const LANE = 50; // px, a lesson's 46 and the gap under it

interface Props {
  readonly board: Board | null;
  /** the minute of the day; null: another day than today is shown */
  readonly now: number | null;
  readonly wrap: RefObject<HTMLDivElement | null>;
}
/** The day: rooms down, hours across, a line at the present minute. */
export function DayBoard({ board, now, wrap }: Props) {
  return (
    <div className="board-wrap" ref={wrap}>
      <div className="board" id="board" style={board ? ({ "--cols": board.h1 - board.h0 } as CSSProperties) : undefined}>
        {board ? <Rows board={board} now={now} /> : <p className="empty">{tr("В этот день занятий нет.")}</p>}
      </div>
    </div>
  );
}

function Rows({ board, now }: { board: Board; now: number | null }) {
  const { h0, h1, rows } = board;
  return (
    <>
      <div className="hours">
        <div />
        <div className="scale">
          {Array.from({ length: h1 - h0 + 1 }, (_, k) => {
            // (the first hour's label starts at its line, the last one ends at it: neither sticks out of the board)
            const shift = k === 0 ? 0 : k === h1 - h0 ? -100 : -50;
            return (
              <span key={k} style={{ left: `${place(board, (h0 + k) * 60)}%`, transform: `translateX(${shift}%)` }}>
                {`${h0 + k}:00`}
              </span>
            );
          })}
        </div>
      </div>
      {rows.map(({ room, slots, lanes }) => (
        <div className="row" key={room.name} style={{ minHeight: 8 + lanes * LANE }}>
          <div className="room">
            <b>{room.name}</b>
            <small>{roomTypeText(room.type)}</small>
          </div>
          <div className="lane">
            {slots.map((slot, k) => (
              <Lesson key={k} board={board} slot={slot} now={now} />
            ))}
          </div>
        </div>
      ))}
      {now !== null && now >= h0 * 60 && now <= h1 * 60 && (
        <div
          className="nowline"
          style={{ left: `calc(var(--room-w) + (100% - var(--room-w)) * ${place(board, now) / 100})` }}
        />
      )}
    </>
  );
}

function Lesson({ board, slot, now }: { board: Board; slot: Slot; now: number | null }) {
  const from = place(board, slot.from),
    state = now === null || now < slot.from ? "" : now >= slot.to ? " past" : " live";
  const style = {
    "--c": kindOf(slot.kind).colour,
    left: `${from}%`,
    width: `calc(${place(board, slot.to) - from}% - 3px)`,
    top: 4 + slot.lane * LANE,
    height: 46,
  } as CSSProperties;
  return (
    <div className={`slot${state}`} style={style} title={slotHint(slot)}>
      <b>{slot.group}</b>
      <span>{slotText(slot)}</span>
    </div>
  );
}
