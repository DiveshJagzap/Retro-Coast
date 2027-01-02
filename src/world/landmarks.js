import * as THREE from 'three';
import { KEY_LENTO } from '../data/key-lento/index.js';
import { scene } from '../engine/renderer.js';
import { TM } from '../engine/textures.js';
import { Game } from '../game/game.js';
import { VT } from '../config/vehicles.js';
import { car } from '../vehicles/models.js';
import { Veh } from '../vehicles/vehicles.js';
import { COL, LM, NOGO, walk } from './geometry.js';
import { box, door, hip, inst, lot, plane, sign, wins } from './helpers.js';
import { Occlusion } from './occlusion.js';
import { clearNightRefs, getNightMats, registerDockGlow, registerLampGlow } from './nightLights.js';
import {
  acUnit,
  alleyCrate,
  barricade,
  basketballHoop,
  buildBackAlley,
  buildRooftopProps,
  clothesline,
  curvedAwning,
  fireHydrant,
  junkCar,
  kayak,
  mailbox,
  parkBench,
  powerPole,
  roofVent,
  saggingWire,
  trashCan
} from './props.js';

export function diner(d = KEY_LENTO.landmarks.diner) {
  const { x, z, w, h, d: dp } = d;
  const body = box(w, h, dp, 0xe8d9bc, x, 0, z, { c: 1, t: 'stucco', hull: 0.05 });
  box(w + 0.25, 1.35, dp + 0.25, 0xffffff, x, 0, z, { t: 'brick', e: 0 });
  // Curved corrugated awning matching 33568.jpg
  const roof = box(w + 0.6, 0.55, dp + 0.6, d.roofColor, x, h, z, { t: 'metalr', hull: 0.04 });
  const awning = curvedAwning(w + 0.4, 1.15, 0xb8c2ca, x, h - 1.35, z + dp / 2 + 0.05);
  // Vestibule front entry porch
  const vest = box(2.8, 2.7, 1.5, 0xe8d9bc, x, 0, z + dp / 2 + 0.75, { hull: 0.04, t: 'stucco' });
  const vestRoof = box(3.1, 0.36, 1.8, d.roofColor, x, 2.7, z + dp / 2 + 0.75, { e: 0, t: 'metalr' });
  buildRooftopProps(x, h + 0.55, z, w + 0.3, dp + 0.3, 'diner', 0);
  buildBackAlley(x, z, w, dp, 0);
  sign(d.signText, '#f4efe6', '#d62828', 4.4, 1.7, x, h + 1.5, z + 3.2, 0, { neon: 0xff5252 });
  wins(2, 6.2, 2.6, 1.55, x, 2.45, z + dp / 2 + 0.04, 0x3b87a6, { lit: true });
  wins(1, 0, 2.1, 1.35, x + w / 2 + 0.04, 2.45, z, 0x3b87a6, { ry: Math.PI / 2, lit: true });
  wins(1, 0, 2.1, 1.35, x - w / 2 - 0.04, 2.45, z, 0x3b87a6, { ry: -Math.PI / 2, lit: true });
  door(x, 1.15, z + dp / 2 + 1.53, d.roofColor, { glassTop: 1 });
  lot(d.lot.x, d.lot.z, d.lot.w, d.lot.d, d.lot.stalls);
  const dinerGlow = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 8.5).rotateX(-Math.PI / 2), getNightMats().lampGlow);
  dinerGlow.position.set(x, 0.125, z + dp / 2 + 2.8);
  dinerGlow.visible = false;
  scene.add(dinerGlow);
  registerLampGlow(dinerGlow);
  [-1, 1].forEach(k => box(0.45, 0.85, d.lot.d, 0xc4b8a0, d.lot.x + k * (d.lot.w / 2 + 0.22), 0, d.lot.z, { c: 1, t: 'concrete', e: 0 }));
  const ps = d.poleSign;
  box(0.32, 4.4, 0.32, 0x1b1024, ps.x, 0, ps.z, { c: 1, e: 0 });
  sign(ps.top, ps.topFg, '#f4efe6', 3.4, 1.2, ps.x, 5.2, ps.z, 0, { neon: 0xff5252 });
  sign(ps.bottom, ps.bottomFg, '#f4efe6', 3.4, 1.2, ps.x, 3.9, ps.z, 0, { neon: 0xffbe2e });
  // Street dressing right outside Dot's Diner (matches 33568.jpg)
  fireHydrant(x + 10.6, z + 13.8);
  parkBench(x - 10.2, z + 13.5, 0);
  trashCan(x - 8.4, z + 13.5);
  barricade(x - 12.2, z + 11.2, 0.15);
  Occlusion.register([body, roof, awning, vest, vestRoof], x, z, Math.max(w, dp) * 0.56, h + 1.2);
  LM.push([x, z, d.mapColor]);
  if (d.parkedCar) car(d.parkedCar.x, d.parkedCar.z, d.parkedCar.color, d.parkedCar.rotY);
}

