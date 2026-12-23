// The picture through one pass over the whole screen: what is brighter than 1 glows, the rest comes out as it went in, to
// the number. A chunk of its own (Picture.tsx): on Low the library is not needed at all.
import { createEffectComponent, EffectComposer, EffectGroup, ToneMapping } from "@react-three/postprocessing";
import { BloomEffect, ToneMappingMode } from "postprocessing";
import { useMemo } from "react";

type BloomOptions = NonNullable<ConstructorParameters<typeof BloomEffect>[0]> & { scale?: number };

/** The library's own always blurs the whole size. */
class ScaledBloomEffect extends BloomEffect {
  private readonly scale: number;
  constructor({ scale = 1, ...options }: BloomOptions = {}) {
    super(options);
    this.scale = scale;
  }
  override setSize(width: number, height: number): void {
    super.setSize(width, height);
    if (this.scale === 1) return;
    const w = Math.max(1, Math.round(width * this.scale)),
      h = Math.max(1, Math.round(height * this.scale));
    this.luminancePass.setSize(w, h);
    this.mipmapBlurPass.setSize(w, h);
  }
}
const ScaledBloom = createEffectComponent<typeof ScaledBloomEffect, object>(ScaledBloomEffect);

export interface PostProps {
  /** the glow at half the size (Medium) */
  half: boolean;
  /** MSAA of the scene's buffer */
  samples: number;
}
export function Post({ half, samples }: PostProps) {
  // (new args would be a new effect and a new program)
  const args = useMemo<[BloomOptions]>(
    () => [
      {
        scale: half ? 0.5 : 1,
        mipmapBlur: true,
        // over 1: white paper and white walls do not glow, only the reception's sign and its lines are set brighter
        luminanceThreshold: 1.05,
        luminanceSmoothing: 0.18,
        intensity: 0.6,
        radius: 0.66,
        levels: half ? 5 : 6,
      },
    ],
    [half],
  );
  // No vignette: the old map has none. No dithering: its noise would move flat colours by one, and Low has none either.
  // LINEAR is a clamp; every other curve bends the ordinary colours too.
  return (
    <EffectComposer multisampling={samples} stencilBuffer={false}>
      <EffectGroup>
        <ScaledBloom args={args} />
        <ToneMapping mode={ToneMappingMode.LINEAR} />
      </EffectGroup>
    </EffectComposer>
  );
}
