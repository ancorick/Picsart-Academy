// The second scene: plates, names, bubbles, dimming, the editor's marks. Drawn straight to the canvas over the finished
// picture, at every level: neither the glow nor the hour's tint may touch them.
import { Camera, Scene, type WebGLRenderer } from "three";

/** renderOrder in it: 0 what the dimming spares, 1 its holes, 2 the dimming, 3 the room's line, 4 a way, 5 labels, 6 the editor's marks */
export const overlay = new Scene();
overlay.name = "overlay";
/** Looks straight on: the overlay's shaders write the screen's own coordinates (-1..1) themselves, and raw sRGB numbers. */
export const overlayCamera = new Camera();

/** One more scene over what the canvas has. */
export function drawOver(gl: WebGLRenderer, scene: Scene): void {
  const auto = gl.autoClear;
  gl.autoClear = false;
  gl.setRenderTarget(null);
  gl.render(scene, overlayCamera);
  gl.autoClear = auto;
}
export function renderOverlay(gl: WebGLRenderer): void {
  gl.setRenderTarget(null);
  // (the depth is used anew: the dimming's holes are cut with it)
  gl.clearDepth();
  drawOver(gl, overlay);
}
