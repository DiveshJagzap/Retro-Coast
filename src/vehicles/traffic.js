import * as THREE from 'three';
import { person, swing } from '../characters/person.js';
import { KEY_LENTO } from '../data/key-lento/index.js';
import { samplePolyline } from '../data/key-lento/splines.js';
import { PI, pick, rnd } from '../core/util.js';
import { P } from '../player/player.js';
import { TM } from '../engine/textures.js';
import { pickModelColor, veh } from './models.js';
import { Veh } from './vehicles.js';

// Stage 19: Spline-following Traffic AI using Stage 3 roadGraph + curved Bezier intersection turns,
// smooth gap spacing, anti-gridlock yielding, seated driver silhouettes, and fleeing car-theft drivers.

const DRV_HEAD_GEO = new THREE.SphereGeometry(0.18, 7, 5);
const DRV_BODY_GEO = new THREE.BoxGeometry(0.36, 0.34, 0.32);
const SKIN_TONES = [0xe0a878, 0xc68652, 0xf2c9a5, 0x8d5524];
const SHIRT_COLS = [0x2a6fdb, 0xe4572e, 0xf9c74f, 0x1fb5a8, 0xff8fb1, 0xf4efe6, 0x7e4bc4];

function attachDriver(v) {
  if (v.s.boat || v.s.heli || v.s.plane) return null;
  const g = new THREE.Group();
  const shirt = pick(SHIRT_COLS);
  const skin = pick(SKIN_TONES);
  const cabY = (v.s.bh || 0.78) + 0.36;
  const cx = (v.s.cx || -0.15) + 0.08;
  const cz = v.s.bike ? 0 : -v.s.W * 0.16;

  const torso = new THREE.Mesh(DRV_BODY_GEO, TM.m('plain', shirt));
  torso.position.set(cx, cabY + 0.16, cz);
  torso.castShadow = false;
  const head = new THREE.Mesh(DRV_HEAD_GEO, TM.m('plain', skin));
  head.position.set(cx, cabY + 0.44, cz);
  head.castShadow = false;
  g.add(torso, head);
  v.g.add(g);

  v.occupied = true;
  v.driverMesh = g;
  v.driverInfo = { shirt, skin };
  return g;
}

function chooseNextSeg(graph, seg) {
  if (seg.next && seg.next.length) {
    if (seg.next.length === 1) return graph.byId.get(seg.next[0]) || null;
    // Chaotic no-light flow: ~52% go straight, ~48% take a random valid curved Bezier turn
    const straight = seg.next.find(id => !id.startsWith('turn-'));
    const turns = seg.next.filter(id => id.startsWith('turn-'));
    if (straight && turns.length && Math.random() < 0.52) return graph.byId.get(straight) || null;
    return graph.byId.get(pick(seg.next)) || null;
  }
  if (seg.wrapTo) return graph.byId.get(seg.wrapTo) || null;
  return null;
}

function pointOnSeg(seg, dist) {
  const len = seg.length || 1;
  return samplePolyline(seg.pts, Math.max(0, Math.min(1, dist / len)));
}

function spawnOnSeg(graph, seg, frac, type, color, laneSpeed) {
  const dist = (seg.length || 1) * frac;
  const p = pointOnSeg(seg, dist);
  const h = Math.atan2(p.dx, p.dz);
  const v = veh(type, p.x, p.z, h, color);
  attachDriver(v);
  Object.assign(v, {
    ai: 1,
    segId: seg.id,
    segDist: dist,
    nextSegId: null,
    ls: laneSpeed || seg.speed || 9.5,
    sp: (laneSpeed || seg.speed || 9.5) * 0.72,
    bt: 0,
    yieldCd: 0
  });
  return v;
}

