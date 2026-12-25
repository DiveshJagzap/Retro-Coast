import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { PI } from '../core/util.js';
import { EM, box } from './helpers.js';
import { TM } from '../engine/textures.js';

// Reusable retro environment props matching references 33570.jpg, 33554.jpg, 33568.jpg, 33586.jpg.

export function powerPole(x, z, height = 6.4) {
  box(0.32, height, 0.32, 0x614128, x, 0, z, { e: 1, t: 'wood' });
  box(0.24, 0.22, 2.2, 0x523620, x, height - 0.55, z, { e: 1 });
  [-0.85, 0, 0.85].forEach(oz => box(0.14, 0.2, 0.14, 0xc9d2d8, x, height - 0.34, z + oz, { e: 0 }));
}

// Sagging black catenary overhead wire between (x0,y0,z0) and (x1,y1,z1)
export function saggingWire(x0, y0, z0, x1, y1, z1, sag = 0.72, segs = 10) {
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const drop = 4 * t * (1 - t) * sag;
    pts.push(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - drop, z0 + (z1 - z0) * t);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const line = new THREE.Line(g, EM);
  scene.add(line);
  return line;
}

export function fireHydrant(x, z) {
  box(0.42, 0.14, 0.42, 0xd62828, x, 0, z, { e: 1 });
  box(0.34, 0.56, 0.34, 0xd62828, x, 0.14, z, { e: 1 });
  box(0.56, 0.16, 0.18, 0xd62828, x, 0.42, z, { e: 1 });
  box(0.38, 0.12, 0.38, 0xf2e4c4, x, 0.7, z, { e: 1 });
}

export function parkBench(x, z, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  scene.add(g);
  box(2.0, 0.12, 0.58, 0x8f6137, 0, 0.42, 0, { p: g, t: 'wood', e: 1 });
  box(2.0, 0.42, 0.1, 0x8f6137, 0, 0.52, -0.26, { p: g, t: 'wood', e: 1 });
  [-0.78, 0.78].forEach(lx => {
    box(0.14, 0.42, 0.5, 0x2b2438, lx, 0, 0, { p: g, e: 1 });
  });
}

export function trashCan(x, z) {
  box(0.62, 0.85, 0.62, 0x2d5e48, x, 0, z, { e: 1 });
  box(0.68, 0.14, 0.68, 0x1b1024, x, 0.85, z, { e: 0 });
}

export function mailbox(x, z, col = 0x2a6fdb) {
  box(0.14, 0.95, 0.14, 0x5c3e26, x, 0, z, { e: 1 });
  box(0.4, 0.34, 0.64, col, x, 0.95, z, { e: 1 });
  box(0.06, 0.24, 0.14, 0xd62828, x + 0.22, 1.06, z + 0.12, { e: 0 });
}

export function barricade(x, z, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  scene.add(g);
  [-0.85, 0.85].forEach(lx => box(0.14, 0.92, 0.42, 0x555866, lx, 0, 0, { p: g, e: 1 }));
  box(2.0, 0.28, 0.12, 0xf26419, 0, 0.62, 0, { p: g, e: 1 });
  box(0.6, 0.28, 0.14, 0xe8e0cf, -0.5, 0.62, 0, { p: g, e: 0 });
  box(0.6, 0.28, 0.14, 0xe8e0cf, 0.5, 0.62, 0, { p: g, e: 0 });
  box(2.0, 0.22, 0.1, 0xe8e0cf, 0, 0.28, 0, { p: g, e: 1 });
}

export function basketballHoop(x, z, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  scene.add(g);
  box(0.18, 2.8, 0.18, 0x3b3d4a, 0, 0, -0.25, { p: g, e: 1 });
  box(1.5, 1.05, 0.1, 0xe6decb, 0, 2.2, 0, { p: g, e: 1 });
  box(0.6, 0.45, 0.04, 0xd62828, 0, 2.38, 0.06, { p: g, e: 0 });
  box(0.56, 0.08, 0.56, 0xf26419, 0, 2.22, 0.34, { p: g, e: 1 });
}

export function clothesline(x, z) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  scene.add(g);
  box(0.14, 1.9, 0.14, 0x6e4a2e, -1.6, 0, 0, { p: g, e: 1 });
  box(0.14, 1.9, 0.14, 0x6e4a2e, 1.6, 0, 0, { p: g, e: 1 });
  saggingWire(x - 1.6, 1.82, z, x + 1.6, 1.82, z, 0.18, 8);
  const items = [[-0.9, 0x6ec6ff], [-0.25, 0xf2e4c4], [0.45, 0xff8fb1], [1.0, 0xf9c74f]];
  items.forEach(([ox, col]) => box(0.46, 0.62, 0.06, col, ox, 1.06, 0, { p: g, e: 1 }));
}

export function kayak(x, z, col = 0xe4572e, ry = 0.3) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  scene.add(g);
  box(2.8, 0.32, 0.68, col, 0, 0, 0, { p: g, e: 1 });
  box(0.9, 0.24, 0.52, col, 1.6, 0.05, 0, { p: g, e: 1 });
  box(0.9, 0.24, 0.52, col, -1.6, 0.05, 0, { p: g, e: 1 });
  box(0.95, 0.08, 0.44, 0x1b1024, 0, 0.32, 0, { p: g, e: 0 });
}

export function junkCar(x, z, ry = 0.2) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  scene.add(g);
  box(4.0, 0.66, 1.75, 0x7c4f3a, 0, 0.16, 0, { p: g, e: 1, t: 'metalr' });
  box(1.9, 0.52, 1.56, 0x5c3c2e, -0.25, 0.82, 0, { p: g, e: 1 });
  [-1.2, 1.2].forEach(bx => {
    [-0.78, 0.78].forEach(bz => box(0.36, 0.24, 0.32, 0x8d8882, bx, 0, bz, { p: g, e: 1 }));
  });
}

// Curved corrugated awning roof (matches DOT'S DINER in 33568.jpg)
export function curvedAwning(w, r, col, x, y, z) {
  const geo = new THREE.CylinderGeometry(r, r, w, 10, 1, false, 0, PI);
  geo.rotateZ(PI / 2);
  const m = new THREE.Mesh(geo, TM.m('metalr', col, 1));
  m.position.set(x, y, z);
  m.rotation.x = 0.15;
  m.castShadow = true;
  m.receiveShadow = true;
  m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), EM));
  scene.add(m);
  return m;
}
