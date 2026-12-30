// Revamp B: 24 crisp #1b1024 inverted-hull outlined 3D tree types + low bushes, hedges & grass tufts.
// Smooth 2-tone overlapping toon canopies (zero noisy EdgesGeometry wireframe clutter).
// Shared cached geometries & materials; castShadow = false on small clutter & outlines.
import * as THREE from 'three';
import { PI } from '../core/util.js';
import { scene } from '../engine/renderer.js';
import { TM } from '../engine/textures.js';
import { Occlusion } from './occlusion.js';
import { addHull } from './outline.js';

export const TREE_TYPES = [
  // --- PALMS (6) ---
  { id: 'coconut_palm',       biome: 'coast',    style: 'palm',     trunk: 0x8f6239, c1: 0x1fa34a, c2: 0x45d46e, accent: 0x694222, fronds: 7, lean: 0.22, h: 5.5, r: 2.3 },
  { id: 'royal_palm',         biome: 'coast',    style: 'palm',     trunk: 0xc2b9a8, c1: 0x199442, c2: 0x3ec963, accent: 0x28b85b, fronds: 8, lean: 0.04, h: 6.5, r: 2.5, royal: true },
  { id: 'fan_palm',           biome: 'coast',    style: 'fanpalm',  trunk: 0x7d5533, c1: 0x48b02e, c2: 0x86db44, accent: 0x6b4528, fronds: 8, lean: 0.08, h: 3.9, r: 2.0 },
  { id: 'date_palm',          biome: 'coast',    style: 'palm',     trunk: 0x6e4727, c1: 0x4c9632, c2: 0x83c748, accent: 0xf29f29, fronds: 7, lean: 0.14, h: 5.1, r: 2.2 },
  { id: 'double_palm',        biome: 'coast',    style: 'dblpalm',  trunk: 0x94683f, c1: 0x1d9c4f, c2: 0x48d679, accent: 0x5e3b1f, fronds: 6, lean: 0.26, h: 5.0, r: 2.1 },
  { id: 'sunset_palm',        biome: 'coast',    style: 'palm',     trunk: 0x8a5842, c1: 0x169488, c2: 0x42d4c0, accent: 0xff7052, fronds: 7, lean: 0.18, h: 5.6, r: 2.4 },

  // --- VIBRANT FLOWERING & STREET TREES (7) ---
  { id: 'royal_poinciana',    biome: 'street',   style: 'umbrella', trunk: 0x6b462d, c1: 0xd93025, c2: 0xff7b29, accent: 0xffc636, h: 4.3, r: 2.8 },
  { id: 'jacaranda',          biome: 'street',   style: 'puff',     trunk: 0x5e4132, c1: 0x7349cf, c2: 0xb18cff, accent: 0xdcc8ff, h: 4.5, r: 2.5 },
  { id: 'bougainvillea_tree', biome: 'street',   style: 'cascade',  trunk: 0x5c3829, c1: 0xc91a6e, c2: 0xff52a8, accent: 0xffaed9, h: 4.0, r: 2.3 },
  { id: 'golden_cassia',      biome: 'street',   style: 'puff',     trunk: 0x69472b, c1: 0xe3a405, c2: 0xffe042, accent: 0xfff5ad, h: 4.3, r: 2.4 },
  { id: 'sakura_blossom',     biome: 'street',   style: 'umbrella', trunk: 0x5c3a32, c1: 0xe66093, c2: 0xffa8c8, accent: 0xffe3ee, h: 4.2, r: 2.5 },
  { id: 'frangipani',         biome: 'street',   style: 'fork',     trunk: 0x7a6552, c1: 0x289943, c2: 0x54d46c, accent: 0xfff6d6, h: 3.7, r: 2.1 },
  { id: 'tabebuia_coral',     biome: 'street',   style: 'puff',     trunk: 0x63402e, c1: 0xe65047, c2: 0xff926b, accent: 0xffcab0, h: 4.3, r: 2.4 },

  // --- LUSH SHADE & BROADLEAF TREES (6) ---
  { id: 'live_oak',           biome: 'park',     style: 'oak',      trunk: 0x5c3d24, c1: 0x267d35, c2: 0x54b848, accent: 0x82db5c, h: 4.7, r: 2.8 },
  { id: 'banyan',             biome: 'park',     style: 'banyan',   trunk: 0x6e533b, c1: 0x1b6e32, c2: 0x3fa84e, accent: 0x72d665, h: 4.9, r: 3.0 },
  { id: 'sea_grape',          biome: 'coast',    style: 'cluster',  trunk: 0x75523b, c1: 0x1b8a6e, c2: 0x42cca2, accent: 0x872d63, h: 3.2, r: 2.0 },
  { id: 'mango_tree',         biome: 'park',     style: 'fruit',    trunk: 0x634127, c1: 0x1f873b, c2: 0x49c255, accent: 0xff8c24, h: 4.5, r: 2.5 },
  { id: 'gumbo_limbo',        biome: 'park',     style: 'fork',     trunk: 0x9c4833, c1: 0x57a828, c2: 0x9ae043, accent: 0xc8f575, h: 4.3, r: 2.3 },
  { id: 'maple_autumn',       biome: 'park',     style: 'tier',     trunk: 0x593622, c1: 0xc93224, c2: 0xf77f00, accent: 0xfcbf49, h: 4.4, r: 2.3 },

  // --- CONIFERS, WILLOWS & COASTAL/SWAMP FLORA (5) ---
  { id: 'key_pine',           biome: 'park',     style: 'pine',     trunk: 0x634025, c1: 0x186b44, c2: 0x2fa866, accent: 0x58d487, h: 5.5, r: 1.9 },
  { id: 'cypress_slim',       biome: 'park',     style: 'cypress',  trunk: 0x5e4129, c1: 0x156b5d, c2: 0x2eb398, accent: 0x62d9be, h: 5.8, r: 1.1 },
  { id: 'weeping_willow',     biome: 'park',     style: 'willow',   trunk: 0x614732, c1: 0x3ea660, c2: 0x7de08b, accent: 0xb2f5b5, h: 4.5, r: 2.5 },
  { id: 'mangrove',           biome: 'swamp',    style: 'mangrove', trunk: 0x6b4b32, c1: 0x2e8f36, c2: 0x68cc4b, accent: 0x9beb65, h: 3.5, r: 2.2 },
  { id: 'banana_clump',       biome: 'swamp',    style: 'banana',   trunk: 0x4d8a35, c1: 0x3db030, c2: 0x82e645, accent: 0xffe033, h: 3.1, r: 1.8 }
];

