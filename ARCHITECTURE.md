# RETRO COAST — KEY LENTO: Architecture

Accurate snapshot of the repository's **current** architecture, plus the agreed target design for scaling up to a large connected open world with realistic retro models.

---

## 1. Tech Stack & Deployment
- **Engine:** Three.js `0.128.0` (WebGL)
- **Language:** JavaScript ES Modules (ES2018 build target), HTML5, CSS3
- **Audio:** Web Audio API (synthesized; external buffer loading ready in `AssetManager`)
- **Bundler:** Vite `^5.4.0` (`base: './'` for GitHub Pages sub-paths and Netlify)
- **Hosting:** GitHub Pages via `.github/workflows/deploy.yml` (push to `main`) and `netlify.toml`
- **Tests:** `tools/validate-data.mjs` (headless data checks), `tools/smoke.mjs` (jsdom + stub Three.js renderer)

## 2. Current Module Map
```text
index.html                      # DOM shell: canvas, loader, HUD, tabbed Settings/Controls, overlays
vite.config.js                  # base: './', target: 'es2018', manual chunk for three
.github/workflows/deploy.yml    # Auto-build & deploy to GitHub Pages
src/
├── main.js                     # Boot loader sequence, frame() loop, window.__rc debug handle
├── styles/main.css             # Retro cream/ink UI, hard pixel shadows, responsive mobile layout
├── core/
│   ├── util.js                 # $, PI, rnd, pick
│   ├── save.js                 # localStorage persistence (rcKL1, v1 schema)
│   ├── loader.js               # Step-based progress bar loader
│   ├── assets.js               # AssetManager (loads textures/audio; models NOT wired yet)
│   └── errors.js               # Fatal error box & global handlers
├── config/
│   ├── assets.js               # ASSET_MANIFEST (currently empty = fully procedural)
│   ├── lighting.js             # Day/golden/night color & intensity stops
│   ├── map.js                  # Re-exports RX, RZ, XS, shore, gF from data/key-lento
│   ├── quality.js              # HIGH / MEDIUM / LOW scale & shadow map sizes
│   ├── textures.js             # TD procedural texture palette definitions
│   └── vehicles.js             # VT vehicle stat table (8 classes)
├── data/key-lento/             # Separated Key Lento data (no rendering logic)
│   ├── index.js                # KEY_LENTO area bundle (chunkSize: 128)
│   ├── roads.js                # Island ellipse, highway, cross streets, coastal roads, bridges
│   ├── landmarks.js            # 12 starter landmarks & coordinates
│   ├── spawns.js               # Player start, parked vehicles, traffic lanes
│   ├── npcs.js                 # Palettes, 26 wanderers, 7 locals, Brian
│   └── vegetation.js           # Palm/oak/Poinciana counts & clear zones
├── engine/
│   ├── renderer.js             # WebGLRenderer, OrthographicCamera, sun/hemi lights, resize, setQ
│   └── textures.js             # Procedural 64×64 CanvasTexture generator & material cache
├── world/
│   ├── geometry.js             # Flat COL, NOGO, LM, WALK arrays + land()/walkable()/elev()
│   ├── helpers.js              # box(), plane(), sign(), wins(), door(), hip(), lot(), inst()
│   ├── landmarks.js            # Data-driven builders for Key Lento landmarks
│   ├── world.js                # Builds ocean, island, roads, bridges, landmarks, vegetation
│   └── lighting.js             # Time-of-day interpolation & sun follow
├── characters/person.js        # Modular box-limb person mesh & swing() animation
├── player/player.js            # Movement, acceleration, collision against COL & Veh.list
├── camera/camera.js            # Fixed angled orthographic follow cam with speed zoom-out
├── npc/npc.js                  # Sidewalk wandering NPCs + Brian
├── vehicles/
│   ├── models.js               # Box-primitive vehicle meshes & spawn()
│   ├── vehicles.js             # Driving physics, drift, bounce collision, recovery
│   └── traffic.js              # Simple E/W highway AI loop
├── input/
│   ├── controls.js             # Gamepad API reader (stick, D-pad, triggers, buttons) + layout switcher
│   └── input.js                # Keyboard + multitouch pointer events (stick, D-pad, steer, hold)
├── audio/audio.js              # Web Audio engine hum, bump SFX, ocean noise
├── game/game.js                # Start/pause/title/use/prompt/HUD speedometer/save
└── ui/
    ├── ui.js                   # Overlay control, uiSet(), toast(), FPS readout, auto-quality
    ├── bindings.js             # Wires all tabs, sliders, toggles, inline reset confirm, device events
    └── minimap.js              # Offscreen pre-rendered canvas minimap centered on player
```

## 3. Current Coordinate System
- Right-handed Y-up (Three.js default). `1 world unit ≈ 1 metre`.
- Current starter island spans roughly `x: [-155, +155]`, `z: [-68, +68]` (`310 m × 136 m`), ocean plane `600 m × 440 m`.
- Elevation `y = 0` is beach/base datum; ocean surface sits at `y = -0.3`; roads sit at `y = 0.06–0.10`.
- Highway runs east-west at `z = 0`; cross streets sit at `x = -110, -45, 25, 95`.

## 4. Known Gaps & Technical Limitations
1. **No GLTF/GLB model loader yet:** `src/config/assets.js` declares `models: {}`, but `AssetManager.load()` only handles `textures` and `audio`. Adding `GLTFLoader` is required to ship **realistic retro models**.
2. **Flat global collision arrays:** `COL`, `NOGO`, `WALK` are scanned linearly on every movement/physics step. Must be replaced with a spatial grid / per-chunk collider map before expanding the world.
3. **No world streaming / LOD / static batching:** Entire island renders in one pass with individual boxes + `EdgesGeometry` line segments (draw calls will balloon in a full metropolis).
4. **Fixed orthographic camera only:** Great for classic retro overview, but large skyscrapers and vertical cities benefit from a perspective third-person camera (with optional retro-angle toggle).
5. **No heightfield terrain:** Island is currently flat `ShapeGeometry` layers with discrete dock boxes.
6. **Traffic is single-road:** AI cars only loop straight east/west on the main highway.
7. **Legacy reference file:** `legacy/retro-coast-key-lento.html` is kept strictly as historical reference and is not imported by the build.
8. **External font dependency:** `Pixelify Sans` loads from Google Fonts with `"Courier New", ui-monospace, monospace` fallback if offline.

## 5. Target Architecture for Open-World Scale (Stages 2–18)
- **World Streaming:** Region divided into `128 m × 128 m` chunks (`cx, cz`), loading only active radius around camera/player and disposing far geometries/textures to protect mobile RAM.
- **Per-Chunk Data Files:** `src/data/<area>/` defines districts, terrain, road graph, and chunk manifests; large districts can live under `public/worlds/key-lento/` and stream via `fetch()` on demand.
- **Realistic Retro Models Pipeline:** Low-poly, accurately proportioned `.glb` models (consistent real-world scale, crisp nearest-neighbor/pixelated retro PBR/Lambert textures, clean silhouettes, optional subtle edge outlines for hero props only) with procedural box fallbacks when an asset fails to load.
- **Spatial Collision:** `ChunkManager.getCollidersNear(x, z, r)` returns only colliders inside the overlapping chunk cell(s).
- **Static Batching & LOD:** Merge static building geometry per material per chunk; swap distant chunks to simplified silhouette LODs.
