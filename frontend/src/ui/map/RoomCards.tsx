// The cards the rooms' plates open into: what is on in the room, what comes next, who is inside. The scene says which are
// open, how far, and where (view/cards.ts, view/store.ts `cards`); here is what they say and how large that is.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { rgbOf, type Rgb } from "../../config/types";
import { nextLessonOf } from "../../sim/lessonsNow";
import { insideOf } from "../../sim/roomStats";
import { cardSlots, type CardSlot } from "../../view/cards";
import { onFrame } from "../../view/screen";
import { sessionNow } from "../../view/session";
import { office, useOffice } from "../../view/store";
import { cardRows, type CardRow } from "../../view/texts";

/** people come and go: the card is told so often, ms */
const LOOK_MS = 200;
const PAD = 14,
  RADIUS = 14,
  TITLE_H = 22.5,
  /** under the rows, for the stripe of the lesson's time */
  FOOT = 6;
const WHITE: Rgb = [255, 255, 255],
  INK: Rgb = [27, 33, 48],
  SLATE: Rgb = [148, 163, 184];

const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
const blend = (a: Rgb, b: Rgb, t: number): Rgb => [
  Math.round(mix(a[0], b[0], t)),
  Math.round(mix(a[1], b[1], t)),
  Math.round(mix(a[2], b[2], t)),
];
const css = (c: Rgb, a = 1): string => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;

interface Said {
  name: string;
  hue: Rgb;
  rows: CardRow[];
  /** how much of the lesson has gone, 0..1; null: none on */
  done: number | null;
  /** all of it in one word: the same one, and nothing is drawn again */
  key: string;
}
/** null: the floor shown has no such room (its card is on its way out). */
function say(room: string): Said | null {
  const it = sessionNow(),
    { floor, schedule, moment, minute } = office(),
    plate = it?.floors[floor].plates.find((p) => p.key === room);
  if (!it || !plate) return null;
  const life = it.sim.floors[floor],
    lesson = life.live.get(room)?.lesson,
    { rows, done } = cardRows(plate, {
      lesson,
      next: lesson ? null : nextLessonOf(schedule, room, moment ?? new Date()),
      inside: insideOf(life, room),
      minute,
    });
  return {
    name: plate.name,
    hue: /^#[0-9a-f]{6}/i.test(plate.hue) ? rgbOf(plate.hue) : SLATE,
    rows,
    done,
    key: JSON.stringify([plate.name, plate.hue, rows, done]),
  };
}

/** px the writing is lifted by: a canvas set it a little higher in its row than a page does */
const LIFT = -1;
const LOOKS: Record<Exclude<CardRow["kind"], "rule" | "tag">, { h: number; weight: number; size: number; color: string }> = {
  plan: { h: 18.75, weight: 400, size: 12.5, color: "#7b8498" },
  group: { h: 22.4, weight: 600, size: 13.5, color: "#1b2130" },
  teacher: { h: 20, weight: 400, size: 12.5, color: "#4b5468" },
  came: { h: 20, weight: 400, size: 12.5, color: "#4b5468" },
  free: { h: 20, weight: 500, size: 12.5, color: "#4b5468" },
  next: { h: 20, weight: 400, size: 12.5, color: "#7b8498" },
  inside: { h: 21.25, weight: 500, size: 12.5, color: "#1b2130" },
};
const OUTER: CSSProperties = {
  position: "fixed",
  left: 0,
  top: 0,
  zIndex: 1,
  // (the pointer is the map's: a card growing under it would take it away from the plate, and close at once)
  pointerEvents: "none",
  overflow: "hidden",
  opacity: 0,
};
const INNER: CSSProperties = {
  position: "absolute",
  left: 0,
  top: 0,
  boxSizing: "border-box",
  width: "max-content",
  minWidth: 220,
  maxWidth: 380,
  whiteSpace: "nowrap",
  fontFamily: 'Inter, "Segoe UI", sans-serif',
};
const DOT: CSSProperties = { position: "absolute", borderRadius: "50%" };

function Row({ row, hue }: { row: CardRow; hue: Rgb }) {
  if (row.kind === "rule")
    return (
      <div style={{ height: 10, paddingTop: 5, boxSizing: "border-box" }}>
        <div style={{ height: 1, transform: "translateY(-.5px)", background: css(hue, 0.3) }} />
      </div>
    );
  if (row.kind === "tag")
    return (
      <div style={{ height: 26.25, paddingTop: 2.5, boxSizing: "border-box" }}>
        <div
          style={{
            position: "relative",
            width: "max-content",
            height: 21.25,
            padding: "0 7.5px 0 15px",
            borderRadius: 11,
            background: "#22c55e",
            color: "#fff",
            font: '600 12.5px/21.25px Inter, "Segoe UI", sans-serif',
          }}
        >
          <i style={{ ...DOT, left: 6.45, top: 8.325, width: 4.6, height: 4.6, background: "#fff" }} />
          <span style={{ position: "relative", top: LIFT }}>{row.text}</span>
        </div>
      </div>
    );
  const { h, weight, size, color } = LOOKS[row.kind];
  return (
    <div style={{ position: "relative", top: row.kind === "group" ? LIFT * 1.75 : LIFT, height: h, lineHeight: `${h}px`, fontWeight: weight, fontSize: size, color }}>
      {row.text}
    </div>
  );
}

