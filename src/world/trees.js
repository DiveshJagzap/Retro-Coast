// Stage 12: 24 vibrant outlined 3D tree types & styles for Key Lento & future mega-map biomes.
// Strictly crisp #1b1024-outlined 3-band toon 3D meshes (zero flat 2D sprites).
// Uses shared lazy-cached geometries/materials for smooth mobile performance.
import * as THREE from 'three';
import { PI } from '../core/util.js';
import { scene } from '../engine/renderer.js';
import { TM } from '../engine/textures.js';
import { Occlusion } from './occlusion.js';

export const TREE_TYPES = [
  // --- PALMS (6) ---
  { id: 'coconut_palm',       biome: 'coast',    style: 'palm',     trunk: 0x8f6239, c1: 0x26b355, c2: 0x45d46e, accent: 0x694222, fronds: 6, lean: 0.22, h: 5.4, r: 2.3 },
  { id: 'royal_palm',         biome: 'coast',    style: 'palm',     trunk: 0xc2b9a8, c1: 0x1ea34a, c2: 0x3ec963, accent: 0x28b85b, fronds: 7, lean: 0.04, h: 6.4, r: 2.5, royal: true },
  { id: 'fan_palm',           biome: 'coast',    style: 'fanpalm',  trunk: 0x7d5533, c1: 0x52c234, c2: 0x89e048, accent: 0x6b4528, fronds: 8, lean: 0.08, h: 3.8, r: 2.0 },
  { id: 'date_palm',          biome: 'coast',    style: 'palm',     trunk: 0x6e4727, c1: 0x5ba33a, c2: 0x87c94b, accent: 0xf29f29, fronds: 7, lean: 0.14, h: 5.0, r: 2.2 },
  { id: 'double_palm',        biome: 'coast',    style: 'dblpalm',  trunk: 0x94683f, c1: 0x22ab58, c2: 0x48d679, accent: 0x5e3b1f, fronds: 5, lean: 0.26, h: 4.9, r: 2.1 },
  { id: 'sunset_palm',        biome: 'coast',    style: 'palm',     trunk: 0x8a5842, c1: 0x19a89a, c2: 0x44d9c4, accent: 0xff7052, fronds: 6, lean: 0.18, h: 5.6, r: 2.4 },

  // --- VIBRANT FLOWERING & STREET TREES (7) ---
  { id: 'royal_poinciana',    biome: 'street',   style: 'umbrella', trunk: 0x6b462d, c1: 0xe6392c, c2: 0xff7b29, accent: 0xffbe2e, h: 4.2, r: 2.8 },
  { id: 'jacaranda',          biome: 'street',   style: 'puff',     trunk: 0x5e4132, c1: 0x7e57d9, c2: 0xb18cff, accent: 0xd9c2ff, h: 4.4, r: 2.5 },
  { id: 'bougainvillea_tree', biome: 'street',   style: 'cascade',  trunk: 0x5c3829, c1: 0xd91e78, c2: 0xff52a8, accent: 0xffa6d4, h: 3.9, r: 2.3 },
  { id: 'golden_cassia',      biome: 'street',   style: 'puff',     trunk: 0x69472b, c1: 0xf2b705, c2: 0xffe042, accent: 0xfff3a3, h: 4.2, r: 2.4 },
  { id: 'sakura_blossom',     biome: 'street',   style: 'umbrella', trunk: 0x5c3a32, c1: 0xf26f9f, c2: 0xffa8c8, accent: 0xffe3ee, h: 4.1, r: 2.5 },
  { id: 'frangipani',         biome: 'street',   style: 'fork',     trunk: 0x7a6552, c1: 0x2ea84b, c2: 0x4fd167, accent: 0xfff6d6, h: 3.6, r: 2.1 },
  { id: 'tabebuia_coral',     biome: 'street',   style: 'puff',     trunk: 0x63402e, c1: 0xf25c54, c2: 0xff926b, accent: 0xffc4a3, h: 4.3, r: 2.4 },

  // --- LUSH SHADE & BROADLEAF TREES (6) ---
  { id: 'live_oak',           biome: 'park',     style: 'oak',      trunk: 0x5c3d24, c1: 0x2c8a3d, c2: 0x54b848, accent: 0x7cd65c, h: 4.6, r: 2.8 },
  { id: 'banyan',             biome: 'park',     style: 'banyan',   trunk: 0x6e533b, c1: 0x1f7a38, c2: 0x3ea84d, accent: 0x6ed465, h: 4.8, r: 3.0 },
  { id: 'sea_grape',          biome: 'coast',    style: 'cluster',  trunk: 0x75523b, c1: 0x1f997a, c2: 0x3fc99f, accent: 0x802b5e, h: 3.1, r: 2.0 },
  { id: 'mango_tree',         biome: 'park',     style: 'fruit',    trunk: 0x634127, c1: 0x249442, c2: 0x49c255, accent: 0xff8c24, h: 4.5, r: 2.5 },
  { id: 'gumbo_limbo',        biome: 'park',     style: 'fork',     trunk: 0x9c4833, c1: 0x62b82e, c2: 0x9ae043, accent: 0xc2f26b, h: 4.2, r: 2.3 },
  { id: 'maple_autumn',       biome: 'park',     style: 'tier',     trunk: 0x593622, c1: 0xd93829, c2: 0xf77f00, accent: 0xfcbf49, h: 4.4, r: 2.3 },

  // --- CONIFERS, WILLOWS & COASTAL/SWAMP FLORA (5) ---
  { id: 'key_pine',           biome: 'park',     style: 'pine',     trunk: 0x634025, c1: 0x1c7a4e, c2: 0x2fa866, accent: 0x52cf82, h: 5.5, r: 1.9 },
  { id: 'cypress_slim',       biome: 'park',     style: 'cypress',  trunk: 0x5e4129, c1: 0x197a6b, c2: 0x2eb398, accent: 0x5cd4b8, h: 5.8, r: 1.1 },
  { id: 'weeping_willow',     biome: 'park',     style: 'willow',   trunk: 0x614732, c1: 0x47b56b, c2: 0x7de08b, accent: 0xaef2b0, h: 4.4, r: 2.5 },
  { id: 'mangrove',           biome: 'swamp',    style: 'mangrove', trunk: 0x6b4b32, c1: 0x359e3e, c2: 0x68cc4b, accent: 0x95e861, h: 3.4, r: 2.2 },
  { id: 'banana_clump',       biome: 'swamp',    style: 'banana',   trunk: 0x4d8a35, c1: 0x44bf36, c2: 0x82e645, accent: 0xffe033, h: 3.0, r: 1.8 }
];

