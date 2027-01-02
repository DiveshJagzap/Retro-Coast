import * as THREE from 'three';
import { Aud } from '../audio/audio.js';
import { Save } from '../core/save.js';

// Remade Weapon System (Stages 23 + 24)
// - Full 7-card Key Lento deck: Fists, Bat, Pistol, SMG, Revolver, Shotgun, Rifle
// - Real magazines, reserve ammo, reload timing, dynamic bloom & projectile specs
// - Fixed 3D held weapon orientation aligned to forward (+Z) when right arm raises (-90° around X)
// - Backward-compatible with existing device saves

export const WEAPONS = [
  {
    id: 'fists',
    slot: 1,
    name: 'FISTS',
    suit: '♠',
    rank: 'A',
    tone: 'dark',
    note: 'MELEE COMBO',
    infinite: true,
    melee: true,
    auto: false,
    magSize: 0,
    reloadTime: 0,
    defaultAmmo: 0,
    maxAmmo: 0,
    damage: 24,
    vehDmg: 9,
    range: 2.35,
    rate: 0.30,
    spread: 0.85,
    bloom: 0,
    pellets: 1,
    speed: 0,
    knock: 4.0,
    shake: 0.12,
    shakeDur: 0.10,
    recoil: 0.24,
    noise: 0,
    sfx: 'melee',
    flashScale: 0,
    muzzleFwd: 0.85,
    tracerCol: 0xfff8d6,
    tracerW: 0.18,
    price: 0,
    ammoPrice: 0,
    ammoPack: 0,
    bars: { dmg: 3, rof: 7, rng: 2 }
  },
  {
    id: 'bat',
    slot: 2,
    name: 'BAT',
    suit: '♣',
    rank: 'Q',
    tone: 'dark',
    note: 'HEAVY WOOD',
    infinite: true,
    melee: true,
    auto: false,
    magSize: 0,
    reloadTime: 0,
    defaultAmmo: 0,
    maxAmmo: 0,
    damage: 46,
    vehDmg: 20,
    range: 2.85,
    rate: 0.48,
    spread: 1.25,
    bloom: 0,
    pellets: 1,
    speed: 0,
    knock: 7.2,
    shake: 0.24,
    shakeDur: 0.16,
    recoil: 0.36,
    noise: 0,
    sfx: 'bat',
    flashScale: 0,
    muzzleFwd: 1.05,
    tracerCol: 0xf9c74f,
    tracerW: 0.22,
    price: 45,
    ammoPrice: 0,
    ammoPack: 0,
    bars: { dmg: 6, rof: 4, rng: 3 }
  },
  {
    id: 'pistol',
    slot: 3,
    name: 'PISTOL',
    suit: '♦',
    rank: 'J',
    tone: 'red',
    note: '9MM SEMI',
    infinite: false,
    melee: false,
    auto: false,
    magSize: 12,
    reloadTime: 1.05,
    defaultAmmo: 36,
    maxAmmo: 240,
    damage: 34,
    vehDmg: 20,
    range: 28,
    rate: 0.24,
    spread: 0.035,
    bloom: 0.03,
    pellets: 1,
    speed: 54,
    knock: 4.2,
    shake: 0.18,
    shakeDur: 0.12,
    recoil: 0.26,
    noise: 28,
    sfx: 'pistol',
    flashScale: 1.25,
    muzzleFwd: 1.15,
    tracerCol: 0xfff3a8,
    tracerW: 0.24,
    price: 120,
    ammoPrice: 30,
    ammoPack: 24,
    bars: { dmg: 5, rof: 6, rng: 7 }
  },
  {
    id: 'smg',
    slot: 4,
    name: 'SMG',
    suit: '♥',
    rank: 'K',
    tone: 'red',
    note: 'FULL AUTO',
    infinite: false,
    melee: false,
    auto: true,
    magSize: 30,
    reloadTime: 1.35,
    defaultAmmo: 90,
    maxAmmo: 450,
    damage: 20,
    vehDmg: 12,
    range: 24,
    rate: 0.085,
    spread: 0.085,
    bloom: 0.09,
    pellets: 1,
    speed: 50,
    knock: 2.3,
    shake: 0.10,
    shakeDur: 0.08,
    recoil: 0.15,
    noise: 32,
    sfx: 'smg',
    flashScale: 1.1,
    muzzleFwd: 1.22,
    tracerCol: 0xffe066,
    tracerW: 0.21,
    price: 260,
    ammoPrice: 45,
    ammoPack: 60,
    bars: { dmg: 4, rof: 10, rng: 6 }
  },
  {
    id: 'revolver',
    slot: 5,
    name: 'REVOLVER',
    suit: '♠',
    rank: '10',
    tone: 'dark',
    note: 'MAGNUM .44',
    infinite: false,
    melee: false,
    auto: false,
    magSize: 6,
    reloadTime: 1.45,
    defaultAmmo: 18,
    maxAmmo: 120,
    damage: 68,
    vehDmg: 36,
    range: 30,
    rate: 0.52,
    spread: 0.02,
    bloom: 0.05,
    pellets: 1,
    speed: 62,
    knock: 7.5,
    shake: 0.34,
    shakeDur: 0.18,
    recoil: 0.42,
    noise: 38,
    sfx: 'revolver',
    flashScale: 1.75,
    muzzleFwd: 1.24,
    tracerCol: 0xffd166,
    tracerW: 0.32,
    price: 340,
    ammoPrice: 40,
    ammoPack: 18,
    bars: { dmg: 9, rof: 3, rng: 8 }
  },
  {
    id: 'shotgun',
    slot: 6,
    name: 'SHOTGUN',
    suit: '★',
    rank: '12G',
    tone: 'gold',
    note: 'BUCKSHOT',
    infinite: false,
    melee: false,
    auto: false,
    magSize: 6,
    reloadTime: 1.65,
    defaultAmmo: 18,
    maxAmmo: 96,
    damage: 17,
    vehDmg: 11,
    range: 16,
    rate: 0.68,
    spread: 0.34,
    bloom: 0.06,
    pellets: 7,
    speed: 44,
    knock: 8.2,
    shake: 0.44,
    shakeDur: 0.24,
    recoil: 0.52,
    noise: 44,
    sfx: 'shotgun',
    flashScale: 2.15,
    muzzleFwd: 1.38,
    tracerCol: 0xffb703,
    tracerW: 0.24,
    price: 420,
    ammoPrice: 50,
    ammoPack: 18,
    bars: { dmg: 10, rof: 2, rng: 4 }
  },
  {
    id: 'rifle',
    slot: 7,
    name: 'RIFLE',
    suit: '♥',
    rank: 'A',
    tone: 'red',
    note: 'TACTICAL AR',
    infinite: false,
    melee: false,
    auto: true,
    magSize: 20,
    reloadTime: 1.50,
    defaultAmmo: 60,
    maxAmmo: 280,
    damage: 38,
    vehDmg: 22,
    range: 36,
    rate: 0.16,
    spread: 0.018,
    bloom: 0.055,
    pellets: 1,
    speed: 70,
    knock: 4.8,
    shake: 0.20,
    shakeDur: 0.12,
    recoil: 0.22,
    noise: 40,
    sfx: 'rifle',
    flashScale: 1.5,
    muzzleFwd: 1.48,
    tracerCol: 0xfff8d6,
    tracerW: 0.27,
    price: 620,
    ammoPrice: 65,
    ammoPack: 40,
    bars: { dmg: 7, rof: 8, rng: 10 }
  }
];