export function gas(d = KEY_LENTO.landmarks.gas) {
  const { x, z } = d;
  box(d.canopyW, 0.65, d.canopyD, d.canopyColor, x, 4.6, z + 1, { t: 'metal', hull: 0.045 });
  [[-5, -2.5], [5, -2.5], [-5, 4.5], [5, 4.5]].forEach(p => box(0.55, 4.6, 0.55, 0xe8d9bc, x + p[0], 0, z + p[1], { c: 1, t: 'stucco', e: 0 }));
  d.pumpOffsets.forEach(k => box(0.82, 1.55, 0.82, 0xd62828, x + k, 0, z + 1, { c: 1, hull: 0.03 }));
  box(d.storeW, d.storeH, d.storeD, 0xe8d9bc, x, 0, z + d.storeOffsetZ, { c: 1, t: 'stucco', hull: 0.045 });
  box(d.storeW + 0.4, 0.4, d.storeD + 0.4, 0x3b4856, x, d.storeH, z + d.storeOffsetZ, { t: 'metalr', e: 0, hull: 0.03 });
  buildRooftopProps(x, d.storeH + 0.4, z + d.storeOffsetZ, d.storeW + 0.2, d.storeD + 0.2, 'shop', 3);
  buildBackAlley(x, z + d.storeOffsetZ, d.storeW, d.storeD, 3);
  wins(2, 4, 2.4, 1.5, x, 2, z + d.storeOffsetZ + d.storeD / 2 + 0.03, 0x3b87a6, { tone: 'cool', lit: true });
  door(x + 3.4, 1.15, z + d.storeOffsetZ + d.storeD / 2 + 0.03, 0x3b4856, { glassTop: 1 });
  sign(d.signText, '#f4efe6', d.signBg, 3.6, 1.5, x, 6.8, z + 4.8, 0, { neon: 0xff9f1c });
  const gasGlow = new THREE.Mesh(new THREE.PlaneGeometry(13, 10).rotateX(-Math.PI / 2), getNightMats().lampGlow);
  gasGlow.position.set(x, 0.125, z + 1);
  gasGlow.visible = false;
  scene.add(gasGlow);
  registerLampGlow(gasGlow);
  lot(d.lot.x, d.lot.z, d.lot.w, d.lot.d, d.lot.stalls);
  trashCan(x + 10.5, z + 8.5);
  fireHydrant(x - 10.5, z + 9.2);
  LM.push([x, z, d.mapColor]);
}

export function mall(d = KEY_LENTO.landmarks.mall) {
  d.shops.forEach((shop, i) => {
    const x = d.startX + i * d.spacing;
    const w = d.spacing - 0.1;
    const b = box(w, 4.5, 8, shop.color, x, 0, d.z, { c: 1, t: 'stucco', hull: 0.045 });
    const aw = box(d.spacing + 0.1, 0.52, 1.9, 0xcabfa6, x, 3.0, d.z + 4.85, { e: 0, t: 'metal', hull: 0.03 });
    const rf = box(d.spacing + 0.1, 0.35, 8.3, 0x454354, x, 4.5, d.z, { e: 0, t: 'metalr' });
    buildRooftopProps(x, 4.85, d.z, w, 8, 'shop', i + 1);
    buildBackAlley(x, d.z, w, 8, i + 1);
    const mallNeons = [0xff77b7, 0xf9c74f, 0x56cfe1, 0x90e0ef];
    const sg = sign(shop.name, '#1b1024', '#f4efe6', 6.4, 1.3, x, 5.25, d.z + 4.08, 0, { neon: mallNeons[i % mallNeons.length] });
    wins(1, 0, 3.3, 1.65, x - 1.4, 1.9, d.z + 4.04, 0x3b87a6, { tone: 'cool', lit: i % 2 === 0 || i === 1 });
    door(x + 2.8, 1.15, d.z + 4.04, 0x454354, { glassTop: 1 });
    Occlusion.register([b, aw, rf, sg], x, d.z, d.spacing * 0.55, 5.5);
  });
  lot(d.lot.x, d.lot.z, d.lot.w, d.lot.d, d.lot.stalls);
  parkBench(d.lot.x - 12, d.lot.z + 5.2, 0);
  trashCan(d.lot.x - 9.8, d.lot.z + 5.2);
  barricade(d.lot.x + 16, d.lot.z + 4.2, -0.1);
  LM.push([d.mapX, d.z, d.mapColor]);
}

