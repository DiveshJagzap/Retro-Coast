# Retro Coast — Key Lento

A growing 3D open-world browser game built with **Three.js r128**, **JavaScript ES Modules**, **Vite**, and the **Web Audio API**, targeting **realistic retro models** and smooth play across Android, iOS, and desktop browsers.

## Documentation
- [`ROADMAP.md`](ROADMAP.md) — 52-stage cross-platform development plan and milestones
- [`PROGRESS.md`](PROGRESS.md) — honest current status & verification matrix
- [`ARCHITECTURE.md`](ARCHITECTURE.md) — module map, coordinate system, gaps, and target streaming design
- [`CHANGELOG.md`](CHANGELOG.md) — release and stage history

## Commands
```bash
npm install        # install Vite, Three.js, jsdom
npm run dev        # local dev server
npm run validate   # validate src/data/key-lento/ data files
npm run smoke      # headless smoke test (jsdom + stub renderer)
npm run build      # production build in dist/
npm run preview    # serve dist/ locally
```

## Hosting
- **AI Studio (`retro-coast.ai.studio`):** Live workspace and published web build update directly here.
- **GitHub / Pages:** Push via AI Studio's GitHub sync panel when you want to mirror changes to GitHub.
- **Netlify:** configured via `netlify.toml`.
- `vite.config.js` uses `base: './'` so sub-paths work cleanly.

## Layout
- `src/data/key-lento/` — area data (roads, bridges, landmarks, spawns, NPCs, vegetation)
- `src/` — modular engine, renderer, world builder, player, camera, vehicles, input, audio, retro GUI
- `public/assets/` — external textures, models, sprites, audio, fonts (loaded with fallbacks)
- `tools/` — headless validation and smoke tests
- `legacy/` — original single-file reference prototype (not used in build)
