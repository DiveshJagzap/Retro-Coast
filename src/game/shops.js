import * as THREE from 'three';
import { Aud } from '../audio/audio.js';
import { Save } from '../core/save.js';
import { $ } from '../core/util.js';
import { scene } from '../engine/renderer.js';
import { Controls } from '../input/controls.js';
import { clearInput } from '../input/input.js';
import { P } from '../player/player.js';
import { WEAPONS, Weapons } from '../player/weapons.js';
import { ov, toast } from '../ui/ui.js';
import { WeaponHUD } from '../ui/weaponCard.js';
import { elev } from '../world/geometry.js';

// Stage X1: Dot's Diner Meal Recovery, Pawn / Gun Shop & World Cash/Medkit Pickups
// - Gives the unarmed starter loop a real grind: walk/explore -> pick up cash -> escape 1-2★ cops -> buy meal or weapon!

const DINER_SPOT = { id: 'diner', x: -4, z: -19.6, r: 3.4, price: 15, heal: 75, label: "DOT'S DINER" };
const PAWN_SPOT  = { id: 'pawn',  x: 53.5, z: -20.2, r: 3.8, label: 'PAWN & GUN SHOP' };
const ARMOR_PRICE = 60;
const ARMOR_AMOUNT = 50;

// Respawning world pickups placed cleanly around sidewalks, beach, marina, gas station, and trailer park
const PICKUP_DEFS = [
  { kind: 'cash', value: 35, x: 18,   z: -14.5 },
  { kind: 'cash', value: 45, x: -24,  z: -14.5 },
  { kind: 'cash', value: 50, x: -82,  z: -15.0 },
  { kind: 'cash', value: 60, x: 88,   z: -16.0 },
  { kind: 'cash', value: 40, x: -168, z: 14.0  },
  { kind: 'cash', value: 75, x: 158,  z: -104  },
  { kind: 'cash', value: 85, x: -95,  z: 102   },
  { kind: 'cash', value: 55, x: -20,  z: -56   },
  { kind: 'med',   value: 55, x: -10,  z: -19.0 },
  { kind: 'med',   value: 55, x: 142,  z: 22.0  },
  { kind: 'med',   value: 55, x: -110, z: 22.0  },
  { kind: 'med',   value: 55, x: 40,   z: -16.0 },
  { kind: 'armor', value: 50, x: 56,   z: -17.5 },
  { kind: 'armor', value: 50, x: 152,  z: 30.0  }
];

const RING_GEO = new THREE.RingGeometry(1.15, 1.55, 16).rotateX(-Math.PI / 2);
const CASH_GEO = new THREE.BoxGeometry(0.62, 0.28, 0.42);
const MED_GEO = new THREE.BoxGeometry(0.56, 0.40, 0.56);
const CROSS_H_GEO = new THREE.BoxGeometry(0.42, 0.14, 0.62);
const CROSS_V_GEO = new THREE.BoxGeometry(0.14, 0.42, 0.62);