export const TREE_BY_ID = Object.fromEntries(TREE_TYPES.map(t => [t.id, t]));
export const COAST_TREES  = TREE_TYPES.filter(t => t.biome === 'coast').map(t => t.id);
export const STREET_TREES = TREE_TYPES.filter(t => t.biome === 'street').map(t => t.id);
export const PARK_TREES   = TREE_TYPES.filter(t => t.biome === 'park').map(t => t.id);
export const SWAMP_TREES  = TREE_TYPES.filter(t => t.biome === 'swamp').map(t => t.id);

const _G = {};
const _M = {};
const SHADOW_MAT = new THREE.MeshBasicMaterial({
  color: 0x26133d,
  transparent: true,
  opacity: 0.28,
  depthWrite: false
});

function getMat(col) {
  if (!_M[col]) _M[col] = TM.m('plain', col);
  return _M[col];
}

function getGeo(key, maker) {
  if (!_G[key]) _G[key] = maker();
  return _G[key];
}

const gTrunk  = (rT, rB, h, seg = 7) => () => new THREE.CylinderGeometry(rT, rB, h, seg);
const gCanopy = (r = 1) => () => new THREE.SphereGeometry(r, 9, 7);
const gCone   = (r, h, seg = 8) => () => new THREE.ConeGeometry(r, h, seg);
const gShadow = () => getGeo('tr_sh', () => new THREE.CircleGeometry(1.0, 12).rotateX(-PI / 2));

const gFrond = () => () => {
  const g = new THREE.BoxGeometry(0.54, 0.12, 2.38, 1, 1, 4);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i);
    const t = (z + 1.19) / 2.38;
    p.setY(i, p.getY(i) + Math.sin(t * PI) * 0.22 - t * t * 0.92);
    p.setX(i, p.getX(i) * (1 - t * 0.74));
  }
  g.translate(0, 0, 1.12);
  g.computeVertexNormals();
  return g;
};

