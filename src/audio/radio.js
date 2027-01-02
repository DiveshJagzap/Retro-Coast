import { Aud } from './audio.js';
import { Save } from '../core/save.js';
import { $ } from '../core/util.js';

// Stage 31 (Expanded): In-Car Procedural Synth Radio — OFF + 20 Stations, 60 Original Songs
// - Zero external MP3s, zero copyrighted tracks; 100% live Web Audio synthesis
// - Each station has 3 distinct original songs (unique title, artist, BPM, key, progression, bass, melody & groove)
// - Auto-advances smoothly to the next song on the station after 16 bars (~28–45 s per track)
// - Single lightweight lookahead sequencer (25 ms tick, 110 ms window); runs ONLY inside vehicles when active

const fin = (v, fb = 0) => (Number.isFinite(v) ? v : fb);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, fin(v, lo)));
const safeFreq = (v) => clamp(v, 24, 16000);
const safeGain = (v) => clamp(v, 0.0001, 0.9);
const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

// Musical scales (semitone offsets above root)
const SCALES = {
  minor:    [0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 19],
  major:    [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 19],
  pentMaj:  [0, 2, 4, 7, 9, 12, 14, 16, 19],
  pentMin:  [0, 3, 5, 7, 10, 12, 15, 17, 19],
  dorian:   [0, 2, 3, 5, 7, 9, 10, 12, 14, 17],
  blues:    [0, 3, 5, 6, 7, 10, 12, 15, 17, 18],
  mixo:     [0, 2, 4, 5, 7, 9, 10, 12, 14, 16],
  phryg:    [0, 1, 3, 5, 7, 8, 10, 12, 13, 15],
  lydian:   [0, 2, 4, 6, 7, 9, 11, 12, 14, 18]
};

// Chord voicings relative to root note
const TRIADS = {
  maj:  [0, 4, 7],
  min:  [0, 3, 7],
  maj7: [0, 4, 7, 11],
  min7: [0, 3, 7, 10],
  dom7: [0, 4, 7, 10],
  sus4: [0, 5, 7, 12],
  dim:  [0, 3, 6]
};

function makeProg(root, specs) {
  return specs.map(([off, qual]) => {
    const r = root + off;
    const ch = (TRIADS[qual] || TRIADS.maj).map(x => r + 12 + x);
    return { bass: r, fifth: r + 7, chord: ch };
  });
}

// 16-step rhythm/pattern banks per genre engine
const GENRE_ENGINES = {
  synthwave:  { bassWave: 'sawtooth', bassLp: 720,  leadWave: 'triangle', leadLp: 2600, kick: [0, 4, 8, 12], snare: [4, 12], hatStep: 2, hatOff: 1, pad: true,  bassRate: 2, arp: true },
  reggae:     { bassWave: 'sine',     bassLp: 380,  leadWave: 'sine',     leadLp: 2000, kick: [0, 8],        snare: [4, 12], hatStep: 2, hatOff: 0, skank: true, bassPattern: [0, 6, 8, 11] },
  electro:    { bassWave: 'square',   bassLp: 960,  leadWave: 'sawtooth', leadLp: 2800, kick: [0, 3, 6, 8, 14], snare: [4, 12], hatStep: 1, hatOff: 0, bassPattern: [0, 2, 3, 5, 6, 8, 10, 11, 13, 15] },
  country:    { bassWave: 'triangle', bassLp: 480,  leadWave: 'sawtooth', leadLp: 2100, kick: [0, 8],        snare: [4, 12], hatStep: 4, hatOff: 2, strum: true, boomChick: true, twang: true },
  vaporwave:  { bassWave: 'sine',     bassLp: 360,  leadWave: 'triangle', leadLp: 1450, kick: [0, 10],       snare: [4, 12], hatStep: 4, hatOff: 2, pad: true,  bassPattern: [0, 7, 10], slowPad: true },
  hiphop:     { bassWave: 'sine',     bassLp: 320,  leadWave: 'triangle', leadLp: 1900, kick: [0, 3, 7, 10], snare: [4, 12], hatStep: 2, hatOff: 0, bassPattern: [0, 7, 10, 14], hatRoll: true },
  house:      { bassWave: 'sawtooth', bassLp: 660,  leadWave: 'square',   leadLp: 2300, kick: [0, 4, 8, 12], snare: [4, 12], hatStep: 4, hatOff: 2, stab: [2, 6, 10, 14], bassPattern: [2, 6, 10, 14] },
  dnb:        { bassWave: 'sawtooth', bassLp: 840,  leadWave: 'triangle', leadLp: 2500, kick: [0, 10],       snare: [4, 12, 15], hatStep: 1, hatOff: 0, bassPattern: [0, 3, 6, 10, 12] },
  lofi:       { bassWave: 'triangle', bassLp: 360,  leadWave: 'sine',     leadLp: 1350, kick: [0, 7, 10],    snare: [4, 12], hatStep: 2, hatOff: 0, pad: true,  bassPattern: [0, 8], swing: 0.012 },
  bossa:      { bassWave: 'sine',     bassLp: 420,  leadWave: 'triangle', leadLp: 1850, kick: [0, 6, 8, 14], snare: [3, 6, 10, 12], hatStep: 2, hatOff: 0, rimOnly: true, strumSteps: [0, 3, 6, 10, 12] },
  rock:       { bassWave: 'sawtooth', bassLp: 980,  leadWave: 'square',   leadLp: 2400, kick: [0, 6, 8, 14], snare: [4, 12], hatStep: 2, hatOff: 0, bassRate: 2, powerChord: true },
  disco:      { bassWave: 'triangle', bassLp: 760,  leadWave: 'sawtooth', leadLp: 3000, kick: [0, 4, 8, 12], snare: [4, 12], hatStep: 2, hatOff: 1, octaveBass: true, stab: [0, 3, 6, 10, 14] },
  techno:     { bassWave: 'sawtooth', bassLp: 540,  leadWave: 'square',   leadLp: 1950, kick: [0, 4, 8, 12], snare: [4, 12], hatStep: 2, hatOff: 1, acid: true, bassPattern: [0, 1, 2, 4, 6, 7, 8, 10, 12, 14] },
  jazz:       { bassWave: 'triangle', bassLp: 520,  leadWave: 'sine',     leadLp: 1950, kick: [0, 8],        snare: [4, 12], hatStep: 2, hatOff: 0, walking: true, swing: 0.018 },
  ambient:    { bassWave: 'sine',     bassLp: 260,  leadWave: 'sine',     leadLp: 1200, kick: [],            snare: [],      hatStep: 0, hatOff: 0, pad: true,  slowPad: true, shimmer: true },
  latin:      { bassWave: 'triangle', bassLp: 500,  leadWave: 'triangle', leadLp: 2300, kick: [0, 6, 8, 14], snare: [3, 6, 11, 14], hatStep: 2, hatOff: 1, tumbao: true, clave: [0, 3, 6, 10, 12] },
  chiptune:   { bassWave: 'square',   bassLp: 2600, leadWave: 'square',   leadLp: 4200, kick: [0, 4, 8, 12], snare: [4, 12], hatStep: 2, hatOff: 1, arp: true, bassRate: 2 },
  blues:      { bassWave: 'triangle', bassLp: 520,  leadWave: 'sawtooth', leadLp: 1950, kick: [0, 8],        snare: [4, 12], hatStep: 2, hatOff: 0, shuffleBass: true, twang: true, swing: 0.02 },
  trance:     { bassWave: 'sawtooth', bassLp: 860,  leadWave: 'sawtooth', leadLp: 3200, kick: [0, 4, 8, 12], snare: [4, 12], hatStep: 2, hatOff: 1, pad: true,  arp: true, bassPattern: [1, 2, 3, 5, 6, 7, 9, 10, 11, 13, 14, 15] },
  surf:       { bassWave: 'triangle', bassLp: 540,  leadWave: 'sawtooth', leadLp: 2800, kick: [0, 4, 8, 12], snare: [2, 6, 10, 14], hatStep: 1, hatOff: 0, bassRate: 2, twang: true }
};