export const Shops = {
  built: false,
  isOpen: false,
  nearSpot: null,
  pickups: [],
  markers: [],
  _game: null,
  _bound: false,
  _bobT: 0,

  attach(game) {
    this._game = game;
  },

  build() {
    if (this.built) return;
    this.built = true;

    // Ground glow ring beacons for Dot's Diner (green) & Pawn/Gun Shop (gold)
    const mkBeacon = (spot, col) => {
      const m = new THREE.Mesh(
        RING_GEO,
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false })
      );
      m.position.set(spot.x, elev(spot.x, spot.z) + 0.12, spot.z);
      m.castShadow = false;
      m.receiveShadow = false;
      scene.add(m);
      this.markers.push({ mesh: m, spot, baseCol: col });
    };
    mkBeacon(DINER_SPOT, 0x8be04e);
    mkBeacon(PAWN_SPOT, 0xf9c74f);

    // Pooled respawning pickups (cash bundles + medkits + armor vests)
    const cashMat = new THREE.MeshBasicMaterial({ color: 0x8be04e });
    const medMat = new THREE.MeshBasicMaterial({ color: 0xf4efe6 });
    const crossMat = new THREE.MeshBasicMaterial({ color: 0xd62828 });
    const armorMat = new THREE.MeshBasicMaterial({ color: 0x38b6ff });
    this.pickups = PICKUP_DEFS.map(def => {
      const g = new THREE.Group();
      if (def.kind === 'cash') {
        const box = new THREE.Mesh(CASH_GEO, cashMat);
        box.castShadow = false;
        g.add(box);
      } else if (def.kind === 'armor') {
        const vest = new THREE.Mesh(MED_GEO, armorMat);
        vest.scale.set(1.05, 1.15, 0.72);
        vest.castShadow = false;
        g.add(vest);
      } else {
        const box = new THREE.Mesh(MED_GEO, medMat);
        const ch = new THREE.Mesh(CROSS_H_GEO, crossMat);
        const cv = new THREE.Mesh(CROSS_V_GEO, crossMat);
        box.castShadow = ch.castShadow = cv.castShadow = false;
        g.add(box, ch, cv);
      }
      const gy = elev(def.x, def.z);
      g.position.set(def.x, gy + 0.72, def.z);
      scene.add(g);
      return { ...def, g, gy, active: true, respawnT: 0 };
    });

    this.ensureDOM();
  },

  ensureDOM() {
    if (this._bound) return;
    this._bound = true;
    const closeBtn = $('shop-close');
    if (closeBtn) closeBtn.onclick = () => this.close();
  },

  reset() {
    this.isOpen = false;
    this.nearSpot = null;
    for (const pk of this.pickups) {
      pk.active = true;
      pk.respawnT = 0;
      pk.g.visible = true;
    }
  },

  nearestSpot() {
    if (P.veh) return null;
    for (const spot of [DINER_SPOT, PAWN_SPOT]) {
      if (Math.hypot(P.x - spot.x, P.z - spot.z) <= spot.r) return spot;
    }
    return null;
  },

  interact(spot = this.nearSpot) {
    if (!spot) return false;
    if (spot.id === 'diner') {
      if (P.hp >= P.maxHp) {
        toast('FULL HEALTH!');
        return true;
      }
      if ((Save.d.cash || 0) < spot.price) {
        toast(`NEED $${spot.price} FOR MEAL`);
        Aud.emptyClick();
        return true;
      }
      Save.d.cash -= spot.price;
      P.hp = Math.min(P.maxHp, P.hp + spot.heal);
      Save.d.hp = P.hp;
      Save.store();
      Aud.cash();
      Controls.haptic(12);
      if (this._game) this._game.hud();
      toast(`ATE MEAL +${spot.heal} HP (-$${spot.price})`);
      return true;
    }
    if (spot.id === 'pawn') {
      this.openShop();
      return true;
    }
    return false;
  },

  openShop() {
    this.ensureDOM();
    this.isOpen = true;
    clearInput();
    if (this._game) this._game.paused = true;
    this.renderShop();
    ov('shop');
  },

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    if (this._game) this._game.paused = false;
    ov('none');
  },

  hasRentDiscount() {
    return Array.isArray(Save.d.doneMissions) && Save.d.doneMissions.includes('m01_rent');
  },

  priceFor(base) {
    return this.hasRentDiscount() ? Math.max(1, Math.round(base * 0.85)) : base;
  },

  buyWeaponOrAmmo(id) {
    const w = WEAPONS.find(x => x.id === id);
    if (!w || id === 'fists') return false;
    const wPrice = this.priceFor(w.price);
    const aPrice = this.priceFor(w.ammoPrice);
    if (!Weapons.isOwned(id)) {
      if ((Save.d.cash || 0) < wPrice) {
        toast(`NEED $${wPrice}`);
        Aud.emptyClick();
        return false;
      }
      Save.d.cash -= wPrice;
      Weapons.unlock(id, true);
      Aud.cash();
      Controls.haptic(14);
      if (this._game) this._game.hud();
      WeaponHUD.render();
      this.renderShop();
      toast(`BOUGHT ${w.name}!`);
      return true;
    }
    if (!w.infinite && w.ammoPrice > 0) {
      if (Weapons.getReserve(id) >= w.maxAmmo) {
        toast(`${w.name} AMMO FULL`);
        return false;
      }
      if ((Save.d.cash || 0) < aPrice) {
        toast(`NEED $${aPrice}`);
        Aud.emptyClick();
        return false;
      }
      Save.d.cash -= aPrice;
      Weapons.addAmmo(id, w.ammoPack);
      Save.store();
      Aud.cash();
      Controls.haptic(8);
      if (this._game) this._game.hud();
      WeaponHUD.render();
      this.renderShop();
      toast(`+${w.ammoPack} ${w.name} AMMO`);
      return true;
    }
    Weapons.select(id, false);
    this.renderShop();
    return true;
  },

  buyArmor() {
    if (P.armor >= P.maxArmor) {
      toast('ARMOR FULL');
      return false;
    }
    const price = this.priceFor(ARMOR_PRICE);
    if ((Save.d.cash || 0) < price) {
      toast(`NEED $${price}`);
      Aud.emptyClick();
      return false;
    }
    Save.d.cash -= price;
    P.armor = Math.min(P.maxArmor, P.armor + ARMOR_AMOUNT);
    Save.d.armor = P.armor;
    Save.store();
    Aud.cash();
    Controls.haptic(10);
    if (this._game) this._game.hud();
    this.renderShop();
    toast(`BODY ARMOR +${ARMOR_AMOUNT}`);
    return true;
  },

  renderShop() {
    const disc = this.hasRentDiscount();
    const cashEl = $('shop-cash');
    if (cashEl) cashEl.textContent = '$' + (Save.d.cash || 0) + (disc ? ' (15% OFF)' : '');
    const list = $('shop-list');
    if (!list) return;
    list.innerHTML = '';

    // Body armor row at top
    const armorPrice = this.priceFor(ARMOR_PRICE);
    const armorRow = document.createElement('div');
    armorRow.className = 'shop-row';
    const armorDisabled = P.armor >= P.maxArmor || (Save.d.cash || 0) < armorPrice;
    armorRow.innerHTML = `
      <div class="sr-info"><b>BODY ARMOR (+${ARMOR_AMOUNT})</b><span>ABSORBS DAMAGE FIRST • ${Math.round(P.armor)}/${P.maxArmor}</span></div>
      <button type="button" ${armorDisabled ? 'disabled' : ''}>BUY $${armorPrice}</button>
    `;
    const ab = armorRow.querySelector('button');
    if (ab) ab.onclick = () => this.buyArmor();
    list.appendChild(armorRow);

    for (const w of WEAPONS) {
      if (w.id === 'fists') continue;
      const owned = Weapons.isOwned(w.id);
      const wPrice = this.priceFor(w.price);
      const aPrice = this.priceFor(w.ammoPrice);
      const row = document.createElement('div');
      row.className = 'shop-row';
      const label = owned
        ? (w.infinite ? 'EQUIP' : `AMMO +${w.ammoPack} ($${aPrice})`)
        : `BUY $${wPrice}`;
      const disabled = owned && !w.infinite && (Weapons.getReserve(w.id) >= w.maxAmmo || (Save.d.cash || 0) < aPrice)
        || (!owned && (Save.d.cash || 0) < wPrice);
      row.innerHTML = `
        <div class="sr-info"><b>${w.suit} ${w.name}</b><span>${w.note}${owned ? ' • OWNED' : ''}</span></div>
        <button type="button" ${disabled ? 'disabled' : ''}>${label}</button>
      `;
      const b = row.querySelector('button');
      if (b) b.onclick = () => this.buyWeaponOrAmmo(w.id);
      list.appendChild(row);
    }
  },

  update(dt) {
    if (!this.built) return;
    this._bobT += dt;

    // Pulse beacon rings gently
    for (let i = 0; i < this.markers.length; i++) {
      const m = this.markers[i];
      const pulse = 1 + Math.sin(this._bobT * 3.2 + i) * 0.08;
      m.mesh.scale.setScalar(pulse);
    }

    // Update pickups & player collect checks
    for (let i = 0; i < this.pickups.length; i++) {
      const pk = this.pickups[i];
      if (!pk.active) {
        pk.respawnT -= dt;
        if (pk.respawnT <= 0) {
          pk.active = true;
          pk.g.visible = true;
        }
        continue;
      }
      pk.g.rotation.y += dt * 1.9;
      pk.g.position.y = pk.gy + 0.72 + Math.sin(this._bobT * 3.4 + i) * 0.14;

      if (Math.hypot(P.x - pk.x, P.z - pk.z) < 1.9) {
        if (pk.kind === 'med' && P.hp >= P.maxHp) continue;
        if (pk.kind === 'armor' && P.armor >= P.maxArmor) continue;
        pk.active = false;
        pk.respawnT = 45;
        pk.g.visible = false;
        if (pk.kind === 'cash') {
          Save.d.cash = (Save.d.cash || 0) + pk.value;
          Save.store();
          Aud.cash();
          Controls.haptic(8);
          toast(`+$${pk.value}`);
        } else if (pk.kind === 'armor') {
          P.armor = Math.min(P.maxArmor, P.armor + pk.value);
          Save.d.armor = P.armor;
          Save.store();
          Aud.cardFlip();
          Controls.haptic(8);
          toast(`ARMOR +${pk.value}`);
        } else {
          P.hp = Math.min(P.maxHp, P.hp + pk.value);
          Save.d.hp = P.hp;
          Save.store();
          Aud.cardFlip();
          Controls.haptic(8);
          toast(`MEDKIT +${pk.value} HP`);
        }
        if (this._game) this._game.hud();
      }
    }

    this.nearSpot = this.nearestSpot();
  }
};
