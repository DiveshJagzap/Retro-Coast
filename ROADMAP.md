# RETRO COAST — KEY LENTO: Complete Cross-Platform Master Roadmap (Stages 1–52)

> **Project Rules & Locked Vision**
> - **Stack:** Multi-file Vite + Three.js r128 + ES modules + Web Audio API (`base: './'`, `localStorage` save key `rcKL1`, AI Studio hosting + optional GitHub sync).
> - **Original IP:** Fictional Key Lento region, characters, businesses, and missions (zero copied GTA maps, logos, or copyrighted assets).
> - **Visual Style (LOCKED):** Crisp `#1b1024`-outlined 3D low-poly retro style, shared inverted-hull `BackSide` outlines, 3-band toon shading (`TOON_BANDS = [76, 168, 255]`), cool-violet bounce shadows (`#4f2b82` day / `#5c2975` sunset), clean deterministic `128×128` textures (`LinearMipmapLinearFilter`).
> - **Explicit Rejections:** No flat `16×24` 2D pixel billboard sprites for characters, no candy-stripe map UI CSS, no showroom-style 1-by-1 parked vehicle lineups.
> - **All Devices (Desktop / Laptop + Mobile / Tablet + Gamepad):**
>   - Full **Keyboard + Mouse** (WASD/Arrows, mouse aim, left-click fire, `Space` drift/handbrake, `E` enter/use, `M` map, `R` radio, `P` phone), **Touch** (`pointerId` multi-touch, `touch-action: none`, safe edge margins, decoupled `AIM` vs `SHOOT`, steer-only `JOYSTICK`/`ARROWS` + right `GAS`/`BRAKE`/`DRIFT`), and **Gamepad** (dual-stick + triggers). Touch HUD auto-hides on keyboard/mouse or gamepad input.
>   - Scalable quality presets: `LOW` / `MEDIUM` / `HIGH` / `ULTRA` + `PIXEL MODE: OFF / ON` toggle (`OFF` default).
>   - Performance hygiene: shared/cached geometries & materials, `castShadow = false` on small clutter, `visibilitychange` audio/loop pause, versioned saves + `P.ok(x, z)` spawn validation.
> - **Workflow:** Strictly **1 stage per change set**. Run `npm run validate`, `npm run build`, and `npm run smoke` after every stage and test on desktop + mobile.

---

## Phase 1 — Foundation, Visual Pipeline & Core World (Stages 1–6)

### Stage 1 — Repo Setup, Retro GUI & Multi-Device Input Baseline *(Complete)*
- **What:** Multi-file Vite setup, `.github/workflows/deploy.yml`, retro tabbed Settings GUI (`GRAPHICS`, `CONTROLS`, `AUDIO`), Touch/Keyboard/Gamepad input baseline, initial project docs.
- **How:** Organize code into `src/core/`, `src/engine/`, `src/world/`, `src/vehicles/`, `src/player/`, `src/npc/`, `src/input/`, `src/ui/`, `src/audio/`, and `src/data/`. Persist user preferences in `localStorage` (`rcKL1`).
- **Done when:** Clean Vite build runs with working tabbed GUI and input handling.

### Stage 2 — Pixel-Snapped 2.5D Camera & Renderer Pipeline *(Complete)*
- **What:** Angled orthographic 2.5D camera, toon lighting rig, crisp shadow span, `dt` clamping `[0, 0.05]`, favicon.
- **How:** `src/camera/pixelSnap.js`, `src/camera/camera.js`, `src/engine/renderer.js`, `src/engine/textures.js`, `src/config/quality.js`, `src/config/lighting.js`, `src/world/lighting.js`.
- **Done when:** Stable angled 2.5D view with zero jitter, clean shadows, and working `validate` / `build` / `smoke`.

### Stage 3 — Expanded `620×272 m` Key Lento Island & Road Graph *(Complete)*
- **What:** Expanded island with curved highway & grassy medians, 6 cross streets, distinct districts (strip mall, trailer park, residential, stilt houses, north downtown, marina/boat yard, fish house, east seaplane pier, beach drop zone), `128 m` `ChunkGrid` collision, curved Bezier intersection graph, shoreline wedge fix.
- **How:** `src/data/key-lento/roads.js`, `src/data/key-lento/splines.js`, `src/world/chunks.js`, `src/world/world.js`.
- **Done when:** `validate-data.mjs` passes road/chunk/water checks and cars never wedge permanently on shorelines.