export const TREE_BY_ID = Object.fromEntries(TREE_TYPES.map(t => [t.id, t]));
export const COAST_TREES  = TREE_TYPES.filter(t => t.biome === 'coast').map(t => t.id);
export const STREET_TREES = TREE_TYPES.filter(t => t.biome === 'street').map(t => t.id);
export const PARK_TREES   = TREE_TYPES.filter(t => t.biome === 'park').map(t => t.id);
export const SWAMP_TREES  = TREE_TYPES.filter(t => t.biome === 'swamp').map(t => t.id);

const _EM = new THREE.LineBasicMaterial({ color: 0x1b1024 });
const _G = {};
const _EG = {};
const _M = {};

function getMat(col) {
  if (!_M[col]) _M[col] = TM.m('plain', col);
  return _M[col];
}

function getGeo(key, maker) {
  if (!_G[key]) {
    const g = maker();
    _G[key] = g;
    _EG[key] = new THREE.EdgesGeometry(g, 32);
  }
  return { g: _G[key], eg: _EG[key] };
}

function part(parent, key, maker, col, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, outline = true) {
  const { g, eg } = getGeo(key, maker);
  const m = new THREE.Mesh(g, getMat(col));
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  if (outline) m.add(new THREE.LineSegments(eg, _EM));
  parent.add(m);
  return m;
}

