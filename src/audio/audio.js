import { Save } from '../core/save.js';

// Stage 30: Full Procedural Web Audio SFX Engine
// - Zero external MP3s; crisp multi-bus Web Audio synthesis (master -> sfx / engine / amb)
// - Cooldown-throttled bursts + optional master DynamicsCompressor limiter prevent clipping
// - Finite parameter guards & first-tap mobile AudioContext unlock

const fin = (v, fb = 0) => (Number.isFinite(v) ? v : fb);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, fin(v, lo)));
const safeFreq = (v) => clamp(v, 20, 18000);
const safeGain = (v) => clamp(v, 0.0001, 1);

export const Aud = {
  c: null,
  master: null,
  limiter: null,
  sfxBus: null,
  engineBus: null,
  ambBus: null,
  ag: null,
  o: null,
  o2: null,
  f: null,
  g: null,
  g2: null,
  nb: null,
  _lfo: null,
  _cd: { screech: -1, bump: -1, step: -1, ui: -1, siren: -1, horn: -1, aiHorn: -1 },

  init() {
    if (this.c) return true;
    const Ctx = (typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext))
      || (typeof globalThis !== 'undefined' && (globalThis.AudioContext || globalThis.webkitAudioContext));
    if (!Ctx) return false;
    try {
      const c = new Ctx();
      this.c = c;
      this.limiter = null;
      this._cd = { screech: -1, bump: -1, step: -1, ui: -1, siren: -1, horn: -1, aiHorn: -1 };

      // Gain bus hierarchy: sfxBus / engineBus / ambBus -> master -> (optional limiter) -> destination
      const master = c.createGain();
      const sfxBus = c.createGain();
      const engineBus = c.createGain();
      const ambBus = c.createGain();

      let outNode = c.destination;
      if (typeof c.createDynamicsCompressor === 'function') {
        try {
          const comp = c.createDynamicsCompressor();
          if (comp.threshold && typeof comp.threshold.value === 'number') comp.threshold.value = -14;
          if (comp.knee && typeof comp.knee.value === 'number') comp.knee.value = 12;
          if (comp.ratio && typeof comp.ratio.value === 'number') comp.ratio.value = 6;
          if (comp.attack && typeof comp.attack.value === 'number') comp.attack.value = 0.004;
          if (comp.release && typeof comp.release.value === 'number') comp.release.value = 0.15;
          comp.connect(c.destination);
          this.limiter = comp;
          outNode = comp;
        } catch (e) {
          this.limiter = null;
        }
      }

      master.connect(outNode);
      sfxBus.connect(master);
      engineBus.connect(master);
      ambBus.connect(master);

      this.master = master;
      this.sfxBus = sfxBus;
      this.engineBus = engineBus;
      this.ambBus = ambBus;
      this.ag = ambBus;

      // Dual-oscillator + filtered engine/rotor voice on engineBus
      const o = c.createOscillator();
      o.type = 'sawtooth';
      const o2 = c.createOscillator();
      o2.type = 'triangle';
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 400;
      const g = c.createGain();
      g.gain.value = 0;
      const g2 = c.createGain();
      g2.gain.value = 0;
      o.connect(f);
      o2.connect(g2);
      g2.connect(f);
      f.connect(g);
      g.connect(engineBus);
      o.start();
      o2.start();
      this.o = o;
      this.o2 = o2;
      this.f = f;
      this.g = g;
      this.g2 = g2;

      // Continuous coastal surf & wind noise loop modulated gently by slow wave LFO
      const len = Math.max(1, Math.floor((c.sampleRate || 44100) * 2));
      const b = c.createBuffer(1, len, c.sampleRate || 44100);
      const dd = b.getChannelData(0);
      let prev = 0;
      for (let i = 0; i < dd.length; i++) {
        // Warm brown/pinkish noise so surf sounds natural without harsh hiss
        prev = prev * 0.86 + (Math.random() * 2 - 1) * 0.24;
        dd[i] = clamp(prev * 2.1, -1, 1);
      }
      const n = c.createBufferSource();
      n.buffer = b;
      n.loop = true;
      const nf = c.createBiquadFilter();
      nf.type = 'lowpass';
      nf.frequency.value = 340;
      n.connect(nf);
      nf.connect(ambBus);
      n.start();

      // Gentle 0.14 Hz ocean wave breathing LFO
      try {
        const lfo = c.createOscillator();
        const lfoG = c.createGain();
        lfo.type = 'sine';
        lfo.frequency.value = 0.14;
        lfoG.gain.value = 120;
        lfo.connect(lfoG);
        lfoG.connect(nf.frequency);
        lfo.start();
        this._lfo = lfo;
      } catch (e) {}

      this.syncVolumes();
      return true;
    } catch (e) {
      this.c = null;
      this.master = this.sfxBus = this.engineBus = this.ambBus = this.ag = null;
      return false;
    }
  },

  unlock() {
    if (!this.c) {
      if (!this.init()) return false;
    }
    this.resume();
    return Boolean(this.c && this.c.state === 'running');
  },

  syncVolumes() {
    if (!this.c) return;
    const t = fin(this.c.currentTime, 0);
    const mute = Boolean(Save.d.mute);
    const vm = clamp(Save.d.vm, 0, 1);
    const vs = clamp(Save.d.vs, 0, 1);
    const va = clamp(Save.d.va, 0, 1);
    const mVal = mute ? 0 : vm;
    const sVal = vs;
    const eVal = vs * 0.85;
    const aVal = va * 0.34;
    if (this.master && this.master.gain) {
      if (typeof this.master.gain.setTargetAtTime === 'function') this.master.gain.setTargetAtTime(mVal, t, 0.02);
      else this.master.gain.value = mVal;
    }
    if (this.sfxBus && this.sfxBus.gain) {
      if (typeof this.sfxBus.gain.setTargetAtTime === 'function') this.sfxBus.gain.setTargetAtTime(sVal, t, 0.02);
      else this.sfxBus.gain.value = sVal;
    }
    if (this.engineBus && this.engineBus.gain) {
      if (typeof this.engineBus.gain.setTargetAtTime === 'function') this.engineBus.gain.setTargetAtTime(eVal, t, 0.02);
      else this.engineBus.gain.value = eVal;
    }
    if (this.ambBus && this.ambBus.gain) {
      if (typeof this.ambBus.gain.setTargetAtTime === 'function') this.ambBus.gain.setTargetAtTime(aVal, t, 0.03);
      else this.ambBus.gain.value = aVal;
    }
  },

  amb() {
    this.syncVolumes();
  },

  vol() {
    return Save.d.mute ? 0 : clamp(Save.d.vm, 0, 1) * clamp(Save.d.vs, 0, 1);
  },

  _sfxTarget() {
    return this.sfxBus || (this.c && this.c.destination) || null;
  },

  _sfxReady() {
    if (!this.c) return false;
    if (!Number.isFinite(this.c.currentTime)) return false;
    return this.vol() > 0.002;
  },

  _canPlay(key, minGap) {
    if (!this.c || !Number.isFinite(this.c.currentTime)) return false;
    const t = this.c.currentTime;
    const last = fin(this._cd[key], -999);
    if (t - last < minGap) return false;
    this._cd[key] = t;
    return true;
  },

  _noiseBuf() {
    if (!this.c) return null;
    if (!this.nb) {
      const c = this.c;
      const sr = c.sampleRate || 44100;
      const buf = c.createBuffer(1, Math.max(1, Math.floor(sr * 0.85)), sr);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 1.35);
      }
      this.nb = buf;
    }
    return this.nb;
  },

  _burst(dur, freq, q, gain, type = 'bandpass', outNode = null) {
    const gn = fin(gain, 0);
    const fr = safeFreq(freq);
    const dr = Math.max(0.015, fin(dur, 0.08));
    if (!this.c || gn <= 0.002) return;
    const c = this.c;
    const t = c.currentTime;
    if (!Number.isFinite(t)) return;
    const dest = outNode || this._sfxTarget();
    if (!dest) return;
    const ns = c.createBufferSource();
    ns.buffer = this._noiseBuf();
    const f = c.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(fr, t);
    if (f.Q) f.Q.value = clamp(q, 0.2, 18);
    const g = c.createGain();
    g.gain.setValueAtTime(safeGain(gn), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dr);
    ns.connect(f);
    f.connect(g);
    g.connect(dest);
    ns.start(t);
    ns.stop(t + dr + 0.02);
  },

  // Continuous engine hum & aircraft rotor/propeller voice routed through engineBus
  engine(on, sp = 0, kind = 'car') {
    if (!this.c || !this.o || !this.f || !this.g) return;
    const t = this.c.currentTime;
    if (!Number.isFinite(t)) return;
    const s = clamp(sp, 0, 120);
    const active = Boolean(on) && this.vol() > 0.002;
    let freq1 = 40 + s * 6;
    let freq2 = 80 + s * 6;
    let cutoff = 300 + s * 30;
    let gain1 = active ? 0.11 : 0;
    let gain2 = active ? 0.28 : 0;

    if (kind === 'heli') {
      freq1 = 114 + s * 3.2;
      freq2 = 22 + s * 0.65;
      cutoff = 420 + s * 22;
      gain1 = active ? 0.13 : 0;
      gain2 = active ? 0.85 : 0;
    } else if (kind === 'plane') {
      freq1 = 68 + s * 4.2;
      freq2 = 34 + s * 2.1;
      cutoff = 380 + s * 26;
      gain1 = active ? 0.13 : 0;
      gain2 = active ? 0.55 : 0;
    } else if (kind === 'boat') {
      freq1 = 46 + s * 5.0;
      freq2 = 28 + s * 2.5;
      cutoff = 320 + s * 24;
      gain1 = active ? 0.12 : 0;
      gain2 = active ? 0.45 : 0;
    } else if (kind === 'bike') {
      freq1 = 64 + s * 8.2;
      freq2 = 128 + s * 10.5;
      cutoff = 460 + s * 36;
      gain1 = active ? 0.095 : 0;
      gain2 = active ? 0.35 : 0;
    }

    this.o.frequency.setTargetAtTime(safeFreq(freq1), t, 0.08);
    if (this.o2) this.o2.frequency.setTargetAtTime(safeFreq(freq2), t, 0.08);
    this.f.frequency.setTargetAtTime(safeFreq(cutoff), t, 0.1);
    this.g.gain.setTargetAtTime(gain1, t, 0.09);
    if (this.g2) this.g2.gain.setTargetAtTime(gain2, t, 0.09);
  },

  // Tire screech on DRIFT / hard handbrake turns (cooldown-throttled)
  screech(intensity = 0.65) {
    if (!this._sfxReady() || !this._canPlay('screech', 0.13)) return;
    const inten = clamp(intensity, 0.1, 1);
    const c = this.c;
    const t = c.currentTime;
    const dest = this._sfxTarget();
    const o = c.createOscillator();
    const f = c.createBiquadFilter();
    const g = c.createGain();
    o.type = 'triangle';
    const baseF = 1160 + inten * 320 + (Math.random() - 0.5) * 90;
    o.frequency.setValueAtTime(safeFreq(baseF), t);
    o.frequency.linearRampToValueAtTime(safeFreq(baseF * 0.92), t + 0.13);
    f.type = 'bandpass';
    f.frequency.setValueAtTime(safeFreq(1450 + inten * 380), t);
    if (f.Q) f.Q.value = 3.6;
    g.gain.setValueAtTime(safeGain(0.06 + inten * 0.09), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    o.connect(f);
    f.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + 0.15);
    this._burst(0.13, 2100 + inten * 600, 2.4, 0.05 + inten * 0.08, 'bandpass', dest);
  },

  // Metallic crash thud + hull crunch (cooldown-throttled so wall scraping never clips)
  bump(s) {
    if (!this._sfxReady()) return;
    const sp = Math.max(0, fin(s, 0));
    if (sp <= 0 || !this._canPlay('bump', 0.11)) return;
    const c = this.c;
    const t = c.currentTime;
    const dest = this._sfxTarget();
    const inten = clamp(sp / 20, 0.18, 1);

    // Sub thud
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(safeFreq(128 + inten * 26), t);
    o.frequency.exponentialRampToValueAtTime(36, t + 0.19);
    g.gain.setValueAtTime(safeGain(0.14 + inten * 0.22), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.21);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + 0.23);

    // Metallic panel crunch burst
    this._burst(0.16, 880 + inten * 740, 1.3, 0.12 + inten * 0.24, 'bandpass', dest);
  },

  // Surface-aware footsteps ('asphalt' | 'wood' | 'sand' | 'grass')
  footstep(surface = 'asphalt', running = false) {
    if (!this._sfxReady() || !this._canPlay('step', 0.14)) return;
    const c = this.c;
    const t = c.currentTime;
    const dest = this._sfxTarget();
    const sc = running ? 1.25 : 0.92;

    if (surface === 'wood') {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(165 + Math.random() * 20, t);
      o.frequency.exponentialRampToValueAtTime(76, t + 0.065);
      g.gain.setValueAtTime(safeGain(0.12 * sc), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      o.connect(g);
      g.connect(dest);
      o.start(t);
      o.stop(t + 0.085);
      this._burst(0.055, 620, 1.8, 0.075 * sc, 'bandpass', dest);
      return;
    }

    if (surface === 'sand') {
      this._burst(0.095, 1350 + Math.random() * 180, 0.9, 0.09 * sc, 'bandpass', dest);
      return;
    }

    if (surface === 'grass') {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(115, t);
      o.frequency.exponentialRampToValueAtTime(52, t + 0.045);
      g.gain.setValueAtTime(safeGain(0.055 * sc), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      o.connect(g);
      g.connect(dest);
      o.start(t);
      o.stop(t + 0.06);
      this._burst(0.08, 2400 + Math.random() * 350, 0.85, 0.075 * sc, 'bandpass', dest);
      return;
    }

    // Asphalt default: crisp tap
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(205 + Math.random() * 22, t);
    o.frequency.exponentialRampToValueAtTime(72, t + 0.042);
    g.gain.setValueAtTime(safeGain(0.095 * sc), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.048);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + 0.055);
    this._burst(0.038, 1850, 1.4, 0.065 * sc, 'highpass', dest);
  },

  // Distant Doppler-style cruiser siren based on distance (0..105 m) & radial approach speed (m/s)
  sirenDoppler(dist = 20, approachSpeed = 0, hi = true) {
    if (!this._sfxReady()) return;
    const d = Math.max(0, fin(dist, 20));
    if (d > 105) return;
    if (!this._canPlay('siren', 0.22)) return;

    const c = this.c;
    const t = c.currentTime;
    const dest = this._sfxTarget();
    const att = Math.max(0, 1 - d / 105);
    const v = clamp(0.015 + 0.145 * att * att, 0.003, 0.16);
    const cSound = 340;
    const rel = clamp(approachSpeed, -55, 55);
    const doppler = clamp(cSound / Math.max(120, cSound - rel), 0.78, 1.28);

    const f0 = (hi ? 660 : 520) * doppler;
    const f1 = (hi ? 905 : 645) * doppler;

    const o = c.createOscillator();
    const lp = c.createBiquadFilter();
    const g = c.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(safeFreq(f0), t);
    o.frequency.linearRampToValueAtTime(safeFreq(f1), t + 0.22);

    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(safeFreq(620 + 2800 * att), t);

    g.gain.setValueAtTime(safeGain(v), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.27);
    o.connect(lp);
    lp.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + 0.29);
  },

  sirenChirp(hi = true) {
    this.sirenDoppler(18, 0, hi);
  },

  // Distinct Web Audio vehicle horn synthesis by class with distance attenuation & anti-spam cooldowns
  horn(kind = 'sedan', dist = 0, isPlayer = false) {
    if (!this._sfxReady()) return false;
    const d = Math.max(0, fin(dist, 0));
    if (d > 68) return false;
    const key = isPlayer ? 'horn' : 'aiHorn';
    if (!this._canPlay(key, isPlayer ? 0.24 : 0.36)) return false;

    const c = this.c;
    const t = c.currentTime;
    const dest = this._sfxTarget();
    const att = Math.max(0, 1 - d / 68);
    const scale = clamp(0.28 + 0.72 * att * att, 0.08, 1.0) * (isPlayer ? 1.0 : 0.78);

    const playTone = (f0, f1, off, dur, type, gain, lpFreq = 2600) => {
      const o = c.createOscillator();
      const lp = c.createBiquadFilter();
      const g = c.createGain();
      const st = t + off;
      o.type = type;
      o.frequency.setValueAtTime(safeFreq(f0), st);
      if (f1 !== f0) o.frequency.linearRampToValueAtTime(safeFreq(f1), st + dur);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(safeFreq(lpFreq), st);
      g.gain.setValueAtTime(safeGain(gain * scale), st);
      g.gain.setValueAtTime(safeGain(gain * scale), st + Math.max(0.01, dur * 0.72));
      g.gain.exponentialRampToValueAtTime(0.001, st + dur);
      o.connect(lp);
      lp.connect(g);
      g.connect(dest);
      o.start(st);
      o.stop(st + dur + 0.02);
    };

    if (kind === 'police') {
      // Crisp double emergency siren chirp
      playTone(680, 1180, 0, 0.12, 'sawtooth', 0.18, 2800);
      playTone(740, 1240, 0.15, 0.14, 'sawtooth', 0.18, 2800);
    } else if (kind === 'airhorn') {
      // Heavy truck/bus/dump booming dual air horn
      playTone(138, 136, 0, 0.42, 'sawtooth', 0.24, 1500);
      playTone(174, 172, 0, 0.42, 'sawtooth', 0.21, 1600);
      playTone(207, 205, 0, 0.40, 'triangle', 0.12, 1400);
    } else if (kind === 'classic') {
      // Vintage coastal "awooga" dual-horn slide
      playTone(215, 420, 0, 0.16, 'sawtooth', 0.18, 2100);
      playTone(420, 290, 0.16, 0.18, 'sawtooth', 0.16, 1900);
      playTone(322, 540, 0.02, 0.14, 'triangle', 0.11, 2200);
    } else if (kind === 'truck') {
      // Deeper resonant pickup / SUV / van dual-tone honk
      playTone(293.66, 292, 0, 0.24, 'sawtooth', 0.19, 1850);
      playTone(369.99, 368, 0, 0.24, 'sawtooth', 0.16, 1950);
    } else if (kind === 'compact') {
      // Bright cheeky compact / bike beep
      playTone(540, 536, 0, 0.13, 'square', 0.13, 2400);
      playTone(680, 676, 0, 0.13, 'triangle', 0.11, 2400);
    } else if (kind === 'boat') {
      // Deep coastal boat foghorn
      playTone(104, 102, 0, 0.52, 'sawtooth', 0.22, 920);
      playTone(156, 154, 0, 0.50, 'triangle', 0.15, 1100);
    } else {
      // Standard sedan / sports dual-tone car horn
      playTone(392.0, 390, 0, 0.22, 'sawtooth', 0.17, 2200);
      playTone(493.88, 492, 0, 0.22, 'sawtooth', 0.15, 2200);
    }
    return true;
  },

  // Crisp retro UI click for menus, tabs, settings, and HUD buttons
  uiClick() {
    if (!this._sfxReady() || !this._canPlay('ui', 0.04)) return;
    const c = this.c;
    const t = c.currentTime;
    const dest = this._sfxTarget();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(880, t);
    o.frequency.exponentialRampToValueAtTime(1320, t + 0.024);
    g.gain.setValueAtTime(safeGain(0.095), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + 0.038);
  },

  // Bright cash register two-tone ding for purchases, cash pickups, and rent collection
  cash() {
    if (!this._sfxReady()) return;
    const c = this.c;
    const t = c.currentTime;
    const dest = this._sfxTarget();
    [
      { f: 987.77, off: 0, dur: 0.08, type: 'triangle', gain: 0.2 },
      { f: 1318.51, off: 0.06, dur: 0.22, type: 'triangle', gain: 0.22 },
      { f: 2637.02, off: 0.06, dur: 0.16, type: 'sine', gain: 0.09 }
    ].forEach(n => {
      const o = c.createOscillator();
      const g = c.createGain();
      const st = t + n.off;
      o.type = n.type;
      o.frequency.setValueAtTime(safeFreq(n.f), st);
      g.gain.setValueAtTime(safeGain(n.gain), st);
      g.gain.exponentialRampToValueAtTime(0.001, st + n.dur);
      o.connect(g);
      g.connect(dest);
      o.start(st);
      o.stop(st + n.dur + 0.02);
    });
  },

  explode(scale = 1) {
    if (!this._sfxReady()) return;
    const sc = clamp(scale, 0, 1.5);
    const v = clamp(0.62 * sc, 0.003, 0.75);
    if (v <= 0.003) return;
    const c = this.c;
    const t = c.currentTime;
    const dest = this._sfxTarget();

    const o = c.createOscillator();
    const og = c.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(118, t);
    o.frequency.exponentialRampToValueAtTime(24, t + 0.58);
    og.gain.setValueAtTime(safeGain(v), t);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.62);
    o.connect(og);
    og.connect(dest);
    o.start(t);
    o.stop(t + 0.65);

    const ns = c.createBufferSource();
    ns.buffer = this._noiseBuf();
    const nf = c.createBiquadFilter();
    nf.type = 'lowpass';
    nf.frequency.setValueAtTime(1100, t);
    nf.frequency.exponentialRampToValueAtTime(140, t + 0.72);
    const ng = c.createGain();
    ng.gain.setValueAtTime(safeGain(v * 0.9), t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.78);
    ns.connect(nf);
    nf.connect(ng);
    ng.connect(dest);
    ns.start(t);
    ns.stop(t + 0.82);
  },

  shot(scale = 1) {
    if (!this._sfxReady()) return;
    const sc = clamp(scale, 0, 1.5);
    const v = clamp(0.28 * sc, 0.003, 0.42);
    if (v <= 0.003) return;
    const c = this.c;
    const t = c.currentTime;
    const dest = this._sfxTarget();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(420, t);
    o.frequency.exponentialRampToValueAtTime(95, t + 0.09);
    g.gain.setValueAtTime(safeGain(v), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + 0.11);
  },

  weaponSfx(kind = 'pistol', scale = 1) {
    if (!this._sfxReady()) return;
    const sc = clamp(scale, 0.05, 1.5);
    const c = this.c;
    const t = c.currentTime;
    const dest = this._sfxTarget();

    if (kind === 'melee') {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(210, t);
      o.frequency.exponentialRampToValueAtTime(70, t + 0.09);
      g.gain.setValueAtTime(safeGain(0.18 * sc), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      o.connect(g);
      g.connect(dest);
      o.start(t);
      o.stop(t + 0.11);
      this._burst(0.06, 620, 1.2, 0.09 * sc, 'bandpass', dest);
      return;
    }
    if (kind === 'bat') {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(340, t);
      o.frequency.exponentialRampToValueAtTime(115, t + 0.12);
      g.gain.setValueAtTime(safeGain(0.24 * sc), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      o.connect(g);
      g.connect(dest);
      o.start(t);
      o.stop(t + 0.14);
      this._burst(0.085, 950, 2.2, 0.16 * sc, 'bandpass', dest);
      return;
    }
    if (kind === 'smg') {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(360 + Math.random() * 55, t);
      o.frequency.exponentialRampToValueAtTime(110, t + 0.055);
      g.gain.setValueAtTime(safeGain(0.2 * sc), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      o.connect(g);
      g.connect(dest);
      o.start(t);
      o.stop(t + 0.07);
      this._burst(0.055, 1900, 1.1, 0.18 * sc, 'highpass', dest);
      return;
    }
    if (kind === 'revolver') {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(280, t);
      o.frequency.exponentialRampToValueAtTime(52, t + 0.18);
      g.gain.setValueAtTime(safeGain(0.38 * sc), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      o.connect(g);
      g.connect(dest);
      o.start(t);
      o.stop(t + 0.21);
      this._burst(0.19, 1200, 0.8, 0.34 * sc, 'bandpass', dest);
      return;
    }
    if (kind === 'rifle') {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(520 + Math.random() * 30, t);
      o.frequency.exponentialRampToValueAtTime(75, t + 0.12);
      g.gain.setValueAtTime(safeGain(0.32 * sc), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      o.connect(g);
      g.connect(dest);
      o.start(t);
      o.stop(t + 0.15);
      this._burst(0.12, 2100, 0.9, 0.28 * sc, 'bandpass', dest);
      return;
    }
    if (kind === 'shotgun') {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(165, t);
      o.frequency.exponentialRampToValueAtTime(36, t + 0.24);
      g.gain.setValueAtTime(safeGain(0.44 * sc), t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      o.connect(g);
      g.connect(dest);
      o.start(t);
      o.stop(t + 0.28);
      this._burst(0.26, 950, 0.7, 0.42 * sc, 'lowpass', dest);
      return;
    }
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(480 + Math.random() * 40, t);
    o.frequency.exponentialRampToValueAtTime(92, t + 0.095);
    g.gain.setValueAtTime(safeGain(0.3 * sc), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + 0.12);
    this._burst(0.085, 1550, 1.0, 0.22 * sc, 'bandpass', dest);
  },

  reload(done = false) {
    if (!this._sfxReady()) return;
    const c = this.c;
    const t = c.currentTime;
    const dest = this._sfxTarget();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(done ? 640 : 420, t);
    o.frequency.setValueAtTime(done ? 980 : 300, t + 0.055);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + 0.12);
  },

  emptyClick() {
    if (!this._sfxReady()) return;
    const c = this.c;
    const t = c.currentTime;
    const dest = this._sfxTarget();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(1180, t);
    o.frequency.exponentialRampToValueAtTime(420, t + 0.028);
    g.gain.setValueAtTime(0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.032);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + 0.035);
  },

  hitMarker(heavy = false) {
    if (!this._sfxReady()) return;
    const c = this.c;
    const t = c.currentTime;
    const dest = this._sfxTarget();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = heavy ? 'triangle' : 'sine';
    o.frequency.setValueAtTime(heavy ? 1520 : 1180, t);
    o.frequency.exponentialRampToValueAtTime(heavy ? 640 : 780, t + 0.045);
    g.gain.setValueAtTime(heavy ? 0.24 : 0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + 0.06);
  },

  wantedChime(up = true) {
    if (!this._sfxReady()) return;
    const c = this.c;
    const t = c.currentTime;
    const dest = this._sfxTarget();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(up ? 520 : 420, t);
    o.frequency.setValueAtTime(up ? 760 : 280, t + 0.08);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + 0.21);
  },

  cardFlip() {
    if (!this._sfxReady()) return;
    const c = this.c;
    const t = c.currentTime;
    const dest = this._sfxTarget();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(680, t);
    o.frequency.exponentialRampToValueAtTime(1240, t + 0.045);
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + 0.06);
  },

  suspend() {
    if (!this.c) return;
    try {
      this.engine(false, 0);
      if (this.c.state === 'running' && this.c.suspend) this.c.suspend().catch(() => {});
    } catch (e) {}
  },

  resume() {
    if (!this.c) return;
    try {
      if (this.c.state === 'suspended' && this.c.resume) this.c.resume().catch(() => {});
      this.syncVolumes();
    } catch (e) {}
  },

  missionStart() {
    if (!this._sfxReady()) return;
    const c = this.c;
    const t = c.currentTime;
    const dest = this._sfxTarget();
    [392, 523.25, 659.25].forEach((fr, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      const st = t + i * 0.07;
      o.type = 'triangle';
      o.frequency.setValueAtTime(fr, st);
      g.gain.setValueAtTime(0.2, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.14);
      o.connect(g);
      g.connect(dest);
      o.start(st);
      o.stop(st + 0.16);
    });
  },

  missionPass() {
    if (!this._sfxReady()) return;
    const c = this.c;
    const t = c.currentTime;
    const dest = this._sfxTarget();
    [523.25, 659.25, 783.99, 1046.5].forEach((fr, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      const st = t + i * 0.085;
      o.type = 'square';
      o.frequency.setValueAtTime(fr, st);
      g.gain.setValueAtTime(0.17, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + (i === 3 ? 0.34 : 0.14));
      o.connect(g);
      g.connect(dest);
      o.start(st);
      o.stop(st + (i === 3 ? 0.36 : 0.16));
    });
  },

  missionFail() {
    if (!this._sfxReady()) return;
    const c = this.c;
    const t = c.currentTime;
    const dest = this._sfxTarget();
    [329.63, 293.66, 220].forEach((fr, i) => {
      const o = c.createOscillator();
      const g = c.createGain();
      const st = t + i * 0.12;
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(fr, st);
      g.gain.setValueAtTime(0.14, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.24);
      o.connect(g);
      g.connect(dest);
      o.start(st);
      o.stop(st + 0.26);
    });
  }
};
