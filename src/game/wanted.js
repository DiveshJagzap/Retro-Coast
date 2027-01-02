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
import { cam, scene } from '../engine/renderer.js';
import { drivable, elev, queryCols, walkable } from '../world/geometry.js';

// GTA 4 + 5 + 6 Police, Wanted Level & Off-Screen Spawning System
// - Off-screen spawns (45–80 m away) on valid road/sidewalk nodes, never inside camera view
// - Strict per-star active caps + 18 s respawn cooldown (no endless instant waves)
// - Killable cops: Patrol 68 HP (3 punches / 2 pistol shots), SWAT 110 HP, hit flash & $25 drop
// - 1★: non-lethal arrest/baton chase (no gunfire); 2★+: telegraphed aim beam (0.60 s) + slow bullets
// - GTA 4 search circle centered on lastKnown + GTA 5 sight cones + flashing escape cooldown
// - GTA 6 vehicle heat cooling: swapping cars out of sight shrinks circle & speeds escape

export const SPAWN_MIN_R = 45;
export const SPAWN_MAX_R = 80;
export const MAX_OFFICERS = [0, 2, 3, 5, 6, 6, 7];
export const MAX_CRUISERS = [0, 0, 1, 2, 3, 3, 4];
export const SEARCH_RADIUS = [0, 42, 56, 70, 85, 85, 100];
export const ESCAPE_SECONDS = [0, 12, 18, 25, 32, 40, 99999];
export const OFFICER_RESPAWN_CD = 18.0;
export const PATROL_HP = 68;
export const SWAT_HP = 110;
export const AIM_TELEGRAPH_TIME = 0.60;

const OFFICER_CONE_RANGE = 34;
const OFFICER_CONE_COS = Math.cos(65 * PI / 180);
const OFFICER_CLOSE_SENSE = 7;
const CRUISER_CONE_RANGE = 40;
const CRUISER_CONE_COS = Math.cos(55 * PI / 180);
const CRUISER_CLOSE_SENSE = 8;

const STAR_THRESHOLDS = [0, 50, 120, 220, 340, 470, 610];
const CRIME_BASE_HEAT = {
  'CAR THEFT': 60,
  'HIT PEDESTRIAN': 62,
  'HIT OFFICER': 95,
  'GUNSHOT': 45,
  'VEHICLE EXPLOSION': 105,
  'CRIME': 55
};
const STEER_ANGLES = [0, 0.55, -0.55, 1.15, -1.15, 1.85, -1.85];
const PISTOL_GEO = new THREE.BoxGeometry(0.10, 0.14, 0.34);
const PISTOL_MAT = new THREE.MeshBasicMaterial({ color: 0x1b1024 });
const HIT_FLASH_GEO = new THREE.BoxGeometry(0.68, 1.48, 0.44);
const HIT_FLASH_MAT = new THREE.MeshBasicMaterial({
  color: 0xffffff, transparent: true, opacity: 0.72, depthWrite: false
});
const AIM_BEAM_GEO = new THREE.PlaneGeometry(0.12, 1);
AIM_BEAM_GEO.rotateX(-Math.PI / 2);
AIM_BEAM_GEO.translate(0, 0, 0.5);
const AIM_BEAM_MAT = new THREE.MeshBasicMaterial({
  color: 0xff5a36, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false
});
const ENEMY_SHOT_GEO = new THREE.BoxGeometry(0.16, 0.16, 0.78);
const ENEMY_SHOT_MAT = new THREE.MeshBasicMaterial({ color: 0xffd166 });
const ENEMY_SHOT_CORE_GEO = new THREE.BoxGeometry(0.08, 0.08, 0.46);
const ENEMY_SHOT_CORE_MAT = new THREE.MeshBasicMaterial({ color: 0xff4d4d });

const _projVec = new THREE.Vector3();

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

