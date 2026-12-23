// A room or a person looked at closely (view/focus.ts), drawn: the room's floor left light and the rest dimmed, a line
// round it; the followed person's way and ring. Their plate and the room's card are the labels'.
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { dim, focus, focusBox } from "../../view/focus";
import { bodies } from "../../view/sampled";
import { screen } from "../../view/screen";
import { sessionNow } from "../../view/session";
import { camera as mapCamera } from "../camera/mapCamera";
import { overlay } from "../picture/overlay";
import { PersonTrail } from "./personTrail";
import { RoomShade } from "./roomShade";

function shadeRoom(shade: RoomShade): void {
  const session = focus.room && focus.floor === screen.floor ? sessionNow() : null,
    box = session && shade.show(session.floors[focus.floor], focus.room, mapCamera.env.turn, dim());
  focusBox.on = !!box;
  if (!box) {
    shade.hide();
    return;
  }
  const { x, y, z, W, H } = screen;
  focusBox.x0 = W / 2 + (box[0]! - x) * z;
  focusBox.y0 = H / 2 + (box[1]! - y) * z;
  focusBox.x1 = W / 2 + (box[2]! - x) * z;
  focusBox.y1 = H / 2 + (box[3]! - y) * z;
}
function markPerson(trail: PersonTrail): void {
  const p = focus.person,
    session = p && sessionNow(),
    body = p && bodies[p.uid];
  // (on the stairs, or on the floor not shown for a moment: nothing to mark)
  if (!session || !body || body.floor !== screen.floor) trail.hide();
  else trail.show(p, body, session.floors[screen.floor], mapCamera.env.turn);
}

export function Focus(): null {
  const scene = useThree((s) => s.scene),
    eye = useThree((s) => s.camera),
    drawn = useRef<{ shade: RoomShade; trail: PersonTrail } | null>(null);

  useLayoutEffect(() => {
    const shade = new RoomShade(),
      trail = new PersonTrail(eye);
    overlay.add(shade.group, trail.over);
    scene.add(trail.under);
    drawn.current = { shade, trail };
    return () => {
      drawn.current = null;
      focusBox.on = false;
      shade.dispose();
      trail.dispose();
    };
  }, [scene, eye]);

  // (before the labels at -5: the room's card stands by focusBox)
  useFrame(() => {
    if (!drawn.current) return;
    shadeRoom(drawn.current.shade);
    markPerson(drawn.current.trail);
  }, -6);
  return null;
}
