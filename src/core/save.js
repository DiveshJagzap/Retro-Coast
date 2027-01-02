const DEFAULTS = {
  v: 1,
  cash: 50,
  q: 'HIGH',
  pixelMode: 0,        // 0 = sharp native DPR, 1 = retro pixel mode (px: 2 max)
  x: 6,
  z: -12.5,
  yaw: 0,
  hp: 180,
  armor: 0,
  tod: 15.27,          // in-game clock hour (0-24)
  savedAt: 0,          // epoch ms of last save on device
  weapon: 'fists',
  owned: ['fists'],
  mag: { pistol: 12, smg: 30, revolver: 6, shotgun: 6, rifle: 20 },
  ammo: { pistol: 36, smg: 90, revolver: 18, shotgun: 18, rifle: 60 },
  fov: 100,
  vm: 0.8,
  vs: 0.8,
  va: 0.5,
  vr: 0.72,
  radio: 1,            // 0=OFF, 1=Sunset FM, 2=Key Vibes, 3=Heat Wave, 4=Lento Country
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
  touchMode: 'auto',   // 'auto' | 'always' | 'off'
  doneMissions: []     // completed mission IDs (Stage 26)
};

function migrateSave(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const v = Number.isFinite(+raw.v) ? +raw.v : 1;
  if (v < 1) return null;
  const num = (val, fb) => (Number.isFinite(+val) ? +val : fb);
  const doneMissions = Array.isArray(raw.doneMissions)
    ? [...new Set(raw.doneMissions.filter(id => typeof id === 'string' && id.length > 0))]
    : [];
  const owned = Array.isArray(raw.owned) && raw.owned.length
    ? [...new Set(['fists', ...raw.owned.filter(x => typeof x === 'string')])]
    : ['fists'];
  return {
    ...DEFAULTS,
    ...raw,
    v: 1,
    cash: Math.max(0, Math.round(num(raw.cash, DEFAULTS.cash))),
    x: num(raw.x, DEFAULTS.x),
    z: num(raw.z, DEFAULTS.z),
    yaw: num(raw.yaw, 0),
    hp: Math.max(1, Math.min(180, Math.round(num(raw.hp, DEFAULTS.hp)))),
    armor: Math.max(0, Math.min(100, Math.round(num(raw.armor, 0)))),
    tod: ((num(raw.tod, DEFAULTS.tod) % 24) + 24) % 24,
    savedAt: Math.max(0, num(raw.savedAt, 0)),
    fov: Math.max(70, Math.min(130, num(raw.fov, DEFAULTS.fov))),
    uiScale: Math.max(0.75, Math.min(1.25, num(raw.uiScale, DEFAULTS.uiScale))),
    ctrlOpacity: Math.max(0.45, Math.min(1, num(raw.ctrlOpacity, DEFAULTS.ctrlOpacity))),
    deadzone: Math.max(0.05, Math.min(0.35, num(raw.deadzone, DEFAULTS.deadzone))),
    vm: Math.max(0, Math.min(1, num(raw.vm, DEFAULTS.vm))),
    vs: Math.max(0, Math.min(1, num(raw.vs, DEFAULTS.vs))),
    va: Math.max(0, Math.min(1, num(raw.va, DEFAULTS.va))),
    vr: Math.max(0, Math.min(1, num(raw.vr, DEFAULTS.vr))),
    radio: Math.max(0, Math.min(20, Math.round(num(raw.radio, DEFAULTS.radio)))),
    moveMode: raw.moveMode === 'dpad' ? 'dpad' : 'stick',
    driveMode: raw.driveMode === 'arrows' ? 'arrows' : 'stick',
    touchMode: ['auto', 'always', 'off'].includes(raw.touchMode) ? raw.touchMode : 'auto',
    weapon: typeof raw.weapon === 'string' && raw.weapon ? raw.weapon : 'fists',
    owned,
    doneMissions,
    mag: raw.mag && typeof raw.mag === 'object' ? { ...DEFAULTS.mag, ...raw.mag } : { ...DEFAULTS.mag },
    ammo: raw.ammo && typeof raw.ammo === 'object' ? { ...DEFAULTS.ammo, ...raw.ammo } : { ...DEFAULTS.ammo }
  };
}

export const Save = {
  k: 'rcKL1',
  has: false,
  d: { ...DEFAULTS, doneMissions: [], owned: ['fists'], mag: { ...DEFAULTS.mag }, ammo: { ...DEFAULTS.ammo } },
  migrate: migrateSave,
  load() {
    try {
      const j = JSON.parse(localStorage.getItem(this.k));
      const clean = migrateSave(j);
      if (clean) {
        this.d = clean;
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
      if (!j || !Number.isFinite(+j.x) || !Number.isFinite(+j.z)) return false;
      const clean = migrateSave(j);
      if (!clean) return false;
      clean.savedAt = clean.savedAt || Date.now();
      this.d = clean;
      this.store();
      return true;
    } catch (e) {
      return false;
    }
  },
  summary() {
    if (!this.has) return 'NO DEVICE SAVE YET';
    const parts = [`$${this.d.cash || 0}`];
    const dm = Array.isArray(this.d.doneMissions) ? this.d.doneMissions.length : 0;
    if (dm > 0) parts.push(`${dm} MISSION${dm === 1 ? '' : 'S'}`);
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
    this.d.cash = 50;
    this.d.x = 6;
    this.d.z = -12.5;
    this.d.yaw = 0;
    this.d.hp = 180;
    this.d.armor = 0;
    this.d.tod = 15.27;
    this.d.savedAt = 0;
    this.d.weapon = 'fists';
    this.d.owned = ['fists'];
    this.d.doneMissions = [];
    this.d.mag = { ...DEFAULTS.mag };
    this.d.ammo = { ...DEFAULTS.ammo };
    this.d.radio = 1;
  }
};

Save.load();
