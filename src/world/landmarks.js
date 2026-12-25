import * as THREE from 'three';
import { KEY_LENTO } from '../data/key-lento/index.js';
import { scene } from '../engine/renderer.js';
import { TM } from '../engine/textures.js';
import { Game } from '../game/game.js';
import { car } from '../vehicles/models.js';
import { COL, LM, NOGO, walk } from './geometry.js';
import { EM, box, door, hip, inst, lot, plane, sign, wins } from './helpers.js';

export function diner(d = KEY_LENTO.landmarks.diner) {
  const { x, z, w, h, d: dp } = d;
  box(w, h, dp, d.wallColor, x, 0, z, { c: 1 });
  box(w + 0.2, 1.3, dp + 0.2, 0xffffff, x, 0, z, { t: 'brick', e: 0 });
  box(w + 0.6, 0.5, dp + 0.6, d.roofColor, x, h, z);
  box(2, 1.2, 1.6, 0x9aa6ad, x + 3, h + 0.5, z - 1, { t: 'metal' });
  sign(d.signText, '#f4efe6', '#d62828', 4, 1.6, x, h + 1.4, z + 3.2);
  wins(3, 3.4, 2.4, 1.6, x, 2.5, z + dp / 2 + 0.03);
  door(x, 1.1, z + dp / 2 + 0.03, d.roofColor);
  lot(d.lot.x, d.lot.z, d.lot.w, d.lot.d, d.lot.stalls);
  [-1, 1].forEach(k => box(0.4, 0.8, d.lot.d, 0xc4beb0, d.lot.x + k * (d.lot.w / 2 + 0.2), 0, d.lot.z, { c: 1, t: 'concrete' }));
  const ps = d.poleSign;
  box(0.3, 4, 0.3, 0x1b1024, ps.x, 0, ps.z, { c: 1, e: 0 });
  sign(ps.top, ps.topFg, '#f4efe6', 3.2, 1.1, ps.x, 4.9, ps.z);
  sign(ps.bottom, ps.bottomFg, '#f4efe6', 3.2, 1.1, ps.x, 3.7, ps.z);
  LM.push([x, z, d.mapColor]);
  if (d.parkedCar) car(d.parkedCar.x, d.parkedCar.z, d.parkedCar.color, d.parkedCar.rotY);
}

export function gas(d = KEY_LENTO.landmarks.gas) {
  const { x, z } = d;
  box(d.canopyW, 0.6, d.canopyD, d.canopyColor, x, 4.6, z + 1);
  [[-5, -2.5], [5, -2.5], [-5, 4.5], [5, 4.5]].forEach(p => box(0.5, 4.6, 0.5, 0xffffff, x + p[0], 0, z + p[1], { c: 1 }));
  d.pumpOffsets.forEach(k => box(0.8, 1.5, 0.8, 0xd62828, x + k, 0, z + 1, { c: 1 }));
  box(d.storeW, d.storeH, d.storeD, 0xf4efe6, x, 0, z + d.storeOffsetZ, { c: 1 });
  wins(2, 4, 2.4, 1.5, x, 2, z + d.storeOffsetZ + d.storeD / 2 + 0.02);
  door(x + 3.4, 1.1, z + d.storeOffsetZ + d.storeD / 2 + 0.02);
  sign(d.signText, '#f4efe6', d.signBg, 3.4, 1.4, x, 6.8, z + 4.8);
  lot(d.lot.x, d.lot.z, d.lot.w, d.lot.d, d.lot.stalls);
  LM.push([x, z, d.mapColor]);
}

export function mall(d = KEY_LENTO.landmarks.mall) {
  d.shops.forEach((shop, i) => {
    const x = d.startX + i * d.spacing;
    box(d.spacing - 0.1, 4.4, 8, shop.color, x, 0, d.z, { c: 1 });
    box(d.spacing + 0.1, 0.5, 1.8, 0xd9cfb8, x, 3, d.z + 4.8, { e: 1 });
    sign(shop.name, '#1b1024', '#f4efe6', 6, 1.2, x, 5.0, d.z + 4.05);
    wins(1, 0, 3.2, 1.6, x - 1.4, 1.9, d.z + 4.03);
    door(x + 2.8, 1.1, d.z + 4.03);
  });
  lot(d.lot.x, d.lot.z, d.lot.w, d.lot.d, d.lot.stalls);
  LM.push([d.mapX, d.z, d.mapColor]);
}

