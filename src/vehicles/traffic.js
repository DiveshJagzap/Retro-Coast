import * as THREE from 'three';
import { person, swing } from '../characters/person.js';
import { KEY_LENTO } from '../data/key-lento/index.js';
import { samplePolyline } from '../data/key-lento/splines.js';
import { PI, pick, rnd } from '../core/util.js';
import { P } from '../player/player.js';
import { TM } from '../engine/textures.js';
import { drivable, queryCols } from '../world/geometry.js';
import { pickModelColor, veh } from './models.js';
import { Veh } from './vehicles.js';

// Commit 1 Overhaul — Smart Traffic AI:
// - Varied driver personalities (`calm`, `normal`, `fast`, `cautious`) with distinct cruise speeds,
//   following gaps, reaction delays, smooth accel/braking curves, and horn patience.
// - Real `roadGraph` lane & curved Bezier turn following with intersection yielding and turn signals.
// - Anti-gridlock: smooth brake -> brief wait -> lateral lane-change / steer-around maneuver if clear.
// - Interactive horn & double headlight flash when the player blocks the road or cuts in front.

export const DRIVER_PERSONALITIES = {
  calm:     { speedMult: 0.86, followGap: 7.4, reactionDelay: 0.40, accelRate: 3.4, brakeRate: 6.2, patience: 5.2, weight: 0.28 },
  normal:   { speedMult: 1.00, followGap: 5.6, reactionDelay: 0.24, accelRate: 4.9, brakeRate: 8.6, patience: 3.4, weight: 0.40 },
  fast:     { speedMult: 1.24, followGap: 4.1, reactionDelay: 0.14, accelRate: 6.8, brakeRate: 11.4, patience: 1.9, weight: 0.20 },
  cautious: { speedMult: 0.78, followGap: 8.8, reactionDelay: 0.48, accelRate: 3.0, brakeRate: 7.2, patience: 6.0, weight: 0.12 }
};

const PERSONALITY_KEYS = Object.keys(DRIVER_PERSONALITIES);
function pickPersonality() {
  let r = Math.random();
  for (let i = 0; i < PERSONALITY_KEYS.length; i++) {
    const k = PERSONALITY_KEYS[i];
    r -= DRIVER_PERSONALITIES[k].weight;
    if (r <= 0) return k;
  }
  return 'normal';
}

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
    // ~54% straight, ~46% curved Bezier turn
    const straight = seg.next.find(id => !id.startsWith('turn-'));
    const turns = seg.next.filter(id => id.startsWith('turn-'));
    if (straight && turns.length && Math.random() < 0.54) return graph.byId.get(straight) || null;
    return graph.byId.get(pick(seg.next)) || null;
  }
  if (seg.wrapTo) return graph.byId.get(seg.wrapTo) || null;
  return null;
}

function pointOnSeg(seg, dist) {
  const len = seg.length || 1;
  return samplePolyline(seg.pts, Math.max(0, Math.min(1, dist / len)));
}

function turnDirForSeg(seg) {
  if (!seg) return 0;
  if (seg.kind === 'turn-left') return -1;
  if (seg.kind === 'turn-right' || seg.kind === 'turn-uturn') return 1;
  return 0;
}

function isLaneClear(x, z, heading, v, blockers) {
  if (!drivable(x, z)) return false;
  const r = (v.s.W || 1.9) * 0.6;
  const cols = queryCols(x, z, r + 0.6);
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return false;
  }
  const fx = Math.sin(heading), fz = Math.cos(heading);
  const rx = Math.cos(heading), rz = -Math.sin(heading);
  for (let i = 0; i < blockers.length; i++) {
    const o = blockers[i];
    if (o === v) continue;
    const dx = o.x - x, dz = o.z - z;
    const fwd = dx * fx + dz * fz;
    const lat = Math.abs(dx * rx + dz * rz);
    if (fwd > -3.8 && fwd < 6.2 && lat < 2.2) return false;
  }
  return true;
}

