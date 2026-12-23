// The frames' counter (?perf in the address): a small plate at the top. It counts the browser's own frames, whoever draws
// them, and says what the map's meter found (view/frameStats.ts).
import { useEffect, useRef, useState } from "react";
import { frameStats } from "../view/frameStats";
import { isAuto } from "../view/quality";
import { office } from "../view/store";
import { perfText } from "./shell/perf";

const LAST_MS = 1000,
  AGAIN_MS = 250;

export function Perf() {
  const [asked] = useState(() => new URLSearchParams(location.search).has("perf"));
  return asked ? <Plate /> : null;
}
function Plate() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let at: number[] = [],
      gaps: number[] = [],
      last = 0,
      shown = 0,
      frame = requestAnimationFrame(look);
    function look(now: number): void {
      frame = requestAnimationFrame(look);
      if (last) {
        at.push(now);
        gaps.push(now - last);
      }
      last = now;
      while (now - (at[0] ?? now) > LAST_MS) {
        at.shift();
        gaps.shift();
      }
      const [first] = at,
        [gap] = gaps;
      if (!el || now - shown < AGAIN_MS || gaps.length < 2 || first === undefined || gap === undefined) return;
      shown = now;
      const map = document.querySelector<HTMLCanvasElement>("#map canvas");
      el.textContent = perfText({
        gaps,
        span: now - first + gap,
        level: office().quality,
        auto: isAuto(),
        width: map?.width ?? 0,
        height: map?.height ?? 0,
        dpr: devicePixelRatio,
        cpu: frameStats.cpuMs,
        gpu: frameStats.gpuMs,
      });
    }
    // (the page hidden: the browser stops the frames; the count starts anew when it is back)
    const anew = (): void => {
      last = 0;
      at = [];
      gaps = [];
    };
    document.addEventListener("visibilitychange", anew);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", anew);
    };
  }, []);
  return <div className="perf" aria-hidden="true" ref={ref} />;
}
