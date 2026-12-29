# Changelog

All notable changes to **RETRO COAST — KEY LENTO** are recorded here.

## [0.7.0] — 2026-12-28 (Stage 5: Night Headlights, Brake Lights & Lamp Glow Pools + 52-Stage Roadmap)
### Added
- `src/world/nightLights.js` — shared additive/emissive materials (zero extra `PointLight`s for mobile FPS): radial warm street-lamp ground glow pools, elongated vehicle headlight beam cones, bright emissive headlight/taillight lenses, brake/reverse lens states, and `isNightHour()` / `computeNightFactor()` activating at `hour >= 18 || hour < 6` (with smooth 30-min twilight ramps).
- Saved full **52-stage roadmap** to `ROADMAP.md` and `PROGRESS.md` (Chapters 1–8, Stages 1–52).
### Changed
- `src/world/lighting.js` & `src/world/world.js` — wired `updateNightLights(h)` and `clearNightRefs()`.
- `src/world/landmarks.js` — upgraded street lamps with emissive `lampHead` material and one instanced `AdditiveBlending` ground glow pool mesh under every street lamp.
- `src/vehicles/models.js` & `src/vehicles/vehicles.js` — attached shared headlight beams, emissive headlight/taillight lenses, and toggleable brake/reverse taillight states + rear brake glow pools on all non-boat vehicles.
- `tools/smoke.mjs` — added `createRadialGradient`/`createLinearGradient` stub to Canvas 2D mock for headless jsdom boot.

## [0.6.0] — 2026-12-25 (Stage 4: PIXEL MODE Toggle, Mipmaps, Outlines, Textures, Multi-Part Vehicles & Props)
### Added
- `PIXEL MODE: OFF / ON` toggle (`#spix`) in Settings → GRAPHICS, persisted in `localStorage` (`rcKL1`), defaulting to `OFF` for crisp native DPR (`2.0 / 1.5 / 1.0`) readability on phones; `ON` caps pixelation at `px: 2` max (removed `px: 3` and `px: 4`).
- `src/world/props.js` — power poles with wooden crossarms and sagging black catenary overhead wires, fire hydrants, park benches, trash cans, mailboxes, orange/white barricades, basketball hoops, clotheslines, kayaks, junk cars, and Dot's Diner curved corrugated awning.
- `src/world/occlusion.js` — see-through occlusion fade system for Poinciana tree canopies and buildings (including roofs/awnings/signs) blocking the camera ray.
- Expanded vehicle roster in `src/config/vehicles.js` & `src/vehicles/models.js`: `taxi`, `muscle`, `van`, `garbage` (Key Lento Sanitation), detailed `super` hypercar, `pickup`, `suv`, `frosty`, `coupe`, `sedan`, `police`, `boat`, and multi-part Pelican Seaplane.
### Changed
- `src/engine/textures.js` & `src/config/textures.js` — eliminated all `Math.random()` noise speckles; added deterministic `128×128` retro textures (`asphalt`, `concrete`, soft tufted `grass`, `sand`, `brick`, `brickp`, `stucco`, corrugated rust `metalr`, `wood`, transparent chain-link `fence`, pixel-foam `water`) and `LinearMipmapLinearFilter` + `anisotropy: 4` when `PIXEL MODE: OFF` (`NearestFilter` on `magFilter` and 3-band toon ramp).
- `src/engine/renderer.js`, `src/camera/camera.js`, `src/styles/main.css` — zoomed camera closer (`H = 14.5 * fov/100`), snug `SHADOW_SPAN = 68` texel snapping, 1-pixel snap only in `PIXEL MODE: ON`, default `image-rendering: auto` (`#gl.pixel-mode` sets `pixelated; crisp-edges`).
- `src/world/helpers.js`, `src/world/landmarks.js`, `src/world/world.js` — crisp `256px` outlined shop signs (`MULLET'S`, `SHRIMP & BOATS`, `EAT`, `THRIFT`, `PAWN`, `VIDEO`, `LAUNDRY`), framed mullion windows, zebra crosswalks, chain-link boat yard fence, and sidewalk-aligned standing NPCs.
- `tools/check-stage2.mjs` — updated assertions for `PIXEL MODE: OFF / ON`, `px: 2` max, zero `Math.random()` speckle, and mipmap switching.

## [0.5.0] — 2026-12-24 (Stage 3: Expanded Key Lento Map, 128 m Spatial Chunking & Lane Splines)
### Added
- `src/data/key-lento/splines.js` — headless road lane spline graph (`96` directed segments, `18` nodes, `48` quadratic Bezier curved intersection turns) with `sampleQuadBezier()`, `samplePolyline()`, `buildRoadGraph()`, and `getNextSegments()`.
- `src/world/chunks.js` — `128 m` spatial `ChunkGrid` for deduplicated per-chunk collision & nogo lookup.
- Expanded Key Lento districts: 4-shop strip mall (`THRIFT`, `PAWN`, `VIDEO`, `LAUNDRY`), `north-downtown-block` (5 buildings), `trailer-park-spur` side street (8 trailers), 12 residential houses + 4 `waterfront-stilt-houses`, fenced marina `boatYard` (`SHRIMP & BOATS`), expanded `marina` piers over water, `beach-drop-zone`, and connected `fishHouse` walkway.
### Changed
- `src/data/key-lento/roads.js` — expanded island to `620 × 272 m` (`rx: 310, rz: 136`, `oceanW: 1120, oceanD: 760`), added smooth curved main highway (`highwayZ`, `highwaySlope`), 6 cross streets, coastal/loop roads, and repositioned bridges.
- `src/world/world.js` — builds curved highway ribbon, medians, yellow double center lines, dashes, and sidewalks; rebuilds `colChunks` / `nogoChunks`.
- `src/world/geometry.js`, `src/player/player.js`, `src/vehicles/vehicles.js` — switched player/vehicle collision checks to `queryCols()` spatial chunk lookup and dynamic ocean bounds.
- `src/vehicles/traffic.js` & `src/npc/npc.js` — aligned highway traffic and sidewalk wanderers to `highwayZ(x)` with tangent headings; expanded to `36` vehicles and `50` NPCs.
- `src/ui/minimap.js` — rescaled offscreen minimap (`0.5 px/m`) to show the full ~2× island, curved highway, boat yard, and drop zone.
- `tools/validate-data.mjs` — expanded to `13` checks covering `~2×` scale, curved highway, landmarks, `roadGraph`, `ChunkGrid`, and water placements.

