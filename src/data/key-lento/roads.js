// Key Lento island shape, curved highway helper, road network, bridges, and street furniture data.
// ~2x expanded strip island (620 x 272 m) with 128 m spatial chunking support.

const clamp01 = t => (t < 0 ? 0 : t > 1 ? 1 : t);
const smoothstep = t => {
  const u = clamp01(t);
  return u * u * (3 - 2 * u);
};
const dsmoothstep = t => {
  const u = clamp01(t);
  return 6 * u * (1 - u);
};

// Curved main highway centerline: dead-straight through the central commercial strip [-95, 95]
// (keeps Dot's Diner, Gas, Strip Mall, player start, and Brian cleanly aligned) and sweeps smoothly
// toward the west bridge (-16 m) and east approach (+12 m).
export function highwayZ(x) {
  if (x < -95) {
    return -16 * smoothstep((-95 - x) / 195);
  }
  if (x > 95) {
    return 12 * smoothstep((x - 95) / 195);
  }
  return 0;
}

export function highwaySlope(x) {
  if (x < -95) {
    return (16 / 195) * dsmoothstep((-95 - x) / 195);
  }
  if (x > 95) {
    return (12 / 195) * dsmoothstep((x - 95) / 195);
  }
  return 0;
}

export const ISLAND = {
  rx: 310,
  rz: 136,
  oceanW: 1120,
  oceanD: 760,
  shoreFn: a => 1 + 0.04 * Math.sin(3 * a + 1) + 0.03 * Math.sin(7 * a + 2) + 0.02 * Math.sin(13 * a),
  grassFn: a => 0.9 - 0.1 * Math.max(0, Math.sin(a)),
  shallowsPad: 0.14
};

export const CROSS_STREETS_X = [-220, -140, -65, 25, 115, 205];

export const ROADS = {
  highway: {
    z: 0,
    xMin: -292,
    xMax: 292,
    length: 584,
    segmentStep: 8,
    width: 18,
    medianWidth: 2.2,
    medianLineZ: 1.3,
    dashZ: 4.4,
    sidewalkZ: 10.2,
    sidewalkWidth: 2.4,
    intersectionGap: 3.8,
    dashGap: 4.2,
    curveZ: highwayZ,
    curveSlope: highwaySlope
  },
  crossStreets: [
    { id: 'west-end-ave', x: -220, z: 1, width: 7, length: 112 },
    { id: 'trailer-ln', x: -140, z: 1, width: 7, length: 112 },
    { id: 'diner-st', x: -65, z: -15, width: 7, length: 144 },
    { id: 'downtown-blvd', x: 25, z: -15, width: 7, length: 144 },
    { id: 'harbor-ave', x: 115, z: -9, width: 7, length: 132 },
    { id: 'east-pier-rd', x: 205, z: -9, width: 7, length: 132 }
  ],
  coastalRoads: [
    { id: 'north-back-rd', z: -52, x: -7.5, length: 432, width: 7 },
    { id: 'south-coastal-rd', z: 54, x: -7.5, length: 432, width: 7 },
    { id: 'trailer-park-spur', z: 32, x: -178, length: 78, width: 5.5 },
    { id: 'north-downtown-loop', z: -84, x: -20, length: 97, width: 7 },
    { id: 'marina-cove-rd', z: -72, x: 160, length: 97, width: 6 }
  ],
  bridges: [
    {
      id: 'west-sunset-bridge',
      x: -332,
      z: -16,
      length: 84,
      width: 18,
      rotY: 0,
      walkHeight: 0.12,
      pillarXs: [-305, -328, -352],
      pillarZs: [-6, 6],
      pillarSize: 1.5,
      centerLine: true
    },
    {
      id: 'ne-exit-bridge',
      x: 324,
      z: 12,
      length: 68,
      width: 10,
      rotY: 0,
      walkHeight: 0.12,
      pillarXs: [305, 324, 344],
      pillarZs: [-3.2, 3.2],
      pillarSize: 1.3,
      centerLine: true
    }
  ],
  streetlights: { xStart: -275, xEnd: 276, step: 28, zOffset: 11.2, minCrossGap: 5.5 },
  powerLines: { xStart: -270, xEnd: 271, step: 42, z: -12.2, height: 6.4 },
  benches: { xStart: -115, xEnd: 185, step: 42, z: -11.6 }
};
