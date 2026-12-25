// Rendering quality tiers.
// px is capped at 2 max (px: 3 and px: 4 removed so PIXEL MODE: ON never drops to blurry 320x180).
// dpr caps native sharp rendering when PIXEL MODE: OFF (default).
export const Q = {
  HIGH:   { px: 2, dpr: 2.0, sh: 1024 },
  MEDIUM: { px: 2, dpr: 1.5, sh: 1024 },
  LOW:    { px: 2, dpr: 1.0, sh: 512 }
};
