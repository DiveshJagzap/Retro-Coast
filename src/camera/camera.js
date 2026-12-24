import { Q } from '../config/quality.js';
import { Save } from '../core/save.js';
import { cam, renderState, sun } from '../engine/renderer.js';
import { P } from '../player/player.js';
import { Light } from '../world/lighting.js';
import { computeOrthoBasis, snapTargetToGrid } from './pixelSnap.js';

const OFF_X = 28, OFF_Y = 34, OFF_Z = 28;
const BASIS = computeOrthoBasis(OFF_X, OFF_Y, OFF_Z);

export const CamC = {
  x: 6,
  z: -12.5,
  snap: true,
  update(dt) {
    const a = 1 - Math.exp(-6 * dt);
    const targetZoom = 1 / (1 + (P.veh ? Math.hypot(P.vx, P.vz) * 0.012 : 0));
    cam.zoom += (targetZoom - cam.zoom) * (1 - Math.exp(-3 * dt));
    cam.updateProjectionMatrix();

    // Smooth continuous follow in world space
    this.x += (P.x + P.vx * 0.35 - this.x) * a;
    this.z += (P.z + P.vz * 0.35 - this.z) * a;

    // Snap rendered camera target to exact 1-pixel increments (eliminates pixel shimmer)
    let sx = this.x, sy = 0, sz = this.z;
    if (this.snap && renderState.internalW > 0 && renderState.internalH > 0) {
      const wppX = (cam.right - cam.left) / (renderState.internalW * cam.zoom);
      const wppY = (cam.top - cam.bottom) / (renderState.internalH * cam.zoom);
      const snapped = snapTargetToGrid(sx, sy, sz, BASIS.rx, BASIS.ry, BASIS.rz, BASIS.ux, BASIS.uy, BASIS.uz, wppX, wppY);
      sx = snapped.x; sy = snapped.y; sz = snapped.z;
    }

    cam.position.set(sx + OFF_X, sy + OFF_Y, sz + OFF_Z);
    cam.lookAt(sx, sy, sz);

    // Snap shadow frustum center to shadow-map texel grid to prevent shadow swimming
    const shRes = (Q[Save.d.q] || Q.HIGH).sh || 512;
    const shTex = 80 / shRes;
    const lx = Math.round(sx / shTex) * shTex;
    const lz = Math.round(sz / shTex) * shTex;
    sun.target.position.set(lx, 0, lz);
    Light.follow(lx, lz);
  }
};
