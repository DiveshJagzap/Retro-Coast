import * as THREE from 'three';
import { PI } from '../core/util.js';
import { scene } from '../engine/renderer.js';
import { toast } from '../ui/ui.js';
import { drivable, elev, oceanBounds, queryCols, water } from '../world/geometry.js';

// Stage 28: Real Flight Physics for Helicopter (heli) & Pelican Seaplane (plane)
// - Vertical lift / hover for heli; forward water-runway takeoff speed for seaplane
// - Smoothly spinning main/tail rotors & nose propeller + fuselage pitch/roll banking
// - Ground-projected shadow disc that scales/fades with altitude for clear depth perception
// - Gentle safe landings (no instant explode from minor bumps)

export const AIR_MAX_ALT = 36;
export const PLANE_TAKEOFF_SPEED = 8.5;
export const SAFE_EXIT_ALT = 2.4;

const SHADOW_GEO = new THREE.CircleGeometry(1, 18).rotateX(-PI / 2);

export function isAircraft(v) {
  return Boolean(v && v.s && (v.s.heli || v.s.plane));
}

export function isAirborne(v) {
  return Boolean(isAircraft(v) && (v.alt || 0) > 0.35);
}

export function groundSurfaceY(x, z) {
  return water(x, z) ? -0.15 : elev(x, z);
}

export function canLand(v) {
  if (!isAircraft(v)) return true;
  if (v.s.plane) {
    // Seaplane lands safely on water (primary) or gentle flat land
    return water(v.x, v.z) || drivable(v.x, v.z);
  }
  // Helicopter lands safely on pads, roads, lots, or open flat land (away from walls)
  if (!drivable(v.x, v.z)) return false;
  const r = 1.6;
  const cols = queryCols(v.x, v.z, r);
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if (v.x > c.x0 - r && v.x < c.x1 + r && v.z > c.z0 - r && v.z < c.z1 + r) return false;
  }
  return true;
}

export function ensureAirShadow(v) {
  if (!isAircraft(v) || v.airShadow) return v ? v.airShadow : null;
  const mat = new THREE.MeshBasicMaterial({
    color: 0x1b1024,
    transparent: true,
    opacity: 0.36,
    depthWrite: false
  });
  const m = new THREE.Mesh(SHADOW_GEO, mat);
  m.castShadow = false;
  m.receiveShadow = false;
  m.visible = false;
  scene.add(m);
  v.airShadow = m;
  v.airShadowMat = mat;
  return m;
}

function updateRotors(v, dt, occupied) {
  const targetSpin = occupied && !v.wrecked ? 1 : (isAirborne(v) ? 0.75 : 0);
  v.rotorSpin = (v.rotorSpin || 0) + (targetSpin - (v.rotorSpin || 0)) * (1 - Math.exp(-3.2 * dt));
  if (v.rotorSpin < 0.01) v.rotorSpin = 0;

  const sp = v.rotorSpin;
  if (v.mainRotor) v.mainRotor.rotation.y += dt * (18 * sp);
  if (v.tailRotor) v.tailRotor.rotation.z += dt * (26 * sp);
  if (v.prop) {
    const speedBonus = Math.min(1, Math.hypot(v.vx, v.vz) / 20);
    v.prop.rotation.z += dt * (22 * Math.max(sp * 0.6, speedBonus));
  }
}

function updateShadowDisc(v) {
  const sh = ensureAirShadow(v);
  if (!sh) return;
  const alt = Math.max(0, v.alt || 0);
  const gY = groundSurfaceY(v.x, v.z);
  const show = alt > 0.15;
  sh.visible = show;
  if (!show) return;
  sh.position.set(v.x, gY + 0.12, v.z);
  const baseR = v.s.plane ? 4.4 : 2.9;
  const scale = Math.max(0.45, 1 - alt / (AIR_MAX_ALT * 1.45));
  sh.scale.set(baseR * scale, 1, baseR * scale * (v.s.plane ? 0.8 : 0.72));
  if (v.airShadowMat) {
    v.airShadowMat.opacity = Math.max(0.14, 0.42 - alt * 0.008);
  }
}

function clampToWorld(v) {
  const ob = oceanBounds();
  const maxX = Math.max(220, ob.w * 0.46);
  const maxZ = Math.max(180, ob.d * 0.46);
  if (v.x < -maxX) { v.x = -maxX; v.vx = Math.abs(v.vx) * 0.3; }
  if (v.x > maxX)  { v.x = maxX;  v.vx = -Math.abs(v.vx) * 0.3; }
  if (v.z < -maxZ) { v.z = -maxZ; v.vz = Math.abs(v.vz) * 0.3; }
  if (v.z > maxZ)  { v.z = maxZ;  v.vz = -Math.abs(v.vz) * 0.3; }
}

