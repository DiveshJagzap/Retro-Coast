# RETRO COAST — KEY LENTO: Progress Tracker

Honest status of every stage in the locked **11-stage 2.5D pixel-art roadmap** (`ROADMAP.md`).

| Stage | Name | Status | Summary |
|---:|---|---|---|
| 1 | Project Audit & Foundation | **DONE** | Audited entire Vite repo, retro tabbed GUI, and all-device controls. Locked GitHub Pages workflow and core docs (`ROADMAP.md`, `PROGRESS.md`, `ARCHITECTURE.md`, `CHANGELOG.md`). |
| 2 | Pixel-Snapped 2.5D Rendering Pipeline | **DONE (pushed `4e3dc18`)** | Low-res internal rendering (`px: 2 / 3 / 4`, `antialias: false`, `pixelRatio: 1`) with nearest-neighbor upscaling, 1-pixel camera snapping, shadow-texel snapping, 3-band toon shading (`TOON_BANDS = [76, 168, 255]`), tuned daylight/sunset intensity, deeper purple shadow bounce (`0x4f2b82`), retro `favicon.svg`, softened `AUTO Q`, and duplicate root zip removed. |
| 3 | Full Key Lento Map & Road Network (Data-First) | **VERIFIED (ready for Stage 4)** | Expanded island from `310 × 136 m` to `620 × 272 m` (~2×) with curved main highway (`highwayZ`/`highwaySlope`), 6 cross streets, coastal loops, trailer park side street (8 trailers), 4-shop strip mall (`THRIFT`/`PAWN`/`VIDEO`/`LAUNDRY`), north downtown block (5 buildings), 12 houses + 4 waterfront stilt houses, fenced boat yard + marina, fish house + walkway, east seaplane pier, and beach drop zone. Added `128 m` spatial chunk grid (`src/world/chunks.js`) wired into player/vehicle collisions and headless lane spline graph (`96` segments, `48` curved Bezier turns). |
| 4 | Full Texture, Outline & Multi-Part 3D Asset Upgrade | NOT STARTED *(awaiting confirmation)* | Upgrade from flat placeholder blocks to crisp `#1b1024` outlines, procedural pixel canvas textures (`NearestFilter`, no mipmaps), multi-part 3D vehicles, street props/wires, and see-through/dithered tree/building occlusion fade. |
| 5 | Hybrid 2D Billboard Sprites & Mask Recoloring | NOT STARTED | Characters/trees are currently procedural 3D boxes/instances; camera-facing 2D pixel billboard sprites with runtime mask recoloring (3 base bodies → 34+ townspeople + walk cycles) and pixel tree/shrub billboards are planned here. |
| 6 | Vehicle Physics, Damage & Chain Reactions | PARTIAL | 8 starter vehicle classes (`sedan`, `coupe`, `super`, `pickup`, `suv`, `frosty`, `police`, `boat`), arcade handling, drift, basic HP damage, and enter/exit exist. Tuning, smoke/detachable parts/fire/delayed explosions, chain reactions, and weighted parking spawner remain. |
| 7 | Spline Traffic, Pedestrian Graph & Police (1–6 Stars) | PARTIAL | 50 NPCs (38 curved-sidewalk wanderers + 11 locals + Brian) and curved-highway AI traffic exist. Lane-spline intersection-turning AI, sidewalk/crosswalk/doorway graph, dodging/witness panic, and 1–6 star flashing pixel wanted system remain. |
| 8 | Combat, 16-Direction Aiming & Weapon Cards | NOT STARTED | No combat loop, 16-direction snapped aim sprites, playing-card weapon selector (`Fists`, `Pistol`, `SMG`, `Revolver`, `Shotgun`, `Rifle`), muzzle flash, hit markers, or screen shake yet. |
| 9 | Day/Night Cycle & Automatic Street Illumination | PARTIAL | 24-hour clock and smooth sky/sun/hemi interpolation (with deep indigo/purple nights) exist. Automatic streetlights, neon shop signs, marina lights, building windows, and vehicle headlights remain. |
| 10 | Missions, Dialogue & Pelican Seaplane | NOT STARTED | Brian stands at `(14, -15)` and Pelican Seaplane sits over water at `(318, -28)`. Mission state machine, retro banner cards (`Past Due — Brian`), Rent Collection, and Air Drop missions remain. |
| 11 | Audio, Mobile Optimization & Release | PARTIAL | Basic Web Audio SFX, retro tabbed GUI (`GRAPHICS/CONTROLS/AUDIO`), Gamepad/Touch/Keyboard controls, and `.github/workflows/deploy.yml` exist. Full SFX, instancing/chunk culling/batching, real Android FPS check, and final release checks remain. |

## Verification Status (Honest)
- **Stage 2 polish (pushed `4e3dc18` to `main`):**
  - `npm run validate && npm run check:stage2 && npm run smoke && npm run build` — all PASS.
  - `public/favicon.svg` returns `200 image/svg+xml` from Vite (`favicon.ico` 404 gone).
- **Stage 3 (local working tree):**
  - `npm run validate` — PASS (13/13: `620×272 m`, 6 cross streets, curved highway, `96` segments / `48` curved Bezier turns, `ChunkGrid` deduplication, water checks for seaplane/fish house/boat).
  - `npm run check:stage2` — PASS (6/6).
  - `npm run smoke` — PASS (13/13: `36` vehicles cleanly spawned, `50` NPCs, traffic moves, enter/drive/exit works, zero runtime errors).
  - `npm run build` — PASS (`46` modules, `dist/` built cleanly).
  - Headless Chromium check (`1280×720`, `HIGH` `640×360`, `AUTO Q: OFF`) — verified warm cream diner walls & concrete with cool-violet shadows (note: flat sunlit top of strip-mall white awning & picket fence still near white), smooth walking/driving (`42–69 KM/H`), minimap tracking across the expanded island, connected curved avenue/cross-streets/bridges, and night indigo lighting (`20:54`). Zero JS/WebGL/shader errors.
- **Still pending / real-device checks:**
  - Real Android/iOS GPU FPS & touch/gamepad ergonomics
  - Live motion shimmer inspection by human eyes on phone screen.

## Immediate Next Milestone
Confirm Stage 3 sign-off (and whether to commit & push Stage 3 to `main`), then begin **Stage 4 – Full Texture, Outline & Multi-Part 3D Asset Upgrade**.
