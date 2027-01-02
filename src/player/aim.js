import * as THREE from 'three';
import { Save } from '../core/save.js';
import { PI } from '../core/util.js';
import { cam, scene } from '../engine/renderer.js';
import { Wanted } from '../game/wanted.js';
import { NPC } from '../npc/npc.js';
import { Veh } from '../vehicles/vehicles.js';
import { queryCols } from '../world/geometry.js';

// Stage X2: 16-Direction Snapped Aiming + Target-Aware Sightline (Decoupled from Fire)
// - Divides full 360° into 16 discrete sectors (22.5° / π/8)
// - Desktop: orthographic cursor ground-plane raycast
// - Mobile: twin-stick right aim pad aims only (never auto-fires; SHOOT button fires)
// - Sightline & reticle recolor live: cream (clear), amber (vehicle), coral-red (NPC/officer)

export const AIM_SECTORS = 16;
export const SECTOR_STEP = (2 * PI) / AIM_SECTORS;

export function snapAimAngle(rawYaw) {
  let a = ((rawYaw % (2 * PI)) + 2 * PI) % (2 * PI);
  const sector = Math.round(a / SECTOR_STEP) % AIM_SECTORS;
  let yaw = sector * SECTOR_STEP;
  if (yaw > PI) yaw -= 2 * PI;
  return { sector, yaw };
}

const _ray = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const LINE_MAX = 8.4;

function rayWallDist(x0, z0, ux, uz, maxD) {
  const mx = x0 + ux * maxD * 0.5;
  const mz = z0 + uz * maxD * 0.5;
  const cols = queryCols(mx, mz, maxD * 0.5 + 1.5);
  const invX = Math.abs(ux) > 1e-6 ? 1 / ux : 1e9;
  const invZ = Math.abs(uz) > 1e-6 ? 1 / uz : 1e9;
  let best = maxD;

  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if ((c.x1 - c.x0) < 0.9 && (c.z1 - c.z0) < 0.9) continue;
    let t1 = (c.x0 - x0) * invX;
    let t2 = (c.x1 - x0) * invX;
    let tmin = Math.min(t1, t2);
    let tmax = Math.max(t1, t2);

    t1 = (c.z0 - z0) * invZ;
    t2 = (c.z1 - z0) * invZ;
    tmin = Math.max(tmin, Math.min(t1, t2));
    tmax = Math.min(tmax, Math.max(t1, t2));

    if (tmax >= Math.max(0.25, tmin) && tmin > 0.25 && tmin < best) {
      best = tmin;
    }
  }
  return best;
}

function scanTarget(x0, z0, ux, uz, maxD) {
  let bestD = maxD;
  let lock = 'none';

  // Officers
  const officers = Wanted.officers || [];
  for (let i = 0; i < officers.length; i++) {
    const o = officers[i];
    if (!o || !o.active) continue;
    const fx = o.x - x0, fz = o.z - z0;
    const p = fx * ux + fz * uz;
    if (p < 0.2 || p > bestD) continue;
    if ((fx * fx + fz * fz) - p * p <= 0.72 * 0.72) { bestD = p; lock = 'enemy'; }
  }

  // NPCs
  const npcs = NPC.list || [];
  for (let i = 0; i < npcs.length; i++) {
    const n = npcs[i];
    if (!n || n.special) continue;
    const fx = n.x - x0, fz = n.z - z0;
    const p = fx * ux + fz * uz;
    if (p < 0.2 || p > bestD) continue;
    if ((fx * fx + fz * fz) - p * p <= 0.62 * 0.62) { bestD = p; lock = 'enemy'; }
  }

  // Vehicles
  const vehs = Veh.list || [];
  for (let i = 0; i < vehs.length; i++) {
    const v = vehs[i];
    if (!v || v.wrecked) continue;
    const fx = v.x - x0, fz = v.z - z0;
    const p = fx * ux + fz * uz;
    const r = v.s ? Math.max(v.s.W || 1.9, (v.s.L || 4.2) * 0.45) * 0.55 : 1.4;
    if (p < 0.2 || p > bestD) continue;
    if ((fx * fx + fz * fz) - p * p <= r * r) { bestD = p; lock = 'vehicle'; }
  }

  return { dist: bestD, lock };
}

