const DEFAULTS = {
  v: 1,
  cash: 0,
  q: 'HIGH',
  pixelMode: 0,        // 0 = sharp native DPR, 1 = retro pixel mode (px: 2 max)
  x: 6,
  z: -12.5,
  fov: 100,
  vm: 0.8,
  vs: 0.8,
  va: 0.5,
  mute: 0,
  cs: 1,
  auto: 1,
  uiScale: 1,
  ctrlOpacity: 1,
  deadzone: 0.15,
  moveMode: 'stick',   // 'stick' | 'dpad'
  driveMode: 'stick',  // 'stick' | 'arrows'
  swapSides: 0,
  haptics: 1,
  showFps: 0,
  showMm: 1,
  showHints: 1,
  aimLine: 1,
  touchMode: 'auto'    // 'auto' | 'always' | 'off'
};

export const Save = {
  k: 'rcKL1',
  has: false,
  d: { ...DEFAULTS },
  load() {
    try {
      const j = JSON.parse(localStorage.getItem(this.k));
      if (j && j.v === 1) {
        this.d = { ...DEFAULTS, ...j, v: 1 };
        this.has = true;
      }
    } catch (e) {}
    return this.has;
  },
  store() {
    try { localStorage.setItem(this.k, JSON.stringify(this.d)); } catch (e) {}
  },
  reset() {
    try { localStorage.removeItem(this.k); } catch (e) {}
    this.has = false;
    this.d.cash = 0;
    this.d.x = 6;
    this.d.z = -12.5;
  }
};

Save.load();