## [0.4.5] — 2026-12-24 (Stage 2 Polish & GitHub Pages Push)
### Added
- `public/favicon.svg` linked in `index.html` (`./favicon.svg`).
### Changed
- `src/config/lighting.js` & `src/engine/renderer.js` — tuned daylight/sunset sun intensity (`D: 0.78`, `G: 0.74`) and deepened cool-violet purple shadow bounce (`0x4f2b82`).
- `src/ui/ui.js` — softened `AUTO Q` drop threshold (`fpsNow < 26`, `lw >= 6`).
- `src/main.js` & `tools/smoke.mjs` — clamped `dt >= 0` and switched smoke pump to monotonic virtual clock.
### Removed
- Duplicate `retro-coast-stage2.zip` from repo root.

## [0.4.4] — 2026-12-22 (Stage 2: Pixel-Snapped 2.5D Rendering Pipeline)
### Added
- `src/camera/pixelSnap.js` — pure-math `computeOrthoBasis()` and `snapTargetToGrid()` for 1-pixel orthographic camera snapping (anti-shimmer).
- `tools/check-stage2.mjs` (`npm run check:stage2`) — pure-Node verification for pixel tiers, 3-band toon ramp, purple shadow bounce stops, camera-snap math, and renderer/CSS flags.
### Changed
- `src/config/quality.js` — integer pixel-grid tiers (`HIGH: px 2`, `MEDIUM: px 3`, `LOW: px 4`) with matched shadow-map sizes (`1024 / 512 / 256`).
- `src/config/lighting.js` & `src/world/lighting.js` — added index-5 purple-tinted shadow bounce ground colors across all time-of-day stops with smooth interpolation.
- `src/engine/renderer.js` — `antialias: false`, `setPixelRatio(1)`, internal low-res buffer (`renderState`, min `160×90`), far plane `160`, purple hemi ground default (`0x5a3e85`).
- `src/engine/textures.js` — switched `TM.m()` to `MeshToonMaterial` with 3-band nearest-neighbor `DataTexture` (`TOON_BANDS = [76, 168, 255]`), disabled mipmaps/anisotropy on procedural textures, and darkened grid lines with purple ink (`#1b1024`).
- `src/camera/camera.js` — fixed angled orthographic offset `(28, 34, 28)`, smooth follow target snapped to 1-pixel world increments (`CamC.snap = true`), and shadow-texel snapping for `sun.target`.
- `src/styles/main.css` — added `image-rendering: crisp-edges` alongside `image-rendering: pixelated` on `#gl`.
- `PROGRESS.md` & `ROADMAP.md` — reconciled stage numbering (1–10) and recorded honest static vs. device verification status.

## [0.4.3] — 2026-12-22 (GDD Alignment: 2.5D Pixel-Snapped Spec)
### Changed
- `ROADMAP.md` — realigned all development stages to the user's **2.5D angled orthographic pixel-art GDD** (1-pixel camera snapping, quantized 3-band shading with purple-tinted shadows, hybrid 3D + mask-recolored 2D billboard sprites, spline traffic, 1–6 star wanted system, vehicle damage/chain-reaction explosions, 16-direction aiming, and Rent Collection / Air Drop missions).

## [0.4.2] — 2026-12-22 (Stage 1: Project Audit & Development Foundation)
### Added
- `ROADMAP.md`, `PROGRESS.md`, `ARCHITECTURE.md`, and `CHANGELOG.md`.
### Changed
- `README.md` — updated stale note about landmark coordinates and linked docs.

## [0.4.1] — 2026-12-20 (Retro GUI & All-Device Controls Pass)
### Added
- Tabbed Settings (`GRAPHICS`, `CONTROLS`, `AUDIO`), tabbed Controls Guide (`TOUCH`, `KEYBOARD`, `GAMEPAD`), D-Pad, steer arrows, `BRK` handbrake, speedometer/HP bar, FPS badge, swap sides, haptics, opacity/deadzone/HUD scale sliders, inline Reset Progress confirm, and `.github/workflows/deploy.yml`.
### Fixed
- Resolved duplicate `smv` DOM ID (`swlk`) and cleared stuck touch/keyboard inputs on blur/pause/title.

## [0.4.0] — Earlier (Phase A Step 1: Data Split & Vite Migration)
### Added
- `src/data/key-lento/` data modules and `tools/validate-data.mjs`.
