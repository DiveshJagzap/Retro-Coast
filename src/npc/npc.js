import * as THREE from 'three';
import { person, swing } from '../characters/person.js';
import { KEY_LENTO } from '../data/key-lento/index.js';
import { getPedNeighbors, nearestPedNode } from '../data/key-lento/pedGraph.js';
import { PI, pick, rnd } from '../core/util.js';
import { P } from '../player/player.js';
import { Veh } from '../vehicles/vehicles.js';
import { LM, elev, land, queryCols } from '../world/geometry.js';
import { sign } from '../world/helpers.js';

// Stage 20: Pedestrian Sidewalk Graph & Panic AI
// States: 'WALK', 'IDLE', 'DODGE', 'FLEE', 'WITNESS'
// - Connected sidewalk / crosswalk / cross-street / boardwalk / doorway graph traversal
// - Real-time oncoming fast-vehicle DODGE hops
// - Threat FLEE steering around buildings & water
// - Outer-ring WITNESS reaction recording alerts in NPC.witnessReports (Stage 21 police heat hook)

const COP_ROLES = new Set(['cop-patrol', 'cop-traffic', 'detective', 'swat', 'officer-desk']);
const STEER_ANGLES = [0, 0.72, -0.72, 1.48, -1.48, 2.25, -2.25];
const MAX_WITNESS_REPORTS = 24;
const CALL_BAR_GEO = new THREE.BoxGeometry(0.16, 0.44, 0.16);
const CALL_DOT_GEO = new THREE.BoxGeometry(0.16, 0.16, 0.16);
const CALL_MAT_WARN = new THREE.MeshBasicMaterial({ color: 0xf9c74f });
const CALL_MAT_HOT = new THREE.MeshBasicMaterial({ color: 0xff4d4d });

function ensureCallIcon(n) {
  if (n.callIcon) return n.callIcon;
  const grp = new THREE.Group();
  const bar = new THREE.Mesh(CALL_BAR_GEO, CALL_MAT_WARN);
  bar.position.y = 0.24;
  const dot = new THREE.Mesh(CALL_DOT_GEO, CALL_MAT_WARN);
  dot.position.y = -0.14;
  bar.castShadow = dot.castShadow = false;
  grp.add(bar, dot);
  grp.position.set(0, 2.55, 0);
  grp.visible = false;
  if (n.g) n.g.add(grp);
  n.callIcon = grp;
  n._callBar = bar;
  n._callDot = dot;
  return grp;
}

function isBlocked(x, z, r = 0.42) {
  if (!land(x, z)) return true;
  const cols = queryCols(x, z, r + 1.5);
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return true;
  }
  return false;
}

function chooseNextNode(graph, curId, prevId) {
  const opts = getPedNeighbors(graph, curId);
  if (!opts.length) return null;
  if (opts.length === 1) return opts[0].to;
  // Prefer continuing forward instead of ping-ponging unless dead-end
  let pool = opts.filter(e => e.to !== prevId);
  if (!pool.length) pool = opts;
  let total = 0;
  for (let i = 0; i < pool.length; i++) total += pool[i].weight || 1;
  let roll = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= pool[i].weight || 1;
    if (roll <= 0) return pool[i].to;
  }
  return pool[pool.length - 1].to;
}

function pickStartEdge(graph, i) {
  // Bias initial crowds toward central highway, cross-streets, downtown, and boardwalk
  const mainEdges = graph.edges.filter(e => e.kind === 'sidewalk' || e.kind === 'boardwalk' || e.kind === 'cross-walkway');
  if (!mainEdges.length) return null;
  return mainEdges[(i * 7 + Math.floor(Math.random() * 3)) % mainEdges.length];
}

function pickEscapeDir(x, z, baseYaw, stepDist) {
  for (let i = 0; i < STEER_ANGLES.length; i++) {
    const ang = baseYaw + STEER_ANGLES[i];
    const tx = x + Math.sin(ang) * stepDist;
    const tz = z + Math.cos(ang) * stepDist;
    if (!isBlocked(tx, tz, 0.42)) return ang;
  }
  return baseYaw + PI;
}