### Stage 4 — Crisp Toon Style, Signs, Crosswalks & Occlusion Fade *(Complete)*
- **What:** `PIXEL MODE: OFF/ON` toggle, noise-free `128×128` textures, `256px` retro shop signs (`EAT`, `DOT'S DINER`, `THRIFT`, `PAWN`, `VIDEO`, `LAUNDRY`, `MULLET'S`, `SHRIMP & BOATS`), crosswalks, power poles/wires, street furniture, see-through `Occlusion` fade.
- **How:** `src/engine/textures.js`, `src/world/helpers.js`, `src/world/landmarks.js`, `src/world/occlusion.js`.
- **Done when:** Walking/driving behind tall roofs or roadside trees smoothly fades them translucent with sharp readable signs.

### Stage 5 — Night Atmosphere Baseline *(Complete)*
- **What:** Night headlight beams, brake glow, and cheap additive street-lamp ground pools.
- **How:** `src/world/nightLights.js` (zero extra `PointLight` casters to keep FPS high on all devices).
- **Done when:** Night scenes illuminate roads and vehicles smoothly without lighting slowdowns.

### Stage 6 — Driving Dust & Tire Feedback Baseline *(Complete)*
- **What:** Pooled dust puffs kicked up behind tires on dirt, sand, and drifting asphalt.
- **How:** `src/vehicles/dust.js`.
- **Done when:** Braking/drifting/off-road driving emits lightweight particles without leaking meshes.

---

## Phase 2 — Maps, GPS, Characters, Trees & 43-Vehicle Roster (Stages 7–15)

### Stage 7 — Tap/Click Full Map Overlay *(Complete)*
- **What:** Full-screen retro map overlay (`M` key / `Esc` / tap minimap) with pan, pinch/wheel zoom, district labels, and landmark icons.
- **How:** `src/ui/fullmap.js` styled with dark-ink `#1b1024` + warm-cream `#f4efe6` bezel.
- **Done when:** Clicking/tapping minimap opens cleanly on desktop & mobile with smooth zoom/pan.

### Stage 8 — Dijkstra GPS Router & Off-Route Rerouting *(Complete)*
- **What:** Tap/click anywhere on the full map to set a GPS pin with landmark snapping, live road-graph route line, minimap edge pin, distance readout, `ARRIVED!` flash, `CLEAR GPS` button, and accurate off-route rerouting.
- **How:** `src/ui/gps.js`, `src/ui/minimap.js`, `src/ui/fullmap.js`.
- **Done when:** Leaving the route recalculates a fresh path cleanly and passed segments trim without stretching backwards.

### Stage 9 — Character Rendering Direction *(Locked: Outlined 3D)*
- **What:** Evaluated 2D `16×24` billboard sprites — **rejected** in favor of crisp outlined 3D characters that match vehicles and buildings.
- **Done when:** All characters stay crisp outlined 3D with unified style.

### Stage 10 — Upgraded Outlined 3D Character Builder *(Complete / Revamp Planned)*
- **What:** Modular 3D person builder supporting sleeves/tank, shorts/pants, dark-soled sneakers, belts, eyes, 4 hair styles, 4 hats, glasses, and backpacks.
- **How:** `src/characters/person.js`.
- **Quality Revamp Note:** Upgrade from cube `EdgesGeometry` to tapered limbs/shoulders, rounded heads, neck, grounded contact shadow disc, and shared `BackSide` inverted-hull outlines.
- **Done when:** Characters look crisp, grounded, and expressive at close zoom on both desktop and phone.

### Stage 11 — Handcrafted 56-Person NPC Roster *(Complete)*
- **What:** 42 unique handcrafted NPC presets + 11 standing staff/locals + 3 named NPCs (`BRIAN`, `DALE`, `DOT`).
- **How:** `src/data/key-lento/npcs.js`, `src/npc/npc.js`.
- **Done when:** Streets feel populated with varied outfits and zero duplicate preset IDs.

