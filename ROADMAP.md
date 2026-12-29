# RETRO COAST — KEY LENTO: 52-Stage Roadmap

Master development roadmap for **RETRO COAST — KEY LENTO**.

## Core Rules (Applies to Every Stage)
- **Original Identity:** Original Key Lento geography, characters, businesses, and stories (no copied GTA maps, names, logos, or copyrighted assets).
- **Stack:** Multi-file Vite + Three.js r128 + ES modules + Web Audio API, deployed via `.github/workflows/deploy.yml` (`base: './'`) to GitHub Pages. Never collapse into a single HTML file.
- **Visual Lock:** Angled orthographic 2.5D view, 3-band toon lighting (`[76, 168, 255]`), cool-violet purple bounce shadows, `#1b1024` outlines, clean non-noisy textures with mipmaps, `PIXEL MODE: OFF` default (`ON` = `px: 2` max + 1-pixel camera snap).
- **One Job Per Stage:** Run `npm run validate && npm run check:stage2 && npm run smoke && npm run build`, verify, commit, and push to `main` after each stage.

---

## Chapter 1 — Foundation & Visual Look (Complete)

- **Stage 1 — Project Audit & Foundation** *(DONE)*
  - Multi-file Vite setup, retro cream-and-ink tabbed GUI (`GRAPHICS`, `CONTROLS`, `AUDIO`), Touch/Keyboard/Gamepad controls, core docs (`ROADMAP.md`, `PROGRESS.md`, `ARCHITECTURE.md`, `CHANGELOG.md`), and GitHub Pages workflow.
- **Stage 2 — 2.5D Renderer, Toon Lighting & PIXEL MODE** *(DONE — `4e3dc18`, `8fe2a02`)*
  - `src/camera/pixelSnap.js`, 3-band `MeshToonMaterial`, purple shadow bounce, `PIXEL MODE: OFF / ON` toggle in Settings (`#spix`, saved in `rcKL1`), `LinearMipmapLinearFilter` anti-shimmer fix, and closer mobile camera framing.
- **Stage 3 — Expanded Key Lento Map, Chunking & Splines** *(DONE — `d3dd5a5`)*
  - `620×272 m` island, curved main highway with grassy medians, 6 cross streets, residential/trailer park/downtown/marina/fish house/seaplane pier/beach drop zone, `128 m` `ChunkGrid` collision, and `roadGraph` (`96` segments, `48` curved Bezier turns).
- **Stage 4 — Textures, Outlines, First 12 Cars & Props** *(DONE — `8fe2a02`)*
  - Clean `128×128` textures + `#1b1024` outlines, `256px` signs & crosswalks, 12 multi-part 3D vehicle classes + Pelican Seaplane, power poles with sagging wires, street furniture, and `Occlusion` see-through fade behind trees/buildings.

---

## Chapter 2 — Night Feel, Driving Polish, Map & GPS

- **Stage 5 — Night Headlights, Brake Lights & Lamp Glow Pools**
  - **Build:** Brighten vehicle headlights and brake/reverse taillights automatically when `hour >= 18 || hour < 6`; add cheap additive/emissive ground glow pools under street lamps (no heavy point lights).
  - **Verify:** Night driving clearly lights roads and cars with steady mobile FPS.
- **Stage 6 — Camera Look-Ahead & Exhaust/Drift Dust**
  - **Build:** Smooth velocity-based camera look-ahead offset when driving so you see farther down the highway on a phone screen; spawn lightweight pixel dust/exhaust puffs when accelerating hard, braking, or drifting.
  - **Verify:** High-speed driving feels responsive without camera snapping or jitter.
- **Stage 7 — Tap-to-Open Full Map Overlay**
  - **Build:** Tapping the corner minimap (or pressing `M`) opens a full-screen retro Key Lento map canvas supporting drag-to-pan, pinch/button zoom, district names (Downtown, Trailer Park, Marina, Commercial Strip, Seaplane Pier, Beach), and landmark icons.
  - **Verify:** Smooth touch pan/zoom on phone and clean close back to gameplay.