function inSightCone(ox, oz, oyaw, tx, tz, range, cosHalf, closeDist) {
  const dx = tx - ox;
  const dz = tz - oz;
  const dist = Math.hypot(dx, dz);
  if (dist > range) return false;
  if (!hasLineOfSight(ox, oz, tx, tz)) return false;
  if (dist <= closeDist) return true;
  const fx = Math.sin(oyaw);
  const fz = Math.cos(oyaw);
  const dot = (dx * fx + dz * fz) / (dist || 1);
  return dot >= cosHalf;
}

function isOnCameraScreen(x, z) {
  if (!cam || typeof cam.updateMatrixWorld !== 'function') return false;
  try {
    _projVec.set(x, elev(x, z) + 1.0, z);
    _projVec.project(cam);
    return (
      _projVec.z >= -1 && _projVec.z <= 1 &&
      _projVec.x >= -1.08 && _projVec.x <= 1.08 &&
      _projVec.y >= -1.08 && _projVec.y <= 1.08
    );
  } catch (e) {
    return false;
  }
}

function pickSpawnSpot(x0, z0, minR = SPAWN_MIN_R, maxR = SPAWN_MAX_R, requireRoad = false) {
  const curveZ = KEY_LENTO.highwayZ || (() => 0);
  const xs = KEY_LENTO.crossStreetsX || [-140, -65, 25, 115];
  const pfx = Math.sin(P.yaw || 0);
  const pfz = Math.cos(P.yaw || 0);

  for (let attempt = 0; attempt < 36; attempt++) {
    let sx, sz;
    if (requireRoad && attempt < 20) {
      const side = Math.random() < 0.5 ? -1 : 1;
      if (attempt % 3 === 0) {
        const cx = xs[Math.floor(Math.random() * xs.length)];
        sx = cx + (Math.random() < 0.5 ? -1.75 : 1.75);
        sz = Math.max(-68, Math.min(58, z0 + side * rnd(minR * 0.65, maxR * 0.85)));
      } else {
        sx = Math.max(-245, Math.min(245, x0 + side * rnd(minR, maxR)));
        sz = curveZ(sx) + (Math.random() < 0.5 ? -3.2 : 3.2);
      }
    } else {
      // Bias slightly behind the player so spawns stay out of the forward camera view
      const baseAng = attempt < 18 ? (P.yaw || 0) + PI + rnd(-1.4, 1.4) : Math.random() * PI * 2;
      const d = rnd(minR, maxR);
      sx = x0 + Math.sin(baseAng) * d;
      sz = z0 + Math.cos(baseAng) * d;
    }

    const dx = sx - x0;
    const dz = sz - z0;
    const dist = Math.hypot(dx, dz);
    if (dist < minR || dist > maxR) continue;

    // Never spawn straight ahead inside 18 m corridor or visible inside camera frustum
    const aheadDot = (dx * pfx + dz * pfz) / (dist || 1);
    if (dist < 62 && aheadDot > 0.72) continue;
    if (isOnCameraScreen(sx, sz)) continue;

    const ok = requireRoad
      ? drivable(sx, sz) && queryCols(sx, sz, 2.2).every(c => sx < c.x0 - 2.0 || sx > c.x1 + 2.0 || sz < c.z0 - 2.0 || sz > c.z1 + 2.0)
      : !isPedBlocked(sx, sz, 0.55);
    if (ok) return { x: sx, z: sz };
  }

  // Deterministic off-screen fallback behind player heading inside [minR, maxR]
  const fbD = Math.min(maxR, Math.max(minR, 52));
  const fx = Math.max(-245, Math.min(245, x0 - pfx * fbD));
  const fz = requireRoad ? curveZ(fx) + 3.2 : z0 - pfz * fbD;
  if (Math.hypot(fx - x0, fz - z0) >= minR && Math.hypot(fx - x0, fz - z0) <= maxR) {
    return { x: fx, z: fz };
  }
  const sideX = x0 + (x0 > 0 ? -fbD : fbD);
  return { x: sideX, z: requireRoad ? curveZ(sideX) + 3.2 : z0 };
}

