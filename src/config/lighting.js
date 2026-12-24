// Time-of-day lighting stops:
// [skyColor, sunColor, sunIntensity, hemiSkyColor, hemiIntensity, purpleShadowGroundColor]
// Shadows always bounce cool purple/indigo rather than neutral gray or black.
export const N = [0x1c1b4a, 0x6b7cff, 0.42, 0x5a4cb0, 0.68, 0x26144a];
export const D = [0x6ec6ff, 0xfff0d4, 0.78, 0xcad8f8, 0.58, 0x4f2b82];
export const G = [0xff8f5e, 0xff9a62, 0.74, 0xc989c0, 0.58, 0x5c2975];
export const DAWN = [0xffa56e, 0xffac74, 0.68, 0xba8cc2, 0.56, 0x522e7a];

export const STOPS = [
  [0, N],
  [5.5, N],
  [7, DAWN],
  [8.5, D],
  [16.5, D],
  [18, G],
  [19.5, N],
  [24, N]
];
