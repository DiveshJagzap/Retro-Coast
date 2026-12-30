import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { PI } from '../core/util.js';
import { EM, UB, box, door, inst, plane } from './helpers.js';
import { TM } from '../engine/textures.js';
import { COL, NOGO, walk } from './geometry.js';
import { addHull } from './outline.js';

// Shared small prop geometries (cached for smooth mobile FPS)
const CYL10 = new THREE.CylinderGeometry(1, 1, 1, 10);
const CYL8 = new THREE.CylinderGeometry(1, 1, 1, 8);
const CONE8 = new THREE.ConeGeometry(1, 1, 8);
const UMB_GEO = new THREE.ConeGeometry(1.75, 0.62, 8);

function pbox(p, w, h, d, colOrMat, x, y, z, hull = 0, cast = false) {
  const mat = typeof colOrMat === 'number' ? TM.m('plain', colOrMat) : colOrMat;
  const m = new THREE.Mesh(UB, mat);
  m.scale.set(w, h, d);
  m.position.set(x, y + h / 2, z);
  m.castShadow = cast;
  m.receiveShadow = false;
  if (hull > 0) addHull(m, 0, hull);
  p.add(m);
  return m;
}

function pcyl(p, r, h, colOrMat, x, y, z, geo = CYL8, hull = 0, cast = false) {
  const mat = typeof colOrMat === 'number' ? TM.m('plain', colOrMat) : colOrMat;
  const m = new THREE.Mesh(geo, mat);
  m.scale.set(r, h, r);
  m.position.set(x, y + h / 2, z);
  m.castShadow = cast;
  m.receiveShadow = false;
  if (hull > 0) addHull(m, 0, hull);
  p.add(m);
  return m;
}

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
  return g;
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

// === Revamp D: Back-Alley, Rooftop & Beach Boardwalk Props (shared geos, crisp hulls, castShadow=false on clutter) ===

export function dumpster(x, z, ry = 0, col = 0x2f6b47, collidable = true) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  scene.add(g);
  // Wheeled steel bin body with crisp inverted-hull outline
  pbox(g, 2.05, 1.05, 1.18, col, 0, 0.14, 0, 0.03, false);
  pbox(g, 2.18, 0.10, 1.28, 0x1b1024, 0, 1.12, 0, 0, false);
  // Sloped twin plastic lids + side bar handle
  const lid = pbox(g, 1.02, 0.09, 1.24, 0x282334, -0.52, 1.20, 0, 0.02, false);
  lid.rotation.z = 0.06;
  const lid2 = pbox(g, 1.02, 0.09, 1.24, 0x282334, 0.52, 1.20, 0, 0.02, false);
  lid2.rotation.z = -0.06;
  pbox(g, 2.26, 0.08, 0.14, 0x9aa6ad, 0, 0.90, 0.62, 0, false);
  [-0.82, 0.82].forEach(wx => {
    [-0.46, 0.46].forEach(wz => pcyl(g, 0.10, 0.14, 0x1b1024, wx, 0, wz));
  });
  if (collidable) {
    const hw = Math.abs(Math.sin(ry)) > 0.5 ? 0.62 : 1.06;
    const hd = Math.abs(Math.sin(ry)) > 0.5 ? 1.06 : 0.62;
    COL.push({ x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd });
  }
  return g;
}

export function acUnit(x, y, z, ry = 0, scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  g.scale.setScalar(scale);
  scene.add(g);
  // Concrete pad + louvered sheet-metal condenser box + top fan grille
  pbox(g, 1.18, 0.10, 0.92, 0xbab19f, 0, 0, 0);
  pbox(g, 1.0, 0.72, 0.76, 0xa5b1b8, 0, 0.10, 0, 0.028, false);
  pbox(g, 0.82, 0.46, 0.05, 0x3a404c, 0, 0.22, 0.39);
  pcyl(g, 0.30, 0.06, 0x262933, 0, 0.82, 0, CYL10);
  pcyl(g, 0.22, 0.075, 0x626b78, 0, 0.82, 0, CYL8);
  return g;
}

