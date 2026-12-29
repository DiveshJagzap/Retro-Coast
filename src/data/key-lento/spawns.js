// Key Lento vehicle, boat, bike, heli, traffic lane, and player spawn data (43-vehicle roster).
export const SPAWNS = {
  player: { x: 6, z: -12.5 },
  vehicles: [
    // Dot's Diner showcase lot
    { type: 'frosty',      x: -10.5, z: -18.5, h: Math.PI / 2 },
    { type: 'super',       x: -1.5,  z: -18.5, h: Math.PI / 2, color: 0xf26419 },
    { type: 'taxi',        x: 2.5,   z: -14.2, h: 0 },
    // Gas Station & Strip Mall
    { type: 'muscle',      x: -92,   z: -14.5, h: Math.PI / 2, color: 0xe4572e },
    { type: 'coupe',       x: 45,    z: -15,   h: Math.PI / 2, color: 0xf9c74f },
    { type: 'pickup',      x: 56,    z: -15,   h: Math.PI / 2, color: 0x8a3a2a },
    { type: 'van',         x: 68,    z: -15,   h: Math.PI / 2, color: 0x4f6d5c },
    { type: 'garbage',     x: 150,   z: -13,   h: Math.PI / 2 },
    // North downtown block & boat yard
    { type: 'coupe',       x: -34,   z: -59,   h: Math.PI / 2, color: 0xff8fb1 },
    { type: 'suv',         x: -8,    z: -59,   h: Math.PI / 2, color: 0x2f5f6a },
    { type: 'pickup',      x: 146,   z: -88,   h: 0,           color: 0x8c6236 },
    // Trailer park side street
    { type: 'pickup',      x: -178,  z: 32,    h: Math.PI / 2, color: 0xe4572e },
    { type: 'sedan',       x: -198,  z: 32,    h: -Math.PI / 2, color: 0x1fb5a8 },
    // Stage 13 showcase street cars
    { type: 'hatch',       x: -24,   z: -14.8, h: Math.PI / 2 },
    { type: 'wagon',       x: -48,   z: -14.8, h: Math.PI / 2 },
    { type: 'convertible', x: 24,    z: -14.8, h: Math.PI / 2 },
    { type: 'lowrider',    x: 82,    z: -14.8, h: Math.PI / 2 },
    { type: 'buggy',       x: -102,  z: 96,    h: 0.4 },
    { type: 'panelvan',    x: -76,   z: 98,    h: -Math.PI / 2 },
    { type: 'minivan',     x: 112,   z: -59,   h: Math.PI / 2 },
    { type: 'limo',        x: -2,    z: -74,   h: Math.PI / 2 },
    { type: 'compact',     x: -158,  z: 32,    h: -Math.PI / 2 },
    { type: 'classic',     x: 128,   z: -14.8, h: Math.PI / 2 },
    // Stage 14 showcase performance, heavy & emergency vehicles
    { type: 'ambulance',   x: -118,  z: -15.5, h: Math.PI / 2 },
    { type: 'firetruck',   x: -136,  z: -15.5, h: Math.PI / 2 },
    { type: 'swat',        x: -20,   z: -86,   h: Math.PI / 2 },
    { type: 'towtruck',    x: -78,   z: -15.5, h: Math.PI / 2 },
    { type: 'dumptruck',   x: 176,   z: -15.5, h: Math.PI / 2 },
    { type: 'schoolbus',   x: 102,   z: -15.5, h: Math.PI / 2 },
    { type: 'flatbed',     x: 162,   z: -88,   h: 0 },
    { type: 'rally',       x: 34,    z: -14.8, h: Math.PI / 2 },
    { type: 'driftcar',    x: 12,    z: -18.5, h: Math.PI / 2 },
    { type: 'monstercar',  x: -120,  z: 96,    h: 0.25 },
    // Stage 15 showcase bikes, boats, jet ski, golf cart & helicopter
    { type: 'sportbike',   x: 16,    z: -14.8, h: Math.PI / 2 },
    { type: 'cruiser',     x: 20,    z: -14.8, h: Math.PI / 2 },
    { type: 'scooter',     x: -4,    z: -14.5, h: Math.PI / 2 },
    { type: 'dirtbike',    x: -112,  z: 94,    h: 0.2 },
    { type: 'golfcart',    x: -18,   z: -18.5, h: Math.PI / 2 },
    { type: 'heli',        x: 175,   z: -74,   h: Math.PI / 2 },
    // Marina & coastal water spawns (beyond north shoreline)
    { type: 'boat',        x: 150,   z: -132,  h: Math.PI },
    { type: 'jetski',      x: 138,   z: -124,  h: Math.PI },
    { type: 'speedboat',   x: 164,   z: -132,  h: Math.PI },
    { type: 'yacht',       x: 184,   z: -142,  h: Math.PI * 0.5 },
    { type: 'fishingboat', x: -248,  z: -112,  h: Math.PI * 0.5 },
    { type: 'inflatable',  x: 128,   z: -128,  h: Math.PI }
  ],
  traffic: {
    types: ['sedan', 'coupe', 'taxi', 'muscle', 'pickup', 'suv', 'van', 'garbage', 'frosty', 'hatch', 'wagon', 'convertible', 'lowrider', 'minivan', 'compact', 'panelvan', 'classic', 'ambulance', 'firetruck', 'towtruck', 'dumptruck', 'schoolbus', 'flatbed', 'rally', 'driftcar', 'sportbike', 'cruiser', 'scooter', 'golfcart'],
    colors: [0x2a6fdb, 0xe4572e, 0xf9c74f, 0x8a9aa5, 0xd62828, 0x1fb5a8, 0x4f6d5c],
    lanes: [
      { z: 2.85, dir: 1, speed: 8.5, count: 4 },
      { z: 6.7, dir: 1, speed: 11.0, count: 4 },
      { z: -2.85, dir: -1, speed: 9.0, count: 4 },
      { z: -6.7, dir: -1, speed: 11.5, count: 4 }
    ],
    wrapX: 280
  }
};
