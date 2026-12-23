# 16. The sample project: techniques to take, files to copy, traps already paid for

Source: `C:/Users/user/Desktop/self-projects/ai-brain-town` (read only; below `S:` = its `src/`, `PROGRESS` = its `PROGRESS.md`, `stack` = its `stack.txt`). Target: `C:/Users/user/Desktop/Picsart Academy/AI-office/new/src` (below `src/`).

Marks: **[lib]** read in `new/node_modules` (three 0.187.0, fiber 9.8.2, postprocessing 6.39.6, @react-three/postprocessing 3.2.2); **[calc]** computed for this spec, not measured on a page; **[deduced]** follows from the code, not run; **[own]** a proposal of this spec, untried. Everything else is the sample's own code or measurement.

The sample is a dark night city under a perspective camera. We are a light office under an orthographic one. Wherever that changes the answer it is said so.

---

## 1. What it does (checklist for the common machinery)

Quality
- [ ] Four modes: `Авто`, `Высокое`, `Среднее`, `Низкое`; three levels are drawn. A change needs no reload (`12-ui-shell.md` 3.2 has the keys and texts).
- [ ] Auto goes one step down after 3 s of late frames, never changes twice within 10 s, goes one step up after 10 s of light frames, and after a failed rise waits 2 min. Measured with an artificial 30 ms load: high → medium 3.2-3.3 s, → low 13.6 s; load off: → medium 10.0-10.1 s, → high 19.9-20.1 s (PROGRESS 190-197).
- [ ] With another program loading the graphics card, but frames on time, Auto does not go down (PROGRESS 647).
- [ ] At a system scale of 125 / 150 / 200 % the picture is not resampled: one buffer pixel = one screen pixel (PROGRESS 648).
- [ ] The same colours on Low, Medium and High, except for what glows.

Life of the page
- [ ] Chunks that the first frame does not need (post-processing on Low, editor, wardrobe) are asked for right after the first frame; afterwards no new code is fetched on a click.
- [ ] The graphics context lost and given back: the map comes back by itself with its shadows, no reload.
- [ ] The first zoom, the first change of floor, the first rise of quality have no long frame (all programs were built at load).
- [ ] A hidden tab: nothing runs; on return the sim does not race to catch up (at most 5 steps a frame, the rest dropped).

Budgets of the sample, proposed for us too (stack 336-364): frame ≤ 16.7 ms at 2560x1440, ≤ 150 draw calls, ≤ 300k triangles, start JavaScript ≤ 600 KB gzip, first picture ≤ 3 s. What it reached with 24 departments and 552 figures on High, RTX 5050, rate not capped: 1.7-2.2 ms a frame, ≤ 59 calls, ≤ 141k triangles, 395 KB gzip, first picture about 0.4 s, sim step 0.1-0.3 ms, 13-14 KB of garbage a frame.

---

## 2. Data and formulas

### 2.1 Quality levels (`S:scene/quality/levels.ts:25-29`)

| | maxDpr | glow | shadowMap | shadowRadius | particles | samples |
|---|---|---|---|---|---|---|
| high | 2 | full | 4096 | 2.2 | 1 | 4 |
| medium | 2 | half | 2048 | 1.2 | 0.5 | 4 |
| low | 1.5 | off | 0 | 1 | 0 | 0 |

The caps 2 and 1.5 are also the old site's (`frontend/v2/app.js:432`). For us: `particles` → `snow` (1, 1, 0 by `06-effects.md` 3.13).

### 2.2 Auto (`S:scene/quality/auto.ts`)
```
lowerAboveMs 22, lowerAfterMs 3000, raiseBelowMs 12, raiseAfterMs 10000,
cooldownMs 10000, failedRaiseWithinMs 30000, raiseBlockMs 120000
late  = interval > 22
over  = late && (!gpuTimed || work > 22)
under = !over && work < 12            work = max(cpu, gpu)
```
Fed once per window of 500 ms (`FrameMeter.tsx:9`). A gap of more than 250 ms between frames is a break, not a slow frame: the window is thrown away and both counts start anew (`FrameMeter.tsx:11,70-72`). CPU = from `addEffect` to `addAfterEffect`, i.e. all `useFrame` work and the render calls.

### 2.3 What a tone curve does to our colours **[calc]** (sRGB 0-255, formulas of three's `tonemapping_pars_fragment`)

| in | ACES, exposure 1.15 | ACES, 1.0 | Neutral, 1.0 |
|---|---|---|---|
| 255,255,255 | 230,230,230 | 226,226,226 | 240,240,240 |
| 244,241,234 | 228,227,225 | 223,222,220 | 235,232,225 |
| 200,200,200 | 211,211,211 | 204,204,204 | 194,194,194 |
| 128,128,128 | 151,151,151 | 141,141,141 | 116,116,116 |
| 62,92,132 | 56,100,152 | 49,90,141 | 32,77,123 |
| 43,47,58 | 29,34,47 | 25,30,42 | 12,22,41 |

`tools/parity.mjs` counts a pixel as different when a channel is off by more than 12 (`tools/lib/stand.mjs:55`). So **both curves fail parity on ordinary colours**, Neutral too: it subtracts up to 0.04 (linear) from everything, not only from the highlights. See 3.4.

