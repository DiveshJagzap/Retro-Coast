import * as THREE from 'three';
import { Aud } from '../audio/audio.js';
import { CamC } from '../camera/camera.js';
import { Save } from '../core/save.js';
import { PI } from '../core/util.js';
import { cam, scene } from '../engine/renderer.js';
import { Game } from '../game/game.js';
import { Wanted } from '../game/wanted.js';
import { Missions } from '../missions/engine.js';
import { Controls, Pad } from '../input/controls.js';
import { In } from '../input/input.js';
import { NPC } from '../npc/npc.js';
import { FullMap } from '../ui/fullmap.js';
import { toast } from '../ui/ui.js';
import { Dust } from '../vehicles/dust.js';
import { Veh } from '../vehicles/vehicles.js';
import { elev, queryCols } from '../world/geometry.js';
import { Aim } from './aim.js';
import { P } from './player.js';
import { Weapons } from './weapons.js';

// Remade Stage 24 Combat Engine (Physical Projectiles + Swept Hit Detection + Arcade Juice)
// - Visible glowing flying bullet bolts & shotgun pellets (swept segment collision, never tunnels!)
// - Large crisp pixel muzzle flash star + additive warm ground light disc
// - Bouncing brass shell casings with gravity
// - Sweeping melee slash arcs (Fists jab & Bat wide swoosh)
// - Dynamic weapon spread bloom, arm recoil kick, micro screen shake, world-space & projected HUD hit markers
// - Buffered click/tap input (In.fireQueued) guarantees even a 1 ms click/tap ALWAYS fires!

const PROJ_POOL = 48;
const SHELL_POOL = 24;
const MARK_POOL = 12;

const PROJ_GEO = new THREE.BoxGeometry(1, 1, 1);
const SHELL_GEO = new THREE.BoxGeometry(0.11, 0.08, 0.20);
const FLASH_CORE_GEO = new THREE.BoxGeometry(0.55, 0.55, 0.55);
const FLASH_RAY_GEO = new THREE.BoxGeometry(1.35, 0.24, 0.24);
const FLASH_GROUND_GEO = new THREE.CircleGeometry(1.65, 12).rotateX(-PI / 2);
const MARK_BAR_GEO = new THREE.BoxGeometry(0.68, 0.14, 0.14);
const SLASH_GEO = new THREE.RingGeometry(0.75, 2.05, 10, 1, -0.75, 1.5).rotateX(-PI / 2);

const _projVec = new THREE.Vector3();

function segWallHit(x0, z0, x1, z1) {
  const dx = x1 - x0, dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (len < 1e-4) return null;
  const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
  const cols = queryCols(mx, mz, len * 0.5 + 1.5);
  const invX = Math.abs(dx) > 1e-6 ? 1 / dx : 1e9;
  const invZ = Math.abs(dz) > 1e-6 ? 1 / dz : 1e9;
  let best = 2;

  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if ((c.x1 - c.x0) < 0.7 && (c.z1 - c.z0) < 0.7) continue;
    let t1 = (c.x0 - x0) * invX;
    let t2 = (c.x1 - x0) * invX;
    let tmin = Math.min(t1, t2);
    let tmax = Math.max(t1, t2);

    t1 = (c.z0 - z0) * invZ;
    t2 = (c.z1 - z0) * invZ;
    tmin = Math.max(tmin, Math.min(t1, t2));
    tmax = Math.min(tmax, Math.max(t1, t2));

    if (tmax >= Math.max(0, tmin) && tmin >= 0 && tmin <= 1 && tmin < best) {
      best = tmin;
    }
  }
  if (best <= 1) return { t: best, x: x0 + dx * best, z: z0 + dz * best };
  return null;
}

function segCircleHit(x0, z0, x1, z1, cx, cz, r) {
  const dx = x1 - x0, dz = z1 - z0;
  const fx = x0 - cx, fz = z0 - cz;
  const a = dx * dx + dz * dz;
  if (a < 1e-6) {
    return (fx * fx + fz * fz <= r * r) ? 0 : -1;
  }
  const b = 2 * (fx * dx + fz * dz);
  const c = (fx * fx + fz * fz) - r * r;
  let disc = b * b - 4 * a * c;
  if (disc < 0) return -1;
  disc = Math.sqrt(disc);
  const t1 = (-b - disc) / (2 * a);
  if (t1 >= 0 && t1 <= 1) return t1;
  const t2 = (-b + disc) / (2 * a);
  if (t2 >= 0 && t2 <= 1) return 0;
  return -1;
}

