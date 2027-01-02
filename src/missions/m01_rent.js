import * as THREE from 'three';
import { Aud } from '../audio/audio.js';
import { person, swing } from '../characters/person.js';
import { scene } from '../engine/renderer.js';
import { Game } from '../game/game.js';
import { Wanted } from '../game/wanted.js';
import { Controls } from '../input/controls.js';
import { NPC } from '../npc/npc.js';
import { P } from '../player/player.js';
import { toast } from '../ui/ui.js';
import { elev, queryCols, walkable } from '../world/geometry.js';
import { registerMission } from './engine.js';

// Stage 27 — Mission 1: Rent Collection
// 3 varied Key Lento debtors -> drop off at Dot's Diner -> $1,500 + permanent 15% Pawn & Gun Shop discount!
// - Sal (Melody's Bar lot): pays immediately when confronted ($400)
// - Toby (Strip Mall lot): tries to flee on foot when you get close ($500, fails if >95 m away)
// - Dale (Tenant house sidewalk): resists with telegraphed pistol/melee + triggers witness timer ($600)

const DINER_DROP = { x: -4.0, z: -15.5, r: 5.8 };

const DEBTOR_DEFS = [
  {
    id: 'sal',
    name: 'SAL',
    behavior: 'pay',
    x: 158,
    z: -12.5,
    owed: 400,
    hp: 60,
    arrowColor: 0x2ee6a8,
    look: { shirt: 0x2ee6a8, pants: 0x3b3545, skin: 0xd99e72, hair: 0x241812, line: true }
  },
  {
    id: 'toby',
    name: 'TOBY',
    behavior: 'flee',
    x: 58,
    z: -14.5,
    owed: 500,
    hp: 55,
    arrowColor: 0xf9c74f,
    look: { shirt: 0xf9c74f, pants: 0x2d5fa8, skin: 0xe8b68a, hair: 0x5c361e, shorts: true, line: true }
  },
  {
    id: 'dale',
    name: 'DALE',
    behavior: 'fight',
    x: -10,
    z: 16.5,
    owed: 600,
    hp: 75,
    arrowColor: 0xff5a36,
    look: { shirt: 0xd62828, pants: 0x262133, skin: 0xc98a5f, hair: 0x1b1024, hat: 'cap', hatc: 0x1b1024, line: true }
  }
];

// Shared lightweight geometries (zero per-spawn allocation leak)
const ARROW_GEO = new THREE.ConeGeometry(0.32, 0.72, 4).rotateX(Math.PI);
const CASH_BAG_GEO = new THREE.BoxGeometry(0.68, 0.42, 0.50);
const HIT_FLASH_GEO = new THREE.BoxGeometry(0.68, 1.48, 0.44);
const HIT_FLASH_MAT = new THREE.MeshBasicMaterial({
  color: 0xffffff, transparent: true, opacity: 0.72, depthWrite: false
});
const DALE_BEAM_GEO = new THREE.PlaneGeometry(0.11, 1);
DALE_BEAM_GEO.rotateX(-Math.PI / 2);
DALE_BEAM_GEO.translate(0, 0, 0.5);
const DALE_BEAM_MAT = new THREE.MeshBasicMaterial({
  color: 0xff5a36, transparent: true, opacity: 0.68, side: THREE.DoubleSide, depthWrite: false
});
const DALE_SHOT_GEO = new THREE.BoxGeometry(0.16, 0.16, 0.72);
const DALE_SHOT_MAT = new THREE.MeshBasicMaterial({ color: 0xffd166 });
const GUN_GEO = new THREE.BoxGeometry(0.10, 0.14, 0.34);
const GUN_MAT = new THREE.MeshBasicMaterial({ color: 0x1b1024 });

const FLEE_ANGLES = [0, 0.55, -0.55, 1.1, -1.1, 1.65, -1.65, 2.35, -2.35];

function canStep(x, z, r = 0.42) {
  if (!walkable(x, z)) return false;
  const cols = queryCols(x, z, r + 0.8);
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) return false;
  }
  return true;
}

