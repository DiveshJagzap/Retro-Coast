# RETRO COAST — KEY LENTO: Detailed Master Plan (Stages 26–52)

> **Locked Rules Across Every Stage**
> - **Stack:** Multi-file Vite + Three.js r128 + ES modules + Web Audio API (`base: './'`, `localStorage` save key `rcKL1`).
> - **Style:** Crisp `#1b1024`-outlined 3D retro style (inverted-hull `BackSide` outlines, 3-band toon shading, cool-violet bounce shadows, clean deterministic textures). No flat 2D billboard sprites, no candy-stripe UI, no showroom car lineups.
> - **All Devices (Desktop, Tablet, Mobile & Gamepads):** Full keyboard + mouse aiming/controls (touch controls auto-hide on KB/M), gamepad support, responsive HUD scaling across wide desktop screens and phones, shared/cached geometries & materials, `castShadow = false` on small clutter, `pointerId` multi-touch, `touch-action: none` on touch controls, safe screen-edge margins, and `visibilitychange` audio/loop pause. Smooth mobile FPS via quality presets (`LOW` / `MEDIUM` / `HIGH`) plus an optional higher-detail `ULTRA` preset for desktop.
> - **Progression:** Strictly **1 stage per commit**. Verify `validate` / `build` / `smoke` after every stage and test on phone before expanding further.

---

## Phase 1 — Missions, Flight & Core Loop (Stages 26–29)

### Stage 26 — Mission Framework & Retro Banner Cards
- **What to add:**
  - Reusable mission state machine (`idle` → `briefing` → `active` → `passed` / `failed`).
  - Retro cream/ink banner cards (`MISSION START`, `OBJECTIVE`, `PASSED! +$`, `FAILED — RETRY`).
  - World marker rings (pulsing ground cylinders/beacons) + automatic GPS route pinning via `src/ui/gps.js`.
  - Clean fail/retry reset (restores player HP, clears wanted stars, clears old mission entities & GPS pins so nothing soft-locks).
- **How to build it:**
  - Create `src/missions/engine.js` with `registerMission(def)`, `start(id)`, `update(dt)`, `complete(reward)`, `fail(reason)`, and `cleanup()`.
  - Create `src/ui/missionHud.js` + minimal CSS in `style.css` matching the `#1b1024` / `#f4efe6` bezel.
  - Hook `Missions.update(dt)` into `src/main.js` and save completed mission IDs in `Save.d.doneMissions`.
  - Put a floating glowing marker at Brian/Dot's Diner to trigger missions on walk-in or `USE` tap.
- **Done when:** A dummy test mission starts from a marker, pins GPS, shows objective HUD, passes/fails cleanly, pays cash, and resets with zero leftover meshes.