export function police(d = KEY_LENTO.landmarks.police) {
  const { x, z, w, h, d: dp } = d;
  box(w, h, dp, 0xf4f4f4, x, 0, z, { c: 1 });
  box(w + 0.2, 1.4, dp + 0.2, d.accentColor, x, 3, z, { e: 0 });
  box(w + 0.6, 0.5, dp + 0.6, d.accentColor, x, h, z);
  sign(d.signText, '#f4efe6', '#2a4fb8', 7, 1.4, x - 1.5, 6.2, z + dp / 2 + 0.2);
  const gd = new THREE.Mesh(new THREE.PlaneGeometry(4, 3), TM.m('plain', 0x555566));
  gd.position.set(x + 4, 1.5, z + dp / 2 + 0.03);
  scene.add(gd);
  door(x - 4, 1.1, z + dp / 2 + 0.03, d.accentColor);
  wins(2, 3, 2, 1.4, x - 1, 2.6, z + dp / 2 + 0.03);
  lot(d.lot.x, d.lot.z, d.lot.w, d.lot.d, d.lot.stalls);
  d.cruisers.forEach(c => car(c.x, c.z, 0, c.rotY, 1));
  box(0.3, 4, 0.3, 0x1b1024, x - 8, 0, z + 6, { c: 1, e: 0 });
  box(0.8, 0.4, 0.8, 0xfff2a0, x - 8, 4, z + 6, { e: 0 });
  LM.push([x, z, d.mapColor]);
}

export function bar(d = KEY_LENTO.landmarks.bar) {
  const { x, z, w, h, d: dp } = d;
  box(w, h, dp, 0xffffff, x, 0, z, { t: 'brickp', c: 1 });
  box(w + 0.6, 0.5, dp + 0.6, d.roofColor, x, h, z);
  sign(d.signText, d.signFg, '#4a2468', 7, 1.6, x, h + 1.5, z + 3.5);
  wins(2, 4, 2.2, 1.5, x - 2, 2.3, z + dp / 2 + 0.03);
  door(x + 3.8, 1.1, z + dp / 2 + 0.03, 0xf9c74f);
  [-5, 5].forEach(k => box(1.2, 0.8, 1.2, 0xb06a2a, x + k, 0, z + 6, { c: 1, t: 'wood' }));
  lot(d.lot.x, d.lot.z, d.lot.w, d.lot.d, d.lot.stalls);
  LM.push([x, z, d.mapColor]);
}

export function downtown(d = KEY_LENTO.landmarks.downtown) {
  if (!d) return;
  d.buildings.forEach(b => {
    box(b.w, b.h, b.d, b.wall, b.x, 0, b.z, { c: 1 });
    box(b.w + 0.5, 0.6, b.d + 0.5, b.trim, b.x, b.h, b.z);
    if (b.sign) sign(b.sign, '#f4efe6', '#1b1024', Math.min(8, b.w * 0.7), 1.3, b.x, b.h - 1.2, b.z + b.d / 2 + 0.08);
    wins(3, b.w / 3.6, 1.8, 1.4, b.x, 2.4, b.z + b.d / 2 + 0.04);
    if (b.h > 7) wins(3, b.w / 3.6, 1.8, 1.4, b.x, 5.0, b.z + b.d / 2 + 0.04);
    door(b.x, 1.1, b.z + b.d / 2 + 0.04, b.trim);
  });
  if (d.lot) lot(d.lot.x, d.lot.z, d.lot.w, d.lot.d, d.lot.stalls);
  if (d.mapMarker) LM.push([d.mapMarker.x, d.mapMarker.z, d.mapMarker.color]);
}