export function police(d = KEY_LENTO.landmarks.police) {
  const { x, z, w, h, d: dp } = d;
  const b = box(w, h, dp, 0xe8e2d4, x, 0, z, { c: 1, t: 'stucco', hull: 0.05 });
  const band = box(w + 0.2, 1.4, dp + 0.2, d.accentColor, x, 3, z, { e: 0 });
  const rf = box(w + 0.6, 0.55, dp + 0.6, d.accentColor, x, h, z, { t: 'metal', e: 0, hull: 0.04 });
  buildRooftopProps(x, h + 0.55, z, w + 0.3, dp + 0.3, 'shop', 0);
  buildBackAlley(x, z, w, dp, 1);
  sign(d.signText, '#f4efe6', '#2a4fb8', 7.5, 1.5, x - 1.5, 6.2, z + dp / 2 + 0.25, 0, { neon: 0x3b82f6 });
  // Recessed rolling garage bay door
  box(4.2, 3.1, 0.18, 0x1b1024, x + 4, 0, z + dp / 2 + 0.02, { e: 0, s: 0 });
  const gd = box(3.8, 2.9, 0.12, 0x626b78, x + 4, 0, z + dp / 2 + 0.06, { t: 'metal', e: 0, s: 0 });
  door(x - 4, 1.15, z + dp / 2 + 0.04, d.accentColor, { glassTop: 1 });
  wins(2, 3, 2, 1.4, x - 1, 2.6, z + dp / 2 + 0.04, 0x3b87a6, { tone: 'cool', lit: true });
  wins(2, 3.4, 1.8, 1.3, x + w / 2 + 0.04, 2.5, z, 0x3b87a6, { ry: Math.PI / 2, tone: 'cool' });
  lot(d.lot.x, d.lot.z, d.lot.w, d.lot.d, d.lot.stalls);
  d.cruisers.forEach(c => car(c.x, c.z, 0, c.rotY, 1));
  box(0.32, 4.2, 0.32, 0x1b1024, x - 8, 0, z + 6, { c: 1, e: 0 });
  box(0.85, 0.45, 0.85, 0xfff2a0, x - 8, 4.2, z + 6, { mat: getNightMats().lampHead, e: 0, hull: 0.03 });
  const pdGlow = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 10.5).rotateX(-Math.PI / 2), getNightMats().lampGlow);
  pdGlow.position.set(x - 8, 0.13, z + 6);
  pdGlow.visible = false;
  scene.add(pdGlow);
  registerLampGlow(pdGlow);
  Occlusion.register([b, band, rf, gd], x, z, Math.max(w, dp) * 0.55, h + 1);
  LM.push([x, z, d.mapColor]);
}

export function bar(d = KEY_LENTO.landmarks.bar) {
  const { x, z, w, h, d: dp } = d;
  const b = box(w, h, dp, 0xffffff, x, 0, z, { t: 'brickp', c: 1, hull: 0.05 });
  const rf = box(w + 0.6, 0.55, dp + 0.6, d.roofColor, x, h, z, { t: 'metalr', e: 0, hull: 0.04 });
  buildRooftopProps(x, h + 0.55, z, w + 0.3, dp + 0.3, 'shop', 2);
  buildBackAlley(x, z, w, dp, 2);
  const sg = sign(d.signText, d.signFg, '#4a2468', 7.4, 1.65, x, h + 1.5, z + 3.5, 0, { neon: 0xff4fd8 });
  wins(2, 4, 2.2, 1.5, x - 2, 2.3, z + dp / 2 + 0.04, 0x3b87a6, { lit: true });
  door(x + 3.8, 1.15, z + dp / 2 + 0.04, 0xf9c74f);
  const barGlow = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 8.0).rotateX(-Math.PI / 2), getNightMats().lampGlow);
  barGlow.position.set(x, 0.125, z + dp / 2 + 2.8);
  barGlow.visible = false;
  scene.add(barGlow);
  registerLampGlow(barGlow);
  [-5, 5].forEach(k => box(1.2, 0.8, 1.2, 0xb06a2a, x + k, 0, z + 6, { c: 1, t: 'wood', e: 0, hull: 0.03 }));
  lot(d.lot.x, d.lot.z, d.lot.w, d.lot.d, d.lot.stalls);
  fireHydrant(x + 9.2, z + 9.5);
  Occlusion.register([b, rf, sg], x, z, Math.max(w, dp) * 0.55, h + 1);
  LM.push([x, z, d.mapColor]);
}