const BY_ID = Object.fromEntries(WEAPONS.map(w => [w.id, w]));

// Shared crisp materials for held 3D weapon props
const MAT_INK = new THREE.MeshBasicMaterial({ color: 0x1b1024 });
const MAT_STEEL = new THREE.MeshBasicMaterial({ color: 0x4b5563 });
const MAT_CHROME = new THREE.MeshBasicMaterial({ color: 0xd8dee9 });
const MAT_DARK_METAL = new THREE.MeshBasicMaterial({ color: 0x262b36 });
const MAT_WOOD = new THREE.MeshBasicMaterial({ color: 0xc68b59 });
const MAT_WOOD_DARK = new THREE.MeshBasicMaterial({ color: 0x8f5630 });

// Note: P.g.userData.AR rotates to -PI/2 around X when raised forward.
// So inside AR local space, -Y points STRAIGHT FORWARD (+Z world), and -Z points UP (+Y world).
function buildPropGroup() {
  const root = new THREE.Group();
  root.position.set(0, -0.58, 0.02);

  const mk = (geo, mat, x, y, z, rx = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rx) m.rotation.x = rx;
    m.castShadow = false;
    m.receiveShadow = false;
    return m;
  };

  // Bat (pointing along -Y)
  const bat = new THREE.Group();
  bat.add(mk(new THREE.CylinderGeometry(0.032, 0.028, 0.26, 6), MAT_INK, 0, -0.08, -0.02));
  bat.add(mk(new THREE.CylinderGeometry(0.035, 0.058, 0.62, 7), MAT_WOOD, 0, -0.48, -0.02));
  bat.visible = false;

  // Pistol (barrel along -Y, grip toward +Z/down)
  const pistol = new THREE.Group();
  pistol.add(mk(new THREE.BoxGeometry(0.10, 0.34, 0.12), MAT_STEEL, 0, -0.16, -0.06));
  pistol.add(mk(new THREE.BoxGeometry(0.08, 0.12, 0.18), MAT_INK, 0, -0.02, 0.05));
  pistol.add(mk(new THREE.BoxGeometry(0.06, 0.06, 0.06), MAT_CHROME, 0, -0.34, -0.06));
  pistol.visible = false;

  // SMG
  const smg = new THREE.Group();
  smg.add(mk(new THREE.BoxGeometry(0.11, 0.42, 0.14), MAT_DARK_METAL, 0, -0.20, -0.07));
  smg.add(mk(new THREE.BoxGeometry(0.07, 0.08, 0.24), MAT_INK, 0, -0.26, 0.11));
  smg.add(mk(new THREE.BoxGeometry(0.08, 0.10, 0.18), MAT_INK, 0, -0.02, 0.05));
  smg.add(mk(new THREE.CylinderGeometry(0.026, 0.026, 0.18, 6), MAT_STEEL, 0, -0.48, -0.08));
  smg.visible = false;

  // Revolver (long chrome barrel + dark cylinder)
  const revolver = new THREE.Group();
  revolver.add(mk(new THREE.CylinderGeometry(0.06, 0.06, 0.13, 8), MAT_DARK_METAL, 0, -0.14, -0.06));
  revolver.add(mk(new THREE.BoxGeometry(0.08, 0.40, 0.09), MAT_CHROME, 0, -0.34, -0.08));
  revolver.add(mk(new THREE.BoxGeometry(0.08, 0.12, 0.20), MAT_WOOD_DARK, 0, -0.02, 0.05));
  revolver.visible = false;

  // Shotgun (long barrel + wooden pump & stock)
  const shotgun = new THREE.Group();
  shotgun.add(mk(new THREE.BoxGeometry(0.10, 0.34, 0.12), MAT_INK, 0, -0.14, -0.05));
  shotgun.add(mk(new THREE.CylinderGeometry(0.032, 0.032, 0.64, 6), MAT_STEEL, 0, -0.46, -0.09));
  shotgun.add(mk(new THREE.BoxGeometry(0.09, 0.26, 0.09), MAT_WOOD_DARK, 0, -0.38, -0.02));
  shotgun.add(mk(new THREE.BoxGeometry(0.09, 0.24, 0.12), MAT_WOOD_DARK, 0, 0.12, -0.01));
  shotgun.visible = false;

  // Tactical Rifle
  const rifle = new THREE.Group();
  rifle.add(mk(new THREE.BoxGeometry(0.10, 0.48, 0.14), MAT_DARK_METAL, 0, -0.22, -0.06));
  rifle.add(mk(new THREE.CylinderGeometry(0.024, 0.024, 0.44, 6), MAT_STEEL, 0, -0.62, -0.07));
  rifle.add(mk(new THREE.BoxGeometry(0.07, 0.09, 0.26), MAT_INK, 0, -0.26, 0.12));
  rifle.add(mk(new THREE.BoxGeometry(0.09, 0.24, 0.12), MAT_INK, 0, 0.12, -0.04));
  rifle.add(mk(new THREE.BoxGeometry(0.06, 0.18, 0.08), MAT_CHROME, 0, -0.22, -0.15));
  rifle.visible = false;

  root.add(bat, pistol, smg, revolver, shotgun, rifle);
  return { root, props: { bat, pistol, smg, revolver, shotgun, rifle } };
}

