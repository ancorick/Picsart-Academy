import { useEffect, useRef } from "react";
import { asWorn } from "../../config/wear";
import { drawRobot, dropRobot } from "../wardrobe/drawRobot";

/** Whom one may be, the middle one nearest. Of few things between them: each one's pictures are to be loaded. */
const WHO = [["jeans:black", "tee:yellow", "headphones:white"], ["jeans:blue", "hoodie:violet"], ["jeans:blue", "hoodie:red", "cap:red"]].map(asWorn);

export function Three() {
  return (
    <div className="dr-three" aria-hidden="true">
      {WHO.map((wear) => (
        <One key={wear.join()} wear={wear} />
      ))}
    </div>
  );
}
function One({ wear }: { wear: readonly string[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    // (the window opens after this: till then the canvas has no size)
    const eye = new ResizeObserver(() => drawRobot(c, { side: "front", wear, w: c.clientWidth, h: c.clientHeight, foot: 10, close: null }));
    eye.observe(c);
    return () => {
      eye.disconnect();
      dropRobot(c);
    };
  }, [wear]);
  return <canvas ref={canvas} />;
}