// Helper to build a deterministic 16-step melody from a seed so every single song sounds distinct
function makeMelody(seed, density = 0.58, range = 8) {
  let x = (seed * 2654435761) >>> 0;
  const out = [];
  for (let i = 0; i < 16; i++) {
    x = (Math.imul(x ^ (x >>> 15), 2246822507)) >>> 0;
    const r = (x & 1023) / 1023;
    const strong = (i % 4 === 0) ? 0.25 : 0;
    if (r < density + strong) {
      x = (Math.imul(x ^ (x >>> 13), 3266489909)) >>> 0;
      out.push(x % range);
    } else {
      out.push(-1);
    }
  }
  return out;
}

function makeArp(seed, len = 16) {
  let x = (seed * 1597334677) >>> 0;
  const out = [];
  for (let i = 0; i < len; i++) {
    x = (Math.imul(x ^ (x >>> 13), 3266489909)) >>> 0;
    out.push(x % 4);
  }
  return out;
}

function track(title, artist, bpm, root, scaleKey, progSpec, seed, density = 0.56) {
  return {
    title,
    artist,
    bpm,
    scale: SCALES[scaleKey] || SCALES.minor,
    prog: makeProg(root, progSpec),
    mel: makeMelody(seed, density, (SCALES[scaleKey] || SCALES.minor).length),
    arp: makeArp(seed + 17)
  };
}

