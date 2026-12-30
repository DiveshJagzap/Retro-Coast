import * as THREE from 'three';
import { scene } from '../engine/renderer.js';

// Stage 6 + 16: Fixed-size pooled pixel exhaust, drift dust & vehicle damage smoke puffs (zero per-frame allocations).
const POOL = 56;
const PUFF_GEO = new THREE.BoxGeometry(0.42, 0.34, 0.42);
const BASE_MAT = new THREE.MeshBasicMaterial({
  color: 0xe8e0cf,
  transparent: true,
  opacity: 0.65,
  depthWrite: false
});

const PUFF_STYLE = {
  dust:        { col: 0xeae2d2, s0: 0.62, s1: 1.4, op: 0.68, life: 0.48 },
  exhaust:     { col: 0xc2b8d0, s0: 0.42, s1: 1.0, op: 0.50, life: 0.36 },
  smoke_white: { col: 0xf0ebe1, s0: 0.58, s1: 1.75, op: 0.64, life: 0.95 },
  smoke_dark:  { col: 0x4b4456, s0: 0.72, s1: 2.15, op: 0.78, life: 1.15 },
  smoke_heavy: { col: 0x221c29, s0: 0.85, s1: 2.45, op: 0.84, life: 1.35 }
};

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
      this.pool.push({ m, age: 0, life: 0.4, vx: 0, vy: 0, vz: 0, maxOp: 0.6, s0: 0.5, s1: 1.4 });
    }
  },
  spawn(x, y, z, vx = 0, vy = 1.1, vz = 0, kind = 'dust') {
    if (!this.pool.length) this.init();
    const p = this.pool[this.idx];
    this.idx = (this.idx + 1) % POOL;
    const st = PUFF_STYLE[kind] || PUFF_STYLE.dust;
    p.m.visible = true;
    p.m.position.set(x, y, z);
    p.m.scale.setScalar(st.s0);
    p.m.material.color.setHex(st.col);
    p.maxOp = st.op;
    p.m.material.opacity = st.op;
    p.s0 = st.s0;
    p.s1 = st.s1;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.age = 0;
    p.life = st.life;
  },
  emitVehicle(v, th, brk, vf, vl, fx, fz, mx, mz) {
    if (v.boat || v.wrecked || this.cd > 0) return;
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
  emitDamage(v, dt) {
    const stage = v.dmgStage || 0;
    if (stage < 1) return;
    v.smokeCd = (v.smokeCd || 0) - dt;
    if (v.smokeCd > 0) return;
    const fx = Math.sin(v.h), fz = Math.cos(v.h);
    const hood = v.boat ? -v.s.L * 0.34 : v.s.heli ? 0.1 : v.s.L * 0.3;
    const y0 = v.boat ? 0.72 : (v.s.bh || 0.78) + 0.62;
    const kind = stage >= 3 ? 'smoke_heavy' : stage === 2 ? 'smoke_dark' : 'smoke_white';
    this.spawn(
      v.x + fx * hood + (Math.random() - 0.5) * 0.45,
      y0,
      v.z + fz * hood + (Math.random() - 0.5) * 0.45,
      v.vx * 0.15 + (Math.random() - 0.5) * 0.55,
      stage >= 3 ? 2.15 : stage === 2 ? 1.85 : 1.45,
      v.vz * 0.15 + (Math.random() - 0.5) * 0.55,
      kind
    );
    v.smokeCd = stage >= 3 ? 0.16 : stage === 2 ? 0.18 : 0.28;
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
      p.m.scale.setScalar(p.s0 + t * p.s1);
      p.m.material.opacity = (1 - t) * p.maxOp;
    }
  }
};
