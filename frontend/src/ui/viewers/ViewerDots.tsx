// The layer of the others' dots: over the map, under everything else. DOM and not WebGL: there are none nearly always,
// sixty at most, and their look is the stylesheet's.
import { useEffect, useRef } from "react";
import type { Vec2 } from "../../config/types";
import { isCalm } from "../../view/calm";
import { onFrame, project, screen } from "../../view/screen";
import { office } from "../../view/store";
import { DotLayer, dotElement, dotSource, type DotFrame } from "./dotLayer";

export function ViewerDots() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const layer = new DotLayer((id) => dotElement(el, id)),
      frame: DotFrame = {
        now: 0,
        shown: false,
        calm: false,
        version: 0,
        project: (i: number, j: number, out: Vec2) => project(i, j, 0, screen.floor, out),
      };
    const off = onFrame(() => {
      const from = dotSource();
      if (!from || (!from.dots.size && !layer.size)) return;
      const { eye, n } = office().viewers;
      frame.now = performance.now();
      frame.shown = eye && n !== null && !screen.both && screen.floor === from.floor;
      frame.calm = isCalm();
      frame.version = screen.version;
      layer.frame(from.dots, frame);
    });
    return () => {
      off();
      layer.clear();
    };
  }, []);
  return <div className="viewer-dots" aria-hidden="true" ref={ref} />;
}