function makeOfficer(idx) {
  const isSwat = idx >= 3;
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
  const flashMesh = new THREE.Mesh(HIT_FLASH_GEO, HIT_FLASH_MAT);
  flashMesh.position.set(0, 0.95, 0);
  flashMesh.visible = false;
  flashMesh.castShadow = false;
  g.add(flashMesh);

  const beam = new THREE.Mesh(AIM_BEAM_GEO, AIM_BEAM_MAT);
  beam.visible = false;
  beam.castShadow = false;
  beam.receiveShadow = false;
  scene.add(beam);
  g.visible = false;
  return {
    idx, isSwat, g, gun, beam, flashMesh,
    active: false, x: 0, z: 0, y: 0.12, yaw: 0,
    hp: PATROL_HP,
    maxHp: PATROL_HP,
    sp: isSwat ? 5.1 : 4.2,
    fireCd: 1.2 + idx * 0.35,
    aimT: 0,
    aimYaw: 0,
    batonCd: 0.4,
    hitCd: 0,
    hitFlashT: 0,
    stunT: 0,
    respawnT: 0,
    coneRange: OFFICER_CONE_RANGE,
    coneHalfRad: 65 * PI / 180
  };
}

function makeEnemyShot() {
  const g = new THREE.Group();
  const outer = new THREE.Mesh(ENEMY_SHOT_GEO, ENEMY_SHOT_MAT);
  const core = new THREE.Mesh(ENEMY_SHOT_CORE_GEO, ENEMY_SHOT_CORE_MAT);
  outer.castShadow = core.castShadow = false;
  g.add(outer, core);
  g.visible = false;
  scene.add(g);
  return { g, active: false, x: 0, y: 1.25, z: 0, vx: 0, vz: 0, life: 0, dmg: 8 };
}

