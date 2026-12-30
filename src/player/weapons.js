import * as THREE from 'three';
import { Aud } from '../audio/audio.js';
import { Save } from '../core/save.js';

// Stage 23: Retro Playing-Card Weapon Roster & 3D Hand Props
// - 5-card Key Lento deck (Ace♠ Fists, Jack♦ Pistol, Queen♣ Bat, King♥ SMG, Joker★ Shotgun)
// - Lightweight pooled 3D hand props attached to P.g.userData.AR (castShadow = false)
// - Integrates with device save for active weapon & ammo persistence

export const WEAPONS = [
  {
    id: 'fists',
    slot: 1,
    name: 'FISTS',
    suit: '♠',
    rank: 'A',
    tone: 'dark',
    note: 'MELEE',
    infinite: true,
    defaultAmmo: 0,
    maxAmmo: 0,
    damage: 24,
    range: 1.9,
    rate: 0.42
  },
  {
    id: 'pistol',
    slot: 2,
    name: 'PISTOL',
    suit: '♦',
    rank: 'J',
    tone: 'red',
    note: '9MM SEMI',
    infinite: false,
    defaultAmmo: 48,
    maxAmmo: 180,
    damage: 34,
    range: 26,
    rate: 0.34
  },
  {
    id: 'bat',
    slot: 3,
    name: 'BAT',
    suit: '♣',
    rank: 'Q',
    tone: 'dark',
    note: 'HEAVY WOOD',
    infinite: true,
    defaultAmmo: 0,
    maxAmmo: 0,
    damage: 45,
    range: 2.3,
    rate: 0.55
  },
  {
    id: 'smg',
    slot: 4,
    name: 'SMG',
    suit: '♥',
    rank: 'K',
    tone: 'red',
    note: 'RAPID FIRE',
    infinite: false,
    defaultAmmo: 90,
    maxAmmo: 300,
    damage: 20,
    range: 22,
    rate: 0.11
  },
  {
    id: 'shotgun',
    slot: 5,
    name: 'SHOTGUN',
    suit: '★',
    rank: '12G',
    tone: 'gold',
    note: 'BUCKSHOT',
    infinite: false,
    defaultAmmo: 18,
    maxAmmo: 72,
    damage: 68,
    range: 14,
    rate: 0.78
  }
];

const BY_ID = Object.fromEntries(WEAPONS.map(w => [w.id, w]));

// Shared low-poly materials for crisp 3D held props
const MAT_INK = new THREE.MeshBasicMaterial({ color: 0x1b1024 });
const MAT_STEEL = new THREE.MeshBasicMaterial({ color: 0x3b4252 });
const MAT_DARK_METAL = new THREE.MeshBasicMaterial({ color: 0x262b36 });
const MAT_WOOD = new THREE.MeshBasicMaterial({ color: 0xc68b59 });
const MAT_WOOD_DARK = new THREE.MeshBasicMaterial({ color: 0x8f5630 });

function buildPropGroup() {
  const root = new THREE.Group();
  root.position.set(0, -0.58, 0.06);

  const mk = (geo, mat, x, y, z, rx = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rx) m.rotation.x = rx;
    m.castShadow = false;
    m.receiveShadow = false;
    return m;
  };

  // Pistol prop
  const pistol = new THREE.Group();
  pistol.add(mk(new THREE.BoxGeometry(0.08, 0.11, 0.28), MAT_STEEL, 0, 0.03, 0.11));
  pistol.add(mk(new THREE.BoxGeometry(0.07, 0.14, 0.09), MAT_INK, 0, -0.05, 0.03));
  pistol.visible = false;

  // Bat prop (angled forward from grip)
  const bat = new THREE.Group();
  bat.add(mk(new THREE.CylinderGeometry(0.03, 0.025, 0.22, 6), MAT_INK, 0, 0.02, 0.06, Math.PI * 0.42));
  bat.add(mk(new THREE.CylinderGeometry(0.052, 0.032, 0.56, 7), MAT_WOOD, 0, 0.11, 0.42, Math.PI * 0.42));
  bat.visible = false;

  // SMG prop
  const smg = new THREE.Group();
  smg.add(mk(new THREE.BoxGeometry(0.09, 0.12, 0.34), MAT_DARK_METAL, 0, 0.04, 0.14));
  smg.add(mk(new THREE.BoxGeometry(0.06, 0.20, 0.07), MAT_INK, 0, -0.09, 0.18));
  smg.add(mk(new THREE.BoxGeometry(0.065, 0.14, 0.08), MAT_INK, 0, -0.05, 0.03));
  smg.add(mk(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 6), MAT_STEEL, 0, 0.05, 0.35, Math.PI * 0.5));
  smg.visible = false;

  // Shotgun prop
  const shotgun = new THREE.Group();
  shotgun.add(mk(new THREE.BoxGeometry(0.085, 0.10, 0.32), MAT_INK, 0, 0.03, 0.12));
  shotgun.add(mk(new THREE.CylinderGeometry(0.026, 0.026, 0.54, 6), MAT_STEEL, 0, 0.06, 0.40, Math.PI * 0.5));
  shotgun.add(mk(new THREE.BoxGeometry(0.075, 0.07, 0.22), MAT_WOOD_DARK, 0, 0.01, 0.32));
  shotgun.add(mk(new THREE.BoxGeometry(0.075, 0.10, 0.20), MAT_WOOD_DARK, 0, -0.01, -0.08, -0.25));
  shotgun.visible = false;

  root.add(pistol, bat, smg, shotgun);
  return { root, props: { pistol, bat, smg, shotgun } };
}

export const Weapons = {
  list: WEAPONS,
  index: 0,
  deckOpen: false,
  ammo: { pistol: 48, smg: 90, shotgun: 18 },
  handRig: null,
  _onChange: null,

  onChange(fn) {
    this._onChange = fn;
  },

  current() {
    return WEAPONS[this.index] || WEAPONS[0];
  },

  getAmmo(id) {
    const w = BY_ID[id];
    if (!w) return 0;
    if (w.infinite) return Infinity;
    return Math.max(0, Math.round(this.ammo[id] ?? w.defaultAmmo));
  },

  syncFromSave() {
    const savedAmmo = Save.d.ammo && typeof Save.d.ammo === 'object' ? Save.d.ammo : {};
    for (const w of WEAPONS) {
      if (!w.infinite) {
        const val = Number.isFinite(+savedAmmo[w.id]) ? +savedAmmo[w.id] : w.defaultAmmo;
        this.ammo[w.id] = Math.max(0, Math.min(w.maxAmmo, Math.round(val)));
      }
    }
    const idx = WEAPONS.findIndex(w => w.id === Save.d.weapon);
    this.index = idx >= 0 ? idx : 0;
    this.syncProp();
    if (this._onChange) this._onChange(this.current(), false);
  },

  writeToSave() {
    Save.d.weapon = this.current().id;
    Save.d.ammo = { ...this.ammo };
  },

  resetDefaults() {
    this.index = 0;
    this.deckOpen = false;
    this.ammo = { pistol: 48, smg: 90, shotgun: 18 };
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
    const changed = nextIdx !== this.index;
    this.index = nextIdx;
    this.writeToSave();
    Save.store();
    this.syncProp();
    if (!silent && changed) Aud.cardFlip();
    if (this._onChange) this._onChange(this.current(), !silent && changed);
    return this.current();
  },

  cycle(dir = 1) {
    return this.select(this.index + (dir >= 0 ? 1 : -1), false);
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
