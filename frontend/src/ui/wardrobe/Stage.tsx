import { tr } from "../../config/lang";
import { useEffect, useLayoutEffect, useRef, type PointerEvent } from "react";
import { ROBOT_SIDES } from "../../config/robotFrames";
import { act } from "./dom";
import { draft, nameOf, turn, useDraft, worn } from "./draft";
import { drawRobot, dropRobot } from "./drawRobot";
import { ICONS, IconButton } from "./Icon";

/** the hand turns it too: a side for so many px of the way */
const SIDE_PX = 48;
/** its feet over the canvas's edge */
const FOOT = 26;

function show(c: HTMLCanvasElement): void {
  const s = draft(),
    { width, height } = c.getBoundingClientRect();
  drawRobot(c, { side: ROBOT_SIDES[s.side] ?? "front", wear: worn(s), w: width, h: height, foot: FOOT, close: null }, true);
}

/** The robot, large, as it would be; turned round by the hand or by its buttons. */
export function Stage() {
  const canvas = useRef<HTMLCanvasElement>(null),
    held = useRef<number | null>(null),
    wear = useDraft(worn),
    side = useDraft((s) => s.side),
    round = useDraft((s) => s.round);
  useLayoutEffect(() => {
    if (canvas.current) show(canvas.current);
  }, [wear, side, round]);
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    // (whatever makes its place larger or smaller: the window, a name's error on two lines)
    const eye = new ResizeObserver(() => show(c));
    eye.observe(c);
    return () => {
      eye.disconnect();
      dropRobot(c);
    };
  }, []);
  const down = (e: PointerEvent<HTMLCanvasElement>): void => {
      if (e.button) return;
      held.current = e.clientX;
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    move = (e: PointerEvent): void => {
      if (held.current === null) return;
      const d = Math.trunc((e.clientX - held.current) / SIDE_PX);
      if (!d) return;
      held.current += d * SIDE_PX;
      act(() => turn(d));
    },
    end = (): void => {
      held.current = null;
    };
  return (
    <div className="wd-stage">
      <canvas
        ref={canvas}
        className="wd-look"
        role="img"
        aria-label={tr("Ваш робот: {0}", nameOf(wear))}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      />
      <div className="wd-turn">
        <IconButton name={tr("Повернуть влево")} d={ICONS.turnLeft} onClick={() => act(() => turn(-1))} />
        <IconButton name={tr("Повернуть вправо")} d={ICONS.turnRight} onClick={() => act(() => turn(1))} />
      </div>
    </div>
  );
}
