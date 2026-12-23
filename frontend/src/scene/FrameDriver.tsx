// The one who moves the frame on, in this order: the camera, the people's life and where they are between its steps, the
// floors parting, the camera after whoever it goes with, the clocks of what comes and hops, and then all that follows
// from the camera (camera/placeNow.ts). Everybody else's useFrame comes after it and only reads.
import { MapControls } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef, type ComponentRef } from "react";
import { OrthographicCamera } from "three";
import { both, tickBoth } from "../view/both";
import { setTurn } from "../view/camera/projection";
import { focusCamera, tick as tickFocus } from "../view/focus";
import { frameStats } from "../view/frameStats";
import { intro } from "../view/intro";
import { lessonWaves, tapHops } from "../view/lessonWaves";
import { sampleBodies } from "../view/sampled";
import { emitFrame } from "../view/screen";
import { sessionNow } from "../view/session";
import { office } from "../view/store";
import { cam, camera } from "./camera/mapCamera";
import { lookThrough, placeNow, sizeNow } from "./camera/placeNow";
import { hopClock, passTime } from "./effects/clock";
import { writeIntro } from "./effects/introUniforms";
import { cameTogether, keepWithTracked, provideMap } from "./mapCommands";
import { SHARED } from "./shared";

/** no frame counts for more, seconds: after a hidden page or a long frame nothing jumps */
const LONGEST = 0.1;
/** seconds: a frame so late comes after a hidden page. Life goes on from there, it does not make up for a part of it */
const PAUSE = 1;

function drive(delta: number): void {
  const session = sessionNow();
  if (!session) return;
  const dt = Math.min(LONGEST, delta),
    ms = delta * 1000,
    { sim, clock } = session;
  sizeNow();
  camera.move(dt);

  const began = performance.now(),
    steps = clock.advance(delta > PAUSE ? LONGEST : delta);
  if (steps > 0) frameStats.stepMs = (performance.now() - began) / steps;
  sampleBodies(sim, clock.alpha);

  if (tickBoth(both, ms) === "together") cameTogether();
  setTurn(camera.env.turn, cam.a, camera.env.centre);
  camera.settle(dt);
  tickFocus(dt);
  keepWithTracked();

  const { floor, quality } = office();
  passTime(dt);
  SHARED.uSway.value = quality === "low" ? 0 : 1;
  const now = hopClock();
  lessonWaves.tick(now);
  tapHops.tick(now);
  intro.tick(ms);
  writeIntro(intro.clock, intro.how, floor);
  placeNow();
}

export function FrameDriver(): React.JSX.Element {
  const gl = useThree((s) => s.gl),
    three = useThree((s) => s.camera),
    controls = useRef<ComponentRef<typeof MapControls>>(null),
    fitted = useRef(false);

  useLayoutEffect(() => {
    if (!controls.current || !(three instanceof OrthographicCamera)) return;
    lookThrough({ gl, three, target: controls.current.target });
    focusCamera(camera);
    const takeBack = provideMap();
    return () => {
      takeBack();
      focusCamera(null);
      lookThrough(null);
    };
  }, [gl, three]);

  useFrame((_, delta) => {
    if (!fitted.current) {
      fitted.current = true;
      sizeNow();
      camera.fitView(true);
    }
    drive(delta);
  }, -100);
  // (the labels have their places at -5: what goes with them in the page moves in the same frame)
  useFrame((_, delta) => emitFrame(performance.now(), Math.min(LONGEST, delta)), -4);

  // The gestures are ours (scene/input), over the camera's own model: this one is off and holds what the camera looks at.
  return <MapControls ref={controls} makeDefault enabled={false} enableDamping={false} />;
}