export function downtown(d = KEY_LENTO.landmarks.downtown) {
  if (!d) return;
  d.buildings.forEach((b, i) => {
    const body = box(b.w, b.h, b.d, b.wall, b.x, 0, b.z, { c: 1, t: 'stucco', hull: 0.055 });
    const trim = box(b.w + 0.5, 0.65, b.d + 0.5, b.trim, b.x, b.h, b.z, { t: 'metal', e: 0, hull: 0.04 });
    buildRooftopProps(b.x, b.h + 0.65, b.z, b.w + 0.25, b.d + 0.25, 'tower', i);
    buildBackAlley(b.x, b.z, b.w, b.d, i);
    if (b.sign) sign(b.sign, '#f4efe6', '#1b1024', Math.min(8.6, b.w * 0.72), 1.4, b.x, b.h - 1.1, b.z + b.d / 2 + 0.12, 0, { neon: i % 2 === 0 ? 0xffd166 : 0x48bfe3 });
    wins(3, b.w / 3.6, 1.8, 1.4, b.x, 2.4, b.z + b.d / 2 + 0.05, 0x3b87a6, { tone: 'cool' });
    if (b.h > 7) wins(3, b.w / 3.6, 1.8, 1.4, b.x, 5.1, b.z + b.d / 2 + 0.05, 0x3b87a6, { tone: 'cool' });
    // Side-wall windows give downtown towers full 3D depth from isometric angles!
    wins(2, b.d / 2.6, 1.5, 1.3, b.x + b.w / 2 + 0.05, 2.5, b.z, 0x3b87a6, { ry: Math.PI / 2, tone: 'cool' });
    wins(2, b.d / 2.6, 1.5, 1.3, b.x - b.w / 2 - 0.05, 2.5, b.z, 0x3b87a6, { ry: -Math.PI / 2, tone: 'cool' });
    if (b.h > 7) {
      wins(2, b.d / 2.6, 1.5, 1.3, b.x + b.w / 2 + 0.05, 5.1, b.z, 0x3b87a6, { ry: Math.PI / 2, tone: 'cool' });
      wins(2, b.d / 2.6, 1.5, 1.3, b.x - b.w / 2 - 0.05, 5.1, b.z, 0x3b87a6, { ry: -Math.PI / 2, tone: 'cool' });
    }
    door(b.x, 1.15, b.z + b.d / 2 + 0.05, b.trim, { glassTop: 1 });
    Occlusion.register([body, trim], b.x, b.z, Math.max(b.w, b.d) * 0.52, b.h);
  });
  if (d.lot) lot(d.lot.x, d.lot.z, d.lot.w, d.lot.d, d.lot.stalls);
  if (d.mapMarker) LM.push([d.mapMarker.x, d.mapMarker.z, d.mapMarker.color]);
}

export function misc(area = KEY_LENTO) {
  const curveZ = area.roads.highway.curveZ || (() => 0);
  const wt = area.landmarks.waterTower;
  [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]].forEach(p => box(0.42, 8, 0.42, 0x6b7a80, wt.x + p[0], 0, wt.z + p[1], { e: 1 }));
  COL.push({ x0: wt.x - 2, x1: wt.x + 2, z0: wt.z - 2, z1: wt.z + 2 });
  const tk = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 3.4, 12), TM.m('metalr', 0xcbd4db));
  tk.position.set(wt.x, 9.7, wt.z); tk.castShadow = true; scene.add(tk);
  const cp = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.4, 12), TM.m('metal', 0xc2552e));
  cp.position.set(wt.x, 12.1, wt.z); scene.add(cp);
  LM.push([wt.x, wt.z, wt.mapColor]);

  const fs = area.landmarks.fruitStand;
  box(4.4, 1, 1.5, 0x8c6236, fs.x, 0, fs.z, { t: 'wood', c: 1 });
  box(5, 0.3, 3, 0xd62828, fs.x, 3, fs.z + 0.4, { t: 'metal' });
  [-2.3, 2.3].forEach(k => box(0.22, 3, 0.22, 0x8c6236, fs.x + k, 0, fs.z + 1.6, { e: 1 }));
  sign(fs.signText, '#f4efe6', '#2e9b4a', 3.2, 1.1, fs.x, 3.9, fs.z + 1.7, 0, { neon: 0x5ee88b });
  fs.produceColors.forEach((c, i) => box(0.7, 0.4, 0.7, c, fs.x - 1.5 + i, 1, fs.z, { e: 1 }));
  [[-3, 1.2], [3, 1.2]].forEach(p => box(1, 0.8, 1, 0x8c6236, fs.x + p[0], 0, fs.z + p[1], { t: 'wood', c: 1 }));
  LM.push([fs.x, fs.z, fs.mapColor]);

  // Benches, trash cans & fire hydrants along the main strip
  const bn = area.roads.benches;
  for (let x = bn.xStart; x < bn.xEnd; x += bn.step) {
    if (area.crossStreetsX.some(c => Math.abs(x - c) < 7)) continue;
    const bz = curveZ(x) + bn.z;
    parkBench(x, bz, 0);
    trashCan(x + 3.2, bz);
    if ((x / bn.step) % 2 === 0) fireHydrant(x + 6.5, bz + 0.4);
  }

  // Retro street lamps with arm + hood + cheap additive night ground glow pools
  const sl = area.roads.streetlights;
  const poles = [], arms = [], heads = [], glows = [];
  for (let x = sl.xStart; x < sl.xEnd; x += sl.step) {
    const hz = curveZ(x);
    [-1, 1].forEach(k => {
      if (area.crossStreetsX.some(c => Math.abs(x - c) < sl.minCrossGap)) return;
      const gx = x;
      const gz = hz + k * (sl.zOffset - 1.15);
      poles.push([x, 2.7, hz + k * sl.zOffset, 1, 1]);
      arms.push([x, 5.4, hz + k * (sl.zOffset - 0.6), 1, 1]);
      heads.push([gx, 5.25, gz, 1, 1]);
      glows.push([gx, 0.135, gz]);
    });
  }
  inst(new THREE.CylinderGeometry(0.11, 0.14, 5.4, 6), 0x353242, poles);
  inst(new THREE.BoxGeometry(0.18, 0.14, 1.3), 0x353242, arms);
  const nightMats = getNightMats();
  const headMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.2, 0.48), nightMats.lampHead, heads.length);
  const glowMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(9.2, 9.2).rotateX(-Math.PI / 2), nightMats.lampGlow, glows.length);
  const dummy = new THREE.Object3D();
  heads.forEach((p, i) => {
    dummy.position.set(p[0], p[1], p[2]);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    headMesh.setMatrixAt(i, dummy.matrix);
  });
  glows.forEach((p, i) => {
    dummy.position.set(p[0], p[1], p[2]);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    glowMesh.setMatrixAt(i, dummy.matrix);
  });
  glowMesh.visible = false;
  scene.add(headMesh, glowMesh);
  registerLampGlow(glowMesh);

  // Power poles with wooden crossarms + sagging black catenary overhead wires (matches 33570.jpg)
  const pl = area.roads.powerLines;
  for (let x = pl.xStart; x < pl.xEnd; x += pl.step) {
    const z0 = curveZ(x) + pl.z;
    const z1 = curveZ(x + pl.step) + pl.z;
    powerPole(x, z0, pl.height);
    if (x + pl.step <= pl.xEnd + pl.step * 0.5) {
      [-0.85, 0, 0.85].forEach(oz => {
        saggingWire(x, pl.height - 0.28, z0 + oz, x + pl.step, pl.height - 0.28, z1 + oz, 0.72, 10);
      });
    }
  }
}

