// The map: one canvas, both storeys in one group, everything else over them. What a frame does and in which order is
// FrameDriver's and the priorities' of the parts (docs/port/90-gaps-contradictions.md 6.4).
import { tr } from "../config/lang";
import { Canvas, type CanvasProps } from "@react-three/fiber";
import { useCallback, useLayoutEffect, useState } from "react";
import { FEATURES } from "../config/features";
import { HEIGHT_SCALE } from "../office/storeys";
import { counted } from "../view/loading";
import { office, useOffice } from "../view/store";
import { FAR, NEAR } from "./camera/pose";
import { ContextWatch } from "./ContextWatch";
import { Editor3d } from "./editor/Editor3d";
import { SmallScenes } from "./effects/SmallScenes";
import { Snow } from "./effects/Snow";
import { Waves } from "./effects/Waves";
import { Focus } from "./focus/Focus";
import { FrameDriver } from "./FrameDriver";
import { BackGlow } from "./glow/BackGlow";
import { Ground } from "./ground/Ground";
import { MapInput } from "./input/MapInput";
import { LabelLayer } from "./labels/LabelLayer";
import { Lights } from "./Lights";
import { People } from "./people/People";
import { Picture, preloadPost } from "./picture/Picture";
import { PixelFit } from "./PixelFit";
import { storeyGroups } from "./place";
import { FrameMeter } from "./quality/FrameMeter";
import { QUALITY } from "./quality/levels";
import { Solids } from "./solids/Solids";
import { Warmup } from "./Warmup";

const LABEL = tr("Этаж Академии в 2.5D: тяните мышью, колесо — масштаб, Q и E — поворот");
/** manual: its size and place are camera/pose.ts's, fiber leaves them alone */
const EYE = { manual: true, near: NEAR, far: FAR } as NonNullable<CanvasProps["camera"]>;
const GL = { antialias: true, powerPreference: "high-performance" } as const;

const onCreated: CanvasProps["onCreated"] = ({ gl }) => {
  gl.domElement.id = "map-gl";
  gl.domElement.setAttribute("aria-hidden", "true");
  // (the check waits for the graphics card and holds the frame: for who works on it, and the site's checks)
  gl.debug.checkShaderErrors = import.meta.env.DEV || new URLSearchParams(location.search).has("test");
};

export function OfficeCanvas(): React.JSX.Element {
  const quality = useOffice((s) => s.quality),
    profile = QUALITY[quality],
    [restores, setRestores] = useState(0),
    onRestore = useCallback(() => setRestores((n) => n + 1), []);
  // (the glow's chunk is part of the first picture; once: the initial state is asked for one time)
  useState(() => QUALITY[office().quality].glow !== "off" && void counted(preloadPost()));
  // (the panels' glass is given up with the picture's level: ui/style.css)
  useLayoutEffect(() => {
    document.documentElement.dataset.quality = quality;
  }, [quality]);

  return (
    <Canvas
      id="map"
      role="img"
      aria-label={LABEL}
      style={{ position: "fixed", inset: 0 }}
      legacy
      linear
      flat
      orthographic
      camera={EYE}
      dpr={[1, profile.maxDpr]}
      shadows="percentage"
      gl={GL}
      onCreated={onCreated}
    >
      <FrameDriver />
      <Lights profile={profile} restores={restores} />
      <group name="building" scale={[1, HEIGHT_SCALE, 1]}>
        <primitive object={storeyGroups[1]} />
        <primitive object={storeyGroups[2]} />
      </group>
      {FEATURES.backGlow && <BackGlow restores={restores} />}
      <Solids />
      <Ground />
      <People />
      <Focus />
      <SmallScenes />
      <Snow />
      <Waves />
      <LabelLayer />
      <Editor3d />
      <MapInput />
      <Picture profile={profile} restores={restores} />
      <FrameMeter restores={restores} />
      <ContextWatch onRestore={onRestore} />
      <PixelFit />
      <Warmup />
    </Canvas>
  );
}