- **Stage 8 — Tap-to-Set GPS Waypoint & Road Routing**
  - **Build:** Tap anywhere on the full map (or pick a landmark) to drop a waypoint pin. Run shortest-path routing across the Stage 3 `roadGraph`, draw the GPS line on both the full map and corner minimap, display distance in meters, and auto-clear on arrival.
  - **Verify:** Route follows roads around intersections and clears cleanly when reached.

---

## Chapter 3 — 40+ Pixel Billboard Characters & Foliage

- **Stage 9 — Player (Jason) 2D Pixel Billboard Sprite**
  - **Build:** Replace the boxy 3D player with a crisp camera-facing 2D pixel sprite (`33572.jpg`: white tank top, blue jeans, brown hair, `#1b1024` outline, grounded purple oval shadow) with idle, front/back, and side walk animation frames.
  - **Verify:** Sharp outline in both `PIXEL MODE: OFF` and `ON`, facing cleanly with movement direction.
- **Stage 10 — Pixel-Mask Recolor Engine**
  - **Build:** Offscreen canvas mask recolor system (`src/sprites/npcSprites.js`) using 3 base bodies (regular guy, woman, larger person). Repaint shirt, arms (skin-tone = tank top), shorts/pants, shoes, and skin tone across 3 lighting bands, plus snap-on modular hair, hats, and sunglasses.
  - **Verify:** Zero blur (`NearestFilter` + `alphaTest`), generates varied sprites with minimal memory.
- **Stage 11 — Full 40+ Character Roster Catalog**
  - **Build:** Define 40+ curated preset characters in `src/data/key-lento/npcs.js`: beachgoers, retirees, tourists, shop clerks, diner staff, mechanics, fishers, dock workers, bikers, construction crew, runners, street officers, traffic cops, SWAT, Brian, Dale, and story NPCs.
  - **Verify:** At least 40 visibly distinct outlined townspeople patrol sidewalks across districts.
- **Stage 12 — 2D Pixel Billboard Trees, Palms & Shrubs**
  - **Build:** Upgrade oaks, Poinciana trees, palms, shrubs, and grass tufts to crisp outlined pixel-art billboards. Keep `Occlusion.register()` wired to canopy bounds so cars/players still fade cleanly behind trees.
  - **Verify:** Dense tropical foliage matching `33556.jpg` with working see-through occlusion.

---

## Chapter 4 — Full 40+ Vehicle Roster
*(Builds on the 12 existing Stage 4 classes + Pelican Seaplane = 43 total unique vehicles.)*

- **Stage 13 — Vehicle Batch 1 (+10 Everyday Street Cars)**
  - **Build:** Add 10 multi-part outlined vehicles to `src/config/vehicles.js` & `models.js`: Hatchback, Compact Eco, Family Wagon, Vintage Coupe, Classic Convertible, Luxury Cruiser, Lowrider, Mini-Van, Sport Sedan, and City Cab II.
  - **Verify:** All 10 have sloped glass, wheels/rims, lights, grilles, and drive cleanly.
- **Stage 14 — Vehicle Batch 2 (+10 Performance, Heavy & Service)**
  - **Build:** Add 10 vehicles: Retro Hypercar II, Track Coupe, Muscle Classic II, Box Delivery Truck, Tow Truck, City Bus, Ambulance, Fire Truck, Stretch Limo, and Camper/RV.
  - **Verify:** Distinct dimensions, wheelbases, top speeds, weights, and turning radii.
- **Stage 15 — Vehicle Batch 3 (+10 Bikes, Water & Air)**
  - **Build:** Add 10 vehicles: Dirt Bike, Street Bike, Moped/Scooter, ATV, Golf Cart, Beach Buggy, Speedboat, Fishing Boat, Jet Ski, and Utility Helicopter (visual model + seated pose ready for Stage 28 flight).
  - **Verify:** Proper land vs. water vs. air handling classification and entry/exit positions.

---

## Chapter 5 — Vehicle Chaos & Living City AI

- **Stage 16 — Vehicle HP, Smoke & Detachable Parts**
  - **Build:** Velocity-scaled collision damage subtracts vehicle HP. Below 50% HP: gray engine smoke and reduced top speed. Heavy hits detach hoods, bumpers, doors, or spoilers that tumble and settle on the road.
  - **Verify:** Crashes visibly deform vehicle condition and slow damaged cars.
