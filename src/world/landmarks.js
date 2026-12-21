import * as THREE from 'three';
import { KEY_LENTO } from '../data/key-lento/index.js';
import { scene } from '../engine/renderer.js';
import { TM } from '../engine/textures.js';
import { Game } from '../game/game.js';
import { car } from '../vehicles/models.js';
import { COL, LM, walk } from './geometry.js';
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
    box(9, 4.4, 8, shop.color, x, 0, d.z, { c: 1 });
    box(9.2, 0.5, 1.8, 0xf4efe6, x, 3, d.z + 4.8, { e: 0 });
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
  box(0.3, 4, 0.3, 0x1b1024, x - 8, 0, 30, { c: 1, e: 0 });
  box(0.8, 0.4, 0.8, 0xfff2a0, x - 8, 4, 30, { e: 0 });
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

export function misc(area = KEY_LENTO) {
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
    box(2, 0.5, 0.6, 0x8c6236, x, 0.2, bn.z, { t: 'wood' });
    box(0.6, 0.9, 0.6, 0x2e6f4a, x + 4, 0.1, bn.z);
  }

  const sl = area.roads.streetlights;
  const poles = [], heads = [];
  for (let x = sl.xStart; x < sl.xEnd; x += sl.step) {
    [-1, 1].forEach(k => {
      if (area.crossStreetsX.some(c => Math.abs(x - c) < sl.minCrossGap)) return;
      poles.push([x, 2.5, k * sl.zOffset, 1, 1]);
      heads.push([x, 5.1, k * sl.zOffset, 1, 1]);
    });
  }
  inst(new THREE.CylinderGeometry(0.1, 0.12, 5, 5), 0x3a3a44, poles);
  inst(new THREE.BoxGeometry(1.2, 0.25, 0.5), 0xfff2a0, heads, 0);

  const pl = area.roads.powerLines;
  const pts = [];
  for (let x = pl.xStart; x < pl.xEnd; x += pl.step) {
    pts.push(x, pl.height, pl.z, x + pl.step, pl.height, pl.z);
    box(0.3, pl.height, 0.3, 0x6b4a2a, x, 0, pl.z, { e: 0 });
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
    box(hs.w + 2, 0.7, 0.15, 0xffffff, hs.x, 0, hs.z + hs.d / 2 + 4, { e: 0 });
    box(0.4, 0.9, 0.4, 0x2a6fdb, hs.x + hs.w * 0.4, 0, hs.z + hs.d / 2 + 3, { e: 0 });
    box(1.2, 0.8, 1.2, 0x3f8a36, hs.x - hs.w * 0.45, 0, hs.z + hs.d / 2 + 1.2, { e: 0 });
  });
  d.parkedCars.forEach(pc => car(pc.x, pc.z, pc.color, pc.rotY));
  if (d.mapMarker) LM.push([d.mapMarker.x, d.mapMarker.z, d.mapMarker.color]);
}

export function trailers(d = KEY_LENTO.landmarks.trailers) {
  d.items.forEach(tr => {
    box(8, 2.8, 4, tr.color, tr.x, 0, d.z, { c: 1 });
    box(8.5, 0.3, 4.5, 0xaeb8be, tr.x, 2.8, d.z, { t: 'metal' });
    wins(2, 3, 1.4, 1, tr.x, 1.8, d.z + 2.03);
    door(tr.x + 2.8, 1.1, d.z + 2.03, 0xffffff);
    box(1.6, 0.4, 1, 0x8c6236, tr.x + 2.8, 0, d.z + 2.6, { t: 'wood', e: 0 });
    if (tr.ac) box(1.2, 0.6, 1.2, 0x6b7a80, tr.x - 3, 0, d.z + 3, { e: 0 });
  });
  if (d.mapMarker) LM.push([d.mapMarker.x, d.mapMarker.z, d.mapMarker.color]);
}

export function fishHouse(d = KEY_LENTO.landmarks.fishHouse) {
  const { x, z, deckW, deckD } = d;
  box(deckW, 0.4, deckD, 0x8c6236, x, 0.9, z, { t: 'wood', u: [2, 2] });
  walk(x, z, deckW / 2, deckD / 2, 0, 1.3);
  [[-6, -5], [6, -5], [-6, 5], [6, 5], [0, 0]].forEach(p => box(0.5, 3, 0.5, 0x6b4a2a, x + p[0], -2.2, z + p[1], { e: 0 }));
  box(8, 3.5, 7, 0x1fb5a8, x, 1.3, z - 0.5, { c: 1 });
  box(8.8, 0.4, 7.8, 0xaeb8be, x, 4.8, z - 0.5, { t: 'metal' });
  sign('FISH HOUSE', '#f4efe6', '#1b1024', 6, 1.3, x, 6.1, z + 3.3);
  wins(2, 3, 1.6, 1.3, x, 3, z + 3.03);
  door(x, 2.4, z + 3.03, 0xf4efe6);
  box(2.6, 0.3, 6, 0x8c6236, x, 0.6, -39, { t: 'wood', e: 0 }); walk(x, -39, 1.3, 3, 0, 0.9);
  box(3, 0.3, 9, 0x8c6236, x, 0.25, -62, { t: 'wood', e: 0 }); walk(x, -62, 1.5, 4.5, 0, 0.4);
  box(0.3, 1.5, 0.3, 0x6b4a2a, x - 1.4, 0, -66, { e: 0 });
  box(0.3, 1.5, 0.3, 0x6b4a2a, x + 1.4, 0, -66, { e: 0 });
  box(0.5, 0.5, 0.5, 0xfff2a0, x, 1.9, -66, { e: 0 });
  LM.push([x, z, d.mapColor]);
}

export function marina(d = KEY_LENTO.landmarks.marina) {
  d.piers.forEach(p => {
    box(p.w, 0.3, p.d, 0x8c6236, p.x, 0, p.z, { t: 'wood', e: 0, u: [1, 5] });
    walk(p.x, p.z, p.w / 2, p.d / 2, 0, 0.3);
    for (let z = p.z - p.d / 2 + 1; z < p.z + p.d / 2; z += 4) [-1.2, 1.2].forEach(k => box(0.3, 1, 0.3, 0x4a3420, p.x + k, 0, z, { e: 0 }));
    box(0.4, 0.4, 0.4, 0x2ee6a8, p.x, 0.3, p.z - p.d / 2 + 0.5, { e: 0 });
    box(2, 0.6, 4.6, p.boatColor, p.x + 3.2, -0.4, p.z - 1.5, {});
    box(1.2, 0.7, 1.6, 0xf9c74f, p.x + 3.2, 0.2, p.z - 0.5, { e: 0 });
  });
  if (d.mapMarker) LM.push([d.mapMarker.x, d.mapMarker.z, d.mapMarker.color]);
}

export function seaplane(d = KEY_LENTO.landmarks.seaplanePier) {
  const { pier, plane } = d;
  box(pier.w, 0.3, pier.d, 0x8c6236, pier.x, 0, pier.z, { t: 'wood', e: 0, u: [6, 1] });
  walk(pier.x, pier.z, pier.w / 2, pier.d / 2, 0, 0.3);
  for (let x = pier.x - 9; x < pier.x + 11; x += 5) box(0.3, 1, 0.3, 0x4a3420, x, 0, pier.z + 1.4, { e: 0 });
  box(0.4, 0.4, 0.4, 0x2ee6a8, pier.x + 11, 0.3, pier.z, { e: 0 });
  const g = new THREE.Group();
  g.position.set(plane.x, plane.y, plane.z);
  g.rotation.y = plane.rotY;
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