function defaultMagMap() {
  const m = {};
  for (const w of WEAPONS) {
    if (!w.infinite) m[w.id] = w.magSize;
  }
  return m;
}

function defaultAmmoMap() {
  const a = {};
  for (const w of WEAPONS) {
    if (!w.infinite) a[w.id] = w.defaultAmmo;
  }
  return a;
}

export const Weapons = {
  list: WEAPONS,
  index: 0, // Stage X1: Start unarmed (fists only) — earn cash & buy gear!
  deckOpen: false,
  owned: new Set(['fists']),
  ammo: defaultAmmoMap(),
  mag: defaultMagMap(),
  reloading: false,
  reloadT: 0,
  reloadDur: 1,
  handRig: null,
  _onChange: null,

  onChange(fn) {
    this._onChange = fn;
  },

  isOwned(id) {
    return id === 'fists' || this.owned.has(id);
  },

  unlock(id, equip = false) {
    const w = BY_ID[id];
    if (!w) return false;
    const isNew = !this.owned.has(id);
    this.owned.add(id);
    if (!w.infinite && isNew) {
      this.mag[id] = w.magSize;
      this.ammo[id] = Math.max(this.ammo[id] || 0, w.defaultAmmo);
    }
    this.writeToSave();
    Save.store();
    if (equip) this.select(id, false);
    else if (this._onChange) this._onChange(this.current(), false);
    return isNew;
  },

  current() {
    return WEAPONS[this.index] || WEAPONS[0];
  },

  getMag(id) {
    const w = BY_ID[id];
    if (!w) return 0;
    if (w.infinite) return Infinity;
    return Math.max(0, Math.round(this.mag[id] ?? w.magSize));
  },

  getReserve(id) {
    const w = BY_ID[id];
    if (!w) return 0;
    if (w.infinite) return Infinity;
    return Math.max(0, Math.round(this.ammo[id] ?? w.defaultAmmo));
  },

  getAmmo(id) {
    const w = BY_ID[id];
    if (!w) return 0;
    if (w.infinite) return Infinity;
    return this.getMag(id) + this.getReserve(id);
  },

  reloadPct() {
    if (!this.reloading || this.reloadDur <= 0) return 0;
    return Math.max(0, Math.min(1, 1 - this.reloadT / this.reloadDur));
  },

  syncFromSave() {
    const savedOwned = Array.isArray(Save.d.owned) ? Save.d.owned : ['fists'];
    this.owned = new Set(['fists', ...savedOwned.filter(id => Boolean(BY_ID[id]))]);
    const savedAmmo = Save.d.ammo && typeof Save.d.ammo === 'object' ? Save.d.ammo : {};
    const savedMag = Save.d.mag && typeof Save.d.mag === 'object' ? Save.d.mag : {};
    for (const w of WEAPONS) {
      if (!w.infinite) {
        const res = Number.isFinite(+savedAmmo[w.id]) ? +savedAmmo[w.id] : w.defaultAmmo;
        this.ammo[w.id] = Math.max(0, Math.min(w.maxAmmo, Math.round(res)));
        const mg = Number.isFinite(+savedMag[w.id]) ? +savedMag[w.id] : w.magSize;
        this.mag[w.id] = Math.max(0, Math.min(w.magSize, Math.round(mg)));
      }
    }
    const wantId = this.isOwned(Save.d.weapon) ? Save.d.weapon : 'fists';
    const idx = WEAPONS.findIndex(w => w.id === wantId);
    this.index = idx >= 0 ? idx : 0;
    this.reloading = false;
    this.reloadT = 0;
    this.syncProp();
    if (this._onChange) this._onChange(this.current(), false);
  },

  writeToSave() {
    Save.d.weapon = this.current().id;
    Save.d.owned = [...this.owned];
    Save.d.ammo = { ...this.ammo };
    Save.d.mag = { ...this.mag };
  },

  resetDefaults() {
    this.index = 0; // Start unarmed (fists only)
    this.deckOpen = false;
    this.owned = new Set(['fists']);
    this.ammo = defaultAmmoMap();
    this.mag = defaultMagMap();
    this.reloading = false;
    this.reloadT = 0;
    this.writeToSave();
    this.syncProp();
    if (this._onChange) this._onChange(this.current(), false);
  },

  attachToPlayer(playerGroup) {
    if (!playerGroup || !playerGroup.userData || !playerGroup.userData.AR) return;
    if (!this.handRig) {
      this.handRig = buildPropGroup();
      playerGroup.userData.AR.add(this.handRig.root);
    }
    this.syncProp();
  },

  syncProp() {
    if (!this.handRig) return;
    const cur = this.current().id;
    for (const [id, grp] of Object.entries(this.handRig.props)) {
      grp.visible = id === cur;
    }
  },

  select(idxOrId, silent = false) {
    const nextIdx = typeof idxOrId === 'number'
      ? ((idxOrId % WEAPONS.length) + WEAPONS.length) % WEAPONS.length
      : WEAPONS.findIndex(w => w.id === idxOrId);
    if (nextIdx < 0) return this.current();
    const target = WEAPONS[nextIdx];
    if (!this.isOwned(target.id)) {
      if (!silent && this._onChange) this._onChange(this.current(), false, target);
      return this.current();
    }
    const changed = nextIdx !== this.index;
    this.index = nextIdx;
    if (changed) {
      this.reloading = false;
      this.reloadT = 0;
    }
    this.writeToSave();
    Save.store();
    this.syncProp();
    if (!silent && changed) Aud.cardFlip();
    if (this._onChange) this._onChange(this.current(), !silent && changed);
    return this.current();
  },

  cycle(dir = 1) {
    const step = dir >= 0 ? 1 : -1;
    for (let i = 1; i <= WEAPONS.length; i++) {
      const idx = ((this.index + step * i) % WEAPONS.length + WEAPONS.length) % WEAPONS.length;
      if (this.isOwned(WEAPONS[idx].id)) return this.select(idx, false);
    }
    return this.current();
  },

  startReload(silent = false) {
    const w = this.current();
    if (!w || w.infinite || this.reloading) return false;
    const curMag = this.getMag(w.id);
    const reserve = this.getReserve(w.id);
    if (curMag >= w.magSize || reserve <= 0) return false;
    this.reloading = true;
    this.reloadDur = w.reloadTime || 1.1;
    this.reloadT = this.reloadDur;
    if (!silent) Aud.reload(false);
    if (this._onChange) this._onChange(w, false);
    return true;
  },

  updateReload(dt) {
    if (!this.reloading) return;
    this.reloadT -= dt;
    if (this.reloadT <= 0) {
      const w = this.current();
      this.reloading = false;
      this.reloadT = 0;
      if (w && !w.infinite) {
        const need = Math.max(0, w.magSize - this.getMag(w.id));
        const take = Math.min(need, this.getReserve(w.id));
        this.mag[w.id] = this.getMag(w.id) + take;
        this.ammo[w.id] = Math.max(0, this.getReserve(w.id) - take);
        this.writeToSave();
        Save.store();
        Aud.reload(true);
      }
      if (this._onChange) this._onChange(w, false);
    } else if (this._onChange) {
      this._onChange(this.current(), false);
    }
  },

  consumeAmmo(id, n = 1) {
    const w = BY_ID[id];
    if (!w || w.infinite) return true;
    const curMag = this.getMag(id);
    if (curMag < n) return false;
    this.mag[id] = Math.max(0, curMag - n);
    this.writeToSave();
    if (this._onChange) this._onChange(this.current(), false);
    return true;
  },

  addAmmo(id, n = 0) {
    const w = BY_ID[id];
    if (!w || w.infinite || n <= 0) return this.getAmmo(id);
    this.ammo[id] = Math.min(w.maxAmmo, this.getReserve(id) + Math.round(n));
    this.writeToSave();
    if (this._onChange) this._onChange(this.current(), false);
    return this.getAmmo(id);
  },

  setDeckOpen(open) {
    const next = Boolean(open);
    if (this.deckOpen === next) return;
    this.deckOpen = next;
    if (next) Aud.cardFlip();
    if (this._onChange) this._onChange(this.current(), false);
  },

  toggleDeck() {
    this.setDeckOpen(!this.deckOpen);
  }
};
