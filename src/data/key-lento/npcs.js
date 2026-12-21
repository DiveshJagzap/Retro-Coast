// Key Lento NPC appearance palettes, patrol routes, locals, and special characters.
export const NPCS = {
  palettes: {
    skin: [0xf1c9a0, 0xe0a878, 0xc68642, 0x8d5524, 0x5c3a21],
    shirt: [0xe4572e, 0x2a6fdb, 0xf9c74f, 0x2e9b4a, 0xff8fb1, 0xf4efe6, 0x7b3fa0, 0x1fb5a8],
    pants: [0x2d5fa8, 0x3a3a44, 0x8c6236, 0x5a7a3a, 0xcfc9b8],
    hair: [0x2a1a14, 0x5a3a22, 0xd9b46a, 0x8a8a8a, 0xb04a4a],
    hatColor: [0xd62828, 0x2a6fdb, 0xf9c74f, 0x1b1024],
    bodyScale: [[0.9, 1, 0.9], [1, 1, 1], [1.15, 0.95, 1.15]]
  },
  wanderers: {
    count: 26,
    sidewalkZ: [10.2, -10.2],
    xMin: -130,
    xMax: 130,
    speedMin: 1.3,
    speedMax: 2.1
  },
  standing: [
    { x: -4, z: -13, role: 'diner-patron' },
    { x: 36, z: -14, role: 'shopper' },
    { x: 46, z: -14, role: 'shopper' },
    { x: -75, z: -13, role: 'station-customer' },
    { x: 118, z: -13, role: 'bar-patron' },
    { x: 30, z: 45, role: 'fruit-vendor' },
    { x: 64, z: 36, role: 'officer-desk' }
  ],
  special: [
    {
      id: 'brian',
      label: 'BRIAN',
      x: 14,
      z: -15,
      shirt: 0xf9c74f,
      hat: 1,
      hatColor: 0x1b1024,
      glasses: 0,
      mapColor: '#f9c74f'
    }
  ]
};
