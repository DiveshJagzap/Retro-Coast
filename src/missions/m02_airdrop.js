import * as THREE from 'three';
import { Aud } from '../audio/audio.js';
import { KEY_LENTO } from '../data/key-lento/index.js';
import { Game } from '../game/game.js';
import { Wanted } from '../game/wanted.js';
import { Controls } from '../input/controls.js';
import { P } from '../player/player.js';
import { toast } from '../ui/ui.js';
import { Veh } from '../vehicles/vehicles.js';
import { ensureAirShadow } from '../vehicles/flight.js';
import { elev } from '../world/geometry.js';
import { registerMission } from './engine.js';

// Stage 29 — Mission 2: Air Drop
// Board Pelican Seaplane at East Pier -> fly through 3 glowing sky rings ->
// press contextual DROP button inside the South Beach drop zone (crate + parachute drift) ->
// return to East Pier & land softly to earn $2,500.
// Optional low-altitude flyover across Downtown / Strip triggers 1-2★ coastal patrol heat.

const PIER_SPAWN = KEY_LENTO.landmarks.seaplanePier.plane; // { x: 318, y: 0, z: -28, rotY: Math.PI / 2 }
const DROP_CFG = KEY_LENTO.landmarks.dropZone || { x: -95, z: 112, r: 10 };

const SKY_RINGS = [
  { x: 380, z: 22,  alt: 11, r: 14, label: 'Fly through Sky Ring 1/3 (East Bay)' },
  { x: 185, z: 135, alt: 13, r: 14, label: 'Fly through Sky Ring 2/3 (South Reef)' },
  { x: 18,  z: 140, alt: 12, r: 14, label: 'Fly through Sky Ring 3/3 (Beach Approach)' }
];

const DROP_RADIUS = 20;
const RETURN_RADIUS = 16;

// Shared lightweight geometries (castShadow = false on all mission props)
const SKY_TORUS_GEO = new THREE.TorusGeometry(9.5, 0.62, 8, 28);
const SKY_HALO_GEO = new THREE.TorusGeometry(8.1, 0.24, 6, 24);
const DROP_CYL_GEO = new THREE.CylinderGeometry(DROP_RADIUS * 0.85, DROP_RADIUS * 0.85, 28, 20, 1, true);
const X_BAR_GEO = new THREE.BoxGeometry(10.5, 0.14, 1.85);
const X_OUTLINE_GEO = new THREE.BoxGeometry(11.1, 0.10, 2.45);
const CRATE_GEO = new THREE.BoxGeometry(1.8, 1.35, 1.8);
const CRATE_BAND_GEO = new THREE.BoxGeometry(1.88, 0.28, 1.88);
const CHUTE_GEO = new THREE.SphereGeometry(2.8, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52);
const CORD_GEO = new THREE.CylinderGeometry(0.04, 0.04, 3.6, 4);

const OUT_MAT = new THREE.MeshBasicMaterial({ color: 0x1b1024 });
const X_MAT = new THREE.MeshBasicMaterial({ color: 0xff5fa2 });
const CRATE_MAT = new THREE.MeshBasicMaterial({ color: 0xd49a52 });
const CRATE_STRIPE_MAT = new THREE.MeshBasicMaterial({ color: 0xf9c74f });
const CHUTE_MAT = new THREE.MeshBasicMaterial({ color: 0xfff8e8, side: THREE.DoubleSide });
const CORD_MAT = new THREE.MeshBasicMaterial({ color: 0x1b1024 });

function getSeaplane() {
  return Veh.list.find(v => v.s && v.s.plane) || null;
}

