import * as THREE from 'three';
import { Aud } from '../audio/audio.js';
import { scene } from '../engine/renderer.js';

// Stage 6 + 16 + 17: Fixed-size pooled pixel exhaust, drift dust, damage smoke,
// flickering fire flames, fireball bursts & shockwave flash/ring (zero per-frame allocations).
const POOL = 96;
const WAVE_POOL = 6;
const PUFF_GEO = new THREE.BoxGeometry(0.42, 0.34, 0.42);
const FLASH_GEO = new THREE.SphereGeometry(1, 10, 8);
const RING_GEO = new THREE.RingGeometry(0.68, 1.0, 20).rotateX(-Math.PI / 2);

const BASE_MAT = new THREE.MeshBasicMaterial({
  color: 0xe8e0cf,
  transparent: true,
  opacity: 0.65,
  depthWrite: false
});

const PUFF_STYLE = {
  dust:        { col: 0xeae2d2, s0: 0.62, s1: 1.4,  op: 0.68, life: 0.48 },
  exhaust:     { col: 0xc2b8d0, s0: 0.42, s1: 1.0,  op: 0.50, life: 0.36 },
  smoke_white: { col: 0xf0ebe1, s0: 0.58, s1: 1.75, op: 0.64, life: 0.95 },
  smoke_dark:  { col: 0x4b4456, s0: 0.72, s1: 2.15, op: 0.78, life: 1.15 },
  smoke_heavy: { col: 0x221c29, s0: 0.85, s1: 2.45, op: 0.84, life: 1.35 },
  // Stage 17 flickering engine flames & blast puffs
  flame_hot:   { col: 0xffe066, s0: 0.56, s1: 0.95, op: 0.96, life: 0.24 },
  flame_mid:   { col: 0xff7a18, s0: 0.74, s1: 1.35, op: 0.90, life: 0.34 },
  flame_red:   { col: 0xd62828, s0: 0.88, s1: 1.65, op: 0.82, life: 0.42 },
  blast_core:  { col: 0xfff3b0, s0: 1.25, s1: 3.1,  op: 0.96, life: 0.40 },
  blast_fire:  { col: 0xff6b1a, s0: 1.15, s1: 3.5,  op: 0.92, life: 0.65 },
  blast_smoke: { col: 0x2b2233, s0: 1.25, s1: 4.2,  op: 0.88, life: 1.65 },
  // Stage 24 weapon sparks, shell casings & impact dust
  spark:       { col: 0xffe066, s0: 0.28, s1: 0.52, op: 0.96, life: 0.16 },
  shell:       { col: 0xf9c74f, s0: 0.16, s1: 0.18, op: 0.95, life: 0.28 },
  impact:      { col: 0xd8d0c4, s0: 0.34, s1: 0.92, op: 0.74, life: 0.30 },
  hit_puff:    { col: 0xfff3b0, s0: 0.30, s1: 0.70, op: 0.88, life: 0.18 }
};