export const Traffic = {
  fleeing: [],
  graph: null,
  populate(cfg = KEY_LENTO.spawns.traffic, area = KEY_LENTO) {
    const graph = area.roadGraph;
    this.graph = graph;
    this.fleeing.length = 0;

    // Distribute live traffic across highway lane segments (east + west)
    const eastSegs = graph.segments.filter(s => s.id.startsWith('hw-e-'));
    const westSegs = graph.segments.filter(s => s.id.startsWith('hw-w-'));
    const perDir = Math.max(4, Math.min(10, (cfg.lanes || []).reduce((n, l) => n + (l.dir > 0 ? l.count : 0), 0) || 6));

    const placeDir = (segs, count, speedBase) => {
      if (!segs.length) return;
      for (let i = 0; i < count; i++) {
        const seg = segs[i % segs.length];
        const frac = 0.22 + ((i * 0.37) % 0.62);
        const t = pick(cfg.types);
        spawnOnSeg(graph, seg, frac, t, pickModelColor(t, area.spawns), speedBase + rnd(-1.1, 1.4));
      }
    };
    placeDir(eastSegs, Math.min(8, perDir), 10.2);
    placeDir(westSegs, Math.min(8, perDir), 10.4);

    // Also populate cross streets so townspeople drive across intersections right from boot!
    const crossSegs = graph.segments.filter(s => s.kind === 'cross-lane');
    const crossCount = cfg.crossStreetCars ?? 4;
    for (let i = 0; i < crossCount && crossSegs.length; i++) {
      const seg = crossSegs[(i * 3) % crossSegs.length];
      const t = pick(cfg.types);
      spawnOnSeg(graph, seg, 0.35 + rnd(0, 0.35), t, pickModelColor(t, area.spawns), 8.2 + rnd(-0.8, 1.0));
    }
  },
  // Pull an occupied traffic driver out onto the road and send them fleeing away from the player.
  evictDriver(v) {
    if (!v.occupied) return;
    const info = v.driverInfo || { shirt: 0x2a6fdb, skin: 0xe0a878 };
    if (v.driverMesh) v.driverMesh.visible = false;
    v.occupied = false;
    v.ai = 0;

    // Place fleeing driver just beside the driver's door
    const sx = v.x - Math.cos(v.h) * (v.s.W * 0.6 + 0.9);
    const sz = v.z + Math.sin(v.h) * (v.s.W * 0.6 + 0.9);
    const g = person({
      shirt: info.shirt,
      pants: 0x2f3b52,
      skin: info.skin,
      hair: 0x2a1a14,
      line: true
    });
    g.position.set(sx, 0.12, sz);
    const away = Math.atan2(sx - v.x, sz - v.z) + rnd(-0.4, 0.4);
    this.fleeing.push({ g, x: sx, z: sz, yaw: away, sp: 4.8, life: 12 });
  },
  update(dt) {
    const graph = this.graph || KEY_LENTO.roadGraph;
    const blockers = Veh.list.concat(P);

    for (const v of Veh.list) {
      if (!v.ai) continue;
      if (v.drv || v.wrecked) { v.ai = 0; continue; }
      let seg = graph.byId.get(v.segId);
      if (!seg) { v.ai = 0; continue; }

      // Forward lookahead check for smooth spacing behind cars or player ahead
      const fx = Math.sin(v.h), fz = Math.cos(v.h);
      const rx = Math.cos(v.h), rz = -Math.sin(v.h);
      const myHalf = (v.s.L || 4.4) * 0.5;
      let minGap = Infinity;
      let blocked = false;
      for (let i = 0; i < blockers.length; i++) {
        const o = blockers[i];
        if (o === v) continue;
        const dx = o.x - v.x, dz = o.z - v.z;
        const fwd = dx * fx + dz * fz;
        const lat = Math.abs(dx * rx + dz * rz);
        const oHalf = o.s ? (o.s.L || 4.2) * 0.5 : 0.6;
        const checkRange = myHalf + oHalf + 4.8 + v.sp * 0.65;
        if (fwd > 0.2 && fwd < checkRange && lat < 2.25) {
          blocked = true;
          minGap = Math.min(minGap, fwd - (myHalf + oHalf));
        }
      }

      if (blocked) {
        v.bt += dt;
        // Anti-gridlock: yield cleanly if stalled face-to-face at a chaotic no-light junction
        if (v.bt > 3.8 && minGap > 1.2) {
          v.yieldCd = 1.6;
          v.bt = 0;
        }
      } else {
        v.bt = Math.max(0, v.bt - dt * 1.5);
      }
      if (v.yieldCd > 0) v.yieldCd -= dt;

      const baseSp = Math.min(v.ls, seg.speed || v.ls);
      let desiredSp = baseSp;
      if (blocked && v.yieldCd <= 0) {
        desiredSp = minGap < 2.4 ? 0 : baseSp * Math.max(0.12, Math.min(0.85, (minGap - 2.0) / 7.0));
      }
      const accel = desiredSp > v.sp ? 5.5 : 10.5;
      v.sp += Math.sign(desiredSp - v.sp) * Math.min(Math.abs(desiredSp - v.sp), accel * dt);

      // Advance along active spline & transition seamlessly across Bezier turns / wrap edges
      v.segDist += v.sp * dt;
      let guard = 0;
      while (v.segDist >= (seg.length || 1) && guard++ < 4) {
        const overflow = v.segDist - (seg.length || 1);
        const nxt = (v.nextSegId && graph.byId.get(v.nextSegId)) || chooseNextSeg(graph, seg);
        v.nextSegId = null;
        if (!nxt) { v.segDist = 0; break; }
        const wrapped = Boolean(seg.wrapTo && nxt.id === seg.wrapTo);
        seg = nxt;
        v.segId = seg.id;
        v.segDist = wrapped ? 0 : Math.min(overflow, (seg.length || 1) * 0.5);
        if (wrapped) {
          const wp = pointOnSeg(seg, 0);
          v.x = wp.x;
          v.z = wp.z;
          v.h = Math.atan2(wp.dx, wp.dz);
        }
      }

      // Pre-pick next segment near end of current segment so lookahead smoothly anticipates Bezier turns!
      const remain = (seg.length || 1) - v.segDist;
      const look = Math.max(2.6, 3.2 + v.sp * 0.22);
      let target;
      if (remain < look && !seg.wrapTo) {
        if (!v.nextSegId) {
          const nxt = chooseNextSeg(graph, seg);
          v.nextSegId = nxt ? nxt.id : null;
        }
        const nSeg = v.nextSegId ? graph.byId.get(v.nextSegId) : null;
        target = nSeg ? pointOnSeg(nSeg, look - remain) : pointOnSeg(seg, seg.length || 1);
      } else {
        target = pointOnSeg(seg, v.segDist + look);
      }

      const tx = target.x - v.x;
      const tz = target.z - v.z;
      const tLen = Math.hypot(tx, tz) || 1;
      const targetH = Math.atan2(tx, tz);
      const dH = ((targetH - v.h + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI;
      v.h += dH * (1 - Math.exp(-7.5 * dt));

      v.vx = (tx / tLen) * v.sp;
      v.vz = (tz / tLen) * v.sp;
    }

    // Update fleeing evicted drivers
    for (let i = this.fleeing.length - 1; i >= 0; i--) {
      const f = this.fleeing[i];
      f.life -= dt;
      f.x += Math.sin(f.yaw) * f.sp * dt;
      f.z += Math.cos(f.yaw) * f.sp * dt;
      f.g.position.set(f.x, 0.12, f.z);
      f.g.rotation.y = f.yaw;
      f.g.userData.ph = (f.g.userData.ph || 0) + dt * f.sp * 2.4;
      swing(f.g, f.g.userData.ph, 0.9, f.yaw);
      if (f.life <= 0) {
        if (f.g.parent) f.g.parent.remove(f.g);
        this.fleeing.splice(i, 1);
      }
    }
  }
};