export function houses(d = KEY_LENTO.landmarks.houses) {
  d.items.forEach((hs, idx) => {
    const body = box(hs.w, hs.h, hs.d, hs.wall, hs.x, 0, hs.z, { c: 1, t: 'stucco', hull: 0.045 });
    const rf = hip(hs.w + 0.8, hs.d + 0.8, hs.roofH, hs.roof, hs.x, hs.h, hs.z, 'metalr');
    wins(2, hs.w / 2.4, 1.3, 1.2, hs.x, 1.9, hs.z + hs.d / 2 + 0.04, 0x3b87a6, { shutterColor: hs.roof });
    wins(1, 0, 1.25, 1.1, hs.x + hs.w / 2 + 0.04, 1.9, hs.z, 0x3b87a6, { ry: Math.PI / 2, shutterColor: hs.roof });
    door(hs.x - hs.w * 0.3, 1.15, hs.z + hs.d / 2 + 0.04, hs.roof);
    plane(1.4, 4, 'concrete', 0xc9bca2, hs.x - hs.w * 0.3, 0.08, hs.z + hs.d / 2 + 2);
    box(hs.w + 2, 0.72, 0.16, 0xd9cfb8, hs.x, 0, hs.z + hs.d / 2 + 4, { e: 0, s: 0 });
    mailbox(hs.x + hs.w * 0.4, hs.z + hs.d / 2 + 3.2, idx % 2 === 0 ? 0x2a6fdb : 0xd62828);
    box(1.2, 0.8, 1.2, 0x3f8a36, hs.x - hs.w * 0.45, 0, hs.z + hs.d / 2 + 1.2, { e: 0, s: 0, hull: 0.03 });
    // Small side AC unit & roof chimney stack
    acUnit(hs.x - hs.w / 2 - 0.62, 0, hs.z - 0.4, -Math.PI / 2, 0.82);
    if (idx % 2 === 0) box(0.65, 1.05, 0.65, 0xb5563e, hs.x + hs.w * 0.22, hs.h + hs.roofH * 0.45, hs.z - 0.6, { t: 'brick', e: 0, s: 0, hull: 0.025 });
    Occlusion.register([body, rf], hs.x, hs.z, Math.max(hs.w, hs.d) * 0.5, hs.h + hs.roofH * 0.5);
  });
  d.parkedCars.forEach(pc => car(pc.x, pc.z, pc.color, pc.rotY));
  if (d.mapMarker) LM.push([d.mapMarker.x, d.mapMarker.z, d.mapMarker.color]);
}

