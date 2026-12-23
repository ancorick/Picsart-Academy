import { memo, useEffect, useMemo, useRef } from "react";
import type { RobotSide } from "../../config/robotFrames";
import type { Thing } from "../../config/wear";
import { act, whenSeen } from "./dom";
import { colorOf, isOn, put, same, toggle, useDraft, worn, type Wear } from "./draft";
import { drawRobot, dropRobot } from "./drawRobot";
import { CLOSE, WHOLE, type Close } from "./shot";

interface Props {
  name: string;
  /** the thing's id; a whole look has none */
  thing?: string;
  side: RobotSide;
  wear: Wear;
  close: Close;
  on: boolean;
  press(): void;
}
/** What is to put on, on the robot itself. Drawn, and its pictures asked for, once it is scrolled to, or nearly. */
function Tile({ name, thing, side, wear, close, on, press }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null),
    seen = useRef(false),
    round = useDraft((s) => s.round);
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const draw = (): void => {
      seen.current = true;
      drawRobot(c, { side, wear, w: c.clientWidth, h: c.clientHeight, foot: 0, close });
    };
    if (seen.current) draw();
    else return whenSeen(c, draw);
  }, [side, wear, close, round]);
  useEffect(() => {
    const c = canvas.current;
    return () => {
      if (c) dropRobot(c);
    };
  }, []);
  return (
    <button type="button" className={thing ? "wd-tile wd-near" : "wd-tile"} data-thing={thing} aria-pressed={on} onClick={() => act(press)}>
      <span className="wd-pic">
        <canvas ref={canvas} aria-hidden="true" />
      </span>
      <span className="wd-name">{name}</span>
    </button>
  );
}
export const LookTile = memo(function LookTile({ name, wear }: { name: string; wear: Wear }) {
  const on = useDraft((s) => same(worn(s), wear));
  return <Tile name={name} side="front" wear={wear} close={WHOLE} on={on} press={() => put(wear)} />;
});
export const ThingTile = memo(function ThingTile({ t }: { t: Thing }) {
  const on = useDraft((s) => isOn(s, t.id)),
    color = useDraft((s) => colorOf(s, t)),
    wear = useMemo(() => [`${t.id}:${color}`], [t, color]);
  return <Tile name={t.name} thing={t.id} side={t.seen ?? "front"} wear={wear} close={CLOSE[t.on]} on={on} press={() => toggle(t.id)} />;
});
