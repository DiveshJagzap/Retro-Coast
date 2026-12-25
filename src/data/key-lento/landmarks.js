// Key Lento landmarks, commercial strip, downtown block, residential, stilt houses,
// trailer park, harbor/marina/fenced boat yard, fish house, seaplane pier, and drop zone.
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
    lot: { x: -4, z: -16.3, w: 18, d: 9, stalls: 6 },
    parkedCar: { type: 'sedan', x: -2, z: -14.2, color: 0xd62828, rotY: Math.PI / 2 },
    mapColor: '#d62828'
  },
  gas: {
    id: 'gas-station',
    x: -98,
    z: -23,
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
    lot: { x: -98, z: -14.5, w: 22, d: 9, stalls: 0 },
    mapColor: '#f9c74f'
  },
  mall: {
    id: 'strip-mall',
    startX: 44,
    spacing: 9.5,
    z: -26,
    shops: [
      { name: 'THRIFT', color: 0xd62828 },
      { name: 'PAWN', color: 0xf9c74f },
      { name: 'VIDEO', color: 0x1fb5a8 },
      { name: 'LAUNDRY', color: 0x2a6fdb }
    ],
    lot: { x: 58.25, z: -16.5, w: 40, d: 9, stalls: 10 },
    mapX: 58,
    mapColor: '#d62828'
  },
  police: {
    id: 'klpd-police',
    x: 158,
    z: 27,
    w: 14,
    h: 5,
    d: 9,
    accentColor: 0x2a4fb8,
    signText: 'KLPD POLICE',
    lot: { x: 158, z: 37, w: 20, d: 8, stalls: 5 },
    cruisers: [
      { x: 154, z: 35, rotY: 0 },
      { x: 162, z: 35, rotY: 0 }
    ],
    mapColor: '#2a4fb8'
  },
  bar: {
    id: 'melodys-bar',
    x: 158,
    z: -22,
    w: 12,
    h: 4.6,
    d: 8,
    roofColor: 0x4a2468,
    signText: "MELODY'S",
    signFg: '#f9c74f',
    lot: { x: 158, z: -13, w: 18, d: 7, stalls: 5 },
    mapColor: '#7b3fa0'
  },
  downtown: {
    id: 'north-downtown-block',
    buildings: [
      { x: -46, z: -68, w: 14, d: 10, h: 7.5, wall: 0xd9c3b0, trim: 0x8a4b3c, sign: 'COAST BANK' },
      { x: -20, z: -68, w: 18, d: 11, h: 9.2, wall: 0xc8d8e8, trim: 0x2a4fb8, sign: 'LENTO PLAZA' },
      { x: 6, z: -68, w: 13, d: 10, h: 6.4, wall: 0xf1e4c3, trim: 0x1fb5a8, sign: 'ARCADE' },
      { x: -38, z: -99, w: 16, d: 10, h: 8.6, wall: 0xe6d2d9, trim: 0x7b3fa0, sign: 'HOTEL KEY' },
      { x: -6, z: -99, w: 14, d: 10, h: 6.8, wall: 0xc9e0cc, trim: 0x2e6f4a, sign: 'MARKET' }
    ],
    lot: { x: -20, z: -59, w: 66, d: 6, stalls: 12 },
    mapMarker: { x: -20, z: -68, color: '#2a4fb8' }
  },
  waterTower: {
    id: 'water-tower',
    x: -182,
    z: -28,
    mapColor: '#6b7a80'
  },
  fruitStand: {
    id: 'fruit-stand',
    x: 56,
    z: 68,
    signText: 'FRUIT',
    produceColors: [0xe4572e, 0xf9c74f, 0x6bbf3a, 0xd62828],
    mapColor: '#2e9b4a'
  },
  dropZone: {
    id: 'beach-drop-zone',
    x: -95,
    z: 112,
    r: 10,
    mapColor: '#ff5fa2'
  },
  houses: {
    items: [
      { x: -46, z: 24, w: 6.5, d: 6.0, h: 3.4, wall: 0xf6b8c8, roof: 0x8a4b6a, roofH: 2 },
      { x: -32, z: 24, w: 7.5, d: 7.0, h: 4.0, wall: 0xb8e0f0, roof: 0x3b6ea5, roofH: 2.8 },
      { x: -10, z: 22, w: 8.5, d: 6.0, h: 3.4, wall: 0xf9e3a0, roof: 0xc2552e, roofH: 2, tenant: true },
      { x: 4, z: 25, w: 6.5, d: 7.0, h: 4.2, wall: 0xb9e6c4, roof: 0x2f7f6a, roofH: 3 },
      { x: 42, z: 25, w: 7.5, d: 6.0, h: 3.4, wall: 0xf4c2a1, roof: 0x6b4a8a, roofH: 2 },
      { x: 58, z: 25, w: 8.2, d: 7.2, h: 4.2, wall: 0xd9c3f0, roof: 0xb04a4a, roofH: 2.8 },
      { x: 74, z: 25, w: 6.8, d: 6.0, h: 3.4, wall: 0xa8e6d8, roof: 0x2f5d8a, roofH: 2 },
      { x: 92, z: 25, w: 7.5, d: 6.4, h: 3.8, wall: 0xf1e4c3, roof: 0x9c4a32, roofH: 2.4 },
      { x: -118, z: 25, w: 7.2, d: 6.2, h: 3.6, wall: 0xb9e6c4, roof: 0x2f7f6a, roofH: 2.2 },
      { x: -96, z: 25, w: 7.8, d: 6.8, h: 4.0, wall: 0xf6b8c8, roof: 0x8a4b6a, roofH: 2.6 },
      { x: 228, z: 32, w: 7.2, d: 6.2, h: 3.6, wall: 0xb8e0f0, roof: 0x3b6ea5, roofH: 2.4 },
      { x: 244, z: 34, w: 7.0, d: 6.0, h: 3.4, wall: 0xf9e3a0, roof: 0xc2552e, roofH: 2 }
    ],
    parkedCars: [
      { x: 10.5, z: 17.5, color: 0x2a6fdb, rotY: Math.PI / 2 },
      { x: -38.5, z: 17.5, color: 0xf9c74f, rotY: Math.PI / 2 },
      { x: 66, z: 18, color: 0x1fb5a8, rotY: Math.PI / 2 },
      { x: -107, z: 18, color: 0xe4572e, rotY: Math.PI / 2 }
    ],
    mapMarker: { x: -10, z: 22, color: '#f4c2a1' }
  },
  stiltHouses: {
    id: 'waterfront-stilt-houses',
    items: [
      { x: -176, z: 78, deckW: 11, deckD: 9, wall: 0x88c7c2, roof: 0x7b4c3a },
      { x: -144, z: 82, deckW: 10, deckD: 8, wall: 0xf1d6a7, roof: 0x4b6e8a },
      { x: 110, z: 78, deckW: 11, deckD: 9, wall: 0xd9c3b0, roof: 0x8a4b3c },
      { x: 146, z: 76, deckW: 10, deckD: 8, wall: 0xb8e0d8, roof: 0x3b6ea5 }
    ],
    mapMarker: { x: -160, z: 80, color: '#88c7c2' }
  },
  trailers: {
    z: 22,
    items: [
      { x: -206, z: 22, color: 0xe4572e, ac: false },
      { x: -192, z: 22, color: 0x2ee6a8, ac: true },
      { x: -178, z: 22, color: 0xf9c74f, ac: false },
      { x: -164, z: 22, color: 0xff8fb1, ac: true },
      { x: -206, z: 42, color: 0x6ec6ff, ac: false },
      { x: -192, z: 42, color: 0xd62828, ac: true },
      { x: -178, z: 42, color: 0xf1e4c3, ac: false },
      { x: -164, z: 42, color: 0x8be04e, ac: true }
    ],
    mapMarker: { x: -185, z: 32, color: '#e4572e' }
  },
  fishHouse: {
    id: 'stilt-fish-house',
    x: -252,
    z: -74,
    deckW: 16,
    deckD: 12,
    walkwayX: -236,
    walkwayZ: -64,
    mapColor: '#1fb5a8'
  },
  marina: {
    id: 'marina',
    boatYard: {
      x: 158,
      z: -88,
      w: 44,
      d: 14,
      signText: 'SHRIMP & BOATS'
    },
    piers: [
      { x: 136, z: -118, w: 2.8, d: 22, boatColor: 0xf4efe6 },
      { x: 158, z: -118, w: 2.8, d: 22, boatColor: 0xe4572e },
      { x: 180, z: -118, w: 2.8, d: 22, boatColor: 0x2a6fdb }
    ],
    mapMarker: { x: 158, z: -114, color: '#2ee6a8' }
  },
  seaplanePier: {
    id: 'east-seaplane-pier',
    pier: { x: 306, z: -22, w: 34, d: 2.8 },
    plane: { x: 318, y: 0, z: -28, rotY: Math.PI / 2 },
    mapMarker: { x: 316, z: -26, color: '#f4efe6' }
  }
};