export function alleyCrate(x, z, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  scene.add(g);
  pbox(g, 1.05, 0.14, 0.92, 0x8f6137, 0, 0, 0, 0.02);
  pbox(g, 0.62, 0.56, 0.58, 0xb8844c, -0.18, 0.14, 0.04, 0.025);
  pbox(g, 0.44, 0.38, 0.44, 0xd4a66a, 0.28, 0.14, -0.14, 0.02);
  pbox(g, 0.42, 0.34, 0.42, 0x2a6fdb, -0.16, 0.70, 0.04, 0.02);
  return g;
}

export function roofVent(x, y, z, scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  scene.add(g);
  pcyl(g, 0.20, 0.48, 0x8c97a0, 0, 0, 0, CYL8, 0.02);
  pcyl(g, 0.34, 0.18, 0xb4bec7, 0, 0.46, 0, CYL10, 0.02);
  return g;
}

export function roofWaterTank(x, y, z) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  scene.add(g);
  [[-0.75, -0.75], [0.75, -0.75], [-0.75, 0.75], [0.75, 0.75]].forEach(([lx, lz]) => {
    pbox(g, 0.18, 1.35, 0.18, 0x523928, lx, 0, lz, 0.02);
  });
  pbox(g, 1.85, 0.14, 1.85, 0x5e422e, 0, 1.30, 0, 0.02);
  pcyl(g, 1.02, 1.85, 0x9b6e44, 0, 1.44, 0, CYL10, 0.035);
  // Steel barrel hoops
  pcyl(g, 1.05, 0.08, 0x2f333f, 0, 1.72, 0, CYL10);
  pcyl(g, 1.05, 0.08, 0x2f333f, 0, 2.38, 0, CYL10);
  pcyl(g, 1.05, 0.08, 0x2f333f, 0, 2.98, 0, CYL10);
  const cap = new THREE.Mesh(CONE8, TM.m('metalr', 0x5c6873));
  cap.scale.set(1.16, 0.72, 1.16);
  cap.position.y = 3.65;
  addHull(cap, 0, 0.03);
  g.add(cap);
  return g;
}

export function roofSkylight(x, y, z, w = 2.6, d = 1.8) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  scene.add(g);
  pbox(g, w, 0.22, d, 0x4b5260, 0, 0, 0, 0.025);
  pbox(g, w - 0.28, 0.12, d - 0.28, 0x4ba8bd, 0, 0.20, 0);
  pbox(g, 0.12, 0.16, d - 0.18, 0x4b5260, 0, 0.20, 0);
  pbox(g, w - 0.28, 0.08, 0.26, 0x9ae6fa, -0.02, 0.26, -d * 0.18);
  return g;
}

export function roofAntenna(x, y, z, h = 2.6) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  scene.add(g);
  pcyl(g, 0.05, h, 0x2c2838, 0, 0, 0, CYL8);
  pbox(g, 1.25, 0.06, 0.06, 0x2c2838, 0, h * 0.80, 0);
  pbox(g, 0.84, 0.06, 0.06, 0x2c2838, 0, h * 0.94, 0);
  pbox(g, 0.14, 0.14, 0.14, 0xff5964, 0, h, 0);
  return g;
}

export function beachUmbrella(x, z, col = 0xff6b8b, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  g.rotation.z = 0.08;
  scene.add(g);
  pcyl(g, 0.065, 2.35, 0xf2e4c4, 0, 0, 0, CYL8);
  const top = new THREE.Mesh(UMB_GEO, TM.m('plain', col));
  top.position.y = 2.28;
  top.castShadow = false;
  top.receiveShadow = false;
  addHull(top, 0, 0.032);
  g.add(top);
  const cap = new THREE.Mesh(CONE8, TM.m('plain', 0xf4efe6));
  cap.scale.set(0.45, 0.24, 0.45);
  cap.position.y = 2.52;
  g.add(cap);
  return g;
}

