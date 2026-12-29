// Vehicle stats table (22 drivable/spawnable classes + boat; Pelican Seaplane built in landmarks.js).
export const VT = {
  sedan:       { n: 'SEDAN',          L: 4.5,  W: 1.9,  col: 0x2a6fdb, ms: 26, ac: 12, gr: 5.0, st: 1.9,  cl: 2.3,  ch: 0.72, cx: -0.2,  style: 'sedan' },
  coupe:       { n: 'SPORTS COUPE',   L: 4.3,  W: 1.9,  col: 0xf9c74f, ms: 32, ac: 16, gr: 4.2, st: 2.1,  cl: 1.8,  ch: 0.60, cx: -0.35, style: 'coupe' },
  super:       { n: 'HYPERCAR',       L: 4.7,  W: 2.15, col: 0xf26419, ms: 42, ac: 22, gr: 3.4, st: 2.2,  cl: 1.75, ch: 0.50, cx: -0.2,  bh: 0.56, style: 'super' },
  taxi:        { n: 'CITY TAXI',      L: 4.5,  W: 1.9,  col: 0xf9c74f, ms: 28, ac: 13, gr: 4.9, st: 1.95, cl: 2.3,  ch: 0.72, cx: -0.2,  style: 'taxi' },
  muscle:      { n: 'MUSCLE CAR',     L: 4.6,  W: 2.0,  col: 0xe4572e, ms: 36, ac: 19, gr: 3.6, st: 1.85, cl: 1.85, ch: 0.60, cx: -0.45, bh: 0.72, style: 'muscle' },
  pickup:      { n: 'PICKUP',         L: 5.1,  W: 2.05, col: 0x8a3a2a, ms: 24, ac: 10, gr: 5.0, st: 1.7,  cl: 1.85, ch: 0.90, cx: 0.65,  bed: 1, style: 'pickup' },
  suv:         { n: 'UTILITY SUV',    L: 4.7,  W: 2.05, col: 0x2f5f6a, ms: 25, ac: 11, gr: 5.4, st: 1.7,  cl: 3.35, ch: 0.98, cx: -0.35, style: 'suv' },
  van:         { n: 'CARGO VAN',      L: 4.9,  W: 2.05, col: 0x4f6d5c, ms: 22, ac: 9,  gr: 5.5, st: 1.55, cl: 3.6,  ch: 1.25, cx: -0.4,  style: 'van' },
  garbage:     { n: 'GARBAGE TRUCK',  L: 6.1,  W: 2.25, col: 0x2e8b4a, ms: 18, ac: 7,  gr: 6.0, st: 1.3,  cl: 1.5,  ch: 1.25, cx: 1.65,  bh: 0.85, style: 'garbage' },
  frosty:      { n: 'MR. FROSTY',     L: 5.0,  W: 2.1,  col: 0xff8fb1, ms: 20, ac: 8,  gr: 5.5, st: 1.5,  cl: 3.1,  ch: 1.45, cx: -0.5,  van: 1, style: 'frosty' },
  police:      { n: 'KLPD CRUISER',   L: 4.65, W: 1.95, col: 0x1b1024, ms: 34, ac: 15, gr: 4.5, st: 2.0,  cl: 2.25, ch: 0.72, cx: -0.2,  pol: 1, style: 'police' },
  boat:        { n: 'MOTORBOAT',      L: 5.2,  W: 2.0,  col: 0xf4efe6, ms: 15, ac: 7,  gr: 1.3, st: 1.3,  cl: 1.6,  ch: 0.9,  cx: 0.4,   boat: 1, style: 'boat' },
  // Stage 13: Vehicle Roster Batch 1 (+10 street cars -> 22 total)
  hatch:       { n: 'COMPACT HATCH',  L: 3.9,  W: 1.85, col: 0x2fb5a8, ms: 27, ac: 14, gr: 5.2, st: 2.15, cl: 2.25, ch: 0.72, cx: -0.35, style: 'hatch' },
  wagon:       { n: 'WOODY WAGON',    L: 4.9,  W: 1.95, col: 0xf0e4c8, ms: 25, ac: 11, gr: 5.1, st: 1.8,  cl: 3.05, ch: 0.78, cx: -0.42, style: 'wagon' },
  convertible: { n: 'SUN CRUISER',    L: 4.5,  W: 1.95, col: 0xff6b8b, ms: 33, ac: 17, gr: 4.3, st: 2.15, cl: 1.8,  ch: 0.56, cx: -0.25, bh: 0.68, open: 1, style: 'convertible' },
  lowrider:    { n: 'COAST LOWRIDER', L: 5.1,  W: 2.0,  col: 0x7e4bc4, ms: 29, ac: 14, gr: 4.4, st: 1.9,  cl: 2.35, ch: 0.64, cx: -0.22, bh: 0.62, style: 'lowrider' },
  buggy:       { n: 'DUNE BUGGY',     L: 3.6,  W: 1.95, col: 0xffcf33, ms: 30, ac: 18, gr: 4.0, st: 2.35, cl: 1.4,  ch: 0.85, cx: -0.15, bh: 0.54, open: 1, style: 'buggy' },
  minivan:     { n: 'FAMILY VAN',     L: 4.8,  W: 2.05, col: 0x5ea9e6, ms: 23, ac: 10, gr: 5.4, st: 1.65, cl: 3.45, ch: 1.02, cx: -0.35, style: 'minivan' },
  limo:        { n: 'STAR LIMO',      L: 7.2,  W: 2.0,  col: 0x1e1929, ms: 26, ac: 10, gr: 5.6, st: 1.45, cl: 4.7,  ch: 0.72, cx: -0.45, style: 'limo' },
  compact:     { n: 'CITY MICRO',     L: 3.2,  W: 1.75, col: 0x7ad645, ms: 24, ac: 15, gr: 5.3, st: 2.4,  cl: 1.85, ch: 0.78, cx: -0.2,  style: 'compact' },
  panelvan:    { n: 'SURF VAN',       L: 4.9,  W: 2.05, col: 0x45c4b0, ms: 23, ac: 10, gr: 5.3, st: 1.6,  cl: 3.55, ch: 1.15, cx: -0.4,  van: 1, style: 'panelvan' },
  classic:     { n: 'VINTAGE 60S',    L: 5.0,  W: 2.0,  col: 0x7ec8e3, ms: 28, ac: 12, gr: 4.7, st: 1.8,  cl: 2.2,  ch: 0.70, cx: -0.15, style: 'classic' }
};