// OFF + 20 Original Retro Radio Stations = 60 Working Procedural Songs
export const RADIO_STATIONS = [
  { id: 'off', name: 'RADIO OFF', short: 'OFF', freq: '---', color: '#8f8498', genre: 'off', vibe: 'Silent Cruise', tracks: [] },

  {
    id: 'sunset', name: 'SUNSET FM', short: 'SUNSET', freq: '88.5', color: '#ff5fa2', genre: 'synthwave', vibe: '80s Synthwave',
    tracks: [
      track('Palms After Midnight', 'Neon Harbor', 108, 42, 'minor', [[0,'min7'],[-4,'maj'],[3,'maj'],[-2,'maj']], 101, 0.62),
      track('Pink Highway 84', 'VHS Cruise', 114, 45, 'minor', [[0,'min'],[-4,'maj'],[-2,'maj'],[-5,'maj']], 102, 0.66),
      track('Chromed Horizons', 'Miami Mirage', 102, 40, 'minor', [[0,'min7'],[3,'maj'],[-4,'maj'],[-2,'maj']], 103, 0.56)
    ]
  },
  {
    id: 'keyvibes', name: 'KEY VIBES', short: 'VIBES', freq: '91.3', color: '#2ee6a8', genre: 'reggae', vibe: 'Island Reggae',
    tracks: [
      track('Hammock Tide', 'Coral Skank', 92, 43, 'major', [[0,'maj'],[-3,'min'],[-7,'maj'],[-5,'maj']], 201, 0.48),
      track('Saltwater Smile', 'Pelican Dub', 86, 40, 'minor', [[0,'min'],[-4,'maj'],[-2,'maj'],[0,'min']], 202, 0.44),
      track('Coconut Boulevard', 'Bayfront Collective', 96, 45, 'major', [[0,'maj'],[5,'maj'],[7,'maj'],[5,'maj']], 203, 0.52)
    ]
  },
  {
    id: 'heatwave', name: 'HEAT WAVE', short: 'HEAT', freq: '93.7', color: '#f9c74f', genre: 'electro', vibe: 'Electro Funk',
    tracks: [
      track('Laser Boogie', 'Chrome Circuit', 122, 40, 'pentMin', [[0,'min7'],[3,'maj7'],[5,'min7'],[-4,'maj7']], 301, 0.68),
      track('Voltage Strut', 'Cassette Crew', 118, 43, 'dorian', [[0,'min7'],[5,'dom7'],[3,'maj7'],[-2,'maj7']], 302, 0.62),
      track('Sunbelt Break', 'Turbo Glide', 126, 45, 'pentMin', [[0,'min7'],[-4,'maj7'],[-2,'maj7'],[3,'maj7']], 303, 0.7)
    ]
  },
  {
    id: 'country', name: 'LENTO COUNTRY', short: 'COUNTRY', freq: '95.1', color: '#e4572e', genre: 'country', vibe: 'Coastal Twang',
    tracks: [
      track('Pier 9 Pickin', 'Hank Coral', 100, 43, 'pentMaj', [[0,'maj'],[-7,'maj'],[0,'maj'],[-5,'maj']], 401, 0.54),
      track('Trailer Park Sunset', 'Sandy Boots', 106, 40, 'pentMaj', [[0,'maj'],[5,'maj'],[0,'maj'],[7,'maj']], 402, 0.58),
      track('Biscayne Dirt Road', 'Creekside Duo', 94, 45, 'major', [[0,'maj'],[-5,'maj'],[-3,'min'],[-7,'maj']], 403, 0.5)
    ]
  },
  {
    id: 'vapor', name: 'MALLSOFT 95', short: 'VAPOR', freq: '96.4', color: '#b388ff', genre: 'vaporwave', vibe: 'Vaporwave',
    tracks: [
      track('Food Court Dreams', 'Laser Atrium', 78, 41, 'lydian', [[0,'maj7'],[4,'min7'],[2,'maj7'],[-1,'min7']], 501, 0.44),
      track('Escalator Breeze', 'Marble Palm', 74, 44, 'major', [[0,'maj7'],[-3,'min7'],[5,'maj7'],[-5,'dom7']], 502, 0.4),
      track('Pastel Fountain', 'VHS Plaza', 82, 46, 'lydian', [[0,'maj7'],[2,'min7'],[5,'maj7'],[7,'dom7']], 503, 0.48)
    ]
  },
  {
    id: 'boombox', name: 'STRIP 97.9', short: 'HIPHOP', freq: '97.9', color: '#ff8a3d', genre: 'hiphop', vibe: '90s Hip-Hop',
    tracks: [
      track('Boardwalk Bounce', 'DJ Keyframe', 94, 38, 'minor', [[0,'min7'],[-2,'maj7'],[-4,'maj7'],[-5,'dom7']], 601, 0.52),
      track('Lowrider Avenue', 'Eastside Wax', 88, 40, 'pentMin', [[0,'min7'],[3,'maj7'],[-2,'min7'],[-4,'maj7']], 602, 0.48),
      track('Late Shift Beat', 'Cassette Ghost', 98, 43, 'dorian', [[0,'min7'],[-5,'min7'],[-4,'maj7'],[-2,'dom7']], 603, 0.56)
    ]
  },
  {
    id: 'club', name: 'SUNBAY HOUSE', short: 'HOUSE', freq: '99.5', color: '#38b6ff', genre: 'house', vibe: 'Deep House',
    tracks: [
      track('Oceanic Velvet', 'Marlin Club', 124, 45, 'minor', [[0,'min7'],[-4,'maj7'],[-2,'maj7'],[3,'maj7']], 701, 0.58),
      track('Poolside Strobe', 'Rio Keys', 126, 40, 'dorian', [[0,'min7'],[3,'maj7'],[5,'min7'],[7,'min7']], 702, 0.6),
      track('Harbor Dawn', 'Cabana Sound', 122, 43, 'minor', [[0,'min7'],[-2,'maj7'],[-5,'maj7'],[-4,'maj7']], 703, 0.55)
    ]
  },
  {
    id: 'turbo', name: 'BREAKLINE DNB', short: 'DNB', freq: '100.7', color: '#ff4d6d', genre: 'dnb', vibe: 'Drum & Bass',
    tracks: [
      track('Causeway Runner', 'Sub Reef', 164, 40, 'minor', [[0,'min'],[-4,'maj'],[-2,'maj'],[-5,'min']], 801, 0.64),
      track('Jetstream Drift', 'Pulse 305', 170, 42, 'phryg', [[0,'min'],[1,'maj'],[-2,'maj'],[0,'min']], 802, 0.68),
      track('Night Pier Rush', 'Riptide Lab', 160, 45, 'minor', [[0,'min'],[3,'maj'],[5,'min'],[-2,'maj']], 803, 0.6)
    ]
  },
  {
    id: 'lofi', name: 'RAINY DINER', short: 'LO-FI', freq: '101.9', color: '#a3c4bc', genre: 'lofi', vibe: 'Chill Lo-Fi',
    tracks: [
      track('Neon Coffee', 'Dot & Tape', 76, 48, 'major', [[0,'maj7'],[-3,'min7'],[-7,'maj7'],[-5,'dom7']], 901, 0.42),
      track('Window Rain', 'Sleepy Buoy', 72, 45, 'minor', [[0,'min7'],[5,'min7'],[-2,'dom7'],[3,'maj7']], 902, 0.4),
      track('Booth Number Four', 'Warm Static', 80, 43, 'major', [[0,'maj7'],[2,'min7'],[5,'maj7'],[4,'min7']], 903, 0.45)
    ]
  },
  {
    id: 'bossa', name: 'CAFE LENTO', short: 'BOSSA', freq: '102.5', color: '#f2b880', genre: 'bossa', vibe: 'Bossa Nova',
    tracks: [
      track('Sombra do Mar', 'Trio Brisa', 112, 45, 'major', [[0,'maj7'],[2,'min7'],[7,'dom7'],[0,'maj7']], 1001, 0.46),
      track('Morning Espresso', 'Sol & Nylon', 106, 41, 'lydian', [[0,'maj7'],[4,'min7'],[2,'min7'],[7,'dom7']], 1002, 0.44),
      track('Cabana Samba', 'Costa Verde', 118, 48, 'major', [[0,'maj7'],[-3,'min7'],[2,'min7'],[7,'dom7']], 1003, 0.5)
    ]
  },
  {
    id: 'rock', name: 'GARAGE 103.3', short: 'ROCK', freq: '103.3', color: '#d62828', genre: 'rock', vibe: 'Classic Rock',
    tracks: [
      track('Rusty Fender', 'The Reefers', 132, 40, 'pentMin', [[0,'maj'],[5,'maj'],[7,'maj'],[5,'maj']], 1101, 0.68),
      track('Highway Burnout', 'Salt Riot', 138, 45, 'pentMin', [[0,'min'],[-2,'maj'],[-4,'maj'],[-2,'maj']], 1102, 0.72),
      track('Midnight Wrench', 'Dockside Amps', 126, 43, 'mixo', [[0,'maj'],[-2,'maj'],[5,'maj'],[0,'maj']], 1103, 0.64)
    ]
  },
  {
    id: 'disco', name: 'STARLIGHT 104', short: 'DISCO', freq: '104.1', color: '#ff66d9', genre: 'disco', vibe: '70s Disco',
    tracks: [
      track('Velvet Roller', 'Mirrorball Bay', 120, 43, 'major', [[0,'maj7'],[4,'min7'],[5,'maj7'],[7,'dom7']], 1201, 0.65),
      track('Palm Floor Fever', 'Silver Satin', 124, 45, 'dorian', [[0,'min7'],[5,'dom7'],[3,'maj7'],[7,'min7']], 1202, 0.68),
      track('Golden Glitter', 'Sunset Strings', 116, 41, 'major', [[0,'maj7'],[-3,'min7'],[2,'min7'],[7,'dom7']], 1203, 0.62)
    ]
  },
  {
    id: 'techno', name: 'PORT TECHNO', short: 'TECHNO', freq: '105.5', color: '#00f5d4', genre: 'techno', vibe: 'Acid Techno',
    tracks: [
      track('Crane Shift 03', 'Concrete Echo', 130, 36, 'phryg', [[0,'min'],[1,'maj'],[0,'min'],[-2,'min']], 1301, 0.62),
      track('Container Pulse', 'Steel Fog', 134, 38, 'minor', [[0,'min'],[3,'min'],[-2,'maj'],[0,'min']], 1302, 0.66),
      track('Dockside 303', 'Red Beacon', 128, 40, 'phryg', [[0,'min'],[5,'min'],[1,'maj'],[0,'min']], 1303, 0.64)
    ]
  },
  {
    id: 'jazz', name: 'BLUE MARINA', short: 'JAZZ', freq: '106.3', color: '#4ea8de', genre: 'jazz', vibe: 'Smooth Jazz',
    tracks: [
      track('Sailboat Nocturne', 'Key Quartet', 98, 46, 'dorian', [[0,'min7'],[5,'dom7'],[-2,'maj7'],[3,'maj7']], 1401, 0.5),
      track('Rain on Brass', 'Tidewater Trio', 92, 41, 'major', [[0,'maj7'],[4,'min7'],[2,'min7'],[7,'dom7']], 1402, 0.46),
      track('Twilight Pier', 'Harbor Keys', 104, 43, 'dorian', [[0,'min7'],[3,'maj7'],[5,'min7'],[7,'dom7']], 1403, 0.52)
    ]
  },
  {
    id: 'ambient', name: 'CORAL DRIFT', short: 'AMBIENT', freq: '107.1', color: '#9bf6ff', genre: 'ambient', vibe: 'Coastal Ambient',
    tracks: [
      track('Deep Reef Glass', 'Tidal Bloom', 68, 48, 'lydian', [[0,'maj7'],[4,'min7'],[5,'maj7'],[2,'maj7']], 1501, 0.34),
      track('Lighthouse Fog', 'Horizon Air', 64, 43, 'major', [[0,'maj7'],[5,'maj7'],[-3,'min7'],[0,'maj7']], 1502, 0.32),
      track('Starlight Lagoon', 'Driftwood', 72, 45, 'minor', [[0,'min7'],[3,'maj7'],[-4,'maj7'],[-2,'maj7']], 1503, 0.36)
    ]
  },
  {
    id: 'latin', name: 'SOL TROPICAL', short: 'LATIN', freq: '107.9', color: '#ffbe0b', genre: 'latin', vibe: 'Salsa Groove',
    tracks: [
      track('Caliente Key', 'Orquesta Sol', 118, 43, 'minor', [[0,'min7'],[5,'dom7'],[-2,'maj7'],[-4,'maj7']], 1601, 0.62),
      track('Bahia Tumbao', 'Fuego Brass', 124, 45, 'minor', [[0,'min7'],[-5,'dom7'],[-2,'maj7'],[3,'dom7']], 1602, 0.66),
      track('Palma Mambo', 'Ritmo Lento', 112, 40, 'dorian', [[0,'min7'],[5,'dom7'],[0,'min7'],[7,'dom7']], 1603, 0.58)
    ]
  },
  {
    id: 'arcade', name: 'CHIPTUNE FM', short: '8-BIT', freq: '89.7', color: '#8be04e', genre: 'chiptune', vibe: 'Retro 8-Bit',
    tracks: [
      track('Coin Slot Coast', 'Bit Surfer', 136, 48, 'major', [[0,'maj'],[5,'maj'],[7,'maj'],[4,'min']], 1701, 0.72),
      track('Pixel Highway', 'Cartridge 64', 142, 45, 'minor', [[0,'min'],[-4,'maj'],[-2,'maj'],[-5,'maj']], 1702, 0.74),
      track('Bonus Island', 'Turbo Sprite', 130, 43, 'pentMaj', [[0,'maj'],[4,'min'],[5,'maj'],[7,'maj']], 1703, 0.68)
    ]
  },
  {
    id: 'blues', name: 'DELTA SHACK', short: 'BLUES', freq: '92.9', color: '#9d7657', genre: 'blues', vibe: 'Swamp Blues',
    tracks: [
      track('Mangrove Mojo', 'Gator Slim', 96, 40, 'blues', [[0,'dom7'],[0,'dom7'],[5,'dom7'],[7,'dom7']], 1801, 0.52),
      track('Low Tide Shuffle', 'Big Ray Harp', 102, 45, 'blues', [[0,'dom7'],[5,'dom7'],[0,'dom7'],[7,'dom7']], 1802, 0.56),
      track('Cypress Porch', 'Muddy Keys', 88, 43, 'blues', [[0,'dom7'],[3,'dom7'],[5,'dom7'],[7,'dom7']], 1803, 0.48)
    ]
  },
  {
    id: 'trance', name: 'EUPHORIA 108', short: 'TRANCE', freq: '108.1', color: '#7b2cbf', genre: 'trance', vibe: '90s Trance',
    tracks: [
      track('Horizon Gate', 'Skyline Pulse', 136, 45, 'minor', [[0,'min'],[-4,'maj'],[-2,'maj'],[3,'maj']], 1901, 0.66),
      track('Seaplane Above', 'Cloud Nine', 138, 40, 'minor', [[0,'min'],[3,'maj'],[-4,'maj'],[-2,'maj']], 1902, 0.7),
      track('Sunset Uplift', 'Aerobreeze', 132, 42, 'minor', [[0,'min'],[-4,'maj'],[3,'maj'],[-2,'maj']], 1903, 0.64)
    ]
  },
  {
    id: 'surf', name: 'TIKI SURF', short: 'SURF', freq: '98.3', color: '#2ec4b6', genre: 'surf', vibe: 'Surf Guitar',
    tracks: [
      track('Riptide Echo', 'The Stingrays', 148, 40, 'minor', [[0,'min'],[5,'min'],[7,'dom7'],[0,'min']], 2001, 0.7),
      track('Shack Wipeout', 'Foam Riders', 142, 45, 'pentMin', [[0,'min'],[-2,'maj'],[-4,'maj'],[-5,'dom7']], 2002, 0.68),
      track('Pelican Drop', 'Pier Twangers', 152, 43, 'mixo', [[0,'maj'],[5,'maj'],[0,'maj'],[-2,'maj']], 2003, 0.72)
    ]
  }
];

