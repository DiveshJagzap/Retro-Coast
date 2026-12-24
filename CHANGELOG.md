# Changelog

All notable changes to **RETRO COAST — KEY LENTO** are recorded here.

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
