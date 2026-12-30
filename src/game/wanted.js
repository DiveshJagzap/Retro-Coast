import * as THREE from 'three';
import { Aud } from '../audio/audio.js';
import { person, swing } from '../characters/person.js';
import { KEY_LENTO } from '../data/key-lento/index.js';
import { PI, rnd } from '../core/util.js';
import { Controls } from '../input/controls.js';
import { P } from '../player/player.js';
import { Save } from '../core/save.js';
import { toast } from '../ui/ui.js';
import { NPC } from '../npc/npc.js';
import { Dust } from '../vehicles/dust.js';
import { veh } from '../vehicles/models.js';
import { Veh } from '../vehicles/vehicles.js';
import { drivable, elev, queryCols, walkable } from '../world/geometry.js';

// Stage 21: 1-6 Star Witness-Scored Wanted System, Flashing Star HUD & Escalating Police Response
// - Witness-scored heat threshold -> 1..6 stars
// - Newly added star flashes white on the HUD
// - 1★ foot officers chase to arrest (BUSTED)
// - 2-5★ armed officers + SWAT + KLPD cruisers; breaking LOS blinks stars and clears wanted
// - 6★ permanent manhunt until BUSTED or RESPAWNED

const STAR_THRESHOLDS = [0, 50, 120, 220, 340, 470, 610];
const CRIME_BASE_HEAT = {
  'CAR THEFT': 60,
  'HIT PEDESTRIAN': 62,
  'HIT OFFICER': 95,
  'VEHICLE EXPLOSION': 105,
  'CRIME': 55
};
const STEER_ANGLES = [0, 0.55, -0.55, 1.15, -1.15, 1.85, -1.85];
const PISTOL_GEO = new THREE.BoxGeometry(0.10, 0.14, 0.34);
const PISTOL_MAT = new THREE.MeshBasicMaterial({ color: 0x1b1024 });

function starsForHeat(heat) {
  for (let s = 6; s >= 1; s--) {
    if (heat >= STAR_THRESHOLDS[s]) return s;
  }
  return 0;
}

function isPedBlocked(x, z, r = 0.42) {
  if (!walkable(x, z)) return true;
  const cols = queryCols(x, z, r + 1.2);
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return true;
  }
  return false;
}

// Fast slab-test line of sight against solid buildings/structures (ignores narrow street poles)
export function hasLineOfSight(x0, z0, x1, z1) {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (len < 0.25) return true;
  const midX = (x0 + x1) * 0.5;
  const midZ = (z0 + z1) * 0.5;
  const cols = queryCols(midX, midZ, len * 0.5 + 2.5);
  const invX = Math.abs(dx) > 1e-6 ? 1 / dx : 1e9;
  const invZ = Math.abs(dz) > 1e-6 ? 1 / dz : 1e9;

  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if ((c.x1 - c.x0) < 1.5 && (c.z1 - c.z0) < 1.5) continue;
    let t1 = (c.x0 - x0) * invX;
    let t2 = (c.x1 - x0) * invX;
    let tmin = Math.min(t1, t2);
    let tmax = Math.max(t1, t2);

    t1 = (c.z0 - z0) * invZ;
    t2 = (c.z1 - z0) * invZ;
    tmin = Math.max(tmin, Math.min(t1, t2));
    tmax = Math.min(tmax, Math.max(t1, t2));

    if (tmax >= Math.max(0.02, tmin) && tmin <= 0.98) return false;
  }
  return true;
}