### 2.4 Bloom (`S:scene/quality/Post.tsx:55-68`)
`luminanceThreshold 1.05`, `luminanceSmoothing 0.18`, `intensity 0.62`, `radius 0.66`, `mipmapBlur`, `levels` 6 (full) or 5 (half), `scale` 1 or 0.5. The mask is `smoothstep(1.05, 1.23, luminance)` on **linear** colour **[lib]**: lit white (1.0) gives 0; only colours set above 1 glow. Luminance weights blue at 0.07: the laptop screen's `rgb(170,210,255)` has linear luminance 0.62 and needs a gain of 2.0 to glow fully **[calc]**.

### 2.5 Anti-aliasing measured at 2560x1440, rate not capped (PROGRESS 701)

| | ms a frame |
|---|---|
| none | 1.8-2.7 |
| MSAA x4 | 3.3-3.4 |
| MSAA x4 + SMAA | 4.4-6.9 |

SMAA was rejected (PROGRESS 651, 1130): up to 40 % of the frame for hardly any visible gain.
Memory of one MSAA x4 half-float buffer with 24-bit depth **[calc]**: 177 MB at 2560x1440, 398 MB at 3840x2160, 63 MB on a 390x844 phone at dpr 2.

### 2.6 Other constants
`RELEASE_MS 1500` (`S:scene/release.ts:4`); `STEP_MS 100`, `MAX_CATCH_UP 5` (`S:app/simClock.ts`); longest frame counted: sim 0.25 s (`SimDriver.tsx:7`), scene time 0.1 s (`City.tsx:186`), transitions 0.05 s (`City.tsx:160`); font wait 1500 ms (`fonts.ts:32`); panels' tick 200 ms and only if the world changed (`App.tsx:36,111-124`).

### 2.7 Perspective → orthographic

| In the sample | For us |
|---|---|
| level of detail and label fading by camera distance (`sceneTime.ts`, `City.tsx:188-189`) | by `cam.z` (the distance is constant) |
| line width `uPixel * -mv.z` (`Arcs.tsx`) | world units of one CSS pixel = `1 / camera.zoom` = `1 / (42.426 * cam.z)` = `U.uPx` of `06-effects.md` 3.3 |
| `clip.w` in label shaders | is 1; the code works unchanged |
| near plane moves with the distance (`City.tsx:206-213`) | constant near 1, far 400: depth is linear, 24 bits give 2.4e-5 tile = 0.015 mm **[calc]** |
| fog by depth, sky dome (`atmosphere.ts`) | none: depth does not mean distance |
| ribbon's side from the view vector per vertex | one constant view direction per frame |

---

## 3. New architecture

`src/` today holds the old code moved to TypeScript (`src/scene/focus.ts`, `src/view/store.ts`, `src/app/main.ts` and others exist). Files below with the same path **replace** those.

### 3.1 Order of one frame (merges 03, 05, 06, 11 with the sample)

| When | Who |
|---|---|
| `addEffect` | `FrameMeter`: start of the timers |
| -200 | `DebugProbe` (only `?debug`, `?test`): `gl.info.reset()`, artificial load |
| -100 | `FrameDriver` (03, 3.4): camera model → sim clock → both floors → focus → pose; then the shared uniforms (`sceneTime`, `U`) |
| -10 | people: instance buffers |
| -5 | labels, focus sheet |
| 1 | **the picture**: `Post` or `PlainPicture`, never both |
| 2 | `renderOverlay` (05, 3.2), then `FrameKeeper` draw / copy (06, 3.5) |
| `addAfterEffect` | `FrameMeter`: end of the timers |

The sample's numbers (sim -2, debug -1, scene 0, composer 1) are not used: we have more stages. fiber draws the scene itself **only when no subscriber has a priority above 0** **[lib]** (fiber `events-*.esm.js:1312, 17537`). Our overlay has 2 at every level, so on Low somebody must draw the scene:

```tsx
// scene/picture/Picture.tsx
const loadPost = () => import("./Post");
export const preloadPost = () => loadPost().then(() => undefined, () => undefined);
const Post = lazy(loadPost);

function PlainPicture(): null {
  useFrame(({ gl, scene, camera }) => gl.render(scene, camera), 1);
  return null;
}
export function Picture({ profile, restores }: { profile: QualityProfile; restores: number }) {
  if (profile.glow === "off") return <PlainPicture />;
  return (
    <Suspense fallback={<PlainPicture />}>
      <Post key={restores} half={profile.glow === "half"} samples={profile.samples} />
    </Suspense>
  );
}
```
In the sample the fallback is `null`, because fiber draws meanwhile. With our overlay that would be a blank map.

**Guard in the overlay [deduced]:** the composer is made in an effect and kept in state, so for a frame after `Post` mounts (and after each change of `samples`) its `useFrame` returns without drawing (`@react-three/postprocessing/dist/index.js`, `if (!enabled || !composerState) return`). An overlay drawn then would stand alone on an empty canvas. The renderer counts its renders, so:
```ts
const n = gl.info.render.frame;      // three increments it in every gl.render; info.reset() leaves it alone
if (n === seen) return;              // no picture in this frame: leave the last one on the screen
renderOverlay(gl); seen = gl.info.render.frame;
```

