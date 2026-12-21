// Key Lento vegetation scatter settings and clear zones.
export const VEGETATION = {
  palms: { target: 80, maxAttempts: 3000, radiusPad: 1.5, scaleMin: 0.8, scaleMax: 1.2 },
  oaks: { target: 42, maxAttempts: 3000, radiusPad: 3.0, maxEllipse: 0.78 },
  poinciana: { xStart: -143, xEnd: 150, step: 26, crossGap: 6 },
  clearZones: [
    { x: 14, z: -15, r: 4 },   // Brian
    { x: 6, z: -12.5, r: 3 },  // Player start
    { x: -45, z: 60, r: 10 }   // Air Drop target zone
  ],
  clearRects: [
    { x0: 50, x1: 98, z0: -90, z1: -48 },    // Marina cove
    { x0: -160, x1: -120, z0: -70, z1: -30 } // Stilt Fish House
  ]
};