export const Dust = {
  pool: [],
  waves: [],
  idx: 0,
  waveIdx: 0,
  cd: 0,
  init() {
    if (this.pool.length) return;
    for (let i = 0; i < POOL; i++) {
      const m = new THREE.Mesh(PUFF_GEO, BASE_MAT.clone());
      m.visible = false;
      m.castShadow = false;
      scene.add(m);
      this.pool.push({ m, age: 0, life: 0.4, vx: 0, vy: 0, vz: 0, maxOp: 0.6, s0: 0.5, s1: 1.4 });
    }
    for (let i = 0; i < WAVE_POOL; i++) {
      const flash = new THREE.Mesh(
        FLASH_GEO,
        new THREE.MeshBasicMaterial({ color: 0xfff3b0, transparent: true, opacity: 0.95, depthWrite: false })
      );
      const ring = new THREE.Mesh(
        RING_GEO,
        new THREE.MeshBasicMaterial({ color: 0xff9f1c, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false })
      );
      flash.visible = false;
      ring.visible = false;
      flash.castShadow = false;
      ring.castShadow = false;
      scene.add(flash);
      scene.add(ring);
      this.waves.push({ flash, ring, age: 0, life: 0.48, maxR: 11 });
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
    if (v.boat || v.wrecked) return;
    const drifting = Math.abs(vl) > 2.2 && Math.abs(vf) > 2.5;
    const braking = brk && Math.abs(vf) > 2.5;
    if (drifting || braking) {
      const inten = Math.min(1, (Math.abs(vl) + (braking ? Math.abs(vf) * 0.45 : 0)) / 10);
      Aud.screech(inten);
    }
    if (this.cd > 0) return;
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
  // Stage 17: Flickering orange/yellow/red pixel flames rising from burning engine hood
  emitFire(v, dt) {
    v.fireCd = (v.fireCd || 0) - dt;
    if (v.fireCd > 0) return;
    const fx = Math.sin(v.h), fz = Math.cos(v.h);
    const hood = v.boat ? -v.s.L * 0.3 : v.s.heli ? 0.15 : v.s.L * 0.3;
    const y0 = v.boat ? 0.78 : (v.s.bh || 0.78) + 0.58;
    const bx = v.x + fx * hood;
    const bz = v.z + fz * hood;
    const urgent = (v.fuse || 3) < 1.1;

    this.spawn(
      bx + (Math.random() - 0.5) * 0.55,
      y0 + 0.15,
      bz + (Math.random() - 0.5) * 0.55,
      v.vx * 0.2 + (Math.random() - 0.5) * 0.7,
      2.6 + Math.random() * 1.1,
      v.vz * 0.2 + (Math.random() - 0.5) * 0.7,
      Math.random() < 0.45 ? 'flame_hot' : 'flame_mid'
    );
    this.spawn(
      bx + (Math.random() - 0.5) * 0.75,
      y0 + 0.28,
      bz + (Math.random() - 0.5) * 0.75,
      v.vx * 0.15 + (Math.random() - 0.5) * 1.0,
      2.1 + Math.random() * 1.3,
      v.vz * 0.15 + (Math.random() - 0.5) * 1.0,
      Math.random() < 0.55 ? 'flame_red' : 'smoke_heavy'
    );
    v.fireCd = urgent ? 0.055 : 0.09;
  },
  // Stage 17: Expanding shockwave ring, bright flash sphere, and radial fireball/smoke burst
  spawnExplosion(x, y, z, radius = 11) {
    if (!this.pool.length) this.init();
    const w = this.waves[this.waveIdx];
    this.waveIdx = (this.waveIdx + 1) % WAVE_POOL;
    w.flash.visible = true;
    w.flash.position.set(x, y + 1.1, z);
    w.flash.scale.setScalar(1.4);
    w.flash.material.opacity = 0.96;
    w.flash.material.color.setHex(0xfff3b0);
    w.ring.visible = true;
    w.ring.position.set(x, Math.max(0.28, y * 0.35), z);
    w.ring.scale.setScalar(1.2);
    w.ring.material.opacity = 0.92;
    w.age = 0;
    w.life = 0.46;
    w.maxR = radius;

    // Bright core + orange fireball ring + billowing dark smoke column
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + Math.random() * 0.35;
      const spd = 2.8 + Math.random() * 5.2;
      const kind = i < 4 ? 'blast_core' : i < 9 ? 'blast_fire' : 'blast_smoke';
      this.spawn(
        x + Math.cos(ang) * 0.6,
        y + 0.6 + Math.random() * 0.8,
        z + Math.sin(ang) * 0.6,
        Math.cos(ang) * spd,
        2.5 + Math.random() * 4.5,
        Math.sin(ang) * spd,
        kind
      );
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
      p.m.scale.setScalar(p.s0 + t * p.s1);
      p.m.material.opacity = (1 - t) * p.maxOp;
    }
    for (let i = 0; i < this.waves.length; i++) {
      const w = this.waves[i];
      if (!w.flash.visible && !w.ring.visible) continue;
      w.age += dt;
      if (w.age >= w.life) {
        w.flash.visible = false;
        w.ring.visible = false;
        continue;
      }
      const t = w.age / w.life;
      const ease = 1 - (1 - t) * (1 - t);
      w.flash.scale.setScalar(1.4 + ease * 4.4);
      w.flash.material.opacity = Math.max(0, (1 - t * 1.45) * 0.95);
      w.flash.material.color.setHex(t < 0.25 ? 0xfff3b0 : 0xff7a18);
      if (w.flash.material.opacity <= 0.01) w.flash.visible = false;

      w.ring.scale.setScalar(1.2 + ease * w.maxR);
      w.ring.material.opacity = Math.max(0, (1 - t) * 0.9);
    }
  }
};