function isShotBlocked(x0, z0, x1, z1) {
  const dx = x1 - x0, dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  if (len < 1e-4) return false;
  const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
  const cols = queryCols(mx, mz, len * 0.5 + 1.5);
  const invX = Math.abs(dx) > 1e-6 ? 1 / dx : 1e9;
  const invZ = Math.abs(dz) > 1e-6 ? 1 / dz : 1e9;
  for (let i = 0; i < cols.length; i++) {
    const c = cols[i];
    if ((c.x1 - c.x0) < 0.7 && (c.z1 - c.z0) < 0.7) continue;
    let t1 = (c.x0 - x0) * invX, t2 = (c.x1 - x0) * invX;
    let tmin = Math.min(t1, t2), tmax = Math.max(t1, t2);
    t1 = (c.z0 - z0) * invZ; t2 = (c.z1 - z0) * invZ;
    tmin = Math.max(tmin, Math.min(t1, t2));
    tmax = Math.min(tmax, Math.max(t1, t2));
    if (tmax >= Math.max(0, tmin) && tmin >= 0 && tmin <= 1) return true;
  }
  return false;
}

function makeDebtor(def, ctx) {
  const g = person(def.look);
  const gy = elev(def.x, def.z);
  g.position.set(def.x, gy + 0.08, def.z);
  g.userData.ph = 0;

  const arrowMat = new THREE.MeshBasicMaterial({ color: def.arrowColor });
  const arrow = new THREE.Mesh(ARROW_GEO, arrowMat);
  arrow.position.set(0, 2.55, 0);
  arrow.castShadow = false;
  arrow.receiveShadow = false;
  g.add(arrow);

  const flashMesh = new THREE.Mesh(HIT_FLASH_GEO, HIT_FLASH_MAT);
  flashMesh.position.y = 0.96;
  flashMesh.visible = false;
  flashMesh.castShadow = false;
  g.add(flashMesh);

  let gun = null;
  let beam = null;
  if (def.behavior === 'fight') {
    gun = new THREE.Mesh(GUN_GEO, GUN_MAT);
    gun.position.set(0.28, 1.05, 0.34);
    gun.visible = false;
    gun.castShadow = false;
    g.add(gun);

    beam = new THREE.Mesh(DALE_BEAM_GEO, DALE_BEAM_MAT);
    beam.position.set(0, 0.25, 0);
    beam.visible = false;
    beam.castShadow = false;
    ctx.addMesh(beam);
  }

  ctx.addMesh(g);

  const t = {
    id: def.id,
    name: def.name,
    behavior: def.behavior,
    owed: def.owed,
    x: def.x,
    z: def.z,
    y: gy,
    vx: 0,
    vz: 0,
    yaw: 0,
    hp: def.hp,
    maxHp: def.hp,
    active: true,
    collected: false,
    alerted: false,
    fleeing: false,
    witnessCalled: false,
    flashT: 0,
    aimT: 0,
    fireCd: 0.9,
    meleeCd: 0,
    color: def.arrowColor,
    g,
    arrow,
    arrowMat,
    flashMesh,
    gun,
    beam,
    onHit(dmg, kx = 0, kz = 0) {
      if (!t.active || t.collected) return { hit: false, downed: false };
      t.hp = Math.max(0, t.hp - dmg);
      t.flashT = 0.16;
      if (t.flashMesh) t.flashMesh.visible = true;
      const len = Math.hypot(kx, kz);
      if (len > 0.05) {
        const nx = t.x + (kx / len) * 0.55;
        const nz = t.z + (kz / len) * 0.55;
        if (canStep(nx, nz)) { t.x = nx; t.z = nz; }
      }
      if (def.behavior === 'flee' && !t.fleeing) {
        t.fleeing = true;
        t.alerted = true;
        toast(`${def.name} IS RUNNING! CATCH HIM!`);
      } else if (def.behavior === 'fight' && !t.alerted) {
        t.alerted = true;
        if (t.gun) t.gun.visible = true;
        triggerDaleWitness(t);
      }
      if (t.hp <= 0) {
        t.active = false;
        if (t.arrow) t.arrow.visible = false;
        if (t.beam) t.beam.visible = false;
        if (t.gun) t.gun.visible = false;
        g.visible = false;
        if (def.behavior === 'fight') {
          spawnCashDrop(t, ctx);
        } else {
          collectDebtor(t, ctx);
        }
        return { hit: true, downed: true };
      }
      return { hit: true, downed: false };
    }
  };
  ctx.addTarget(t);
  return t;
}

function triggerDaleWitness(t) {
  if (t.witnessCalled) return;
  t.witnessCalled = true;
  const res = NPC.startWitnessCall(t.x, t.z, 'GUNSHOT', 32);
  if (res && res.witness) toast('WITNESS CALLING POLICE!');
}

