# Changelog

All notable changes to **RETRO COAST — KEY LENTO** are recorded here.

## [0.18.1] — 2027-01-02 (Overhaul Commit 1: Smart Traffic AI, Horns & Upgraded Car Lights)
### Added
- **Driver Personalities & Anti-Gridlock Traffic AI** (`src/vehicles/traffic.js`): Added `calm`, `normal`, `fast`, and `cautious` driver profiles with varied cruise speeds, following gaps, reaction delays, smooth velocity-tracking accel/braking curves, intersection cross-traffic yielding, pre-turn amber blinkers, and lateral steer-around bypasses when blocked.
- **Class-Based Vehicle Horns & Headlight Flashing** (`src/audio/audio.js`, `src/vehicles/vehicles.js`, `src/npc/npc.js`): Added `Aud.horn()` with distinct synthesized sounds for `compact`, `sedan`, `truck`, `airhorn`, `classic`, `police`, and `boat`, plus `H` / touch `HORN` / gamepad `L3`, `L` high-beam toggle on ground cars, AI road-block horn + double headlight flash warnings, and a lightweight `NPC.onHorn()` step-aside hook.
- **Upgraded 3D Vehicle Lighting** (`src/vehicles/models.js`, `src/world/nightLights.js`): Shared zero-extra-shadow materials for crisp dual headlight lenses + high-beam flash cones, dim-red running taillights vs. vivid crimson brake lights with soft rear wash, recessed dual reverse-lamp lenses + warm-white wash shown strictly while reversing, and pulsing amber corner turn-signal/hazard blinkers.

## [0.18.0] — 2027-01-02 (Stage 31: In-Car Procedural Synth Radio — 20 Stations / 60 Songs)
### Added
- **Procedural Web Audio Synth Radio** (`src/audio/radio.js`): Lightweight zero-MP3 lookahead sequencer (`25 ms` tick, `110 ms` window) that runs strictly while inside a vehicle and stops immediately on exit, pause, tab hide, or `OFF`.
  - **OFF + 20 distinct genre stations & 60 unique original songs** (`3` songs per station with auto-advance after 16 bars): *Sunset FM*, *Key Vibes*, *Heat Wave*, *Lento Country*, *Palm Vapor*, *Brick City*, *Coral House*, *Pier DnB*, *Late Lo-Fi*, *Bossa Bay*, *Gulf Rock*, *Neon Disco*, *Bridge Techno*, *Harbor Jazz*, *Lagoon Drift*, *Calle Salsa*, *Pixel 8-Bit*, *Dock Blues*, *Sky Trance*, and *Surf Breaker*.
  - Analog dial-click tuning blip when switching stations or tracks.
- **Cross-Device Controls, Song Skip & 20-Station Tuner UI** (`index.html`, `src/styles/main.css`, `src/ui/bindings.js`, `src/input/input.js`, `src/input/controls.js`):
  - Dashboard `#radio-row` (`#radio-prev`, `#radio-btn`, `#radio-skip`, `#radio-dial`) inside the vehicle speedometer bar, `R` / `Shift+R` station stepping, `[` / `]` song skipping, `U` tuner overlay toggle, and gamepad D-pad Right while driving/flying (`R` still reloads and `[`/`]` cycle weapons on foot).
  - Sleek cream/ink `#radio-toast` frequency dial showing station badge, name, genre, active song title/artist, track `1–3/3`, and station `1–20/20`.
  - Responsive `#rtuner` 20-station grid overlay (3 columns desktop, 2 columns compact mobile) with direct station jump and prev/next song buttons.
- **Volume & Save Persistence** (`src/core/save.js`, `src/ui/ui.js`): Persists `Save.d.radio` (`0..20`) and `Save.d.vr` (new `RADIO` slider in Settings → `AUDIO`) while respecting `MASTER` (`Save.d.vm`) and `MUTE` (`Save.d.mute`).

