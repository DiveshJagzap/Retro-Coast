// Key Lento vehicle, boat, traffic lane, and player spawn data.
export const SPAWNS = {
  player: { x: 6, z: -12.5 },
  vehicles: [
    // Commercial strip & downtown
    { type: 'super', x: -92, z: -14.5, h: Math.PI / 2, color: 0xd62828 },
    { type: 'coupe', x: 46, z: -15, h: Math.PI / 2 },
    { type: 'pickup', x: 58, z: -15, h: Math.PI / 2 },
    { type: 'sedan', x: 70, z: -15, h: Math.PI / 2, color: 0xf9c74f },
    { type: 'suv', x: 158, z: -13, h: Math.PI / 2 },
    { type: 'frosty', x: -9.5, z: -18.5, h: Math.PI / 2 },
    { type: 'sedan', x: -0.5, z: -18.5, h: Math.PI / 2, color: 0x2a6fdb },
    // North downtown block & boat yard
    { type: 'coupe', x: -34, z: -59, h: Math.PI / 2, color: 0xff8fb1 },
    { type: 'suv', x: -8, z: -59, h: Math.PI / 2, color: 0x2a4fb8 },
    { type: 'pickup', x: 146, z: -88, h: 0, color: 0x8c6236 },
    // Trailer park side street
    { type: 'pickup', x: -178, z: 32, h: Math.PI / 2, color: 0xe4572e },
    { type: 'sedan', x: -198, z: 32, h: -Math.PI / 2, color: 0x1fb5a8 },
    // Marina water spawn (beyond north shoreline)
    { type: 'boat', x: 150, z: -132, h: Math.PI }
  ],
  traffic: {
    types: ['sedan', 'coupe', 'pickup', 'suv', 'frosty'],
    colors: [0x2a6fdb, 0xe4572e, 0xf9c74f, 0x8a9aa5, 0xd62828, 0x1fb5a8],
    lanes: [
      { z: 2.85, dir: 1, speed: 8.5, count: 4 },
      { z: 6.7, dir: 1, speed: 11.0, count: 4 },
      { z: -2.85, dir: -1, speed: 9.0, count: 4 },
      { z: -6.7, dir: -1, speed: 11.5, count: 4 }
    ],
    wrapX: 280
  }
};
