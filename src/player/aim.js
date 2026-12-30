import * as THREE from 'three';
import { Save } from '../core/save.js';
import { PI } from '../core/util.js';
import { cam, scene } from '../engine/renderer.js';
import { queryCols } from '../world/geometry.js';

// Stage 22: 16-Direction Snapped Weapon Aiming
// - Divides full 360° into 16 discrete sectors (22.5° / π/8 increments)
// - Desktop: orthographic mouse-cursor ground plane raycast
// - Mobile: right-side touch aim pad mapped to camera horizontal basis
// - Gamepad: right analog stick mapped to camera horizontal basis
// - Renders a subtle, zero-allocation segmented ground aim line & reticle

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
const LINE_MAX = 6.2;

function rayWallDist(x0, z0, ux, uz, maxD) {
  const mx = x0 + ux * maxD * 0.5;
  const mz = z0 + uz * maxD * 0.5;
  const cols = queryCols(mx, mz, maxD * 0.5 + 1.5);
  const invX = Math.abs(ux) > 1e-6 ? 1 / ux : 1e9;
  const invZ = Math.abs(uz) > 1e-6 ? 1 / uz : 1e9;
  let best = maxD;

  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if ((c.x1 - c.x0) < 1.0 && (c.z1 - c.z0) < 1.0) continue;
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

export const Aim = {
  sectors: AIM_SECTORS,
  sector: 0,
  yaw: 0,
  rawYaw: 0,
  active: false,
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
  pip: null,

  _ensureIndicator() {
    if (this.indicator) return;
    const g = new THREE.Group();
    const tickGeo = new THREE.BoxGeometry(0.11, 0.04, 0.48);
    const tickMat = new THREE.MeshBasicMaterial({
      color: 0xf4efe6,
      transparent: true,
      opacity: 0.48,
      depthWrite: false
    });
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(tickGeo, tickMat);
      m.castShadow = false;
      m.receiveShadow = false;
      m.position.set(0, 0, 1.35 + i * 1.15);
      g.add(m);
      this.ticks.push({ m, z: 1.35 + i * 1.15 });
    }
    const pip = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.30, 8).rotateX(-PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xf9c74f, transparent: true, opacity: 0.66, side: THREE.DoubleSide, depthWrite: false })
    );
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
    // Filter laptop trackpad micro-jitter and synthetic 0px hover events after UI closes
    if (!force && this.lastClientX > -9000 && Math.hypot(clientX - this.lastClientX, clientY - this.lastClientY) < 2.2) {
      return;
    }
    this.lastClientX = clientX;
    this.lastClientY = clientY;
    this.pointerNdcX = (clientX / vw) * 2 - 1;
    this.pointerNdcY = -((clientY / vh) * 2 - 1);
    this.hasMouse = true;
    this.source = 'mouse';
    this.active = true;
    this.holdT = 2.6;
  },

  setMouseHeld(down, clientX, clientY, vw = innerWidth, vh = innerHeight) {
    this.mouseHeld = !!down;
    if (down) {
      this.setMouseClient(clientX, clientY, vw, vh, true);
    } else if (this.source === 'mouse' && this.hasMouse) {
      this.holdT = Math.min(this.holdT, 1.4);
    }
  },

  setTouchAim(sx, sy, held = true) {
    const mag = Math.hypot(sx, sy);
    this.touchActive = held && mag > 0.05;
    if (this.touchActive) {
      this.touchX = sx;
      this.touchY = sy;
      this.source = 'touch';
      this.active = true;
      this.holdT = 2.0;
    } else if (!held) {
      this.touchX = 0;
      this.touchY = 0;
    }
  },

  setPadAim(rx, ry) {
    const mag = Math.hypot(rx, ry);
    if (mag > 0.1) {
      this.touchActive = true;
      this.touchX = rx;
      this.touchY = ry;
      this.source = 'pad';
      this.active = true;
      this.holdT = 2.0;
    } else if (this.source === 'pad') {
      this.touchActive = false;
    }
  },

  clear() {
    this.active = false;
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
      this.touchActive = false;
      this.mouseHeld = false;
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
          this.holdT = 1.6;
        }
      } else if (this.holdT > 0) {
        this.holdT = Math.max(0, this.holdT - dt);
        if (this.holdT === 0) this.active = false;
      }
    } else if (this.source === 'mouse' && this.hasMouse) {
      if (this.mouseHeld) {
        this.holdT = 2.6;
      } else if (this.holdT > 0) {
        this.holdT = Math.max(0, this.holdT - dt);
        if (this.holdT === 0) {
          this.active = false;
          this.hasMouse = false;
        }
      }
      if (this.active) {
        // Intersect orthographic camera ray with player's horizontal aim plane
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
          if (Math.hypot(dx, dz) > 0.18) {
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

    const showLine = Boolean(this.active && Save.d.aimLine);
    this.indicator.visible = showLine;
    if (showLine) {
      const ux = Math.sin(this.yaw), uz = Math.cos(this.yaw);
      const maxD = rayWallDist(px, pz, ux, uz, LINE_MAX);
      this.indicator.position.set(px, py + 0.14, pz);
      this.indicator.rotation.y = this.yaw;
      for (let i = 0; i < this.ticks.length; i++) {
        this.ticks[i].m.visible = this.ticks[i].z < maxD - 0.35;
      }
      this.pip.position.set(0, 0.01, Math.max(1.0, maxD - 0.2));
    }
  }
};