export function misc(area = KEY_LENTO) {
  const curveZ = area.roads.highway.curveZ || (() => 0);
  const wt = area.landmarks.waterTower;
  [[-1.6, -1.6], [1.6, -1.6], [-1.6, 1.6], [1.6, 1.6]].forEach(p => box(0.4, 8, 0.4, 0x6b7a80, wt.x + p[0], 0, wt.z + p[1], { e: 0 }));
  COL.push({ x0: wt.x - 2, x1: wt.x + 2, z0: wt.z - 2, z1: wt.z + 2 });
  const tk = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 3.4, 10), TM.m('metal', 0xdddddd));
  tk.position.set(wt.x, 9.7, wt.z); tk.castShadow = true; scene.add(tk);
  const cp = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.4, 10), TM.m('plain', 0xc2552e));
  cp.position.set(wt.x, 12.1, wt.z); scene.add(cp);
  LM.push([wt.x, wt.z, wt.mapColor]);

  const fs = area.landmarks.fruitStand;
  box(4.4, 1, 1.5, 0x8c6236, fs.x, 0, fs.z, { t: 'wood', c: 1 });
  box(5, 0.25, 3, 0xd62828, fs.x, 3, fs.z + 0.4);
  [-2.3, 2.3].forEach(k => box(0.2, 3, 0.2, 0x8c6236, fs.x + k, 0, fs.z + 1.6, { e: 0 }));
  sign(fs.signText, '#f4efe6', '#2e9b4a', 3, 1, fs.x, 3.9, fs.z + 1.7);
  fs.produceColors.forEach((c, i) => box(0.7, 0.4, 0.7, c, fs.x - 1.5 + i, 1, fs.z, { e: 0 }));
  [[-3, 1.2], [3, 1.2]].forEach(p => box(1, 0.8, 1, 0x8c6236, fs.x + p[0], 0, fs.z + p[1], { t: 'wood', c: 1 }));
  LM.push([fs.x, fs.z, fs.mapColor]);

  const bn = area.roads.benches;
  for (let x = bn.xStart; x < bn.xEnd; x += bn.step) {
    if (area.crossStreetsX.some(c => Math.abs(x - c) < 7)) continue;
    const bz = curveZ(x) + bn.z;
    box(2, 0.5, 0.6, 0x8c6236, x, 0.2, bz, { t: 'wood' });
    box(0.6, 0.9, 0.6, 0x2e6f4a, x + 4, 0.1, bz);
  }

  const sl = area.roads.streetlights;
  const poles = [], heads = [];
  for (let x = sl.xStart; x < sl.xEnd; x += sl.step) {
    const hz = curveZ(x);
    [-1, 1].forEach(k => {
      if (area.crossStreetsX.some(c => Math.abs(x - c) < sl.minCrossGap)) return;
      poles.push([x, 2.5, hz + k * sl.zOffset, 1, 1]);
      heads.push([x, 5.1, hz + k * sl.zOffset, 1, 1]);
    });
  }
  inst(new THREE.CylinderGeometry(0.1, 0.12, 5, 5), 0x3a3a44, poles);
  inst(new THREE.BoxGeometry(1.2, 0.25, 0.5), 0xfff2a0, heads, 0);

  const pl = area.roads.powerLines;
  const pts = [];
  for (let x = pl.xStart; x < pl.xEnd; x += pl.step) {
    const z0 = curveZ(x) + pl.z;
    const z1 = curveZ(x + pl.step) + pl.z;
    pts.push(x, pl.height, z0, x + pl.step, pl.height, z1);
    box(0.3, pl.height, 0.3, 0x6b4a2a, x, 0, z0, { e: 0 });
  }
  const lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  scene.add(new THREE.LineSegments(lg, EM));
}

export function houses(d = KEY_LENTO.landmarks.houses) {
  d.items.forEach(hs => {
    box(hs.w, hs.h, hs.d, hs.wall, hs.x, 0, hs.z, { c: 1 });
    hip(hs.w + 0.8, hs.d + 0.8, hs.roofH, hs.roof, hs.x, hs.h, hs.z);
    wins(2, hs.w / 2.4, 1.3, 1.2, hs.x, 1.9, hs.z + hs.d / 2 + 0.03);
    door(hs.x - hs.w * 0.3, 1.1, hs.z + hs.d / 2 + 0.03);
    plane(1.4, 4, 'concrete', 0xffffff, hs.x - hs.w * 0.3, 0.08, hs.z + hs.d / 2 + 2);
    box(hs.w + 2, 0.7, 0.15, 0xd9cfb8, hs.x, 0, hs.z + hs.d / 2 + 4, { e: 0 });
    box(0.4, 0.9, 0.4, 0x2a6fdb, hs.x + hs.w * 0.4, 0, hs.z + hs.d / 2 + 3, { e: 0 });
    box(1.2, 0.8, 1.2, 0x3f8a36, hs.x - hs.w * 0.45, 0, hs.z + hs.d / 2 + 1.2, { e: 0 });
  });
  d.parkedCars.forEach(pc => car(pc.x, pc.z, pc.color, pc.rotY));
  if (d.mapMarker) LM.push([d.mapMarker.x, d.mapMarker.z, d.mapMarker.color]);
}