export function stiltHouses(d = KEY_LENTO.landmarks.stiltHouses) {
  if (!d) return;
  d.items.forEach((sh, i) => {
    box(sh.deckW, 0.38, sh.deckD, 0x8f6137, sh.x, 1.1, sh.z, { t: 'wood', u: [2, 2] });
    walk(sh.x, sh.z, sh.deckW / 2, sh.deckD / 2, 0, 1.48);
    [[-sh.deckW / 2 + 0.6, -sh.deckD / 2 + 0.6], [sh.deckW / 2 - 0.6, -sh.deckD / 2 + 0.6], [-sh.deckW / 2 + 0.6, sh.deckD / 2 - 0.6], [sh.deckW / 2 - 0.6, sh.deckD / 2 - 0.6]].forEach(p => {
      box(0.46, 2.3, 0.46, 0x6b4a2a, sh.x + p[0], -1.0, sh.z + p[1], { e: 1, t: 'wood' });
    });
    // Porch railings matching 33554.jpg
    box(sh.deckW, 0.72, 0.14, 0x7c5330, sh.x, 1.48, sh.z + sh.deckD / 2 - 0.08, { e: 1, t: 'wood' });
    const bw = sh.deckW - 2.6, bd = sh.deckD - 2.6;
    const body = box(bw, 3.2, bd, sh.wall, sh.x, 1.48, sh.z - 0.4, { c: 1, t: 'wood' });
    const rf = hip(bw + 1.0, bd + 1.0, 2.1, sh.roof, sh.x, 4.68, sh.z - 0.4, 'metalr');
    wins(2, bw / 2.6, 1.3, 1.1, sh.x, 3.1, sh.z - 0.4 + bd / 2 + 0.04);
    door(sh.x, 2.58, sh.z - 0.4 + bd / 2 + 0.04, 0xf2e4c4);
    // Waterfront house props matching 33554.jpg
    if (i % 2 === 0) {
      basketballHoop(sh.x + sh.deckW / 2 + 1.5, sh.z + 2.5, -Math.PI / 2);
      clothesline(sh.x - sh.deckW / 2 - 3.2, sh.z + 1.5);
      kayak(sh.x + 1.5, sh.z + sh.deckD / 2 + 2.2, 0xe4572e, 0.25);
    } else {
      kayak(sh.x - 1.2, sh.z + sh.deckD / 2 + 2.0, 0x1fb5a8, -0.3);
    }
    Occlusion.register([body, rf], sh.x, sh.z, sh.deckW * 0.5, 5.2);
  });
  if (d.mapMarker) LM.push([d.mapMarker.x, d.mapMarker.z, d.mapMarker.color]);
}

export function trailers(d = KEY_LENTO.landmarks.trailers) {
  d.items.forEach((tr, i) => {
    const tz = tr.z ?? d.z;
    box(8, 2.8, 4, tr.color, tr.x, 0, tz, { c: 1, t: 'metal', hull: 0.04 });
    box(8.5, 0.34, 4.5, 0xaeb8be, tr.x, 2.8, tz, { t: 'metalr', e: 0 });
    roofVent(tr.x - 1.6, 3.14, tz, 0.78);
    wins(2, 3, 1.4, 1, tr.x, 1.8, tz + 2.04);
    door(tr.x + 2.8, 1.12, tz + 2.04, 0xe6decb);
    box(1.6, 0.4, 1, 0x8c6236, tr.x + 2.8, 0, tz + 2.6, { t: 'wood', e: 0, s: 0 });
    if (tr.ac) acUnit(tr.x - 3, 0, tz + 2.8, 0, 0.85);
    if (i === 0) junkCar(tr.x - 10, tz + 1.2, 0.25);
    if (i === 2) clothesline(tr.x, tz + 5.2);
  });
  if (d.mapMarker) LM.push([d.mapMarker.x, d.mapMarker.z, d.mapMarker.color]);
}

export function dropZone(d = KEY_LENTO.landmarks.dropZone) {
  if (!d) return;
  const g = new THREE.RingGeometry(d.r - 1.2, d.r, 24).rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xff5fa2, transparent: true, opacity: 0.72 }));
  m.position.set(d.x, 0.14, d.z);
  scene.add(m);
  NOGO.push({ x0: d.x - d.r, x1: d.x + d.r, z0: d.z - d.r, z1: d.z + d.r });
  LM.push([d.x, d.z, d.mapColor]);
}

export function fishHouse(d = KEY_LENTO.landmarks.fishHouse) {
  const { x, z, deckW, deckD } = d;
  box(deckW, 0.42, deckD, 0x8f6137, x, 0.9, z, { t: 'wood', u: [2, 2] });
  walk(x, z, deckW / 2, deckD / 2, 0, 1.32);
  [[-deckW / 2 + 1, -deckD / 2 + 1], [deckW / 2 - 1, -deckD / 2 + 1], [-deckW / 2 + 1, deckD / 2 - 1], [deckW / 2 - 1, deckD / 2 - 1], [0, 0]].forEach(p => {
    box(0.5, 3, 0.5, 0x6b4a2a, x + p[0], -2.2, z + p[1], { e: 1, t: 'wood' });
  });
  box(8, 3.5, 7, 0x1fb5a8, x, 1.32, z - 0.5, { c: 1, t: 'wood', hull: 0.045 });
  box(8.8, 0.45, 7.8, 0xaeb8be, x, 4.82, z - 0.5, { t: 'metalr', e: 0 });
  roofVent(x + 2.2, 5.27, z - 1.2, 0.9);
  alleyCrate(x - 5.2, z + 1.5, 0.35);
  sign("MULLET'S", '#f4efe6', '#1b1024', 6.4, 1.4, x, 6.2, z + 3.3, 0, { neon: 0x2ee6a8 });
  wins(2, 3, 1.6, 1.3, x, 3, z + 3.04, 0x3b87a6, { lit: true });
  door(x, 2.42, z + 3.04, 0xf2e4c4);
  const wx = d.walkwayX ?? x;
  const wz = d.walkwayZ ?? z + 11;
  box(3.2, 0.32, 24, 0x8f6137, wx, 0.55, wz, { t: 'wood', e: 0 });
  walk(wx, wz, 1.6, 12, 0, 0.87);
  box(26, 0.32, 3.2, 0x8f6137, (x + wx) / 2, 0.55, z + 4, { t: 'wood', e: 0 });
  walk((x + wx) / 2, z + 4, 13, 1.6, 0, 0.87);
  kayak(x - 6, z + 4.5, 0xf9c74f, 1.2);
  LM.push([x, z, d.mapColor]);
}