### 3.2 The canvas (`S:scene/CityCanvas.tsx` → `src/scene/OfficeCanvas.tsx`)
```tsx
<Canvas
  orthographic
  camera={{ manual: true, near: 1, far: 400, position: [...], zoom: ... }}   // 03
  frameloop="always"
  dpr={[1, profile.maxDpr]}
  shadows="percentage"
  flat                                                    // NoToneMapping, 3.4
  gl={{ antialias: true, powerPreference: "high-performance" }}
  onCreated={({ gl }) => {
    gl.domElement.id = "map";
    gl.debug.checkShaderErrors = import.meta.env.DEV || isTest;
  }}
>
  {children /* FrameDriver gets the sim clock from app/ */}
  <Lights /> <Floors /> <People /> …
  <FrameMeter restores={restores} />
  <ContextWatch onRestore={onRestore} />
  <PixelFit />
  <FirstFrame onFirstFrame={onFirstFrame} />
  <Picture profile={profile} restores={restores} />
</Canvas>
```
- `shadows="percentage"`, not `shadows` or `"soft"`: those ask for `PCFSoftShadowMap`, which 0.187 has removed; three warns and falls back to PCF **[lib]** (`WebGLShadowMap.js`). Softness is `light.shadow.radius`.
- `antialias: true` smooths Low (no composer) and the overlay. On High and Medium the scene is smoothed by the composer's own buffer; the canvas then gets one finished rectangle and its MSAA costs nothing measurable (comment at `CityCanvas.tsx:125-127`).
- `flat` sets the renderer to `NoToneMapping` **[lib]**. The composer's wrapper sets the same while it is mounted, so nothing flips.
- `frameloop`: the sample switches to `"demand"` on pause. The office has no pause. Keep `"always"`; a hidden tab gets no animation frames anyway. If a full-screen panel ever hides the map completely, `"demand"` is the switch; then every change must call `invalidate()`.

**PixelFit** (`CityCanvas.tsx:96-108`), copy as it is:
```ts
const real = window.devicePixelRatio || 1;
const exact = Math.abs(dpr - real) < 1e-3;                 // not when the level caps the resolution
canvas.style.width  = `${exact ? canvas.width  / real : size.width}px`;
canvas.style.height = `${exact ? canvas.height / real : size.height}px`;
```
Why: three makes the buffer `floor(css * dpr)` **[lib]**; at 125 % a window of 1031 css px gives 1288.75 → 1288, and the browser stretches the whole picture by a fraction of a pixel. Consequence for 03 and 05: the camera's frustum and the labels' viewport must be **`canvas.width / dpr`** by `canvas.height / dpr` (`gl.getDrawingBufferSize(v)`), not `size.width`. Else plates and cards are up to one pixel off at the far edge. `Labels.tsx` itself multiplies `size * dpr`, which is not whole at 125 %; do not copy that line.

