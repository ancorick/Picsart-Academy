// For trying the picture by itself: patches of known colours through every level, the frame kept over a change.
// ?lq=0 | ?lq | nothing; window.dev for scratch scripts.
import "../src/app/plainColours";
import { advance, Canvas, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Color, Mesh, PlaneGeometry, ShaderMaterial, type WebGLRenderer } from "three";
import { hasWebgl2 } from "../src/view/webgl";
import { frameStats } from "../src/view/frameStats";
import { loading } from "../src/view/loading";
import { setQualityMode, startQuality } from "../src/view/quality";
import { screen } from "../src/view/screen";
import { office, setOffice, useOffice } from "../src/view/store";
import { keeper } from "../src/scene/picture/FrameKeeper";
import { overlay } from "../src/scene/picture/overlay";
import { Picture, preloadPost } from "../src/scene/picture/Picture";
import { FrameMeter } from "../src/scene/quality/FrameMeter";
import { QUALITY } from "../src/scene/quality/levels";

startQuality();
setOffice({ boot: "gone" });

/** r, g, b of 255 and alpha over the grey behind */
const PATCHES: readonly [number, number, number, number][] = [
  [128, 128, 128, 1], [255, 255, 255, 1], [244, 241, 234, 1], [206, 170, 128, 1], [62, 92, 132, 1],
  [22, 35, 59, 1], [0, 0, 0, 1], [191, 230, 243, 0.38], [0, 0, 0, 0.22], [246, 246, 246, 0.76],
];
const GLOW = [1.6, 1.35, 1.1] as const;
const SIZE = 1.4;
const BACK = new Color(200 / 255, 200 / 255, 200 / 255);
let gl: WebGLRenderer | null = null;

function Patches() {
  return (
    <>
      {PATCHES.map(([r, g, b, a], k) => (
        <mesh key={k} position={[((k % 5) - 2) * 2, 1.5 - Math.floor(k / 5) * 2, 1]}>
          <planeGeometry args={[SIZE, SIZE]} />
          <meshBasicMaterial color={new Color(r / 255, g / 255, b / 255)} transparent={a < 1} opacity={a} />
        </mesh>
      ))}
      <mesh name="sign" position={[0, -2.6, 1]}>
        <planeGeometry args={[3, 0.25]} />
        <meshBasicMaterial color={new Color(...GLOW)} />
      </mesh>
    </>
  );
}
/** a label in the overlay: raw 255, 230, 0 at the left top */
function Label(): null {
  useEffect(() => {
    const m = new Mesh(
      new PlaneGeometry(0.2, 0.2),
      new ShaderMaterial({
        vertexShader: "void main() { gl_Position = vec4(position.xy + vec2(-.8, .8), 0., 1.); }",
        fragmentShader: "void main() { gl_FragColor = vec4(1., 230. / 255., 0., 1.); }",
        depthTest: false,
      }),
    );
    m.frustumCulled = false;
    overlay.add(m);
    return () => void overlay.remove(m);
  }, []);
  return null;
}
function Restores({ on }: { on: () => void }): null {
  const canvas = useThree((s) => s.gl.domElement);
  useEffect(() => {
    canvas.addEventListener("webglcontextrestored", on);
    return () => canvas.removeEventListener("webglcontextrestored", on);
  }, [canvas, on]);
  return null;
}
function Rig(): null {
  const get = useThree((s) => s.get);
  useLayoutEffect(() => {
    const { gl: g, camera } = get();
    gl = g;
    // (the drawing buffer is whole pixels: at 125 % a little less than the window)
    screen.W = g.domElement.width / g.getPixelRatio();
    screen.H = g.domElement.height / g.getPixelRatio();
    screen.z = camera.zoom;
  }, [get]);
  return null;
}
function Page() {
  const level = useOffice((s) => s.quality),
    profile = QUALITY[level],
    [restores, setRestores] = useState(0),
    [again] = useState(() => () => setRestores((n) => n + 1));
  return (
    <Canvas orthographic legacy linear flat dpr={[1, profile.maxDpr]} camera={{ zoom: 80, position: [0, 0, 10] }}
      gl={{ antialias: true }} onCreated={({ scene }) => void (scene.background = BACK)}>
      <Rig />
      <Restores on={again} />
      <Patches />
      <Label />
      <FrameMeter restores={restores} />
      <Picture profile={profile} restores={restores} />
    </Canvas>
  );
}

/** The canvas as it is after a frame drawn now, as RGBA bytes. */
function pixels(draw = true): { w: number; h: number; d: Uint8ClampedArray } {
  if (draw) advance(performance.now());
  const c = document.createElement("canvas"),
    from = gl!.domElement;
  c.width = from.width;
  c.height = from.height;
  const g = c.getContext("2d")!;
  g.drawImage(from, 0, 0);
  return { w: c.width, h: c.height, d: g.getImageData(0, 0, c.width, c.height).data };
}
/** Colours met in the middle of patch k, each with how often. */
function patch(k: number, p = pixels()): Record<string, number> {
  const dpr = gl!.getPixelRatio(),
    u = 80 * dpr,
    x = p.w / 2 + ((k % 5) - 2) * 2 * u,
    y = p.h / 2 - (1.5 - Math.floor(k / 5) * 2) * u,
    r = 0.4 * u,
    seen: Record<string, number> = {};
  for (let j = Math.round(y - r); j < y + r; j++)
    for (let i = Math.round(x - r); i < x + r; i++) {
      const o = (j * p.w + i) * 4,
        key = `${p.d[o]},${p.d[o + 1]},${p.d[o + 2]}`;
      seen[key] = (seen[key] ?? 0) + 1;
    }
  return seen;
}
const dev = { PATCHES, pixels, patch, keeper, screen, office, setQualityMode, frameStats, loading, preloadPost, hasWebgl2, gl: () => gl, dark: (on: boolean) => void BACK.setScalar(on ? 0 : 200 / 255) };
declare global {
  interface Window {
    dev: typeof dev;
  }
}
window.dev = dev;
createRoot(document.getElementById("root")!).render(<Page />);
setInterval(() => {
  const s = frameStats;
  document.getElementById("says")!.textContent = `${office().quality} ${s.fps.toFixed(0)} fps, cpu ${s.cpuMs.toFixed(2)}, gpu ${s.gpuMs?.toFixed(2) ?? "-"} ms, frames ${s.totalFrames}`;
}, 500);