export function updateFlight(v, dt, input = {}) {
  if (!isAircraft(v)) return;
  if (!Number.isFinite(v.h)) v.h = 0;
  if (!Number.isFinite(v.vx)) v.vx = 0;
  if (!Number.isFinite(v.vz)) v.vz = 0;
  if (!Number.isFinite(v.alt)) v.alt = 0;
  if (!Number.isFinite(v.vy)) v.vy = 0;

  const s = v.s;
  const d = Boolean(v.drv);
  const th = d ? (input.th || 0) : 0;
  const st = d ? (input.st || 0) : 0;
  const up = d ? Boolean(input.up) : false;
  const down = d ? Boolean(input.down) : false;
  const land = d ? Boolean(input.land) : false;
  const alive = !v.wrecked && v.hp > 0;

  updateRotors(v, dt, d);

  const fx = Math.sin(v.h), fz = Math.cos(v.h);
  const lx = Math.cos(v.h), lz = -Math.sin(v.h);
  let vf = v.vx * fx + v.vz * fz;
  let vl = v.vx * lx + v.vz * lz;
  const horizSpd = Math.hypot(v.vx, v.vz);
  const airborne = v.alt > 0.35;

  if (s.heli) {
    // --- SKY CHOPPER (vertical lift + hover + nimble yaw) ---
    if (d && alive) {
      if (land) {
        if (canLand(v)) {
          v.vy += (-3.6 - v.vy) * (1 - Math.exp(-5 * dt));
          vf *= Math.exp(-2.8 * dt);
          vl *= Math.exp(-3.2 * dt);
        } else {
          v.vy *= Math.exp(-4 * dt);
          if (!v._landWarnT || v._landWarnT <= 0) {
            toast('MOVE OVER FLAT GROUND / PAD TO LAND');
            v._landWarnT = 2.0;
          }
        }
      } else if (up) {
        v.vy += (9.5 - v.vy) * (1 - Math.exp(-4.5 * dt));
      } else if (down) {
        v.vy += (-7.2 - v.vy) * (1 - Math.exp(-4.5 * dt));
      } else {
        // Gentle hover hold (zero rock-drop!)
        v.vy *= Math.exp(-4.8 * dt);
      }

      if (v._landWarnT > 0) v._landWarnT -= dt;

      if (airborne || up) {
        v.h += -st * s.st * dt * 0.95;
        if (th > 0) vf += s.ac * dt * Math.max(0, 1 - Math.max(vf, 0) / s.ms);
        else if (th < 0) vf -= s.ac * 0.72 * dt;
      } else {
        // Seated on skids — small pivot yaw only
        v.h += -st * s.st * dt * 0.35;
        vf *= Math.exp(-3.5 * dt);
      }
    } else {
      // Unoccupied / wrecked: settle down gently
      if (v.alt > 0) v.vy = Math.max(-6, v.vy - 9.0 * dt);
      vf *= Math.exp(-2.4 * dt);
    }

    vf *= Math.exp(-(d && th ? 0.25 : 0.9) * dt);
    vl *= Math.exp(-s.gr * dt);
    const nfx = Math.sin(v.h), nfz = Math.cos(v.h);
    const nlx = Math.cos(v.h), nlz = -Math.sin(v.h);
    v.vx = nfx * vf + nlx * vl;
    v.vz = nfz * vf + nlz * vl;
  } else {
    // --- PELICAN SEAPLANE (forward water takeoff + glide + bank) ---
    if (d && alive) {
      if (land) {
        const onWater = water(v.x, v.z);
        if (onWater || drivable(v.x, v.z)) {
          v.vy += (-3.4 - v.vy) * (1 - Math.exp(-4.5 * dt));
          vf *= Math.exp(-1.1 * dt);
        } else {
          v.vy *= Math.exp(-3 * dt);
        }
      } else {
        if (th > 0) vf += s.ac * dt * Math.max(0, 1 - Math.max(vf, 0) / s.ms);
        else if (th < 0) {
          if (vf > 1) vf -= s.ac * 1.15 * dt;
          else vf = Math.max(vf - s.ac * 0.35 * dt, -6);
        }

        if (airborne) {
          let targetVy;
          if (up) targetVy = 11.5;
          else if (down) targetVy = -8.5;
          else if (th > 0 && vf >= PLANE_TAKEOFF_SPEED) {
            const cruiseAlt = 13.5;
            if (v.alt < cruiseAlt) targetVy = Math.min(4.6, (cruiseAlt - v.alt) * 0.95 + 1.4);
            else targetVy = 0;
          } else {
            targetVy = vf >= 9 ? -0.55 : -2.6;
          }
          v.vy += (targetVy - v.vy) * (1 - Math.exp(-5.0 * dt));
        } else {
          // Takeoff roll on water / open stretch
          if ((up || th > 0) && vf >= PLANE_TAKEOFF_SPEED) {
            v.vy = up ? 8.8 : 5.4;
            if (!v._tookOffToast) {
              v._tookOffToast = true;
              toast('AIRBORNE!');
            }
          } else if (up && vf > 1.5 && (!v._tkWarnT || v._tkWarnT <= 0)) {
            toast(`BUILD SPEED (${Math.round(PLANE_TAKEOFF_SPEED * 3.6)} KM/H) TO TAKE OFF`);
            v._tkWarnT = 2.2;
            v.vy = 0;
          } else {
            v.vy = 0;
            v._tookOffToast = false;
          }
        }
      }
      if (v._tkWarnT > 0) v._tkWarnT -= dt;

      const turnFactor = airborne ? 1.0 : Math.min(1, Math.abs(vf) / 5);
      v.h += -st * s.st * dt * turnFactor * (vf < -0.5 ? -1 : 1);
    } else {
      if (v.alt > 0) v.vy = Math.max(-5, v.vy - 6.5 * dt);
      vf *= Math.exp(-1.5 * dt);
    }

    const drag = airborne ? (th > 0 ? 0.14 : 0.45) : (th > 0 ? 0.25 : 1.15);
    vf *= Math.exp(-drag * dt);
    vl *= Math.exp(-(airborne ? 2.6 : 1.4) * dt);
    const nfx = Math.sin(v.h), nfz = Math.cos(v.h);
    const nlx = Math.cos(v.h), nlz = -Math.sin(v.h);
    v.vx = nfx * vf + nlx * vl;
    v.vz = nfz * vf + nlz * vl;
  }

  // Altitude integration & gentle touchdown (no instant explode from gentle bump!)
  v.alt = Math.max(0, Math.min(AIR_MAX_ALT, v.alt + v.vy * dt));
  if (v.alt >= AIR_MAX_ALT && v.vy > 0) v.vy = 0;
  if (v.alt === 0 && v.vy < 0) {
    v.vy = 0;
    v._tookOffToast = false;
    if (d && v.s.plane && !water(v.x, v.z) && !drivable(v.x, v.z)) {
      v.alt = 0.6;
    }
  }

  // Horizontal movement: airborne clears trees & buildings completely!
  const nx = v.x + v.vx * dt;
  const nz = v.z + v.vz * dt;
  if (v.alt > 1.8) {
    v.x = nx;
    v.z = nz;
  } else {
    // Low/ground movement respects water for seaplane and drivable land for heli
    const okLow = (x, z) => v.s.plane ? (water(x, z) || drivable(x, z)) : (drivable(x, z) || water(x, z));
    if (okLow(nx, nz)) {
      v.x = nx;
      v.z = nz;
    } else {
      v.vx *= -0.25;
      v.vz *= -0.25;
    }
    if (v.s.heli && v.alt < 1.2) {
      const r = 1.4;
      const cols = queryCols(v.x, v.z, r);
      for (let i = 0; i < cols.length; i++) {
        const c = cols[i];
        if (v.x < c.x0 - r || v.x > c.x1 + r || v.z < c.z0 - r || v.z > c.z1 + r) continue;
        const px = Math.max(c.x0, Math.min(v.x, c.x1)), pz = Math.max(c.z0, Math.min(v.z, c.z1));
        const dx = v.x - px, dz = v.z - pz, dd = Math.hypot(dx, dz) || 1;
        if (dd < r) {
          v.x += (dx / dd) * (r - dd);
          v.z += (dz / dd) * (r - dd);
        }
      }
    }
  }
  clampToWorld(v);

  // Sync visual transform + pitch/roll banking
  const gY = groundSurfaceY(v.x, v.z);
  const bob = (v.alt <= 0.1 && s.plane && water(v.x, v.z))
    ? Math.sin(performance.now() * 0.002 + v.x) * 0.06
    : 0;
  v.g.position.set(v.x, gY + (s.plane && v.alt <= 0.1 ? 0.18 : 0.04) + v.alt + bob, v.z);
  v.g.rotation.order = 'YXZ';
  v.g.rotation.y = v.h - PI / 2;

  const targetPitch = airborne ? Math.max(-0.22, Math.min(0.22, -vf * 0.006 * (s.heli ? 1.15 : 0.45) - (s.plane ? v.vy * 0.025 : 0))) : 0;
  const targetRoll = airborne ? Math.max(-0.34, Math.min(0.34, -st * Math.min(1, horizSpd / 12 + (s.heli ? 0.4 : 0)) * (s.plane ? 0.30 : 0.22))) : 0;
  // Local X is fuselage forward -> pitch tilts around local Z; roll banks around local X
  v.g.rotation.z += (targetPitch - v.g.rotation.z) * (1 - Math.exp(-6 * dt));
  v.g.rotation.x += (targetRoll - v.g.rotation.x) * (1 - Math.exp(-6 * dt));

  updateShadowDisc(v);
}
