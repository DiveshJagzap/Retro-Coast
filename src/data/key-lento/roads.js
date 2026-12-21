// Key Lento island shape, road network, bridges, and street furniture data.
export const ISLAND = {
  rx: 155,
  rz: 68,
  oceanW: 600,
  oceanD: 440,
  shoreFn: a => 1 + 0.04 * Math.sin(3 * a + 1) + 0.03 * Math.sin(7 * a + 2) + 0.02 * Math.sin(13 * a),
  grassFn: a => 0.9 - 0.1 * Math.max(0, Math.sin(a)),
  shallowsPad: 0.14
};

export const CROSS_STREETS_X = [-110, -45, 25, 95];

export const ROADS = {
  highway: {
    z: 0,
    length: 300,
    width: 18,
    medianWidth: 2.2,
    medianLineZ: 1.3,
    dashZ: 4.4,
    sidewalkZ: 10.2,
    sidewalkWidth: 2.4,
    intersectionGap: 3.5,
    dashGap: 4
  },
  crossStreets: CROSS_STREETS_X.map(x => ({ x, z: 1, width: 7, length: 78 })),
  coastalRoads: [
    { z: -38, x: 0, length: 224, width: 6 },
    { z: 40, x: 0, length: 224, width: 6 }
  ],
  bridges: [
    {
      id: 'west-sunset-bridge',
      x: -178,
      z: 0,
      length: 56,
      width: 18,
      rotY: 0,
      walkHeight: 0.12,
      pillarXs: [-165, -180, -195],
      pillarZs: [-6, 6],
      pillarSize: 1.4,
      centerLine: true
    },
    {
      id: 'ne-exit-bridge',
      x: 162.5,
      z: -16.5,
      length: 47.4,
      width: 8,
      rotY: 0.3217,
      walkHeight: 0.12,
      pillarXs: [-16, 0, 16],
      pillarZs: [-2.5, 2.5],
      pillarSize: 1.2,
      centerLine: false
    }
  ],
  streetlights: { xStart: -143, xEnd: 150, step: 26, zOffset: 11.2, minCrossGap: 5 },
  powerLines: { xStart: -140, xEnd: 140, step: 40, z: -12.2, height: 6.4 },
  benches: { xStart: -60, xEnd: 100, step: 40, z: -11.6 }
};