- **Stage 17 — Fire, Delayed Explosions & Chain Reactions**
  - **Build:** At 0 HP, engine ignites (flickering pixel flames + smoke). After ~3 seconds it explodes with shockwave flash, screen shake, blackened wreck shell, and blast radius that damages/ignites nearby vehicles for chain reactions.
  - **Verify:** Ramming/shooting a line of parked cars triggers a smooth domino explosion.
- **Stage 18 — Weighted Procedural Parking Spawner**
  - **Build:** Populate driveways, strip-mall lots, diner lots, marina, and residential curbs using rarity weights (common cars frequent, hypercars/limos rare) and curated per-model retro color palettes across all 40+ vehicles.
  - **Verify:** Map feels naturally populated with realistic variety on each session.
- **Stage 19 — Spline Traffic AI & Car Theft**
  - **Build:** Upgrade traffic vehicles to follow Stage 3 `roadGraph` lane splines and pick random valid Bezier turns at intersections (chaotic no-light flow), spacing smoothly behind cars ahead. Occupied cars carry a driver; pulling them out triggers a car-theft crime event.
  - **Verify:** Traffic loops across highway and cross streets cleanly without piling into walls.
- **Stage 20 — Pedestrian Sidewalk Graph & Panic AI**
  - **Build:** Move NPCs along connected sidewalk/crosswalk/doorway nodes. Add states: `WALK`, `IDLE`, `DODGE` (jump away from oncoming cars), `FLEE` (run from gunshots/explosions), and `WITNESS` (alert nearby police heat).
  - **Verify:** Crowds stay on sidewalks, dodge speeding cars, and scatter on chaos.
- **Stage 21 — 1–6 Star Wanted System & Flashing Star HUD**
  - **Build:** Witness-scored heat drives 1–6 pixel wanted stars (`33576.jpg`, newly added star flashes white). 1 star: foot officers chase to arrest; 2–5 stars: escalating armed response, breaking LOS blinks and clears stars; 6 stars: permanent manhunt until busted or respawned.
  - **Verify:** Stealing cars/hitting NPCs raises stars and escaping LOS clears 1–5 stars cleanly.

---

## Chapter 6 — Combat, Night Atmosphere & First Missions

- **Stage 22 — 16-Direction Snapped Weapon Aiming**
  - **Build:** Divide aiming angle into 16 discrete sectors (`33578.jpg`). Snap character sprite to the closest sector (mouse cursor on desktop, right-side touch aim pad/drag on mobile) with optional subtle aim indicator line.
  - **Verify:** Smooth, crisp aim snapping with zero distorted pixel rotation.
- **Stage 23 — Retro Playing-Card Weapon Selector**
  - **Build:** Add weapon inventory (Fists, Pistol, SMG, Revolver, Shotgun, Rifle) with a swipe/tap playing-card selector UI (`33580.jpg`) displaying pixel gun art plus `DAMAGE`, `FIRE RATE`, and `RANGE` bars.
  - **Verify:** Fast weapon switching via touch, number keys (`1–6`), scroll wheel, or gamepad bumpers.
- **Stage 24 — Firing, Muzzle Flashes, Hit Markers & Juice**
  - **Build:** Raycast/projectile firing per weapon spread/rate, crisp pixel muzzle flash, shell/impact puffs, target hit markers, knockback, and micro screen shake scaled by weapon kick.
  - **Verify:** Distinct feel between fast SMG, heavy Revolver, wide Shotgun, and accurate Rifle.
- **Stage 25 — Automatic Day/Night World Illumination**
  - **Build:** Full 20-minute 24-hour cycle shifting through morning, noon, sunset, and indigo/purple night. Auto-activate neon shop signs, marina turquoise dock lights, building window glow, and street lamps at dusk.
  - **Verify:** Readable, atmospheric nighttime streets with minimal draw-call overhead.