/** The card's box between its plate's pill (e 0) and itself (1), its writing showing as it grows. */
function place(box: HTMLElement, inner: HTMLElement, s: CardSlot, e: number, hue: Rgb): void {
  const w = mix(s.pw, s.w, e),
    h = mix(s.ph, s.h, e),
    fall = mix(1.2, 4, e),
    { style } = box;
  style.transform = `translate(${mix(s.px, s.x, e)}px, ${mix(s.py, s.y, e)}px)`;
  style.width = `${w}px`;
  style.height = `${h}px`;
  style.borderRadius = `${mix(s.ph / 2, RADIUS, e)}px`;
  style.opacity = String(Math.min(1, e * 1.6));
  style.background = css(blend(hue, WHITE, mix(0.8, 0.9, e)), mix(0.8, 0.97, e));
  // (three pale layers, each a little wider and lower, as all the shadows of the map: no blur)
  style.boxShadow =
    `inset 0 0 0 1px ${css(hue, 0.55)}, 0 ${0.45 * fall}px 0 ${0.25 * fall}px rgba(8, 16, 38, .1), ` +
    `0 ${1.17 * fall}px 0 ${0.65 * fall}px rgba(8, 16, 38, .07), 0 ${1.98 * fall}px 0 ${1.1 * fall}px rgba(8, 16, 38, .05)`;
  inner.style.opacity = String(Math.max(0, (e - 0.3) / 0.7));
}

function RoomCard({ room }: { room: string }) {
  const [said, setSaid] = useState(() => say(room)),
    box = useRef<HTMLDivElement>(null),
    inner = useRef<HTMLDivElement>(null),
    size = useRef({ w: 0, h: 0 }),
    hue = said?.hue ?? SLATE;

  useLayoutEffect(() => {
    const r = inner.current?.getBoundingClientRect();
    if (r) size.current = { w: r.width, h: r.height };
  }, [said]);

  useEffect(() => {
    let looked = performance.now();
    const drawn = new Float64Array(9);
    return onFrame((now) => {
      if (now - looked > LOOK_MS) {
        looked = now;
        const next = say(room);
        if (next) setSaid((was) => (was?.key === next.key ? was : next));
      }
      const slot = cardSlots.find((s) => s.room === room);
      if (!slot || !box.current || !inner.current) return;
      const { w, h } = size.current;
      // (a slot just taken knows no size yet: the scene waits for it)
      slot.w = w;
      slot.h = h;
      const { px, py, pw, ph, x, y } = slot,
        // (its plate is not in the picture now: nothing to stand by)
        e = slot.on ? slot.e : 0;
      if (
        drawn[0] === e && drawn[1] === px && drawn[2] === py && drawn[3] === pw && drawn[4] === ph &&
        drawn[5] === x && drawn[6] === y && drawn[7] === w && drawn[8] === h
      )
        return;
      drawn[0] = e;
      drawn[1] = px;
      drawn[2] = py;
      drawn[3] = pw;
      drawn[4] = ph;
      drawn[5] = x;
      drawn[6] = y;
      drawn[7] = w;
      drawn[8] = h;
      place(box.current, inner.current, slot, e, hue);
    });
  }, [room, hue]);

  if (!said) return null;
  return (
    <div className="room-card" style={OUTER} ref={box}>
      <div className="rc-in" style={{ ...INNER, padding: `${PAD}px ${PAD}px ${PAD + (said.done === null ? 0 : FOOT)}px` }} ref={inner}>
        <div
          style={{
            position: "relative",
            height: TITLE_H,
            padding: "0 1.8px 0 15px",
            font: `700 15px/${TITLE_H}px Inter, "Segoe UI", sans-serif`,
            color: css(blend(hue, INK, 0.8)),
          }}
        >
          <i style={{ ...DOT, left: 0, top: 6.75, width: 9, height: 9, background: css(hue) }} />
          <span style={{ position: "relative", top: LIFT }}>{said.name}</span>
        </div>
        {said.rows.map((row) => (
          <Row key={row.kind} row={row} hue={hue} />
        ))}
        {said.done !== null && (
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 4, background: "rgba(34, 197, 94, .18)" }}>
            <div style={{ width: `${said.done * 100}%`, height: 4, background: "#22c55e" }} />
          </div>
        )}
      </div>
    </div>
  );
}

export function RoomCards() {
  return useOffice((s) => s.cards).map((room) => <RoomCard key={room} room={room} />);
}
