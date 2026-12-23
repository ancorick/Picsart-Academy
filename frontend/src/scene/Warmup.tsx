// Under the loading card: the programs of both floors built, and one frame with both of them drawn, so that their
// buffers are on the graphics card. Without it the first change of floors would stand for a tenth of a second and more.
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { counted } from "../view/loading";
import { office } from "../view/store";
import { syncMode } from "./mapCommands";
import { applyMode } from "./place";

export function Warmup(): null {
  const gl = useThree((s) => s.gl),
    scene = useThree((s) => s.scene),
    camera = useThree((s) => s.camera),
    /** what the next frame is for; called before it */
    next = useRef<(() => void) | null>(null);

  useEffect(() => {
    let over = false;
    applyMode("both", office().floor); // (three passes by what is not seen)
    const compiled = gl.compileAsync(scene, camera);
    syncMode();
    void counted(
      compiled.then(
        () =>
          new Promise<void>((done) => {
            // (the card has gone already, or all this is taken down: nothing to hide it under)
            if (over || office().boot !== "on") return done();
            next.current = () => {
              applyMode("both", office().floor);
              next.current = () => {
                syncMode();
                next.current = null;
                done();
              };
            };
          }),
      ),
    ).catch(() => {}); // (said by three itself)
    return () => {
      over = true;
      next.current = null;
      syncMode();
    };
  }, [gl, scene, camera]);

  useFrame(() => next.current?.(), -150);
  return null;
}