**ContextWatch** (`CityCanvas.tsx:73-87`): on `webglcontextrestored` a counter `restores` goes up. Who listens: `FrameMeter` (new `GpuTimer`), `Post` (`key`), the shadow capture (effect's dependency), and for us also: atlases, `FrameKeeper.drop()`. Add the `webglcontextlost` half of `12-ui-shell.md` 3.3 (5 s, then the card).

**FirstFrame** (`CityCanvas.tsx:52-65`): in the first `useFrame`, `setTimeout(…, 0)`, then `preloadPost()` and the editor's and wardrobe's chunks.

**For us, before the first frame:** we have a loading card, so when the starting level is not Low, load `Post` **before** mounting the scene (`await Promise.all([fonts, preloadPost()])`). Then the materials are built once, for the composer's buffer. Otherwise all programs are built twice (3.6).

### 3.3 Quality modules

| File | Change on copying |
|---|---|
| `quality/auto.ts`, `auto.test.ts`, `frameStats.ts`, `gpuTimer.ts` | none (imports `../../view/quality` stay valid) |
| `quality/levels.ts` | `particles` → `snow` |
| `quality/FrameMeter.tsx` | `useView.getState()` → `office()`; `(qualityAsked ?? qualityMode) === "auto"`; the `busy` rule below |
| `view/quality.ts` | types, `isQualityMode`, `isTouchDevice` as they are; `savedMode`, `askedMode`, `autoStart` … by `12-ui-shell.md` 3.2; `QUALITY_LABEL` equals our texts |

`busy` (the old rule's exceptions, `app.js:409-431`, and `06` trap 12): until 3500 ms after the card began to fade, editor open, camera turning, floor changing, both floors shown. In `addEffect`, beside the gap test:
```ts
if (interval > GAP_MS || busy()) { resetWindow(); autoBreak(auto); }
```
`busy: () => boolean` comes from the scene's own state; it must not allocate.

React is touched only when the level really changes (`setAutoQuality` in the store). `frameStats` is a plain mutable object read by the `?perf` plate on a timer.

### 3.4 The merged pass (`S:scene/quality/Post.tsx` → `src/scene/picture/Post.tsx`)

As it is there: `EffectComposer multisampling={samples} stencilBuffer={false}` with one `EffectGroup` (one full-screen pass) of bloom, vignette, tone mapping; `pass.dithering = true` against banding in smooth gradients; `ScaledBloomEffect` below.
```ts
/** The stock effect always blurs at full size with mipmapBlur. */
class ScaledBloomEffect extends BloomEffect {
  private readonly scale: number;
  constructor({ scale = 1, ...options }: BloomOptions & { scale?: number } = {}) { super(options); this.scale = scale; }
  override setSize(width: number, height: number): void {
    super.setSize(width, height);
    if (this.scale === 1) return;
    const w = Math.max(1, Math.round(width * this.scale)), h = Math.max(1, Math.round(height * this.scale));
    this.luminancePass.setSize(w, h);
    this.mipmapBlurPass.setSize(w, h);
  }
}
const ScaledBloom = createEffectComponent<typeof ScaledBloomEffect, object>(ScaledBloomEffect);
```
The options must be memoised (`useMemo` → `args`): a new `args` array makes a new effect and a new program.

Changes for us:
1. **No ACES, no Neutral** (2.3). `01-solids.md` 3.4 decides the same for the solids. Colours up to 1 pass untouched. The sample began without a curve and got white blobs with stair-stepped edges on bright things (PROGRESS 645). We have few glowing things, so instead of a curve **[own]** a small effect that acts only above 1 and keeps the hue:
   ```glsl
   // HueClip: colours up to 1 are untouched; brighter ones go to their own hue, then towards white
   float p = max(max(c.r, c.g), c.b);
   if (p > 1.0) c = mix(c / p, vec3(1.0), 1.0 - 1.0 / p);
   ```
   The same function goes, as a chunk, into the glow materials, so that Low looks alike.
2. **Vignette:** the old map has none (no such word in `frontend/v2`). `offset 0.32, darkness 0.5` of the sample darkens the corners of a light picture and is absent on Low. Start with `darkness 0`, tune with the user (Q2).
3. Bloom threshold stays 1.05: it holds only while lit surfaces stay ≤ 1. Tests of the light must keep that (white wall, white table top, two lights: ≤ 1.0).
4. Labels, bubbles, snow, cards, the kept frame: after this pass, in the overlay (05, 06, 14 agree).

### 3.5 Shadow map taken once (`S:scene/city/City.tsx:112-122, 191-205, 219-233`)
```tsx
// scene/Lights.tsx
<directionalLight ref={sun} castShadow={profile.shadowMap > 0}
  shadow-mapSize={[profile.shadowMap || 512, profile.shadowMap || 512]} shadow-radius={profile.shadowRadius} … >
  <orthographicCamera attach="shadow-camera" args={[-R, R, R, -R, near, far]} />
</directionalLight>

useEffect(() => {
  light.shadow.autoUpdate = false;
  light.shadow.needsUpdate = true;     // three takes the map at the next render and clears the flag
  shadowRefresh.frames = 2;            // these frames draw everything in full (no level of detail)
}, [casters /* counter: floor built, editor's drop, floor shown */, profile.shadowMap, restores]);
```
- `autoUpdate === false && needsUpdate === false` skips the light entirely **[lib]**; a new `mapSize` is taken up by itself.
- **Second capture right after the first** (`City.tsx:191-199`): the very first map is taken before three knows the scene's lights, so its depth programs are made for "a scene without light"; the next capture, minutes later, would build them again in a long frame. When `shadowRefresh.frames` reaches 0 the first time, set `needsUpdate` once more.
- Change of `castShadow` (Low ↔ Medium) builds every lit material anew (it is part of their program's key): expected, covered by 3.6.
- Numbers for us **[calc]**: a floor is about 49 x 31 tiles, half-diagonal 29, plus 3 to spare, so R = 32: 64 texels a tile at 4096, 32 at 2048. Memory 67 MB and 17 MB: hence 4096 only on High. If floor 2 is pushed aside by +60 in x for the capture (`06` trap 6), one map must cover both and R grows to about 60, i.e. half the sharpness. Push along z by +36 instead (R about 45), or capture only the shown floor and take the map anew at a floor change; one capture is one depth pass.
- The sample's `bias -0.0004, normalBias 0.06` belong to its scale (half 290). By `01` 3.4 only the ground receives, and the ground does not cast: start with 0 and 0.
- Taken anew on: floor built or changed, editor's drop, `mapSize`, `restores`. Never in the intro and never per frame of a drag.

### 3.6 Programs: what is built when
three's key of a program contains the output colour space, the tone mapping, the light counts, instancing, instance colour **[lib]** (`WebGLPrograms.js:112-222`). The first two depend only on "to the screen or into a buffer". Hence:

| Event | New programs |
|---|---|
| Low ↔ Medium / High | all materials of the main scene (screen ↔ buffer), and all lit ones (shadows) |
| High ↔ Medium | bloom's only; `samples` is 4 in both, so the composer is kept |
| `Post` arriving after the first frames | all once more: load it first (3.2) |
| the same material on a `Mesh` and on an `InstancedMesh` | swapped at **every** draw, every frame: use two materials |

What the sample does against long frames: no `compile` at all; after every such event it draws **everything in full for 2-3 frames** (`shadowRefresh.frames`, `Post.tsx` effect), and hides nothing that will be needed. For us, under the loading card: both floors' groups, one sitter, one label of each kind, glass, snow, small scenes visible for 2 frames, then hidden. Check: `gl.info.programs.length` is the same after the warm-up and after a tour (both floors, both at once, editor, wave, evening).

`gl.compileAsync(scene, camera)` is an alternative that does not block. It takes the variant from the **current** render target **[lib]** (`getProgram` → `getParameters` → `renderer.getRenderTarget()`), so set any `WebGLRenderTarget` first when the composer is on, else it builds the wrong set. It does not build the shadow map's programs. Not used in the sample, untested here.

**Rules for patched materials**
- Always set `material.customProgramCacheKey = () => "name"`. The default key is `onBeforeCompile.toString()` **[lib]** (`Material.js:544`): two patches with the same text but different captured constants would share one program. A key must also contain those constants.
- Shared uniform objects: `Object.assign(shader.uniforms, focusUniforms)` (`S:scene/focus.ts:75`): one `{ value }` for all materials, written once a frame.
- Insert after `#include <common>` and `#include <project_vertex>`; change brightness before `#include <opaque_fragment>` (`focus.ts:76-90`).
- Transparent + `DoubleSide`: set `forceSinglePass: true` on built-in materials. Their default is `false` and three then draws twice and looks up the program twice, every frame **[lib]** (`WebGLRenderer.js:1368, 2178`). `ShaderMaterial` has `true` already (`ShaderMaterial.js:212`).
- Own shaders for the **main scene** end with `#include <tonemapping_fragment>` and `#include <colorspace_fragment>`, else their colour differs between Low and High. The sample forgot the first in its badges and counters (`Couriers.tsx:124`). Overlay shaders have neither (they write final sRGB).

### 3.7 Disposal (`S:scene/release.ts`)
Materials through `releaseLater(material)` (1.5 s), geometries and textures at once. Why: a rebuild makes new materials with the same shaders; if the old ones are disposed first, three deletes their programs and builds the same again in that frame. With static materials per layer (module constants, one per kind) the editor's rebuild needs no disposal of materials at all: **prefer that**; `releaseLater` is for materials made inside `useMemo`.

### 3.8 Rebuild without a long frame
The sample's project change went 29 / 17 / 106 / 14 ms → 15 / 13 / 14 / 12 ms (longest frame, PROGRESS 406-479) by: heavy layouts computed at start while the font loads (`App.tsx:94-98`), the scene's rebuild inside `startTransition` (`City.tsx:165-172`), delayed disposal, warm-up frames, no shader checks in the build. For us: both floors' buffers at boot (06 says the same), a floor change = visibility only.

`startTransition` and the sim: between the sim's rebuild and the scene's there are frames in which they do not match. The sample draws no people then (`Couriers.tsx:305`, `world.layout !== layout`). Our editor's drop needs the same test by a version number.

### 3.9 Moving instances (pattern for people; `S:scene/city/Couriers.tsx`)
```ts
const assets = useMemo(() => {
  const mesh = new InstancedMesh(geometry, material, capacity);      // capacity fixed for the page's life
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  mesh.setColorAt(0, white); mesh.instanceColor!.setUsage(DynamicDrawUsage);  // at once: added later it changes the program
  mesh.count = 0; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
  return { mesh, state: { x: new Float32Array(capacity), … }, drawn: new Int16Array(capacity) };
}, […]);
useFrame(() => {
  let n = 0;
  for (let i = 0; i < people.length; i++) { /* skip hidden; write slot n; drawn[n] = i; n++ */ }
  mesh.count = n;
  if (n > 0) attribute.needsUpdate = true;
}, -10);
```
- For quads use an `InstancedBufferGeometry` with our own attributes (as `buildBadges`, `Couriers.tsx:128-152`): 1 anchor, 1 cell, 1 look, no 4x4 matrix.
- Instances of one mesh are **not** sorted by three, and texture alpha is not smoothed by MSAA. With depth written use `alphaTest` or `alphaToCoverage`, or write the instances far to near. The people area decides.
- `renderTime` of the sample is an extrapolation along a known path. Ours is the mix of the last two steps with `clock.alpha` (`11-sim.md` 3.4).
- Role change without a jump: keep the difference old − new, multiply by `exp(-dt * 4)` (`Couriers.tsx:368-379`).

### 3.10 Data in a texture (`S:scene/city/pulses.ts`)
`DataTexture`, `RGBAFormat`, `FloatType`, both filters `NearestFilter`, read with `texelFetch`; written only when something **starts** (start time, duration, …), the shader computes the rest from `uTime`. `needsUpdate = true` uploads the whole texture: keep it small. This is the form of `uMotion` (01, 3.5) and `uThings` / `uLive` (06, 3.4). Empty cell: start = -1e6.

### 3.11 Labels (`S:scene/city/Labels.tsx`)
One canvas atlas, one instanced plane, constant size in pixels, one call. The part to take is the snapping (`:147-166`):
```glsl
vec4 clip = projectionMatrix * viewMatrix * vec4(aAnchor, 1.0);
vec2 anchorPx = (clip.xy * 0.5 + 0.5) * uBuffer;                    // uBuffer: drawing buffer, whole pixels
vec2 corner = floor(anchorPx - vec2(0.5 * wide, 0.0) + 0.5);         // the corner on a whole pixel, not the middle
vec2 at = corner + (position.xy + 0.5) * aSize * uDpr;
gl_Position = vec4(at / uBuffer * 2.0 - 1.0, clip.z, 1.0);
```
`aSize * uDpr` must be a whole number of pixels too, and the atlas painted at that very scale: the sample's fixed `ATLAS_SCALE 2` is only sharp at dpr 2 and 1. `05-labels.md` paints at `dpr`: keep that. Texture: `SRGBColorSpace` in the main scene; raw (`NoColorSpace`) in our overlay, which writes final values.

### 3.12 Focus (`S:scene/focus.ts`)
Shared uniforms + `patchFocus` (per vertex, an instance by its origin so that it dims whole) and `patchFocusPerPixel` (big ground triangles); instance colours are multiplied on the CPU by `focusState.dim`. `05-labels.md` dims with a sheet in the overlay instead, which needs no patch in any material. Take 05's way; `focus.ts` stays the example of how to patch.

### 3.13 Fonts, app start (`S:app/App.tsx`, `fonts.ts`, `main.tsx`)
Text goes into textures once, so the scene mounts only after `loadFonts()` (≤ 1500 ms, then the system font). `fonts.ts` can be copied as it is (6 files: Cyrillic and Latin, 400 / 600 / 700, `?url` imports, `FontFace`). **But** the old page names Golos and never loads it (`12` Q4): its labels are really in Inter / Segoe UI. Loading Golos changes every label's width. Decide once (Q3). If the answer is "as the old site", drop `@fontsource/golos-text` from `package.json`.

### 3.14 Sim clock (`S:app/simClock.ts` → `src/sim/clock.ts`, place by `11-sim.md`)
Copy with: `World` → the office's sim, no `SPEEDS`, `SimView` declared in the same file, and
```ts
get alpha(): number { return this.carry / STEP_MS; }   // 0..1, never 1: carry is held at STEP_MS * 0.999
```
`advance(NaN | 0 | negative)` returns 0: needed, because `tools/parity.mjs` freezes `performance.now`, and then `delta` is 0. `simClock.test.ts` comes with it. `scene/` cannot import `app/` or `sim/` objects by itself: `app/` passes `clock` as a prop to `FrameDriver`.

### 3.15 Debug (`S:scene/debug/*`)
- `DebugProbe`: `gl.info.autoReset = false`, `gl.info.reset()` at the start of the frame, else with a composer only the last pass is counted; `gl.info.render` is **read anew every frame**, because after a context restore it is another object (`DebugProbe.tsx:78-80`).
- `loadMs`: a busy loop in the frame, the way to test Auto on a fast machine.
- Hooks on `window` only in debug and test (`__city` → `__office`): camera, `scene()` (to hide parts one by one when looking for the cause of an artefact), `stats()`.
- `DebugPanel` writes `textContent` twice a second, no React render.
- `config/projects/stress.ts`: the idea, `?stress`: the crowd times 5 to 10.

---

## 4. Traps

### 4.1 Tried and rejected there, with numbers
| What | Why not | Where |
|---|---|---|
| SMAA over MSAA | +4-9 ms, up to 40 % of the frame, hardly visible | PROGRESS 651, 701, 1130 |
| AgX | grey, milky | 686, 1129 |
| no curve at all, threshold 1 | bright things clipped into white blobs with steps on the edge | 645, 893 |
| `PCFSoftShadowMap` | gone in 0.187 | 685 |
| Low at 1x without smoothing | blurred at 125-150 % scale | 646 |
| Medium at ≤ 1.5x without shadows | raised to 2x and a 2048 map in the same repair | 646, 1131 |
| Auto by GPU time alone | the timer counts other programs' work: 13-15 ms shown for a real frame of 5-7 ms while a live wallpaper used 70-80 % of the card | 647, 1078, 1132 |
| `git stash` during work | a stray one had to be found and undone | 1083 |

### 4.2 Things that break
1. **MSAA is resolved before the tone curve and the clamp**: an edge between a colour far above 1 and a dark one stays stepped (PROGRESS 651). Give glowing strips a soft edge in their own shader, 1-1.5 px wide.
2. **MSAA extrapolates varyings on faces seen almost edge-on** (684): a value outside 0..1 going into `exp()`, `pow()`, `sqrt()` gives white blobs or a black square. Clamp first, or `centroid varying`. Our leaves, glass edges and sign glow are such faces.
3. **Random numbers and ids interpolated between vertices** give noise (645): pass them as `flat varying`.
4. **`InstancedMesh.instanceColor` added later** changes the program in the middle of use: call `setColorAt(0, …)` when making the mesh.
5. **Step to a goal**: `v = v < goal ? min(v + step, goal) : max(v - step, goal)`. The form `v += goal > v ? step : -step` never stands still at the goal: an open building trembled between 1 and one step below it, from milestone 5 until it was found (PROGRESS 816).
6. **`MeshBuilder.prism` and `cone` narrow towards `center`, by default the world's origin**: spires were drawn out into long strips (814). Default it to the outline's own middle.
7. **`checkShaderErrors` off in the build** (saves a wait for the card at each first use): a shader the visitor's card cannot make then leaves an empty object and no word anywhere. The old site used `onShaderError` to fall back to `?old`; that callback is inside the same check **[lib]** (`WebGLProgram.js:822-860`) and never comes with the check off. So: on in development and under `?test`; in the build, once, 3 s after the start, go over `gl.info.programs` and ask `getProgramParameter(p.program, LINK_STATUS)`; `false` → the console and the card of `12` 3.3 **[own]**.
8. **Context restore**: three makes geometries, textures and programs anew from what is in memory. What is lost for good: contents drawn on the card (shadow map, copied frame, atlases composed into a render target) and textures whose `ImageBitmap` was closed after upload. Those must be rebuilt on `restores`. Test: `getContext("webgl2").getExtension("WEBGL_lose_context")`, `loseContext()`, `restoreContext()`; it was not handled there until the last milestone (429, 438).
9. **`dithering` and exact comparison**: the pass adds noise of the last bit; parity's limit of 12 does not see it, an exact pixel test would.
10. **30 frames a second imposed from outside** (a phone saving power, a slow screen): interval 33 ms counts as late, and where the browser gives no GPU timer nothing says that the work was small. Auto goes to Low and stays **[deduced]**. The old site's rule (median over 30 ms) did the same. Accept, or require `cpu > 8` as well when `!gpuTimed` (Q4).
11. **StrictMode** (development only) runs effects twice: a clean-up that disposes what `useMemo` made disposes live objects once. Geometries and textures are uploaded again, unnoticed; a material goes 1.5 s later and its program is rebuilt once. Not a leak; do not "fix" it by leaving out the clean-up.
12. **`THREE.Clock is deprecated`** in the console comes from fiber. Leave it (886); checks that demand an empty console must let it pass.
13. **The global fog chunk**: the sample overwrites `ShaderChunk.fog_fragment` on import. Never do this here: it silently changes every material, also those of libraries. `06` 3.4 replaces a chunk inside one material's `onBeforeCompile`, which is right.
14. **Unbounded histories**: the event list grew by 95 KB a second until it was cut (562). Our logs have their limits; keep them.

### 4.3 Allocations per frame
Memory per frame there went from 116-119 KB to 13-14 KB (PROGRESS 408-420). What remains is three's render lists and sorting (about 3 KB a pass), boxed numbers and panels. In code run each frame:
- no `Math.hypot`: V8 makes an array for each call. `Math.sqrt(dx*dx + dz*dz)`. This was the main cause.
- no closures, template strings, spreads, `filter` / `map`, `[...map.values()]`, `new Vector3 / Color / Matrix4`; scratch objects are module constants, results go into `out` parameters.
- a place on a path by binary search over lengths computed once, not by walking it.
- what is not seen is not computed.
- `useOffice.subscribe` or `office()` instead of React state in the scene.
- `needsUpdate = true` only when something was written; `matrixAutoUpdate = false` on everything that stands.
- a level of detail is applied only when the level changes (`Town.tsx:527-575`, `applied` ref).

### 4.4 Measuring and testing
- **Vitest fails with `Cannot read properties of undefined (reading 'config')` when the terminal's folder has a lower-case drive letter** (`c:\…`); from `C:\…` everything passes (PROGRESS 851). Our working folder is opened as `c:\`. Run `cd "C:/Users/user/Desktop/Picsart Academy/AI-office/new" && npx vitest run`.
- Measure `build` + `preview`, never `dev`; close everything that uses the graphics card, live wallpapers first.
- With a capped rate the GPU time includes waiting: 3-4 ms shown at 240 frames/s for a real 1.7-2.2 ms. Compare work time, not frames per second; headless Chrome is not tied to 60 Hz.
- Headless Chrome without a real card draws in software and its speed means nothing. `new/tools/lib/chrome.mjs:99-115` already starts it right (`--headless=new --enable-gpu --ignore-gpu-blocklist --use-angle=d3d11`; `free` lifts the rate cap). `package.json` names `tools/check.mjs` and `tools/bench.mjs`, which do not exist yet.
- No Playwright: a script over Chrome's debugging protocol, as `tools/` does.
- A second Vite in one folder does not start, and 5173 may be taken by the old site.
- Under `?test` quality is `high` and fixed, `checkShaderErrors` on, Auto off.

### 4.5 Not to copy
`CameraRig.tsx` (perspective orbit; ours is 03), the thresholds of `tap.ts` (4 px, 14 px, 380 ms; ours are 6 px and 320 ms / 40 px), `atmosphere.ts`, `ground.ts`, `decor.ts`, `shift.ts`, `bots.ts` (built figures), `cutaway.ts`, `follow.ts`, `selectionSpot.ts`, storage keys `brain-town:*` (ours are `office-v2-*`, `12` 2), the reduced-motion switch in the settings (the old site only follows the system), `vite.config.ts` and `tsconfig.json` (ours already contain all of theirs).

`palette.ts`: only the type `Rgb` and `hex()`. Its colours are **linear** numbers, ours are sRGB bytes on purpose (`01` 3.3). `MeshBuilder` writes linear floats, 3 per vertex; do not mix its geometries with the solids' material. It is useful for glow strips, marks and test scenes, not for the floor.

---

## 5. Open questions

1. **Tone curve.** Decision text says "bloom, vignette, tone mapping"; 2.3 shows that any stock curve breaks "as close as possible". Recommendation: none below 1, `HueClip` above. Agrees with 01 and 06.
2. **Vignette.** The old map has none. Recommendation: keep the effect in the pass with `darkness 0`; show 0.15 to the user once and let them choose.
3. **Golos or Inter / Segoe UI** for labels. Recommendation: as the old site really looks (Inter, Segoe UI), unless the user wants Golos.
4. **Auto at an imposed 30 frames a second** without a GPU timer (4.2.10). Recommendation: require also `cpu > 8 ms` there; one line in `autoStep` and one test.
5. **MSAA x4 on 4K screens**: about 400 MB for one buffer. Recommendation: above 6 million buffer pixels `samples 2`; measure before deciding.
6. **Shadow map and two storeys**: capture only the shown floor and again at a change, or both pushed apart (3.5). Recommendation: the first, and pushed apart along z only while both are shown.
7. **Where the clock is stepped**: 03 has it inside `FrameDriver`, 11 in an `app/SimDriver`. Recommendation: `FrameDriver` (the camera needs positions of the same frame), the clock given to it as a prop by `app/`.

---

## Technique → sample file → new path

| Technique | Copy or adapt | New path |
|---|---|---|
| Delayed disposal of materials | `S:scene/release.ts` as it is | `src/scene/release.ts` |
| Merged coloured geometry (glow strips, marks, tests) | `S:scene/geom/MeshBuilder.ts`: `Rgb` declared inside, `center` defaults to the outline's middle | `src/scene/geom/MeshBuilder.ts` |
| Auto rule + tests | `S:scene/quality/auto.ts`, `auto.test.ts` as they are | `src/scene/quality/` |
| GPU time | `S:scene/quality/gpuTimer.ts` as it is | `src/scene/quality/gpuTimer.ts` |
| Frame numbers | `S:scene/quality/frameStats.ts` as it is | `src/scene/quality/frameStats.ts` |
| Levels' table | `S:scene/quality/levels.ts`, `particles` → `snow` | `src/scene/quality/levels.ts` |
| Frame meter | `S:scene/quality/FrameMeter.tsx`: our store, `busy()` | `src/scene/quality/FrameMeter.tsx` |
| Quality as a choice | `S:view/quality.ts` + `12` 3.2 | `src/view/quality.ts` |
| Merged pass, half-size bloom | `S:scene/quality/Post.tsx`: no ACES, `HueClip`, `darkness 0` | `src/scene/picture/Post.tsx` |
| Who draws the scene | new (3.1) | `src/scene/picture/Picture.tsx` |
| Canvas, `PixelFit`, `ContextWatch`, `FirstFrame` | `S:scene/CityCanvas.tsx`: orthographic, `flat`, `always` | `src/scene/OfficeCanvas.tsx` |
| Scene time, warm-up frames | `S:scene/sceneTime.ts` without `lod.distance` | `src/scene/sceneTime.ts` (with `U` of 06) |
| Two lights, shadow once, second capture | `S:scene/city/City.tsx:112-122, 191-205, 219-233`; numbers of 01 | `src/scene/Lights.tsx` |
| Reduced motion for shaders | `S:scene/motion.ts` (`uCalm`) | into `U` of `src/scene/sceneTime.ts` |
| Patching built-in materials | `S:scene/focus.ts` as an example | the solids' and ground's materials |
| Label atlas, snapping | `S:scene/city/Labels.tsx:147-166` | labels area (05), overlay |
| Moving instances | `S:scene/city/Couriers.tsx:241-293, 318-430` | people layer |
| Data in a texture | `S:scene/city/pulses.ts:30-41, 92-117` | `uMotion`, `uThings`, `uLive` (01, 06) |
| Level of detail only on change | `S:scene/city/Town.tsx:527-575` | floor layer, by `cam.z` |
| Lazy chunks asked for after the first frame | `S:scene/interior/InteriorHost.tsx:17-24`, `S:ui/console/Console.tsx:15-20` | editor, wardrobe, `Picture.tsx` |
| Fixed-step clock + test | `S:app/simClock.ts`, `simClock.test.ts`: no speeds, `alpha` | `src/sim/clock.ts`, `clock.test.ts` |
| Clock driven by the frame | `S:app/SimDriver.tsx` (delta ≤ 0.25 s) | `src/scene/FrameDriver.tsx` (03), clock from `src/app/` |
| Fonts before the scene | `S:app/fonts.ts` as it is, only if Q3 says Golos | `src/app/fonts.ts` |
| Start: checks, fonts, then the scene; `StrictMode` | `S:app/App.tsx`, `S:app/main.tsx` | `src/app/App.tsx`, `src/app/main.tsx` |
| Debug counters, artificial load, hooks | `S:scene/debug/{DebugProbe,DebugPanel}.tsx`, `stats.ts`: `__city` → `__office` | `src/scene/debug/` |
| Stress scene | idea of `S:config/projects/stress.ts` | `?stress` in the sim's start |
| Build and TypeScript settings | nothing: already ours | `new/vite.config.ts`, `new/tsconfig.json` |