function segVehicleOBB(x0, z0, x1, z1, v) {
  const halfL = (v.s ? (v.s.L || 4.4) : 4.4) * 0.52;
  const halfW = (v.s ? (v.s.W || 1.9) : 1.9) * 0.55;
  const fx = Math.sin(v.h), fz = Math.cos(v.h);
  const rx = Math.cos(v.h), rz = -Math.sin(v.h);

  const d0x = x0 - v.x, d0z = z0 - v.z;
  const d1x = x1 - v.x, d1z = z1 - v.z;
  const ox = d0x * rx + d0z * rz;
  const oz = d0x * fx + d0z * fz;
  const ex = d1x * rx + d1z * rz;
  const ez = d1x * fx + d1z * fz;
  const ldx = ex - ox, ldz = ez - oz;

  const invX = Math.abs(ldx) > 1e-6 ? 1 / ldx : 1e9;
  const invZ = Math.abs(ldz) > 1e-6 ? 1 / ldz : 1e9;
  let t1 = (-halfW - ox) * invX;
  let t2 = (halfW - ox) * invX;
  let tmin = Math.min(t1, t2);
  let tmax = Math.max(t1, t2);

  t1 = (-halfL - oz) * invZ;
  t2 = (halfL - oz) * invZ;
  tmin = Math.max(tmin, Math.min(t1, t2));
  tmax = Math.min(tmax, Math.max(t1, t2));

  if (tmax >= Math.max(0, tmin) && tmin <= 1 && tmax >= 0) {
    return Math.max(0, tmin);
  }
  return -1;
}