export function marina(d = KEY_LENTO.landmarks.marina) {
  if (d.boatYard) {
    const by = d.boatYard;
    plane(by.w, by.d, 'concrete', 0xc9bca2, by.x, 0.07, by.z);
    NOGO.push({ x0: by.x - by.w / 2, x1: by.x + by.w / 2, z0: by.z - by.d / 2, z1: by.z + by.d / 2 });
    // Real chain-link transparent diamond fence matching 33586.jpg!
    box(by.w, 2.0, 0.16, 0xffffff, by.x, 0, by.z - by.d / 2, { c: 1, e: 1, t: 'fence', u: [10, 1] });
    box(0.16, 2.0, by.d, 0xffffff, by.x - by.w / 2, 0, by.z, { c: 1, e: 1, t: 'fence', u: [4, 1] });
    box(0.16, 2.0, by.d, 0xffffff, by.x + by.w / 2, 0, by.z, { c: 1, e: 1, t: 'fence', u: [4, 1] });
    box(by.w * 0.35, 2.0, 0.16, 0xffffff, by.x - by.w * 0.325, 0, by.z + by.d / 2, { c: 1, e: 1, t: 'fence', u: [4, 1] });
    box(by.w * 0.35, 2.0, 0.16, 0xffffff, by.x + by.w * 0.325, 0, by.z + by.d / 2, { c: 1, e: 1, t: 'fence', u: [4, 1] });
    box(9, 3.6, 6, 0x2e6f7a, by.x + 12, 0, by.z - 2, { c: 1, t: 'metalr' });
    sign(by.signText || 'SHRIMP', '#f4efe6', '#1b1024', 8.2, 1.4, by.x + 12, 4.7, by.z + 1.1, 0, { neon: 0xffbe2e });
    junkCar(by.x - 14, by.z - 2, -0.35);
    kayak(by.x - 4, by.z + 3, 0xe4572e, 0.2);
  }
  const nightMats = getNightMats();
  const dockSpots = [];
  d.piers.forEach(p => {
    box(p.w, 0.32, p.d, 0x8f6137, p.x, 0, p.z, { t: 'wood', e: 1, u: [1, 6] });
    walk(p.x, p.z, p.w / 2, p.d / 2, 0, 0.32);
    for (let z = p.z - p.d / 2 + 1; z < p.z + p.d / 2; z += 4) [-1.2, 1.2].forEach(k => box(0.32, 1.1, 0.32, 0x4a3420, p.x + k, 0, z, { e: 1 }));
    box(0.45, 0.45, 0.45, 0x2ee6a8, p.x, 0.32, p.z - p.d / 2 + 0.5, { mat: nightMats.dockHead, e: 0 });
    dockSpots.push([p.x, 0.36, p.z - p.d / 2 + 0.5]);
    box(2.1, 0.65, 4.8, p.boatColor, p.x + 3.2, -0.4, p.z - 2.5, { e: 1 });
    box(1.3, 0.72, 1.7, 0xf9c74f, p.x + 3.2, 0.25, p.z - 1.5, { e: 1 });
  });
  if (dockSpots.length) {
    const dGlow = new THREE.InstancedMesh(new THREE.PlaneGeometry(9.6, 9.6).rotateX(-Math.PI / 2), nightMats.dockGlow, dockSpots.length);
    const dm = new THREE.Object3D();
    dockSpots.forEach((pt, i) => {
      dm.position.set(pt[0], pt[1], pt[2]);
      dm.updateMatrix();
      dGlow.setMatrixAt(i, dm.matrix);
    });
    dGlow.visible = false;
    scene.add(dGlow);
    registerDockGlow(dGlow);
  }
  if (d.mapMarker) LM.push([d.mapMarker.x, d.mapMarker.z, d.mapMarker.color]);
}