### Stage 11.5 — Contextual Action Buttons & Drive Mode Selector *(Complete / Polish Planned)*
- **What:** Smart `#use` button (`ENTER` teal / `BOARD` blue / `EXIT` red), mobile drive mode selector (`PEDALS`, `ARROWS`, `1-STICK`), handbrake `DRIFT` tuning.
- **How:** `src/game/game.js`, `src/input/controls.js`, `src/vehicles/vehicles.js`, `src/ui/bindings.js`, `src/ui/ui.js`.
- **Polish Note:** Enforce strict steer-only `JOYSTICK / WHEEL` vs `ARROWS` on left + `GAS`/`BRAKE`/`DRIFT` on right, and completely decouple `AIM` from `SHOOT` (never auto-fire on aim).

### Stage 12 — 24 Vibrant Outlined 3D Tree Types *(Complete / Revamp Planned)*
- **What:** 6 palms, 7 flowering street trees, 6 shade/broadleaf trees, and 5 conifers/willows/mangroves/banana clumps across biome pools (`COAST_TREES`, `STREET_TREES`, `PARK_TREES`, `SWAMP_TREES`).
- **How:** `src/world/trees.js`, `src/world/world.js`.
- **Quality Revamp Note:** Replace interior `EdgesGeometry` wireframe lines with clean 2-tone overlapping puff silhouettes + add low bushes, hedges, and coastal grass tufts.

### Stage 13 — Vehicle Roster Batch 1: +10 Street Cars *(Complete)*
- **What:** `hatch`, `wagon`, `convertible`, `lowrider`, `buggy`, `minivan`, `limo`, `compact`, `panelvan` (surfboards!), `classic` (`12 → 22` vehicles).
- **How:** `src/config/vehicles.js`, `src/vehicles/models.js`.

### Stage 14 — Vehicle Roster Batch 2: +10 Performance, Heavy & Emergency *(Complete)*
- **What:** `ambulance`, `firetruck`, `swat`, `towtruck`, `dumptruck`, `schoolbus`, `flatbed`, `rally`, `driftcar`, `monstercar` (`22 → 32` vehicles).
- **How:** `src/config/vehicles.js`, `src/vehicles/models.js`.

### Stage 15 — Vehicle Roster Batch 3: +11 Bikes, Boats, Jet Ski & Heli + Random Parking *(Complete)*
- **What:** `sportbike`, `cruiser`, `scooter`, `dirtbike`, `jetski`, `speedboat`, `yacht`, `fishingboat`, `inflatable`, `golfcart`, `heli` (`32 → 43` vehicles) + district-weighted random parking pools with realistic empty spaces and random paint colors.
- **How:** `src/config/vehicles.js`, `src/vehicles/models.js`, `src/data/key-lento/spawns.js`.
- **Quality Revamp Note:** Upgrade silhouettes with beveled `THREE.Shape` + `ExtrudeGeometry` side profiles and class-specific wheel sizes.

---

## Phase 3 — Damage, AI, Fair Police & Combat (Stages 16–25)

### Stage 16 — Class-Scaled Vehicle HP, Smoke & Wreck State *(Complete)*
- **What:** Replace flat `100` HP with class-scaled `maxHp` (light `120–160`, standard `240–300`, sturdy/sports/boats `320–420`, heavy/emergency `450–650`, armored/SWAT/monster `750–1000`), normalized `0–100%` HUD bar, impact speed threshold (`< 6 m/s` = 0 dmg), per-hit cooldown (`~0.35 s`), single-hit damage cap (`18–25%`), white smoke (`35–60%`), black smoke + speed loss (`15–35%`), wrecked shell (`0%`).
- **How:** Extend `VT` stats in `src/config/vehicles.js`, add damage cooldown & stage emitter in `src/vehicles/vehicles.js` + `src/vehicles/dust.js`.
- **Done when:** Curb scrapes deal zero damage, real crashes show clear smoke stages, and tough trucks feel genuinely tankier than scooters.

### Stage 17 — Vehicle Fire, Bail-Out Countdown & Explosions *(Complete)*
- **What:** Below `15%` HP, hood catches fire with a generous **`5–8 s` bail-out warning** (flashing HUD + alarm beep) → explosive fireball, shockwave knockback, scorch mark, and chain-reaction damage to adjacent vehicles.
- **How:** Explosion handler hooked into vehicle tick; ensure player death/reset cleans up active fires cleanly.
- **Done when:** Players always have fair time to exit a burning car and explosions feel punchy without causing frame drops.

