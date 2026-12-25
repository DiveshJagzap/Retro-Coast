// Key Lento vegetation scatter settings and clear zones for the ~2x island.
export const VEGETATION = {
  palms: { target: 150, maxAttempts: 6000, radiusPad: 1.8, scaleMin: 0.85, scaleMax: 1.25 },
  oaks: { target: 90, maxAttempts: 6000, radiusPad: 3.2, maxEllipse: 0.82 },
  poinciana: { xStart: -275, xEnd: 276, step: 30, crossGap: 6.5 },
  clearZones: [
    { x: 14, z: -15, r: 4.5 },   // Brian
    { x: 6, z: -12.5, r: 3.5 },  // Player start
    { x: -95, z: 112, r: 14 }    // Beach Air Drop target zone
  ],
  clearRects: [
    { x0: 120, x1: 196, z0: -140, z1: -66 },  // Marina & fenced boat yard
    { x0: -280, x1: -224, z0: -96, z1: -48 }, // Stilt Fish House
    { x0: -62, x1: 24, z0: -112, z1: -50 },   // North Downtown Block
    { x0: -222, x1: -144, z0: 14, z1: 50 },   // Trailer Park
    { x0: 280, x1: 340, z0: -40, z1: -8 }     // East Seaplane Pier
  ]
};
