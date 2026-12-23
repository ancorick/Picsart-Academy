// The hand and the keyboard put on the map: listeners on the canvas' wrapper (#map), nothing drawn. No thing of the scene
// has an onClick or onPointer of its own: fiber then casts no rays.
import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { attachInput } from "./acts";

export function MapInput(): null {
  const canvas = useThree((s) => s.gl.domElement);
  useEffect(() => attachInput(canvas.closest<HTMLElement>("#map") ?? canvas), [canvas]);
  return null;
}
