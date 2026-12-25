# RETRO COAST — KEY LENTO: Progress Tracker

Honest status of every stage in the locked **11-stage 2.5D pixel-art roadmap** (`ROADMAP.md`).

| Stage | Name | Status | Summary |
|---:|---|---|---|
| 1 | Project Audit & Foundation | **DONE** | Audited entire Vite repo, retro tabbed GUI, and all-device controls. Locked GitHub Pages workflow and core docs (`ROADMAP.md`, `PROGRESS.md`, `ARCHITECTURE.md`, `CHANGELOG.md`). |
| 2 | Pixel-Snapped 2.5D Rendering Pipeline | **DONE (pushed `4e3dc18`)** | Low-res internal rendering (`px: 2 / 3 / 4`, `antialias: false`, `pixelRatio: 1`) with nearest-neighbor upscaling, 1-pixel camera snapping, shadow-texel snapping, 3-band toon shading (`TOON_BANDS = [76, 168, 255]`), tuned daylight/sunset intensity, deeper purple shadow bounce (`0x4f2b82`), retro `favicon.svg`, softened `AUTO Q`, and duplicate root zip removed. |
| 3 | Full Key Lento Map & Road Network (Data-First) | **DONE (pushed `d3dd5a5`)** | Expanded island to `620 × 272 m` (~2×) with curved main highway, 6 cross streets, coastal loops, trailer park side street (8 trailers), 4-shop strip mall, north downtown block (5 buildings), 12 houses + 4 waterfront stilt houses, fenced boat yard + marina, fish house + walkway, east seaplane pier, beach drop zone, `128 m` spatial chunking, lane spline graph (`96` segments, `48` Bezier turns), shoreline car-wedge fix, and toned-down awning/fence colors. |
| 4 | Full Texture, Outline & Multi-Part 3D Asset Upgrade | **VERIFIED (pushing to `main`)** | Added `PIXEL MODE: OFF / ON` toggle in Settings → GRAPHICS (default `OFF`, sharp native DPR `2.0 / 1.5 / 1.0`, `LinearMipmapLinearFilter` + `anisotropy: 4`; `ON` capped at `px: 2` max with `image-rendering: pixelated; crisp-edges`). Removed all `Math.random()` speckle noise; added deterministic `128×128` retro textures (`asphalt`, `concrete`, soft tufted `grass`, `sand`, `brick`, `brickp`, `stucco`, corrugated rust `metalr`, `wood`, transparent chain-link `fence`, pixel-foam `water`), crisp `#1b1024` outlines, `256px` signs (`DOT'S DINER`, `EAT`, `THRIFT`, `PAWN`, `VIDEO`, `LAUNDRY`, `SHRIMP & BOATS`, `MULLET'S`), tighter orthographic zoom (`14.5`), zebra crosswalks, all 12 multi-part 3D vehicle classes + Pelican Seaplane, props + sagging catenary wires, and see-through occlusion fade (`src/world/occlusion.js`). |
| 5 | Hybrid 2D Billboard Sprites & Mask Recoloring | NOT STARTED *(awaiting confirmation)* | Characters/trees are currently procedural 3D boxes/instances; camera-facing 2D pixel billboard sprites with runtime mask recoloring (3 base bodies → 34+ townspeople + walk cycles) and pixel tree/shrub billboards are planned next. |
| 6 | Vehicle Physics, Damage & Chain Reactions | PARTIAL | 12 multi-part vehicle classes (`sedan`, `coupe`, `super`, `taxi`, `muscle`, `pickup`, `suv`, `van`, `garbage`, `frosty`, `police`, `boat`), arcade handling, drift, basic HP damage, shoreline push-back recovery, and enter/exit exist. Tuning, smoke/detachable parts/fire/delayed explosions, chain reactions, and weighted parking spawner remain. |
| 7 | Spline Traffic, Pedestrian Graph & Police (1–6 Stars) | PARTIAL | 50 NPCs (38 curved-sidewalk wanderers + 11 sidewalk locals + Brian) and curved-highway AI traffic across 9 vehicle types exist. Lane-spline intersection-turning AI, sidewalk/crosswalk/doorway graph, dodging/witness panic, and 1–6 star flashing pixel wanted system remain. |
| 8 | Combat, 16-Direction Aiming & Weapon Cards | NOT STARTED | No combat loop, 16-direction snapped aim sprites, playing-card weapon selector (`Fists`, `Pistol`, `SMG`, `Revolver`, `Shotgun`, `Rifle`), muzzle flash, hit markers, or screen shake yet. |
| 9 | Day/Night Cycle & Automatic Street Illumination | PARTIAL | 24-hour clock and smooth sky/sun/hemi interpolation (with deep indigo/purple nights) exist. Automatic streetlights, neon shop signs, marina lights, building windows, and vehicle headlights remain. |
| 10 | Missions, Dialogue & Pelican Seaplane | NOT STARTED | Brian stands at `(14, -15)` and detailed multi-part Pelican Seaplane sits over water at `(318, -28)`. Mission state machine, retro banner cards (`Past Due — Brian`), Rent Collection, and Air Drop missions remain. |
| 11 | Audio, Mobile Optimization & Release | PARTIAL | Basic Web Audio SFX, retro tabbed GUI (`GRAPHICS/CONTROLS/AUDIO`), `PIXEL MODE: OFF / ON`, Gamepad/Touch/Keyboard controls, and `.github/workflows/deploy.yml` exist. Full SFX, instancing/chunk culling/batching, real Android FPS check, and final release checks remain. |

## Verification Status (Honest)
- **Stage 3 (pushed `d3dd5a5` to `main`):**
  - `npm run validate` (13/13), `npm run check:stage2` (6/6), `npm run smoke` (13/13), `npm run build` — all PASS; `dist/index.html` uses only relative paths.
- **Stage 4 & `PIXEL MODE` pass:**
  - `npm run validate` (13/13), `npm run check:stage2` (6/6 updated for `PIXEL MODE: OFF/ON`, `px: 2` max, zero `Math.random()`, `LinearMipmapLinearFilter`), `npm run smoke` (13/13, `37` vehicles cleanly spawned), `npm run build` (48 modules) — all PASS.
  - Headless Chromium visual check (`1280×720`) confirmed `PIXEL MODE: OFF` (`1280×720`, sharp outlines, zero speckle dots, crisp `EAT`/`THRIFT`/`PAWN`/`VIDEO`/`LAUNDRY`/`BRIAN` signs, detailed multi-part cars, sagging catenary overhead wires) and `PIXEL MODE: ON` (`640×360`, `.pixel-mode`).
  - Post-screenshot fixes applied: fixed Dot's Diner `curvedAwning` rotation & overhang, softened grass turf contrast, registered building roofs/awnings/signs in `Occlusion.register()`, nudged standing strip NPCs onto sidewalks (`z = -10.8`), raised crosswalk stripes (`y = 0.118`), and widened occlusion fade corridor.
- **Still pending / real-device checks:**
  - Real Android/iOS GPU FPS & crispness check of `PIXEL MODE: OFF` (default) on phone screen after Pages deploy.

## Immediate Next Milestone
Confirm Stage 4 visual polish on device via GitHub Pages, then begin **Stage 5 – Hybrid 2D Billboard Sprites & Mask Recoloring**.
