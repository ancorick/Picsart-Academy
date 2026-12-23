// The graphics context lost: the browser may give it back, and three.js then makes its own things anew; those made once
// by hand (the shadow map, the pass's buffers, the frame left, the timer) are told by onRestore.
import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { office, setOffice } from "../view/store";

/** ms: how long it is waited for before ui/NoWebGl says so */
const LOST_WAIT = 5000;

export function ContextWatch({ onRestore }: { onRestore: () => void }): null {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const canvas = gl.domElement;
    let waiting: ReturnType<typeof setTimeout> | undefined;
    // (a phone takes it from a page put away and gives it back once that is seen again: the wait is counted from then)
    const wait = (): void => {
      clearTimeout(waiting);
      waiting = setTimeout(() => (document.hidden ? wait() : setOffice({ nogl: "lost" })), LOST_WAIT);
    };
    const back = (): void => {
      clearTimeout(waiting);
      waiting = undefined;
      if (office().nogl === "lost") setOffice({ nogl: null });
      onRestore();
    };
    const seen = (): void => {
      if (!document.hidden && waiting !== undefined) wait();
    };
    canvas.addEventListener("webglcontextlost", wait);
    canvas.addEventListener("webglcontextrestored", back);
    document.addEventListener("visibilitychange", seen);
    return () => {
      clearTimeout(waiting);
      canvas.removeEventListener("webglcontextlost", wait);
      canvas.removeEventListener("webglcontextrestored", back);
      document.removeEventListener("visibilitychange", seen);
    };
  }, [gl, onRestore]);
  return null;
}