// Populates flat roofs with crisp raised parapets, AC banks, exhaust vents, skylights, water tanks & antennas.
export function buildRooftopProps(x, y, z, w, d, style = 'shop', seed = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  scene.add(g);

  // Clean raised roof parapet border (gives isometric buildings real thickness & rooftop depth)
  const ph = style === 'tower' ? 0.42 : 0.28;
  const pt = 0.26;
  const pCol = style === 'tower' ? 0x626b78 : 0x565264;
  pbox(g, w, ph, pt, pCol, 0, 0, -d / 2 + pt / 2);
  pbox(g, w, ph, pt, pCol, 0, 0, d / 2 - pt / 2);
  pbox(g, pt, ph, d - pt * 2, pCol, -w / 2 + pt / 2, 0, 0);
  pbox(g, pt, ph, d - pt * 2, pCol, w / 2 - pt / 2, 0, 0);

  const flip = seed % 2 === 0 ? 1 : -1;
  // AC condenser(s)
  acUnit(x + flip * (w * 0.24), y, z - d * 0.16, seed * 0.4, style === 'tower' ? 1.25 : 0.96);
  if (w > 11) acUnit(x + flip * (w * 0.24) - flip * 1.65, y, z - d * 0.16, 0, 0.92);
  // Exhaust vents
  roofVent(x - flip * (w * 0.26), y, z + d * 0.12, 0.95);
  if (style === 'diner' || style === 'tower') roofVent(x - flip * (w * 0.14), y, z - d * 0.22, 1.15);
  // Skylight on larger roofs
  if (w >= 9 && d >= 6.5 && seed % 3 !== 1) {
    roofSkylight(x - flip * (w * 0.08), y, z + d * 0.05, Math.min(3.2, w * 0.28), Math.min(2.1, d * 0.26));
  }
  // Tall downtown rooftop water tower or antenna mast
  if (style === 'tower' && seed % 2 === 0) {
    roofWaterTank(x - flip * (w * 0.26), y, z - d * 0.16);
  }
  if (style === 'tower' || seed % 3 === 0) {
    roofAntenna(x + flip * (w * 0.34), y, z - d * 0.28, style === 'tower' ? 3.2 : 2.1);
  }
  return g;
}

// Populates the rear service alley behind a commercial building (concrete pad, rear door, dumpster, AC, crates).
export function buildBackAlley(x, z, w, d, seed = 0) {
  const bz = z - d / 2;
  const az = bz - 2.35;
  // Concrete alley apron behind building
  plane(w + 1.2, 4.4, 'concrete', 0xbab19f, x, 0.055, az);
  // Rear service door facing -Z
  door(x - w * 0.16, 1.12, bz - 0.04, 0x5c6470, { ry: PI, w: 1.16, h: 2.08 });
  // Green or blue commercial dumpster + ground AC + stacked crates
  dumpster(x + w * 0.22, bz - 1.25, 0, seed % 2 === 0 ? 0x2f6b47 : 0x2c5c8a, true);
  acUnit(x - w * 0.36, 0.05, bz - 0.72, PI, 0.9);
  if (seed % 2 === 0) {
    alleyCrate(x + w * 0.02, bz - 1.05, 0.2);
  } else {
    trashCan(x - w * 0.02, bz - 0.92);
  }
}

