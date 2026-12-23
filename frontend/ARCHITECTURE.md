# frontend/: the office's site on TypeScript, React and three.js

The old site (`../vanilla/frontend`, plain JavaScript) rewritten whole. It must look and behave the same: every text, panel, address, key, storage key and gesture. The only deliberate differences are listed in `PROGRESS.md`.

**Where the truth is**, in this order:
1. This file, then the types in `src/config/types.ts`, `src/office/types.ts`, `src/office/models/kit.ts`, `src/view/*.ts`, `src/scene/shared.ts`.
2. `docs/port/90-gaps-contradictions.md`: one answer to every point the specs disagree on. It wins over specs 01-17. Then `90-gaps-user.md`, `90-gaps-files.md`.
3. `docs/port/01..17-*.md`: the specs: checklists, exact numbers, traps.
4. `../vanilla/frontend` itself (READ ONLY): when a spec is silent or doubtful, the old code decides.
The sample of the stack, `C:\Users\user\Desktop\self-projects\ai-brain-town`, may be read and copied from; nothing in it may be changed.

## Layers
```
config -> office -> sim -> events -> view -> { scene | ui } -> app      pages/ stand alone on config + events
```
- One exception: the management page draws the students' characters by `view/robots/picture.ts` (`pages/admin/characters/Robot.tsx`).
- A file imports only from its own layer or one to the left. `scene/` and `ui/` never import each other; what both need is in `view/`.
- `three`, `react` only in `scene/`, `ui/`, `app/`, `pages/` (`view/` may use zustand's hook, nothing else of React).
- `config office sim`: no `Date.now`, `performance`, `Math.random`, `window`, `document`, `localStorage`, `location` when imported or run.
- Tests stand beside the code: `x.test.ts`, vitest, node, no browser.

## Decisions
1. **Units.** Models are written in metres (`ModelBuilder` turns them), everything else is in tiles (`M = 1.6` a metre). Plan point `(i, j, h)` = world `(x = i, y = h, z = j)`; the building's group is scaled `(1, HEIGHT_SCALE, 1)`. Floor 1 stands at the origin; floor 2 at `(1.04, STOREY + gap, 2.416)`.
2. **Colours are plain sRGB numbers everywhere**: `ColorManagement.enabled = false`, `<Canvas legacy linear flat>`, all textures `NoColorSpace`, no `colorspace_fragment`, no `tonemapping_fragment`, no pow. So the old numbers and the old alphas hold as they are, on every level.
3. **Lights:** one ambient, one directional, both `0.55 * PI`, white by day, the hour's tint else. The old shades of a face are put into its vertex colour divided by what Lambert multiplies with (90-contradictions 1.1, 2.1). The light stands still in the world; its shadow map is taken once and only the ground receives, strength .22.
4. **Post:** one merged pass: bloom (threshold 1.05), a clamp, no vignette. Nothing goes over 1 but the reception's sign and its lines. The light behind the house (`scene/glow`) is not bloom: each storey's outline is drawn into a picture 512 points wide, only when the outline changes (a turn, a floor being built), and laid over the sky first. Whatever fades into the sky fades into `skyHere()`.
5. **Gestures are ours** (`scene/input`), over a pure camera model (`view/camera`). drei's `MapControls` is mounted with `enabled={false}` and holds the camera's target; reasons: 03-camera-input.md 3.1.
6. **People** are the white robots from their pictures: instanced cards, clothes composed in the fragment shader, 3 draw calls for all.
7. `?old`, the 2D renderer and the 2D light version are not ported: quality is High / Medium / Low / Auto. Without WebGL 2 a card says so and the panels keep working.
8. DOM ids, classes and texts stay as `style.css`, the checks and the visitors know them.
9. No new packages. No CDN, no fonts from the network.

## Rules of the code
- TypeScript strict; no `any`, no `@ts-ignore`, no `@ts-nocheck` in what you finish. Files under 500 lines (data files excepted), named exports, no default exports.
- Comments and names in English, short, about why. Texts on the screen in Russian, word for word from the old site.
- In a frame (`useFrame`, `FrameDriver`, the sim's step): no `setState`, no new objects, arrays, closures or strings; `Math.sqrt`, not `Math.hypot`.
- Repeated things are instanced, still things merged. `matrixAutoUpdate = false` for what stands. `frustumCulled = false` for the building and the crowd. A `Mesh` and an `InstancedMesh` never share a material. Every patched material has a `customProgramCacheKey`. Transparent + double sided: `forceSinglePass = true`.
- Everything made by hand is `dispose()`d.
- React: a component asks the store for the one field it needs (`useOffice(s => s.floor)`); the world's digest at most 5 times a second and only when changed.
- State is changed only by `commands` (`view/commands.ts`) and by the owners of a field.

## Working side by side
Many people work in this folder at once, there is no git for it.
- **Write only the files that are yours** (your task lists them). If another's file must change, do not: say so in your report (file, what, why). You may read everything.
- A stub is a contract: keep its exported names and types; replace the body. If a type cannot work, say so in your report and choose the smallest addition.
- Never move, rename or delete another's files. Never touch `../vanilla/frontend`, `../backend`, `../tools`, the sample, `node_modules`, `package.json`. No git commands that write. Never publish or send anything.
- `npx tsc --noEmit -p .` shows everybody's errors: look at yours only (`| grep yourfolder`). Tests: `npx vitest run src/yourfolder`.
- To see your work in a browser: your own Vite on your own port (`npx vite --port 52xx --strictPort --bypass-lock`, stop it when done) or `npx vite build --outDir C:/.../scratchpad/yours`; a picture by `node tools/look.mjs URL FILE.png`. **Ports 5173 and 5180 are the owner's own servers: never stop them.** Stop only processes you started.
- The old site to compare with: `tools/lib/chrome.mjs` (`serve`, `chrome`), see `tools/parity.mjs`.
- **The owner works at this computer: keep it light.** At most 2 browsers and one dev server of yours at a time, shut them as soon as you have looked. Browsers only through `chrome()` of `tools/lib/chrome.mjs` (two tools at once on the whole machine, the others wait; it takes abandoned ones away), never by another way. No watch mode, no endless loops, no big suites again and again: run the tests of what you changed.
- Temporary files: your own subfolder of the scratchpad given in your task.