### Stage 18 — Smart Weighted Parking & Unstuck Safety *(Complete)*
- **What:** Refine district parking pools + add automatic **"unstuck / respawn nearest road"** safety handling if a vehicle flips or wedges between props.
- **How:** `src/vehicles/vehicles.js` + `src/data/key-lento/spawns.js`; smooth slide-along-wall collision response.
- **Done when:** Cars slide smoothly off walls/curbs instead of sticking and can always recover cleanly.

### Stage 19 — Enhanced Spline Traffic AI & Car Theft *(Complete)*
- **What:** Traffic follows curved road splines & Bezier turns, slows for intersections/obstacles/player, honks when blocked, and allows smooth car-theft ejection with brief panic reaction from driver.
- **How:** `src/vehicles/traffic.js` consuming `roadGraph` from `src/data/key-lento/splines.js`.
- **Done when:** Traffic turns smoothly at corners, avoids piling up into giant knots, and respects stolen vehicles cleanly.

### Stage 20 — Pedestrian Sidewalk Graph & Panic AI *(Complete)*
- **What:** Pedestrians stay naturally on sidewalks/crosswalks, chat/idle, flee gunshots/crashes, and act as witnesses with a short delayed phone-call timer (`3–5 s`) when spotting serious crimes.
- **How:** `src/npc/npc.js` + sidewalk node helpers derived from road data.
- **Done when:** Bumping 1 pedestrian doesn't summon instant teleporting cops; nearby witnesses visibly react before alerting police.

### Stage 21 — Fair GTA 4/5/6-Style Wanted System (1★–3★ Core) *(Complete)*
- **What:**
  - **Off-screen spawning only:** `45–80 m` away outside camera view on valid road/sidewalk nodes, capped per star level (no endless spawning in your face).
  - **Killable cops:** Fair HP (2–4 punches or 2–3 pistol shots) with hit flash & knockback.
  - **Escalation:** `1★` foot chase / arrest attempt (no instant gunfire); `2★` pistol cops (telegraphed aim, moderate spread, slower fire rate); `3★` cruisers + tougher pursuit.
  - **Escape loop:** Minimap **GTA 4 search radius circle** + **GTA 5 cop vision cones** + **flashing stars countdown** (`~12 s` 1★, `~18 s` 2★, `~25 s` 3★). Stars stop rising once hidden; swapping cars/ducking behind buildings out of sight cools heat cleanly (`ESCAPED!`).
- **How:** `src/game/wanted.js`, `src/ui/minimap.js`, `src/game/game.js`.
- **Done when:** Escaping a 1–3★ chase feels tense, fair, and consistently winnable on both keyboard and touch.

### Stage 22 — 16-Direction Aiming & Cross-Device Aim/Fire Decoupling *(Complete)*
- **What:** Crisp 16-direction aiming with **mouse cursor** (desktop), **separate `AIM` stick** (touch — never auto-fires!), or **right stick** (gamepad). Higher player HP (`150–200 HP`) + brief hit i-frames (`0.45–0.6 s`).
- **How:** `src/player/aim.js`, `src/input/controls.js`.
- **Done when:** Aiming rotates smoothly without ever firing unintentionally; `FIRE` / left-click / `RT` shoots strictly on demand.

### Stage 23 — Playing-Card Weapon Selector & Unarmed Start *(Complete)*
- **What:** Start **unarmed (fists/melee only)** so players earn/buy guns! Retro playing-card weapon selector (`Tab`/scroll wheel/`[` `]`/`1–7` on desktop, tap card on touch, bumpers on gamepad) hiding gun buttons (`AIM`/`SHOOT`) when unarmed and showing `PUNCH`.
- **How:** `src/ui/weaponCard.js`, `src/player/weapons.js`.
- **Done when:** New games start unarmed with `PUNCH`, and acquired weapons switch cleanly via crisp playing cards.

