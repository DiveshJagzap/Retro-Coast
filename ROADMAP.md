# RETRO COAST — KEY LENTO: Development Roadmap (2.5D Pixel-Art Spec)

Blueprint for **RETRO COAST — KEY LENTO**, a browser-first, mobile-friendly **2.5D angled orthographic ("fake 2D") open-world action-adventure sandbox** built with **Three.js r128**, **ES Modules**, **Vite**, and **Web Audio API** (published via GitHub Pages).

---

## Core Visual & Technical Locks
- **Perspective:** Fixed-angle orthographic 2.5D top-down ("fake 2D").
- **Anti-Shimmer Pixelation:** Low internal render resolution upscaled via nearest-neighbor (`image-rendering: pixelated; crisp-edges`, `antialias: false`, `pixelRatio: 1`), with camera position snapped to **1-pixel increments** in screen space and shadow-texel snapping.
- **Shading & Palette:** Quantized **3-band toon lighting** (`TOON_BANDS = [76, 168, 255]`: Shadow / Mid-tone / Lit), **purple-tinted shadows** (never pure gray/black), crisp `#1b1024` outlines.
- **Hybrid Assets:** Detailed low-poly 3D models with pixel-art canvas textures for buildings, roads, props, and vehicles; **camera-facing 2D pixel billboard sprites** for characters, trees, and shrubs (with runtime mask recoloring for NPC variety).
- **Original Identity:** Original Key Lento geography, characters, businesses, and missions (no copied GTA maps, logos, characters, or copyrighted assets).

---

## Stage 1 – Project Audit & Foundation *(Done)*
- Vite multi-file setup, retro tabbed GUI (`GRAPHICS`, `CONTROLS`, `AUDIO`), Touch/Keyboard/Gamepad controls, GitHub Pages workflow, core docs (`ROADMAP.md`, `PROGRESS.md`, `ARCHITECTURE.md`, `CHANGELOG.md`).

## Stage 2 – Pixel-Snapped 2.5D Rendering Pipeline *(Verify Now)*
- **2.1** Low-res nearest-neighbor scaling (`px: 2 / 3 / 4`, `antialias: false`, `pixelRatio: 1`, `image-rendering: pixelated; crisp-edges`).
- **2.2** 1-pixel orthographic camera snapping (`src/camera/pixelSnap.js`, `src/camera/camera.js`) and shadow-texel snapping.
- **2.3** Quantized **3-band toon ramp** (`TOON_BANDS = [76, 168, 255]`) and **purple-tinted bounce shadows** (`src/config/lighting.js`, `src/world/lighting.js`).
- **Verify:** Zero pixel shimmer while panning/driving; crisp lit/mid/purple-shadow contrast.

## Stage 3 – Full Key Lento Map & Road Network (Data-First)
- **3.1** Expand starter `310 × 136 m` island to ~2× Key Lento strip in `src/data/key-lento/`: curved main highway with grassy medians, commercial strip, back-street residential & stilt waterfront houses, trailer park, north downtown block, harbor/marina/fenced boat yard, fish house, east seaplane pier, beach drop zone.
- **3.2** Add **`128 m` spatial chunking** and **per-chunk collision lookup** replacing flat `COL` scans.
- **3.3** Define road **lane splines** with curved intersection turns.
- **Verify:** `npm run validate` passes; full connected island is drivable.

## Stage 4 – Full Texture, Outline & Multi-Part 3D Asset Upgrade
- **4.1** Crisp `#1b1024` dark outlines around 3D buildings, cars, and props.
- **4.2** Procedural pixel canvas textures (`NearestFilter`, no mipmaps): asphalt with yellow double lines, white lane dashes, crosswalks, curbs, parking stalls; corrugated rusted metal roofs, wood decks/siding, brick/stucco walls, awnings, chain-link fences, shop signs; tufted grass, sandy driveways, concrete sidewalks, turquoise water.
- **4.3** Multi-part 3D vehicles (chassis, sloped windshields/windows, wheel arches & rimmed tires, headlights/taillights, grilles, bumpers, spoilers/stripes) for sedan, pickup, SUV, yellow taxi, muscle car, van, garbage truck, starter coupe, ice cream truck, hypercar, police cruiser, boat, and seaplane.
- **4.4** Props & dressing: power poles + sagging black overhead wires, street lamps, hydrants, benches, trash cans, mailboxes, orange/white barricades, basketball hoops, clotheslines, kayaks, junk cars.
- **4.5** See-through/dithered occlusion fade when player/car passes behind trees or tall buildings.
- **Verify:** Streets, buildings, and vehicles read as detailed retro 3D assets, not flat boxes.