function resetSeaplane() {
  const pl = getSeaplane();
  if (!pl) return null;
  if (P.veh === pl) {
    pl.drv = false;
    P.veh = null;
    if (P.g) P.g.visible = true;
    Controls.set('walk');
  }
  pl.x = PIER_SPAWN.x;
  pl.z = PIER_SPAWN.z;
  pl.sx = PIER_SPAWN.x;
  pl.sz = PIER_SPAWN.z;
  pl.h = PIER_SPAWN.rotY;
  pl.vx = 0;
  pl.vz = 0;
  pl.vy = 0;
  pl.alt = 0;
  pl.rotorSpin = 0;
  pl.hp = pl.maxHp || 380;
  pl.dmgCd = 0;
  pl.dmgStage = 0;
  pl.wrecked = false;
  pl.onFire = false;
  pl.exploded = false;
  pl.fuse = 0;
  pl.drv = false;
  if (pl.g) {
    pl.g.position.set(pl.x, 0.18, pl.z);
    pl.g.rotation.order = 'YXZ';
    pl.g.rotation.set(0, pl.h - Math.PI / 2, 0);
  }
  const sh = ensureAirShadow(pl);
  if (sh) sh.visible = false;
  return pl;
}

function makeSkyRing(def) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: 0xf9c74f, transparent: true, opacity: 0.72, depthWrite: false
  });
  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x38b6ff, transparent: true, opacity: 0.42, depthWrite: false
  });
  const outer = new THREE.Mesh(SKY_TORUS_GEO, mat);
  const inner = new THREE.Mesh(SKY_HALO_GEO, haloMat);
  outer.castShadow = outer.receiveShadow = false;
  inner.castShadow = inner.receiveShadow = false;
  g.add(outer, inner);
  g.position.set(def.x, def.alt + 1.2, def.z);
  g.userData = { mat, haloMat, inner };
  return g;
}

function makeBeachX() {
  const g = new THREE.Group();
  const gy = elev(DROP_CFG.x, DROP_CFG.z);
  const o1 = new THREE.Mesh(X_OUTLINE_GEO, OUT_MAT);
  const o2 = new THREE.Mesh(X_OUTLINE_GEO, OUT_MAT);
  const b1 = new THREE.Mesh(X_BAR_GEO, X_MAT);
  const b2 = new THREE.Mesh(X_BAR_GEO, X_MAT);
  o1.rotation.y = Math.PI / 4;
  o2.rotation.y = -Math.PI / 4;
  b1.rotation.y = Math.PI / 4;
  b2.rotation.y = -Math.PI / 4;
  b1.position.y = b2.position.y = 0.04;
  [o1, o2, b1, b2].forEach(m => { m.castShadow = m.receiveShadow = false; });
  g.add(o1, o2, b1, b2);
  g.position.set(DROP_CFG.x, gy + 0.08, DROP_CFG.z);
  return g;
}