### Stage 24 — Firing, Muzzle Flash, Hit Markers & Camera Shake *(Complete)*
- **What:** Projectiles/hitscan with muzzle flash, bullet tracers, brief hitstop/hit marker X, knockback, ammo/reload, and subtle tunable camera shake.
- **How:** `src/player/combat.js`, `src/camera/camera.js`.
- **Done when:** Every shot feels crisp and reactive with fair enemy reaction speeds on all devices.

### Stage 25 — Full Automatic Day/Night Cycle & Neon Lights *(Complete)*
- **What:** Continuous smooth sunrise → golden noon → pink/purple sunset → deep coastal night cycle with glowing shop neon signs, lit building windows, marina beacons, and automatic vehicle headlights.
- **How:** `src/world/lighting.js`, `src/world/nightLights.js`, `src/config/lighting.js`.
- **Done when:** Time cycles smoothly across all moods without blinding glare or shadow popping.

---

## Phase 4 — Missions, Flight & Core Loop (Stages 26–29)

### Stage 26 — Mission Framework & Retro Banner Cards *(Complete)*
- **What:** Reusable state machine (`idle` → `briefing` → `active` → `passed` / `failed`), responsive cream/ink banner cards, pulsing world markers, automatic GPS pinning, and clean fail/retry reset (restores HP, clears wanted stars & leftover entities).
- **How:** `src/missions/engine.js`, `src/ui/missionHud.js`; persist completions in `Save.d.doneMissions`.
- **Done when:** Test mission starts, tracks GPS, passes/fails cleanly on desktop & touch, pays cash, and leaves zero stray meshes.

### Stage 27 — Mission 1: *Rent Collection* *(Complete)*
- **What:** Multi-stop intro mission from Brian → 3 debtors (1 pays, 1 flees, 1 resists w/ fair witness timer) → return to Dot's Diner. Pays `$1,500` + unlocks weapon discount / safe house access.
- **How:** `src/missions/m01_rent.js` using Stage 26's engine.
- **Done when:** Playable start-to-finish on keyboard/mouse, touch, or gamepad with clean fail/retry and saved reward.

### Stage 28 — Seaplane & Helicopter Flight Controls *(Complete)*
- **What:** Real flying physics for `heli` (vertical hover/strafe/yaw) and **Pelican Seaplane** (runway/water takeoff, climb, banked turns). Altitude HUD gauge + ground-projected shadow disc for depth clarity.
- **How:** `src/vehicles/flight.js`, `Controls.set('air')` (Desktop: `W/S/A/D` + `Space/Shift` climb, `C/Ctrl` dive, `L` land; Touch: `UP/DOWN/LAND`; Gamepad: left stick + triggers).
- **Done when:** Both aircraft fly smoothly above structures, display accurate ground shadows, and land safely on water/pads.

### Stage 29 — Mission 2: *Air Drop* *(Complete)*
- **What:** Board Pelican Seaplane at East Pier → fly through 3 glowing sky rings → drop parachuting crate onto South Beach drop zone → return to pier & park. Pays `$2,500`.
- **How:** `src/missions/m02_airdrop.js` reusing Stage 26 framework + Stage 28 flight + contextual `DROP` action.
- **Done when:** Rings register reliably, crate visibly lands in the zone, and retrying resets the plane cleanly.

---

## Phase 5 — Audio, Interiors, Performance & Mega-Map (Stages 30–36)

### Stage 30 — Full Web Audio SFX Engine *(Complete)*
- **What:** Procedural Web Audio SFX (zero external MP3s): RPM-linked engine hum, drift tire screech, impact-scaled crashes, surface-aware footsteps, gunfire/reloads/punches, distant Doppler sirens, UI clicks, cash dings, mission jingles. First-input unlock + `visibilitychange` pause.
- **How:** Expand `src/audio/audio.js` with `master`, `sfx`, `engine`, and `amb` gain buses + hit cooldowns.
- **Done when:** Crisp, non-clipping audio across laptop & phone that respects sliders/mute and pauses when hidden.

### Stage 31 — In-Car Procedural Synth Radio
- **What:** `OFF` + **4 retro stations** (*Sunset FM*, *Key Vibes*, *Heat Wave*, *Lento Country*) switched with `R` / `RADIO` button / D-pad right.
- **How:** `src/audio/radio.js` lookahead sequencer ticking only while driving; tied to `Save.d.vm` & `Save.d.mute`.
- **Done when:** Instant switching, clean stop on exit, negligible CPU overhead on all devices.