## Stage 5 – Hybrid 2D Billboard Sprites & Mask Recoloring
- **5.1** Replace boxy characters/trees with camera-facing **2D pixel billboard sprites** (with outlines and purple shadows).
- **5.2** Implement runtime **pixel-mask recoloring** across 3 base bodies (regular guy, woman, larger person) with snap-on hair/hats/sunglasses to produce **34+ unique townspeople** + walk cycles.
- **5.3** Convert oaks, palms, shrubs, and grass tufts to crisp pixel billboards.
- **Verify:** 34+ distinct outlined townspeople with zero rotation distortion.

## Stage 6 – Vehicle Physics, Damage & Chain Reactions
- **6.1** Tune arcade handling/drift/weight per class.
- **6.2** Add **damage states** (HP loss → smoke + slower top speed → detachable parts → 0 HP fire → delayed explosion).
- **6.3** Add **chain-reaction explosions** igniting nearby vehicles, and **weighted procedural parking spawner** (rarity weights + retro color palettes).
- **Verify:** Crashes smoke, shed parts, explode, and ignite neighbors cleanly.

## Stage 7 – Spline Traffic, Pedestrian Graph & Police (1–6 Stars)
- **7.1** Traffic AI following lane splines with random curved intersection turns (occupied drivers trigger car theft).
- **7.2** Sidewalk/crosswalk/doorway pedestrian graph with dodging and witness panic.
- **7.3** Witness-scored **1–6 star wanted system** with flashing pixel star HUD:
  - **1 Star:** Foot arrest.
  - **2–5 Stars:** Lethal pursuit that blinks/clears out of LOS.
  - **6 Stars:** Permanent manhunt.
- **Verify:** Smooth traffic turns, sidewalk crowds, and accurate wanted tier escalation/clearing.

## Stage 8 – Combat, 16-Direction Aiming & Weapon Cards
- **8.1** **16-direction snapped weapon aiming** (mouse on desktop, right-side touch drag on mobile).
- **8.2** Arsenal: Fists, Pistol, SMG, Revolver, Shotgun, Rifle via retro **playing-card selector** (Damage, Fire Rate, Range bars).
- **8.3** Muzzle flashes, hit markers, impact puffs, micro screen shake.
- **Verify:** Punchy firing across all 16 directions on desktop and mobile.

## Stage 9 – Day/Night Cycle & Automatic Street Illumination
- **9.1** 20-minute 24-hour cycle shifting through daylight, warm sunset, and deep indigo/purple night.
- **9.2** Auto-activate streetlights, neon shop signs, marina turquoise lights, building windows, and vehicle headlights at dusk.
- **Verify:** Clear night readability without mobile FPS drops.

## Stage 10 – Missions, Dialogue & Pelican Seaplane
- **10.1** Modular mission state machine with objective text, retro mission banner cards (`Past Due — Brian`), waypoints, retries, and saved rewards.
- **10.2** **Rent Collection:** Knock on Dale's door → target flees in ice cream truck → chase & ram until he stops and pays.
- **10.3** **Air Drop:** Pick up cargo at trailer park → load into Pelican Seaplane at east pier → fly with arcade steering → drop cargo early for momentum onto beach target ring.
- **Verify:** Both missions complete cleanly and save cash/state to `localStorage`.

## Stage 11 – Audio, Mobile Optimization & Release
- **11.1** Full Web Audio SFX (RPM engine, tire screech, sirens, weapons, impacts, explosion, prop, footsteps, ocean/night ambience).
- **11.2** Performance pass (instancing, chunk culling/merging, texture batching, real Android FPS check).
- **11.3** Run full `npm run validate && npm run check:stage2 && npm run smoke && npm run build` and verify GitHub Pages deploy.