const gTrunk = (rT, rB, h, seg = 6) => () => new THREE.CylinderGeometry(rT, rB, h, seg);
const gPuff = (r, d = 0) => () => new THREE.IcosahedronGeometry(r, d);
const gCone = (r, h, seg = 6) => () => new THREE.ConeGeometry(r, h, seg);
const gFrond = () => () => {
  const g = new THREE.BoxGeometry(0.46, 0.10, 2.25, 1, 1, 3);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i);
    const t = (z + 1.125) / 2.25;
    p.setY(i, p.getY(i) - t * t * 0.85);
    p.setX(i, p.getX(i) * (1 - t * 0.72));
  }
  g.translate(0, 0, 1.05);
  g.computeVertexNormals();
  return g;
};
const gFanLeaf = () => () => {
  const g = new THREE.ConeGeometry(0.88, 1.55, 5);
  g.scale(1, 1, 0.22);
  g.rotateX(PI * 0.42);
  g.translate(0, 0, 0.75);
  return g;
};
const gBananaLeaf = () => () => {
  const g = new THREE.BoxGeometry(0.72, 0.08, 1.95, 1, 1, 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i);
    const t = (z + 0.975) / 1.95;
    p.setY(i, p.getY(i) + Math.sin(t * PI) * 0.35 - t * 0.38);
    p.setX(i, p.getX(i) * (0.65 + Math.sin(t * PI) * 0.55));
  }
  g.translate(0, 0, 0.9);
  g.computeVertexNormals();
  return g;
};

function addPalmTrunk(parent, h, lean, trunkCol, x0 = 0, z0 = 0, rotDir = 0, royal = false) {
  const segs = 4;
  const sh = h / segs;
  let cx = x0, cy = 0, cz = z0;
  for (let i = 0; i < segs; i++) {
    const t = i / (segs - 1);
    const rB = (royal ? 0.34 : 0.26) * (1 - t * 0.38);
    const rT = (royal ? 0.30 : 0.21) * (1 - t * 0.38);
    const ang = lean * (0.4 + t * 0.9);
    const nx = cx + Math.sin(rotDir) * Math.sin(ang) * sh;
    const nz = cz + Math.cos(rotDir) * Math.sin(ang) * sh;
    const ny = cy + Math.cos(ang) * sh;
    const k = `pt_${rT.toFixed(2)}_${rB.toFixed(2)}_${sh.toFixed(2)}`;
    part(parent, k, gTrunk(rT, rB, sh * 1.08, 6), trunkCol,
      (cx + nx) * 0.5, (cy + ny) * 0.5, (cz + nz) * 0.5,
      Math.cos(rotDir) * ang, 0, -Math.sin(rotDir) * ang);
    cx = nx; cy = ny; cz = nz;
  }
  return { x: cx, y: cy, z: cz };
}

function addPalmCrown(parent, top, spec, isFan = false) {
  const n = spec.fronds || 6;
  if (spec.royal) {
    part(parent, 'crownshaft', gTrunk(0.24, 0.28, 0.9, 6), spec.accent, top.x, top.y + 0.3, top.z);
    top = { x: top.x, y: top.y + 0.65, z: top.z };
  }
  for (let i = 0; i < n; i++) {
    const a = (i / n) * PI * 2 + (i % 2) * 0.14;
    const col = i % 2 === 0 ? spec.c1 : spec.c2;
    const droop = isFan ? -0.18 - (i % 2) * 0.16 : -0.10 - (i % 2) * 0.22;
    part(parent, isFan ? 'fanleaf' : 'frond', isFan ? gFanLeaf() : gFrond(), col,
      top.x, top.y, top.z, droop, a, 0);
  }
  if (!isFan && spec.accent) {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * PI * 2;
      part(parent, 'nut', gPuff(0.2, 0), spec.accent,
        top.x + Math.cos(a) * 0.24, top.y - 0.18, top.z + Math.sin(a) * 0.24, 0, 0, 0, 1, 1, 1, false);
    }
  }
}