function angleDiff(a, b) {
  return Math.abs(((a - b + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI);
}

export const Combat = {
  cd: 0,
  noiseCd: 0,
  emptyCd: 0,
  recoilT: 0,
  swingT: 0,
  swingDur: 0.2,
  swingDir: 1,
  bloom: 0,
  hudHitT: 0,
  hudHitX: 0,
  hudHitZ: 0,
  hudHitY: 1.5,
  shotsFired: 0,
  hitsLanded: 0,
  lastWeapon: null,
  lastHit: null,

  _inited: false,
  _flash: null,
  _flashGnd: null,
  _flashT: 0,
  _flashLife: 0.09,
  _flashScale: 1,
  _slash: null,
  _slashT: 0,
  _slashDur: 0.16,
  _projs: [],
  _projIdx: 0,
  _shells: [],
  _shellIdx: 0,
  _marks: [],
  _markIdx: 0,

  init() {
    if (this._inited) return;
    this._inited = true;

    // Crisp bright pixel muzzle flash star
    const fg = new THREE.Group();
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xfffce0, transparent: true, opacity: 1, depthWrite: false });
    const rayMat = new THREE.MeshBasicMaterial({ color: 0xffb703, transparent: true, opacity: 0.96, depthWrite: false });
    const core = new THREE.Mesh(FLASH_CORE_GEO, coreMat);
    const r1 = new THREE.Mesh(FLASH_RAY_GEO, rayMat);
    const r2 = new THREE.Mesh(FLASH_RAY_GEO, rayMat);
    r2.rotation.z = PI / 2;
    const r3 = new THREE.Mesh(FLASH_RAY_GEO, rayMat);
    r3.rotation.y = PI / 2;
    [core, r1, r2, r3].forEach(m => { m.castShadow = false; m.receiveShadow = false; fg.add(m); });
    fg.visible = false;
    fg.userData = { coreMat, rayMat };
    scene.add(fg);
    this._flash = fg;

    // Warm ground muzzle glow disc so shots light the road visibly!
    const gMat = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const gDisc = new THREE.Mesh(FLASH_GROUND_GEO, gMat);
    gDisc.visible = false;
    gDisc.castShadow = false;
    scene.add(gDisc);
    this._flashGnd = gDisc;

    // Melee slash swoosh arc
    const slashMat = new THREE.MeshBasicMaterial({
      color: 0xfff3b0,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const slash = new THREE.Mesh(SLASH_GEO, slashMat);
    slash.visible = false;
    slash.castShadow = false;
    scene.add(slash);
    this._slash = slash;

    // Pooled physical bullet projectiles (bright glowing streak + core!)
    for (let i = 0; i < PROJ_POOL; i++) {
      const m = new THREE.Mesh(
        PROJ_GEO,
        new THREE.MeshBasicMaterial({ color: 0xfff3a8, transparent: true, opacity: 1, depthWrite: false })
      );
      m.visible = false;
      m.castShadow = false;
      m.receiveShadow = false;
      scene.add(m);
      this._projs.push({
        active: false, m,
        x: 0, y: 0, z: 0, ux: 0, uz: 1,
        speed: 55, dist: 0, maxDist: 28,
        dmg: 25, vehDmg: 15, knock: 4,
        weaponId: 'pistol', pelletIdx: 0, isHeavy: false,
        hitVehIds: null
      });
    }

    // Pooled bouncing golden shell casings
    const shMat = new THREE.MeshBasicMaterial({ color: 0xf9c74f });
    for (let i = 0; i < SHELL_POOL; i++) {
      const m = new THREE.Mesh(SHELL_GEO, shMat);
      m.visible = false;
      m.castShadow = false;
      scene.add(m);
      this._shells.push({ active: false, m, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 0.65, bounced: false });
    }

    // Pooled world-space X hit markers
    for (let i = 0; i < MARK_POOL; i++) {
      const grp = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color: 0xfff8d6, transparent: true, opacity: 1, depthWrite: false });
      const b1 = new THREE.Mesh(MARK_BAR_GEO, mat);
      const b2 = new THREE.Mesh(MARK_BAR_GEO, mat);
      b1.rotation.z = PI / 4;
      b2.rotation.z = -PI / 4;
      b1.castShadow = b2.castShadow = false;
      grp.add(b1, b2);
      grp.rotation.y = PI / 4;
      grp.visible = false;
      scene.add(grp);
      this._marks.push({ grp, mat, age: 0, life: 0.28 });
    }
  },

  reset() {
    this.cd = 0;
    this.noiseCd = 0;
    this.emptyCd = 0;
    this.recoilT = 0;
    this.swingT = 0;
    this.bloom = 0;
    this.hudHitT = 0;
    this._flashT = 0;
    this._slashT = 0;
    this.lastHit = null;
    if (this._flash) this._flash.visible = false;
    if (this._flashGnd) this._flashGnd.visible = false;
    if (this._slash) this._slash.visible = false;
    this._projs.forEach(p => { p.active = false; p.m.visible = false; });
    this._shells.forEach(s => { s.active = false; s.m.visible = false; });
    this._marks.forEach(k => { k.grp.visible = false; });
    this._setHudHit(false, false);
  },

  _setHudHit(on, heavy = false) {
    const el = typeof document !== 'undefined' ? document.getElementById('hitmark') : null;
    if (!el) return;
    el.classList.toggle('on', Boolean(on));
    el.classList.toggle('heavy', Boolean(on && heavy));
    if (on && cam) {
      try {
        _projVec.set(this.hudHitX, this.hudHitY, this.hudHitZ).project(cam);
        if (Number.isFinite(_projVec.x) && Number.isFinite(_projVec.y)) {
          const sx = (_projVec.x * 0.5 + 0.5) * 100;
          const sy = (-_projVec.y * 0.5 + 0.5) * 100;
          el.style.left = Math.max(8, Math.min(92, sx)) + '%';
          el.style.top = Math.max(8, Math.min(92, sy)) + '%';
        }
      } catch (e) {}
    }
  },

  _spawnFlash(x, y, z, yaw, scale = 1, gndY = 0.14) {
    if (this._flash) {
      this._flash.visible = true;
      this._flash.position.set(x, y, z);
      this._flash.rotation.set(Math.random() * 0.7, yaw, Math.random() * PI);
      this._flashScale = scale;
      this._flash.scale.setScalar(scale);
      this._flashLife = 0.075 + scale * 0.024;
      this._flashT = this._flashLife;
      this._flash.userData.coreMat.opacity = 1;
      this._flash.userData.rayMat.opacity = 0.96;
    }
    if (this._flashGnd) {
      this._flashGnd.visible = true;
      this._flashGnd.position.set(x, gndY, z);
      this._flashGnd.scale.setScalar(0.85 + scale * 0.6);
      this._flashGnd.material.opacity = 0.42;
    }
  },

  _spawnShell(x, y, z, rx, rz, bx, bz) {
    if (!this._shells.length) return;
    const s = this._shells[this._shellIdx];
    this._shellIdx = (this._shellIdx + 1) % SHELL_POOL;
    s.active = true;
    s.m.visible = true;
    s.x = x; s.y = y; s.z = z;
    const sideSpd = 2.6 + Math.random() * 1.4;
    s.vx = rx * sideSpd - bx * (0.4 + Math.random() * 0.5);
    s.vy = 2.8 + Math.random() * 1.0;
    s.vz = rz * sideSpd - bz * (0.4 + Math.random() * 0.5);
    s.age = 0;
    s.life = 0.65;
    s.bounced = false;
    s.m.position.set(x, y, z);
  },

  _spawnProjectile(x, y, z, ux, uz, w, pelletIdx = 0) {
    if (!this._projs.length) return;
    const p = this._projs[this._projIdx];
    this._projIdx = (this._projIdx + 1) % PROJ_POOL;
    p.active = true;
    p.x = x; p.y = y; p.z = z;
    p.ux = ux; p.uz = uz;
    p.speed = w.speed || 52;
    p.dist = 0;
    p.maxDist = w.range || 24;
    p.dmg = w.damage;
    p.vehDmg = w.vehDmg || Math.round(w.damage * 0.6);
    p.knock = w.knock || 4;
    p.weaponId = w.id;
    p.pelletIdx = pelletIdx;
    p.isHeavy = w.id === 'revolver' || w.id === 'shotgun' || w.id === 'rifle';

    const streakLen = w.id === 'shotgun' ? 1.15 : w.id === 'smg' ? 1.5 : w.id === 'revolver' ? 2.1 : 1.9;
    const thick = w.tracerW || 0.24;
    p.m.visible = true;
    p.m.scale.set(thick, thick * 0.9, streakLen);
    p.m.material.color.setHex(w.tracerCol || 0xfff3a8);
    p.m.rotation.set(0, Math.atan2(ux, uz), 0);
    p.m.position.set(x + ux * streakLen * 0.35, y, z + uz * streakLen * 0.35);
  },

  _spawnHitMark(x, y, z, color = 0xfff8d6, heavy = false) {
    if (this._marks.length) {
      const k = this._marks[this._markIdx];
      this._markIdx = (this._markIdx + 1) % MARK_POOL;
      k.grp.visible = true;
      k.grp.position.set(x, y, z);
      k.grp.scale.setScalar(heavy ? 1.45 : 1.0);
      k.mat.color.setHex(color);
      k.mat.opacity = 1;
      k.age = 0;
      k.life = heavy ? 0.32 : 0.22;
    }
    this.hudHitX = x;
    this.hudHitY = y;
    this.hudHitZ = z;
    this.hudHitT = heavy ? 0.22 : 0.16;
    this._setHudHit(true, heavy);
    this.hitsLanded++;
  },

  _fireMelee(w, yaw, py) {
    const ux = Math.sin(yaw), uz = Math.cos(yaw);
    const halfArc = w.spread * 0.5;
    let anyHit = false;
    let heavyHit = false;

    // Visible sweeping melee slash arc in front of player
    if (this._slash) {
      this._slash.visible = true;
      this._slash.position.set(P.x + ux * 0.5, py + 1.05, P.z + uz * 0.5);
      this._slash.rotation.set(0, yaw - PI / 2, 0);
      const sc = w.id === 'bat' ? 1.25 : 0.78;
      this._slash.scale.set(sc, 1, sc);
      this._slash.material.color.setHex(w.id === 'bat' ? 0xf9c74f : 0xfff8d6);
      this._slash.material.opacity = 0.92;
      this._slashDur = w.id === 'bat' ? 0.20 : 0.13;
      this._slashT = this._slashDur;
    }

    // Officers
    const officers = Wanted.officers || [];
    for (let i = 0; i < officers.length; i++) {
      const o = officers[i];
      if (!o || !o.active) continue;
      const dx = o.x - P.x, dz = o.z - P.z;
      const d = Math.hypot(dx, dz);
      if (d > w.range + 0.55) continue;
      const ang = d > 0.05 ? Math.atan2(dx, dz) : yaw;
      if (angleDiff(ang, yaw) > halfArc && d > 1.1) continue;
      const inv = d > 0.05 ? 1 / d : 1;
      const res = Wanted.hitOfficer(o, w.damage, dx * inv * w.knock, dz * inv * w.knock);
      Dust.spawn(o.x, o.y + 1.25, o.z, dx * inv * 2.4, 1.5, dz * inv * 2.4, 'hit_puff');
      this._spawnHitMark(o.x, o.y + 1.65, o.z, res.downed ? 0xff5a36 : 0xfff8d6, res.downed || w.id === 'bat');
      if (res.downed) { Save.d.cash = (Save.d.cash || 0) + 25; Game.hud(); toast('OFFICER DOWN +$25'); }
      anyHit = true;
      heavyHit = heavyHit || res.downed || w.id === 'bat';
      this.lastHit = { type: 'officer', dmg: w.damage, x: o.x, z: o.z };
    }

    // Mission Targets (e.g. Stage 27 debtors)
    const mTargets = Missions.targets || [];
    for (let i = 0; i < mTargets.length; i++) {
      const mt = mTargets[i];
      if (!mt || !mt.active) continue;
      const dx = mt.x - P.x, dz = mt.z - P.z;
      const d = Math.hypot(dx, dz);
      if (d > w.range + 0.6) continue;
      const ang = d > 0.05 ? Math.atan2(dx, dz) : yaw;
      if (angleDiff(ang, yaw) > halfArc && d > 1.15) continue;
      const inv = d > 0.05 ? 1 / d : 1;
      const res = Missions.hitTarget(mt, w.damage, dx * inv * w.knock, dz * inv * w.knock);
      if (res.hit) {
        Dust.spawn(mt.x, (mt.y || 0) + 1.25, mt.z, dx * inv * 2.3, 1.4, dz * inv * 2.3, 'hit_puff');
        this._spawnHitMark(mt.x, (mt.y || 0) + 1.65, mt.z, res.downed ? 0xff5a36 : 0xfff8d6, res.downed || w.id === 'bat');
        anyHit = true;
        heavyHit = heavyHit || res.downed || w.id === 'bat';
        this.lastHit = { type: 'mission_target', dmg: w.damage, x: mt.x, z: mt.z };
      }
    }

    // NPCs
    const npcs = NPC.list || [];
    for (let i = 0; i < npcs.length; i++) {
      const n = npcs[i];
      if (!n || n.special) continue;
      const dx = n.x - P.x, dz = n.z - P.z;
      const d = Math.hypot(dx, dz);
      if (d > w.range + 0.55) continue;
      const ang = d > 0.05 ? Math.atan2(dx, dz) : yaw;
      if (angleDiff(ang, yaw) > halfArc && d > 1.1) continue;
      const inv = d > 0.05 ? 1 / d : 1;
      const res = NPC.hitNpc(n, w.damage, dx * inv * w.knock, dz * inv * w.knock);
      if (res) {
        Dust.spawn(n.x, n.y + 1.2, n.z, dx * inv * 2.2, 1.3, dz * inv * 2.2, 'hit_puff');
        this._spawnHitMark(n.x, n.y + 1.65, n.z, w.id === 'bat' ? 0xf9c74f : 0xfff8d6, w.id === 'bat');
        anyHit = true;
        heavyHit = heavyHit || w.id === 'bat';
        this.lastHit = { type: 'npc', dmg: w.damage, x: n.x, z: n.z };
        if (Game.playing) Game.triggerCrime(n.isCop ? 'HIT OFFICER' : 'HIT PEDESTRIAN', n.x, n.z);
      }
    }

    // Vehicles
    const vehs = Veh.list || [];
    for (let i = 0; i < vehs.length; i++) {
      const v = vehs[i];
      if (!v) continue;
      const t = segVehicleOBB(P.x, P.z, P.x + ux * (w.range + 0.6), P.z + uz * (w.range + 0.6), v);
      if (t < 0) continue;
      const hx = P.x + ux * (w.range + 0.6) * t;
      const hz = P.z + uz * (w.range + 0.6) * t;
      const wasFire = Boolean(v.onFire);
      Veh.damage(v, w.vehDmg);
      v.vx += ux * 0.9;
      v.vz += uz * 0.9;
      Dust.spawn(hx, py + 0.95, hz, -ux * 2.8, 1.9, -uz * 2.8, 'spark');
      this._spawnHitMark(hx, py + 1.35, hz, !wasFire && v.onFire ? 0xff5a36 : 0xf9c74f, w.id === 'bat' || (!wasFire && v.onFire));
      anyHit = true;
      this.lastHit = { type: 'vehicle', name: v.name, dmg: w.vehDmg, x: hx, z: hz };
      break;
    }

    // Crisp forward lunge
    const nx = P.x + ux * 0.18, nz = P.z + uz * 0.18;
    if (P.ok(nx, nz)) { P.x = nx; P.z = nz; }

    this.swingDur = w.id === 'bat' ? 0.24 : 0.16;
    this.swingT = this.swingDur;
    this.swingDir *= -1;
    this.recoilT = w.recoil;
    CamC.shake(anyHit ? w.shake * 1.45 : w.shake * 0.65, w.shakeDur);
    Aud.weaponSfx(w.sfx, 1);
    if (anyHit) {
      Aud.hitMarker(heavyHit);
      Controls.haptic(heavyHit ? 16 : 10);
    }
    return anyHit;
  },

  _fireRanged(w, yaw, py) {
    const baseUx = Math.sin(yaw), baseUz = Math.cos(yaw);
    const rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const fwd = w.muzzleFwd || 1.15;
    const mx = P.x + baseUx * fwd + rx * 0.30;
    const mz = P.z + baseUz * fwd + rz * 0.30;
    const my = py + 1.12;

    // Bright muzzle flash star + warm ground light disc
    this._spawnFlash(mx, my, mz, yaw, w.flashScale || 1.25, py + 0.12);
    // Smoke puff from barrel
    Dust.spawn(mx, my, mz, baseUx * 2.2 + (Math.random() - 0.5), 0.7, baseUz * 2.2 + (Math.random() - 0.5), 'impact');
    // Bouncing brass shell casing ejected to the right
    this._spawnShell(P.x + baseUx * 0.55 + rx * 0.35, my + 0.08, P.z + baseUz * 0.55 + rz * 0.35, rx, rz, baseUx, baseUz);

    const spreadNow = (w.spread || 0.04) + this.bloom;
    const pellets = w.pellets || 1;
    for (let p = 0; p < pellets; p++) {
      const jitter = pellets > 1
        ? ((p / Math.max(1, pellets - 1)) - 0.5) * spreadNow * 0.92 + (Math.random() - 0.5) * 0.06
        : (Math.random() - 0.5) * spreadNow;
      const pyaw = yaw + jitter;
      this._spawnProjectile(mx, my, mz, Math.sin(pyaw), Math.cos(pyaw), w, p);
    }

    // Dynamic spread bloom buildup during rapid fire
    this.bloom = Math.min(0.24, this.bloom + (w.bloom || 0.03));

    // Gentle tactile player kickback
    const kickBack = w.id === 'shotgun' ? 0.20 : w.id === 'revolver' ? 0.10 : w.id === 'rifle' ? 0.04 : 0.025;
    const bx = P.x - baseUx * kickBack, bz = P.z - baseUz * kickBack;
    if (P.ok(bx, bz)) { P.x = bx; P.z = bz; }

    this.recoilT = w.recoil;
    CamC.shake(w.shake, w.shakeDur);
    Aud.weaponSfx(w.sfx, 1);
    Controls.haptic(w.id === 'shotgun' ? 14 : w.id === 'revolver' ? 10 : 5);

    // Witness panic & gunshot wanted heat (gentle cooldown so SMG doesn't spam)
    if (w.noise > 0 && this.noiseCd <= 0) {
      this.noiseCd = 0.72;
      NPC.alert(P.x, P.z, 'GUNSHOT', w.noise);
      if (Game.playing) {
        Wanted.reportCrime('GUNSHOT', P.x, P.z, { radius: w.noise });
        Game.wanted = Wanted.stars;
        Game.hud();
      }
    }
    return true;
  },

  _stepProjectiles(dt) {
    const officers = Wanted.officers || [];
    const npcs = NPC.list || [];
    const vehs = Veh.list || [];
    let hitNpcCrime = null;

    for (let i = 0; i < this._projs.length; i++) {
      const p = this._projs[i];
      if (!p.active) continue;
      const step = p.speed * dt;
      const nx = p.x + p.ux * step;
      const nz = p.z + p.uz * step;

      let bestT = 2;
      let kind = 'none';
      let target = null;

      // 1. Walls
      const wh = segWallHit(p.x, p.z, nx, nz);
      if (wh && wh.t < bestT) {
        bestT = wh.t;
        kind = 'wall';
      }

      // 2. Vehicles
      for (let j = 0; j < vehs.length; j++) {
        const v = vehs[j];
        if (!v) continue;
        const vt = segVehicleOBB(p.x, p.z, nx, nz, v);
        if (vt >= 0 && vt < bestT) {
          bestT = vt;
          kind = 'vehicle';
          target = v;
        }
      }

      // 3. Wanted Officers
      for (let j = 0; j < officers.length; j++) {
        const o = officers[j];
        if (!o || !o.active) continue;
        const ot = segCircleHit(p.x, p.z, nx, nz, o.x, o.z, 0.65);
        if (ot >= 0 && ot < bestT) {
          bestT = ot;
          kind = 'officer';
          target = o;
        }
      }

      // 3b. Mission Targets (e.g. Stage 27 debtors)
      const mTargets = Missions.targets || [];
      for (let j = 0; j < mTargets.length; j++) {
        const mt = mTargets[j];
        if (!mt || !mt.active) continue;
        const mtt = segCircleHit(p.x, p.z, nx, nz, mt.x, mt.z, 0.68);
        if (mtt >= 0 && mtt < bestT) {
          bestT = mtt;
          kind = 'mission_target';
          target = mt;
        }
      }

      // 4. Civilians
      for (let j = 0; j < npcs.length; j++) {
        const n = npcs[j];
        if (!n || n.special) continue;
        const nt = segCircleHit(p.x, p.z, nx, nz, n.x, n.z, 0.58);
        if (nt >= 0 && nt < bestT) {
          bestT = nt;
          kind = 'npc';
          target = n;
        }
      }

      if (kind !== 'none') {
        const hx = p.x + (nx - p.x) * bestT;
        const hz = p.z + (nz - p.z) * bestT;
        p.active = false;
        p.m.visible = false;

        if (kind === 'wall') {
          Dust.spawn(hx - p.ux * 0.14, p.y, hz - p.uz * 0.14, -p.ux * 1.8, 1.4, -p.uz * 1.8, 'impact');
          Dust.spawn(hx - p.ux * 0.14, p.y, hz - p.uz * 0.14, -p.ux * 2.8, 2.0, -p.uz * 2.8, 'spark');
        } else if (kind === 'vehicle' && target) {
          const wasFire = Boolean(target.onFire);
          Veh.damage(target, p.vehDmg);
          const push = p.weaponId === 'shotgun' ? 1.1 : p.weaponId === 'revolver' ? 0.65 : 0.3;
          target.vx += p.ux * push;
          target.vz += p.uz * push;
          Dust.spawn(hx, p.y, hz, -p.ux * 3.0 + (Math.random() - 0.5), 2.1, -p.uz * 3.0 + (Math.random() - 0.5), 'spark');
          const ignited = !wasFire && Boolean(target.onFire);
          if (p.pelletIdx === 0 || ignited) {
            this._spawnHitMark(hx, p.y + 0.35, hz, ignited ? 0xff5a36 : 0xf9c74f, ignited || p.isHeavy);
            Aud.hitMarker(ignited || p.isHeavy);
          }
          this.lastHit = { type: 'vehicle', name: target.name, dmg: p.vehDmg, x: hx, z: hz };
        } else if (kind === 'officer' && target) {
          const kAmt = p.knock * (p.weaponId === 'shotgun' ? 0.45 : 1);
          const res = Wanted.hitOfficer(target, p.dmg, p.ux * kAmt, p.uz * kAmt);
          Dust.spawn(hx, target.y + 1.2, hz, p.ux * 2.2, 1.4, p.uz * 2.2, 'hit_puff');
          if (p.pelletIdx === 0 || res.downed) {
            this._spawnHitMark(hx, target.y + 1.65, hz, res.downed ? 0xff5a36 : 0xfff8d6, res.downed || p.isHeavy);
            Aud.hitMarker(res.downed || p.isHeavy);
          }
          if (res.downed) { Save.d.cash = (Save.d.cash || 0) + 25; Game.hud(); toast('OFFICER DOWN +$25'); }
          this.lastHit = { type: 'officer', dmg: p.dmg, x: target.x, z: target.z };
        } else if (kind === 'mission_target' && target) {
          const kAmt = p.knock * (p.weaponId === 'shotgun' ? 0.45 : 1);
          const res = Missions.hitTarget(target, p.dmg, p.ux * kAmt, p.uz * kAmt);
          Dust.spawn(hx, (target.y || 0) + 1.2, hz, p.ux * 2.2, 1.4, p.uz * 2.2, 'hit_puff');
          if (p.pelletIdx === 0 || res.downed) {
            this._spawnHitMark(hx, (target.y || 0) + 1.65, hz, res.downed ? 0xff5a36 : 0xfff8d6, res.downed || p.isHeavy);
            Aud.hitMarker(res.downed || p.isHeavy);
          }
          this.lastHit = { type: 'mission_target', dmg: p.dmg, x: target.x, z: target.z };
        } else if (kind === 'npc' && target) {
          const kAmt = p.knock * (p.weaponId === 'shotgun' ? 0.45 : 1);
          NPC.hitNpc(target, p.dmg, p.ux * kAmt, p.uz * kAmt);
          Dust.spawn(hx, target.y + 1.2, hz, p.ux * 2.2, 1.3, p.uz * 2.2, 'hit_puff');
          if (p.pelletIdx === 0) {
            this._spawnHitMark(hx, target.y + 1.65, hz, 0xfff8d6, p.isHeavy);
            Aud.hitMarker(p.isHeavy);
          }
          hitNpcCrime = target;
          this.lastHit = { type: 'npc', dmg: p.dmg, x: target.x, z: target.z };
        }
        continue;
      }

      p.x = nx;
      p.z = nz;
      p.dist += step;
      if (p.dist >= p.maxDist) {
        p.active = false;
        p.m.visible = false;
        continue;
      }
      p.m.position.set(p.x, p.y, p.z);
    }

    if (hitNpcCrime && Game.playing) {
      Game.triggerCrime(hitNpcCrime.isCop ? 'HIT OFFICER' : 'HIT PEDESTRIAN', hitNpcCrime.x, hitNpcCrime.z);
    }
  },

  fireOnce() {
    this.init();
    if (!Game.playing || Game.paused || FullMap.isOpen || P.veh || Weapons.deckOpen) return false;
    const w = Weapons.current();
    if (!w) return false;

    if (!w.infinite) {
      if (Weapons.reloading) return false;
      if (!Weapons.consumeAmmo(w.id, 1)) {
        if (Weapons.getReserve(w.id) > 0) {
          Weapons.startReload();
          toast(`RELOADING ${w.name}...`);
          return false;
        }
        if (this.emptyCd <= 0) {
          this.emptyCd = 0.34;
          Aud.emptyClick();
          toast(`${w.name} EMPTY`);
        }
        return false;
      }
    }

    this.cd = w.rate;
    this.shotsFired++;
    this.lastWeapon = w.id;
    const yaw = Aim.active ? Aim.yaw : P.yaw;
    P.yaw = yaw;
    const py = elev(P.x, P.z);

    if (w.melee) return this._fireMelee(w, yaw, py);
    return this._fireRanged(w, yaw, py);
  },

  update(dt) {
    this.init();
    Weapons.updateReload(dt);
    if (this.cd > 0) this.cd = Math.max(0, this.cd - dt);
    if (this.noiseCd > 0) this.noiseCd = Math.max(0, this.noiseCd - dt);
    if (this.emptyCd > 0) this.emptyCd = Math.max(0, this.emptyCd - dt);
    if (this.bloom > 0) this.bloom = Math.max(0, this.bloom - dt * 0.42);

    // Step flying projectiles!
    this._stepProjectiles(dt);

    // Animate bouncing brass shells
    for (let i = 0; i < this._shells.length; i++) {
      const s = this._shells[i];
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.life) { s.active = false; s.m.visible = false; continue; }
      s.vy -= 14 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      if (s.y < 0.14) {
        s.y = 0.14;
        if (!s.bounced) { s.vy = -s.vy * 0.38; s.vx *= 0.5; s.vz *= 0.5; s.bounced = true; }
        else { s.vy = 0; s.vx *= 0.8; s.vz *= 0.8; }
      }
      s.m.position.set(s.x, s.y, s.z);
      s.m.rotation.x += dt * 16;
      s.m.rotation.y += dt * 11;
    }

    // Animate muzzle flash star + ground light disc
    if (this._flashT > 0) {
      this._flashT = Math.max(0, this._flashT - dt);
      if (this._flashT <= 0) {
        if (this._flash) this._flash.visible = false;
        if (this._flashGnd) this._flashGnd.visible = false;
      } else {
        const k = this._flashT / (this._flashLife || 0.09);
        if (this._flash) {
          this._flash.scale.setScalar(this._flashScale * (0.65 + 0.55 * k));
          this._flash.userData.coreMat.opacity = k;
          this._flash.userData.rayMat.opacity = k * 0.94;
        }
        if (this._flashGnd) {
          this._flashGnd.material.opacity = k * 0.42;
        }
      }
    }

    // Animate melee slash arc
    if (this._slashT > 0 && this._slash) {
      this._slashT = Math.max(0, this._slashT - dt);
      if (this._slashT <= 0) this._slash.visible = false;
      else {
        const p = 1 - this._slashT / (this._slashDur || 0.16);
        this._slash.rotation.y += dt * 11 * this.swingDir;
        this._slash.material.opacity = (1 - p) * 0.92;
      }
    }

    // Animate world-space hit markers
    for (let i = 0; i < this._marks.length; i++) {
      const k = this._marks[i];
      if (!k.grp.visible) continue;
      k.age += dt;
      if (k.age >= k.life) { k.grp.visible = false; continue; }
      const p = k.age / k.life;
      k.grp.position.y += dt * 0.9;
      k.grp.scale.setScalar(1 + p * 0.65);
      k.mat.opacity = 1 - p;
    }

    // Fade 2D HUD hit marker
    if (this.hudHitT > 0) {
      this.hudHitT = Math.max(0, this.hudHitT - dt);
      if (this.hudHitT <= 0) this._setHudHit(false, false);
    }

    // Decay arm recoil & melee swing
    if (this.recoilT > 0) this.recoilT = Math.max(0, this.recoilT - dt * 2.5);
    if (this.swingT > 0) this.swingT = Math.max(0, this.swingT - dt);

    const ar = P.g && P.g.userData ? P.g.userData.AR : null;
    if (ar && !P.veh) {
      if (this.swingT > 0) {
        const p = 1 - this.swingT / (this.swingDur || 0.2);
        ar.rotation.x = -PI * 0.56 - Math.sin(p * PI) * 0.85;
        ar.rotation.y = this.swingDir * Math.sin(p * PI) * 0.95;
      } else {
        ar.rotation.x -= this.recoilT * 0.88;
        ar.rotation.y *= Math.max(0, 1 - dt * 18);
      }
    }

    // Check buffered click/tap PLUS held trigger!
    const queued = Boolean(In.fireQueued);
    const held = Boolean(In.fire || In.k.KeyF || In.k.FireBtn || Pad.fire);
    if (queued && this.cd <= 0 && Game.playing && !Game.paused && !FullMap.isOpen && !P.veh && !Weapons.deckOpen) {
      In.fireQueued = false;
      this.fireOnce();
    } else if (held && this.cd <= 0 && Game.playing && !Game.paused && !FullMap.isOpen && !P.veh && !Weapons.deckOpen) {
      In.fireQueued = false;
      this.fireOnce();
    }
  }
};