export const Aim = {
  sectors: AIM_SECTORS,
  sector: 0,
  yaw: 0,
  rawYaw: 0,
  active: false,
  autoFire: false,
  lock: 'none',
  source: 'none', // 'mouse' | 'touch' | 'pad' | 'none'
  holdT: 0,
  pointerNdcX: 0,
  pointerNdcY: 0,
  lastClientX: -9999,
  lastClientY: -9999,
  hasMouse: false,
  mouseHeld: false,
  touchActive: false,
  touchX: 0,
  touchY: 0,
  worldX: 0,
  worldZ: 0,
  indicator: null,
  ticks: [],
  tickMat: null,
  pip: null,
  pipMat: null,

  _ensureIndicator() {
    if (this.indicator) return;
    const g = new THREE.Group();
    const tickGeo = new THREE.BoxGeometry(0.14, 0.05, 0.52);
    this.tickMat = new THREE.MeshBasicMaterial({
      color: 0xf4efe6,
      transparent: true,
      opacity: 0.58,
      depthWrite: false
    });
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(tickGeo, this.tickMat);
      m.castShadow = false;
      m.receiveShadow = false;
      const z = 1.3 + i * 1.15;
      m.position.set(0, 0, z);
      g.add(m);
      this.ticks.push({ m, z });
    }
    this.pipMat = new THREE.MeshBasicMaterial({
      color: 0xf9c74f,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const pip = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.42, 8).rotateX(-PI / 2), this.pipMat);
    pip.castShadow = false;
    pip.receiveShadow = false;
    g.add(pip);
    this.pip = pip;
    g.visible = false;
    scene.add(g);
    this.indicator = g;
  },

  setMouseClient(clientX, clientY, vw = innerWidth, vh = innerHeight, force = false) {
    if (vw <= 0 || vh <= 0) return;
    if (!force && this.lastClientX > -9000 && Math.hypot(clientX - this.lastClientX, clientY - this.lastClientY) < 1.2) {
      return;
    }
    this.lastClientX = clientX;
    this.lastClientY = clientY;
    this.pointerNdcX = (clientX / vw) * 2 - 1;
    this.pointerNdcY = -((clientY / vh) * 2 - 1);
    this.hasMouse = true;
    this.source = 'mouse';
    this.active = true;
    this.autoFire = false;
    this.holdT = 4.0;
  },

  // Immediate raycast from screen coordinates to player aim yaw (used on click/tap to fire straight at pointer on frame 0!)
  aimAtClientNow(clientX, clientY, px, py, pz, vw = innerWidth, vh = innerHeight) {
    this.setMouseClient(clientX, clientY, vw, vh, true);
    cam.updateMatrixWorld();
    _ndc.set(this.pointerNdcX, this.pointerNdcY);
    _ray.setFromCamera(_ndc, cam);
    const dy = _ray.ray.direction.y;
    if (Math.abs(dy) > 1e-4) {
      const planeY = py + 0.95;
      const t = (planeY - _ray.ray.origin.y) / dy;
      const hx = _ray.ray.origin.x + _ray.ray.direction.x * t;
      const hz = _ray.ray.origin.z + _ray.ray.direction.z * t;
      const dx = hx - px;
      const dz = hz - pz;
      if (Math.hypot(dx, dz) > 0.14) {
        this.worldX = hx;
        this.worldZ = hz;
        this.rawYaw = Math.atan2(dx, dz);
        const s = snapAimAngle(this.rawYaw);
        this.sector = s.sector;
        this.yaw = s.yaw;
      }
    }
    return this.yaw;
  },

  setMouseHeld(down, clientX, clientY, vw = innerWidth, vh = innerHeight) {
    this.mouseHeld = Boolean(down);
    if (down && Number.isFinite(clientX) && Number.isFinite(clientY)) {
      this.setMouseClient(clientX, clientY, vw, vh, true);
    } else if (this.source === 'mouse' && this.hasMouse) {
      this.holdT = Math.max(this.holdT, 2.4);
    }
  },

  setTouchAim(sx, sy, held = true) {
    const mag = Math.hypot(sx, sy);
    this.touchActive = held && mag > 0.08;
    this.autoFire = false; // Stage X2: AIM stick never auto-fires
    if (this.touchActive) {
      this.touchX = sx;
      this.touchY = sy;
      this.source = 'touch';
      this.active = true;
      this.holdT = 2.6;
    } else if (!held) {
      this.touchX = 0;
      this.touchY = 0;
    }
  },

  setPadAim(rx, ry) {
    const mag = Math.hypot(rx, ry);
    if (mag > 0.12) {
      this.touchActive = true;
      this.touchX = rx;
      this.touchY = ry;
      this.source = 'pad';
      this.active = true;
      this.autoFire = false;
      this.holdT = 2.4;
    } else if (this.source === 'pad') {
      this.touchActive = false;
    }
  },

  clear() {
    this.active = false;
    this.autoFire = false;
    this.lock = 'none';
    this.touchActive = false;
    this.hasMouse = false;
    this.mouseHeld = false;
    this.lastClientX = -9999;
    this.lastClientY = -9999;
    this.holdT = 0;
    this.source = 'none';
    if (this.indicator) this.indicator.visible = false;
  },

  update(px, py, pz, inVehicle, dt = 0.016) {
    this._ensureIndicator();
    if (inVehicle) {
      this.active = false;
      this.autoFire = false;
      this.touchActive = false;
      this.mouseHeld = false;
      this.lock = 'none';
      this.indicator.visible = false;
      return;
    }

    if (this.source === 'touch' || this.source === 'pad') {
      if (this.touchActive) {
        const wx = 0.7071 * (this.touchX - this.touchY);
        const wz = -0.7071 * (this.touchX + this.touchY);
        if (Math.hypot(wx, wz) > 0.01) {
          this.rawYaw = Math.atan2(wx, wz);
          const s = snapAimAngle(this.rawYaw);
          this.sector = s.sector;
          this.yaw = s.yaw;
          this.worldX = px + Math.sin(this.yaw) * 6;
          this.worldZ = pz + Math.cos(this.yaw) * 6;
          this.active = true;
          this.holdT = 2.0;
        }
      } else if (this.holdT > 0) {
        this.holdT = Math.max(0, this.holdT - dt);
        this.autoFire = false;
        if (this.holdT === 0) this.active = false;
      }
    } else if (this.source === 'mouse' && this.hasMouse) {
      if (this.mouseHeld) {
        this.holdT = 4.0;
      } else if (this.holdT > 0) {
        this.holdT = Math.max(0, this.holdT - dt);
        if (this.holdT === 0) {
          this.active = false;
          this.hasMouse = false;
        }
      }
      if (this.active) {
        cam.updateMatrixWorld();
        _ndc.set(this.pointerNdcX, this.pointerNdcY);
        _ray.setFromCamera(_ndc, cam);
        const dy = _ray.ray.direction.y;
        if (Math.abs(dy) > 1e-4) {
          const planeY = py + 0.95;
          const t = (planeY - _ray.ray.origin.y) / dy;
          const hx = _ray.ray.origin.x + _ray.ray.direction.x * t;
          const hz = _ray.ray.origin.z + _ray.ray.direction.z * t;
          const dx = hx - px;
          const dz = hz - pz;
          if (Math.hypot(dx, dz) > 0.14) {
            this.worldX = hx;
            this.worldZ = hz;
            this.rawYaw = Math.atan2(dx, dz);
            const s = snapAimAngle(this.rawYaw);
            this.sector = s.sector;
            this.yaw = s.yaw;
          }
        }
      }
    } else {
      const s = snapAimAngle(this.yaw);
      this.sector = s.sector;
      this.yaw = s.yaw;
    }

    const ux = Math.sin(this.yaw), uz = Math.cos(this.yaw);
    const wallD = rayWallDist(px, pz, ux, uz, LINE_MAX);
    const scan = scanTarget(px, pz, ux, uz, wallD);
    this.lock = scan.lock;

    const showLine = Boolean(this.active && Save.d.aimLine);
    this.indicator.visible = showLine;
    if (showLine) {
      const hex = this.lock === 'enemy' ? 0xff5a36 : this.lock === 'vehicle' ? 0xf9c74f : 0xf4efe6;
      this.tickMat.color.setHex(hex);
      this.pipMat.color.setHex(this.lock === 'enemy' ? 0xff5a36 : 0xf9c74f);
      const maxD = scan.dist;
      this.indicator.position.set(px, py + 0.16, pz);
      this.indicator.rotation.y = this.yaw;
      for (let i = 0; i < this.ticks.length; i++) {
        this.ticks[i].m.visible = this.ticks[i].z < maxD - 0.3;
      }
      this.pip.position.set(0, 0.02, Math.max(1.0, maxD - 0.15));
    }
  }
};