function spawnCashDrop(t, ctx) {
  const mat = new THREE.MeshBasicMaterial({ color: 0x8be04e });
  const bag = new THREE.Mesh(CASH_BAG_GEO, mat);
  const gy = elev(t.x, t.z);
  bag.position.set(t.x, gy + 0.55, t.z);
  bag.castShadow = false;
  ctx.addMesh(bag);
  ctx.data.drop = { x: t.x, z: t.z, gy, mesh: bag, mat, debtor: t };
  toast(`GRAB ${t.name}'S CASH BAG!`);
  ctx.setObjective({
    x: t.x,
    z: t.z,
    r: 3.6,
    label: `Grab ${t.name}'s rent cash ($${t.owed})`,
    progress: `${ctx.data.collectedCount}/3`,
    color: 0x8be04e
  });
}

function collectDebtor(t, ctx) {
  if (t.collected) return;
  t.collected = true;
  t.active = false;
  ctx.removeTarget(t);
  if (t.g) t.g.visible = false;
  if (t.beam) t.beam.visible = false;
  ctx.data.collectedCount++;
  Aud.cash();
  Controls.haptic(14);
  if (t.behavior === 'pay') {
    toast(`${t.name} PAID $${t.owed}!`);
  } else {
    toast(`COLLECTED $${t.owed} FROM ${t.name}!`);
  }
  advanceObjective(ctx);
}

function advanceObjective(ctx) {
  if (ctx.data.drop) {
    const dr = ctx.data.drop;
    ctx.setObjective({
      x: dr.x,
      z: dr.z,
      r: 3.6,
      label: `Grab ${dr.debtor.name}'s rent cash ($${dr.debtor.owed})`,
      progress: `${ctx.data.collectedCount}/3`,
      color: 0x8be04e
    });
    return;
  }
  const uncollected = ctx.data.debtors.filter(d => !d.collected);
  let remaining = null;
  if (uncollected.length === ctx.data.debtors.length) {
    remaining = uncollected[0];
  } else if (uncollected.length > 0) {
    remaining = uncollected.reduce((best, cur) => (
      Math.hypot(cur.x - P.x, cur.z - P.z) < Math.hypot(best.x - P.x, best.z - P.z) ? cur : best
    ), uncollected[0]);
  }
  if (remaining) {
    ctx.data.focusId = remaining.id;
    const label = remaining.behavior === 'pay'
      ? `Collect from ${remaining.name} at Melody's Bar`
      : remaining.behavior === 'flee'
        ? `Confront ${remaining.name} at Strip Mall`
        : `Collect from ${remaining.name} at South Houses`;
    ctx.setObjective({
      x: remaining.x,
      z: remaining.z,
      r: 5.2,
      label,
      progress: `${ctx.data.collectedCount}/3`,
      color: remaining.color
    });
  } else {
    ctx.data.focusId = null;
    ctx.data.returning = true;
    toast("ALL RENT COLLECTED! BACK TO DOT'S DINER");
    ctx.setObjective({
      x: DINER_DROP.x,
      z: DINER_DROP.z,
      r: DINER_DROP.r,
      label: "Deliver cash to Brian at Dot's Diner",
      progress: '3/3',
      color: 0xf9c74f
    });
  }
}

function spawnEnemyShot(t, ctx) {
  const m = new THREE.Mesh(DALE_SHOT_GEO, DALE_SHOT_MAT);
  m.castShadow = false;
  const ang = Math.atan2(P.x - t.x, P.z - t.z) + (Math.random() - 0.5) * 0.16;
  const ux = Math.sin(ang), uz = Math.cos(ang);
  const sy = t.y + 1.1;
  m.position.set(t.x + ux * 0.7, sy, t.z + uz * 0.7);
  m.rotation.y = ang;
  ctx.addMesh(m);
  ctx.data.shots.push({ m, x: t.x + ux * 0.7, y: sy, z: t.z + uz * 0.7, ux, uz, speed: 22, life: 1.5 });
  Aud.shot(0.65);
}