### Stage 32 — Starter Interiors (Diner, Pawn/Gun Shop & Safe House)
- **What:** Seamless fade-in interiors at **Dot's Diner** (buy meals to heal), **Pawn / Gun Shop** (buy guns, ammo, Armor vest), and **Safe House** (save game, heal, `REST +6H`, clear minor 1★ heat).
- **How:** `src/world/interiors.js` with off-map room boxes, framed camera, interactive shop menus, paused outdoor traffic while inside.
- **Done when:** Walk in, buy/save/rest, and exit back to the exact outdoor doorway with zero traps.

### Stage 33 — Cross-Platform Performance & Quality Tiers
- **What:** 4 distinct presets: `LOW` (`512` shadow, older phones), `MEDIUM` (`1024`, most phones/tablets), `HIGH` (`2048`, native DPR, modern phones/laptops), `ULTRA` (`4096`, max view distance & extra clutter, desktop GPUs). Optional `FPS / DRAW CALLS` debug toggle.
- **How:** Disable `castShadow` on small clutter, merge static per-chunk geometry where materials match, throttle distant AI ticks to 10–15 Hz.
- **Done when:** Presets visibly and measurably scale FPS across laptops and phones.

### Stage 34 — Dynamic Chunk Streaming
- **What:** Load/activate only nearby `128 m` chunks around the player and hide/dispose distant chunks with preset-scaled active radius (`LOW`: 2, `MEDIUM`: 2–3, `HIGH`: 3, `ULTRA`: 4).
- **How:** Upgrade `src/world/chunks.js` into `ChunkStreamer` with hysteresis band, lazy deterministic build, and always-resident road graph for GPS.
- **Done when:** Zero stutter spikes across chunk borders, flat RAM usage, localized collision queries.

### Stage 35 — Mega-Map Expansion (100× → 1000× Streamed World)
- **What:** Expand outward from `620×272 m` into a massive streamed coastal world:
  - **Target scale:** `~100×` area first (`~6.2 × 2.7 km`), architected cleanly to push out to **`~1000×` area** (`~19.6 × 8.6 km`) without rewriting the engine.
  - **7 Handcrafted Core Districts:** (1) Key Lento, (2) Palm Heights Suburbs, (3) Brickyard Industrial Port, (4) Downtown Sunbay, (5) Regional Airport, (6) Cypress Swamp & Causeway, (7) Coastal Loop Highway & Lookouts.
  - **Outer Procedural Keys & Open Ocean:** Deterministic minor islands, causeways, lighthouses, fuel docks, dirt trails, and rural stops generated from `(cx, cz)`.
- **How:** Modular district files under `src/data/districts/*.js`, `src/world/procChunk.js`, viewport-tiled rendering in `src/ui/fullmap.js` & `src/ui/minimap.js`, and `P.ok(x, z)` save safety check.
- **Done when:** Smooth land/sea/air travel across all 7 districts and outer keys with flat RAM, working cross-bridge GPS, and responsive full map zoom.

### Stage 36 — v1.0 QA, Save Versioning & Cross-Device Release Polish
- **What:** `Save.d.version` schema + automatic migration, full regression sweep across **Laptop (Chrome/Edge/Firefox)**, **Mobile (Brave/Chrome/Safari)**, and **Gamepad**, multi-touch edge tests, safe-area padding, scenic sunset title-screen pan, updated `CHANGELOG.md` & `README.md`.
- **How:** Add `tools/check-saves.mjs`, run `npm run validate`, `npm run build`, and `npm run smoke`.
- **Done when:** 20+ minutes of clean play on both laptop and phone with zero crashes, stuck states, or console errors.

---

## Phase 6 — GTA 6–Style Expansion & Full Story Campaign (Stages 37–52)

### Stage 37 — Dual Protagonist Switch
- **What:** Switch smoothly between **Jason** and a second original lead (e.g., **Mina**), each with independent position, outfit, HP/armor, and weapons (`Tab`/`F5`, `SWITCH` touch icon, D-pad Down).
- **How:** `src/player/roster.js` persisted in `Save.d.characters`; smooth orthographic zoom-up → pan → zoom-down camera transition; inactive lead idles naturally as an NPC.
- **Done when:** Switching works anywhere, persists across reloads, and guards high-altitude/fail states cleanly.

