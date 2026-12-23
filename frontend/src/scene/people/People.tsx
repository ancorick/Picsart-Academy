// Everybody of both floors, their blots; the followed one's ring and way are focus' (docs/port/04-people.md).
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { OrthographicCamera } from "three";
import { counted } from "../../view/loading";
import { sessionNow } from "../../view/session";
import { office, useOffice } from "../../view/store";
import { Crowd } from "./crowd";

/** the other floor's clothes are asked for so long after the first picture, ms */
const AHEAD_AFTER = 6000;
const onPhone = (): boolean => matchMedia("(pointer: coarse)").matches;

/** The crowd on the screen now; null: no map. For picking, the names and the site's checks. */
export const crowdNow = (): Crowd | null => current;
let current: Crowd | null = null;

/** Another quality needs other textures: the crowd there is stays on the screen until the new one is dressed. */
interface Kept {
  crowd: Crowd;
  low: boolean;
  come: boolean;
}

export function People(): React.JSX.Element {
  const low = useOffice((s) => s.quality === "low"),
    scene = useThree((s) => s.scene),
    gl = useThree((s) => s.gl),
    all = useRef<Kept[]>([]),
    ahead = useRef(false);

  useLayoutEffect(() => {
    const list = all.current;
    if (list.at(-1)?.low === low) return;
    const phone = onPhone(),
      crowd = new Crowd({ finest: low ? 1 : 0, cells: low ? 0 : phone ? 24 : 64, pages: phone ? 18 : 24 }),
      kept: Kept = { crowd, low, come: false },
      session = sessionNow();
    // (a third one: the second was never seen)
    if (list.length > 1) list.pop()!.crowd.dispose();
    list.push(kept);
    if (session) {
      const come = crowd.come(session, office().floor).then(() => void (kept.come = true));
      if (list.length === 1) void counted(come);
    }
    scene.add(crowd.group);
    current ??= crowd;
  }, [low, scene]);

  useEffect(() => {
    const list = all.current,
      canvas = gl.domElement,
      again = (): void => list.forEach(({ crowd }) => crowd.restored()),
      later = onPhone() ? 0 : window.setTimeout(() => {
        ahead.current = true;
        list.forEach(({ crowd }) => crowd.outfits.askAhead());
      }, AHEAD_AFTER);
    canvas.addEventListener("webglcontextrestored", again);
    return () => {
      canvas.removeEventListener("webglcontextrestored", again);
      clearTimeout(later);
      for (const { crowd } of list.splice(0)) crowd.dispose();
      current = null;
    };
  }, [gl]);

  useFrame(({ camera }) => {
    const session = sessionNow(),
      list = all.current;
    if (!session || !list.length) return;
    const { floor, boot } = office(),
      eye = camera as OrthographicCamera,
      next = list[1];
    const more = list.at(-1)!.crowd.upload(gl, boot === "on");
    if (next) {
      next.crowd.fill(session, floor, eye, ahead.current);
      next.crowd.group.visible = false;
      if (next.come && !more) {
        next.crowd.group.visible = true;
        list.shift()!.crowd.dispose();
        current = next.crowd;
      }
    }
    if (list[0] !== next) list[0]!.crowd.fill(session, floor, eye, ahead.current);
  }, -10);
  return <group name="people-root" />;
}