- **Stage 26 — Mission Framework, Banner Cards & Objective HUD**
  - **Build:** Modular mission state machine (`LOCKED` / `AVAILABLE` / `ACTIVE` / `COMPLETE` / `FAILED`) with top-center objective text, retro mission banner cards (*Past Due — Brian*, `33586.jpg`), world marker beacons, retry flow, and `localStorage` save persistence.
  - **Verify:** Test mission starts, shows objective/GPS beacon, fails cleanly, retries, and saves completion.
- **Stage 27 — Mission 1: Rent Collection**
  - **Build:** Talk to Brian → knock on Dale's door → Dale flees in the ice cream truck along `roadGraph` → chase and ram until he stops and pays cash reward.
  - **Verify:** Full start-to-payout loop works reliably on phone controls.
- **Stage 28 — Pelican Seaplane & Helicopter Flight Controls**
  - **Build:** Arcade flight physics for the Pelican Seaplane (water taxi, takeoff, banked turning, altitude controls, water landing) and Utility Helicopter (hover, tilt-move, vertical lift/descend, landing).
  - **Verify:** Intuitive touch + keyboard flight without spinning out uncontrollably.
- **Stage 29 — Mission 2: Air Drop**
  - **Build:** Pick up cargo package at Trailer Park → drive to East Seaplane Pier → fly Pelican Seaplane over the Beach Drop target ring → release cargo early to account for forward momentum onto the target zone → collect cash reward.
  - **Verify:** Momentum drop physics feel fair and rewarding from start to payout.

---

## Chapter 7 — Audio, Interiors, Optimization & 100× Mega-Map

- **Stage 30 — Full Web Audio SFX Upgrade**
  - **Build:** Synthesize/trigger RPM-mapped engine hum, tire screech, police sirens, unique weapon shots, metallic impacts, explosions, seaplane prop/heli rotor, footsteps, UI clicks, and ocean/night ambience (respecting Audio volume sliders).
  - **Verify:** Clean mute/volume scaling with zero Web Audio clipping on mobile.
- **Stage 31 — In-Car Procedural Web Audio Radio**
  - **Build:** Lightweight zero-MP3 synth radio (`OFF`, `KEY LENTO FM` synthwave, `COAST CHILL` lo-fi, `SUNSET BASS` retro beat, `NIGHT DRIVE` electro). Auto-plays on vehicle entry, cycles via on-screen button or `R` key with brief station banner popup.
  - **Verify:** Stations switch cleanly while driving and stop on exiting vehicle.
- **Stage 32 — Enterable Starter Interiors**
  - **Build:** Walk into Dot's Diner (buy food to restore HP), Gas/Pawn Shop, and Safehouse (save game + advance clock to morning/night) via clean doorway fade transitions to compact interior rooms.
  - **Verify:** Smooth enter/exit restoring exact outside position and camera.
- **Stage 33 — Mobile Performance & Memory Pass**
  - **Build:** Geometry instancing for repeated props/fences, static chunk mesh merging, shared texture atlases, draw-call reduction, object pooling for dust/bullets/particles, and FPS profiling on Android Brave.
  - **Verify:** Consistent smooth frame rate on mid-range phones without memory spikes.
- **Stage 34 — Dynamic World Chunk Streaming**
  - **Build:** Load/unload map geometry, collisions, props, and ambient spawns asynchronously in a ring of `128 m` chunks around the player (keeping distant terrain silhouettes lightweight).
  - **Verify:** Zero visible hiccups when driving/flying across chunk borders.
- **Stage 35 — 100× Mega-Map Expansion**
  - **Build:** Expand Key Lento outward on top of Stage 34 streaming into connected regions: coastal metropolis downtown, suburbs, industrial port, airport runway, small highway towns, countryside farms, forests, hills, long bridges, mangrove swamps, and remote cays.
  - **Verify:** Full seamless exploration by road, boat, and aircraft without crashing mobile memory.
- **Stage 36 — v1.0 QA, Full Automated Suite & Release**
  - **Build:** Full regression pass across all controls, saves, vehicles, NPCs, missions, audio, and GitHub Pages deploy; finalize `README.md`, `LICENSES.md`, and `CHANGELOG.md` for `v1.0.0`.
  - **Verify:** `validate`, `check:stage2`, `smoke`, `build`, and live GitHub Pages check all pass.

---

## Chapter 8 — Full Retro GTA 6–Style Expansion (Stages 37–52)