function shortestYawDelta(from, to) {
  return ((to - from + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI;
}

export const NPC = {
  list: [],
  graph: null,
  witnessReports: [],
  alertCount: 0,
  onWitness: null,
  onCallComplete: null,
  onPedHit: null,

  build(cfg = KEY_LENTO.npcs, area = KEY_LENTO) {
    this.list.length = 0;
    this.witnessReports.length = 0;
    this.alertCount = 0;
    const graph = area.pedGraph;
    this.graph = graph;
    const pal = cfg.palettes;
    const roster = cfg.roster || [];
    const byId = new Map(roster.map(r => [r.id, r]));

    const mk = (x, z, o) => {
      const g = person(Object.assign({
        skin: pick(pal.skin), shirt: pick(pal.shirt), pants: pick(pal.pants),
        hair: pick(pal.hair), sc: pick(pal.bodyScale),
        hat: 0, hatc: pick(pal.hatColor), glasses: 0, line: true
      }, o || {}));
      g.position.set(x, elev(x, z), z);
      return g;
    };

    const w = cfg.wanderers;
    const count = Math.max(w.count, roster.length);
    for (let i = 0; i < count; i++) {
      const preset = roster.length ? roster[i % roster.length] : null;
      const edge = graph ? pickStartEdge(graph, i) : null;
      let x = rnd(w.xMin, w.xMax);
      let z = w.sidewalkZ[i % w.sidewalkZ.length];
      let fromNode = null;
      let toNode = null;

      if (edge && graph) {
        const a = graph.byId.get(edge.a);
        const b = graph.byId.get(edge.b);
        const f = rnd(0.15, 0.85);
        x = a.x + (b.x - a.x) * f;
        z = a.z + (b.z - a.z) * f;
        const flip = Math.random() < 0.5;
        fromNode = flip ? b.id : a.id;
        toNode = flip ? a.id : b.id;
      }

      const g = mk(x, z, preset || {});
      const sp = rnd(w.speedMin, w.speedMax);
      const tgt = toNode && graph ? graph.byId.get(toNode) : null;
      const yaw = tgt ? Math.atan2(tgt.x - x, tgt.z - z) : 0;
      g.rotation.y = yaw;
      this.list.push({
        g, x, z, y: elev(x, z), yaw,
        sp, mv: 1, special: false,
        role: preset ? preset.id : 'local',
        isCop: preset ? COP_ROLES.has(preset.id) : false,
        state: 'WALK', stateT: 0,
        fromNode, toNode, idle: rnd(0, 1.8),
        homeX: x, homeZ: z,
        threatX: 0, threatZ: 0,
        dodgeDx: 0, dodgeDz: 0, dodgeDur: 0.62,
        witnessed: false, reJoin: false, hitCd: 0
      });
    }

    cfg.standing.forEach(p => {
      const preset = p.preset ? byId.get(p.preset) : null;
      const g = mk(p.x, p.z, preset || {});
      const yaw = rnd(-1, 1);
      g.rotation.y = yaw;
      this.list.push({
        g, x: p.x, z: p.z, y: elev(p.x, p.z), yaw,
        sp: 1.9, mv: 0, special: false,
        role: p.role,
        isCop: COP_ROLES.has(p.role) || (preset ? COP_ROLES.has(preset.id) : false),
        state: 'IDLE', stateT: 0,
        fromNode: null, toNode: null, idle: 0,
        homeX: p.x, homeZ: p.z,
        threatX: 0, threatZ: 0,
        dodgeDx: 0, dodgeDz: 0, dodgeDur: 0.62,
        witnessed: false, reJoin: false, hitCd: 0
      });
    });

    cfg.special.forEach(sp => {
      const g = mk(sp.x, sp.z, {
        skin: sp.skin, shirt: sp.shirt, pants: sp.pants, hair: sp.hair,
        hairStyle: sp.hairStyle, shorts: sp.shorts, tank: sp.tank,
        hat: sp.hat, hatc: sp.hatColor, glasses: sp.glasses, sc: sp.sc
      });
      g.rotation.y = 0;
      g.add(sign(sp.label, '#f4efe6', '#1b1024', 3, 0.9, 0, 3.1, 0, PI / 4));
      this.list.push({
        g, x: sp.x, z: sp.z, y: elev(sp.x, sp.z), yaw: 0,
        sp: 0, mv: 0, special: true,
        id: sp.id, role: sp.id, isCop: false,
        state: 'IDLE', stateT: 0,
        fromNode: null, toNode: null, idle: 0,
        homeX: sp.x, homeZ: sp.z,
        threatX: 0, threatZ: 0,
        dodgeDx: 0, dodgeDz: 0, dodgeDur: 0.62,
        witnessed: false, reJoin: false
      });
      if (sp.mapColor) LM.push([sp.x, sp.z, sp.mapColor]);
    });
  },

  // Public panic/witness event trigger used by car thefts, explosions (Stage 17), gunshots (Stage 24), etc.
  alert(x, z, kind = 'CRIME', radius = 26) {
    this.alertCount++;
    const fleeRadius = kind === 'EXPLOSION' ? radius * 0.78 : Math.min(18, radius * 0.68);
    const now = typeof performance !== 'undefined' ? performance.now() / 1000 : 0;
    let witnesses = 0;
    let fled = 0;

    for (let i = 0; i < this.list.length; i++) {
      const n = this.list[i];
      if (n.special) continue;
      const dist = Math.hypot(n.x - x, n.z - z);
      if (dist > radius) continue;

      n.threatX = x;
      n.threatZ = z;
      n.witnessed = true;

      if (n.isCop || dist > fleeRadius) {
        // Outer ring & police roles stop and WITNESS the crime (Stage 21 heat hook)
        n.state = 'WITNESS';
        n.stateT = rnd(2.8, 4.4);
        n.yaw = Math.atan2(x - n.x, z - n.z);
        n.reJoin = n.mv === 1;
        witnesses++;
      } else {
        // Close civilians sprint away in FLEE panic state
        const away = dist > 0.1 ? Math.atan2(n.x - x, n.z - z) : Math.random() * 2 * PI;
        n.yaw = pickEscapeDir(n.x, n.z, away + rnd(-0.35, 0.35), 2.2);
        n.state = 'FLEE';
        n.stateT = kind === 'EXPLOSION' ? rnd(5.5, 8.5) : rnd(4.2, 6.8);
        n.reJoin = n.mv === 1;
        fled++;
      }
    }

    if (witnesses > 0 || fled > 0) {
      const report = { kind, x, z, witnesses, fled, t: now };
      this.witnessReports.push(report);
      if (this.witnessReports.length > MAX_WITNESS_REPORTS) this.witnessReports.shift();
      if (typeof this.onWitness === 'function') this.onWitness(report);
    }
    return { witnesses, fled };
  },

  // Commit 1 horn hook: nearby pedestrians jump/turn away and hurry clear of the honking vehicle
  onHorn(x, z, radius = 22) {
    let reacted = 0;
    for (let i = 0; i < this.list.length; i++) {
      const n = this.list[i];
      if (n.special) continue;
      const dx = n.x - x, dz = n.z - z;
      const dist = Math.hypot(dx, dz);
      if (dist > radius || n.state === 'FLEE' || n.state === 'DODGE') continue;
      const away = dist > 0.1 ? Math.atan2(dx, dz) : Math.random() * 2 * PI;
      n.state = 'DODGE';
      n.dodgeDur = 0.56;
      n.stateT = n.dodgeDur;
      n.dodgeDx = Math.sin(away);
      n.dodgeDz = Math.cos(away);
      n.yaw = away;
      n.reJoin = n.mv === 1;
      reacted++;
    }
    return reacted;
  },

  // Start a 3.5-5.0 s calling-police witness timer (player can flee > 38 m or knock witness out to cancel)
  startWitnessCall(x, z, kind = 'HIT PEDESTRIAN', radius = 26) {
    let best = null;
    let bestD = radius;
    for (let i = 0; i < this.list.length; i++) {
      const n = this.list[i];
      if (n.special) continue;
      const d = Math.hypot(n.x - x, n.z - z);
      if (d < bestD && !(n.callT > 0)) {
        if (n.isCop && d <= 28) return { copDirect: true, witness: n };
        bestD = d;
        best = n;
      }
    }
    if (!best) return { copDirect: false, witness: null };
    best.threatX = x;
    best.threatZ = z;
    best.state = 'WITNESS';
    best.callKind = kind;
    best.callT = rnd(3.5, 5.0);
    best.callMaxT = best.callT;
    best.stateT = best.callT + 0.4;
    best.witnessed = true;
    best.reJoin = best.mv === 1;
    best.yaw = Math.atan2(x - best.x, z - best.z);
    const icon = ensureCallIcon(best);
    icon.visible = true;
    return { copDirect: false, witness: best };
  },

  // Stage 24: Weapon impact knockback, hop, brief hit cooldown & panic flee (cancels pending 911 call)
  hitNpc(n, dmg = 20, kx = 0, kz = 0) {
    if (!n || n.special) return false;
    if (n.callIcon) n.callIcon.visible = false;
    n.callT = 0;
    n.callKind = null;
    const len = Math.hypot(kx, kz);
    const pushDist = Math.min(2.2, 0.35 + len * 0.22);
    if (len > 0.05) {
      const ux = kx / len, uz = kz / len;
      const nx = n.x + ux * pushDist;
      const nz = n.z + uz * pushDist;
      if (!isBlocked(nx, nz, 0.36)) {
        n.x = nx;
        n.z = nz;
      }
      n.yaw = Math.atan2(ux, uz);
    }
    n.hp = Math.max(0, (n.hp == null ? 60 : n.hp) - dmg);
    n.state = 'FLEE';
    n.stateT = Math.max(n.stateT || 0, 5.2);
    n.hitCd = 0.28;
    n.reJoin = n.mv === 1;
    n.y = elev(n.x, n.z) + 0.34;
    if (n.g) {
      n.g.position.set(n.x, n.y, n.z);
      n.g.rotation.y = n.yaw;
    }
    return true;
  },

  update(dt) {
    const graph = this.graph || KEY_LENTO.pedGraph;
    const vehs = Veh.list || [];

    for (let i = 0; i < this.list.length; i++) {
      const n = this.list[i];
      if (n.special) continue;
      const g = n.g;

      // 1. Check vehicle impact or oncoming fast-vehicle DODGE hop
      if (n.hitCd > 0) n.hitCd = Math.max(0, n.hitCd - dt);
      let wasHit = false;
      if (n.hitCd <= 0) {
        for (let j = 0; j < vehs.length; j++) {
          const v = vehs[j];
          if (!v || v.boat || v.wrecked) continue;
          const vSp = Math.hypot(v.vx || 0, v.vz || 0);
          if (vSp < 3.4) continue;
          const dx = n.x - v.x;
          const dz = n.z - v.z;
          const hitR = (v.s ? Math.max(v.s.W || 1.9, (v.s.L || 4.4) * 0.45) : 1.9) * 0.52 + 0.48;
          if (dx * dx + dz * dz < hitR * hitR) {
            n.hitCd = 1.65;
            const dLen = Math.hypot(dx, dz) || 1;
            const kx = dx / dLen, kz = dz / dLen;
            const nx = n.x + kx * 1.15;
            const nz = n.z + kz * 1.15;
            if (!isBlocked(nx, nz, 0.36)) { n.x = nx; n.z = nz; }
            n.state = 'FLEE';
            n.threatX = v.x;
            n.threatZ = v.z;
            n.yaw = Math.atan2(kx, kz);
            n.stateT = 5.5;
            n.reJoin = n.mv === 1;
            g.position.set(n.x, elev(n.x, n.z) + 0.45, n.z);
            if (v.drv && typeof this.onPedHit === 'function') this.onPedHit(n, v);
            wasHit = true;
            break;
          }
        }
      }
      if (wasHit) continue;

      if (n.state !== 'DODGE') {
        let bestTime = 1.15;
        let dodgeNx = 0, dodgeNz = 0;
        let triggered = false;

        for (let j = 0; j < vehs.length; j++) {
          const v = vehs[j];
          if (!v || v.boat || v.wrecked) continue;
          const vSp = Math.hypot(v.vx || 0, v.vz || 0);
          if (vSp < 4.2) continue;
          const dx = n.x - v.x;
          const dz = n.z - v.z;
          const d2 = dx * dx + dz * dz;
          if (d2 > 144) continue; // > 12 m quick reject

          const ux = v.vx / vSp;
          const uz = v.vz / vSp;
          const fwd = dx * ux + dz * uz;
          if (fwd < -0.5) continue;
          const halfLen = (v.s ? (v.s.L || 4.4) : 4.4) * 0.5;
          const tHit = (fwd - halfLen) / vSp;
          if (tHit > bestTime) continue;

          const rx = -uz, rz = ux;
          const lat = dx * rx + dz * rz;
          const dangerLat = (v.s ? (v.s.W || 1.9) : 1.9) * 0.5 + 1.45;
          if (Math.abs(lat) < dangerLat) {
            const side = lat >= 0 ? 1 : -1;
            dodgeNx = rx * side;
            dodgeNz = rz * side;
            bestTime = tHit;
            triggered = true;
          }
        }

        if (triggered) {
          n.state = 'DODGE';
          n.dodgeDur = 0.62;
          n.stateT = n.dodgeDur;
          n.dodgeDx = dodgeNx;
          n.dodgeDz = dodgeNz;
          n.yaw = Math.atan2(dodgeNx, dodgeNz);
          n.reJoin = n.mv === 1;
        }
      }

      // 2. State machine execution
      if (n.state === 'DODGE') {
        n.stateT -= dt;
        const speed = 5.4;
        const nx = n.x + n.dodgeDx * speed * dt;
        const nz = n.z + n.dodgeDz * speed * dt;
        if (!isBlocked(nx, nz, 0.38)) {
          n.x = nx;
          n.z = nz;
        }
        const prog = 1 - Math.max(0, n.stateT / (n.dodgeDur || 0.62));
        const hop = Math.sin(prog * PI) * 0.42;
        n.y = elev(n.x, n.z) + hop;
        g.position.set(n.x, n.y, n.z);
        g.rotation.y = n.yaw;
        g.userData.ph += dt * 13.5;
        swing(g, g.userData.ph, 0.92);

        if (n.stateT <= 0) {
          if (n.mv && graph) {
            const near = nearestPedNode(graph, n.x, n.z);
            n.toNode = near ? near.id : n.toNode;
            n.fromNode = null;
            n.state = 'WALK';
          } else {
            n.state = 'IDLE';
          }
        }
        continue;
      }

      if (n.state === 'FLEE') {
        n.stateT -= dt;
        const fleeSp = Math.max(4.5, n.sp * 2.4);
        let stepX = n.x + Math.sin(n.yaw) * fleeSp * dt;
        let stepZ = n.z + Math.cos(n.yaw) * fleeSp * dt;
        if (isBlocked(stepX, stepZ, 0.42)) {
          const away = Math.atan2(n.x - n.threatX, n.z - n.threatZ);
          n.yaw = pickEscapeDir(n.x, n.z, away, 2.0);
          stepX = n.x + Math.sin(n.yaw) * fleeSp * dt;
          stepZ = n.z + Math.cos(n.yaw) * fleeSp * dt;
        }
        if (!isBlocked(stepX, stepZ, 0.38)) {
          n.x = stepX;
          n.z = stepZ;
        }
        n.y = elev(n.x, n.z);
        g.position.set(n.x, n.y, n.z);
        g.rotation.y = n.yaw;
        g.userData.ph += dt * fleeSp * 3.8;
        swing(g, g.userData.ph, 1.0);

        if (n.stateT <= 0) {
          if (n.mv && graph) {
            const near = nearestPedNode(graph, n.x, n.z);
            n.toNode = near ? near.id : n.toNode;
            n.fromNode = null;
            n.state = 'WALK';
          } else {
            n.state = 'IDLE';
          }
        }
        continue;
      }

      if (n.state === 'WITNESS') {
        n.stateT -= dt;
        const aim = Math.atan2(n.threatX - n.x, n.threatZ - n.z);
        n.yaw += shortestYawDelta(n.yaw, aim) * Math.min(1, dt * 8);
        n.y = elev(n.x, n.z);
        g.position.set(n.x, n.y, n.z);
        g.rotation.y = n.yaw;
        swing(g, 0, 0);

        if (n.callT > 0) {
          const pDist = Math.hypot(P.x - n.x, P.z - n.z);
          if (pDist > 38) {
            // Player fled before witness finished calling police!
            n.callT = 0;
            n.callKind = null;
            if (n.callIcon) n.callIcon.visible = false;
            n.witnessed = false;
            n.state = n.mv ? 'WALK' : 'IDLE';
            continue;
          }
          n.callT -= dt;
          const icon = ensureCallIcon(n);
          icon.visible = true;
          const urgent = n.callT < 1.4;
          const mat = urgent ? CALL_MAT_HOT : CALL_MAT_WARN;
          if (n._callBar) n._callBar.material = mat;
          if (n._callDot) n._callDot.material = mat;
          icon.position.y = 2.55 + Math.sin(performance.now() * 0.012) * 0.10;
          if (n.callT <= 0) {
            const kind = n.callKind || 'HIT PEDESTRIAN';
            n.callKind = null;
            icon.visible = false;
            n.witnessed = false;
            n.state = n.mv ? 'WALK' : 'IDLE';
            if (typeof this.onCallComplete === 'function') this.onCallComplete(kind, n.threatX, n.threatZ, n);
          }
        } else if (n.stateT <= 0) {
          if (n.callIcon) n.callIcon.visible = false;
          n.witnessed = false;
          n.state = n.mv ? 'WALK' : 'IDLE';
        }
        continue;
      }
      if (n.callIcon && n.callIcon.visible) n.callIcon.visible = false;

      // Standing NPCs returning home gently after dodging/fleeing
      if (!n.mv) {
        const hx = n.homeX - n.x, hz = n.homeZ - n.z;
        const hd = Math.hypot(hx, hz);
        if (hd > 0.35) {
          const step = Math.min(hd, 1.7 * dt);
          n.x += (hx / hd) * step;
          n.z += (hz / hd) * step;
          n.yaw = Math.atan2(hx, hz);
          n.y = elev(n.x, n.z);
          g.position.set(n.x, n.y, n.z);
          g.rotation.y = n.yaw;
          g.userData.ph += dt * 7.2;
          swing(g, g.userData.ph, 0.65);
        } else {
          n.state = 'IDLE';
          swing(g, 0, 0);
        }
        continue;
      }

      // 3. Normal IDLE state
      if (n.state === 'IDLE' || n.idle > 0) {
        n.idle -= dt;
        n.state = n.idle > 0 ? 'IDLE' : 'WALK';
        swing(g, 0, 0);
        continue;
      }

      // 4. Sidewalk Graph WALK state
      if (!graph) continue;
      let target = n.toNode ? graph.byId.get(n.toNode) : null;
      if (!target) {
        const near = nearestPedNode(graph, n.x, n.z);
        if (!near) continue;
        n.toNode = near.id;
        target = near;
      }

      const dx = target.x - n.x;
      const dz = target.z - n.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.38) {
        const prev = n.fromNode;
        n.fromNode = target.id;
        n.toNode = chooseNextNode(graph, target.id, prev);
        const pauseChance = target.door ? 0.68 : 0.16;
        if (Math.random() < pauseChance) {
          n.idle = target.door ? rnd(2.2, 5.0) : rnd(0.8, 2.8);
          n.state = 'IDLE';
          swing(g, 0, 0);
        }
        continue;
      }

      const step = Math.min(dist, n.sp * dt);
      n.x += (dx / dist) * step;
      n.z += (dz / dist) * step;
      const aim = Math.atan2(dx, dz);
      n.yaw += shortestYawDelta(n.yaw, aim) * Math.min(1, dt * 10);
      n.y = elev(n.x, n.z);
      g.position.set(n.x, n.y, n.z);
      g.rotation.y = n.yaw;
      g.userData.ph += dt * n.sp * 4.5;
      swing(g, g.userData.ph, 0.7);
    }
  }
};