export const RENT_COLLECTION_MISSION = registerMission({
  id: 'm01_rent',
  title: 'RENT COLLECTION',
  giver: 'BRIAN',
  brief: 'Three tenants owe back rent across Key Lento: Sal at Melody\'s Bar, Toby at the Strip Mall, and Dale in the South Houses. Watch yourself—not everyone pays nicely.',
  reward: 1500,
  timeLimit: 300,
  repeatable: true,
  clearWantedOnPass: true,
  marker: {
    x: 2.2,
    z: -19.6,
    r: 3.3,
    color: 0xf9c74f,
    label: 'BRIAN • RENT COLLECTION'
  },

  onStart(ctx) {
    ctx.data.collectedCount = 0;
    ctx.data.returning = false;
    ctx.data.drop = null;
    ctx.data.shots = [];
    ctx.data.bobT = 0;
    ctx.data.gpsT = 0;
    ctx.data.focusId = null;
    ctx.data.debtors = DEBTOR_DEFS.map(def => makeDebtor(def, ctx));
    advanceObjective(ctx);
  },

  onUpdate(ctx, dt) {
    ctx.data.bobT += dt;

    // Update Dale's telegraphed projectiles (wall-blocked & updates HUD HP bar immediately)
    for (let i = ctx.data.shots.length - 1; i >= 0; i--) {
      const s = ctx.data.shots[i];
      s.life -= dt;
      const nx = s.x + s.ux * s.speed * dt;
      const nz = s.z + s.uz * s.speed * dt;
      if (isShotBlocked(s.x, s.z, nx, nz)) {
        s.life = 0;
      } else {
        s.x = nx;
        s.z = nz;
        s.m.position.set(s.x, s.y, s.z);
        if (Math.hypot(s.x - P.x, s.z - P.z) < 0.78) {
          P.hurt(9, 0.55, s.ux * 0.4, s.uz * 0.4);
          Game.hud();
          s.life = 0;
        }
      }
      if (s.life <= 0) {
        if (s.m.parent) s.m.parent.remove(s.m);
        ctx.data.shots.splice(i, 1);
      }
    }

    // Dropped cash bag from Dale (do not pause other debtors while bag waits)
    if (ctx.data.drop) {
      const dr = ctx.data.drop;
      dr.mesh.rotation.y += dt * 2.4;
      dr.mesh.position.y = dr.gy + 0.55 + Math.sin(ctx.data.bobT * 4.5) * 0.14;
      if (Math.hypot(P.x - dr.x, P.z - dr.z) <= 2.6) {
        if (dr.mesh.parent) dr.mesh.parent.remove(dr.mesh);
        dr.mat.dispose();
        const debtor = dr.debtor;
        ctx.data.drop = null;
        collectDebtor(debtor, ctx);
      }
    }

    // Active debtor interactions & AI (all uncollected debtors respond cleanly if approached)
    for (const d of ctx.data.debtors) {
      if (d.collected || !d.active) continue;
      if (d.flashT > 0) {
        d.flashT = Math.max(0, d.flashT - dt);
        if (d.flashT === 0 && d.flashMesh) d.flashMesh.visible = false;
      }
      const isFocused = d.id === ctx.data.focusId;
      if (d.arrow) {
        d.arrow.rotation.y += dt * 2.6;
        d.arrow.position.y = 2.55 + Math.sin(ctx.data.bobT * 4.2) * 0.16;
        d.arrow.scale.setScalar(isFocused ? 1.15 : 0.78);
        d.arrow.visible = true;
      }

      const dist = Math.hypot(P.x - d.x, P.z - d.z);
      d.y = elev(d.x, d.z);

      if (d.behavior === 'pay') {
        d.yaw = Math.atan2(P.x - d.x, P.z - d.z);
        d.g.rotation.y = d.yaw;
        d.g.position.set(d.x, d.y + 0.08, d.z);
        if (dist <= 4.2) {
          collectDebtor(d, ctx);
        }
      } else if (d.behavior === 'flee') {
        if (!d.fleeing && dist <= 13.5) {
          d.fleeing = true;
          d.alerted = true;
          ctx.data.focusId = d.id;
          toast(`${d.name} IS RUNNING! CATCH HIM!`);
        }
        if (d.fleeing) {
          if (dist > 95) {
            ctx.fail(`${d.name} GOT AWAY`);
            return;
          }
          if (dist <= 3.0) {
            collectDebtor(d, ctx);
            continue;
          }
          const fx = (d.x - P.x) / Math.max(0.1, dist);
          const fz = (d.z - P.z) / Math.max(0.1, dist);
          const sp = 4.9;
          for (const off of FLEE_ANGLES) {
            const c = Math.cos(off), sn = Math.sin(off);
            const dx = fx * c - fz * sn;
            const dz = fx * sn + fz * c;
            const nx = d.x + dx * sp * dt;
            const nz = d.z + dz * sp * dt;
            if (canStep(nx, nz)) {
              d.x = nx;
              d.z = nz;
              d.yaw = Math.atan2(dx, dz);
              d.g.userData.ph += dt * sp * 1.9;
              swing(d.g, d.g.userData.ph, 0.85, d.yaw, false);
              break;
            }
          }
          d.y = elev(d.x, d.z);
          if (isFocused || Math.hypot(P.x - d.x, P.z - d.z) < 28) {
            ctx.data.gpsT = (ctx.data.gpsT || 0) - dt;
            const rePin = ctx.data.gpsT <= 0 && dist > 12;
            if (rePin) ctx.data.gpsT = 0.5;
            ctx.moveObjective(
              d.x,
              d.z,
              `Catch ${d.name} before he escapes!`,
              `${ctx.data.collectedCount}/3`,
              rePin
            );
          }
        } else {
          d.yaw = Math.atan2(P.x - d.x, P.z - d.z);
        }
        d.g.rotation.y = d.yaw;
        d.g.position.set(d.x, d.y + 0.08, d.z);
      } else if (d.behavior === 'fight') {
        d.yaw = Math.atan2(P.x - d.x, P.z - d.z);
        d.g.rotation.y = d.yaw;
        if (!d.alerted && dist <= 12.5) {
          d.alerted = true;
          if (d.gun) d.gun.visible = true;
          toast(`${d.name} REFUSES TO PAY!`);
          triggerDaleWitness(d);
        }
        if (d.alerted) {
          if (d.meleeCd > 0) d.meleeCd -= dt;
          const losClear = !isShotBlocked(d.x, d.z, P.x, P.z);
          if (dist <= 2.2) {
            if (d.beam) d.beam.visible = false;
            if (d.meleeCd <= 0) {
              d.meleeCd = 1.1;
              P.hurt(10, 0.55, Math.sin(d.yaw) * 0.6, Math.cos(d.yaw) * 0.6);
              Game.hud();
            }
          } else if (dist <= 22 && losClear) {
            if (d.aimT > 0) {
              d.aimT -= dt;
              if (d.beam) {
                d.beam.visible = true;
                d.beam.position.set(d.x, d.y + 0.95, d.z);
                d.beam.rotation.y = d.yaw;
                d.beam.scale.z = Math.max(1, Math.min(20, dist));
              }
              if (d.aimT <= 0) {
                if (d.beam) d.beam.visible = false;
                spawnEnemyShot(d, ctx);
                d.fireCd = 1.9;
              }
            } else {
              d.fireCd -= dt;
              if (d.fireCd <= 0) d.aimT = 0.65;
            }
          } else {
            if (d.beam) d.beam.visible = false;
            d.aimT = 0;
            // Reposition slightly toward player when blocked or far
            if (dist > 3.5 && dist < 26) {
              const stepSp = 2.7;
              const ux = (P.x - d.x) / Math.max(0.1, dist);
              const uz = (P.z - d.z) / Math.max(0.1, dist);
              const nx = d.x + ux * stepSp * dt;
              const nz = d.z + uz * stepSp * dt;
              if (canStep(nx, nz)) {
                d.x = nx; d.z = nz;
                d.y = elev(d.x, d.z);
                d.g.userData.ph += dt * stepSp * 1.9;
                swing(d.g, d.g.userData.ph, 0.65, d.yaw, false);
              }
            }
          }
        }
        d.g.position.set(d.x, d.y + 0.08, d.z);
      }
    }

    // Final drop-off at Dot's Diner
    if (ctx.data.returning) {
      if (Math.hypot(P.x - DINER_DROP.x, P.z - DINER_DROP.z) <= DINER_DROP.r) {
        Wanted.reset();
        ctx.complete(1500);
        toast('PASSED! 15% PAWN SHOP DISCOUNT UNLOCKED');
      }
    }
  },

  onCleanup(ctx) {
    if (ctx.data.debtors) {
      for (const d of ctx.data.debtors) {
        if (d.arrowMat) d.arrowMat.dispose();
        if (d.beam && d.beam.parent) d.beam.parent.remove(d.beam);
        if (d.g && d.g.parent) d.g.parent.remove(d.g);
      }
    }
    if (ctx.data.drop) {
      if (ctx.data.drop.mesh && ctx.data.drop.mesh.parent) ctx.data.drop.mesh.parent.remove(ctx.data.drop.mesh);
      if (ctx.data.drop.mat) ctx.data.drop.mat.dispose();
    }
    if (ctx.data.shots) {
      for (const s of ctx.data.shots) {
        if (s.m && s.m.parent) s.m.parent.remove(s.m);
      }
      ctx.data.shots = [];
    }
  }
});
