// Stage 18: Key Lento weighted procedural parking spawner, curated per-model retro color palettes
// across all 43 vehicle classes, residential driveways/curbs, and live traffic config.
export const SPAWNS = {
  player: { x: 6, z: -12.5 },
  // Guaranteed iconic spawns (Seaplane is built in landmarks.js)
  vehicles: [
    { type: 'taxi',  x: 2.5,  z: -14.2, h: 0 },
    { type: 'boat',  x: 150,  z: -132,  h: Math.PI },
    { type: 'heli',  x: 175,  z: -74,   h: Math.PI / 2 }
  ],
  // Fallback retro palette (kept for compatibility)
  parkingColors: [
    0x2a6fdb, 0xe4572e, 0xf9c74f, 0x8a9aa5, 0xd62828, 0x1fb5a8,
    0x4f6d5c, 0xf4efe6, 0x7e4bc4, 0xff8fb1, 0x3b6ea5, 0xe9c46a,
    0x2f5f6a, 0x7ad645, 0xff7b29, 0x5c3d24
  ],
  // Curated per-model retro color palettes for all 43 vehicle classes
  modelColors: {
    // Everyday street cars
    sedan:       [0x2a6fdb, 0x4f6d5c, 0xc9b79c, 0x8a9aa5, 0xa83232, 0x3b6ea5, 0xf4efe6],
    coupe:       [0xf9c74f, 0xd62828, 0x1fb5a8, 0x2a6fdb, 0xf4efe6, 0xff7b29],
    super:       [0xf26419, 0xffcf33, 0xd62828, 0xf4efe6, 0x1fb5a8, 0x7e4bc4],
    taxi:        [0xf9c74f],
    muscle:      [0xe4572e, 0xd62828, 0x1d3557, 0xf9c74f, 0x2fb5a8, 0x2b2435],
    pickup:      [0x8a3a2a, 0x4f6d5c, 0x3b6ea5, 0xd9c3a3, 0xb5442b, 0x5c4033],
    suv:         [0x2f5f6a, 0x4f6d5c, 0x354252, 0xd8d0be, 0x8a3a2a, 0xf4efe6],
    van:         [0xf4efe6, 0x4f6d5c, 0x627385, 0xc9bca2, 0x3b6ea5],
    garbage:     [0x2e8b4a],
    frosty:      [0xff8fb1],
    police:      [0x1b1024],
    boat:        [0xf4efe6, 0x1fb5a8, 0x3b6ea5, 0xe4572e],
    // Stage 13 street cars
    hatch:       [0x2fb5a8, 0xf9c74f, 0xe4572e, 0x5ea9e6, 0x7ad645, 0xf4efe6],
    wagon:       [0xf0e4c8, 0x84a59d, 0xd9c3a3, 0x5ea9e6, 0xb8c2a8],
    convertible: [0xff6b8b, 0x7ec8e3, 0xf9c74f, 0xf4efe6, 0x1fb5a8, 0xe63946],
    lowrider:    [0x7e4bc4, 0xd91e78, 0x1fb5a8, 0xf9c74f, 0x2a6fdb],
    buggy:       [0xffcf33, 0xf26419, 0x1fb5a8, 0xff6b8b, 0x7ad645],
    minivan:     [0x5ea9e6, 0xa8d0db, 0xc9b79c, 0x8a3a2a, 0x4f6d5c],
    limo:        [0x1e1929, 0xf4efe6],
    compact:     [0x7ad645, 0x5ea9e6, 0xff8fb1, 0xf9c74f, 0xf4efe6],
    panelvan:    [0x45c4b0, 0xf9c74f, 0xff8fb1, 0x7ec8e3, 0xe9c46a],
    classic:     [0x7ec8e3, 0xf6b8c8, 0xb9e6c4, 0xf4efe6, 0xf9e3a0, 0xe4572e],
    // Stage 14 performance, heavy & emergency
    ambulance:   [0xf4efe6],
    firetruck:   [0xd62828],
    swat:        [0x2b3240],
    towtruck:    [0xf4a261, 0xd62828, 0x3b6ea5, 0xf9c74f],
    dumptruck:   [0xe9c46a, 0xf26419, 0x8a9aa5],
    schoolbus:   [0xf9c74f],
    flatbed:     [0x3b6ea5, 0x4f6d5c, 0x8a3a2a, 0xd62828],
    rally:       [0x2a6fdb, 0xf4efe6, 0xe4572e, 0xf9c74f],
    driftcar:    [0xd91e78, 0x1fb5a8, 0xf26419, 0x7e4bc4, 0xf4efe6],
    monstercar:  [0x52b732, 0xe4572e, 0x2a6fdb, 0xf9c74f],
    // Stage 15 bikes, water & air
    sportbike:   [0xe63946, 0x2a6fdb, 0x7ad645, 0xf26419, 0xf4efe6],
    cruiser:     [0x1fb5a8, 0x2b2435, 0x8a3a2a, 0xd62828, 0x3b6ea5],
    scooter:     [0xff8fb1, 0x7ec8e3, 0xf9e3a0, 0xb9e6c4, 0xf4efe6],
    dirtbike:    [0xff7b29, 0x7ad645, 0xf9c74f, 0x2a6fdb],
    jetski:      [0xffcf33, 0x1fb5a8, 0xe63946, 0xff6b8b],
    speedboat:   [0xe63946, 0x2a6fdb, 0xf9c74f, 0xf4efe6],
    yacht:       [0xf4efe6],
    fishingboat: [0x2f8f83, 0x3b6ea5, 0x8a3a2a, 0xd9c3a3],
    inflatable:  [0xf26419, 0xf9c74f, 0x8a9aa5],
    golfcart:    [0xf4efe6, 0xb9e6c4, 0xf9e3a0, 0x7ec8e3],
    heli:        [0x2a6fdb, 0xd62828, 0xf4efe6]
  },
  // Weighted vehicle pools per district (common frequent, hypercars/limos/yacht rare!)
  parkingPools: {
    diner: [
      { t: 'sedan', w: 7 }, { t: 'coupe', w: 4 }, { t: 'pickup', w: 6 }, { t: 'hatch', w: 5 },
      { t: 'wagon', w: 4 }, { t: 'classic', w: 3 }, { t: 'convertible', w: 2 }, { t: 'muscle', w: 2 },
      { t: 'frosty', w: 1 }, { t: 'scooter', w: 3 }, { t: 'sportbike', w: 1 }, { t: 'super', w: 1 },
      { t: 'driftcar', w: 1 }, { t: 'golfcart', w: 2 }
    ],
    strip: [
      { t: 'sedan', w: 8 }, { t: 'hatch', w: 6 }, { t: 'minivan', w: 5 }, { t: 'suv', w: 5 },
      { t: 'van', w: 4 }, { t: 'pickup', w: 5 }, { t: 'compact', w: 5 }, { t: 'coupe', w: 3 },
      { t: 'wagon', w: 4 }, { t: 'taxi', w: 2 }, { t: 'lowrider', w: 1 }, { t: 'rally', w: 1 },
      { t: 'cruiser', w: 2 }, { t: 'ambulance', w: 1 }, { t: 'towtruck', w: 1 }, { t: 'schoolbus', w: 1 }
    ],
    downtown: [
      { t: 'sedan', w: 6 }, { t: 'suv', w: 5 }, { t: 'coupe', w: 4 }, { t: 'convertible', w: 2 },
      { t: 'classic', w: 2 }, { t: 'limo', w: 1 }, { t: 'super', w: 1 }, { t: 'swat', w: 1 },
      { t: 'firetruck', w: 1 }, { t: 'ambulance', w: 1 }, { t: 'police', w: 2 }, { t: 'sportbike', w: 2 }
    ],
    residential: [
      { t: 'sedan', w: 8 }, { t: 'hatch', w: 6 }, { t: 'wagon', w: 6 }, { t: 'minivan', w: 5 },
      { t: 'compact', w: 5 }, { t: 'suv', w: 4 }, { t: 'pickup', w: 4 }, { t: 'classic', w: 2 },
      { t: 'convertible', w: 2 }, { t: 'coupe', w: 2 }, { t: 'scooter', w: 3 }, { t: 'golfcart', w: 2 }
    ],
    night: [
      { t: 'muscle', w: 5 }, { t: 'lowrider', w: 4 }, { t: 'coupe', w: 5 }, { t: 'convertible', w: 3 },
      { t: 'classic', w: 4 }, { t: 'driftcar', w: 2 }, { t: 'sportbike', w: 3 }, { t: 'cruiser', w: 4 },
      { t: 'sedan', w: 4 }, { t: 'taxi', w: 2 }
    ],
    yard: [
      { t: 'pickup', w: 6 }, { t: 'van', w: 5 }, { t: 'flatbed', w: 3 }, { t: 'dumptruck', w: 3 },
      { t: 'towtruck', w: 3 }, { t: 'garbage', w: 2 }, { t: 'suv', w: 2 }, { t: 'dirtbike', w: 2 }
    ],
    trailer: [
      { t: 'pickup', w: 6 }, { t: 'sedan', w: 5 }, { t: 'wagon', w: 4 }, { t: 'compact', w: 4 },
      { t: 'hatch', w: 3 }, { t: 'lowrider', w: 2 }, { t: 'van', w: 3 }, { t: 'cruiser', w: 2 },
      { t: 'scooter', w: 2 }, { t: 'muscle', w: 2 }
    ],
    beach: [
      { t: 'panelvan', w: 5 }, { t: 'buggy', w: 4 }, { t: 'convertible', w: 4 }, { t: 'dirtbike', w: 3 },
      { t: 'golfcart', w: 3 }, { t: 'scooter', w: 3 }, { t: 'monstercar', w: 1 }, { t: 'pickup', w: 2 }
    ],
    water: [
      { t: 'jetski', w: 4 }, { t: 'speedboat', w: 3 }, { t: 'inflatable', w: 3 },
      { t: 'fishingboat', w: 3 }, { t: 'boat', w: 3 }, { t: 'yacht', w: 1 }
    ]
  },
  // 39 scattered parking spots across lots, residential curbs, driveways, alleys, bar, beach & marina
  parkingSpots: [
    // Dot's Diner lot
    { pool: 'diner',       x: -10.5, z: -18.5, h: Math.PI / 2, chance: 0.78 },
    { pool: 'diner',       x: -1.5,  z: -18.5, h: Math.PI / 2, chance: 0.65 },
    { pool: 'diner',       x: 11.0,  z: -18.5, h: Math.PI / 2, chance: 0.55 },
    // Gas Station & Strip Mall
    { pool: 'strip',       x: -92,   z: -14.8, h: Math.PI / 2, chance: 0.72 },
    { pool: 'strip',       x: -106,  z: -14.8, h: Math.PI / 2, chance: 0.58 },
    { pool: 'strip',       x: 45,    z: -15.2, h: Math.PI / 2, chance: 0.68 },
    { pool: 'strip',       x: 56,    z: -15.2, h: Math.PI / 2, chance: 0.55 },
    { pool: 'strip',       x: 68,    z: -15.2, h: Math.PI / 2, chance: 0.60 },
    { pool: 'strip',       x: 84,    z: -15.2, h: Math.PI / 2, chance: 0.62 },
    { pool: 'strip',       x: 118,   z: -15.2, h: Math.PI / 2, chance: 0.52 },
    // Melody's Bar (nightlife curb/lot)
    { pool: 'night',       x: 152,   z: -13.0, h: Math.PI / 2, chance: 0.75 },
    { pool: 'night',       x: 164,   z: -13.0, h: Math.PI / 2, chance: 0.65 },
    { pool: 'night',       x: 174,   z: -18.0, h: 0,           chance: 0.50 },
    // North Downtown
    { pool: 'downtown',    x: -44,   z: -59,   h: Math.PI / 2, chance: 0.62 },
    { pool: 'downtown',    x: -34,   z: -59,   h: Math.PI / 2, chance: 0.68 },
    { pool: 'downtown',    x: -16,   z: -59,   h: Math.PI / 2, chance: 0.55 },
    { pool: 'downtown',    x: -4,    z: -59,   h: Math.PI / 2, chance: 0.62 },
    { pool: 'downtown',    x: 14,    z: -74,   h: -Math.PI / 2, chance: 0.55 },
    // Residential driveways & curbs (clear of houses at z=22..34 and sidewalks at z=10..11.4)
    { pool: 'residential', x: -51,   z: 17.5,  h: Math.PI / 2, chance: 0.60 },
    { pool: 'residential', x: -24,   z: 17.5,  h: Math.PI / 2, chance: 0.65 },
    { pool: 'residential', x: -2,    z: 17.5,  h: Math.PI / 2, chance: 0.60 },
    { pool: 'residential', x: 48,    z: 18.0,  h: Math.PI / 2, chance: 0.65 },
    { pool: 'residential', x: 82,    z: 18.0,  h: Math.PI / 2, chance: 0.60 },
    { pool: 'residential', x: 100,   z: 18.0,  h: Math.PI / 2, chance: 0.50 },
    { pool: 'residential', x: -124,  z: 18.0,  h: Math.PI / 2, chance: 0.58 },
    { pool: 'residential', x: 236,   z: 24.5,  h: Math.PI / 2, chance: 0.62 },
    // Fruit stand roadside pull-off
    { pool: 'residential', x: 64,    z: 66.0,  h: Math.PI / 2, chance: 0.55 },
    // Boat Yard & Industrial
    { pool: 'yard',        x: 146,   z: -88,   h: 0,           chance: 0.72 },
    { pool: 'yard',        x: 164,   z: -88,   h: 0,           chance: 0.58 },
    { pool: 'yard',        x: 182,   z: -88,   h: 0,           chance: 0.50 },
    // Trailer Park
    { pool: 'trailer',     x: -178,  z: 32,    h: Math.PI / 2, chance: 0.65 },
    { pool: 'trailer',     x: -198,  z: 32,    h: -Math.PI / 2, chance: 0.60 },
    { pool: 'trailer',     x: -158,  z: 32,    h: -Math.PI / 2, chance: 0.52 },
    // South Beach (south of boardwalk at z=84 ± 2.6)
    { pool: 'beach',       x: -104,  z: 96,    h: 0.35,        chance: 0.65 },
    { pool: 'beach',       x: -78,   z: 98,    h: -Math.PI / 2, chance: 0.62 },
    // Marina & Coast water slips
    { pool: 'water',       x: 136,   z: -126,  h: Math.PI,     chance: 0.68 },
    { pool: 'water',       x: 168,   z: -134,  h: Math.PI,     chance: 0.62 },
    { pool: 'water',       x: 186,   z: -144,  h: Math.PI * 0.5, chance: 0.48 },
    { pool: 'water',       x: -248,  z: -112,  h: Math.PI * 0.5, chance: 0.62 }
  ],
  traffic: {
    types: [
      'sedan', 'sedan', 'sedan', 'coupe', 'hatch', 'hatch', 'wagon', 'minivan', 'compact',
      'taxi', 'taxi', 'pickup', 'pickup', 'suv', 'van', 'classic', 'convertible',
      'muscle', 'lowrider', 'panelvan', 'garbage', 'frosty', 'towtruck',
      'dumptruck', 'schoolbus', 'flatbed', 'ambulance', 'rally', 'driftcar',
      'sportbike', 'cruiser', 'scooter'
    ],
    colors: [0x2a6fdb, 0xe4572e, 0xf9c74f, 0x8a9aa5, 0xd62828, 0x1fb5a8, 0x4f6d5c, 0x7e4bc4, 0xff8fb1, 0x7ec8e3],
    lanes: [
      { z: 3.2, dir: 1, speed: 9.2, count: 4 },
      { z: 6.4, dir: 1, speed: 11.4, count: 4 },
      { z: -3.2, dir: -1, speed: 9.6, count: 4 },
      { z: -6.4, dir: -1, speed: 11.8, count: 4 }
    ],
    crossStreetCars: 4,
    wrapX: 280
  }
};
