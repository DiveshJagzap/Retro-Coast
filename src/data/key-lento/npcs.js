export const NPCS = {
  palettes: {
    skin: [0xf1c9a0, 0xe0a878, 0xc68642, 0x8d5524, 0x5c3a21],
    shirt: [0xe4572e, 0x2a6fdb, 0xf9c74f, 0x2e9b4a, 0xff8fb1, 0xf4efe6, 0x7b3fa0, 0x1fb5a8],
    pants: [0x2d5fa8, 0x3a3a44, 0x8c6236, 0x5a7a3a, 0xcfc9b8],
    hair: [0x2a1a14, 0x5a3a22, 0xd9b46a, 0x8a8a8a, 0xb04a4a],
    hatColor: [0xd62828, 0x2a6fdb, 0xf9c74f, 0x1b1024],
    bodyScale: [[0.9, 1, 0.9], [1, 1, 1], [1.15, 0.95, 1.15]]
  },

  roster: [
    // Beach & Resort (8)
    { id: 'surfer',      skin: 0xe0a878, shirt: 0x1fb5a8, pants: 0xf4efe6, hair: 0xd9b46a, hairStyle: 1, tank: 1, shorts: 1, glasses: 1, shoe: 0xf4efe6, sc: [0.96, 1.02, 0.96] },
    { id: 'lifeguard',   skin: 0xf1c9a0, shirt: 0xd62828, pants: 0xd62828, hair: 0x5a3a22, hairStyle: 0, tank: 1, shorts: 1, hat: 1, hatc: 0xd62828, glasses: 1, shoe: 0xf4efe6 },
    { id: 'tourist-m',   skin: 0xf1c9a0, shirt: 0xff6b6b, pants: 0xd9ccb2, hair: 0x8a8a8a, hairStyle: 0, shorts: 1, hat: 2, hatc: 0xe8ce86, glasses: 1, bag: 1, bagc: 0x4a3b2c, sc: [1.12, 0.96, 1.1] },
    { id: 'tourist-f',   skin: 0xe0a878, shirt: 0xff8fb1, pants: 0xf4efe6, hair: 0xd9b46a, hairStyle: 1, tank: 1, shorts: 1, hat: 2, hatc: 0xf4e4b8, glasses: 1, sc: [0.9, 0.98, 0.9] },
    { id: 'sunbather',   skin: 0xc68642, shirt: 0xf9c74f, pants: 0x2a6fdb, hair: 0x2a1a14, hairStyle: 2, tank: 1, shorts: 1, glasses: 1, sc: [0.92, 0.98, 0.92] },
    { id: 'backpacker',  skin: 0xf1c9a0, shirt: 0x4c956c, pants: 0x6b5b47, hair: 0x5a3a22, hairStyle: 0, shorts: 1, bag: 1, bagc: 0xd64045, shoe: 0x5c3a21 },
    { id: 'photog',      skin: 0x8d5524, shirt: 0x2b2d42, pants: 0xcfc9b8, hair: 0x2a1a14, hairStyle: 0, hat: 3, hatc: 0x8c6236, glasses: 1, bag: 1, bagc: 0x2b2d42 },
    { id: 'swimmer',     skin: 0x8d5524, shirt: 0x2e9b4a, pants: 0x1fb5a8, hair: 0x2a1a14, hairStyle: 2, tank: 1, shorts: 1, shoe: 0x2b2d42, sc: [1.05, 1.04, 1.02] },

    // Runners & Street Style (6)
    { id: 'jogger-m',    skin: 0xc68642, shirt: 0xf4efe6, pants: 0x1b1024, hair: 0x2a1a14, hairStyle: 3, tank: 1, shorts: 1, shoe: 0xff5fa2, sc: [0.94, 1.03, 0.94] },
    { id: 'jogger-f',    skin: 0xe0a878, shirt: 0x7b3fa0, pants: 0x2b2d42, hair: 0xb04a4a, hairStyle: 1, tank: 1, shorts: 1, shoe: 0x2ee6c5, sc: [0.88, 0.98, 0.88] },
    { id: 'skater',      skin: 0xf1c9a0, shirt: 0x2b2d42, pants: 0x5c677d, hair: 0x5a3a22, hairStyle: 0, hat: 1, hatc: 0x1b1024, bag: 1, bagc: 0xf9c74f, shoe: 0xd62828 },
    { id: 'biker-m',     skin: 0xe0a878, shirt: 0x1b1024, pants: 0x2d4059, hair: 0x8a8a8a, hairStyle: 1, tank: 1, glasses: 1, shoe: 0x1b1024, sc: [1.14, 1.02, 1.12] },
    { id: 'biker-f',     skin: 0xf1c9a0, shirt: 0x3a2e39, pants: 0x1b1024, hair: 0x2a1a14, hairStyle: 1, glasses: 1, shoe: 0x1b1024, sc: [0.92, 0.99, 0.92] },
    { id: 'musician',    skin: 0x5c3a21, shirt: 0x9b2226, pants: 0x1b1024, hair: 0x2a1a14, hairStyle: 2, glasses: 1, hat: 3, hatc: 0x1b1024, shoe: 0xf4efe6 },

    // Workers & Blue Collar (10)
    { id: 'mechanic',    skin: 0xc68642, shirt: 0x2a4fb8, pants: 0x1f3d7a, hair: 0x2a1a14, hairStyle: 0, hat: 1, hatc: 0x2a4fb8, belt: 0x1b1024, shoe: 0x1b1024 },
    { id: 'const-1',     skin: 0xe0a878, shirt: 0xff7b00, pants: 0x2d5fa8, hair: 0x5a3a22, hairStyle: 0, hat: 3, hatc: 0xf9c74f, shoe: 0x5c3a21, sc: [1.1, 1.0, 1.08] },
    { id: 'const-2',     skin: 0x8d5524, shirt: 0xf9c74f, pants: 0x3a3a44, hair: 0x2a1a14, hairStyle: 3, hat: 3, hatc: 0xf9c74f, shoe: 0x3b261b },
    { id: 'mailman',     skin: 0xf1c9a0, shirt: 0x73a6d6, pants: 0x233d63, hair: 0x5a3a22, hairStyle: 0, shorts: 1, hat: 1, hatc: 0x233d63, bag: 1, bagc: 0x8c6236 },
    { id: 'dock-1',      skin: 0x5c3a21, shirt: 0x5a7a3a, pants: 0x3a3a44, hair: 0x2a1a14, hairStyle: 3, hat: 3, hatc: 0xd62828, tank: 1, sc: [1.15, 0.98, 1.12] },
    { id: 'dock-2',      skin: 0xe0a878, shirt: 0x457b9d, pants: 0x5c5c6b, hair: 0x8a8a8a, hairStyle: 0, hat: 2, hatc: 0xc9b37e, shoe: 0x3b261b },
    { id: 'fisher',      skin: 0xf1c9a0, shirt: 0x52796f, pants: 0x84a59d, hair: 0x8a8a8a, hairStyle: 0, shorts: 1, hat: 2, hatc: 0xd4a373, glasses: 1 },
    { id: 'waitress',    skin: 0xf1c9a0, shirt: 0xff8fb1, pants: 0xf4efe6, hair: 0xb04a4a, hairStyle: 1, sc: [0.9, 0.98, 0.9] },
    { id: 'cook',        skin: 0xc68642, shirt: 0xf4efe6, pants: 0x2b2d42, hair: 0x2a1a14, hairStyle: 0, hat: 3, hatc: 0xf4efe6, sc: [1.12, 0.95, 1.1] },
    { id: 'gas-clerk',   skin: 0x8d5524, shirt: 0xe4572e, pants: 0x3a3a44, hair: 0x2a1a14, hairStyle: 0, hat: 1, hatc: 0xe4572e },

    // Locals, Retirees & Shoppers (8)
    { id: 'retiree-m',   skin: 0xf1c9a0, shirt: 0xa8dadc, pants: 0xcfc9b8, hair: 0xd9d9d9, hairStyle: 3, shorts: 1, glasses: 1, hat: 2, hatc: 0xf4efe6, sc: [1.05, 0.92, 1.04] },
    { id: 'retiree-f',   skin: 0xc68642, shirt: 0x7b3fa0, pants: 0x454552, hair: 0xc9c9c9, hairStyle: 2, glasses: 1, sc: [0.95, 0.9, 0.95] },
    { id: 'shopper-1',   skin: 0xe0a878, shirt: 0xf4efe6, pants: 0x2d5fa8, hair: 0x2a1a14, hairStyle: 1, bag: 1, bagc: 0xd62828, sc: [0.9, 0.97, 0.9] },
    { id: 'shopper-2',   skin: 0x5c3a21, shirt: 0xf9c74f, pants: 0x3a3a44, hair: 0x2a1a14, hairStyle: 2, shorts: 1, glasses: 1 },
    { id: 'shopper-3',   skin: 0xf1c9a0, shirt: 0x2e9b4a, pants: 0xcfc9b8, hair: 0xd9b46a, hairStyle: 0, shorts: 1, bag: 1, bagc: 0x2b2d42 },
    { id: 'trailer-1',   skin: 0xf1c9a0, shirt: 0x8d99ae, pants: 0x2d5fa8, hair: 0x5a3a22, hairStyle: 0, tank: 1, hat: 1, hatc: 0x5a7a3a, sc: [1.15, 0.96, 1.12] },
    { id: 'trailer-2',   skin: 0xe0a878, shirt: 0xef476f, pants: 0x3a3a44, hair: 0xb04a4a, hairStyle: 1, tank: 1, shorts: 1, sc: [0.94, 0.97, 0.92] },
    { id: 'local-uncle', skin: 0xc68642, shirt: 0x3a86ff, pants: 0xcfc9b8, hair: 0x8a8a8a, hairStyle: 0, shorts: 1, glasses: 1, sc: [1.12, 0.95, 1.1] },

    // Downtown, Business & Nightlife (5)
    { id: 'exec-m',      skin: 0xf1c9a0, shirt: 0xf4efe6, pants: 0x2b2d42, hair: 0x2a1a14, hairStyle: 0, glasses: 1, shoe: 0x1b1024, bag: 1, bagc: 0x3b261b },
    { id: 'exec-f',      skin: 0xc68642, shirt: 0x1b1024, pants: 0x2b2d42, hair: 0x2a1a14, hairStyle: 1, glasses: 1, shoe: 0x1b1024, sc: [0.92, 1.0, 0.9] },
    { id: 'lawyer',      skin: 0xe0a878, shirt: 0x5c677d, pants: 0x2b2d42, hair: 0x8a8a8a, hairStyle: 0, shoe: 0x1b1024, belt: 0x1b1024 },
    { id: 'bar-patron',  skin: 0x8d5524, shirt: 0xb5179e, pants: 0x1b1024, hair: 0x2a1a14, hairStyle: 2, glasses: 1, tank: 1 },
    { id: 'vip',         skin: 0xf1c9a0, shirt: 0xf4efe6, pants: 0xf4efe6, hair: 0xd9b46a, hairStyle: 0, hat: 2, hatc: 0xf4efe6, glasses: 1, shoe: 0xf4efe6 },

    // Law Enforcement & Emergency (5)
    { id: 'cop-patrol',  skin: 0xe0a878, shirt: 0x1f3d7a, pants: 0x152238, hair: 0x2a1a14, hairStyle: 0, hat: 4, glasses: 1, belt: 0x1b1024, shoe: 0x1b1024 },
    { id: 'cop-traffic', skin: 0xf1c9a0, shirt: 0x2e6f40, pants: 0xcfc9b8, hair: 0x5a3a22, hairStyle: 0, hat: 4, belt: 0x1b1024, shoe: 0x1b1024 },
    { id: 'detective',   skin: 0x5c3a21, shirt: 0xd9ccb2, pants: 0x3b2f2f, hair: 0x2a1a14, hairStyle: 3, glasses: 1, belt: 0x1b1024, shoe: 0x1b1024 },
    { id: 'swat',        skin: 0xe0a878, shirt: 0x22262f, pants: 0x1b1024, hair: 0x2a1a14, hairStyle: 3, hat: 3, hatc: 0x1b1024, glasses: 1, bag: 1, bagc: 0x1b1024, shoe: 0x1b1024, sc: [1.08, 1.02, 1.08] },
    { id: 'medic',       skin: 0xc68642, shirt: 0xf4efe6, pants: 0x1f3d7a, hair: 0x2a1a14, hairStyle: 1, bag: 1, bagc: 0xd62828, shoe: 0x1b1024 }
  ],

  wanderers: { count: 42, sidewalkZ: [10.2, -10.2], xMin: -215, xMax: 215, speedMin: 1.3, speedMax: 2.3 },

  standing: [
    { x: -4,   z: -10.8, role: 'diner-patron',     preset: 'waitress' },
    { x: 42,   z: -10.8, role: 'shopper',          preset: 'shopper-1' },
    { x: 54,   z: -10.8, role: 'shopper',          preset: 'shopper-2' },
    { x: 66,   z: -10.8, role: 'shopper',          preset: 'shopper-3' },
    { x: -98,  z: -10.8, role: 'station-customer', preset: 'gas-clerk' },
    { x: 152,  z: -10.8, role: 'bar-patron',       preset: 'bar-patron' },
    { x: 56,   z: 64,    role: 'fruit-vendor',     preset: 'retiree-f' },
    { x: 158,  z: 39,    role: 'officer-desk',     preset: 'cop-patrol' },
    { x: -20,  z: -56,   role: 'downtown-worker',  preset: 'exec-m' },
    { x: 158,  z: -80,   role: 'dock-hand',        preset: 'dock-1' },
    { x: -182, z: 30,    role: 'trailer-resident', preset: 'trailer-1' }
  ],

  special: [
    { id: 'brian', label: 'BRIAN', x: 14, z: -15, skin: 0xe0a878, shirt: 0xf9c74f, pants: 0x3b2f2f, hair: 0x5a3a22, hat: 1, hatColor: 0x1b1024, glasses: 0, mapColor: '#f9c74f' },
    { id: 'dale', label: 'DALE', x: -176, z: 36, skin: 0xf1c9a0, shirt: 0x1fb5a8, pants: 0xcfc9b8, hair: 0x8a8a8a, shorts: 1, hat: 2, hatColor: 0xd4a373, glasses: 1, sc: [1.14, 0.95, 1.12] },
    { id: 'dot', label: 'DOT', x: -10, z: -17.5, skin: 0xf1c9a0, shirt: 0xd64045, pants: 0xf4efe6, hair: 0xc9c9c9, hairStyle: 2, glasses: 1, sc: [0.94, 0.92, 0.94] }
  ]
};