export const RADIO_STATION_COUNT = RADIO_STATIONS.length - 1; // 20 playable stations
export const RADIO_SONG_COUNT = RADIO_STATIONS.reduce((sum, s) => sum + s.tracks.length, 0); // 60 original songs

const STEPS_PER_SONG = 256; // 16 bars × 16 steps (~28–48 s per track before auto-advancing)

function isLightText(hex) {
  return ['#d62828', '#e4572e', '#7b2cbf', '#9d7657'].includes(hex);
}

export const Radio = {
  stationIdx: 1,
  trackIdx: 0,
  tunerOpen: false,
  inVehicle: false,
  paused: false,
  playing: false,
  bus: null,
  _noiseBuf: null,
  _timer: null,
  _toastTimer: null,
  _step: 0,
  _songStep: 0,
  _nextTime: 0,
  _stats: { steps: 0, voices: 0, songChanges: 0 },

  current() {
    const idx = Math.max(0, Math.min(RADIO_STATIONS.length - 1, this.stationIdx | 0));
    return RADIO_STATIONS[idx];
  },

  currentTrack() {
    const st = this.current();
    if (!st || !st.tracks || !st.tracks.length) return null;
    const ti = ((this.trackIdx | 0) % st.tracks.length + st.tracks.length) % st.tracks.length;
    return st.tracks[ti];
  },

  initFromSave() {
    const saved = Number.isFinite(+Save.d.radio) ? (+Save.d.radio | 0) : 1;
    this.stationIdx = Math.max(0, Math.min(RADIO_STATIONS.length - 1, saved));
    this.trackIdx = 0;
    this.syncUI();
    this.renderTuner();
  },

  _ensureBus() {
    if (!Aud.c) return null;
    if (this.bus && this.bus._ctx === Aud.c) return this.bus;
    try {
      const c = Aud.c;
      const g = c.createGain();
      g.gain.value = 0;
      g.connect(Aud.master || c.destination);
      g._ctx = c;
      this.bus = g;

      const sr = c.sampleRate || 44100;
      const len = Math.max(1, Math.floor(sr * 0.25));
      const buf = c.createBuffer(1, len, sr);
      const dd = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        dd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
      }
      this._noiseBuf = buf;
      return g;
    } catch (e) {
      return null;
    }
  },

  _targetGain() {
    if (Save.d.mute || !this.playing) return 0.0001;
    const vr = clamp(Save.d.vr == null ? 0.72 : Save.d.vr, 0, 1);
    const vm = clamp(Save.d.vm == null ? 0.8 : Save.d.vm, 0, 1);
    if (vm <= 0.002 || vr <= 0.002) return 0.0001;
    return clamp(0.36 * vr, 0.0001, 0.55);
  },

  syncVolume() {
    const bus = this.bus;
    if (!bus || !Aud.c) return;
    const t = fin(Aud.c.currentTime, 0);
    const gVal = this._targetGain();
    if (bus.gain) {
      if (typeof bus.gain.setTargetAtTime === 'function') bus.gain.setTargetAtTime(gVal, t, 0.03);
      else bus.gain.value = gVal;
    }
  },

  syncUI() {
    const st = this.current();
    const tr = this.currentTrack();
    const btn = $('radio-btn');
    if (btn) {
      const label = st.id === 'off' ? 'RADIO OFF' : `${st.freq} ${st.short}`;
      if (btn.textContent !== label) btn.textContent = label;
      btn.style.background = st.id === 'off' ? '#e7dfd0' : st.color;
      btn.style.color = isLightText(st.color) ? '#ffffff' : '#1b1024';
      btn.setAttribute('aria-label', tr ? `Radio: ${st.name} — ${tr.title}` : `Radio: ${st.name}`);
    }
    const nowEl = $('rtuner-now');
    if (nowEl) {
      nowEl.textContent = tr ? `${st.freq} ${st.name} • ${tr.title} — ${tr.artist} (${this.trackIdx + 1}/${st.tracks.length})` : 'RADIO OFF • 20 STATIONS • 60 SONGS';
    }
    const grid = $('rtuner-grid');
    if (grid) {
      grid.querySelectorAll('[data-ridx]').forEach(b => {
        const i = Number(b.getAttribute('data-ridx'));
        b.classList.toggle('on', i === this.stationIdx);
      });
    }
  },

  renderTuner() {
    const grid = $('rtuner-grid');
    if (!grid || grid.childElementCount === RADIO_STATIONS.length) return;
    grid.innerHTML = '';
    RADIO_STATIONS.forEach((st, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'rt-item' + (i === this.stationIdx ? ' on' : '');
      b.setAttribute('data-ridx', String(i));
      const dotColor = st.color;
      b.innerHTML = `<span class="rt-dot" style="background:${dotColor}"></span><b>${st.freq}</b><span class="rt-lbl">${st.short}</span>`;
      b.title = st.id === 'off' ? 'Turn Radio Off' : `${st.name} (${st.vibe}, ${st.tracks.length} songs)`;
      b.addEventListener('click', () => {
        Aud.unlock();
        this.setStation(i, true);
        this.setTunerOpen(false);
      });
      grid.appendChild(b);
    });
    const sub = $('rtuner-meta');
    if (sub) sub.textContent = `${RADIO_STATION_COUNT} STATIONS • ${RADIO_SONG_COUNT} ORIGINAL SONGS`;
  },

  setTunerOpen(open) {
    const el = $('rtuner');
    if (!el) return;
    this.tunerOpen = Boolean(open) && this.inVehicle;
    if (this.tunerOpen) {
      this.renderTuner();
      this.syncUI();
      el.style.display = 'flex';
    } else {
      el.style.display = 'none';
    }
  },

  toggleTuner() {
    if (!this.inVehicle) return false;
    this.setTunerOpen(!this.tunerOpen);
    return this.tunerOpen;
  },

  showDial(st = this.current()) {
    const el = $('radio-toast');
    if (!el) return;
    const freq = $('rt-freq');
    const name = $('rt-name');
    const vibe = $('rt-vibe');
    const badge = $('rt-badge');
    const song = $('rt-song');
    const num = $('rt-num');
    const tr = this.currentTrack();
    if (freq) freq.textContent = st.freq;
    if (name) name.textContent = st.name;
    if (vibe) vibe.textContent = tr ? `${tr.title} — ${tr.artist}` : st.vibe;
    if (song) song.textContent = tr ? `${st.vibe} • ${this.trackIdx + 1}/${st.tracks.length}` : '20 STATIONS • 60 SONGS';
    if (num) num.textContent = st.id === 'off' ? 'OFF' : `${this.stationIdx}/${RADIO_STATION_COUNT}`;
    if (badge) {
      badge.style.background = st.color;
      badge.style.color = isLightText(st.color) ? '#ffffff' : '#1b1024';
    }
    el.classList.add('on');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      el.classList.remove('on');
    }, 2800);
  },

  hideDial() {
    const el = $('radio-toast');
    if (el) el.classList.remove('on');
    clearTimeout(this._toastTimer);
  },

  _playDialBlip(on = true) {
    if (!Aud.c || Save.d.mute || (Save.d.vm ?? 0.8) <= 0.002) return;
    const c = Aud.c;
    const t = fin(c.currentTime, 0);
    const dest = Aud.master || c.destination;
    if (!dest) return;
    try {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(on ? 540 : 320, t);
      o.frequency.exponentialRampToValueAtTime(on ? 880 : 180, t + 0.045);
      g.gain.setValueAtTime(safeGain(0.08), t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
      o.connect(g);
      g.connect(dest);
      o.start(t);
      o.stop(t + 0.06);

      if (this._noiseBuf) {
        const ns = c.createBufferSource();
        ns.buffer = this._noiseBuf;
        const f = c.createBiquadFilter();
        f.type = 'bandpass';
        f.frequency.setValueAtTime(1600, t);
        const ng = c.createGain();
        ng.gain.setValueAtTime(safeGain(0.065), t);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);
        ns.connect(f);
        f.connect(ng);
        ng.connect(dest);
        ns.start(t);
        ns.stop(t + 0.06);
      }
    } catch (e) {}
  },

  onEnterVehicle() {
    this.inVehicle = true;
    this.initFromSave();
    this._syncPlayback();
    if (this.stationIdx > 0) this.showDial();
    else this.syncUI();
  },

  onExitVehicle() {
    this.inVehicle = false;
    this.setTunerOpen(false);
    this.stop();
    this.hideDial();
  },

  setPaused(p) {
    this.paused = Boolean(p);
    if (p) this.setTunerOpen(false);
    this._syncPlayback();
  },

  setStation(idx, announce = true) {
    const n = RADIO_STATIONS.length;
    const next = ((idx | 0) % n + n) % n;
    this.stationIdx = next;
    this.trackIdx = 0;
    this._step = 0;
    this._songStep = 0;
    Save.d.radio = next;
    Save.store();
    this.syncUI();
    if (Aud.c) Aud.unlock();
    if (this.inVehicle && !this.paused) {
      this._playDialBlip(next > 0);
      if (next > 0) this._startLoop(true);
      else this.stop();
      if (announce) this.showDial();
    } else if (announce) {
      this.showDial();
    }
  },

  nextTrack(dir = 1, announce = true) {
    const st = this.current();
    if (!st || !st.tracks || !st.tracks.length) return false;
    const len = st.tracks.length;
    this.trackIdx = ((this.trackIdx + dir) % len + len) % len;
    this._step = 0;
    this._songStep = 0;
    this._stats.songChanges++;
    this.syncUI();
    if (this.inVehicle && !this.paused) {
      this._playDialBlip(true);
      this._startLoop(true);
    }
    if (announce) this.showDial(st);
    return true;
  },

  cycle(dir = 1) {
    if (!this.inVehicle) return false;
    this.setStation(this.stationIdx + dir, true);
    return true;
  },

  _syncPlayback() {
    const hidden = typeof document !== 'undefined' && document.hidden;
    if (this.inVehicle && !this.paused && !hidden && this.stationIdx > 0) {
      this._startLoop(false);
    } else {
      this.stop();
    }
  },

  _startLoop(resetTime = false) {
    const st = this.current();
    const tr = this.currentTrack();
    if (!st || !tr || st.id === 'off' || tr.bpm <= 0) {
      this.stop();
      return;
    }
    if (!Aud.c) Aud.init();
    if (!Aud.c) return;
    const bus = this._ensureBus();
    if (!bus) return;

    this.playing = true;
    this.syncVolume();
    const now = fin(Aud.c.currentTime, 0);
    if (resetTime || !this._timer || this._nextTime < now - 0.05 || this._nextTime > now + 0.5) {
      this._nextTime = now + 0.04;
    }
    if (!this._timer) {
      this._timer = setInterval(() => this._tick(), 25);
    }
  },

  stop() {
    this.playing = false;
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
    if (this.bus && Aud.c && this.bus.gain) {
      const t = fin(Aud.c.currentTime, 0);
      if (typeof this.bus.gain.setTargetAtTime === 'function') {
        this.bus.gain.setTargetAtTime(0.0001, t, 0.02);
      } else {
        this.bus.gain.value = 0;
      }
    }
  },

  suspend() {
    this.stop();
  },

  resume() {
    this._syncPlayback();
  },

  _tick() {
    if (!this.playing || !this.inVehicle || this.paused) {
      this.stop();
      return;
    }
    if (typeof document !== 'undefined' && document.hidden) {
      this.stop();
      return;
    }
    const c = Aud.c;
    const bus = this._ensureBus();
    if (!c || !bus) return;
    const st = this.current();
    const tr = this.currentTrack();
    if (!st || !tr || st.id === 'off' || tr.bpm <= 0) {
      this.stop();
      return;
    }
    const stepDur = 60 / tr.bpm / 4; // 16th note seconds
    const now = fin(c.currentTime, 0);
    if (this._nextTime < now - 0.12) this._nextTime = now + 0.02;

    const lookahead = now + 0.11;
    let guard = 0;
    while (this._nextTime < lookahead && guard < 6) {
      const activeTr = this.currentTrack();
      this._scheduleStep(st, activeTr, this._step, this._nextTime, stepDur, bus);
      this._nextTime += stepDur;
      this._step = (this._step + 1) & 63;
      this._songStep++;
      this._stats.steps++;
      if (this._songStep >= STEPS_PER_SONG) {
        this._songStep = 0;
        this._step = 0;
        this.trackIdx = (this.trackIdx + 1) % st.tracks.length;
        this._stats.songChanges++;
        this.syncUI();
        this.showDial(st);
      }
      guard++;
    }
  },

  _tone(bus, freq, t, dur, type, gain, opts = null) {
    if (!Aud.c || !bus || gain <= 0.0005) return;
    const c = Aud.c;
    const d = Math.max(0.02, fin(dur, 0.1));
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(safeFreq(freq), t);
    if (opts && opts.slideTo) {
      o.frequency.exponentialRampToValueAtTime(safeFreq(opts.slideTo), t + d * 0.75);
    }
    let out = o;
    if (opts && opts.lp) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(safeFreq(opts.lp), t);
      if (opts.lpEnd) f.frequency.exponentialRampToValueAtTime(safeFreq(opts.lpEnd), t + d);
      if (opts.q && f.Q) f.Q.value = opts.q;
      o.connect(f);
      out = f;
    } else if (opts && opts.bp) {
      const f = c.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(safeFreq(opts.bp), t);
      if (f.Q) f.Q.value = opts.q || 2.0;
      o.connect(f);
      out = f;
    }
    const atk = opts && opts.atk ? opts.atk : 0.006;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(safeGain(gain), t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    out.connect(g);
    g.connect(bus);
    o.start(t);
    o.stop(t + d + 0.02);
    this._stats.voices++;
  },

  _noise(bus, t, dur, freq, type, gain, q = 1.2) {
    if (!Aud.c || !bus || !this._noiseBuf || gain <= 0.0005) return;
    const c = Aud.c;
    const d = Math.max(0.015, fin(dur, 0.06));
    const ns = c.createBufferSource();
    ns.buffer = this._noiseBuf;
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(safeFreq(freq), t);
    if (f.Q) f.Q.value = clamp(q, 0.4, 8);
    const g = c.createGain();
    g.gain.setValueAtTime(safeGain(gain), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    ns.connect(f);
    f.connect(g);
    g.connect(bus);
    ns.start(t);
    ns.stop(t + d + 0.02);
    this._stats.voices++;
  },

  _kick(bus, t, gain = 0.52) {
    this._tone(bus, 145, t, 0.16, 'sine', gain, { slideTo: 42 });
  },

  _snare(bus, t, gain = 0.24, bright = 1750) {
    this._noise(bus, t, 0.11, bright, 'bandpass', gain, 1.0);
    this._tone(bus, 195, t, 0.065, 'triangle', gain * 0.42, { slideTo: 110 });
  },

  _hat(bus, t, gain = 0.075, dur = 0.038) {
    this._noise(bus, t, dur, 7200, 'highpass', gain, 0.9);
  },

  _scheduleStep(st, tr, step, t, dur, bus) {
    const g = GENRE_ENGINES[st.genre] || GENRE_ENGINES.synthwave;
    const bar = (step >> 4) & 3;
    const s = step & 15;
    const ts = g.swing && (s & 1) === 1 ? t + g.swing : t;
    const ch = tr.prog[bar];

    // 1. Drums
    if (g.kick.includes(s)) this._kick(bus, ts, st.genre === 'ambient' ? 0 : 0.48);
    if (g.snare.includes(s)) {
      if (g.rimOnly) this._tone(bus, 820, ts, 0.035, 'triangle', 0.1, { slideTo: 460 });
      else this._snare(bus, ts, st.genre === 'country' || st.genre === 'lofi' ? 0.14 : 0.22, st.genre === 'techno' || st.genre === 'dnb' ? 2250 : 1680);
    }
    if (g.hatStep > 0 && (s % g.hatStep === g.hatOff)) {
      this._hat(bus, ts, (s & 1) === 1 ? 0.065 : 0.045, (g.hatRoll && s >= 13) ? 0.025 : 0.038);
    }
    if (g.clave && g.clave.includes(s)) {
      this._tone(bus, 1480, ts, 0.03, 'triangle', 0.075, { slideTo: 1100 });
    }

    // 2. Bassline
    if (g.boomChick) {
      if (s === 0 || s === 8) this._tone(bus, midiHz(s === 0 ? ch.bass : ch.fifth), ts, dur * 3.0, g.bassWave, 0.26, { lp: g.bassLp });
    } else if (g.walking) {
      if (s % 4 === 0) {
        const walk = [0, 3, 5, 7][s >> 2] || 0;
        this._tone(bus, midiHz(ch.bass + walk), ts, dur * 3.3, g.bassWave, 0.24, { lp: g.bassLp });
      }
    } else if (g.shuffleBass) {
      if (s === 0 || s === 3 || s === 8 || s === 11) {
        this._tone(bus, midiHz(ch.bass + (s >= 8 ? 7 : 0)), ts, dur * 1.9, g.bassWave, 0.24, { lp: g.bassLp });
      }
    } else if (g.tumbao) {
      if (s === 6 || s === 12) this._tone(bus, midiHz(ch.bass + (s === 12 ? 7 : 0)), ts, dur * 2.2, g.bassWave, 0.26, { lp: g.bassLp });
    } else if (g.octaveBass) {
      if ((s & 1) === 0) this._tone(bus, midiHz(ch.bass + ((s & 2) ? 12 : 0)), ts, dur * 1.35, g.bassWave, 0.2, { lp: g.bassLp, lpEnd: 240 });
    } else if (g.bassRate === 2) {
      if ((s & 1) === 0) this._tone(bus, midiHz(ch.bass + (s === 6 || s === 14 ? 12 : 0)), ts, dur * 1.5, g.bassWave, 0.19, { lp: g.bassLp, lpEnd: 220 });
    } else if (g.bassPattern && g.bassPattern.includes(s)) {
      const oct = g.acid && (s === 2 || s === 10) ? 12 : 0;
      const lpPeak = g.acid ? 1450 : g.bassLp;
      this._tone(bus, midiHz(ch.bass + oct), ts, dur * 1.25, g.bassWave, g.acid ? 0.16 : 0.22, { lp: lpPeak, lpEnd: 220, q: g.acid ? 4.5 : 1.0 });
    }

    // 3. Chords / Pads / Skank / Power Chords
    if (g.pad && s === 0) {
      ch.chord.forEach(m => this._tone(bus, midiHz(m), ts, dur * (g.slowPad ? 15 : 12), 'sine', g.shimmer ? 0.068 : 0.048, { atk: 0.09 }));
    }
    if (g.skank && (s === 2 || s === 6 || s === 10 || s === 14)) {
      ch.chord.forEach(m => this._tone(bus, midiHz(m + 12), ts, dur * 0.85, 'triangle', 0.072, { bp: 1180, q: 1.5 }));
    }
    if (g.stab && g.stab.includes(s)) {
      ch.chord.forEach(m => this._tone(bus, midiHz(m), ts, dur * 1.1, 'triangle', 0.055));
    }
    if (g.strum && (s === 4 || s === 12)) {
      ch.chord.forEach((m, i) => this._tone(bus, midiHz(m), ts + i * 0.012, dur * 2.0, 'triangle', 0.065, { bp: 1400, q: 0.9 }));
    }
    if (g.strumSteps && g.strumSteps.includes(s)) {
      ch.chord.forEach((m, i) => this._tone(bus, midiHz(m), ts + i * 0.01, dur * 1.7, 'triangle', 0.055));
    }
    if (g.powerChord && (s === 0 || s === 4 || s === 8 || s === 12)) {
      this._tone(bus, midiHz(ch.bass + 12), ts, dur * 2.4, 'sawtooth', 0.085, { lp: 1350 });
      this._tone(bus, midiHz(ch.fifth + 12), ts, dur * 2.4, 'sawtooth', 0.065, { lp: 1350 });
    }

    // 4. Melody / Arpeggio
    if (g.arp) {
      const aNote = ch.chord[tr.arp[s] % ch.chord.length] + (s >= 12 ? 12 : 0);
      this._tone(bus, midiHz(aNote), ts, dur * 1.25, g.leadWave, st.genre === 'chiptune' ? 0.085 : 0.1, { lp: g.leadLp });
    } else if (tr.mel[s] >= 0) {
      const scIdx = tr.mel[s] % tr.scale.length;
      const baseHz = midiHz(ch.chord[0] + tr.scale[scIdx] + (g.shimmer ? 12 : 0));
      if (g.twang) {
        this._tone(bus, baseHz * 0.96, ts, dur * 1.5, g.leadWave, 0.072, { lp: g.leadLp, slideTo: baseHz });
      } else {
        this._tone(bus, baseHz, ts, dur * (g.shimmer ? 3.2 : 1.55), g.leadWave, g.shimmer ? 0.08 : 0.095, { lp: g.leadLp });
      }
    }
  }
};