- **Stage 37 — Dual Protagonist Switch**
  - **Build:** Add a second original playable protagonist with unique starter car, outfit, and stats. Smooth zoom-out/pan camera swap between characters, shared/personal cash tracking, and seamless handoff of control.
- **Stage 38 — Dynamic Weather & Tropical Storms**
  - **Build:** Weather cycle (Clear, Cloudy, Tropical Rain, Heavy Coastal Storm, Fog) with pixel rain streaks, darkened clouds, wet asphalt sheen, lightning flashes, thunder SFX, and slight rain traction drift.
- **Stage 39 — Swimming, Diving & Water Physics**
  - **Build:** Deep-water swimming animation, stamina/oxygen bar, climbing back onto docks/boats, underwater dive tint with bubbles, and gentle wave bobbing for boats and swimmers.
- **Stage 40 — Coastal Wildlife & Mangrove Swamps**
  - **Build:** Pixel billboard wildlife across beaches, town, and outer swamps: seagulls, flamingos, jumping fish, beach crabs, stray dogs, and aggressive wetland gators with basic roam/flee/snap AI.
- **Stage 41 — In-Game Retro Pixel Smartphone**
  - **Build:** Pull-up smartphone UI with Contacts (trigger missions/call cab), Bank/Cash, Photo Camera mode, Quick-GPS shortcuts, and a mini KeyGram feed generating funny retro posts reacting to your recent chaos.
- **Stage 42 — Store Holdups & Cash Register Robberies**
  - **Build:** Aim at clerks inside diners, gas stations, and strip-mall shops to intimidate them into emptying the register into a cash bag, triggering silent/loud alarms and police heat.
- **Stage 43 — Multi-Step Heists**
  - **Build:** Safehouse heist planning board (choose crew/approach, park getaway car, execute vault/dock/truck job, escape wanted level, split payout).
- **Stage 44 — Garages, Repairs, Paint & Car Tuning**
  - **Build:** Save owned vehicles inside safehouse garages, plus a Pay & Respray / Garage Shop to repair HP, swap paint colors/racing stripes/rims/nitro boost, and drop 1–3 wanted stars when out of police view.
- **Stage 45 — Wardrobe, Haircuts & Customization**
  - **Build:** Clothing & barber shops letting both protagonists buy/equip shirts, tank tops, jackets, shorts, shoes, hats, sunglasses, and hairstyles using the Stage 10 mask-recolor engine.
- **Stage 46 — Property Ownership & Passive Income**
  - **Build:** Buyable properties across the mega-map (diner shares, marina slip, garages, motel, pawn shop) that unlock save points, perks, and daily passive cash income.
- **Stage 47 — Escalating Police Tactics (Roadblocks & Air Support)**
  - **Build:** Cruisers coordinate PIT/box maneuvers, bridge roadblocks + tire-popping spike strips at 3–4 stars, and a police helicopter sweeping a bright spotlight cone across streets at 5–6 stars.
- **Stage 48 — Stealth, Cover & Melee Combos**
  - **Build:** Crouch/sneak behind cars and low walls to shrink witness sight cones, snap-to-cover peek shooting, and 3-hit melee punch/dodge combos for quiet takedowns.
- **Stage 49 — Side Activities & Mini-Games**
  - **Build:** Checkpoint street races, boat time-trials, pier fishing mini-game, taxi/food delivery odd jobs, and a shooting range with leaderboard scores saved locally.
- **Stage 50 — Fuel, Trunk Storage & Police Scanner**
  - **Build:** Optional gas-station refuel toggle, stashing extra weapons/loot inside your car trunk, and brief synthesized police scanner radio callouts matching your wanted level and district.
- **Stage 51 — Random Dynamic World Events**
  - **Build:** Unscripted street encounters while roaming: broken-down motorists needing a lift, rival street race challenges, stranded beach tourists, store thieves fleeing on foot, and armored cash-truck ambushes.
- **Stage 52 — Full Story Campaign (6–10 Missions) & Credits**
  - **Build:** Complete connected story arc with retro pixel portrait dialogue boxes, branching heist/finale choices, ending credits roll, and replayable mission select menu.
