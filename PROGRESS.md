# RETRO COAST — KEY LENTO: Progress Tracker

Honest status of every stage in the locked **11-stage 2.5D pixel-art roadmap** (`ROADMAP.md`).

| Stage | Name | Status | Summary |
|---:|---|---|---|
| 1 | Project Audit & Foundation | **DONE** | Audited entire Vite repo, retro tabbed GUI, and all-device controls. Locked GitHub Pages workflow and core docs (`ROADMAP.md`, `PROGRESS.md`, `ARCHITECTURE.md`, `CHANGELOG.md`). |
| 2 | Pixel-Snapped 2.5D Rendering Pipeline | **VERIFIED (ready for Stage 3)** | Low-res internal rendering (`px: 2 / 3 / 4`, `antialias: false`, `pixelRatio: 1`) with nearest-neighbor upscaling (`image-rendering: pixelated; crisp-edges`). Verified in Chromium (`1280×720`): `HIGH` `640×360`, `MEDIUM` `427×240`, `LOW` `320×180`, 3-band toon shading (`TOON_BANDS = [76, 168, 255]`), purple/slate-violet shadows, zero WebGL/shader errors. Note: late-afternoon sunlit whites are slightly bright, and real mobile GPU FPS still needs an on-device check. |
| 3 | Full Key Lento Map & Road Network (Data-First) | NOT STARTED *(awaiting confirmation)* | Current map is still the starter `310 × 136 m` elliptical island (`src/data/key-lento/`). Expand to ~2× Key Lento strip with `128 m` spatial chunking, per-chunk collisions, and curved lane splines next. |
| 4 | Full Texture, Outline & Multi-Part 3D Asset Upgrade | NOT STARTED | Upgrade from flat placeholder blocks to crisp `#1b1024` outlines, procedural pixel canvas textures (`NearestFilter`, no mipmaps), multi-part 3D vehicles, street props/wires, and see-through/dithered tree/building occlusion fade. |
| 5 | Hybrid 2D Billboard Sprites & Mask Recoloring | NOT STARTED | Characters/trees are currently procedural 3D boxes/instances; camera-facing 2D pixel billboard sprites with runtime mask recoloring (3 base bodies → 34+ townspeople + walk cycles) and pixel tree/shrub billboards are planned here. |
| 6 | Vehicle Physics, Damage & Chain Reactions | PARTIAL | 8 starter vehicle classes (`sedan`, `coupe`, `super`, `pickup`, `suv`, `frosty`, `police`, `boat`), arcade handling, drift, basic HP damage, and enter/exit exist. Tuning, smoke/detachable parts/fire/delayed explosions, chain reactions, and weighted parking spawner remain. |
| 7 | Spline Traffic, Pedestrian Graph & Police (1–6 Stars) | PARTIAL | 34+ townspeople (simple sidewalk patrol) and 12 highway-loop AI cars exist. Spline intersection turns, sidewalk/crosswalk/doorway graph, dodging/witness panic, and 1–6 star flashing pixel wanted system remain. |
| 8 | Combat, 16-Direction Aiming & Weapon Cards | NOT STARTED | No combat loop, 16-direction snapped aim sprites, playing-card weapon selector (`Fists`, `Pistol`, `SMG`, `Revolver`, `Shotgun`, `Rifle`), muzzle flash, hit markers, or screen shake yet. |
| 9 | Day/Night Cycle & Automatic Street Illumination | PARTIAL | 24-hour clock and smooth sky/sun/hemi interpolation (now including purple shadow bounce) exist. Automatic streetlights, neon shop signs, marina lights, building windows, and vehicle headlights remain. |
| 10 | Missions, Dialogue & Pelican Seaplane | NOT STARTED | Brian stands at `(14, -15)` and Pelican Seaplane is static at `(154, -32)`. Mission state machine, retro banner cards (`Past Due — Brian`), Rent Collection, and Air Drop missions remain. |
| 11 | Audio, Mobile Optimization & Release | PARTIAL | Basic Web Audio SFX, retro tabbed GUI (`GRAPHICS/CONTROLS/AUDIO`), Gamepad/Touch/Keyboard controls, and `.github/workflows/deploy.yml` exist. Full SFX, instancing/chunk culling/batching, real Android FPS check, and final release checks remain. |

## Verification Status (Honest)
- **Verified in this environment:**
  - `npm install` — PASS (69 packages installed)
  - `npm run validate` — PASS (9/9 Key Lento data checks)
  - `npm run check:stage2` — PASS (6/6 pixel tiers, 3-band toon ramp, purple shadow bounce, `pixelSnap` zero-drift math, renderer/CSS flags)
  - `npm run smoke` — PASS (13/13 after clamping `dt >= 0` in `src/main.js` and switching `tools/smoke.mjs` to a monotonic virtual clock)
  - `npm run build` — PASS (`dist/` built with Vite 5.4.21, 44 modules)
  - Headless Chromium visual check at `http://127.0.0.1:5173` (`1280×720`) — PASS: crisp nearest-neighbor scaling (`HIGH` `640×360`, `MEDIUM` `427×240`, `LOW` `320×180`), visible 3-band toon shading, cool purple/slate-violet cast shadows, player movement, Pause/Settings tabs (`GRAPHICS`, `CONTROLS`, `AUDIO`), and Controls Guide (`TOUCH`, `KEYBOARD`, `GAMEPAD`), zero WebGL/shader errors (only missing `favicon.ico` 404/403).
- **Still pending / real-device checks:**
  - Real Android/iOS GPU FPS & touch/gamepad ergonomics
  - Live motion shimmer inspection by human eyes on phone screen (sandbox browser captures still screenshots, not continuous video)
  - Optional tuning: late-afternoon sunlit whites (`#ffffff` walls/sidewalks/concrete) are slightly overexposed around `16:14–17:01`.

## Immediate Next Milestone
Confirm Stage 2 visual sign-off (and whether to slightly lower late-afternoon sunlight intensity / deepen purple shadow tint first), then begin **Stage 3** (expanded ~2× Key Lento map + `128 m` spatial chunking + lane splines).
