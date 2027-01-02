// Stage 25: Automatic 24-hour Day/Night Lighting Curve (20 real-time minutes = 24 in-game hours).
// Format: [skyColor, sunColor, sunIntensity, hemiSkyColor, hemiIntensity, purpleShadowGroundColor]
// Shadows always bounce cool purple/indigo rather than neutral gray or black.
export const N = [0x19184a, 0x7284ff, 0.48, 0x6254bd, 0.74, 0x2b1757];       // Readable indigo-purple night
export const DAWN = [0xffa36c, 0xffb37a, 0.68, 0xc08ec9, 0.58, 0x522e7a];   // Soft coastal dawn
export const MORN = [0x82cfff, 0xffe8c6, 0.74, 0xcfe0fa, 0.58, 0x503284];   // Crisp morning
export const D = [0x6ec6ff, 0xfff0d4, 0.78, 0xcad8f8, 0.58, 0x4f2b82];      // Bright tropical noon/afternoon
export const G = [0xff8954, 0xff9a62, 0.74, 0xc982bc, 0.60, 0x5c2975];      // Golden-coral sunset
export const DUSK = [0x4c357e, 0xd17fb8, 0.56, 0x7a5ea8, 0.68, 0x381d66];   // Violet twilight transition

export const STOPS = [
  [0, N],
  [5.5, N],
  [6.75, DAWN],
  [8.5, MORN],
  [11.0, D],
  [16.25, D],
  [17.5, G],
  [18.5, DUSK],
  [19.5, N],
  [24, N]
];
