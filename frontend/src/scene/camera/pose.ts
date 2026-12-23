// The three.js camera put where the old map's camera stands (03-camera-input.md 2.2): the same pixels, to 1e-10 of one.
import type { OrthographicCamera, Vector3 } from "three";
import type { FloorNo, Vec2 } from "../../config/types";
import { FLOOR2_AT, HEIGHT_SCALE } from "../../office/storeys";
import { AZIMUTH0, ELEVATION, groundAt, WORLD_ZOOM, type Turn } from "../../view/camera/projection";
import type { Cam } from "../../view/camera/rules";
import { floorHeight } from "../../view/storeys";

/** how far off it stands: all is within 90 of what it looks at, both floors apart too */
const DISTANCE = 200;
export const NEAR = 1;
export const FAR = 400;

const at: Vec2 = [0, 0];
/** t: on cam.a, round the shown floor's centre. gap: tiles between the floors over a storey. target: what it looks at. */
export function applyPose(
  cam: Cam,
  t: Turn,
  W: number,
  H: number,
  shown: FloorNo,
  gap: number,
  three: OrthographicCamera,
  target: Vector3,
): void {
  const zoom = cam.z * WORLD_ZOOM;
  if (three.zoom !== zoom || three.right !== W / 2 || three.top !== H / 2 || three.near !== NEAR || three.far !== FAR) {
    three.zoom = zoom;
    three.right = W / 2;
    three.left = -three.right;
    three.top = H / 2;
    three.bottom = -three.top;
    three.near = NEAR;
    three.far = FAR;
    three.updateProjectionMatrix();
  }
  groundAt(t, cam.x, cam.y, 0, at);
  const upper = shown === 2;
  target.set(
    at[0] + (upper ? FLOOR2_AT[0] : 0),
    floorHeight(shown, gap) * HEIGHT_SCALE,
    at[1] + (upper ? FLOOR2_AT[1] : 0),
  );
  const az = AZIMUTH0 + cam.a,
    flat = DISTANCE * Math.cos(ELEVATION);
  three.position.set(
    target.x + flat * Math.sin(az),
    target.y + DISTANCE * Math.sin(ELEVATION),
    target.z + flat * Math.cos(az),
  );
  three.rotation.set(-ELEVATION, az, 0, "YXZ");
  three.updateMatrixWorld();
}