// Multi-part Pelican Seaplane with pontoon floats, struts, striped wings, cockpit glass & propeller.
export function seaplane(d = KEY_LENTO.landmarks.seaplanePier) {
  const { pier, plane: pl } = d;
  const nightMats = getNightMats();
  box(pier.w, 0.32, pier.d, 0x8f6137, pier.x, 0, pier.z, { t: 'wood', e: 1, u: [7, 1] });
  walk(pier.x, pier.z, pier.w / 2, pier.d / 2, 0, 0.32);
  for (let x = pier.x - pier.w / 2 + 2; x < pier.x + pier.w / 2; x += 5) box(0.32, 1.1, 0.32, 0x4a3420, x, 0, pier.z + 1.4, { e: 1 });
  box(0.45, 0.45, 0.45, 0x2ee6a8, pier.x + pier.w / 2, 0.32, pier.z, { mat: nightMats.dockHead, e: 0 });
  const spGlow = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 10.5).rotateX(-Math.PI / 2), nightMats.dockGlow);
  spGlow.position.set(pier.x + pier.w / 2, 0.36, pier.z);
  spGlow.visible = false;
  scene.add(spGlow);
  registerDockGlow(spGlow);

  const g = new THREE.Group();
  g.position.set(pl.x, pl.y, pl.z);
  const startH = pl.rotY;
  g.rotation.y = startH - Math.PI / 2;
  scene.add(g);
  Game.plane = g;

  // Inner model maps original -Z nose to Veh local +X forward axis
  const model = new THREE.Group();
  model.rotation.y = -Math.PI / 2;
  g.add(model);

  // Fuselage + red trim stripe + cockpit glazing
  box(1.55, 1.4, 6.8, 0xece4d2, 0, 0.55, 0, { p: model, e: 1 });
  box(1.62, 0.34, 6.2, 0xd62828, 0, 1.05, 0.2, { p: model, e: 0 });
  box(1.5, 0.48, 1.45, 0x5ab0cc, 0, 1.38, -1.65, { p: model, e: 1 });
  // High wing + red wingtips + wing floats
  box(11.6, 0.28, 2.2, 0xece4d2, 0, 2.25, -0.5, { p: model, e: 1 });
  [-5.3, 5.3].forEach(kx => box(1.2, 0.3, 2.24, 0xd62828, kx, 2.25, -0.5, { p: model, e: 0 }));
  [-4.4, 4.4].forEach(kx => {
    box(0.14, 1.1, 0.14, 0x3a3a44, kx, 1.15, -0.5, { p: model, e: 0 });
    box(0.44, 0.34, 1.8, 0xd62828, kx, 0.85, -0.5, { p: model, e: 1 });
  });
  // Twin main pontoons + diagonal struts
  [-1.75, 1.75].forEach(k => {
    box(0.62, 0.48, 5.4, 0xd62828, k, -0.32, 0, { p: model, e: 1 });
    box(0.12, 1.05, 0.12, 0x3a3a44, k * 0.65, 0.1, -0.8, { p: model, e: 0 });
    box(0.12, 1.05, 0.12, 0x3a3a44, k * 0.65, 0.1, 0.8, { p: model, e: 0 });
  });
  // Tail fin, horizontal stabilizer & spinning nose propeller
  box(0.24, 1.95, 1.5, 0xd62828, 0, 1.0, 3.6, { p: model, e: 1 });
  box(3.8, 0.22, 1.1, 0xece4d2, 0, 1.25, 3.65, { p: model, e: 1 });
  box(0.4, 0.4, 0.45, 0x1b1024, 0, 1.25, -3.55, { p: model, e: 1 });
  const prop = new THREE.Group();
  prop.position.set(0, 1.45, -3.75);
  box(0.18, 2.2, 0.14, 0x1b1024, 0, -1.1, 0, { p: prop, e: 0 });
  box(2.2, 0.18, 0.14, 0x1b1024, 0, -0.09, 0, { p: prop, e: 0 });
  model.add(prop);

  const spec = VT.plane;
  Veh.list.push({
    g,
    x: pl.x,
    z: pl.z,
    h: startH,
    vx: 0,
    vz: 0,
    s: spec,
    hp: spec.hp,
    maxHp: spec.hp,
    dmgCd: 0,
    smokeCd: 0,
    fireCd: 0,
    dmgStage: 0,
    wrecked: false,
    onFire: false,
    exploded: false,
    fuse: 0,
    hopY: 0,
    hopV: 0,
    wreckTilt: 0.1,
    r: spec.L / 2,
    drv: false,
    stuck: 0,
    boat: 1,
    plane: 1,
    name: spec.n,
    sx: pl.x,
    sz: pl.z,
    tailMeshes: [],
    brakeMeshes: [],
    mainRotor: null,
    tailRotor: null,
    prop,
    alt: 0,
    vy: 0,
    rotorSpin: 0,
    lightState: 'idle'
  });

  if (d.mapMarker) LM.push([d.mapMarker.x, d.mapMarker.z, d.mapMarker.color]);
}