function pickSpawnSpot(x0, z0, minR, maxR, requireRoad = false) {
  const curveZ = KEY_LENTO.highwayZ || (() => 0);
  const xs = KEY_LENTO.crossStreetsX || [-140, -65, 25, 115];
  for (let attempt = 0; attempt < 20; attempt++) {
    let sx, sz;
    if (requireRoad && attempt < 12) {
      const rx = Math.max(-245, Math.min(245, x0 + (Math.random() < 0.5 ? -1 : 1) * rnd(minR, maxR)));
      if (attempt % 3 === 0) {
        const cx = xs[Math.floor(Math.random() * xs.length)];
        sx = cx + (Math.random() < 0.5 ? -1.75 : 1.75);
        sz = Math.max(-65, Math.min(55, z0 + rnd(-28, 28)));
      } else {
        sx = rx;
        sz = curveZ(rx) + (Math.random() < 0.5 ? -3.2 : 3.2);
      }
    } else {
      const ang = Math.random() * PI * 2;
      const d = rnd(minR, maxR);
      sx = x0 + Math.cos(ang) * d;
      sz = z0 + Math.sin(ang) * d;
    }
    const dist = Math.hypot(sx - x0, sz - z0);
    if (dist < minR * 0.7) continue;
    const ok = requireRoad
      ? drivable(sx, sz) && queryCols(sx, sz, 2.2).every(c => sx < c.x0 - 2.0 || sx > c.x1 + 2.0 || sz < c.z0 - 2.0 || sz > c.z1 + 2.0)
      : !isPedBlocked(sx, sz, 0.55);
    if (ok) return { x: sx, z: sz };
  }
  return { x: x0 + minR, z: curveZ(x0 + minR) + 3.2 };
}

function makeOfficer(idx) {
  const isSwat = idx >= 2;
  const g = person(isSwat
    ? { skin: 0xe0a878, shirt: 0x22262f, pants: 0x1b1024, hair: 0x2a1a14, hairStyle: 3, hat: 3, hatc: 0x1b1024, glasses: 1, bag: 1, bagc: 0x1b1024, shoe: 0x1b1024, sc: [1.06, 1.02, 1.06] }
    : { skin: 0xe0a878, shirt: 0x1f3d7a, pants: 0x152238, hair: 0x2a1a14, hairStyle: 0, hat: 4, glasses: 1, belt: 0x1b1024, shoe: 0x1b1024 }
  );
  const gun = new THREE.Mesh(PISTOL_GEO, PISTOL_MAT);
  gun.castShadow = false;
  gun.visible = false;
  if (g.userData.AR) {
    gun.position.set(0, -0.58, 0.14);
    g.userData.AR.add(gun);
  }
  g.visible = false;
  return {
    idx, isSwat, g, gun,
    active: false, x: 0, z: 0, y: 0.12, yaw: 0,
    sp: isSwat ? 5.8 : 4.7,
    fireCd: 0.8 + idx * 0.35,
    hitCd: 0
  };
}

function makeCruiser(idx) {
  const v = veh('police', 154 + idx * 8, 35, 0);
  // Pop immediately from Veh.list until stars >= 2 activate it
  const i = Veh.list.indexOf(v);
  if (i >= 0) Veh.list.splice(i, 1);
  v.g.visible = false;
  v.policeChase = true;
  v.active = false;
  v.ai = 0;

  // Locate red/blue lightbar meshes so chase sirens strobe cleanly
  const lights = [];
  v.g.traverse(o => {
    if (!o.isMesh || !o.material || o.material.side === THREE.BackSide || !o.material.color) return;
    const hex = o.material.color.getHex();
    if (hex === 0xd62828 || hex === 0x2a6fdb) {
      o.material = new THREE.MeshBasicMaterial({ color: hex });
      lights.push({ mesh: o, baseHex: hex });
    }
  });
  v.lightBar = lights;
  return v;
}