export function stiltHouses(d = KEY_LENTO.landmarks.stiltHouses) {
  if (!d) return;
  d.items.forEach(sh => {
    box(sh.deckW, 0.35, sh.deckD, 0x8c6236, sh.x, 1.1, sh.z, { t: 'wood', u: [2, 2] });
    walk(sh.x, sh.z, sh.deckW / 2, sh.deckD / 2, 0, 1.45);
    [[-sh.deckW / 2 + 0.6, -sh.deckD / 2 + 0.6], [sh.deckW / 2 - 0.6, -sh.deckD / 2 + 0.6], [-sh.deckW / 2 + 0.6, sh.deckD / 2 - 0.6], [sh.deckW / 2 - 0.6, sh.deckD / 2 - 0.6]].forEach(p => {
      box(0.45, 2.2, 0.45, 0x6b4a2a, sh.x + p[0], -1.0, sh.z + p[1], { e: 0 });
    });
    const bw = sh.deckW - 2.6, bd = sh.deckD - 2.6;
    box(bw, 3.2, bd, sh.wall, sh.x, 1.45, sh.z - 0.4, { c: 1 });
    hip(bw + 0.8, bd + 0.8, 2.0, sh.roof, sh.x, 4.65, sh.z - 0.4);
    wins(2, bw / 2.6, 1.3, 1.1, sh.x, 3.1, sh.z - 0.4 + bd / 2 + 0.03);
    door(sh.x, 2.55, sh.z - 0.4 + bd / 2 + 0.03, 0xf4efe6);
  });
  if (d.mapMarker) LM.push([d.mapMarker.x, d.mapMarker.z, d.mapMarker.color]);
}

