# Retro Coast - Key Lento

Retro 16-bit style open-world browser game. Three.js r128, ES modules, Vite. Static hosting only.

## Run
```
npm install
npm run dev        # local dev server
npm run build      # production build in dist/
npm run preview    # serve the production build
npm run smoke      # headless smoke test (jsdom, stub renderer)
```
Deploy: GitHub Pages (push to `main`; workflow in `.github/workflows/deploy.yml`) or Netlify (`netlify.toml`). `base` is `./`, so sub-paths work.

## Layout (src/)
- `main.js` boot + frame loop; `core/` util, save, loader, assets, errors; `config/` map, vehicles, quality, textures, lighting, assets
- `engine/` renderer + procedural textures; `world/` geometry/collision, helpers, landmarks, world build, lighting
- `player/`, `camera/`, `npc/`, `characters/`, `vehicles/` (models, physics, traffic), `input/`, `audio/`, `game/`, `ui/`
- `public/assets/{textures,models,sprites,audio,fonts}` for external assets (listed in `config/assets.js`)
- `legacy/` the original single-file prototype, for reference

## Status
Migrated from the single file by AST extraction; no gameplay was rewritten. Stage 1-3 content is preserved.

Tested (headless, stub renderer): production build, dev-server module serving, and `npm run smoke` (boot, new game, walking, 24 valid vehicle spawns, 34 NPCs, traffic, enter/drive/exit, save, zero errors).
NOT tested: real GPU rendering, touch controls, audio output, performance on phones.

## Known limitations
- Landmark coordinates are still inside `world/landmarks.js` builder functions, not a data file. Map constants are in `config/map.js`.
- No area streaming, LOD or geometry merging yet (instancing and frustum culling are used). The module split is the groundwork for them.
- No external assets yet: all textures are procedural. Fonts load from Google Fonts.
