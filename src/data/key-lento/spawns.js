// Key Lento procedural weighted parking spawner & live traffic config.
// Every session fills ~55-70% of realistic parking spots with district-appropriate random vehicles & colors.
export const SPAWNS = {
  player: { x: 6, z: -12.5 },
  // Only a few guaranteed iconic spawns — everything else is randomized on load!
  vehicles: [
    { type: 'taxi',  x: 2.5,  z: -14.2, h: 0 },
    { type: 'boat',  x: 150,  z: -132,  h: Math.PI },
    { type: 'heli',  x: 175,  z: -74,   h: Math.PI / 2 }
  ],
  parkingColors: [
    0x2a6fdb, 0xe4572e, 0xf9c74f, 0x8a9aa5, 0xd62828, 0x1fb5a8,
    0x4f6d5c, 0xf4efe6, 0x7e4bc4, 0xff8fb1, 0x3b6ea5, 0xe9c46a,
    0x2f5f6a, 0x7ad645, 0xff7b29, 0x5c3d24
  ],
  // Weighted vehicle pools per district (higher w = more common, lower w = rare treat)
  parkingPools: {
    diner: [
      { t: 'sedan', w: 5 }, { t: 'coupe', w: 4 }, { t: 'pickup', w: 4 }, { t: 'hatch', w: 4 },
      { t: 'wagon', w: 3 }, { t: 'classic', w: 3 }, { t: 'convertible', w: 2 }, { t: 'muscle', w: 2 },
      { t: 'frosty', w: 2 }, { t: 'scooter', w: 3 }, { t: 'sportbike', w: 1 }, { t: 'super', w: 1 },
      { t: 'driftcar', w: 1 }, { t: 'golfcart', w: 2 }
    ],
    strip: [
      { t: 'sedan', w: 6 }, { t: 'hatch', w: 5 }, { t: 'minivan', w: 4 }, { t: 'suv', w: 4 },
      { t: 'van', w: 3 }, { t: 'pickup', w: 4 }, { t: 'compact', w: 4 }, { t: 'coupe', w: 3 },
      { t: 'wagon', w: 3 }, { t: 'taxi', w: 2 }, { t: 'lowrider', w: 1 }, { t: 'rally', w: 1 },
      { t: 'cruiser', w: 2 }, { t: 'ambulance', w: 1 }, { t: 'towtruck', w: 1 }, { t: 'schoolbus', w: 1 }
    ],
    downtown: [
      { t: 'sedan', w: 5 }, { t: 'suv', w: 4 }, { t: 'coupe', w: 3 }, { t: 'convertible', w: 2 },
      { t: 'classic', w: 2 }, { t: 'limo', w: 1 }, { t: 'super', w: 1 }, { t: 'swat', w: 1 },
      { t: 'firetruck', w: 1 }, { t: 'ambulance', w: 1 }, { t: 'police', w: 2 }, { t: 'sportbike', w: 2 }
    ],
    yard: [
      { t: 'pickup', w: 6 }, { t: 'van', w: 5 }, { t: 'flatbed', w: 3 }, { t: 'dumptruck', w: 3 },
      { t: 'towtruck', w: 3 }, { t: 'garbage', w: 2 }, { t: 'suv', w: 2 }, { t: 'dirtbike', w: 2 }
    ],
    trailer: [
      { t: 'pickup', w: 5 }, { t: 'sedan', w: 4 }, { t: 'wagon', w: 3 }, { t: 'compact', w: 3 },
      { t: 'hatch', w: 3 }, { t: 'lowrider', w: 2 }, { t: 'van', w: 2 }, { t: 'cruiser', w: 2 },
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
  // Realistic scattered spots with probability (chance < 1 leaves natural empty spaces!)
  parkingSpots: [
    // Dot's Diner lot
    { pool: 'diner',    x: -10.5, z: -18.5, h: Math.PI / 2, chance: 0.75 },
    { pool: 'diner',    x: -1.5,  z: -18.5, h: Math.PI / 2, chance: 0.65 },
    // Strip Mall & Gas Station
    { pool: 'strip',    x: -92,   z: -14.8, h: Math.PI / 2, chance: 0.70 },
    { pool: 'strip',    x: 45,    z: -15.2, h: Math.PI / 2, chance: 0.65 },
    { pool: 'strip',    x: 62,    z: -15.2, h: Math.PI / 2, chance: 0.55 },
    { pool: 'strip',    x: 84,    z: -15.2, h: Math.PI / 2, chance: 0.60 },
    { pool: 'strip',    x: 118,   z: -15.2, h: Math.PI / 2, chance: 0.55 },
    // North Downtown
    { pool: 'downtown', x: -34,   z: -59,   h: Math.PI / 2, chance: 0.65 },
    { pool: 'downtown', x: -8,    z: -59,   h: Math.PI / 2, chance: 0.60 },
    { pool: 'downtown', x: 14,    z: -74,   h: -Math.PI / 2, chance: 0.50 },
    // Boat Yard & Industrial
    { pool: 'yard',     x: 146,   z: -88,   h: 0,           chance: 0.70 },
    { pool: 'yard',     x: 164,   z: -88,   h: 0,           chance: 0.55 },
    // Trailer Park
    { pool: 'trailer',  x: -178,  z: 32,    h: Math.PI / 2, chance: 0.65 },
    { pool: 'trailer',  x: -198,  z: 32,    h: -Math.PI / 2, chance: 0.60 },
    { pool: 'trailer',  x: -158,  z: 32,    h: -Math.PI / 2, chance: 0.50 },
    // South Beach
    { pool: 'beach',    x: -104,  z: 96,    h: 0.35,        chance: 0.65 },
    { pool: 'beach',    x: -78,   z: 98,    h: -Math.PI / 2, chance: 0.60 },
    // Marina & Coast water slips
    { pool: 'water',    x: 136,   z: -126,  h: Math.PI,     chance: 0.65 },
    { pool: 'water',    x: 168,   z: -134,  h: Math.PI,     chance: 0.60 },
    { pool: 'water',    x: 186,   z: -144,  h: Math.PI * 0.5, chance: 0.45 },
    { pool: 'water',    x: -248,  z: -112,  h: Math.PI * 0.5, chance: 0.60 }
  ],
  traffic: {
    types: [
      'sedan', 'sedan', 'coupe', 'hatch', 'hatch', 'wagon', 'minivan', 'compact',
      'taxi', 'pickup', 'pickup', 'suv', 'van', 'classic', 'convertible',
      'muscle', 'lowrider', 'panelvan', 'garbage', 'frosty', 'towtruck',
      'dumptruck', 'schoolbus', 'flatbed', 'ambulance', 'rally', 'driftcar',
      'sportbike', 'cruiser', 'scooter'
    ],
    colors: [0x2a6fdb, 0xe4572e, 0xf9c74f, 0x8a9aa5, 0xd62828, 0x1fb5a8, 0x4f6d5c, 0x7e4bc4, 0xff8fb1, 0x7ec8e3],
    lanes: [
      { z: 2.85, dir: 1, speed: 8.5, count: 4 },
      { z: 6.7, dir: 1, speed: 11.0, count: 4 },
      { z: -2.85, dir: -1, speed: 9.0, count: 4 },
      { z: -6.7, dir: -1, speed: 11.5, count: 4 }
    ],
    wrapX: 280
  }
};
