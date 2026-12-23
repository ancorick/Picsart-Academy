import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";

/**
 * A point of the picture on a point of the screen. At 125 % or 150 % the window is no whole number of the screen's points,
 * and the browser would stretch the canvas over it: all of it a little blurred. The canvas is made as large as its buffer
 * is; a strip thinner than a point is left at the edge. Held back by the quality's level it is stretched anyhow.
 */
export function PixelFit(): null {
  const gl = useThree((s) => s.gl),
    size = useThree((s) => s.size),
    dpr = useThree((s) => s.viewport.dpr);
  useLayoutEffect(() => {
    const canvas = gl.domElement,
      real = window.devicePixelRatio || 1,
      exact = Math.abs(dpr - real) < 1e-3;
    canvas.style.width = `${exact ? canvas.width / real : size.width}px`;
    canvas.style.height = `${exact ? canvas.height / real : size.height}px`;
  }, [gl, size, dpr]);
  return null;
}
