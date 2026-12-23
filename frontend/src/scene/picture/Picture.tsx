// The end of every frame: the scene onto the canvas (1), then what lies over it (2). fiber draws nothing by itself any
// more once somebody has a priority over 0, so there is always one of the two pictures here.
import { useFrame } from "@react-three/fiber";
import { lazy, Suspense, useRef, type ComponentType } from "react";
import { loading } from "../../view/loading";
import type { QualityProfile } from "../quality/levels";
import { FrameKeeper, keeper } from "./FrameKeeper";
import { renderOverlay } from "./overlay";
import type { PostProps } from "./Post";

function PlainPicture(): null {
  useFrame(({ gl, scene, camera }) => gl.render(scene, camera), 1);
  return null;
}
const loadPost = () => import("./Post");
// (the chunk did not come: the map without its glow is better than none)
const Post = lazy<ComponentType<PostProps>>(() =>
  loadPost().then(
    (m) => ({ default: m.Post }),
    () => ({ default: PlainPicture }),
  ),
);
/** Before the scene is made when the level needs it: else its programs are built twice. */
export const preloadPost = (): Promise<void> =>
  loadPost().then(
    () => undefined,
    () => undefined,
  );

/** Overlay, the frame left, the change asked for. */
function OverPicture(): null {
  const before = useRef(-1);
  // (just before the picture: others may draw into buffers of their own earlier in the frame)
  useFrame(({ gl }) => void (before.current = gl.info.render.frame), 0.5);
  useFrame(({ gl }) => {
    // Post draws nothing in the frame it is made in: the canvas keeps the last picture, and labels alone would replace it
    if (gl.info.render.frame === before.current) return;
    renderOverlay(gl);
    keeper.afterFrame(gl);
    loading.frames++;
  }, 2);
  return null;
}

/** restores: how many times the lost context came back: the pass's buffers are made anew. */
export function Picture({ profile, restores }: { profile: QualityProfile; restores: number }) {
  return (
    <>
      {profile.glow === "off" ? (
        <PlainPicture />
      ) : (
        <Suspense fallback={<PlainPicture />}>
          <Post key={restores} half={profile.glow === "half"} samples={profile.samples} />
        </Suspense>
      )}
      <OverPicture />
      <FrameKeeper restores={restores} />
    </>
  );
}