const gFanLeaf = () => () => {
  const g = new THREE.ConeGeometry(0.92, 1.62, 6);
  g.scale(1, 1, 0.24);
  g.rotateX(PI * 0.43);
  g.translate(0, 0, 0.78);
  g.computeVertexNormals();
  return g;
};

const gBananaLeaf = () => () => {
  const g = new THREE.BoxGeometry(0.76, 0.09, 2.02, 1, 1, 3);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i);
    const t = (z + 1.01) / 2.02;
    p.setY(i, p.getY(i) + Math.sin(t * PI) * 0.36 - t * 0.42);
    p.setX(i, p.getX(i) * (0.68 + Math.sin(t * PI) * 0.52));
  }
  g.translate(0, 0, 0.92);
  g.computeVertexNormals();
  return g;
};

// Reusable 3-blade retro grass tuft geometry for single-draw-call InstancedMesh in world.js
export function getGrassTuftGeo() {
  return getGeo('grass_tuft', () => {
    const pos = [];
    const blades = [
      { ox: -0.18, oz: 0.0,  leanX: -0.24, leanZ: 0.06,  h: 0.56, w: 0.14 },
      { ox: 0.0,   oz: -0.08, leanX: 0.04, leanZ: -0.18, h: 0.72, w: 0.16 },
      { ox: 0.18,  oz: 0.04,  leanX: 0.26, leanZ: 0.10,  h: 0.50, w: 0.13 }
    ];
    for (const b of blades) {
      const hw = b.w * 0.5;
      pos.push(
        b.ox - hw, 0, b.oz,
        b.ox + hw, 0, b.oz,
        b.ox + b.leanX, b.h, b.oz + b.leanZ,
        // Reverse winding so blades stay visible from every angle without needing DoubleSide
        b.ox + hw, 0, b.oz,
        b.ox - hw, 0, b.oz,
        b.ox + b.leanX, b.h, b.oz + b.leanZ
      );
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  });
}

function part(parent, key, maker, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, hull = 1.055, cast = true) {
  const m = new THREE.Mesh(getGeo(key, maker), getMat(col));
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  if (sx !== 1 || sy !== 1 || sz !== 1) m.scale.set(sx, sy, sz);
  m.castShadow = cast;
  m.receiveShadow = false;
  if (hull) addHull(m, hull);
  parent.add(m);
  return m;
}

// Smooth 2-tone overlapping puff cluster: shaded base sphere + sun-lit top cap sphere.
function canopyPuff(parent, colBase, colLit, x, y, z, rx, ry, rz) {
  part(parent, 'can_s', gCanopy(1), colBase, x, y, z, 0, 0, 0, rx, ry, rz, 1.052, true);
  part(parent, 'can_s', gCanopy(1), colLit,
    x + rx * 0.10, y + ry * 0.28, z + rz * 0.08,
    0, 0, 0, rx * 0.80, ry * 0.66, rz * 0.80, false, false);
}

function addShadowDisc(parent, r) {
  const sh = new THREE.Mesh(gShadow(), SHADOW_MAT);
  sh.position.y = 0.03;
  sh.scale.setScalar(r);
  sh.castShadow = false;
  sh.receiveShadow = false;
  sh.userData.isShadow = true;
  parent.add(sh);
}

function addPalmTrunk(parent, h, lean, trunkCol, x0 = 0, z0 = 0, rotDir = 0, royal = false) {
  const segs = 5;
  const sh = h / segs;
  let cx = x0, cy = 0, cz = z0;
  for (let i = 0; i < segs; i++) {
    const t = i / (segs - 1);
    const rB = (royal ? 0.35 : 0.27) * (1 - t * 0.38);
    const rT = (royal ? 0.30 : 0.21) * (1 - t * 0.38);
    const ang = lean * (0.35 + t * 0.95);
    const nx = cx + Math.sin(rotDir) * Math.sin(ang) * sh;
    const nz = cz + Math.cos(rotDir) * Math.sin(ang) * sh;
    const ny = cy + Math.cos(ang) * sh;
    const k = `pt2_${rT.toFixed(2)}_${rB.toFixed(2)}_${sh.toFixed(2)}`;
    part(parent, k, gTrunk(rT, rB, sh * 1.12, 7), trunkCol,
      (cx + nx) * 0.5, (cy + ny) * 0.5, (cz + nz) * 0.5,
      Math.cos(rotDir) * ang, 0, -Math.sin(rotDir) * ang, 1, 1, 1, [1.14, 1.03, 1.14], true);
    cx = nx; cy = ny; cz = nz;
  }
  return { x: cx, y: cy, z: cz };
}

function addPalmCrown(parent, top, spec, isFan = false) {
  const n = spec.fronds || 7;
  if (spec.royal) {
    part(parent, 'crownshaft2', gTrunk(0.24, 0.29, 0.95, 7), spec.accent,
      top.x, top.y + 0.32, top.z, 0, 0, 0, 1, 1, 1, [1.14, 1.04, 1.14], true);
    top = { x: top.x, y: top.y + 0.68, z: top.z };
  }
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2 + (i % 2) * 0.14;
    const col = i % 2 === 0 ? spec.c1 : spec.c2;
    const droop = isFan ? -0.20 - (i % 2) * 0.16 : -0.10 - (i % 2) * 0.20;
    part(parent, isFan ? 'fanleaf2' : 'frond2', isFan ? gFanLeaf() : gFrond(), col,
      top.x, top.y, top.z, droop, a, 0, 1, 1, 1,
      isFan ? [1.06, 1.08, 1.32] : [1.09, 1.48, 1.03], true);
  }
  if (!isFan && spec.accent) {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * PI * 2;
      part(parent, 'can_s', gCanopy(1), spec.accent,
        top.x + Math.cos(a) * 0.26, top.y - 0.16, top.z + Math.sin(a) * 0.26,
        0, 0, 0, 0.2, 0.2, 0.2, false, false);
    }
  }
}