export const Wanted = {
  stars: 0,
  heat: 0,
  evading: false,
  evadeT: 0,
  clearDelay: 9,
  outOfSightT: 0,
  seenNow: false,
  flashStar: -1,
  flashT: 0,
  arrestT: 0,
  sirenT: 0,
  lastCrime: null,
  officers: [],
  cruisers: [],
  _game: null,

  attach(game) {
    this._game = game;
  },

  reset() {
    this.stars = 0;
    this.heat = 0;
    this.evading = false;
    this.evadeT = 0;
    this.outOfSightT = 0;
    this.seenNow = false;
    this.flashStar = -1;
    this.flashT = 0;
    this.arrestT = 0;
    this.recallUnits();
    if (this._game) {
      this._game.wanted = 0;
      this._game.hud();
    }
  },

  recallUnits() {
    for (const o of this.officers) {
      o.active = false;
      o.g.visible = false;
      o.gun.visible = false;
    }
    for (const c of this.cruisers) {
      if (c.drv || c === P.veh) { c.active = false; continue; }
      c.active = false;
      c.g.visible = false;
      c.vx = 0;
      c.vz = 0;
      const idx = Veh.list.indexOf(c);
      if (idx >= 0) Veh.list.splice(idx, 1);
    }
  },

  _ensurePool(needOfficers, needCruisers) {
    while (this.officers.length < needOfficers) {
      this.officers.push(makeOfficer(this.officers.length));
    }
    while (this.cruisers.length < needCruisers) {
      this.cruisers.push(makeCruiser(this.cruisers.length));
    }
  },

  reportCrime(label = 'CRIME', x = P.x, z = P.z, opts = {}) {
    const alertRes = NPC.alert(x, z, label, opts.radius || (label === 'VEHICLE EXPLOSION' ? 38 : 28));
    const witnessTotal = (alertRes.witnesses || 0) + (alertRes.fled || 0);
    const base = CRIME_BASE_HEAT[label] || CRIME_BASE_HEAT.CRIME;
    const witnessBonus = Math.min(65, witnessTotal * 14) + (opts.bonus || 0);
    const prevStars = this.stars;

    // Witness-scored heat gain; also ensure a direct witnessed crime adds at least base progression
    this.heat = Math.min(720, this.heat + base + witnessBonus);
    let nextStars = starsForHeat(this.heat);
    if (nextStars === prevStars && prevStars < 6 && (witnessTotal > 0 || label === 'CAR THEFT' || label === 'VEHICLE EXPLOSION' || label === 'HIT OFFICER')) {
      // Significant crime with live witnesses or direct victim pushes heat closer or into next star
      if (this.heat < STAR_THRESHOLDS[prevStars + 1] && (opts.minJump || label === 'VEHICLE EXPLOSION')) {
        this.heat = STAR_THRESHOLDS[prevStars + 1];
        nextStars = prevStars + 1;
      }
    }

    this.stars = nextStars;
    this.evading = false;
    this.evadeT = 0;
    this.outOfSightT = 0;
    this.seenNow = true;
    this.clearDelay = 7.5 + this.stars * 1.4;
    this.lastCrime = { label, x, z, witnesses: witnessTotal, t: performance.now() / 1000 };

    if (nextStars > prevStars) {
      this.flashStar = nextStars - 1;
      this.flashT = 2.4;
      Aud.wantedChime(true);
    }
    if (this._game) {
      this._game.wanted = this.stars;
      this._game.lastCrime = this.lastCrime;
      this._game.hud();
    }
    return { stars: this.stars, heat: this.heat, witnesses: witnessTotal };
  },

  bust() {
    const fine = Math.min(Save.d.cash, 100);
    Save.d.cash = Math.max(0, Save.d.cash - fine);
    if (P.veh) {
      P.veh.drv = false;
      P.veh = null;
      P.g.visible = true;
      Controls.set('walk');
    }
    P.x = 158;
    P.z = 41;
    P.vx = 0;
    P.vz = 0;
    P.hp = P.maxHp;
    P.invuln = 2.0;
    P.g.position.set(P.x, elev(P.x, P.z), P.z);
    this.reset();
    if (this._game) this._game.save();
    toast(fine > 0 ? `BUSTED! -$${fine}` : 'BUSTED!');
  },

  respawn() {
    if (P.veh) {
      P.veh.drv = false;
      P.veh = null;
      P.g.visible = true;
      Controls.set('walk');
    }
    P.x = 6;
    P.z = -12.5;
    P.vx = 0;
    P.vz = 0;
    P.hp = P.maxHp;
    P.invuln = 2.0;
    P.g.position.set(P.x, elev(P.x, P.z), P.z);
    this.reset();
    if (this._game) this._game.save();
    toast('RESPAWNED!');
  },

  update(dt) {
    if (P.hp <= 0) {
      this.respawn();
      return;
    }

    if (this.flashT > 0) {
      this.flashT = Math.max(0, this.flashT - dt);
      if (this.flashT === 0) {
        this.flashStar = -1;
        if (this._game) this._game.hud();
      }
    }

    if (this.stars <= 0) return;

    const st = this.stars;
    const wantOfficers = st === 1 ? 2 : st <= 3 ? 3 : 4;
    const wantCruisers = st <= 1 ? 0 : st <= 3 ? 1 : 2;
    this._ensurePool(4, 2);

    // 1. Activate / maintain officer squad
    const offSpeed = st === 1 ? 4.5 : st <= 3 ? 5.1 : st <= 5 ? 5.6 : 6.0;
    const fireInterval = st <= 2 ? 1.9 : st === 3 ? 1.45 : st === 4 ? 1.15 : st === 5 ? 0.95 : 0.78;
    const shotDmg = st <= 2 ? 4 : st <= 4 ? 6 : 8;
    let spotted = false;
    let nearArrest = false;

    for (let i = 0; i < this.officers.length; i++) {
      const o = this.officers[i];
      const shouldBeActive = i < wantOfficers;
      if (!shouldBeActive) {
        if (o.active) { o.active = false; o.g.visible = false; o.gun.visible = false; }
        continue;
      }

      const dP = o.active ? Math.hypot(P.x - o.x, P.z - o.z) : Infinity;
      // Reposition offscreen ahead/around player if inactive or left far behind
      if (!o.active || dP > 56) {
        const spot = pickSpawnSpot(P.x, P.z, 22, 34, false);
        o.x = spot.x;
        o.z = spot.z;
        o.y = elev(o.x, o.z);
        o.active = true;
        o.g.visible = true;
        o.fireCd = 0.7 + i * 0.35;
      }

      o.gun.visible = st >= 2;
      const dx = P.x - o.x;
      const dz = P.z - o.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      const los = dist <= 34 && hasLineOfSight(o.x, o.z, P.x, P.z);
      if (los) spotted = true;

      // Pursuit movement around buildings
      const baseYaw = Math.atan2(dx, dz);
      let moveYaw = baseYaw;
      const sp = dist < 2.2 && !P.veh ? offSpeed * 0.85 : offSpeed + (o.isSwat ? 0.35 : 0);
      if (dist > 1.35) {
        for (let a = 0; a < STEER_ANGLES.length; a++) {
          const tryYaw = baseYaw + STEER_ANGLES[a];
          const nx = o.x + Math.sin(tryYaw) * sp * dt;
          const nz = o.z + Math.cos(tryYaw) * sp * dt;
          if (!isPedBlocked(nx, nz, 0.38)) {
            moveYaw = tryYaw;
            o.x = nx;
            o.z = nz;
            break;
          }
        }
        o.y = elev(o.x, o.z);
        o.yaw = moveYaw;
        o.g.userData.ph = (o.g.userData.ph || 0) + dt * sp * 3.2;
        swing(o.g, o.g.userData.ph, 0.85);
      } else {
        o.yaw = baseYaw;
        swing(o.g, 0, 0);
      }
      o.g.position.set(o.x, o.y, o.z);
      o.g.rotation.y = o.yaw;

      // Check arrest proximity (1-6 stars if trapped on foot or stopped in car)
      if (o.hitCd > 0) o.hitCd = Math.max(0, o.hitCd - dt);
      const pSpeed = Math.hypot(P.vx, P.vz);
      if (P.veh && dist < 1.9 && pSpeed > 5.0 && o.hitCd <= 0) {
        o.hitCd = 1.6;
        const kx = (o.x - P.x) / dist, kz = (o.z - P.z) / dist;
        const nx = o.x + kx * 2.4, nz = o.z + kz * 2.4;
        if (!isPedBlocked(nx, nz, 0.35)) { o.x = nx; o.z = nz; }
        Aud.bump(Math.min(10, pSpeed));
        if (this._game) this._game.triggerCrime('HIT OFFICER', o.x, o.z);
      } else if (dist < (P.veh ? 2.75 : 1.85) && (!P.veh || pSpeed < 2.2)) {
        nearArrest = true;
      }

      // Armed response (2-6 stars) when clear LOS within weapon range
      if (st >= 2 && dist > 3.2 && dist < 22 && los) {
        o.fireCd -= dt;
        if (o.fireCd <= 0) {
          o.fireCd = fireInterval + Math.random() * 0.45;
          const ux = dx / dist, uz = dz / dist;
          Dust.spawn(o.x + ux * 0.55, o.y + 1.35, o.z + uz * 0.55, ux * 16, 0.2, uz * 16, 'flame_hot');
          Aud.shot(Math.max(0.25, 1 - dist / 30));
          if (P.veh) {
            Veh.damage(P.veh, shotDmg + 2);
            if (Math.random() < 0.22) P.hurt(2);
          } else {
            P.hurt(shotDmg);
          }
          if (this._game) this._game.hud();
          if (P.hp <= 0) {
            this.respawn();
            return;
          }
        }
      }
    }

    // Arrest progress timer (instant at <1.55m on foot after brief contact, ~1.25s inside stalled car)
    if (nearArrest) {
      this.arrestT += dt;
      if (this.arrestT >= (P.veh ? 1.25 : 0.45)) {
        this.bust();
        return;
      }
    } else {
      this.arrestT = Math.max(0, this.arrestT - dt * 1.5);
    }

    // 2. Activate / maintain KLPD Police Cruisers (2-6 stars)
    const cMaxSp = st === 2 ? 12.2 : st === 3 ? 13.8 : st === 4 ? 15.2 : st === 5 ? 16.6 : 18.2;
    this.sirenT += dt;
    const strobe = Math.floor(this.sirenT * 6) % 2;

    for (let i = 0; i < this.cruisers.length; i++) {
      const c = this.cruisers[i];
      if (c.drv || c === P.veh) {
        c.active = false;
        continue;
      }
      const shouldBeActive = i < wantCruisers;
      if (!shouldBeActive) {
        if (c.active) {
          c.active = false;
          c.g.visible = false;
          c.vx = c.vz = 0;
          const idx = Veh.list.indexOf(c);
          if (idx >= 0) Veh.list.splice(idx, 1);
        }
        continue;
      }

      if (c.wrecked || c.exploded) {
        // Damaged out cruiser gets retired & respawned fresh at higher wanted levels
        c.active = false;
        const idx = Veh.list.indexOf(c);
        if (idx >= 0) Veh.list.splice(idx, 1);
      }

      const dP = c.active ? Math.hypot(P.x - c.x, P.z - c.z) : Infinity;
      if (!c.active || dP > 78) {
        const spot = pickSpawnSpot(P.x, P.z, 26, 44, true);
        c.x = spot.x;
        c.z = spot.z;
        c.sx = spot.x;
        c.sz = spot.z;
        c.h = Math.atan2(P.x - c.x, P.z - c.z);
        c.vx = Math.sin(c.h) * 6;
        c.vz = Math.cos(c.h) * 6;
        c.hp = c.maxHp;
        c.dmgStage = 0;
        c.wrecked = false;
        c.onFire = false;
        c.exploded = false;
        c.g.rotation.z = 0;
        c.g.position.set(c.x, 0, c.z);
        c.g.visible = true;
        c.active = true;
        if (!Veh.list.includes(c)) Veh.list.push(c);
      }

      // If player hijacks a chase cruiser, hand it off cleanly from active cruiser pool
      if (c.drv) {
        c.active = false;
        continue;
      }

      // Strobe red/blue lightbar
      if (c.lightBar) {
        for (let b = 0; b < c.lightBar.length; b++) {
          const lb = c.lightBar[b];
          const hot = (b % 2 === strobe);
          lb.mesh.material.color.setHex(hot ? (lb.baseHex === 0xd62828 ? 0xff4d4d : 0x56aaff) : lb.baseHex);
        }
      }

      const dx = P.x - c.x;
      const dz = P.z - c.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      const los = dist <= 42 && hasLineOfSight(c.x, c.z, P.x, P.z);
      if (los) spotted = true;

      // Target ahead of moving player slightly; avoid obstacles along lookahead feelers
      const leadX = P.x + P.vx * 0.4 - c.x;
      const leadZ = P.z + P.vz * 0.4 - c.z;
      let targetH = Math.atan2(leadX, leadZ);

      const feel = 6.2;
      const clearAt = (ang) => {
        const px = c.x + Math.sin(ang) * feel;
        const pz = c.z + Math.cos(ang) * feel;
        return drivable(px, pz) && queryCols(px, pz, 1.8).every(b => px < b.x0 - 1.5 || px > b.x1 + 1.5 || pz < b.z0 - 1.5 || pz > b.z1 + 1.5);
      };
      if (!clearAt(targetH)) {
        for (const off of [0.55, -0.55, 1.1, -1.1, 1.65, -1.65]) {
          if (clearAt(targetH + off)) { targetH += off; break; }
        }
      }

      const dH = ((targetH - c.h + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI;
      c.h += Math.max(-2.6 * dt, Math.min(2.6 * dt, dH));
      const targetSp = dist < 6.5 && !P.veh ? 4.5 : cMaxSp;
      const curSp = Math.hypot(c.vx, c.vz);
      const nextSp = curSp + (targetSp - curSp) * Math.min(1, dt * 3.0);
      c.vx = Math.sin(c.h) * nextSp;
      c.vz = Math.cos(c.h) * nextSp;
      Veh.move(c, dt);
      c.g.position.x = c.x;
      c.g.position.z = c.z;
      c.g.rotation.y = c.h - PI / 2;

      if (!P.veh && dist < 1.95 && nextSp > 3.5) {
        P.hurt(8);
        P.invuln = 0.55;
        if (this._game) this._game.hud();
        if (P.hp <= 0) { this.respawn(); return; }
      }
    }

    // Periodic subtle siren chirp on 2-6★ chases
    if (wantCruisers > 0 && Math.floor((this.sirenT - dt) * 1.4) !== Math.floor(this.sirenT * 1.4)) {
      Aud.sirenChirp(strobe === 0);
    }

    // 3. LOS Evasion vs 6-Star Permanent Manhunt
    this.seenNow = spotted;
    if (st >= 6) {
      // 6 stars: permanent manhunt — never blinks or clears from breaking LOS
      if (this.evading) {
        this.evading = false;
        this.evadeT = 0;
        if (this._game) this._game.hud();
      }
      return;
    }

    if (spotted) {
      this.outOfSightT = 0;
      if (this.evading || this.evadeT > 0) {
        this.evading = false;
        this.evadeT = 0;
        if (this._game) this._game.hud();
      }
    } else {
      this.outOfSightT += dt;
      if (this.outOfSightT >= 1.2) {
        if (!this.evading) {
          this.evading = true;
          if (this._game) this._game.hud();
        }
        this.evadeT += dt;
        if (this.evadeT >= this.clearDelay) {
          this.reset();
          Aud.wantedChime(false);
          toast('WANTED LEVEL CLEARED');
        }
      }
    }
  }
};
