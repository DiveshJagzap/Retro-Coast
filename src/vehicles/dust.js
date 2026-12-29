import * as THREE from 'three';
import { scene } from '../engine/renderer.js';

// Stage 6: Fixed-size pooled pixel exhaust & drift dust puffs (zero per-frame allocations).
const POOL = 32;
const PUFF_GEO = new THREE.BoxGeometry(0.42, 0.34, 0.42);
const BASE_MAT = new THREE.MeshBasicMaterial({
  color: 0xe8e0cf,
  transparent: true,
  opacity: 0.65,
  depthWrite: false
});

export const Dust = {
  pool: [],
  idx: 0,
  cd: 0,
  init() {
    if (this.pool.length) return;
    for (let i = 0; i < POOL; i++) {
      const m = new THREE.Mesh(PUFF_GEO, BASE_MAT.clone());
      m.visible = false;
      scene.add(m);
      this.pool.push({ m, age: 0, life: 0.4, vx: 0, vy: 0, vz: 0, maxOp: 0.6 });
    }
  },
  spawn(x, y, z, vx = 0, vy = 1.1, vz = 0, kind = 'dust') {
    if (!this.pool.length) this.init();
    const p = this.pool[this.idx];
    this.idx = (this.idx + 1) % POOL;
    const isEx = kind === 'exhaust';
    p.m.visible = true;
    p.m.position.set(x, y, z);
    p.m.scale.setScalar(isEx ? 0.42 : 0.62);
    p.m.material.color.setHex(isEx ? 0xc2b8d0 : 0xeae2d2);
    p.maxOp = isEx ? 0.5 : 0.68;
    p.m.material.opacity = p.maxOp;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.age = 0;
    p.life = isEx ? 0.36 : 0.48;
  },
  emitVehicle(v, th, brk, vf, vl, fx, fz, mx, mz) {
    if (v.boat || this.cd > 0) return;
    const drifting = Math.abs(vl) > 2.2 && Math.abs(vf) > 2.5;
    const braking = brk && Math.abs(vf) > 2.5;
    const accelHard = th > 0 && vf > 0.5 && vf < v.s.ms * 0.72;
    const back = v.s.L * 0.52;
    const side = v.s.W * 0.36;

    if (drifting || braking) {
      [-1, 1].forEach(k => {
        this.spawn(
          v.x - fx * back * 0.75 + mx * k * side,
          0.26,
          v.z - fz * back * 0.75 + mz * k * side,
          -fx * 0.8 + (Math.random() - 0.5) * 0.8,
          1.25 + Math.random() * 0.5,
          -fz * 0.8 + (Math.random() - 0.5) * 0.8,
          'dust'
        );
      });
      this.cd = 0.055;
    } else if (accelHard) {
      this.spawn(
        v.x - fx * back + mx * side * 0.6,
        0.38,
        v.z - fz * back + mz * side * 0.6,
        -fx * 1.4,
        0.95,
        -fz * 1.4,
        'exhaust'
      );
      this.cd = 0.095;
    }
  },
  update(dt) {
    if (this.cd > 0) this.cd -= dt;
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.m.visible) continue;
      p.age += dt;
      if (p.age >= p.life) {
        p.m.visible = false;
        continue;
      }
      const t = p.age / p.life;
      p.m.position.x += p.vx * dt;
      p.m.position.y += p.vy * dt;
      p.m.position.z += p.vz * dt;
      p.m.scale.setScalar(0.5 + t * 1.4);
      p.m.material.opacity = (1 - t) * p.maxOp;
    }
  }
};