function addBlossoms(parent, cx, cy, cz, rad, col, count = 5) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * PI * 2 + 0.35;
    const rr = rad * (0.52 + (i % 2) * 0.28);
    part(parent, 'can_s', gCanopy(1), col,
      cx + Math.cos(a) * rr, cy + (i % 2 ? 0.34 : 0.14), cz + Math.sin(a) * rr,
      0, 0, 0, 0.21, 0.18, 0.21, false, false);
  }
}

export function buildTree(typeId, x, z, scale = 1, rotY = 0, registerOcc = false) {
  const spec = TREE_BY_ID[typeId] || TREE_TYPES[0];
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);

  const h = spec.h;
  const s = spec.style;

  addShadowDisc(g, Math.min(2.6, spec.r * 0.85));

  if (s === 'palm') {
    const top = addPalmTrunk(g, h, spec.lean, spec.trunk, 0, 0, 0, spec.royal);
    addPalmCrown(g, top, spec, false);
  } else if (s === 'fanpalm') {
    const top = addPalmTrunk(g, h, spec.lean, spec.trunk, 0, 0, 0, false);
    addPalmCrown(g, top, spec, true);
  } else if (s === 'dblpalm') {
    const t1 = addPalmTrunk(g, h, spec.lean, spec.trunk, -0.25, 0, -PI * 0.45, false);
    addPalmCrown(g, t1, spec, false);
    const t2 = addPalmTrunk(g, h * 0.78, spec.lean * 0.85, spec.trunk, 0.25, 0.1, PI * 0.55, false);
    addPalmCrown(g, t2, spec, false);
  } else if (s === 'umbrella') {
    part(g, 'tk_u2', gTrunk(0.24, 0.42, 2.8, 7), spec.trunk, 0, 1.4, 0, 0, 0, 0, 1, 1, 1, [1.14, 1.03, 1.14], true);
    part(g, 'br_u2', gTrunk(0.11, 0.18, 1.8, 6), spec.trunk, -0.62, 2.85, 0.15, 0, 0, 0.62, 1, 1, 1, [1.18, 1.03, 1.18], true);
    part(g, 'br_u2', gTrunk(0.11, 0.18, 1.8, 6), spec.trunk, 0.62, 2.85, -0.15, 0, 0, -0.62, 1, 1, 1, [1.18, 1.03, 1.18], true);
    canopyPuff(g, spec.c1, spec.c2, 0, 3.65, 0, 2.15, 0.92, 1.95);
    canopyPuff(g, spec.c1, spec.c2, -1.25, 3.45, 0.42, 1.38, 0.66, 1.25);
    canopyPuff(g, spec.c1, spec.c2, 1.25, 3.52, -0.36, 1.35, 0.64, 1.20);
    canopyPuff(g, spec.c2, spec.accent, 0.08, 4.18, -0.05, 1.25, 0.58, 1.12);
  } else if (s === 'puff') {
    part(g, 'tk_m2', gTrunk(0.24, 0.40, 2.9, 7), spec.trunk, 0, 1.45, 0, 0, 0, 0, 1, 1, 1, [1.14, 1.03, 1.14], true);
    canopyPuff(g, spec.c1, spec.c2, 0, 3.62, 0, 1.56, 1.25, 1.52);
    canopyPuff(g, spec.c1, spec.c2, -1.02, 3.38, 0.34, 1.12, 0.94, 1.08);
    canopyPuff(g, spec.c1, spec.c2, 0.98, 3.46, -0.28, 1.08, 0.90, 1.05);
    canopyPuff(g, spec.c2, spec.accent, -0.10, 4.42, 0.08, 1.02, 0.78, 0.98);
  } else if (s === 'cascade') {
    part(g, 'tk_c2', gTrunk(0.22, 0.38, 2.6, 7), spec.trunk, 0, 1.3, 0, 0, 0, 0, 1, 1, 1, [1.14, 1.03, 1.14], true);
    canopyPuff(g, spec.c1, spec.c2, 0, 3.42, 0, 1.52, 1.22, 1.48);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + 0.4;
      canopyPuff(g, spec.c1, spec.c2, Math.cos(a) * 1.06, 2.86, Math.sin(a) * 1.06, 0.78, 1.02, 0.78);
    }
    canopyPuff(g, spec.c2, spec.accent, 0, 4.22, 0, 0.96, 0.68, 0.96);
  } else if (s === 'fork') {
    part(g, 'tk_f2', gTrunk(0.22, 0.36, 2.0, 7), spec.trunk, 0, 1.0, 0, 0, 0, 0, 1, 1, 1, [1.14, 1.03, 1.14], true);
    part(g, 'br_f2', gTrunk(0.12, 0.19, 1.75, 6), spec.trunk, -0.54, 2.25, 0.1, 0, 0, 0.52, 1, 1, 1, [1.16, 1.03, 1.16], true);
    part(g, 'br_f2', gTrunk(0.12, 0.19, 1.75, 6), spec.trunk, 0.54, 2.25, -0.1, 0, 0, -0.52, 1, 1, 1, [1.16, 1.03, 1.16], true);
    canopyPuff(g, spec.c1, spec.c2, -0.95, 3.12, 0.15, 1.14, 0.82, 1.08);
    canopyPuff(g, spec.c1, spec.c2, 0.95, 3.18, -0.15, 1.14, 0.82, 1.08);
    canopyPuff(g, spec.c1, spec.c2, 0, 3.72, 0, 1.22, 0.85, 1.14);
    addBlossoms(g, 0, 3.78, 0, 1.1, spec.accent, 5);
  } else if (s === 'oak') {
    part(g, 'tk_o2', gTrunk(0.32, 0.50, 2.8, 7), spec.trunk, 0, 1.4, 0, 0, 0, 0, 1, 1, 1, [1.12, 1.03, 1.12], true);
    canopyPuff(g, spec.c1, spec.c2, 0, 3.72, 0, 2.12, 1.32, 1.96);
    canopyPuff(g, spec.c1, spec.c2, -1.32, 3.45, 0.36, 1.32, 0.92, 1.26);
    canopyPuff(g, spec.c1, spec.c2, 1.28, 3.52, -0.32, 1.30, 0.90, 1.24);
    canopyPuff(g, spec.c2, spec.accent, 0.05, 4.52, 0.08, 1.28, 0.78, 1.16);
  } else if (s === 'banyan') {
    part(g, 'tk_b2', gTrunk(0.42, 0.64, 2.9, 7), spec.trunk, 0, 1.45, 0, 0, 0, 0, 1, 1, 1, [1.11, 1.03, 1.11], true);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + 0.5;
      part(g, 'root_b2', gTrunk(0.08, 0.12, 3.0, 5), spec.trunk, Math.cos(a) * 1.48, 1.5, Math.sin(a) * 1.48, 0, 0, 0, 1, 1, 1, false, false);
    }
    canopyPuff(g, spec.c1, spec.c2, 0, 3.68, 0, 2.48, 1.12, 2.28);
    canopyPuff(g, spec.c1, spec.c2, -1.42, 3.42, 0.42, 1.38, 0.80, 1.30);
    canopyPuff(g, spec.c1, spec.c2, 1.42, 3.48, -0.42, 1.38, 0.80, 1.30);
    canopyPuff(g, spec.c2, spec.accent, 0, 4.42, 0, 1.35, 0.68, 1.22);
  } else if (s === 'cluster') {
    part(g, 'tk_sg2', gTrunk(0.18, 0.28, 1.6, 6), spec.trunk, 0, 0.8, 0, 0.12, 0, -0.15, 1, 1, 1, [1.14, 1.03, 1.14], true);
    canopyPuff(g, spec.c1, spec.c2, -0.58, 1.98, 0.2, 1.14, 0.82, 1.06);
    canopyPuff(g, spec.c1, spec.c2, 0.68, 2.08, -0.25, 1.08, 0.82, 1.05);
    canopyPuff(g, spec.c2, spec.c2, 0.05, 2.58, 0.32, 0.94, 0.68, 0.90);
    addBlossoms(g, 0, 2.15, 0, 0.95, spec.accent, 3);
  } else if (s === 'fruit') {
    part(g, 'tk_fr2', gTrunk(0.28, 0.44, 2.7, 7), spec.trunk, 0, 1.35, 0, 0, 0, 0, 1, 1, 1, [1.12, 1.03, 1.12], true);
    canopyPuff(g, spec.c1, spec.c2, 0, 3.62, 0, 1.74, 1.38, 1.72);
    canopyPuff(g, spec.c1, spec.c2, 0.88, 3.45, 0.45, 1.12, 0.94, 1.08);
    canopyPuff(g, spec.c1, spec.c2, -0.85, 3.76, -0.3, 1.08, 0.90, 1.05);
    addBlossoms(g, 0, 3.35, 0, 1.48, spec.accent, 5);
  } else if (s === 'tier') {
    part(g, 'tk_tr2', gTrunk(0.24, 0.38, 2.9, 7), spec.trunk, 0, 1.45, 0, 0, 0, 0, 1, 1, 1, [1.14, 1.03, 1.14], true);
    canopyPuff(g, spec.c1, spec.c2, 0, 3.22, 0, 1.78, 0.96, 1.72);
    canopyPuff(g, spec.c2, spec.accent, 0.08, 4.02, -0.05, 1.38, 0.80, 1.34);
    canopyPuff(g, spec.accent, spec.accent, -0.05, 4.65, 0.05, 0.92, 0.62, 0.92);
  } else if (s === 'pine') {
    part(g, 'tk_pn2', gTrunk(0.20, 0.35, 3.0, 7), spec.trunk, 0, 1.5, 0, 0, 0, 0, 1, 1, 1, [1.14, 1.03, 1.14], true);
    part(g, 'pn_1b', gCone(1.88, 1.75, 8), spec.c1, 0, 2.95, 0, 0, 0, 0, 1, 1, 1, 1.055, true);
    part(g, 'pn_2b', gCone(1.50, 1.68, 8), spec.c2, 0, 3.98, 0, 0, 0.4, 0, 1, 1, 1, 1.055, true);
    part(g, 'pn_3b', gCone(1.10, 1.56, 8), spec.c1, 0, 4.88, 0, 0, 0.8, 0, 1, 1, 1, 1.06, true);
    part(g, 'pn_4b', gCone(0.68, 1.35, 7), spec.accent, 0, 5.68, 0, 0, 0.2, 0, 1, 1, 1, 1.07, true);
  } else if (s === 'cypress') {
    part(g, 'tk_cy2', gTrunk(0.18, 0.28, 1.8, 6), spec.trunk, 0, 0.9, 0, 0, 0, 0, 1, 1, 1, [1.15, 1.03, 1.15], true);
    canopyPuff(g, spec.c1, spec.c2, 0, 2.75, 0, 0.96, 1.55, 0.96);
    canopyPuff(g, spec.c1, spec.c2, 0, 4.22, 0, 0.78, 1.42, 0.78);
    canopyPuff(g, spec.c2, spec.accent, 0, 5.42, 0, 0.48, 0.92, 0.48);
  } else if (s === 'willow') {
    part(g, 'tk_wl2', gTrunk(0.28, 0.45, 2.8, 7), spec.trunk, 0, 1.4, 0, 0, 0, 0, 1, 1, 1, [1.12, 1.03, 1.12], true);
    canopyPuff(g, spec.c1, spec.c2, 0, 3.74, 0, 1.88, 1.12, 1.88);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2;
      part(g, 'wl_dr2', gTrunk(0.32, 0.20, 2.1, 6), i % 2 ? spec.c2 : spec.accent,
        Math.cos(a) * 1.32, 2.42, Math.sin(a) * 1.32, 0, 0, 0, 1, 1, 1, [1.12, 1.03, 1.12], false);
    }
  } else if (s === 'mangrove') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * PI * 2;
      part(g, 'mg_rt2', gTrunk(0.08, 0.12, 1.9, 5), spec.trunk,
        Math.cos(a) * 0.55, 0.78, Math.sin(a) * 0.55,
        Math.cos(a) * -0.42, 0, Math.sin(a) * 0.42, 1, 1, 1, false, false);
    }
    canopyPuff(g, spec.c1, spec.c2, 0, 2.28, 0, 1.56, 0.92, 1.46);
    canopyPuff(g, spec.c2, spec.accent, 0.72, 2.42, -0.25, 0.96, 0.68, 0.92);
    canopyPuff(g, spec.c2, spec.accent, -0.55, 2.82, 0.25, 0.88, 0.62, 0.86);
  } else if (s === 'banana') {
    part(g, 'tk_bn2a', gTrunk(0.14, 0.22, 1.7, 6), spec.trunk, 0, 0.85, 0, 0, 0, 0, 1, 1, 1, [1.16, 1.03, 1.16], true);
    part(g, 'tk_bn2b', gTrunk(0.10, 0.16, 1.2, 6), spec.trunk, 0.36, 0.6, 0.18, 0.12, 0, -0.18, 1, 1, 1, [1.18, 1.03, 1.18], false);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2;
      part(g, 'bn_lf2', gBananaLeaf(), i % 2 ? spec.c2 : spec.c1,
        0, 1.68, 0, -0.22 - (i % 2) * 0.14, a, 0, 1, 1, 1, [1.08, 1.55, 1.04], true);
    }
    part(g, 'bn_fr2', gCone(0.16, 0.48, 6), spec.accent, 0.2, 1.35, 0.2, PI, 0, 0, 1, 1, 1, false, false);
  }

  scene.add(g);
  if (registerOcc) {
    const meshes = [];
    g.traverse(o => { if (o.isMesh && !o.userData.isShadow) meshes.push(o); });
    Occlusion.register(meshes, x, z, spec.r * scale, spec.h * scale);
  }
  return g;
}