### Stage 38 — Dynamic Weather & Storms
- **What:** Cycle across **Clear, Sunny Haze, Overcast, Tropical Rain, Heavy Thunderstorm** (lightning flash, distant thunder, `0.78×` wet asphalt tire grip) + optional Settings override.
- **How:** `src/world/weather.js` using 1 camera-anchored `LineSegments` rain pool (denser on `HIGH`/`ULTRA`) + tint interpolation in `src/world/lighting.js`.
- **Done when:** Smooth weather transitions with zero FPS hit and slicker wet-road drifting.

### Stage 39 — Swimming, Diving & Water Rescue
- **What:** Swim automatically when entering ocean/canals, optional dive/breath bar (`Shift`/`C`, `DIVE` touch), climb-up dock ladders/ramps, and `BOARD` boats directly from water.
- **How:** `inWater` + `breath` state on `P`, animated stroke, bobbing Y offset, expanding ripple ring, gentle slow tick damage at 0 breath.
- **Done when:** Water entry/exit/boarding feel fluid from any shore or dock with zero soft-locks.

### Stage 40 — Wildlife & Ambient Coastal Life
- **What:** Gliding seagulls/pelicans, neighborhood dogs/cats, jumping fish rings, and **swamp gators** in Cypress Swamp (clear hiss/warning pose before lunge).
- **How:** `src/world/wildlife.js` with pooled outlined 3D silhouettes (`castShadow = false` on birds/fish) and active-radius state machines.
- **Done when:** Coasts, suburbs, and swamps feel visibly alive with zero FPS penalty.

### Stage 41 — Retro Smartphone & Quick-Apps
- **What:** Compact pull-up phone (`P` key / `PHONE` touch / `View` gamepad) with **Contacts** (hints, mechanic/taxi), **GPS Quick-Pins**, **KeyGram** (dynamic retro posts reacting to progress), and **Camera** (HUD-free PNG snapshot).
- **How:** `src/ui/phone.js` in `#1b1024` / `#f4efe6` bezel, disabling weapon firing while open.
- **Done when:** All 4 apps navigate cleanly on keyboard, mouse, touch, and gamepad.

### Stage 42 — Store Holdups & Cash Registers
- **What:** Aim at clerks inside convenience stores/gas stations/strip shops → intimidation fill bar → cash bag drop (`$250–$900`) → witness timer + fair local chase + store cooldown.
- **How:** `src/missions/holdups.js` reusing Stage 32 interiors and Stage 21 witness/wanted system.
- **Done when:** Holdups feel tense, fair, and display clear cooldown state on the map.

### Stage 43 — Multi-Step Heists
- **What:** 3 signature heists (*Marina Vault*, *Downtown Armored Car*, *Airport Hangar Job*) structured as **Prep 1** → **Prep 2** → **Finale** (`$15k–$40k` payout + big escape) launched from the Safe House planning board.
- **How:** `src/missions/heists.js` backed by `Save.d.heistState`.
- **Done when:** Preps save individually, finales pay properly, and reload mid-heist stays clean.

### Stage 44 — Garages, Respray & Vehicle Tuning
- **What:** Pay & Spray / Garage bay to repair, respray custom colors, upgrade **Engine / Brakes / Armor / Drift Grip**, and persistently save 4+ favorite vehicles.
- **How:** `src/world/garage.js`, `src/ui/garageUi.js`, persisted in `Save.d.garages`.
- **Done when:** Saved vehicles park persistently in the garage and tuning stats noticeably change handling.

### Stage 45 — Wardrobe & Barbershop Customization
- **What:** Customize shirt, shorts/pants, shoes, hair style/color, hat, and glasses live on both protagonists' outlined 3D models. Changing outfit out of sight cools 1–2★ heat faster.
- **How:** Live `applyLook(model, look)` on `src/characters/person.js`, `src/ui/wardrobeUi.js` with spinning 3D preview camera.
- **Done when:** Swaps apply instantly, render with crisp outlines, and persist cleanly.

