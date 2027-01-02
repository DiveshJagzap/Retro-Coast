import * as THREE from 'three';
import { STOPS } from '../config/lighting.js';
import { PI } from '../core/util.js';
import { hemi, scene, sun } from '../engine/renderer.js';
import { getPeriodName, isNightHour, updateNightLights } from './nightLights.js';

export const c1 = new THREE.Color(), c2 = new THREE.Color();

export const Light = {
  h: 15 + 16 / 60,
  nightAmt: 0,
  isNight: false,
  period: 'DAY',
  sunOff: new THREE.Vector3(30, 40, 25),
  set(h) {
    const hr = ((h % 24) + 24) % 24;
    let i = 0;
    while (i < STOPS.length - 2 && hr >= STOPS[i + 1][0]) i++;
    const A = STOPS[i], B = STOPS[i + 1];
    const t = Math.min(1, Math.max(0, (hr - A[0]) / (B[0] - A[0])));
    const a = A[1], b = B[1];

    c1.set(a[0]).lerp(c2.set(b[0]), t);
    scene.background = scene.background || new THREE.Color();
    scene.background.copy(c1);

    sun.color.set(a[1]).lerp(c2.set(b[1]), t);
    sun.intensity = a[2] + (b[2] - a[2]) * t;

    hemi.color.set(a[3]).lerp(c2.set(b[3]), t);
    hemi.intensity = a[4] + (b[4] - a[4]) * t;

    if (hemi.groundColor && a[5] !== undefined && b[5] !== undefined) {
      hemi.groundColor.set(a[5]).lerp(c2.set(b[5]), t);
    }

    // Automatic night headlights, brake lights, lit windows, neon signs, dock lights & street lamps
    this.period = getPeriodName(hr);
    this.isNight = isNightHour(hr);
    this.nightAmt = updateNightLights(hr);

    const an = (hr - 6) / 12 * PI;
    this.sunOff.set(-Math.cos(an) * 42, Math.max(14, Math.sin(an) * 45), 24);
  },
  follow(x, z) {
    sun.position.set(x + this.sunOff.x, this.sunOff.y, z + this.sunOff.z);
  }
};