// Low 2-tone coastal/park bush with optional flower dots (castShadow = false for phone FPS).
export function buildBush(x, z, scale = 1, rotY = 0, col1 = 0x268238, col2 = 0x52bd48, flowerCol = 0) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  g.scale.setScalar(scale);

  part(g, 'can_s', gCanopy(1), col1, 0, 0.48, 0, 0, 0, 0, 0.92, 0.58, 0.82, 1.06, false);
  part(g, 'can_s', gCanopy(1), col2, 0.34, 0.56, 0.16, 0, 0, 0, 0.58, 0.46, 0.55, 1.07, false);
  part(g, 'can_s', gCanopy(1), col2, -0.38, 0.46, -0.14, 0, 0, 0, 0.54, 0.42, 0.52, false, false);

  if (flowerCol) {
    addBlossoms(g, 0, 0.52, 0, 0.65, flowerCol, 3);
  }
  scene.add(g);
  return g;
}

// Trimmed 2-tone rounded hedge row (castShadow = false on clutter puffs).
export function buildHedge(x, z, len = 4.2, rotY = 0, col1 = 0x1e6b32, col2 = 0x3ea64b) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const base = part(g, 'hdg_b', () => new THREE.BoxGeometry(1, 1, 1), col1,
    0, 0.46, 0, 0, 0, 0, len, 0.92, 0.96, [1 + 0.09 / len, 1.08, 1.09], false);
  base.receiveShadow = true;

  const topCount = Math.max(2, Math.round(len / 1.4));
  for (let i = 0; i < topCount; i++) {
    const lx = -len * 0.38 + (i / (topCount - 1)) * len * 0.76;
    part(g, 'can_s', gCanopy(1), col2, lx, 0.88, 0, 0, 0, 0, 0.68, 0.34, 0.52, false, false);
  }
  scene.add(g);
  return g;
}
