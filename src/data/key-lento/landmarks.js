// Key Lento landmarks, buildings, houses, trailers, piers, and docks data.
export const LANDMARKS = {
  diner: {
    id: 'dots-diner',
    x: -4,
    z: -25,
    w: 12,
    h: 4.5,
    d: 8,
    wallColor: 0xf1e4c3,
    roofColor: 0xa83232,
    signText: 'EAT',
    poleSign: { x: -15, z: -16, top: "DOT'S", topFg: '#1fb5a8', bottom: 'DINER', bottomFg: '#d62828' },
    lot: { x: -4, z: -16.3, w: 15, d: 9, stalls: 6 },
    parkedCar: { type: 'sedan', x: -2, z: -14.2, color: 0xd62828, rotY: Math.PI / 2 },
    mapColor: '#d62828'
  },
  gas: {
    id: 'gas-station',
    x: -75,
    z: -22,
    canopyW: 12,
    canopyD: 8,
    canopyColor: 0xf9c74f,
    storeW: 9,
    storeH: 3.6,
    storeD: 5,
    storeOffsetZ: -6.5,
    pumpOffsets: [-3, 0, 3],
    signText: 'GAS',
    signBg: '#ff5fa2',
    lot: { x: -75, z: -14, w: 22, d: 9, stalls: 0 },
    mapColor: '#f9c74f'
  },
  mall: {
    id: 'strip-mall',
    startX: 36,
    spacing: 9,
    z: -26,
    shops: [
      { name: 'THRIFT', color: 0xd62828 },
      { name: 'PAWN', color: 0xf9c74f },
      { name: 'LAUNDRY', color: 0x2a6fdb }
    ],
    lot: { x: 45, z: -16.5, w: 30, d: 9, stalls: 8 },
    mapX: 45,
    mapColor: '#d62828'
  },
  police: {
    id: 'klpd-police',
    x: 64,
    z: 24,
    w: 14,
    h: 5,
    d: 9,
    accentColor: 0x2a4fb8,
    signText: 'KLPD POLICE',
    lot: { x: 64, z: 34, w: 18, d: 8, stalls: 5 },
    cruisers: [
      { x: 60, z: 32, rotY: 0 },
      { x: 67, z: 32, rotY: 0 }
    ],
    mapColor: '#2a4fb8'
  },
  bar: {
    id: 'melodys-bar',
    x: 122,
    z: -22,
    w: 12,
    h: 4.6,
    d: 8,
    roofColor: 0x4a2468,
    signText: "MELODY'S",
    signFg: '#f9c74f',
    lot: { x: 122, z: -13, w: 16, d: 7, stalls: 5 },
    mapColor: '#7b3fa0'
  },
  waterTower: {
    id: 'water-tower',
    x: -126,
    z: -22,
    mapColor: '#6b7a80'
  },
  fruitStand: {
    id: 'fruit-stand',
    x: 30,
    z: 49,
    signText: 'FRUIT',
    produceColors: [0xe4572e, 0xf9c74f, 0x6bbf3a, 0xd62828],
    mapColor: '#2e9b4a'
  },
  houses: {
    items: [
      { x: -34, z: 25, w: 6.5, d: 6.0, h: 3.4, wall: 0xf6b8c8, roof: 0x8a4b6a, roofH: 2 },
      { x: -22, z: 25, w: 7.5, d: 7.5, h: 4.2, wall: 0xb8e0f0, roof: 0x3b6ea5, roofH: 3 },
      { x: -10, z: 19, w: 8.5, d: 6.0, h: 3.4, wall: 0xf9e3a0, roof: 0xc2552e, roofH: 2, tenant: true },
      { x: 2, z: 25, w: 6.5, d: 7.5, h: 4.2, wall: 0xb9e6c4, roof: 0x2f7f6a, roofH: 3 },
      { x: 14, z: 25, w: 7.5, d: 6.0, h: 3.4, wall: 0xf4c2a1, roof: 0x6b4a8a, roofH: 2 },
      { x: 36, z: 25, w: 8.5, d: 7.5, h: 4.2, wall: 0xd9c3f0, roof: 0xb04a4a, roofH: 3 },
      { x: 46, z: 25, w: 6.5, d: 6.0, h: 3.4, wall: 0xa8e6d8, roof: 0x2f5d8a, roofH: 2 }
    ],
    parkedCars: [
      { x: 10.5, z: 17.5, color: 0x2a6fdb, rotY: Math.PI / 2 },
      { x: -37.5, z: 18, color: 0xf9c74f, rotY: Math.PI / 2 }
    ],
    mapMarker: { x: -10, z: 19, color: '#f4c2a1' }
  },
  trailers: {
    z: 25,
    items: [
      { x: -128, color: 0xe4572e, ac: false },
      { x: -118, color: 0x2ee6a8, ac: true },
      { x: -100, color: 0xf9c74f, ac: false },
      { x: -90, color: 0xff8fb1, ac: true },
      { x: -78, color: 0x6ec6ff, ac: false }
    ],
    mapMarker: { x: -92, z: 25, color: '#e4572e' }
  },
  fishHouse: {
    id: 'stilt-fish-house',
    x: -132,
    z: -48,
    deckW: 14,
    deckD: 12,
    mapColor: '#1fb5a8'
  },
  marina: {
    id: 'marina',
    piers: [
      { x: 58, z: -64.5, w: 2.6, d: 15, boatColor: 0xf4efe6 },
      { x: 74, z: -64.5, w: 2.6, d: 15, boatColor: 0xe4572e },
      { x: 90, z: -64.5, w: 2.6, d: 15, boatColor: 0x2a6fdb }
    ],
    mapMarker: { x: 74, z: -64, color: '#2ee6a8' }
  },
  seaplanePier: {
    id: 'east-seaplane-pier',
    pier: { x: 149, z: -28, w: 22, d: 2.4 },
    plane: { x: 154, y: 0, z: -32, rotY: Math.PI / 2 },
    mapMarker: { x: 154, z: -30, color: '#f4efe6' }
  }
};