function addBlossoms(parent, cx, cy, cz, rad, col, count = 4) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * PI * 2 + 0.35;
    const rr = rad * (0.55 + (i % 2) * 0.25);
    part(parent, 'dot', gPuff(0.22, 0), col,
      cx + Math.cos(a) * rr, cy + (i % 2 ? 0.32 : 0.12), cz + Math.sin(a) * rr, 0, 0, 0, 1, 0.85, 1, false);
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
    part(g, 'tk_u', gTrunk(0.24, 0.40, 2.8, 6), spec.trunk, 0, 1.4, 0);
    part(g, 'br_u', gTrunk(0.11, 0.18, 1.7, 5), spec.trunk, -0.58, 2.85, 0.15, 0, 0, 0.62);
    part(g, 'br_u', gTrunk(0.11, 0.18, 1.7, 5), spec.trunk, 0.58, 2.85, -0.15, 0, 0, -0.62);
    part(g, 'p_umb', gPuff(1.7, 0), spec.c1, 0, 3.65, 0, 0, 0.3, 0, 1.25, 0.52, 1.15);
    part(g, 'p_umb_s', gPuff(1.2, 0), spec.c2, -1.05, 3.45, 0.35, 0, 0.8, 0, 1.1, 0.50, 1.0);
    part(g, 'p_umb_s', gPuff(1.2, 0), spec.c2, 1.05, 3.50, -0.35, 0, 1.4, 0, 1.1, 0.48, 1.0);
    part(g, 'p_umb_s', gPuff(1.1, 0), spec.c1, 0.1, 3.85, 0.78, 0, 0.5, 0, 1.05, 0.48, 0.95);
    part(g, 'p_umb_t', gPuff(1.0, 0), spec.accent, 0.0, 4.18, -0.1, 0, 0.2, 0, 1.15, 0.45, 1.0);
  } else if (s === 'puff') {
    part(g, 'tk_m', gTrunk(0.24, 0.38, 2.9, 6), spec.trunk, 0, 1.45, 0);
    part(g, 'pf_1', gPuff(1.45, 0), spec.c1, 0, 3.6, 0, 0, 0.2, 0, 1.08, 0.85, 1.08);
    part(g, 'pf_2', gPuff(1.08, 0), spec.c2, -0.95, 3.35, 0.3, 0, 0.9, 0, 1.0, 0.85, 1.0);
    part(g, 'pf_2', gPuff(1.08, 0), spec.c2, 0.92, 3.45, -0.25, 0, 1.6, 0, 1.0, 0.82, 1.0);
    part(g, 'pf_3', gPuff(0.95, 0), spec.c1, 0.15, 3.35, 0.88, 0, 2.1, 0, 1.0, 0.8, 0.95);
    part(g, 'pf_3', gPuff(0.95, 0), spec.accent, -0.15, 4.35, -0.05, 0, 0.6, 0, 1.05, 0.72, 0.95);
  } else if (s === 'cascade') {
    part(g, 'tk_c', gTrunk(0.22, 0.36, 2.6, 6), spec.trunk, 0, 1.3, 0);
    part(g, 'pf_1', gPuff(1.4, 0), spec.c1, 0, 3.35, 0, 0, 0.3, 0, 1.1, 0.92, 1.1);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + 0.4;
      part(g, 'cas_l', gPuff(0.88, 0), i % 2 ? spec.c2 : spec.c1,
        Math.cos(a) * 1.05, 2.85, Math.sin(a) * 1.05, 0, a, 0, 0.85, 1.15, 0.85);
    }
    part(g, 'pf_top', gPuff(0.9, 0), spec.accent, 0, 4.15, 0, 0, 0.7, 0, 1.0, 0.7, 1.0);
  } else if (s === 'fork') {
    part(g, 'tk_f', gTrunk(0.22, 0.35, 2.0, 6), spec.trunk, 0, 1.0, 0);
    part(g, 'br_f', gTrunk(0.12, 0.19, 1.7, 5), spec.trunk, -0.52, 2.25, 0.1, 0, 0, 0.52);
    part(g, 'br_f', gTrunk(0.12, 0.19, 1.7, 5), spec.trunk, 0.52, 2.25, -0.1, 0, 0, -0.52);
    part(g, 'pf_f1', gPuff(1.05, 0), spec.c1, -0.92, 3.1, 0.15, 0, 0.4, 0, 1.08, 0.75, 1.0);
    part(g, 'pf_f1', gPuff(1.05, 0), spec.c2, 0.92, 3.15, -0.15, 0, 1.2, 0, 1.08, 0.75, 1.0);
    part(g, 'pf_f2', gPuff(1.1, 0), spec.c1, 0, 3.65, 0, 0, 0.9, 0, 1.1, 0.75, 1.0);
    addBlossoms(g, 0, 3.7, 0, 1.1, spec.accent, 5);
  } else if (s === 'oak') {
    part(g, 'tk_o', gTrunk(0.32, 0.48, 2.8, 6), spec.trunk, 0, 1.4, 0);
    part(g, 'oak_1', gPuff(1.7, 0), spec.c1, 0, 3.7, 0, 0, 0.1, 0, 1.25, 0.78, 1.15);
    part(g, 'oak_2', gPuff(1.25, 0), spec.c2, -1.2, 3.45, 0.35, 0, 0.6, 0, 1.05, 0.72, 1.0);
    part(g, 'oak_2', gPuff(1.25, 0), spec.c1, 1.2, 3.5, -0.3, 0, 1.5, 0, 1.05, 0.72, 1.0);
    part(g, 'oak_3', gPuff(1.1, 0), spec.c2, 0.05, 4.45, 0.1, 0, 0.8, 0, 1.15, 0.68, 1.05);
    part(g, 'oak_hl', gPuff(0.8, 0), spec.accent, -0.45, 4.65, -0.25, 0, 0.3, 0, 1.0, 0.65, 1.0);
  } else if (s === 'banyan') {
    part(g, 'tk_b', gTrunk(0.42, 0.62, 2.9, 6), spec.trunk, 0, 1.45, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + 0.5;
      part(g, 'root_b', gTrunk(0.08, 0.11, 3.0, 5), spec.trunk, Math.cos(a) * 1.45, 1.5, Math.sin(a) * 1.45);
    }
    part(g, 'ban_1', gPuff(1.85, 0), spec.c1, 0, 3.65, 0, 0, 0.2, 0, 1.38, 0.62, 1.28);
    part(g, 'ban_2', gPuff(1.3, 0), spec.c2, -1.35, 3.4, 0.4, 0, 0.9, 0, 1.1, 0.62, 1.05);
    part(g, 'ban_2', gPuff(1.3, 0), spec.c2, 1.35, 3.45, -0.4, 0, 1.7, 0, 1.1, 0.62, 1.05);
    part(g, 'ban_3', gPuff(1.1, 0), spec.accent, 0, 4.35, 0, 0, 0.4, 0, 1.25, 0.58, 1.1);
  } else if (s === 'cluster') {
    part(g, 'tk_sg', gTrunk(0.18, 0.28, 1.6, 5), spec.trunk, 0, 0.8, 0, 0.12, 0, -0.15);
    part(g, 'sg_1', gPuff(1.05, 0), spec.c1, -0.55, 1.95, 0.2, 0, 0.4, 0, 1.1, 0.78, 1.0);
    part(g, 'sg_1', gPuff(1.05, 0), spec.c2, 0.65, 2.05, -0.25, 0, 1.1, 0, 1.05, 0.78, 1.0);
    part(g, 'sg_2', gPuff(0.9, 0), spec.c1, 0.05, 2.55, 0.35, 0, 0.7, 0, 1.05, 0.72, 1.0);
    addBlossoms(g, 0, 2.1, 0, 0.95, spec.accent, 3);
  } else if (s === 'fruit') {
    part(g, 'tk_fr', gTrunk(0.28, 0.42, 2.7, 6), spec.trunk, 0, 1.35, 0);
    part(g, 'fr_1', gPuff(1.55, 0), spec.c1, 0, 3.6, 0, 0, 0.3, 0, 1.12, 0.92, 1.12);
    part(g, 'fr_2', gPuff(1.1, 0), spec.c2, 0.85, 3.45, 0.45, 0, 1.0, 0, 1.0, 0.85, 1.0);
    part(g, 'fr_2', gPuff(1.05, 0), spec.c2, -0.82, 3.75, -0.3, 0, 1.8, 0, 1.0, 0.82, 1.0);
    addBlossoms(g, 0, 3.3, 0, 1.45, spec.accent, 5);
  } else if (s === 'tier') {
    part(g, 'tk_tr', gTrunk(0.24, 0.38, 2.9, 6), spec.trunk, 0, 1.45, 0);
    part(g, 'tr_1', gPuff(1.5, 0), spec.c1, 0, 3.2, 0, 0, 0.2, 0, 1.2, 0.65, 1.15);
    part(g, 'tr_2', gPuff(1.22, 0), spec.c2, 0.1, 3.95, -0.05, 0, 1.1, 0, 1.12, 0.65, 1.1);
    part(g, 'tr_3', gPuff(0.88, 0), spec.accent, -0.05, 4.6, 0.05, 0, 0.5, 0, 1.0, 0.68, 1.0);
  } else if (s === 'pine') {
    part(g, 'tk_pn', gTrunk(0.20, 0.34, 3.0, 6), spec.trunk, 0, 1.5, 0);
    part(g, 'pn_1', gCone(1.85, 1.7, 7), spec.c1, 0, 2.95, 0);
    part(g, 'pn_2', gCone(1.48, 1.65, 7), spec.c2, 0, 3.95, 0, 0, 0.45, 0);
    part(g, 'pn_3', gCone(1.08, 1.55, 7), spec.c1, 0, 4.85, 0, 0, 0.9, 0);
    part(g, 'pn_4', gCone(0.66, 1.35, 6), spec.accent, 0, 5.65, 0, 0, 0.2, 0);
  } else if (s === 'cypress') {
    part(g, 'tk_cy', gTrunk(0.18, 0.28, 1.8, 5), spec.trunk, 0, 0.9, 0);
    part(g, 'cy_1', gCone(0.95, 2.8, 7), spec.c1, 0, 2.7, 0);
    part(g, 'cy_2', gCone(0.76, 2.7, 7), spec.c2, 0, 4.15, 0, 0, 0.5, 0);
    part(g, 'cy_3', gCone(0.46, 2.0, 6), spec.accent, 0, 5.3, 0, 0, 0.9, 0);
  } else if (s === 'willow') {
    part(g, 'tk_wl', gTrunk(0.28, 0.44, 2.8, 6), spec.trunk, 0, 1.4, 0);
    part(g, 'wl_top', gPuff(1.55, 0), spec.c1, 0, 3.7, 0, 0, 0.3, 0, 1.22, 0.72, 1.22);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2;
      part(g, 'wl_dr', gTrunk(0.32, 0.22, 2.0, 5), i % 2 ? spec.c2 : spec.accent,
        Math.cos(a) * 1.28, 2.45, Math.sin(a) * 1.28);
    }
  } else if (s === 'mangrove') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * PI * 2;
      part(g, 'mg_rt', gTrunk(0.08, 0.12, 1.9, 5), spec.trunk,
        Math.cos(a) * 0.55, 0.78, Math.sin(a) * 0.55,
        Math.cos(a) * -0.42, 0, Math.sin(a) * 0.42);
    }
    part(g, 'mg_1', gPuff(1.3, 0), spec.c1, 0, 2.25, 0, 0, 0.2, 0, 1.25, 0.72, 1.15);
    part(g, 'mg_2', gPuff(0.92, 0), spec.c2, 0.7, 2.35, -0.25, 0, 1.0, 0, 1.0, 0.7, 1.0);
    part(g, 'mg_3', gPuff(0.85, 0), spec.accent, -0.55, 2.75, 0.25, 0, 0.5, 0, 1.0, 0.65, 1.0);
  } else if (s === 'banana') {
    part(g, 'tk_bn', gTrunk(0.14, 0.22, 1.7, 5), spec.trunk, 0, 0.85, 0);
    part(g, 'tk_bn2', gTrunk(0.10, 0.16, 1.2, 5), spec.trunk, 0.36, 0.6, 0.18, 0.12, 0, -0.18);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2;
      part(g, 'bn_lf', gBananaLeaf(), i % 2 ? spec.c2 : spec.c1, 0, 1.65, 0, -0.22 - (i % 2) * 0.14, a, 0);
    }
    part(g, 'bn_fr', gCone(0.16, 0.48, 5), spec.accent, 0.2, 1.35, 0.2, PI, 0, 0, 1, 1, 1, false);
  }

  scene.add(g);
  if (registerOcc) {
    const meshes = [];
    g.traverse(o => { if (o.isMesh) meshes.push(o); });
    Occlusion.register(meshes, x, z, spec.r * scale, spec.h * scale);
  }
  return g;
}