function makeCruiser(idx) {
  const v = veh('police', 154 + idx * 8, 35, 0);
  const i = Veh.list.indexOf(v);
  if (i >= 0) Veh.list.splice(i, 1);
  v.g.visible = false;
  v.policeChase = true;
  v.active = false;
  v.ai = 0;
  v.coneRange = CRUISER_CONE_RANGE;
  v.coneHalfRad = 55 * PI / 180;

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
  clearDelay: 12,
  outOfSightT: 0,
  seenNow: false,
  flashStar: -1,
  flashT: 0,
  arrestT: 0,
  sirenT: 0,
  lastCrime: null,
  lastKnown: { x: 0, z: 0 },
  lastKnownVeh: null,
  searchRadius: 42,
  carSwappedBonus: false,
  hitHistory: [],
  officers: [],
  cruisers: [],
  enemyShots: [],
  _game: null,

  attach(game) {
    this._game = game;
  },

  reset() {
    this.stars = 0;
    this.heat = 0;
    this.evading = false;
    this.evadeT = 0;
    this.clearDelay = 12;
    this.outOfSightT = 0;
    this.seenNow = false;
    this.flashStar = -1;
    this.flashT = 0;
    this.arrestT = 0;
    this.lastKnown = { x: P.x, z: P.z };
    this.lastKnownVeh = null;
    this.searchRadius = 42;
    this.carSwappedBonus = false;
    this.hitHistory.length = 0;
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
      if (o.beam) o.beam.visible = false;
      if (o.flashMesh) o.flashMesh.visible = false;
      o.aimT = 0;
      o.hitFlashT = 0;
      o.respawnT = 0;
    }
    for (const s of this.enemyShots) {
      s.active = false;
      s.g.visible = false;
      s.life = 0;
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

  _spawnEnemyShot(x, y, z, yaw, speed, dmg) {
    let slot = null;
    for (let i = 0; i < this.enemyShots.length; i++) {
      if (!this.enemyShots[i].active) { slot = this.enemyShots[i]; break; }
    }
    if (!slot) {
      slot = makeEnemyShot();
      this.enemyShots.push(slot);
    }
    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.vx = Math.sin(yaw) * speed;
    slot.vz = Math.cos(yaw) * speed;
    slot.life = 1.65;
    slot.dmg = dmg;
    slot.g.position.set(x, y, z);
    slot.g.rotation.y = yaw;
    slot.g.visible = true;
    return slot;
  },

  _updateEnemyShots(dt) {
    for (let i = 0; i < this.enemyShots.length; i++) {
      const s = this.enemyShots[i];
      if (!s.active) continue;
      const px = s.x, pz = s.z;
      s.x += s.vx * dt;
      s.z += s.vz * dt;
      s.life -= dt;

      if (s.life <= 0 || !hasLineOfSight(px, pz, s.x, s.z)) {
        s.active = false;
        s.g.visible = false;
        continue;
      }

      const dx = s.x - px, dz = s.z - pz;
      const lenSq = dx * dx + dz * dz;
      let t = 0;
      if (lenSq > 1e-6) {
        t = Math.max(0, Math.min(1, ((P.x - px) * dx + (P.z - pz) * dz) / lenSq));
      }
      const cx = px + dx * t, cz = pz + dz * t;
      const hitR = P.veh ? 1.85 : 0.72;
      if (Math.hypot(P.x - cx, P.z - cz) <= hitR) {
        s.active = false;
        s.g.visible = false;
        if (P.veh) {
          Veh.damage(P.veh, s.dmg);
          if (Math.random() < 0.16) P.hurt(4, 0.55);
        } else {
          const sp = Math.hypot(s.vx, s.vz) || 1;
          P.hurt(s.dmg, 0.55, (s.vx / sp) * 0.45, (s.vz / sp) * 0.45);
        }
        Dust.spawn(cx, s.y, cz, 0, 1.4, 0, 'flame_hot');
        if (this._game) this._game.hud();
        if (P.hp <= 0) {
          this.respawn();
          return;
        }
        continue;
      }
      s.g.position.set(s.x, s.y, s.z);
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

  hasNearbyOfficerLOS(x = P.x, z = P.z, range = 34) {
    for (let i = 0; i < this.officers.length; i++) {
      const o = this.officers[i];
      if (!o.active) continue;
      if (Math.hypot(x - o.x, z - o.z) <= range && hasLineOfSight(o.x, o.z, x, z)) return true;
    }
    return false;
  },

  reportCrime(label = 'CRIME', x = P.x, z = P.z, opts = {}) {
    const alertRes = NPC.alert(x, z, label, opts.radius || (label === 'VEHICLE EXPLOSION' ? 38 : 28));
    const witnessTotal = (alertRes.witnesses || 0) + (alertRes.fled || 0);
    const base = CRIME_BASE_HEAT[label] || CRIME_BASE_HEAT.CRIME;
    const witnessBonus = Math.min(32, witnessTotal * 8) + (opts.bonus || 0);
    const prevStars = this.stars;

    this.heat = Math.min(720, this.heat + base + witnessBonus);
    let nextStars = starsForHeat(this.heat);
    if (nextStars === prevStars && prevStars < 6 && (witnessTotal > 0 || label === 'CAR THEFT' || label === 'VEHICLE EXPLOSION' || label === 'HIT OFFICER')) {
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
    this.lastKnown = { x, z };
    this.lastKnownVeh = P.veh || null;
    this.carSwappedBonus = false;
    this.searchRadius = SEARCH_RADIUS[this.stars] || 42;
    this.clearDelay = ESCAPE_SECONDS[this.stars] || 18;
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
    P.hitFlashT = 0;
    const hf = typeof document !== 'undefined' ? document.getElementById('hitflash') : null;
    if (hf) hf.classList.remove('on');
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
    P.armor = 0;
    P.hitFlashT = 0;
    const hf = typeof document !== 'undefined' ? document.getElementById('hitflash') : null;
    if (hf) hf.classList.remove('on');
    P.invuln = 2.0;
    P.g.position.set(P.x, elev(P.x, P.z), P.z);
    this.reset();
    if (this._game) this._game.save();
    toast('RESPAWNED!');
  },

  // Killable police hit response: flash, knockback, stun, cash drop, 18 s respawn cooldown
  hitOfficer(o, dmg = 20, kx = 0, kz = 0) {
    if (!o || !o.active) return { downed: false, hp: 0 };
    const len = Math.hypot(kx, kz);
    if (len > 0.05) {
      const ux = kx / len, uz = kz / len;
      const pushDist = Math.min(2.6, 0.36 + len * 0.25);
      const nx = o.x + ux * pushDist;
      const nz = o.z + uz * pushDist;
      if (!isPedBlocked(nx, nz, 0.36)) {
        o.x = nx;
        o.z = nz;
      }
    }
    o.hp = Math.max(0, (o.hp == null ? o.maxHp || PATROL_HP : o.hp) - dmg);
    o.stunT = Math.max(o.stunT || 0, 0.24);
    o.hitFlashT = 0.14;
    if (o.flashMesh) o.flashMesh.visible = true;
    o.y = elev(o.x, o.z) + 0.28;
    o.g.position.set(o.x, o.y, o.z);
    if (o.hp <= 0) {
      o.active = false;
      o.g.visible = false;
      o.gun.visible = false;
      if (o.beam) o.beam.visible = false;
      if (o.flashMesh) o.flashMesh.visible = false;
      o.aimT = 0;
      o.respawnT = OFFICER_RESPAWN_CD;
      Save.d.cash = (Save.d.cash || 0) + 25;
      Save.store();
      this.reportCrime('HIT OFFICER', o.x, o.z, { radius: 34 });
      toast('OFFICER DOWN +$25');
      return { downed: true, hp: 0 };
    }
    return { downed: false, hp: o.hp };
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

    this._updateEnemyShots(dt);
    if (this.stars <= 0) return;

    const st = this.stars;
    const wantOfficers = MAX_OFFICERS[st] || 0;
    const wantCruisers = MAX_CRUISERS[st] || 0;
    this._ensurePool(wantOfficers, wantCruisers);

    const offSpeed = st === 1 ? 3.8 : st <= 3 ? 4.4 : st <= 5 ? 4.9 : 5.4;
    const fireInterval = st === 2 ? 2.4 : st === 3 ? 2.0 : st === 4 ? 1.6 : st === 5 ? 1.3 : 1.1;
    const bulletSpeed = st === 2 ? 24 : st === 3 ? 26 : st === 4 ? 28 : st === 5 ? 30 : 32;
    const spreadRad = st === 2 ? 0.14 : st === 3 ? 0.11 : st === 4 ? 0.08 : st === 5 ? 0.07 : 0.06;
    const shotDmg = st <= 2 ? 8 : st <= 4 ? 11 : 14;
    let spotted = false;
    let nearArrest = false;

    for (let i = 0; i < this.officers.length; i++) {
      const o = this.officers[i];
      const shouldBeActive = i < wantOfficers;
      if (!shouldBeActive) {
        if (o.active) {
          o.active = false;
          o.g.visible = false;
          o.gun.visible = false;
          if (o.beam) o.beam.visible = false;
          if (o.flashMesh) o.flashMesh.visible = false;
          o.aimT = 0;
        }
        o.respawnT = 0;
        continue;
      }

      if (!o.active && o.respawnT > 0) {
        o.respawnT = Math.max(0, o.respawnT - dt);
        continue;
      }

      const dP = o.active ? Math.hypot(P.x - o.x, P.z - o.z) : Infinity;
      if (!o.active || dP > 96) {
        const spot = pickSpawnSpot(P.x, P.z, SPAWN_MIN_R, SPAWN_MAX_R, false);
        o.x = spot.x;
        o.z = spot.z;
        o.y = elev(o.x, o.z);
        const targetHp = (o.isSwat && st >= 4) ? SWAT_HP : PATROL_HP;
        o.maxHp = targetHp;
        o.hp = targetHp;
        o.stunT = 0;
        o.hitFlashT = 0;
        if (o.flashMesh) o.flashMesh.visible = false;
        o.aimT = 0;
        o.batonCd = 0.5;
        if (o.beam) o.beam.visible = false;
        o.yaw = Math.atan2(this.lastKnown.x - o.x, this.lastKnown.z - o.z);
        o.active = true;
        o.g.visible = true;
        o.fireCd = 1.2 + i * 0.35;
      }

      if (o.hitFlashT > 0) {
        o.hitFlashT = Math.max(0, o.hitFlashT - dt);
        if (o.flashMesh) o.flashMesh.visible = o.hitFlashT > 0;
      }

      if (o.stunT > 0) {
        o.stunT = Math.max(0, o.stunT - dt);
        o.aimT = 0;
        if (o.beam) o.beam.visible = false;
        o.y = elev(o.x, o.z) + o.stunT * 0.55;
        o.g.position.set(o.x, o.y, o.z);
        continue;
      }

      o.gun.visible = st >= 2;
      const dist = Math.hypot(P.x - o.x, P.z - o.z) || 0.001;
      const seesPlayer = inSightCone(o.x, o.z, o.yaw, P.x, P.z, OFFICER_CONE_RANGE, OFFICER_CONE_COS, OFFICER_CLOSE_SENSE);
      if (seesPlayer) {
        spotted = true;
        this.lastKnown.x = P.x;
        this.lastKnown.z = P.z;
        this.lastKnownVeh = P.veh || null;
      }

      // Unspotted officers search around lastKnown (with gentle spread per officer), never magically homing to player
      const goalX = seesPlayer ? P.x : this.lastKnown.x + Math.cos(i * 2.1 + this.sirenT * 0.35) * 6;
      const goalZ = seesPlayer ? P.z : this.lastKnown.z + Math.sin(i * 2.1 + this.sirenT * 0.35) * 6;
      const gx = goalX - o.x;
      const gz = goalZ - o.z;
      const gDist = Math.hypot(gx, gz) || 0.001;
      const baseYaw = Math.atan2(gx, gz);
      let moveYaw = baseYaw;
      const aiming = st >= 2 && o.aimT > 0 && seesPlayer;
      const sp = aiming ? offSpeed * 0.25 : (seesPlayer ? (dist < 2.2 && !P.veh ? offSpeed * 0.85 : offSpeed + (o.isSwat && st >= 4 ? 0.3 : 0)) : offSpeed * 0.72);

      if (gDist > 1.35) {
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
        o.yaw = aiming ? baseYaw : moveYaw;
        o.g.userData.ph = (o.g.userData.ph || 0) + dt * sp * 3.2;
        swing(o.g, o.g.userData.ph, aiming ? 0.2 : 0.85);
      } else {
        o.yaw = seesPlayer ? baseYaw : o.yaw + dt * 1.1;
        swing(o.g, 0, 0);
      }
      o.g.position.set(o.x, o.y, o.z);
      o.g.rotation.y = o.yaw;

      // Check arrest proximity & non-lethal 1★ baton tap
      if (o.hitCd > 0) o.hitCd = Math.max(0, o.hitCd - dt);
      if (o.batonCd > 0) o.batonCd = Math.max(0, o.batonCd - dt);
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
        if (st === 1 && !P.veh && o.batonCd <= 0) {
          o.batonCd = 1.5;
          P.hurt(6, 0.55);
          Aud.bump(3.5);
          if (this._game) this._game.hud();
          if (P.hp <= 0) { this.respawn(); return; }
        }
      }

      // Armed response (2–6★): telegraphed aim beam (0.60 s) before firing slow visible bullet
      if (st >= 2 && dist > 3.2 && dist < 24 && seesPlayer) {
        if (o.aimT > 0) {
          o.aimT -= dt;
          if (o.beam) {
            o.beam.visible = true;
            o.beam.position.set(o.x, o.y + 1.15, o.z);
            o.beam.rotation.y = o.aimYaw;
            o.beam.scale.set(1, 1, Math.min(24, dist));
          }
          if (o.aimT <= 0) {
            if (o.beam) o.beam.visible = false;
            const spread = (Math.random() - 0.5) * 2 * spreadRad;
            const shotYaw = o.aimYaw + spread;
            const ux = Math.sin(shotYaw), uz = Math.cos(shotYaw);
            Dust.spawn(o.x + ux * 0.55, o.y + 1.35, o.z + uz * 0.55, ux * 12, 0.2, uz * 12, 'flame_hot');
            Aud.shot(Math.max(0.25, 1 - dist / 30));
            this._spawnEnemyShot(o.x + ux * 0.65, o.y + 1.25, o.z + uz * 0.65, shotYaw, bulletSpeed, shotDmg);
            o.fireCd = fireInterval + Math.random() * 0.55;
          }
        } else {
          if (o.beam) o.beam.visible = false;
          o.fireCd -= dt;
          if (o.fireCd <= 0) {
            o.aimT = AIM_TELEGRAPH_TIME;
            o.aimYaw = Math.atan2(P.x - o.x, P.z - o.z);
            if (o.beam) {
              o.beam.visible = true;
              o.beam.position.set(o.x, o.y + 1.15, o.z);
              o.beam.rotation.y = o.aimYaw;
              o.beam.scale.set(1, 1, Math.min(24, dist));
            }
          }
        }
      } else {
        o.aimT = 0;
        if (o.beam) o.beam.visible = false;
      }
    }

    if (nearArrest) {
      this.arrestT += dt;
      if (this.arrestT >= (P.veh ? 1.6 : 0.9)) {
        this.bust();
        return;
      }
    } else {
      this.arrestT = Math.max(0, this.arrestT - dt * 1.5);
    }

    // 2. Activate / maintain KLPD Police Cruisers (2–6★)
    const cMaxSp = st === 2 ? 11.4 : st === 3 ? 13.0 : st === 4 ? 14.6 : st === 5 ? 16.0 : 17.6;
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
        c.active = false;
        const idx = Veh.list.indexOf(c);
        if (idx >= 0) Veh.list.splice(idx, 1);
      }

      const dP = c.active ? Math.hypot(P.x - c.x, P.z - c.z) : Infinity;
      if (!c.active || dP > 110) {
        const spot = pickSpawnSpot(P.x, P.z, SPAWN_MIN_R, SPAWN_MAX_R, true);
        c.x = spot.x;
        c.z = spot.z;
        c.sx = spot.x;
        c.sz = spot.z;
        c.h = Math.atan2(this.lastKnown.x - c.x, this.lastKnown.z - c.z);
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

      if (c.drv) {
        c.active = false;
        continue;
      }

      if (c.lightBar) {
        for (let b = 0; b < c.lightBar.length; b++) {
          const lb = c.lightBar[b];
          const hot = (b % 2 === strobe);
          lb.mesh.material.color.setHex(hot ? (lb.baseHex === 0xd62828 ? 0xff4d4d : 0x56aaff) : lb.baseHex);
        }
      }

      const dist = Math.hypot(P.x - c.x, P.z - c.z) || 0.001;
      const seesPlayer = inSightCone(c.x, c.z, c.h, P.x, P.z, CRUISER_CONE_RANGE, CRUISER_CONE_COS, CRUISER_CLOSE_SENSE);
      if (seesPlayer) {
        spotted = true;
        this.lastKnown.x = P.x;
        this.lastKnown.z = P.z;
        this.lastKnownVeh = P.veh || null;
      }

      const targetX = seesPlayer ? P.x + P.vx * 0.4 : this.lastKnown.x + Math.cos(i * 1.9 + this.sirenT * 0.25) * 10;
      const targetZ = seesPlayer ? P.z + P.vz * 0.4 : this.lastKnown.z + Math.sin(i * 1.9 + this.sirenT * 0.25) * 10;
      let targetH = Math.atan2(targetX - c.x, targetZ - c.z);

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
      const targetSp = seesPlayer ? (dist < 6.5 && !P.veh ? 4.5 : cMaxSp) : cMaxSp * 0.65;
      const curSp = Math.hypot(c.vx, c.vz);
      const nextSp = curSp + (targetSp - curSp) * Math.min(1, dt * 3.0);
      c.vx = Math.sin(c.h) * nextSp;
      c.vz = Math.cos(c.h) * nextSp;
      Veh.move(c, dt);
      c.g.position.x = c.x;
      c.g.position.z = c.z;
      c.g.rotation.y = c.h - PI / 2;

      if (!P.veh && dist < 1.95 && nextSp > 3.5) {
        P.hurt(10, 0.55);
        if (this._game) this._game.hud();
        if (P.hp <= 0) { this.respawn(); return; }
      }
    }

    if (wantCruisers > 0 && Math.floor((this.sirenT - dt) * 1.4) !== Math.floor(this.sirenT * 1.4)) {
      let minDist = Infinity;
      let relApproach = 0;
      for (let i = 0; i < this.cruisers.length; i++) {
        const c = this.cruisers[i];
        if (!c.active) continue;
        const dx = P.x - c.x;
        const dz = P.z - c.z;
        const dd = Math.hypot(dx, dz) || 0.001;
        if (dd < minDist) {
          minDist = dd;
          const rvx = (c.vx || 0) - (P.vx || 0);
          const rvz = (c.vz || 0) - (P.vz || 0);
          relApproach = (rvx * dx + rvz * dz) / dd;
        }
      }
      if (minDist < 110) {
        Aud.sirenDoppler(minDist, relApproach, strobe === 0);
      }
    }

    // 3. GTA 4 Search Circle, GTA 6 Car Swap Heat Cooling & Flashing Escape Loop
    this.seenNow = spotted;
    if (st >= 6) {
      if (this.evading) {
        this.evading = false;
        this.evadeT = 0;
        if (this._game) this._game.hud();
      }
      return;
    }

    if (spotted) {
      this.outOfSightT = 0;
      this.carSwappedBonus = false;
      this.searchRadius = SEARCH_RADIUS[st] || 42;
      if (this.evading || this.evadeT > 0) {
        this.evading = false;
        this.evadeT = 0;
        if (this._game) this._game.hud();
      }
    } else {
      // GTA 6 vehicle heat cooling bonus: swapping cars out of sight cools heat & shrinks search circle
      if (P.veh && this.lastKnownVeh && P.veh !== this.lastKnownVeh && !this.carSwappedBonus) {
        this.carSwappedBonus = true;
        this.evadeT += 5.0;
        this.searchRadius = Math.max(24, Math.round(this.searchRadius * 0.8));
        toast('CAR SWAPPED — HEAT COOLED!');
      }

      this.outOfSightT += dt;
      if (!this.evading) {
        this.evading = true;
        if (this._game) this._game.hud();
      }
      const outsideCircle = Math.hypot(P.x - this.lastKnown.x, P.z - this.lastKnown.z) > this.searchRadius;
      this.evadeT += dt * (outsideCircle ? 2.2 : 1.0);
      if (this.evadeT >= this.clearDelay) {
        const bonus = 25 * st;
        Save.d.cash = (Save.d.cash || 0) + bonus;
        Save.store();
        this.reset();
        Aud.wantedChime(false);
        toast(`ESCAPED! +$${bonus}`);
      }
    }
  }
};