### Stage 27 — Mission 1: *Rent Collection*
- **What to add:**
  - Full playable multi-stop mission across Key Lento (briefing from Brian → drive to 3 debtors → confront/collect cash → drop off at Dot's Diner).
  - Varied debtor reactions (1 pays immediately, 1 tries to flee on foot/scooter, 1 resists with melee/pistol + triggers witness timer).
  - Reward: cash + unlocks first weapon purchase discount / safe house access.
- **How to build it:**
  - Create `src/missions/m01_rent.js` using Stage 26's `registerMission()`.
  - Spawn temporary named NPC targets with overhead objective arrows and clear interaction radius.
  - On completion, trigger `PASSED!` banner, pay `$1,500`, clear wanted heat if player broke sight, and mark `m01_rent` complete in `Save`.
- **Done when:** You can play start-to-finish on phone, fail by dying/losing target, retry cleanly, and receive the saved cash reward.

### Stage 28 — Seaplane & Helicopter Flight Controls
- **What to add:**
  - Real flying physics for both `heli` (Sky Chopper) and the **Pelican Seaplane** (vertical lift/hover for heli; forward runway/water takeoff speed for seaplane).
  - Altitude HUD gauge + shadow scaling/ground projection disc so you can easily judge height above land/water.
  - Contextual mobile flight buttons (`UP` / `DOWN` / `LAND` alongside steer + throttle).
  - Safe water landing for seaplane & pad/road landing for heli (no instant explode from a gentle bump).
- **How to build it:**
  - Create `src/vehicles/flight.js` with `isAircraft(v)`, `updateFlight(v, dt, input)`, and `canLand(v)`.
  - Spin main & tail rotors smoothly when occupied; tilt fuselage slightly with pitch/roll.
  - Switch `Controls.set('air')` when boarding aircraft and swap back to `'walk'` on safe exit (block mid-air bail unless low altitude or add simple parachute later).
- **Done when:** Both aircraft take off, fly smoothly above trees/buildings without clipping, show a clear ground shadow, and land without soft-locking.

### Stage 29 — Mission 2: *Air Drop*
- **What to add:**
  - Coastal smuggling flight mission: board Pelican Seaplane at East Pier → fly through 3 glowing sky rings → drop package over the South Beach drop zone → return to pier & park.
  - Package drop animation (crate + parachute drifting down to the painted beach X).
  - Dynamic 1–2★ coastal patrol heat optional if player buzzes the downtown strip too low.
- **How to build it:**
  - Create `src/missions/m02_airdrop.js` using Stage 26's framework + Stage 28 flight controls.
  - Spawn oversized translucent sky checkpoint rings (no `castShadow`) with directional arrow on minimap/GPS.
  - Add a contextual **`DROP`** button only while inside the drop-zone cylinder.
- **Done when:** Rings register cleanly at flying speed, crate visibly hits the beach zone, mission pays `$2,500`, and retrying resets plane position at the pier.

---

## Phase 2 — Audio, Interiors, Performance & Huge Map (Stages 30–36)

### Stage 30 — Full Web Audio SFX Engine
- **What to add:**
  - Procedural Web Audio effects (zero external MP3 downloads): engine hum/pitch tied to speed, tire screech on `DRIFT`, metallic crash thud scaled by impact speed, footsteps (grass vs. asphalt vs. wood vs. sand), weapon shots/reloads/punches, distant Doppler-style sirens, UI button clicks, cash register ding, mission pass/fail jingles.
  - Proper **first-tap AudioContext unlock** for Android Chrome/Brave.
  - Automatic pause/mute on tab switch (`visibilitychange`).
- **How to build it:**
  - Expand `src/audio/audio.js` with pooled gain nodes, separate `sfx`, `engine`, `amb`, and `master` volume channels wired to existing Settings → `AUDIO` sliders.
  - Throttle collision/footstep sounds with cooldowns so simultaneous hits never clip/distort.
- **Done when:** Every core action has crisp, non-annoying audio that respects volume sliders, mute toggle, and pauses cleanly when you minimize Brave.

### Stage 31 — In-Car Procedural Synth Radio
- **What to add:**
  - `OFF` + **4 distinct retro Key Lento radio stations** synthesized live with Web Audio:
    1. *Sunset FM* (80s synthwave bass + arpeggios)
    2. *Key Vibes* (chill coastal reggae/island groove)
    3. *Heat Wave* (upbeat electro/funk breakbeat)
    4. *Lento Country* (twangy bassline + calm acoustic pulse)
  - Sleek minimal retro dial toast when switching stations (`RADIO` button in-car / `R` key / D-pad right).
- **How to build it:**
  - Create `src/audio/radio.js` with a lightweight lookahead sequencer ticking only while driving and stopping immediately on exit or `OFF`.
  - Respect `Save.d.vm` (music volume) and `Save.d.mute`.
- **Done when:** Instant switching, clean stop on exit, and negligible CPU overhead across all devices.

### Stage 32 — Starter Interiors (Diner, Pawn/Gun Shop & Safe House)
- **What to add:**
  - Walk into glowing yellow door mats at 3 core locations (seamless fade transition, zero reload):
    - **Dot's Diner:** Buy meals (`$15–$50`) to restore HP cleanly.
    - **Pawn / Gun Shop:** Buy/unlock weapons, ammo, and Armor vest (solves the unarmed start grind!).
    - **Safe House:** Save game anytime, heal to full, advance time of day (`REST +6H`), clear 1★ minor heat.
- **How to build it:**
  - Create `src/world/interiors.js` with lightweight interior room boxes placed far off-map (e.g., `y = -60` or `x = 5000`) with fixed camera framing, simple counter/booth props, exit mat, and interactive `USE` prompts.
  - Pause outdoor traffic/ped updates while inside to boost indoor FPS.
- **Done when:** You can walk into all 3 interiors, buy food/weapons/armor with saved cash, rest at the safe house, and exit back to the exact outdoor door coordinates without getting stuck.

### Stage 33 — Cross-Device Performance Pass (Mobile & Desktop Presets)
- **What to add:**
  - Draw-call reduction & memory cleanup before scaling the map up.
  - Quality preset tuning (`LOW` / `MEDIUM` / `HIGH` for phones/laptops + optional higher-detail `ULTRA` preset for desktop GPUs) that genuinely changes visuals and FPS across devices.
- **How to build it:**
  - Audit every `src/world/` file: set `castShadow = false` on small clutter (bushes, curbs, signs, trash cans, rooftop vents, flowers).
  - Merge static per-chunk building/prop boxes with `BufferGeometryUtils.mergeBufferGeometries` or share instanced meshes where materials match.
  - Cap shadow map size (`512` on LOW, `1024` on MEDIUM, `2048` on HIGH, `4096` optional on ULTRA desktop), cap `devicePixelRatio` cleanly, and throttle distant NPC/AI updates to 10–15 Hz.
  - Add optional live `FPS / DRAW CALLS` debug readout in Settings → `GRAPHICS` (off by default).
- **Done when:** Current Key Lento runs silky-smooth on mobile (`LOW`/`MEDIUM`/`HIGH`) and looks crisp on wide desktop displays (`HIGH`/`ULTRA`) with zero stutter spikes while drifting.

### Stage 34 — Dynamic Chunk Streaming
- **What to add:**
  - True open-world streaming engine that loads/activates only nearby chunks around the player and hides/disposes distant geometry & AI.
  - Seamless transition with zero visible pop-in inside the camera frustum.
- **How to build it:**
  - Upgrade `src/world/chunks.js` into a `ChunkStreamer` (`CHUNK_SIZE = 128 m`, active radius `2` chunks = `5×5` grid around player, hysteresis band to avoid thrashing on borders).
  - Each chunk owns `{ id, group, colliders, spawnNodes, built }`: build lazily from deterministic seed data on enter, toggle `visible = false` on leave, and dispose geometries/materials past unload radius (`4` chunks).
  - Keep the road network graph & low-detail minimap geometry always loaded for GPS routing.
- **Done when:** Driving across chunk borders shows zero hitches, RAM stays flat, and collision checks only touch the 1–4 chunks near the player.

### Stage 35 — Mega-Map Expansion (100× → 1000× Streamed World)
- **What to add:**
  - Keep all **7 dense handcrafted core districts** expanded outward from Key Lento (no empty grass deserts!):
    1. **Key Lento** (upgraded starter coastal town, boardwalk, marina, strip)
    2. **Palm Heights (Suburbs)** — cul-de-sacs, pastel homes, hedges, pools, garages
    3. **Brickyard / Industrial Port** — shipping containers, cranes, warehouses, flatbed yards
    4. **Downtown Sunbay** — dense multi-story blocks, alleys, plazas, neon billboards, rooftop props
    5. **Key Lento Regional Airport** — runway, control tower, hangars, parked planes/heli pad
    6. **Cypress Swamp & Causeway** — boardwalks, stilted shacks, mangroves, long bridges
    7. **Coastal Loop Highway & Lookouts** — scenic multi-lane bridge loop with rest stops & ramps
  - Pair the 7 core districts with **deterministic procedural outer-key, causeway, highway, and ocean chunks** (`src/world/procChunk.js`) powered by Stage 34's `128 m` `ChunkStreamer` so the world scales cleanly from **~100× (`6.2 × 2.7 km`)** up to **~1000× (`19.6 × 8.6 km`)** without crashing Android Brave or exhausting desktop RAM.
  - **Viewport-tiled map & minimap rendering** (no giant single-canvas bake of the whole mega-world!) so panning/zooming the full map stays fast on both phones and desktops.
- **How to build it:**
  - Split core district definitions into modular files under `src/data/districts/*.js` (each declaring roads, lots, landmark recipes, tree biome pool, and weighted parking pool).
  - Create `src/world/procChunk.js` to deterministically synthesize outer keys, reefs, ocean sandbars, coastal highways, causeways, palms, docks, and shacks on demand from `(cx, cz, worldSeed)` with zero persistent chunk bloat.
  - Replace full-world offscreen canvas baking in `src/ui/minimap.js` and `src/ui/fullmap.js` with **viewport-tiled rendering** (small cached tiles generated only for visible `(tx, ty)` cells) and keep GPS routing layered across the core road graph + outer highway corridors.
  - Add a **save `P.ok(x, z)` safety check** so old saves never drop a player inside new geometry or ocean.
- **Done when:** You can drive, boat, or fly smoothly across all 7 handcrafted districts and procedural outer keys from 100× (`6.2 × 2.7 km`) up to 1000× (`19.6 × 8.6 km`) with stable phone FPS, fast viewport-tiled map rendering, working GPS routing across bridges, and crisp landmarks in every core district.

### Stage 36 — v1.0 QA, Save Versioning & Release Polish
- **What to add:**
  - Save schema `version` field + automatic migration helper in `src/core/save.js`.
  - Complete regression pass: death/water/mission-fail soft-lock checks, desktop keyboard+mouse (auto-hiding touch controls), gamepad inputs, multi-touch controls, pause/resume, audio unlock, and responsive HUD scaling across wide desktops and mobile notches.
  - Title screen polish (slow scenic camera pan over Key Lento at sunset) + concise `CHANGELOG.md` / `README.md` update.
- **Done when:** A fresh player can play 20+ minutes on desktop, tablet, or phone (touch or gamepad) with zero crashes, zero stuck states, and crisp visuals end-to-end.

---

## Phase 3 — GTA 6–Style Expansion & Story Campaign (Stages 37–52)

### Stage 37 — Dual Protagonist Switch
- **What to add:** Switch smoothly between **Jason** and a second original lead (e.g., **Mina**), each with independent position, outfit, HP/armor, and weapons (`Tab`/`F5`, `SWITCH` touch icon, D-pad Down).
- **How to build it:** Create `src/player/roster.js` persisted in `Save.d.characters`. On switch, zoom orthographic camera smoothly up → pan across island → zoom down into the other character while the inactive lead idles naturally as an NPC.

### Stage 38 — Dynamic Weather & Storms
- **What to add:** Automatic cycle across **Clear, Sunny Haze, Overcast, Tropical Rain, Heavy Thunderstorm** (occasional lightning flash + distant thunder + slightly lower tire grip on wet asphalt).
- **How to build it:** Use a lightweight camera-anchored rain-streak `LineSegments` pool (zero per-drop draw calls), darkened sky/fog tint interpolation in `src/world/lighting.js`, and a wet-grip multiplier (`0.78×`) in `src/vehicles/vehicles.js`.

### Stage 39 — Swimming, Diving & Water Rescue
- **What to add:** Fall or walk into ocean/canals to **swim** instead of hitting an invisible wall or dying immediately; optional short **dive/breath bar** and climb-up ladders/ramps along docks & beaches.
- **How to build it:** Add `inWater` state to `P` when `!land(x, z)` and not boarding a boat; swap animation to swim stroke, lower player Y slightly with bobbing, add simple ripple ring, and allow `BOARD` from water onto nearby boats.

### Stage 40 — Wildlife & Ambient Life
- **What to add:** Coastal seagulls/pelicans gliding overhead, stray dogs/cats near neighborhoods, and **swamp gators** lurking near Cypress Swamp shorelines (warn before biting!).
- **How to build it:** Lightweight pooled 3D silhouettes (no `castShadow` on birds) with simple wander/flee state machines and small active radius around the player.

### Stage 41 — Retro Smartphone & Quick-Apps
- **What to add:** Pull-up compact retro phone overlay (`PHONE` button / `P` key) with: **Contacts** (call Brian/Dot for hints or taxi/mechanic), **GPS Quick-Pins** (Diner, Gun Shop, Garage, Airport, Safe House), **KeyGram** (short unlockable retro photo/text posts reacting to missions & chaos), and **Camera** snapshot mode.
- **How to build it:** Clean DOM overlay styled in `#1b1024` / `#f4efe6` bezel (zero heavy frameworks); pauses aiming while open.

### Stage 42 — Store Holdups & Cash Registers
- **What to add:** Hold up convenience stores/gas stations/pawn shops by aiming at the clerk inside → intimidating fill bar → clerk drops cash bag → triggers **witness timer** and local escape chase.
- **How to build it:** Reuse Stage 32 interior framework + Stage 21 witness system; track per-store cooldown so players can't spam the same register endlessly.

### Stage 43 — Multi-Step Heists
- **What to add:** 2–3 signature crew heists (e.g., *Marina Vault*, *Downtown Armored Car*, *Airport Hangar Job*) structured as: **Prep 1 (scout/getaway car)** → **Prep 2 (gear)** → **Finale (execute + split payout + dramatic escape)**.
- **How to build it:** Build on Stage 26 mission engine with persistent crew prep flags in `Save.d.heistState` and a crisp planning board inside the Safe House.

### Stage 44 — Garages, Respray & Vehicle Tuning
- **What to add:** Drive into a **Pay & Spray / Garage** bay to repair dents/smoke, pick a custom retro paint color, upgrade Engine / Brakes / Armor / Drift Grip, and **save 2–4 favorite vehicles** persistently.
- **How to build it:** Store owned vehicle records `{ type, color, mods }` in `Save.d.garages`; spawn saved cars cleanly inside the open garage bay on load.

### Stage 45 — Wardrobe & Barbershop Customization
- **What to add:** Visit clothing shop/barber to customize Jason's shirt, shorts/pants, shoes, hair style/color, hat, and glasses — updates immediately on the 3D outlined model and saves persistently.
- **How to build it:** Expose live appearance fields directly into the revamped `src/characters/person.js` builder (`applyLook(model, look)`).

### Stage 46 — Buyable Properties & Passive Income
- **What to add:** Buy coastal businesses (Marina Slip, Diner Share, Car Wash, Nightclub, Hangar) once you have enough cash; each unlocks a perk (free respray, saved boat/plane, faster heat clear) and pays periodic cash to pick up or collect via phone.
- **How to build it:** Simple property registry (`src/data/properties.js`) with `FOR SALE` signs outside; persist owned IDs and payout timer in `Save`.

### Stage 47 — High-Heat Escalation (4★–6★)
- **What to add:** Escalated late-game chases: **4★** roadblocks + cruiser PIT maneuvers, **5★** spike strips (temporary flat-tire wobble/slowdown) + SWAT armored vans, **6★** police helicopter overhead with sweeping ground spotlight cone.
- **How to build it:** Place temporary barricade props strictly on road-graph segments ahead of the player outside camera view, and attach a translucent cone/ground circle mesh for the chopper spotlight.

### Stage 48 — Stealth, Cover & Melee Combos
- **What to add:** Crouch/sneak mode (shrinks cop vision cone detection radius), light/heavy/dodge melee combo for unarmed fights, and simple auto-cover snap behind low walls/cars during gunfights.
- **How to build it:** Add `crouch` toggle/button when on foot, 3-hit melee timing window with knockback, and a noise/visibility multiplier checked by police line-of-sight.

### Stage 49 — Side Activities & Repeatable Challenges
- **What to add:** Replayable cash-grinding activities: **Street Races** (checkpoint loops), **Taxi Fares** (pick up & drop off passengers with tip timer), **Boat Time Trials**, and **Seaplane Ring Runs**.
- **How to build it:** Parameterize Stage 26's checkpoint ring & timer system so every activity shares the same lightweight runner and saves best times/high scores.

### Stage 50 — Fuel, Trunk Storage & Police Scanner
- **What to add:** Optional toggleable realism layer (Settings → `GAMEPLAY` so casual players can turn it off): gas station refueling, quick weapon/loot trunk swap behind owned cars, and short synthesized radio scanner callouts when wanted stars change (*"Suspect heading east in a red coupe"*).
- **How to build it:** Store `fuel` (`0–100`) per vehicle, refill cleanly at gas pumps, and queue short text + retro static beep banners in the HUD.

### Stage 51 — Random Dynamic World Events
- **What to add:** Unscripted living-world encounters while free-roaming: broken-down car needing a tow/lift, NPC street race passing by, purse snatcher chase (stop them for cash + bonus reputation), armored van convoy, and flare-lit beach supply drop.
- **How to build it:** Lightweight event director ticking every 45–90 s when not in a mission, spawning strictly off-screen 60–110 m away using current district rules and auto-cleaning up if player drives away.

### Stage 52 — Story Campaign Finale & Credits
- **What to add:** Ties together all Key Lento characters (Brian, Dot, Dale, crew partner) in a multi-phase finale across Downtown, the Bridges, and the Airport → dramatic getaway → celebratory retro scrolling credits over a golden sunset cruise of the whole island → unlocks **Full Free-Roam 100% Checklist** (`SAVE` carries everything forward).
- **Done when:** Credits roll cleanly with replayable missions/activities unlocked and zero broken state afterward.

---

## Immediate Next Milestone
Ready for **Stage 31 — In-Car Procedural Synth Radio** (`OFF` + *Sunset FM*, *Key Vibes*, *Heat Wave*, *Lento Country*).