// Wooden Beach Boardwalk with pilings, rope/timber railings, ramps, benches, globe lanterns & striped umbrellas.
export function buildBoardwalk(opts = {}) {
  const x = opts.x ?? -16;
  const z = opts.z ?? 84;
  const length = opts.length ?? 216;
  const width = opts.width ?? 5.2;
  const deckY = opts.deckY ?? 0.42;
  const hl = length / 2, hw = width / 2;

  // Main planked timber deck (walkable, casts subtle lip shadow, zero noisy EdgesGeometry)
  box(length, 0.24, width, 0x9c6e42, x, deckY - 0.24, z, { t: 'wood', u: [Math.round(length / 5), 2], e: 0, s: 1, r: 1 });
  // Crisp side fascia beams
  [-1, 1].forEach(k => {
    box(length, 0.32, 0.18, 0x6f4a28, x, deckY - 0.34, z + k * (hw - 0.08), { t: 'wood', e: 0, s: 0, r: 1 });
  });
  walk(x, z, hl, hw, 0, deckY);
  // Keep random palms/bushes/tufts off the boardwalk and its sand apron!
  NOGO.push({ x0: x - hl - 2.5, x1: x + hl + 2.5, z0: z - hw - 3.5, z1: z + hw + 3.5 });

  // Access ramps on north & south sides (west, center, east)
  const rampXs = [x - hl * 0.65, x, x + hl * 0.65];
  rampXs.forEach(rx => {
    const northR = new THREE.Mesh(UB, TM.m('wood', 0x8f6137));
    northR.scale.set(4.2, 0.16, 2.2);
    northR.position.set(rx, deckY * 0.5 - 0.06, z - hw - 0.95);
    northR.rotation.x = 0.20;
    northR.receiveShadow = true;
    northR.castShadow = false;
    scene.add(northR);

    const southR = new THREE.Mesh(UB, TM.m('wood', 0x8f6137));
    southR.scale.set(4.2, 0.16, 2.2);
    southR.position.set(rx, deckY * 0.5 - 0.06, z + hw + 0.95);
    southR.rotation.x = -0.20;
    southR.receiveShadow = true;
    southR.castShadow = false;
    scene.add(southR);
  });

  // Instanced pilings & railing posts (1 draw call each!)
  const pilings = [], posts = [], lamps = [], railSegs = [];
  const step = 6;
  for (let px = x - hl + 2; px <= x + hl - 2; px += step) {
    pilings.push([px, -0.02, z - hw + 0.35, 1, 1, 0], [px, -0.02, z + hw - 0.35, 1, 1, 0]);
    const nearRamp = rampXs.some(rx => Math.abs(px - rx) < 3.4);
    if (!nearRamp) {
      posts.push([px, deckY + 0.45, z + hw - 0.18, 1, 1, 0]);
      if (px + step <= x + hl - 2 && !rampXs.some(rx => Math.abs(px + step * 0.5 - rx) < 4.5)) {
        railSegs.push([px + step * 0.5, deckY + 0.78, z + hw - 0.18, 1, 1, 0]);
      }
    }
    // Warm boardwalk lantern posts every 24 m along the north edge
    if (((px - (x - hl + 2)) / step) % 4 === 0 && !nearRamp) {
      posts.push([px, deckY + 1.15, z - hw + 0.22, 0.78, 2.55, 0]);
      lamps.push([px, deckY + 2.48, z - hw + 0.22, 1, 1, 0]);
    }
  }
  inst(new THREE.BoxGeometry(0.32, 0.78, 0.32), 0x5c3e24, pilings, 0);
  inst(new THREE.BoxGeometry(0.20, 0.90, 0.20), 0x6f4a28, posts, 0);
  inst(new THREE.BoxGeometry(step, 0.10, 0.12), 0x8f6137, railSegs, 0);
  if (lamps.length) {
    const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffe8a3 });
    const lm = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 8, 6), bulbMat, lamps.length);
    const d = new THREE.Object3D();
    lamps.forEach((p, i) => {
      d.position.set(p[0], p[1], p[2]);
      d.updateMatrix();
      lm.setMatrixAt(i, d.matrix);
    });
    scene.add(lm);
  }

  // Boardwalk benches + colorful beach umbrellas on the adjacent south sand!
  const umbCols = [0xff6b8b, 0x1fb5a8, 0xf9c74f, 0xe4572e, 0x2a6fdb];
  for (let i = 0; i < 6; i++) {
    const bx = x - hl * 0.78 + i * (length * 0.31);
    if (bx > x + hl - 10) continue;
    if (rampXs.every(rx => Math.abs(bx - rx) > 4.5)) {
      const bGrp = parkBench(bx, z - hw + 0.85, 0);
      if (bGrp) bGrp.position.y = deckY;
    }
    const ux = bx + (i % 2 === 0 ? 4.5 : -3.5);
    const uz = z + hw + 3.2;
    // Keep clear of beach parking spots around (-104, 96) and (-78, 98)
    if (Math.hypot(ux - (-104), uz - 96) > 8 && Math.hypot(ux - (-78), uz - 98) > 8) {
      beachUmbrella(ux, uz, umbCols[i % umbCols.length], i * 0.6);
    }
  }
}