## [0.17.0] — 2027-01-02 (Stage 30: Full Web Audio SFX Engine)
### Added
- **Multi-bus Web Audio mixer & master limiter** (`src/audio/audio.js`, `src/ui/ui.js`): Separate `master`, `sfxBus`, `engineBus`, and `ambBus` gain nodes routed through a soft `DynamicsCompressorNode` limiter so simultaneous collisions, shots, and sirens never clip. Wired cleanly to Settings → `AUDIO` (`MASTER`, `SFX`, `AMBIENT`, `SOUND` mute) and `visibilitychange` / `pagehide` lifecycle hooks.
- **Full procedural SFX suite**:
  - **Engine & aircraft profiles** (`src/main.js`, `src/audio/audio.js`): Speed-responsive synthesis for `car`, `bike`, `boat`, `heli` (blade thump + turbine), and `plane` (twin propeller drone).
  - **Tire screech** (`src/vehicles/dust.js`): Cooldown-throttled drift and handbrake squeal (`Aud.screech`).
  - **Metallic crash thuds** (`src/audio/audio.js`): Multi-layer sub thump + metallic crunch with anti-scrape cooldown (`Aud.bump`).
  - **Surface-aware footsteps** (`src/world/geometry.js`, `src/player/player.js`): Zero-allocation `surfaceAt(x, z)` feeds `'asphalt'`, `'wood'`, `'sand'`, and `'grass'` stride SFX.
  - **Distance-attenuated Doppler sirens** (`src/game/wanted.js`): Nearest active cruiser computes distance (`<= 105 m`) and radial approach velocity to shift siren pitch and lowpass cutoff (`Aud.sirenDoppler`).
  - **UI clicks & cash register ding** (`src/ui/bindings.js`, `src/ui/weaponCard.js`, `src/game/shops.js`, `src/missions/m01_rent.js`): Crisp button clicks across overlays/HUD and bright two-tone cash register chimes on shop purchases, meal pay, cash pickups, and rent collection.
- **First-tap mobile AudioContext unlock** (`src/ui/bindings.js`): Listens across `pointerdown`, `touchstart`, and `keydown` until `AudioContext.state === 'running'`.

## [0.16.0] — 2027-01-02 (Stage 29: Mission 2 — Air Drop)
### Added
- **Mission 2: *Air Drop*** (`src/missions/m02_airdrop.js`): Coastal smuggling flight mission starting at the East Seaplane Pier (`x: 294, z: -22`, `$2,500` reward):
  - Resets and prepares the Pelican Seaplane cleanly at the East Pier on start and retry.
  - **3 glowing translucent sky rings** (`East Bay`, `South Reef`, `Beach Approach`) built from shared `TorusGeometry` with `castShadow = false`, subtle inner spinning halos, and generous flying-speed registration.
  - **South Beach drop zone**: Painted outlined `X` on the sand with a translucent vertical drop column and animated **crate + parachute drop** drifting down onto the target.
  - **Optional coastal patrol heat**: Buzzing too low over Downtown/Strip triggers 1–2★ `LOW FLYOVER` alerts with generous cooldown.
  - **Safe return finish**: Land softly inside the East Pier mooring radius to earn `$2,500` and save `'m02_airdrop'`.
- **Contextual all-device mission action button** (`src/missions/engine.js`, `src/ui/bindings.js`, `src/input/input.js`, `index.html`, `src/styles/main.css`): Reusable `setAction` / `clearAction` / `triggerAction` API powering the magenta `DROP [G]` button (shown only while inside the drop-zone cylinder, works on touch tap or `G` key across desktop, tablet, and phone).
- **Minimap ring previews & off-screen arrow** (`src/ui/minimap.js`): Draws `Missions.extraBlips` for upcoming sky rings and a crisp directional arrow pointing to off-screen mission objectives.

## [0.15.0] — 2027-01-02 (Stage 28: Pelican Seaplane & Helicopter Flight Controls)
### Added
- **Real flight physics** (`src/vehicles/flight.js`, `src/config/vehicles.js`, `src/vehicles/vehicles.js`):
  - **Sky Chopper (`heli`)**: Vertical lift, hover hold, nimble yaw, safe landing on flat ground/pads/roads (`LAND` / `L`), and collision clearance above `1.8 m`.
  - **Pelican Seaplane (`plane`)**: Registered as a pilotable aircraft beside the East Pier (`+X` forward alignment), requires water takeoff roll (`>= 12 m/s`), glides smoothly, banks into turns, and lands safely on water or flat land with zero instant-explode on gentle bumps.
  - **Mid-air exit guard**: Blocks bailing out above `2.4 m` (`SAFE_EXIT_ALT`) with a descend prompt; adds radial pier-exit probes so exiting the seaplane near the East Pier never soft-locks.
