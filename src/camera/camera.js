import { Q } from '../config/quality.js';
import { Save } from '../core/save.js';
import { SHADOW_SPAN, cam, renderState, sun } from '../engine/renderer.js';
import { P } from '../player/player.js';
import { Light } from '../world/lighting.js';
import { computeOrthoBasis, snapTargetToGrid } from './pixelSnap.js';

const OFF_X = 28, OFF_Y = 34, OFF_Z = 28;
const BASIS = computeOrthoBasis(OFF_X, OFF_Y, OFF_Z);

export const CamC = {
  x: 6,
  z: -12.5,
  leadX: 0,
  leadZ: 0,
  shakeAmp: 0,
  shakeDur: 0,
  shakeT: 0,
  snap: true,
  shake(amp = 0.7, dur = 0.36) {
    if (amp > this.shakeAmp * Math.max(0, 1 - this.shakeT / (this.shakeDur || 1))) {
      this.shakeAmp = amp;
      this.shakeDur = dur;
      this.shakeT = 0;
    }
  },
  update(dt) {
    const a = 1 - Math.exp(-7 * dt);
    const la = 1 - Math.exp(-3.2 * dt);
    const alt = P.veh ? (P.veh.alt || 0) : 0;
    const targetZoom = 1 / (1 + (P.veh ? Math.hypot(P.vx, P.vz) * 0.011 : 0) + alt * 0.012);
    cam.zoom += (targetZoom - cam.zoom) * (1 - Math.exp(-3.5 * dt));
    cam.updateProjectionMatrix();

    // Stage 6: smooth velocity-based camera look-ahead when driving (clamped so car stays framed on phones)
    const leadScale = P.veh ? 0.58 : 0.22;
    const rawLX = P.vx * leadScale;
    const rawLZ = P.vz * leadScale;
    const mag = Math.hypot(rawLX, rawLZ);
    const maxLead = P.veh ? 8.0 : 2.0;
    const clamp = mag > maxLead ? maxLead / mag : 1;
    this.leadX += (rawLX * clamp - this.leadX) * la;
    this.leadZ += (rawLZ * clamp - this.leadZ) * la;

    // Smooth continuous follow in world space
    this.x += (P.x + this.leadX - this.x) * a;
    this.z += (P.z + this.leadZ - this.z) * a;

    // 1-pixel camera snapping active ONLY in PIXEL MODE: ON; OFF glides silky-smooth.
    let sx = this.x, sy = alt * 0.55, sz = this.z;
    if (this.snap && renderState.pixelMode && renderState.internalW > 0 && renderState.internalH > 0) {
      const wppX = (cam.right - cam.left) / (renderState.internalW * cam.zoom);
      const wppY = (cam.top - cam.bottom) / (renderState.internalH * cam.zoom);
      const snapped = snapTargetToGrid(sx, sy, sz, BASIS.rx, BASIS.ry, BASIS.rz, BASIS.ux, BASIS.uy, BASIS.uz, wppX, wppY);
      sx = snapped.x; sy = snapped.y; sz = snapped.z;
    }

    // Stage 17: decaying camera micro-shake on explosions
    if (this.shakeT < this.shakeDur && this.shakeAmp > 0.001) {
      this.shakeT += dt;
      const k = Math.max(0, 1 - this.shakeT / this.shakeDur);
      const mag = this.shakeAmp * k * k;
      sx += (Math.random() - 0.5) * 2 * mag;
      sy += (Math.random() - 0.5) * 1.4 * mag;
      sz += (Math.random() - 0.5) * 2 * mag;
    }

    cam.position.set(sx + OFF_X, sy + OFF_Y, sz + OFF_Z);
    cam.lookAt(sx, sy, sz);

    // Snap shadow frustum center to exact shadow-map texel grid (SHADOW_SPAN / shRes) to eliminate shadow swimming.
    const shRes = (Q[Save.d.q] || Q.HIGH).sh || 1024;
    const shTex = SHADOW_SPAN / shRes;
    const lx = Math.round(sx / shTex) * shTex;
    const lz = Math.round(sz / shTex) * shTex;
    sun.target.position.set(lx, 0, lz);
    Light.follow(lx, lz);
  }
};
