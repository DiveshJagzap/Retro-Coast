const DEFAULTS = {
  v: 1,
  cash: 0,
  q: 'HIGH',
  pixelMode: 0,        // 0 = sharp native DPR, 1 = retro pixel mode (px: 2 max)
  x: 6,
  z: -12.5,
  yaw: 0,
  hp: 100,
  tod: 15.27,          // in-game clock hour (0-24)
  savedAt: 0,          // epoch ms of last save on device
  weapon: 'fists',
  ammo: { pistol: 48, smg: 90, shotgun: 18 },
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
    try {
      localStorage.setItem(this.k, JSON.stringify(this.d));
      this.has = true;
    } catch (e) {}
  },
  exportData() {
    return JSON.stringify({ ...this.d, v: 1 }, null, 2);
  },
  importData(rawText) {
    try {
      const j = typeof rawText === 'string' ? JSON.parse(rawText) : rawText;
      if (!j || j.v !== 1 || !Number.isFinite(+j.x) || !Number.isFinite(+j.z)) return false;
      this.d = {
        ...DEFAULTS,
        ...j,
        v: 1,
        cash: Math.max(0, Math.round(+j.cash || 0)),
        x: +j.x,
        z: +j.z,
        yaw: Number.isFinite(+j.yaw) ? +j.yaw : 0,
        hp: Math.max(1, Math.min(100, Math.round(Number.isFinite(+j.hp) ? +j.hp : 100))),
        tod: Number.isFinite(+j.tod) ? ((+j.tod % 24) + 24) % 24 : DEFAULTS.tod,
        savedAt: Number.isFinite(+j.savedAt) ? +j.savedAt : Date.now(),
        weapon: typeof j.weapon === 'string' ? j.weapon : 'fists',
        ammo: j.ammo && typeof j.ammo === 'object' ? { ...DEFAULTS.ammo, ...j.ammo } : { ...DEFAULTS.ammo }
      };
      this.store();
      return true;
    } catch (e) {
      return false;
    }
  },
  summary() {
    if (!this.has) return 'NO DEVICE SAVE YET';
    const parts = [`$${this.d.cash || 0}`];
    if (this.d.savedAt > 0) {
      try {
        const dt = new Date(this.d.savedAt);
        const hh = String(dt.getHours()).padStart(2, '0');
        const mm = String(dt.getMinutes()).padStart(2, '0');
        parts.push(`SAVED ${hh}:${mm}`);
      } catch (e) {}
    }
    return `ON DEVICE • ${parts.join(' • ')}`;
  },
  reset() {
    try { localStorage.removeItem(this.k); } catch (e) {}
    this.has = false;
    this.d.cash = 0;
    this.d.x = 6;
    this.d.z = -12.5;
    this.d.yaw = 0;
    this.d.hp = 100;
    this.d.tod = 15.27;
    this.d.savedAt = 0;
    this.d.weapon = 'fists';
    this.d.ammo = { ...DEFAULTS.ammo };
  }
};

Save.load();