function spawnOnSeg(graph, seg, frac, type, color, laneSpeed) {
  const dist = (seg.length || 1) * frac;
  const p = pointOnSeg(seg, dist);
  const h = Math.atan2(p.dx, p.dz);
  const v = veh(type, p.x, p.z, h, color);
  attachDriver(v);
  const personality = pickPersonality();
  const profile = DRIVER_PERSONALITIES[personality];
  const baseSp = (laneSpeed || seg.speed || 9.8) * profile.speedMult;
  Object.assign(v, {
    ai: 1,
    personality,
    driverProfile: profile,
    segId: seg.id,
    segDist: dist,
    nextSegId: null,
    ls: baseSp,
    sp: baseSp * rnd(0.65, 0.90),
    bt: 0,
    yieldCd: 0,
    reactT: 0,
    passOffset: 0,
    passGoal: 0,
    passTimer: 0,
    aiBraking: false,
    turnSignal: 0,
    hornCd: rnd(0.4, 1.4),
    _lastBlk: null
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
        spawnOnSeg(graph, seg, frac, t, pickModelColor(t, area.spawns), speedBase + rnd(-1.0, 1.5));
      }
    };
    placeDir(eastSegs, Math.min(8, perDir), 10.6);
    placeDir(westSegs, Math.min(8, perDir), 10.8);

    // Populate cross streets so townspeople drive across intersections right from boot
    const crossSegs = graph.segments.filter(s => s.kind === 'cross-lane');
    const crossCount = cfg.crossStreetCars ?? 4;
    for (let i = 0; i < crossCount && crossSegs.length; i++) {
      const seg = crossSegs[(i * 3) % crossSegs.length];
      const t = pick(cfg.types);
      spawnOnSeg(graph, seg, 0.35 + rnd(0, 0.35), t, pickModelColor(t, area.spawns), 8.2 + rnd(-0.8, 1.1));
    }
  },
  // Pull an occupied traffic driver out onto the road and send them fleeing away from the player.
  evictDriver(v) {
    if (!v.occupied) return;
    const info = v.driverInfo || { shirt: 0x2a6fdb, skin: 0xe0a878 };
    if (v.driverMesh) v.driverMesh.visible = false;
    v.occupied = false;
    v.ai = 0;
    v.aiBraking = false;
    v.turnSignal = 0;
    v.passGoal = 0;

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
    const pv = P.veh || P;

    for (const v of Veh.list) {
      if (!v.ai) continue;
      if (v.drv || v.wrecked) { v.ai = 0; v.aiBraking = false; continue; }
      let seg = graph.byId.get(v.segId);
      if (!seg) { v.ai = 0; continue; }

      const prof = v.driverProfile || DRIVER_PERSONALITIES.normal;
      const fx = Math.sin(v.h), fz = Math.cos(v.h);
      const rx = Math.cos(v.h), rz = -Math.sin(v.h);
      const myHalf = (v.s.L || 4.4) * 0.5;
      const remain = (seg.length || 1) - v.segDist;

      // 1. Pre-select upcoming segment early so turn signals light up cleanly before Bezier turns
      if (remain < 14 && !seg.wrapTo && !v.nextSegId) {
        const nxt = chooseNextSeg(graph, seg);
        v.nextSegId = nxt ? nxt.id : null;
      }
      const nextSeg = v.nextSegId ? graph.byId.get(v.nextSegId) : null;

      // 2. Forward obstacle / traffic / player scan (plus cross-traffic intersection yielding)
      let minGap = Infinity;
      let blocked = false;
      let blockerIsPlayer = false;
      let leadSpeed = Infinity;
      let yieldCross = false;

      const checkRange = myHalf + prof.followGap + v.sp * (0.68 + prof.reactionDelay * 0.45);
      for (let i = 0; i < blockers.length; i++) {
        const o = blockers[i];
        if (o === v) continue;
        const dx = o.x - v.x, dz = o.z - v.z;
        const d2 = dx * dx + dz * dz;
        if (d2 > 440) continue; // > 21 m quick reject

        const fwd = dx * fx + dz * fz;
        const lat = Math.abs(dx * rx + dz * rz);
        const oHalf = o.s ? (o.s.L || 4.2) * 0.5 : 0.65;
        if (fwd > 0.2 && fwd < checkRange + oHalf && lat < (v.passGoal !== 0 ? 1.85 : 2.3)) {
          blocked = true;
          const gap = fwd - (myHalf + oHalf);
          if (gap < minGap) {
            minGap = gap;
            blockerIsPlayer = (o === P || o === pv || Boolean(o.drv));
            leadSpeed = Math.hypot(o.vx || 0, o.vz || 0);
          }
        }

        // Intersection yield: slow gently if another vehicle is crossing perpendicular right ahead
        if (!blocked && remain < 9.5 && o.s && !o.boat && !o.wrecked && fwd > 2.0 && fwd < 12.5 && lat > 1.8 && lat < 7.8) {
          const oSp = Math.hypot(o.vx || 0, o.vz || 0);
          if (oSp > 2.2) {
            const dot = (o.vx * fx + o.vz * fz) / (oSp || 1);
            if (Math.abs(dot) < 0.48) yieldCross = true;
          }
        }
      }

      // 3. Player cut-in / road-block reaction: honk matching car class + double headlight flash!
      if (blockerIsPlayer && minGap < prof.followGap + 3.8 && (v.hornCd || 0) <= 0) {
        const cutIn = v._lastBlk !== pv && v.sp > 3.2;
        if (cutIn || v.bt > prof.patience * 0.38) {
          Veh.honk(v, false);
        }
      }
      v._lastBlk = blocked ? (blockerIsPlayer ? pv : true) : null;

      // 4. Anti-gridlock: smooth wait -> try lateral steer-around / lane change if clear
      if (blocked || yieldCross) {
        v.bt += dt;
        if (v.reactT <= 0 && blocked) v.reactT = prof.reactionDelay;
        if (v.passGoal === 0 && v.bt > Math.max(1.1, prof.patience * 0.36) && remain > 8 && !seg.kind.startsWith('turn')) {
          const leftX = v.x - rx * 3.0 + fx * 3.5;
          const leftZ = v.z - rz * 3.0 + fz * 3.5;
          const rightX = v.x + rx * 3.0 + fx * 3.5;
          const rightZ = v.z + rz * 3.0 + fz * 3.5;
          if (isLaneClear(leftX, leftZ, v.h, v, blockers)) {
            v.passGoal = -2.9;
            v.passTimer = 3.2;
          } else if (isLaneClear(rightX, rightZ, v.h, v, blockers)) {
            v.passGoal = 2.9;
            v.passTimer = 3.2;
          }
        }
        // Final fallback anti-gridlock yield so cars never stay locked face-to-face forever
        if (v.bt > prof.patience + 1.4 && minGap > 0.9) {
          v.yieldCd = 1.6;
          v.bt = 0;
        }
      } else {
        v.bt = Math.max(0, v.bt - dt * 1.8);
      }

      if (v.reactT > 0) v.reactT -= dt;
      if (v.yieldCd > 0) v.yieldCd -= dt;
      if (v.passTimer > 0) {
        v.passTimer -= dt;
        if (v.passTimer <= 0 || (!blocked && v.passTimer < 1.8)) {
          v.passGoal = 0;
        }
      }
      // Smoothly ease lateral steer-around offset in/out
      v.passOffset += (v.passGoal - v.passOffset) * (1 - Math.exp(-2.8 * dt));
      if (Math.abs(v.passOffset) < 0.04 && v.passGoal === 0) v.passOffset = 0;

      // 5. Turn signal indicator: active before & during Bezier turns, or during lane-change bypass
      const activeTurn = turnDirForSeg(seg) || (remain < 13 ? turnDirForSeg(nextSeg) : 0);
      if (v.passGoal !== 0) v.turnSignal = v.passGoal < 0 ? -1 : 1;
      else v.turnSignal = activeTurn;

      // 6. Smooth velocity-curve target speed (no instant stop-and-go jerks!)
      const segLimit = (seg.speed || 10.5) * prof.speedMult;
      const baseSp = Math.min(v.ls, segLimit);
      let desiredSp = baseSp;
      if (yieldCross && v.yieldCd <= 0) {
        desiredSp = Math.min(desiredSp, Math.max(1.8, baseSp * 0.34));
      }
      if (blocked && v.yieldCd <= 0) {
        if (minGap < 2.2) {
          desiredSp = 0;
        } else {
          const factor = Math.max(0.08, Math.min(0.92, (minGap - 2.0) / Math.max(4.5, prof.followGap)));
          const followSp = Math.min(baseSp * factor, leadSpeed + 1.2);
          desiredSp = Math.min(desiredSp, followSp);
        }
      }

      const prevSp = v.sp;
      const accelerating = desiredSp > v.sp;
      const rate = accelerating ? prof.accelRate : prof.brakeRate;
      const blend = 1 - Math.exp(-(accelerating ? 2.2 : 3.6) * dt);
      const stepDelta = (desiredSp - v.sp) * blend;
      const maxDelta = rate * dt;
      v.sp = Math.max(0, v.sp + Math.sign(stepDelta) * Math.min(Math.abs(stepDelta), maxDelta));
      const decel = (prevSp - v.sp) / Math.max(dt, 0.008);
      v.aiBraking = Boolean((blocked && v.sp < 1.2) || decel > 1.35 || yieldCross);

      // 7. Advance along active spline & transition smoothly across Bezier turns / wrap edges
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
          v.passGoal = 0;
          v.passOffset = 0;
        }
      }

      // 8. Lookahead steering target (with smooth lateral pass offset when steering around a blocker)
      const rem2 = (seg.length || 1) - v.segDist;
      const look = Math.max(2.6, 3.2 + v.sp * 0.24);
      let target;
      if (rem2 < look && !seg.wrapTo) {
        if (!v.nextSegId) {
          const nxt = chooseNextSeg(graph, seg);
          v.nextSegId = nxt ? nxt.id : null;
        }
        const nSeg = v.nextSegId ? graph.byId.get(v.nextSegId) : null;
        target = nSeg ? pointOnSeg(nSeg, look - rem2) : pointOnSeg(seg, seg.length || 1);
      } else {
        target = pointOnSeg(seg, v.segDist + look);
      }

      const tRightX = target.dz;
      const tRightZ = -target.dx;
      const offX = target.x + tRightX * v.passOffset;
      const offZ = target.z + tRightZ * v.passOffset;
      const tx = offX - v.x;
      const tz = offZ - v.z;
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
