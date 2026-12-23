import { useEffect, useRef } from "react";
import { FRAMES, frameNamed, type RobotSide } from "../../../config/robotFrames";
import { robotPicture } from "../../../view/robots/picture";

interface Props {
  readonly side?: RobotSide;
  readonly wear: readonly string[];
  /** CSS px */
  readonly w: number;
  readonly h: number;
  readonly label: string;
}
/** ms till a picture that is not here is asked for again */
const AGAIN = 120,
  /** room over the head for a hat, of the robot's height */
  HAT = 1.16;

/** A robot with what it has on. Drawn, and its pictures asked for, once it is on the screen. */
export function Robot({ side = "front", wear, w, h, label }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null),
    /** seen once: a change is drawn at once */
    seen = useRef(false),
    worn = wear.join();
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const draw = (): void => {
      seen.current = true;
      if (!paint(c, side, worn ? worn.split(",") : [], w, h)) timer = setTimeout(draw, AGAIN);
    };
    const eye = new IntersectionObserver(([e]) => {
      if (!e?.isIntersecting) return;
      eye.disconnect();
      draw();
    });
    if (seen.current) draw();
    else eye.observe(c);
    return () => {
      eye.disconnect();
      clearTimeout(timer);
    };
  }, [side, worn, w, h]);
  return <canvas ref={canvas} className="robot" role="img" aria-label={label} style={{ width: w, height: h }} />;
}

/** false: a picture, or a sharper one, is on its way */
function paint(c: HTMLCanvasElement, side: RobotSide, wear: readonly string[], w: number, h: number): boolean {
  const name = `master3d-${side}-stand`,
    frame = FRAMES[frameNamed(name)],
    g = c.getContext("2d");
  if (!frame || !g) return true;
  const k = Math.min(3, devicePixelRatio || 1),
    s = (h * k) / (frame.h * HAT),
    pic = robotPicture(name, wear, frame.h * s);
  if (!pic) return false;
  c.width = Math.round(w * k);
  c.height = Math.round(h * k);
  g.imageSmoothingQuality = "high";
  g.drawImage(pic.canvas, c.width / 2 - pic.anchor[0] * s, c.height - (frame.h - frame.ay) * s - pic.anchor[1] * s, pic.w * s, pic.h * s);
  return !pic.rough;
}
