// Key Lento vehicle, boat, traffic lane, and player spawn data.
// Showcases full Stage 4 multi-part vehicle roster across the strip, diner lot, boat yard, and traffic.
export const SPAWNS = {
  player: { x: 6, z: -12.5 },
  vehicles: [
    // Dot's Diner showcase lot (matches 33568.jpg variety!)
    { type: 'frosty',  x: -10.5, z: -18.5, h: Math.PI / 2 },
    { type: 'super',   x: -1.5,  z: -18.5, h: Math.PI / 2, color: 0xf26419 },
    { type: 'taxi',    x: 2.5,   z: -14.2, h: 0 },
    // Gas Station & Strip Mall
    { type: 'muscle',  x: -92,   z: -14.5, h: Math.PI / 2, color: 0xe4572e },
    { type: 'coupe',   x: 45,    z: -15,   h: Math.PI / 2, color: 0xf9c74f },
    { type: 'pickup',  x: 56,    z: -15,   h: Math.PI / 2, color: 0x8a3a2a },
    { type: 'van',     x: 68,    z: -15,   h: Math.PI / 2, color: 0x4f6d5c },
    { type: 'garbage', x: 150,   z: -13,   h: Math.PI / 2 },
    // North downtown block & boat yard
    { type: 'coupe',   x: -34,   z: -59,   h: Math.PI / 2, color: 0xff8fb1 },
    { type: 'suv',     x: -8,    z: -59,   h: Math.PI / 2, color: 0x2f5f6a },
    { type: 'pickup',  x: 146,   z: -88,   h: 0,           color: 0x8c6236 },
    // Trailer park side street
    { type: 'pickup',  x: -178,  z: 32,    h: Math.PI / 2, color: 0xe4572e },
    { type: 'sedan',   x: -198,  z: 32,    h: -Math.PI / 2, color: 0x1fb5a8 },
    // Marina water spawn (beyond north shoreline)
    { type: 'boat',    x: 150,   z: -132,  h: Math.PI }
  ],
  traffic: {
    types: ['sedan', 'coupe', 'taxi', 'muscle', 'pickup', 'suv', 'van', 'garbage', 'frosty'],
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