- **Spinning rotors, propeller & ground shadow** (`src/vehicles/models.js`, `src/world/landmarks.js`): Main and tail rotor groups on `heli`, crossed nose propeller group on `plane`, pitch/roll fuselage banking, and altitude-scaled ground-projected shadow discs (`castShadow = false`).
- **Contextual air controls & altitude HUD** (`src/input/controls.js`, `src/input/input.js`, `src/game/game.js`, `src/camera/camera.js`, `index.html`, `src/styles/main.css`):
  - New `air` mode with steer-only left joystick/wheel or arrows, right-side `GAS` / `BRAKE/REV` plus stacked `UP`, `DOWN`, and `LAND` touch buttons, keyboard (`Space`/`Shift`, `C`/`Ctrl`, `L`), and gamepad (`A`/`B`, triggers) bindings.
  - Live `ALT m` badge and `AIRBORNE` / `LANDED` status inside the speedometer card, blue `BOARD` prompt for boats and aircraft, and gentle altitude camera zoom-out.

## [0.14.0] — 2027-01-02 (Stage 27: Mission 1 — Rent Collection)
### Added
- **Mission 1: *Rent Collection*** (`src/missions/m01_rent.js`): Full multi-stop mission from Brian's marker beside Dot's Diner across 3 Key Lento debtors before returning to Dot's Diner:
  - **Sal** (Melody's Bar lot): pays `$400` immediately when confronted.
  - **Toby** (Strip Mall lot): tries to flee on foot when approached (`>95 m` fails the mission; catch or hit him to collect `$500`) with zero-allocation gliding objective marker (`moveObjective`).
  - **Dale** (South Houses): resists with slow telegraphed pistol shots and melee + triggers a witness phone-call timer (`75 HP`, drops collectible `$600` cash bag on defeat).
- **Mission combat targets & minimap blips** (`src/missions/engine.js`, `src/player/combat.js`, `src/ui/minimap.js`): Reusable `Missions.targets` support across melee and projectile hit detection with overhead spinning arrows, hit flash, knockback, and colored minimap blips.
- **Reward unlock** (`src/game/shops.js`): Completing `m01_rent` awards `$1,500`, clears wanted heat if out of cop sight, saves progress, and unlocks a permanent **15% Pawn & Gun Shop discount** on weapons, ammo, and body armor.

## [0.13.0] — 2027-01-02 (Stage X3: Mobile & Stability Guardrails + Stage 26: Mission Framework)
### Added
- **Stage X3 — Mobile & Stability Guardrails**:
  - Save migration helper `migrateSave()` in `src/core/save.js` with version validation, finite numeric clamping, and `doneMissions` persistence.
  - Web Audio `suspend()`/`resume()` and `document.hidden` loop pause on `visibilitychange` / `pagehide` so audio and battery pause cleanly when minimizing Brave.
  - Multi-touch reset hooks in `src/input/input.js` (`clearInput()` clears active `pointerId`s and `dirState`), `preventDefault()` on joystick, and WebGL `webglcontextlost`/`webglcontextrestored` handling in `src/engine/renderer.js`.
  - Extra safe-edge margins (`24px` + `env(safe-area-inset-*)`), `touch-action: none` on HUD controls, and `overscroll-behavior: contain` on overlays.
- **Stage 26 — Mission Framework & Retro Banner Cards**:
  - Reusable state machine (`src/missions/engine.js`): `idle` → `briefing` → `active` → `passed` / `failed` with `registerMission(def)`, shared pulsing marker rings & vertical beacons, automatic GPS route pinning, and clean fail/retry reset (restores HP, clears wanted stars, removes temporary meshes & GPS pins).
  - Retro cream/ink HUD cards (`src/ui/missionHud.js`, `index.html`, `src/styles/main.css`): `MISSION START` briefing card, top-center objective pill with progress/timer, `PASSED! +$` and `FAILED — RETRY` banners, and synth pass/fail/start chimes (`src/audio/audio.js`).
  - Gold `M` mission-giver blips and pulsing objective beacon rings on the minimap (`src/ui/minimap.js`).
  - Repeatable starter test mission **KEY LENTO ERRAND** (`src/missions/m00_test.js`) triggered from Brian's marker beside Dot's Diner (`$250` reward, 2 checkpoints with GPS routing).

## [0.12.0] — 2027-01-02 (Stage 25: Automatic Day/Night World Illumination)
### Added
- **24-hour automatic lighting cycle** (`src/config/lighting.js`, `src/world/lighting.js`): Full 20-minute cycle (`0.02 h/s`) smoothly interpolating through Night (`0x19184a` indigo-purple with readable bounce shadows), Dawn, Morning, Day, Golden Sunset, and Violet Dusk; exposes `Light.period`.
- **Shared-material night window glow** (`src/world/nightLights.js`, `src/world/helpers.js`): Zero extra draw calls — deterministic ~68% lit ratio across residential (`winWarm` amber `#ffd67a`) and commercial/police/downtown (`winCool` cyan `#a8efff`) windows that automatically illuminate at dusk and dim at dawn.
- **Neon shop sign halos**: Cached additive glow planes behind Dot's Diner (`EAT`/`DOT'S`), Gas Station, Strip Mall (`THRIFT`/`PAWN`/`VIDEO`/`LAUNDRY`), Bar, Police Station, Downtown towers, Fruit Stand, `MULLET'S`, and `SHRIMP`.
- **Marina turquoise dock lights & yard pools** (`src/world/landmarks.js`): Shared `dockHead` beacons + instanced turquoise `dockGlow` pools across marina piers and the seaplane pier, plus dusk-activated pools at the police yard lamp, Dot's Diner, Gas canopy, and Bar porch.
- **HUD clock**: Subtle warm amber tint on `#clk` during night hours.

## [0.11.0] — 2027-01-01 (Police/Wanted Overhaul + Player & Vehicle Durability)
### Changed
- **Witness & Crime Reporting**: Hitting 1 pedestrian no longer grants an instant wanted star — triggers a `3.5–5.0 s` witness phone-call timer with floating `!` icon (`flee > 38 m` or knock witness out to cancel). Nearby cop LOS, repeated hits within `12 s`, or hitting a cop trigger stars immediately.
- **GTA 4 + 5 + 6 Police, Wanted & Spawning** (`src/game/wanted.js`, `src/ui/minimap.js`):
  - Off-screen spawns (`45–80 m` away, never inside camera view or straight ahead).
  - Strict active caps: `1★` 2/0, `2★` 3/1, `3★` 5/2, `4–5★` 6/3, `6★` 7/4 (`18 s` respawn cooldown).
  - Killable cops with white hit flash, knockback & `+$25` drop (`68 HP` patrol, `110 HP` SWAT). `1★` baton-only; `2★+` `0.60 s` telegraphed aim beam & slow visible bullets.
  - Translucent red/blue search circle on `lastKnown`, cop sight cones (`34 m / 65°` foot, `40 m / 55°` cruiser), flashing escape timers (`12/18/25/32/40 s`, `2.2×` faster outside circle), and car-swap heat cooling (`+5 s` head start, `-20%` search radius).
- **Player HP & Armor**: Raised max HP to `180`, added `100` max Armor bar (`#armw`/`#armb`, absorbs damage first, Pawn Shop `$60 -> +50`, 2 world pickups), `#hitflash` red edge vignette, and `0.55 s` hit i-frames. Dot's Diner meal heals `+75 HP` (`$15`).
- **Class-Scaled Vehicle HP & Fair Damage Physics** (`src/config/vehicles.js`, `src/vehicles/vehicles.js`): Light `120–160`, Standard `240–300`, Sturdy/Sports/Boats `320–420`, Heavy/Emergency `450–650`, Armored `750–1000`. Added `6.0 m/s` min impact speed, `0.35 s` per-hit cooldown, `22% maxHp` single-hit cap, and progressive stages (`>60%` clean, `35–60%` white smoke, `15–35%` dark smoke + `0.84×` speed cap, `1–15%` hood fire `5.5–7.5 s` fuse, `0%` wrecked shell).

## [0.10.0] — 2027-01-01 (Stage X2: Clean Contextual Mobile Controls)
### Changed
- **Decoupled Aim & Shoot**: Dragging the right-side `AIM` stick strictly rotates the player and reticle — outer-ring auto-fire is removed. Only the dedicated `SHOOT` button fires weapons on mobile (PC left-click / `F` unchanged).
- **Strict contextual buttons**:
  - Unarmed on foot (`FISTS` / `BAT`): hides `AIM` and `RLD`, showing a crisp `PUNCH` (or `SWING`) button.
  - Holding a gun on foot: shows `AIM` + `SHOOT` + `RLD` + weapon card.
  - Vehicles: teal `ENTER` near cars, blue `BOARD` near boats, red `EXIT` inside vehicles.
- **2 clean mobile Driving modes** (`Settings → CONTROLS → STEER:`):
  - `STICK / WHEEL`: Left-side steering wheel/joystick is strictly steer-only (vertical movement never triggers gas/brake).
  - `ARROWS`: Crisp `◀` / `▶` steering buttons on the left.
  - In both modes, the right side always displays `GAS`, `BRAKE/REV`, and `DRIFT`.

## [0.9.0] — 2027-01-01 (Stage X1: Pacing, Progression & Fair Police Balance)
### Changed
- **Start unarmed**: New saves start with `FISTS` only (`owned: ['fists']`), `$50` cash, and `150` max HP (`Save` migrates `owned` safely). Locked weapons stay visible in the playing-card deck with `LOCK $price` badges and cannot be equipped or cycled until bought.
- **Fair police escalation** (`src/game/wanted.js`):
  - `1★`: Officers chase on foot to arrest with gentle baton taps (`6` dmg on cooldown) — **no instant gunfire**.
  - `2★+`: Officers show a **telegraphed aim warning beam** (`0.55s`) before firing **slow, visible, dodgable enemy projectiles** (`24–32 m/s`) with moderate spread and slower fire rates (`2.4s` at `2★`).
  - Forgiving **lose-stars cooldown** (`5.5 + stars * 1.4` s out of LOS) awards a clean-escape cash bonus (`+$25 * stars`).
- **Player survivability**: Raised max HP to `150` with `0.85s` hit invulnerability frames (i-frames) and visible blink feedback.
### Added
- `src/game/shops.js` — **Dot's Diner** meal recovery (`$15` → `+60 HP`), **Pawn & Gun Shop** overlay (`#shop`) for unlocking weapons and buying ammo packs, and `12` respawning world pickups (`8` cash bundles + `4` medkits).

## [0.8.0] — 2027-01-01 (Stage 24: Remade Weapon & Firing System)
### Added
- Full 7-card weapon roster in `src/player/weapons.js` (Fists, Bat, Pistol, SMG, Revolver, Shotgun, Rifle) with real magazines, reserve ammo, timed reload (`R` / `RLD` / auto-reload), forward-aligned 3D gun props, and `DMG`/`ROF`/`RNG` stat bars on cards.
- `src/player/combat.js` — rebuilt with visible glowing flying projectiles (swept segment collision), bright pixel muzzle flash + additive ground glow disc, bouncing brass shells, sweeping melee slash arcs, dynamic bloom, arm recoil kick, world-space & projected HUD hit markers, and micro screen shake.
- Target-aware 16-dir sightline (`src/player/aim.js`: cream clear, amber vehicle, red NPC/officer) and twin-stick outer-ring auto-fire on `#aimpad`.
### Fixed
- Buffered firing (`In.fireQueued`) across PC left-click / `F`, mobile canvas tap, `FIRE` button, and gamepad `RT` so quick clicks and taps never drop between frames.
- Default new-game weapon changed to `PISTOL` (`12/72`) so clicking immediately fires a visible round.
- Fixed 3D held gun orientation inside `P.g.userData.AR` local space so barrels point straight forward along the aim line.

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
