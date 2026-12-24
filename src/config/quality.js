// Rendering quality tiers for the low-res nearest-neighbor pixelation pipeline.
// px = CSS pixels per internal rendered pixel (larger = chunkier retro pixels, faster on mobile).
export const Q = {
  HIGH:   { px: 2, s: 0.50, sh: 1024 },
  MEDIUM: { px: 3, s: 0.33, sh: 512 },
  LOW:    { px: 4, s: 0.25, sh: 256 }
};