export function trailers(d = KEY_LENTO.landmarks.trailers) {
  d.items.forEach(tr => {
    const tz = tr.z ?? d.z;
    box(8, 2.8, 4, tr.color, tr.x, 0, tz, { c: 1 });
    box(8.5, 0.3, 4.5, 0xaeb8be, tr.x, 2.8, tz, { t: 'metal' });
    wins(2, 3, 1.4, 1, tr.x, 1.8, tz + 2.03);
    door(tr.x + 2.8, 1.1, tz + 2.03, 0xffffff);
    box(1.6, 0.4, 1, 0x8c6236, tr.x + 2.8, 0, tz + 2.6, { t: 'wood', e: 0 });
    if (tr.ac) box(1.2, 0.6, 1.2, 0x6b7a80, tr.x - 3, 0, tz + 3, { e: 0 });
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
  box(deckW, 0.4, deckD, 0x8c6236, x, 0.9, z, { t: 'wood', u: [2, 2] });
  walk(x, z, deckW / 2, deckD / 2, 0, 1.3);
  [[-deckW / 2 + 1, -deckD / 2 + 1], [deckW / 2 - 1, -deckD / 2 + 1], [-deckW / 2 + 1, deckD / 2 - 1], [deckW / 2 - 1, deckD / 2 - 1], [0, 0]].forEach(p => {
    box(0.5, 3, 0.5, 0x6b4a2a, x + p[0], -2.2, z + p[1], { e: 0 });
  });
  box(8, 3.5, 7, 0x1fb5a8, x, 1.3, z - 0.5, { c: 1 });
  box(8.8, 0.4, 7.8, 0xaeb8be, x, 4.8, z - 0.5, { t: 'metal' });
  sign('FISH HOUSE', '#f4efe6', '#1b1024', 6, 1.3, x, 6.1, z + 3.3);
  wins(2, 3, 1.6, 1.3, x, 3, z + 3.03);
  door(x, 2.4, z + 3.03, 0xf4efe6);
  // Connecting walkway from fish house back toward cross street/shore
  const wx = d.walkwayX ?? x;
  const wz = d.walkwayZ ?? z + 11;
  box(3.2, 0.3, 24, 0x8c6236, wx, 0.55, wz, { t: 'wood', e: 0 });
  walk(wx, wz, 1.6, 12, 0, 0.85);
  box(26, 0.3, 3.2, 0x8c6236, (x + wx) / 2, 0.55, z + 4, { t: 'wood', e: 0 });
  walk((x + wx) / 2, z + 4, 13, 1.6, 0, 0.85);
  LM.push([x, z, d.mapColor]);
}

export function marina(d = KEY_LENTO.landmarks.marina) {
  if (d.boatYard) {
    const by = d.boatYard;
    plane(by.w, by.d, 'concrete', 0xffffff, by.x, 0.07, by.z);
    NOGO.push({ x0: by.x - by.w / 2, x1: by.x + by.w / 2, z0: by.z - by.d / 2, z1: by.z + by.d / 2 });
    // Simple fenced perimeter walls with front gate gap
    box(by.w, 1.8, 0.3, 0x8a9aa5, by.x, 0, by.z - by.d / 2, { c: 1, e: 0 });
    box(0.3, 1.8, by.d, 0x8a9aa5, by.x - by.w / 2, 0, by.z, { c: 1, e: 0 });
    box(0.3, 1.8, by.d, 0x8a9aa5, by.x + by.w / 2, 0, by.z, { c: 1, e: 0 });
    box(by.w * 0.35, 1.8, 0.3, 0x8a9aa5, by.x - by.w * 0.325, 0, by.z + by.d / 2, { c: 1, e: 0 });
    box(by.w * 0.35, 1.8, 0.3, 0x8a9aa5, by.x + by.w * 0.325, 0, by.z + by.d / 2, { c: 1, e: 0 });
    box(9, 3.6, 6, 0x2e6f7a, by.x + 12, 0, by.z - 2, { c: 1 });
    sign(by.signText || 'BOAT YARD', '#f4efe6', '#1b1024', 8, 1.3, by.x + 12, 4.6, by.z + 1.1);
  }
  d.piers.forEach(p => {
    box(p.w, 0.3, p.d, 0x8c6236, p.x, 0, p.z, { t: 'wood', e: 0, u: [1, 5] });
    walk(p.x, p.z, p.w / 2, p.d / 2, 0, 0.3);
    for (let z = p.z - p.d / 2 + 1; z < p.z + p.d / 2; z += 4) [-1.2, 1.2].forEach(k => box(0.3, 1, 0.3, 0x4a3420, p.x + k, 0, z, { e: 0 }));
    box(0.4, 0.4, 0.4, 0x2ee6a8, p.x, 0.3, p.z - p.d / 2 + 0.5, { e: 0 });
    box(2, 0.6, 4.6, p.boatColor, p.x + 3.2, -0.4, p.z - 2.5, {});
    box(1.2, 0.7, 1.6, 0xf9c74f, p.x + 3.2, 0.2, p.z - 1.5, { e: 0 });
  });
  if (d.mapMarker) LM.push([d.mapMarker.x, d.mapMarker.z, d.mapMarker.color]);
}

export function seaplane(d = KEY_LENTO.landmarks.seaplanePier) {
  const { pier, plane: pl } = d;
  box(pier.w, 0.3, pier.d, 0x8c6236, pier.x, 0, pier.z, { t: 'wood', e: 0, u: [6, 1] });
  walk(pier.x, pier.z, pier.w / 2, pier.d / 2, 0, 0.3);
  for (let x = pier.x - pier.w / 2 + 2; x < pier.x + pier.w / 2; x += 5) box(0.3, 1, 0.3, 0x4a3420, x, 0, pier.z + 1.4, { e: 0 });
  box(0.4, 0.4, 0.4, 0x2ee6a8, pier.x + pier.w / 2, 0.3, pier.z, { e: 0 });
  const g = new THREE.Group();
  g.position.set(pl.x, pl.y, pl.z);
  g.rotation.y = pl.rotY;
  scene.add(g);
  Game.plane = g;
  box(1.4, 1.3, 6.5, 0xf4efe6, 0, 0.5, 0, { p: g });
  box(1.5, 0.4, 2, 0xd62828, 0, 1.2, 0.6, { p: g, e: 0 });
  box(1.45, 0.3, 1.2, 0x6ec6ff, 0, 1.35, -1.6, { p: g, e: 0 });
  box(11, 0.25, 2, 0xf4efe6, 0, 2.2, -0.5, { p: g });
  [-1.8, 1.8].forEach(k => box(0.5, 0.4, 5, 0xd62828, k, -0.3, 0, { p: g }));
  box(0.2, 1.8, 1.4, 0xd62828, 0, 0.9, 3.5, { p: g });
  box(3.4, 0.2, 1, 0xf4efe6, 0, 1.1, 3.6, { p: g });
  box(0.25, 2, 0.25, 0x1b1024, 0, 0.2, -3.4, { p: g, e: 0 });
  if (d.mapMarker) LM.push([d.mapMarker.x, d.mapMarker.z, d.mapMarker.color]);
}