function makeDropCylinder() {
  const mat = new THREE.MeshBasicMaterial({
    color: 0xff5fa2, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const m = new THREE.Mesh(DROP_CYL_GEO, mat);
  m.position.set(DROP_CFG.x, 14, DROP_CFG.z);
  m.castShadow = m.receiveShadow = false;
  m.visible = false;
  m.userData = { mat };
  return m;
}

function makePackage(startX, startY, startZ) {
  const g = new THREE.Group();
  const crate = new THREE.Mesh(CRATE_GEO, CRATE_MAT);
  const outline = new THREE.Mesh(CRATE_GEO, OUT_MAT);
  outline.scale.setScalar(1.06);
  const band = new THREE.Mesh(CRATE_BAND_GEO, CRATE_STRIPE_MAT);
  crate.castShadow = outline.castShadow = band.castShadow = false;

  const chute = new THREE.Group();
  chute.position.y = 3.2;
  const canopy = new THREE.Mesh(CHUTE_GEO, CHUTE_MAT);
  canopy.position.y = 0.85;
  canopy.castShadow = false;
  chute.add(canopy);
  [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]].forEach(([cx, cz]) => {
    const cord = new THREE.Mesh(CORD_GEO, CORD_MAT);
    cord.position.set(cx * 0.52, -0.75, cz * 0.52);
    cord.rotation.z = cx > 0 ? 0.3 : -0.3;
    cord.rotation.x = cz > 0 ? -0.3 : 0.3;
    cord.castShadow = false;
    chute.add(cord);
  });

  g.add(outline, crate, band, chute);
  g.position.set(startX, startY, startZ);
  g.userData = { chute, landed: false, t: 0, startX, startY, startZ };
  return g;
}

function syncBlips(ctx) {
  const blips = [];
  if (ctx.data.phase === 1) {
    for (let i = ctx.data.ringIdx; i < SKY_RINGS.length; i++) {
      const r = SKY_RINGS[i];
      blips.push({
        x: r.x,
        z: r.z,
        color: i === ctx.data.ringIdx ? '#f9c74f' : '#38b6ff',
        r: i === ctx.data.ringIdx ? 5 : 3.2
      });
    }
  }
  ctx.setExtraBlips(blips);
}

function performDrop(ctx) {
  if (!ctx || ctx.data.phase !== 2 || ctx.data.pkg) return;
  const pl = getSeaplane();
  if (!pl || P.veh !== pl) return;
  const d = Math.hypot(pl.x - DROP_CFG.x, pl.z - DROP_CFG.z);
  if (d > DROP_RADIUS) {
    toast('FLY INSIDE THE DROP ZONE!');
    return;
  }
  ctx.clearAction();
  const startY = Math.max(elev(pl.x, pl.z) + 2.2, (pl.alt || 0) + 0.5);
  const pkg = makePackage(pl.x, startY, pl.z);
  ctx.addMesh(pkg);
  ctx.data.pkg = pkg;
  if (ctx.data.dropCyl) ctx.data.dropCyl.visible = false;
  Aud.cardFlip();
  Controls.haptic(16);
  toast('PACKAGE AWAY!');
  ctx.setObjectiveText('Watch the package touch down...', '4/5');
}

export const AIR_DROP_MISSION = registerMission({
  id: 'm02_airdrop',
  title: 'AIR DROP',
  giver: 'BRIAN',
  brief: 'Take the Pelican Seaplane from East Pier, bank through 3 sky rings across the reef, drop the crate on the South Beach X, then return and land softly at the pier.',
  reward: 2500,
  timeLimit: 270,
  repeatable: true,
  clearWantedOnPass: false,
  marker: {
    x: 294,
    z: -22,
    r: 3.6,
    color: 0x38b6ff,
    label: 'AIR DROP'
  },

  onStart(ctx) {
    const pl = resetSeaplane();
    ctx.data.plane = pl;
    ctx.data.phase = 0; // 0=board, 1=rings, 2=drop, 3=return
    ctx.data.ringIdx = 0;
    ctx.data.ringMeshes = [];
    ctx.data.pkg = null;
    ctx.data.bobT = 0;
    ctx.data.buzzCd = 0;
    ctx.data.buzzCount = 0;

    for (let i = 0; i < SKY_RINGS.length; i++) {
      const m = makeSkyRing(SKY_RINGS[i]);
      m.visible = false;
      ctx.addMesh(m);
      ctx.data.ringMeshes.push(m);
    }

    ctx.data.beachX = ctx.addMesh(makeBeachX());
    ctx.data.dropCyl = ctx.addMesh(makeDropCylinder());

    ctx.setObjective({
      x: PIER_SPAWN.x,
      z: PIER_SPAWN.z,
      r: 8,
      label: 'Board Pelican Seaplane at East Pier',
      progress: '0/5',
      color: 0x38b6ff
    });
    syncBlips(ctx);
  },

  onUpdate(ctx, dt) {
    ctx.data.bobT += dt;
    const pl = ctx.data.plane || getSeaplane();
    if (!pl || pl.wrecked || pl.exploded || pl.hp <= 0) {
      ctx.fail('SEAPLANE DESTROYED');
      return;
    }

    // Optional dynamic 1-2★ coastal patrol heat for buzzing Downtown/Strip too low
    if (ctx.data.buzzCd > 0) ctx.data.buzzCd -= dt;
    if (
      P.veh === pl &&
      (pl.alt || 0) > 0.35 &&
      (pl.alt || 0) < 9.5 &&
      pl.x > -110 && pl.x < 95 &&
      pl.z > -38 && pl.z < 12 &&
      ctx.data.buzzCd <= 0 &&
      ctx.data.buzzCount < 2
    ) {
      ctx.data.buzzCd = 18;
      ctx.data.buzzCount++;
      Game.triggerCrime('LOW FLYOVER', pl.x, pl.z);
    }

    // Phase 0: Board Pelican Seaplane
    if (ctx.data.phase === 0) {
      if (P.veh === pl) {
        ctx.data.phase = 1;
        ctx.data.ringIdx = 0;
        ctx.data.ringMeshes.forEach((m, i) => {
          m.visible = true;
          m.userData.mat.opacity = i === 0 ? 0.85 : 0.28;
          m.userData.haloMat.opacity = i === 0 ? 0.55 : 0.16;
        });
        toast('AIRBORNE! HIT GAS + UP TO TAKE OFF');
        ctx.setObjective({
          x: SKY_RINGS[0].x,
          z: SKY_RINGS[0].z,
          r: SKY_RINGS[0].r,
          label: SKY_RINGS[0].label,
          progress: '1/5',
          color: 0xf9c74f
        });
        syncBlips(ctx);
      }
      return;
    }

    // Orient & pulse sky rings smoothly
    for (let i = 0; i < ctx.data.ringMeshes.length; i++) {
      const m = ctx.data.ringMeshes[i];
      if (!m.visible) continue;
      const active = i === ctx.data.ringIdx && ctx.data.phase === 1;
      const rDef = SKY_RINGS[i];
      const next = SKY_RINGS[i + 1] || DROP_CFG;
      m.rotation.y = Math.atan2(next.x - rDef.x, next.z - rDef.z);
      m.userData.inner.rotation.z += dt * (active ? 2.4 : 0.6);
      const pulse = active ? (1 + Math.sin(ctx.data.bobT * 5) * 0.06) : 0.88;
      m.scale.setScalar(pulse);
    }

    // Phase 1: Fly through 3 glowing sky rings
    if (ctx.data.phase === 1) {
      const r = SKY_RINGS[ctx.data.ringIdx];
      const hd = Math.hypot(pl.x - r.x, pl.z - r.z);
      const vd = Math.abs((pl.alt || 0) - r.alt);
      if (P.veh === pl && hd <= r.r && vd <= 11.5) {
        const cleared = ctx.data.ringMeshes[ctx.data.ringIdx];
        if (cleared) cleared.visible = false;
        ctx.data.ringIdx++;
        Aud.cardFlip();
        Controls.haptic(14);
        if (ctx.data.ringIdx >= SKY_RINGS.length) {
          ctx.data.phase = 2;
          if (ctx.data.dropCyl) ctx.data.dropCyl.visible = true;
          toast('RINGS CLEAR! HEAD TO SOUTH BEACH DROP ZONE');
          ctx.setObjective({
            x: DROP_CFG.x,
            z: DROP_CFG.z,
            r: DROP_RADIUS,
            label: 'Fly over South Beach X & press DROP',
            progress: '4/5',
            color: 0xff5fa2
          });
        } else {
          const nextR = SKY_RINGS[ctx.data.ringIdx];
          const nm = ctx.data.ringMeshes[ctx.data.ringIdx];
          if (nm) {
            nm.userData.mat.opacity = 0.85;
            nm.userData.haloMat.opacity = 0.55;
          }
          toast(`RING ${ctx.data.ringIdx}/3 CLEAR!`);
          ctx.setObjective({
            x: nextR.x,
            z: nextR.z,
            r: nextR.r,
            label: nextR.label,
            progress: `${ctx.data.ringIdx + 1}/5`,
            color: 0xf9c74f
          });
        }
        syncBlips(ctx);
      }
      return;
    }

    // Phase 2: Drop package inside South Beach drop-zone cylinder
    if (ctx.data.phase === 2) {
      if (ctx.data.dropCyl && ctx.data.dropCyl.visible) {
        ctx.data.dropCyl.rotation.y += dt * 0.9;
        ctx.data.dropCyl.userData.mat.opacity = 0.14 + Math.sin(ctx.data.bobT * 4.5) * 0.05;
      }

      if (!ctx.data.pkg) {
        const inside = P.veh === pl && Math.hypot(pl.x - DROP_CFG.x, pl.z - DROP_CFG.z) <= DROP_RADIUS;
        if (inside) {
          if (!ctx._dropShown) {
            ctx._dropShown = true;
            ctx.setAction('DROP [G]', performDrop);
          }
        } else if (ctx._dropShown) {
          ctx._dropShown = false;
          ctx.clearAction();
        }
      } else {
        // Animate crate + parachute drifting cleanly onto the painted beach X
        const ud = ctx.data.pkg.userData;
        ud.t += dt;
        const gy = elev(DROP_CFG.x, DROP_CFG.z) + 0.68;
        const dur = 2.4;
        const k = Math.min(1, ud.t / dur);
        const ease = 1 - Math.pow(1 - k, 2);
        const sway = k < 1 ? Math.sin(ud.t * 4.2) * (1 - k) * 1.4 : 0;
        const px = ud.startX + (DROP_CFG.x - ud.startX) * ease + sway;
        const pz = ud.startZ + (DROP_CFG.z - ud.startZ) * ease;
        const py = ud.startY + (gy - ud.startY) * k;
        ctx.data.pkg.position.set(px, py, pz);
        ctx.data.pkg.rotation.z = k < 1 ? Math.sin(ud.t * 4.2) * 0.16 * (1 - k) : 0;

        if (k >= 1 && !ud.landed) {
          ud.landed = true;
          if (ud.chute) ud.chute.visible = false;
          ctx.data.phase = 3;
          ctx._dropShown = false;
          ctx.clearAction();
          Aud.missionStart();
          Controls.haptic(18);
          toast('PACKAGE DELIVERED! RETURN TO EAST PIER');
          ctx.setObjective({
            x: PIER_SPAWN.x,
            z: PIER_SPAWN.z,
            r: RETURN_RADIUS,
            label: 'Return & land gently at East Pier',
            progress: '5/5',
            color: 0x2ee6a8
          });
          syncBlips(ctx);
        }
      }
      return;
    }

    // Phase 3: Return to East Pier & land safely
    if (ctx.data.phase === 3) {
      const dist = Math.hypot(pl.x - PIER_SPAWN.x, pl.z - PIER_SPAWN.z);
      const spd = Math.hypot(pl.vx, pl.vz);
      if (dist <= RETURN_RADIUS && (pl.alt || 0) <= 1.2 && spd <= 10) {
        if (Wanted.stars > 0 && Wanted.evading) Wanted.reset();
        ctx.complete(2500);
      }
    }
  },

  onCleanup(ctx) {
    if (ctx.data.ringMeshes) {
      for (const m of ctx.data.ringMeshes) {
        if (m.userData && m.userData.mat) m.userData.mat.dispose();
        if (m.userData && m.userData.haloMat) m.userData.haloMat.dispose();
        if (m.parent) m.parent.remove(m);
      }
      ctx.data.ringMeshes = [];
    }
    if (ctx.data.dropCyl) {
      if (ctx.data.dropCyl.userData && ctx.data.dropCyl.userData.mat) ctx.data.dropCyl.userData.mat.dispose();
      if (ctx.data.dropCyl.parent) ctx.data.dropCyl.parent.remove(ctx.data.dropCyl);
      ctx.data.dropCyl = null;
    }
    if (ctx.data.beachX && ctx.data.beachX.parent) {
      ctx.data.beachX.parent.remove(ctx.data.beachX);
      ctx.data.beachX = null;
    }
    if (ctx.data.pkg && ctx.data.pkg.parent) {
      ctx.data.pkg.parent.remove(ctx.data.pkg);
      ctx.data.pkg = null;
    }
    ctx._dropShown = false;
    resetSeaplane();
  }
});