### Stage 46 — Buyable Properties & Passive Income
- **What:** Buy 5 properties (*Marina Slip*, *Diner Share*, *Car Wash*, *Sunset Club*, *Airport Hangar*) unlocking perks (stored boat/plane, free meals/respray) and periodic passive cash.
- **How:** `src/data/properties.js`, `src/world/properties.js`, `Save.d.properties`; green owned vs. gold `FOR SALE` map pins.
- **Done when:** Purchases deduct cash, unlock perks immediately, and pay recurring income.

### Stage 47 — High-Heat Escalation (4★–6★)
- **What:** `4★` roadblocks + cruiser PIT maneuvers; `5★` spike strips (temporary flat-tire wobble) + SWAT armored vans; `6★` police helicopter overhead with sweeping ground spotlight cone.
- **How:** Spawn barricades/strips strictly off-screen on forward `roadGraph` segments; additive spotlight cone/disc mesh (no extra shadow-casting `SpotLight`).
- **Done when:** High-star chases feel dramatic yet remain escapable by breaking sight.

### Stage 48 — Stealth, Cover & Melee Combos
- **What:** **Crouch/Sneak** (`C`/`Ctrl`, `SNEAK`, `L3`) shrinking cop vision cone detection (`0.55×`), **3-hit melee combo** + dodge roll, and **auto-cover snap** behind low walls/cars.
- **How:** Extend `src/player/player.js` with `crouch`, `comboStep`, `comboTimer`, `dodgeCd`, and distinct hit feedback.
- **Done when:** Stealth genuinely lets you slip past searches and unarmed combat feels punchy.

### Stage 49 — Side Activities & Repeatable Challenges
- **What:** **Street Races**, **Taxi Fares**, **Boat Time Trials**, **Seaplane Ring Runs**, and **Stunt Jumps** with `BRONZE`/`SILVER`/`GOLD` medals and saved personal bests.
- **How:** `src/missions/activities.js` reusing Stage 26's checkpoint/timer runner; records in `Save.d.records`.
- **Done when:** Every activity replays smoothly for fair cash and persists best times.

### Stage 50 — Fuel, Trunk Storage & Police Scanner
- **What:** Optional toggleable realism layer (Settings → `GAMEPLAY`): **fuel gauge & gas pump refueling** (with spare-can safety), **car trunk storage**, and **synthesized police scanner alerts** on star shifts.
- **How:** Per-vehicle `fuel`, `Save.d.trunk`, and `src/audio/scanner.js`.
- **Done when:** Toggles independently hide/show gauges cleanly and enhance immersion without clutter.

### Stage 51 — Random Dynamic World Events
- **What:** Unscripted living-world encounters every `45–90 s` outside missions: broken-down car tow/lift, NPC street race, purse snatcher chase, armored van convoy, flare-lit beach supply drop.
- **How:** `src/world/events.js` spawning strictly off-screen `65–115 m` away with auto-cleanup past `180 m`.
- **Done when:** Encounters feel organic, reward interaction, and leak zero meshes after despawn.

### Stage 52 — Story Campaign Finale & Credits
- **What:** Multi-phase finale uniting Brian, Dot, Dale, and both protagonists across Downtown, the Bridges, and the Airport → dramatic getaway → retro scrolling credits over a golden sunset island cruise → unlocks **100% Completion Checklist** while keeping free-roam open forever.
- **How:** `src/missions/m_finale.js`, `src/ui/credits.js` responsive across widescreen desktop and mobile.
- **Done when:** Credits play/skip cleanly into persistent free-roam with accurate 100% progress tracking.

---

## Future Post-52 Bonus Backlog (Optional Later)
- Multiple save slots (3 slots) + JSON export/import across devices
- Retro sandbox cheat codes (spawn hypercar, low gravity, clear wanted, storm)
- Tire skid marks & beach sand footprints + smoother tumble/ragdoll recovery
- Public transit / taxi fast-travel across discovered districts
- Collectibles (Key Lento Postcards / Flamingos) + pier mini-game
- Accessibility toggles (camera shake slider, text size, auto-aim assist, left-handed touch)
- Photo mode slow-mo & PWA installable app manifest (`Add to Home Screen / Install`)
