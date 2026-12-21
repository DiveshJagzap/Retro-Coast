// Key Lento vehicle, boat, traffic lane, and player spawn data.
export const SPAWNS = {
  player: { x: 6, z: -12.5 },
  vehicles: [
    { type: 'super', x: -70, z: -14, h: Math.PI / 2, color: 0xd62828 },
    { type: 'coupe', x: 40, z: -15, h: Math.PI / 2 },
    { type: 'pickup', x: 50, z: -15, h: Math.PI / 2 },
    { type: 'suv', x: 122, z: -13, h: Math.PI / 2 },
    { type: 'frosty', x: -8, z: -18.5, h: Math.PI / 2 },
    { type: 'sedan', x: -0.5, z: -18.5, h: Math.PI / 2, color: 0x2a6fdb },
    { type: 'boat', x: 70.5, z: -70.5, h: Math.PI }
  ],
  traffic: {
    types: ['sedan', 'coupe', 'pickup', 'suv', 'frosty'],
    colors: [0x2a6fdb, 0xe4572e, 0xf9c74f, 0x8a9aa5, 0xd62828, 0x1fb5a8],
    lanes: [
      { z: 2.85, dir: 1, speed: 8, count: 3 },
      { z: 6.7, dir: 1, speed: 10.5, count: 3 },
      { z: -2.85, dir: -1, speed: 9, count: 3 },
      { z: -6.7, dir: -1, speed: 11.5, count: 3 }
    ],
    wrapX: 150
  }
};
