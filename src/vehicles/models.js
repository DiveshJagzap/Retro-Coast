import * as THREE from 'three';
import { VT } from '../config/vehicles.js';
import { KEY_LENTO } from '../data/key-lento/index.js';
import { PI } from '../core/util.js';
import { scene } from '../engine/renderer.js';
import { TM } from '../engine/textures.js';
import { addHull } from '../world/outline.js';
import { sign } from '../world/helpers.js';
import { getNightMats, registerBeamMesh } from '../world/nightLights.js';
import { Traffic } from './traffic.js';
import { Veh } from './vehicles.js';

// Revamp C: Beveled ExtrudeGeometry side-profile vehicles, class-specific wheels,
// cached geometries/materials, and shared inverted-hull #1b1024 silhouettes (zero wireframe clutter).
const BEAM_GEO = new THREE.PlaneGeometry(6.6, 2.5).rotateX(-PI / 2);
const BRAKE_GLOW_GEO = new THREE.PlaneGeometry(1.7, 1.0).rotateX(-PI / 2);

const _G = {};
const _WG = {};
function getGeo(key, maker) {
  if (!_G[key]) _G[key] = maker();
  return _G[key];
}

// Centered beveled ExtrudeGeometry helper (+x = front, +y = up, z centered at 0).
function extrudeProfile(key, pts, depth, bevel = 0.08) {
  return getGeo(key, () => {
    const sh = new THREE.Shape();
    sh.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.08, depth - bevel * 2),
      bevelEnabled: bevel > 0,
      bevelThickness: bevel,
      bevelSize: bevel * 0.72,
      bevelSegments: 1,
      curveSegments: 2
    });
    g.translate(0, 0, -Math.max(0.08, depth - bevel * 2) / 2);
    g.computeVertexNormals();
    return g;
  });
}

// Cached unit box / cone / sphere helpers (shared across all 43 classes)
const UB = new THREE.BoxGeometry(1, 1, 1);
export const WG = new THREE.CylinderGeometry(0.42, 0.42, 0.34, 12).rotateX(PI / 2);
export const HB = new THREE.CylinderGeometry(0.24, 0.24, 0.36, 8).rotateX(PI / 2);
export const CONE = new THREE.ConeGeometry(0.5, 1.1, 8);
export const SC = new THREE.SphereGeometry(0.46, 8, 6);

const TIRE = TM.m('plain', 0x1b1024);
const HUB  = TM.m('plain', 0xcfd6e2);
const WELL = new THREE.MeshBasicMaterial({ color: 0x120a1a });
const DARK_GLASS = TM.m('plain', 0x3b6f8c);
const GLOSS_GLASS = TM.m('plain', 0x7fd4e8);
const CHROME = TM.m('plain', 0xa6aebd);
const DARK = TM.m('plain', 0x1b1024);
const CREAM = TM.m('plain', 0xe8dfd0);

function getWheelGeo(r, w) {
  const k = `${r.toFixed(2)}_${w.toFixed(2)}`;
  if (!_WG[k]) {
    _WG[k] = {
      tire: new THREE.CylinderGeometry(r, r, w, 12).rotateX(PI / 2),
      hub:  new THREE.CylinderGeometry(r * 0.56, r * 0.56, w + 0.04, 8).rotateX(PI / 2),
      cap:  new THREE.CylinderGeometry(r * 0.24, r * 0.24, w + 0.07, 6).rotateX(PI / 2)
    };
  }
  return _WG[k];
}

function getWheelSpec(s) {
  const st = s.style;
  if (st === 'monstercar') return { r: 0.88, w: 0.68, y: 0.88, rise: 0.58 };
  if (st === 'firetruck' || st === 'garbage' || st === 'dumptruck' || st === 'schoolbus' || st === 'flatbed') {
    return { r: 0.56, w: 0.44, y: 0.56, rise: 0.14 };
  }
  if (st === 'ambulance' || st === 'swat' || st === 'towtruck' || st === 'suv' || st === 'pickup' || st === 'van' || st === 'panelvan' || st === 'minivan' || st === 'frosty') {
    return { r: 0.48, w: 0.38, y: 0.48, rise: 0.06 };
  }
  if (st === 'buggy') return { r: 0.46, w: 0.40, y: 0.46, rise: 0.08 };
  if (st === 'compact' || st === 'golfcart') return { r: 0.33, w: 0.26, y: 0.33, rise: -0.06 };
  if (st === 'scooter') return { r: 0.27, w: 0.17, y: 0.27, rise: 0 };
  if (st === 'sportbike' || st === 'cruiser' || st === 'dirtbike') return { r: 0.36, w: 0.22, y: 0.36, rise: 0 };
  if (st === 'super' || st === 'muscle' || st === 'driftcar' || st === 'rally') {
    return { r: 0.43, w: 0.40, y: 0.43, rise: 0 };
  }
  return { r: 0.42, w: 0.34, y: 0.42, rise: 0 };
}

function addWheel(g, x, y, z, r = 0.42, w = 0.34, hull = true) {
  const wg = getWheelGeo(r, w);
  const m = new THREE.Mesh(wg.tire, TIRE);
  m.position.set(x, y, z);
  m.castShadow = true;
  if (hull) addHull(m, [1.06, 1.06, 1.08]);
  const hb = new THREE.Mesh(wg.hub, HUB);
  hb.position.set(x, y, z + (z >= 0 ? 0.02 : -0.02));
  hb.castShadow = false;
  const cp = new THREE.Mesh(wg.cap, DARK);
  cp.position.set(x, y, z + (z >= 0 ? 0.03 : -0.03));
  cp.castShadow = false;
  g.add(m, hb, cp);
}

// Fast helper for secondary detail slabs using shared UB (no per-call BoxGeometry allocation!)
function slab(g, w, h, d, colOrMat, px, py, pz, hull = 0, cast = false) {
  const mat = typeof colOrMat === 'number' ? TM.m('plain', colOrMat) : colOrMat;
  const m = new THREE.Mesh(UB, mat);
  m.scale.set(w, h, d);
  m.position.set(px, py + h / 2, pz);
  m.castShadow = cast;
  m.receiveShadow = false;
  if (hull) {
    const t = typeof hull === 'number' ? hull : 0.03;
    addHull(m, [1 + (t * 2) / Math.max(0.08, w), 1 + (t * 2) / Math.max(0.08, h), 1 + (t * 2) / Math.max(0.08, d)]);
  }
  g.add(m);
  return m;
}

// Build crisp side-profile points for the lower sculpted body & cabin greenhouse
function carProfilePoints(s, y0) {
  const L = s.L, hl = L / 2;
  const bh = s.bh || 0.78;
  const st = s.style;
  if (st === 'super' || st === 'driftcar') {
    return [
      [-hl + 0.08, y0], [hl - 0.16, y0], [hl, y0 + bh * 0.42],
      [hl - 0.25, y0 + bh * 0.85], [hl * 0.25, y0 + bh],
      [-hl * 0.35, y0 + bh * 1.05], [-hl, y0 + bh * 0.94], [-hl, y0 + 0.12]
    ];
  }
  if (st === 'muscle' || st === 'coupe' || st === 'rally' || st === 'lowrider' || st === 'classic') {
    return [
      [-hl + 0.06, y0], [hl - 0.08, y0], [hl, y0 + bh * 0.56],
      [hl - 0.16, y0 + bh * 0.92], [hl * 0.32, y0 + bh],
      [-hl * 0.55, y0 + bh], [-hl, y0 + bh * 0.90], [-hl, y0 + 0.10]
    ];
  }
  if (st === 'pickup' || st === 'towtruck' || st === 'flatbed' || st === 'dumptruck' || st === 'garbage' || st === 'monstercar') {
    return [
      [-hl + 0.05, y0], [hl - 0.06, y0], [hl, y0 + bh * 0.62],
      [hl - 0.14, y0 + bh], [-hl, y0 + bh], [-hl, y0 + 0.08]
    ];
  }
  return [
    [-hl + 0.06, y0], [hl - 0.08, y0], [hl, y0 + bh * 0.58],
    [hl - 0.15, y0 + bh * 0.96], [hl * 0.35, y0 + bh],
    [-hl * 0.72, y0 + bh], [-hl, y0 + bh * 0.90], [-hl, y0 + 0.08]
  ];
}

function cabinProfilePoints(s, yTop) {
  const ch = s.ch || 0.72;
  const cx = s.cx || -0.2;
  const cl = s.cl || 2.3;
  const x0 = cx - cl / 2, x1 = cx + cl / 2;
  const st = s.style;
  if (st === 'super' || st === 'coupe' || st === 'driftcar') {
    return [
      [x0 - 0.35, yTop], [x1 + 0.42, yTop],
      [x1 - 0.25, yTop + ch * 0.96], [x0 + 0.28, yTop + ch]
    ];
  }
  if (st === 'hatch' || st === 'wagon' || st === 'suv' || st === 'minivan' || st === 'compact' || st === 'rally') {
    return [
      [x0 - 0.12, yTop], [x1 + 0.28, yTop],
      [x1 - 0.24, yTop + ch], [x0 + 0.06, yTop + ch]
    ];
  }
  if (st === 'van' || st === 'panelvan' || st === 'frosty' || st === 'ambulance' || st === 'swat' || st === 'schoolbus') {
    return [
      [x0, yTop], [x1 + 0.24, yTop],
      [x1 - 0.14, yTop + ch], [x0 + 0.02, yTop + ch]
    ];
  }
  return [
    [x0 - 0.28, yTop], [x1 + 0.34, yTop],
    [x1 - 0.24, yTop + ch], [x0 + 0.20, yTop + ch]
  ];
}

// Sculpted multi-part retro low-poly 3D vehicle builder (43 classes).
export function veh(t, x, z, h, col) {
  const s = VT[t] || VT.sedan;
  const g = new THREE.Group();
  const b = !!s.boat;
  const st = s.style;
  const bh = s.bh || 0.78;
  const c = col !== undefined ? col : s.col;
  const bodyMat = TM.m('plain', c);
  const ws = getWheelSpec(s);
  const y0 = b ? 0.05 : (0.36 + ws.rise);
  const L = s.L, W = s.W;

  g.position.set(x, b ? -0.25 : 0, z);
  g.rotation.y = h - PI / 2;
  scene.add(g);

  if (b) {
    // --- BOATS (Extruded tapered hulls + cabins + outboard motors) ---
    const hullPts = [
      [-L / 2, y0 + 0.10], [L * 0.20, y0], [L * 0.50, y0 + bh * 0.58],
      [L * 0.48, y0 + bh], [-L / 2, y0 + bh * 0.96]
    ];
    const hCol = st === 'yacht' ? 0xf4efe6 : c;
    const hGeo = extrudeProfile(`bhull_${st}_${L}_${bh}_${W}`, hullPts, W, 0.09);
    const hullM = new THREE.Mesh(hGeo, TM.m('plain', hCol));
    hullM.castShadow = true;
    addHull(hullM, [1.03, 1.07, 1.04]);
    g.add(hullM);

    if (st === 'jetski') {
      slab(g, L * 0.74, 0.12, W * 0.90, 0x1fb5a8, -L * 0.02, y0 + bh * 0.86, 0);
      slab(g, 1.15, 0.28, 0.52, DARK, -0.35, y0 + bh * 0.95, 0, 0.025);
      slab(g, 0.18, 0.42, 0.76, 0x2a2836, 0.50, y0 + bh * 0.92, 0, 0.025);
    } else if (st === 'speedboat') {
      slab(g, L * 0.78, 0.14, W + 0.06, 0xf4efe6, -L * 0.08, y0 + bh * 0.65, 0);
      const wg = extrudeProfile(`bws_${st}`, [[-0.2, 0], [0.45, 0], [0.0, 0.52], [-0.2, 0.52]], W * 0.76, 0.03);
      const wsm = new THREE.Mesh(wg, GLOSS_GLASS);
      wsm.position.set(0.45, y0 + bh * 0.95, 0);
      addHull(wsm, 1.06);
      g.add(wsm);
      slab(g, 1.2, 0.30, W * 0.70, CREAM, -0.95, y0 + bh * 0.92, 0, 0.025);
      [-0.38, 0.38].forEach(oz => slab(g, 0.48, 0.78, 0.32, 0x2a2736, -L / 2 - 0.16, y0 + 0.08, oz, 0.025));
    } else if (st === 'yacht') {
      slab(g, L * 0.88, 0.18, W + 0.08, 0x1d3557, -L * 0.04, y0 + bh * 0.50, 0);
      const cabG = extrudeProfile('byacht_cab', [[-2.4, 0], [2.1, 0], [1.45, 1.02], [-2.25, 1.02]], W * 0.82, 0.08);
      const cabM = new THREE.Mesh(cabG, CREAM);
      cabM.position.set(-0.25, y0 + bh * 0.95, 0);
      cabM.castShadow = true;
      addHull(cabM, 1.03);
      g.add(cabM);
      slab(g, 3.8, 0.36, W * 0.86, DARK_GLASS, -0.15, y0 + bh + 0.36, 0);
      const topG = extrudeProfile('byacht_top', [[-1.6, 0], [1.05, 0], [0.6, 0.62], [-1.5, 0.62]], W * 0.60, 0.06);
      const topM = new THREE.Mesh(topG, CREAM);
      topM.position.set(-0.65, y0 + bh + 1.0, 0);
      addHull(topM, 1.04);
      g.add(topM);
    } else if (st === 'fishingboat') {
      slab(g, L * 0.88, 0.16, W + 0.06, 0xf4efe6, -L * 0.04, y0 + bh * 0.56, 0);
      const cb = slab(g, 2.05, 1.40, W * 0.66, CREAM, 0.92, y0 + bh * 0.92, 0, 0.04, true);
      cb.castShadow = true;
      slab(g, 2.12, 0.48, W * 0.70, DARK_GLASS, 0.92, y0 + bh + 0.68, 0);
      slab(g, 0.16, 2.45, 0.16, CHROME, -1.65, y0 + bh * 0.92, 0, 0.02);
      slab(g, 2.1, 0.12, 0.12, CHROME, -1.65, y0 + bh + 1.82, 0);
    } else if (st === 'inflatable') {
      [-1, 1].forEach(k => {
        const tg = getGeo('inf_t', () => new THREE.CylinderGeometry(0.24, 0.24, L * 0.84, 8).rotateZ(PI / 2));
        const tm = new THREE.Mesh(tg, bodyMat);
        tm.position.set(-0.05, y0 + 0.28, k * W * 0.42);
        addHull(tm, [1.02, 1.12, 1.12]);
        g.add(tm);
      });
      slab(g, 0.52, 0.74, 0.36, 0x2a2736, -L / 2 - 0.10, y0 + 0.08, 0, 0.025);
    } else {
      slab(g, L * 0.86, 0.16, W + 0.06, 0xd62828, -L * 0.03, y0 + bh * 0.58, 0);
      slab(g, L * 0.62, 0.18, W * 0.74, 0xc9b99a, -L * 0.16, y0 + bh * 0.82, 0);
      const wg = extrudeProfile('bstd_ws', [[-0.15, 0], [0.42, 0], [0.05, 0.68], [-0.15, 0.68]], W * 0.74, 0.03);
      const wsm = new THREE.Mesh(wg, GLOSS_GLASS);
      wsm.position.set(0.55, y0 + bh * 0.94, 0);
      addHull(wsm, 1.06);
      g.add(wsm);
      slab(g, 0.82, 0.52, 0.92, 0x353242, -0.1, y0 + bh * 0.92, 0, 0.03);
      slab(g, 0.75, 0.32, W * 0.70, CREAM, -1.65, y0 + bh * 0.92, 0, 0.025);
      slab(g, 0.52, 0.90, 0.40, 0x2a2736, -L / 2 - 0.14, y0, 0, 0.025);
    }
  } else if (s.bike) {
    // --- BIKES & SCOOTER (Slim tires + extruded sculpted tank/fairing) ---
    addWheel(g, L * 0.36, ws.y, 0, ws.r, ws.w, true);
    addWheel(g, -L * 0.36, ws.y, 0, ws.r, ws.w, true);
    const bkPts = st === 'scooter'
      ? [[-L * 0.42, 0.34], [L * 0.22, 0.30], [L * 0.30, 0.96], [L * 0.12, 0.96], [L * 0.05, 0.48], [-L * 0.12, 0.74], [-L * 0.44, 0.74]]
      : [[-L * 0.44, 0.52], [-L * 0.08, 0.44], [L * 0.24, 0.52], [L * 0.30, 0.98], [L * 0.04, 1.08], [-L * 0.18, 0.82], [-L * 0.44, 0.86]];
    const bkGeo = extrudeProfile(`bike_${st}`, bkPts, W * 0.52, 0.06);
    const bkM = new THREE.Mesh(bkGeo, bodyMat);
    bkM.castShadow = true;
    addHull(bkM, [1.05, 1.06, 1.12]);
    g.add(bkM);
    slab(g, L * 0.36, 0.14, W * 0.48, DARK, -0.22, 0.76, 0);
    slab(g, 0.10, 0.46, 0.78, CHROME, L * 0.24, 0.84, 0, 0.02);
    slab(g, 0.14, 0.18, 0.20, 0xfff0a3, L * 0.34, 0.90, 0);
    if (st === 'scooter') slab(g, 0.42, 0.38, 0.42, CREAM, -L * 0.44, 0.86, 0, 0.03);
  } else if (s.heli) {
    // --- SKY CHOPPER (Sculpted teardrop extruded cabin + skids + rotor cross) ---
    [-0.88, 0.88].forEach(k => {
      slab(g, 3.3, 0.12, 0.16, DARK, 0.2, 0.06, k, 0.02);
      slab(g, 0.14, 0.56, 0.14, CHROME, -0.6, 0.16, k * 0.72);
      slab(g, 0.14, 0.56, 0.14, CHROME, 0.88, 0.16, k * 0.72);
    });
    const cabPts = [[-1.35, 0.68], [1.45, 0.68], [2.15, 1.08], [1.65, 1.88], [0.45, 2.24], [-1.15, 2.15], [-1.45, 1.48]];
    const cabG = extrudeProfile('heli_cab', cabPts, 1.78, 0.16);
    const cabM = new THREE.Mesh(cabG, bodyMat);
    cabM.castShadow = true;
    addHull(cabM, 1.04);
    g.add(cabM);
    const glassPts = [[0.85, 1.02], [2.08, 1.08], [1.62, 1.82], [0.85, 1.85]];
    const glG = extrudeProfile('heli_gl', glassPts, 1.62, 0.06);
    const glM = new THREE.Mesh(glG, GLOSS_GLASS);
    g.add(glM);
    slab(g, 3.05, 0.16, 1.82, 0xf9c74f, 0.20, 1.24, 0);
    slab(g, 3.55, 0.36, 0.32, c, -2.55, 1.32, 0, 0.03, true);
    const finG = extrudeProfile('heli_fin', [[-0.35, 0], [0.35, 0], [0.08, 1.15], [-0.45, 1.05]], 0.14, 0.03);
    const finM = new THREE.Mesh(finG, TM.m('plain', 0xf9c74f));
    finM.position.set(-4.12, 1.05, 0);
    addHull(finM, [1.06, 1.05, 1.25]);
    g.add(finM);
    slab(g, 0.22, 0.45, 0.22, DARK, 0.2, 2.22, 0);
    slab(g, 7.2, 0.07, 0.26, DARK, 0.2, 2.66, 0);
    slab(g, 0.26, 0.07, 7.2, DARK, 0.2, 2.66, 0);
    slab(g, 0.10, 1.2, 0.12, DARK, -4.18, 1.25, 0.22);
  } else {
    // --- ALL 4-WHEEL VEHICLES (Beveled ExtrudeGeometry body + cabin + class-sized wheels) ---
    const bPts = carProfilePoints(s, y0);
    const bGeo = extrudeProfile(`body_${st}_${L}_${W}_${bh}`, bPts, W, 0.09);
    const bodyMesh = new THREE.Mesh(bGeo, bodyMat);
    bodyMesh.castShadow = true;
    addHull(bodyMesh, [1.028, 1.045, 1.032]);
    g.add(bodyMesh);

    // Lower dark rocker skirt
    slab(g, L * 0.96, 0.14, W + 0.04, DARK, 0, y0 - 0.02, 0);

    // Sculpted chrome / dark push bumpers
    const bmpMat = s.pol || st === 'swat' ? DARK : CHROME;
    slab(g, 0.28, 0.26, W + 0.10, bmpMat, L / 2 + 0.05, y0 - 0.01, 0, 0.025);
    slab(g, 0.24, 0.24, W + 0.08, bmpMat, -L / 2 - 0.04, y0 - 0.01, 0, 0.025);

    // Grille + license plate
    slab(g, 0.08, bh * 0.42, W * 0.54, DARK, L / 2 + 0.06, y0 + bh * 0.30, 0);
    slab(g, 0.09, 0.06, W * 0.46, CHROME, L / 2 + 0.07, y0 + bh * 0.46, 0);
    slab(g, 0.06, 0.20, 0.66, CREAM, -L / 2 - 0.06, y0 + bh * 0.32, 0);

    // Headlights, beam cones, taillights, brake glow & side mirrors
    const nightMats = getNightMats();
    const tailMeshes = [];
    const brakeMeshes = [];
    [-1, 1].forEach(k => {
      slab(g, 0.12, 0.20, 0.42, nightMats.headlight, L / 2 + 0.05, y0 + bh * 0.56, k * W * 0.34);
      const tail = slab(g, 0.12, 0.20, 0.42, nightMats.taillight, -L / 2 - 0.05, y0 + bh * 0.56, k * W * 0.34);
      tailMeshes.push(tail);
      const beam = new THREE.Mesh(BEAM_GEO, nightMats.beam);
      beam.position.set(L / 2 + 3.25, 0.145, k * W * 0.34);
      beam.visible = false;
      g.add(beam);
      registerBeamMesh(beam);
      const bGlow = new THREE.Mesh(BRAKE_GLOW_GEO, nightMats.brakeGlow);
      bGlow.position.set(-L / 2 - 0.72, 0.145, k * W * 0.34);
      bGlow.visible = false;
      g.add(bGlow);
      brakeMeshes.push(bGlow);
      if (!s.van && st !== 'garbage') {
        slab(g, 0.22, 0.12, 0.18, bodyMat, s.cx + s.cl / 2 - 0.12, y0 + bh + 0.08, k * (W / 2 + 0.10), 0.02);
      }
    });
    g.userData.tailMeshes = tailMeshes;
    g.userData.brakeMeshes = brakeMeshes;

    // Class-sized wheels + dark wheel wells
    const wx = L * 0.31;
    const wz = W / 2 - ws.w * 0.12;
    [-1, 1].forEach(f => {
      const wr = (f < 0 && (st === 'super' || st === 'muscle' || st === 'driftcar')) ? ws.r * 1.06 : ws.r;
      [-1, 1].forEach(k => {
        const well = new THREE.Mesh(UB, WELL);
        well.scale.set(wr * 2.25, wr * 1.05, 0.16);
        well.position.set(f * wx, ws.y + wr * 0.22, k * (W / 2 - 0.04));
        well.castShadow = false;
        g.add(well);
        addWheel(g, f * wx, f < 0 ? wr : ws.y, k * wz, wr, ws.w, true);
      });
    });

    // Upper extruded cabin greenhouse (skip open-top styles)
    const cabY = y0 + bh - 0.04;
    if (st === 'convertible') {
      const wg = extrudeProfile('conv_ws', [[-0.08, 0], [0.42, 0], [-0.08, 0.62]], W * 0.86, 0.03);
      const wsm = new THREE.Mesh(wg, GLOSS_GLASS);
      wsm.position.set(s.cx + s.cl * 0.36, cabY, 0);
      addHull(wsm, 1.05);
      g.add(wsm);
      slab(g, 1.8, 0.18, W * 0.82, 0x262030, s.cx - 0.1, cabY - 0.04, 0);
      slab(g, 0.52, 0.44, W * 0.76, CREAM, s.cx - 0.55, cabY, 0, 0.025);
      slab(g, 0.34, 0.38, W * 0.76, CREAM, s.cx + 0.3, cabY, 0, 0.025);
      slab(g, 0.14, 0.32, W * 0.76, CHROME, s.cx - 0.95, cabY + 0.1, 0);
    } else if (st === 'buggy') {
      slab(g, 1.45, 0.32, W * 0.74, 0x25202e, -0.1, cabY - 0.04, 0);
      slab(g, 0.42, 0.48, W * 0.70, 0xd64045, -0.55, cabY, 0, 0.025);
      slab(g, 0.72, 0.46, 0.92, CHROME, -L / 2 + 0.35, cabY, 0, 0.025);
      [-1, 1].forEach(k => {
        slab(g, 0.12, 0.92, 0.12, DARK, 0.65, cabY, k * W * 0.38);
        slab(g, 0.12, 1.02, 0.12, DARK, -0.80, cabY, k * W * 0.38);
        slab(g, 1.58, 0.12, 0.12, DARK, -0.07, cabY + 0.90, k * W * 0.38);
      });
      slab(g, 0.12, 0.12, W * 0.8, DARK, -0.80, cabY + 0.92, 0);
      slab(g, 0.12, 0.12, W * 0.8, DARK, 0.65, cabY + 0.86, 0);
    } else if (st === 'frosty') {
      const cPts = cabinProfilePoints(s, cabY);
      const cm = new THREE.Mesh(extrudeProfile(`cab_${st}`, cPts, W * 0.94, 0.08), CREAM);
      cm.castShadow = true; addHull(cm, [1.03, 1.05, 1.035]); g.add(cm);
      slab(g, s.cl + 0.04, 0.16, W * 0.98, 0xff8fb1, s.cx, cabY + s.ch * 0.18, 0);
      slab(g, 0.16, s.ch * 0.56, W * 0.84, DARK_GLASS, s.cx + s.cl / 2 + 0.05, cabY + 0.32, 0);
      const cn = new THREE.Mesh(CONE, TM.m('plain', 0xf9d29a));
      const sc = new THREE.Mesh(SC, TM.m('plain', 0xff8fb1));
      cn.rotation.z = PI;
      cn.position.set(s.cx + 0.7, cabY + s.ch + 0.78, 0);
      sc.position.set(s.cx + 0.7, cabY + s.ch + 1.48, 0);
      addHull(cn, 1.08); addHull(sc, 1.08);
      g.add(cn, sc);
      [[1, 0], [-1, PI]].forEach(q => {
        g.add(sign('ICE CREAM', '#d62828', '#f4efe6', 2.4, 0.65, s.cx - 0.35, cabY + s.ch * 0.66, q[0] * (W / 2 + 0.03), q[1]));
      });
    } else if (st === 'ambulance') {
      const cm = new THREE.Mesh(extrudeProfile(`cab_${st}`, cabinProfilePoints(s, cabY), W * 0.94, 0.08), CREAM);
      cm.castShadow = true; addHull(cm, [1.03, 1.045, 1.03]); g.add(cm);
      slab(g, s.cl + 0.04, 0.22, W * 0.98, 0xd62828, s.cx, cabY + 0.16, 0);
      slab(g, 0.18, s.ch * 0.50, W * 0.84, DARK_GLASS, s.cx + s.cl / 2 + 0.04, cabY + 0.28, 0);
      [-1, 1].forEach(k => {
        slab(g, 0.55, 0.18, 0.06, 0xd62828, s.cx - 0.5, cabY + 0.82, k * (W / 2 + 0.02));
        slab(g, 0.18, 0.55, 0.06, 0xd62828, s.cx - 0.5, cabY + 0.64, k * (W / 2 + 0.02));
      });
      slab(g, 0.34, 0.20, 0.72, 0xd62828, s.cx + 1.25, cabY + s.ch + 0.06, 0.40);
      slab(g, 0.34, 0.20, 0.72, 0x2a6fdb, s.cx + 1.25, cabY + s.ch + 0.06, -0.40);
    } else if (st === 'firetruck') {
      const cm = new THREE.Mesh(extrudeProfile(`cab_${st}`, cabinProfilePoints(s, cabY), W * 0.94, 0.08), TM.m('plain', 0xd62828));
      cm.castShadow = true; addHull(cm, [1.03, 1.05, 1.03]); g.add(cm);
      slab(g, 0.18, s.ch * 0.52, W * 0.84, DARK_GLASS, s.cx + s.cl / 2 + 0.04, cabY + 0.28, 0);
      slab(g, 4.8, 1.52, W * 0.96, 0xb81d1d, -1.0, cabY - 0.02, 0, 0.035, true);
      slab(g, 4.84, 0.18, W * 1.00, CREAM, -1.0, cabY + 0.56, 0);
      slab(g, 4.4, 0.14, 0.70, CHROME, -0.95, cabY + 1.50, 0);
      slab(g, 0.36, 0.20, 0.95, 0xff4d4d, s.cx + 0.2, cabY + s.ch + 0.06, 0);
    } else if (st === 'swat') {
      const cm = new THREE.Mesh(extrudeProfile(`cab_${st}`, cabinProfilePoints(s, cabY), W * 0.96, 0.08), TM.m('plain', 0x2b3240));
      cm.castShadow = true; addHull(cm, [1.03, 1.05, 1.03]); g.add(cm);
      slab(g, 0.18, 0.44, W * 0.80, DARK_GLASS, s.cx + s.cl / 2 + 0.05, cabY + 0.38, 0);
      slab(g, 0.85, 0.18, 0.85, 0x181c24, -0.4, cabY + s.ch + 0.06, 0);
      slab(g, 0.36, 0.18, 0.70, 0x2a6fdb, s.cx + 1.2, cabY + s.ch + 0.06, 0);
    } else if (st === 'schoolbus') {
      const cm = new THREE.Mesh(extrudeProfile(`cab_${st}`, cabinProfilePoints(s, cabY), W * 0.94, 0.08), TM.m('plain', 0xf9c74f));
      cm.castShadow = true; addHull(cm, [1.02, 1.045, 1.03]); g.add(cm);
      slab(g, s.cl * 0.86, 0.52, W * 0.98, DARK_GLASS, s.cx - 0.15, cabY + 0.36, 0);
      slab(g, s.cl * 0.98, 0.14, W * 0.99, DARK, s.cx, cabY - 0.02, 0);
    } else if (st === 'garbage') {
      const cm = new THREE.Mesh(extrudeProfile(`cab_${st}`, cabinProfilePoints(s, cabY), W * 0.90, 0.08), CREAM);
      cm.castShadow = true; addHull(cm, [1.04, 1.05, 1.04]); g.add(cm);
      slab(g, 0.18, s.ch * 0.55, W * 0.82, DARK_GLASS, s.cx + s.cl / 2 + 0.04, cabY + 0.28, 0);
      slab(g, 3.7, 1.82, W * 0.96, 0x2e8b4a, -1.0, cabY - 0.04, 0, 0.04, true);
      slab(g, 0.52, 1.32, W * 0.90, 0x252a33, -2.9, cabY + 0.06, 0, 0.03);
      [[1, 0], [-1, PI]].forEach(q => {
        g.add(sign('SANITATION', '#f4efe6', '#2e8b4a', 2.6, 0.65, -0.9, cabY + 0.92, q[0] * (W / 2 + 0.02), q[1]));
      });
    } else if (st === 'van' || st === 'panelvan') {
      const cm = new THREE.Mesh(extrudeProfile(`cab_${st}`, cabinProfilePoints(s, cabY), W * 0.94, 0.08), bodyMat);
      cm.castShadow = true; addHull(cm, [1.03, 1.045, 1.03]); g.add(cm);
      slab(g, 0.20, s.ch * 0.52, W * 0.84, DARK_GLASS, s.cx + s.cl / 2 + 0.05, cabY + 0.30, 0);
      [-1, 1].forEach(k => slab(g, 1.05, 0.50, 0.06, DARK_GLASS, s.cx + 1.15, cabY + 0.48, k * (W / 2 - 0.02)));
      if (st === 'panelvan') {
        slab(g, s.cl * 0.96, 0.14, W * 0.98, CREAM, s.cx, y0 + bh * 0.45, 0);
        slab(g, 2.8, 0.10, 0.50, 0xff6b8b, s.cx - 0.1, cabY + s.ch + 0.08, -0.36, 0.02);
        slab(g, 2.6, 0.10, 0.46, 0xffcf33, s.cx - 0.05, cabY + s.ch + 0.08, 0.36, 0.02);
      }
    } else {
      // Sculpted extruded sedan/coupe/muscle/super/SUV/pickup/police/etc. greenhouse + roof cap
      const cPts = cabinProfilePoints(s, cabY);
      const cGeo = extrudeProfile(`cab_${st}_${L}_${W}_${s.ch}`, cPts, W * 0.88, 0.06);
      const cabM = new THREE.Mesh(cGeo, DARK_GLASS);
      cabM.castShadow = true;
      addHull(cabM, [1.032, 1.05, 1.038]);
      g.add(cabM);

      // Painted roof cap matching body (cream on KLPD & classic)
      const roofCol = (s.pol || st === 'classic') ? CREAM : bodyMat;
      const rw = (st === 'hatch' || st === 'wagon' || st === 'suv' || st === 'minivan' || st === 'compact' || st === 'rally') ? s.cl * 0.96 : s.cl * 0.84;
      slab(g, rw, 0.14, W * 0.90, roofCol, s.cx, cabY + s.ch - 0.02, 0, 0.025);

      // Center B-pillars
      [-1, 1].forEach(k => slab(g, 0.16, s.ch * 0.94, 0.07, DARK, s.cx, cabY, k * (W * 0.44)));

      // Style-specific hero details
      if (st === 'pickup') {
        slab(g, 1.85, 0.48, W * 0.92, 0x4f3524, -1.52, cabY - 0.04, 0, 0.025);
        [-1, 1].forEach(k => slab(g, 1.85, 0.22, 0.10, CHROME, -1.52, cabY + 0.44, k * W * 0.45));
      } else if (st === 'suv') {
        [-1, 1].forEach(k => slab(g, s.cl * 0.72, 0.12, 0.10, DARK, s.cx, cabY + s.ch + 0.10, k * W * 0.34));
        slab(g, 0.26, 0.64, 0.64, DARK, -L / 2 - 0.10, y0 + 0.30, 0, 0.025);
      } else if (st === 'super') {
        slab(g, 0.56, 0.09, W * 0.96, DARK, -L / 2 + 0.26, cabY + 0.42, 0, 0.02);
        [-1, 1].forEach(k => slab(g, 0.14, 0.42, 0.12, DARK, -L / 2 + 0.26, cabY, k * W * 0.3));
        slab(g, L * 0.88, 0.05, 0.34, DARK, 0, cabY + 0.03, 0);
      } else if (st === 'muscle') {
        [-0.22, 0.22].forEach(oz => slab(g, L * 0.90, 0.04, 0.20, CREAM, 0, cabY + 0.03, oz));
        slab(g, 0.82, 0.16, 0.50, DARK, L * 0.22, cabY + 0.04, 0, 0.02);
        slab(g, 0.24, 0.20, W * 0.92, DARK, -L / 2 + 0.16, cabY + 0.04, 0, 0.02);
      } else if (st === 'taxi') {
        slab(g, L * 0.94, 0.12, W + 0.05, DARK, 0, y0 + bh * 0.72, 0);
        slab(g, 0.54, 0.26, 0.82, 0xfff0a3, s.cx, cabY + s.ch + 0.10, 0, 0.02);
      } else if (st === 'coupe') {
        slab(g, 0.24, 0.14, W * 0.86, DARK, -L / 2 + 0.18, cabY + 0.04, 0, 0.02);
      } else if (st === 'police') {
        slab(g, L * 0.44, bh * 0.84, W + 0.04, CREAM, 0, y0 + 0.06, 0);
        slab(g, 0.34, 0.20, 0.70, 0xd62828, s.cx, cabY + s.ch + 0.10, 0.40);
        slab(g, 0.34, 0.20, 0.70, 0x2a6fdb, s.cx, cabY + s.ch + 0.10, -0.40);
        slab(g, 0.24, 0.50, W * 0.78, CHROME, L / 2 + 0.24, y0, 0, 0.02);
      } else if (st === 'hatch') {
        slab(g, 0.28, 0.12, W * 0.88, DARK, -L / 2 + 0.3, cabY + s.ch + 0.06, 0, 0.02);
      } else if (st === 'wagon') {
        [-1, 1].forEach(k => {
          slab(g, L * 0.76, bh * 0.48, 0.06, 0x9c6638, -0.15, y0 + 0.20, k * (W / 2 + 0.02));
          slab(g, s.cl * 0.74, 0.10, 0.09, CHROME, s.cx, cabY + s.ch + 0.10, k * W * 0.34);
        });
      } else if (st === 'lowrider') {
        slab(g, L * 0.94, 0.10, W + 0.05, 0xf9c74f, 0, y0 + bh * 0.65, 0);
      } else if (st === 'limo') {
        [-1, 1].forEach(k => {
          slab(g, 0.22, s.ch * 0.94, 0.09, DARK, s.cx - 1.25, cabY, k * (W * 0.44));
          slab(g, 0.22, s.ch * 0.94, 0.09, DARK, s.cx + 1.15, cabY, k * (W * 0.44));
          slab(g, L * 0.94, 0.08, 0.06, CHROME, 0, y0 + bh * 0.68, k * (W / 2 + 0.02));
        });
      } else if (st === 'classic') {
        [-1, 1].forEach(k => {
          slab(g, 1.12, 0.34, 0.16, bodyMat, -L / 2 + 0.60, cabY, k * (W / 2 - 0.10), 0.02);
          slab(g, 0.16, 0.12, 0.16, CHROME, -L / 2 + 0.08, cabY + 0.28, k * (W / 2 - 0.10));
        });
      } else if (st === 'towtruck') {
        const boom = slab(g, 2.5, 0.22, 0.26, 0x2a2836, -1.4, cabY + 0.85, 0, 0.025);
        boom.rotation.z = -0.45;
        slab(g, 2.0, 0.26, W * 0.92, 0x3b3847, -1.55, cabY - 0.02, 0, 0.025);
        slab(g, 0.32, 0.18, 0.86, 0xffbe2e, s.cx, cabY + s.ch + 0.10, 0);
      } else if (st === 'dumptruck') {
        slab(g, 3.85, 1.44, W * 0.96, 0xd4a63f, -1.05, cabY - 0.02, 0, 0.04, true);
        slab(g, 3.92, 0.14, W * 1.00, 0x8f6c1e, -1.05, cabY + 1.38, 0);
      } else if (st === 'flatbed') {
        slab(g, 4.4, 0.24, W * 0.96, 0x8a6034, -1.05, cabY - 0.02, 0, 0.03);
        slab(g, 1.15, 0.92, 1.25, 0xc29864, -0.45, cabY + 0.20, 0, 0.025);
        slab(g, 0.92, 0.70, 0.92, 0xe4572e, -2.0, cabY + 0.20, 0.3, 0.025);
      } else if (st === 'rally') {
        slab(g, 0.62, 0.18, 0.40, 0xf9c74f, s.cx, cabY + s.ch + 0.08, 0, 0.02);
        slab(g, 0.44, 0.12, W * 0.96, 0xf9c74f, -L / 2 + 0.24, cabY + 0.46, 0, 0.02);
        [-0.36, 0.36].forEach(oz => slab(g, 0.16, 0.22, 0.22, 0xfff0a3, L / 2 + 0.06, cabY + 0.05, oz));
      } else if (st === 'driftcar') {
        slab(g, 0.48, 0.09, W * 1.06, DARK, -L / 2 + 0.20, cabY + 0.56, 0, 0.02);
        [-1, 1].forEach(k => slab(g, 0.12, 0.54, 0.10, DARK, -L / 2 + 0.20, cabY, k * W * 0.38));
      } else if (st === 'monstercar') {
        slab(g, 1.85, 0.54, W * 0.90, 0x2e6e1c, -1.52, cabY - 0.02, 0, 0.03);
        [-1, 1].forEach(k => slab(g, 0.14, 0.84, 0.14, DARK, -0.58, cabY + 0.2, k * W * 0.36));
        slab(g, 0.14, 0.14, W * 0.78, DARK, -0.58, cabY + 1.02, 0);
      } else if (st === 'golfcart') {
        [-1, 1].forEach(k => {
          slab(g, 0.08, 1.04, 0.08, CHROME, 0.70, cabY, k * (W * 0.4));
          slab(g, 0.08, 1.04, 0.08, CHROME, -0.76, cabY, k * (W * 0.4));
        });
        slab(g, 2.02, 0.12, W * 0.94, 0x2fb5a8, -0.05, cabY + 1.04, 0, 0.02);
      }
    }
  }

  // Stage 16: Class-based maxHp & damage/wreck state
  const maxHp = st === 'firetruck' || st === 'swat' ? 220
    : st === 'dumptruck' || st === 'schoolbus' || st === 'garbage' || st === 'flatbed' || st === 'monstercar' ? 180
    : st === 'ambulance' || st === 'towtruck' || st === 'suv' || st === 'van' || st === 'pickup' || st === 'limo' || st === 'yacht' ? 140
    : s.bike || st === 'buggy' || st === 'jetski' || st === 'inflatable' || st === 'golfcart' ? 70
    : 100;

  const v = {
    g, x, z, h, vx: 0, vz: 0, s, hp: maxHp, maxHp, dmgCd: 0, smokeCd: 0, dmgStage: 0, wrecked: false,
    wreckTilt: (Math.random() < 0.5 ? -1 : 1) * (b ? 0.14 : 0.055),
    r: s.L / 2, drv: false, stuck: 0, boat: b, name: s.n, sx: x, sz: z,
    tailMeshes: g.userData.tailMeshes || [],
    brakeMeshes: g.userData.brakeMeshes || [],
    lightState: 'idle'
  };
  Veh.list.push(v);
  return v;
}

export function car(x, z, col, ry, pol) {
  veh(pol ? 'police' : 'sedan', x, z, ry + PI / 2, pol ? undefined : col);
}

function pickWeighted(pool) {
  const total = pool.reduce((sum, item) => sum + (item.w || 1), 0);
  let r = Math.random() * total;
  for (const item of pool) {
    r -= item.w || 1;
    if (r <= 0) return item.t;
  }
  return pool[0].t;
}

export function spawn(cfg = KEY_LENTO.spawns) {
  cfg.vehicles.forEach(s => veh(s.type, s.x, s.z, s.h, s.color));
  const pools = cfg.parkingPools || {};
  const cols = cfg.parkingColors || [];
  const fixedCol = new Set(['police', 'taxi', 'ambulance', 'firetruck', 'swat', 'schoolbus', 'garbage', 'frosty', 'yacht', 'heli']);
  (cfg.parkingSpots || []).forEach(spot => {
    if (Math.random() > (spot.chance ?? 0.65)) return;
    const pool = pools[spot.pool];
    if (!pool || !pool.length) return;
    const type = pickWeighted(pool);
    const col = (!fixedCol.has(type) && cols.length) ? cols[(Math.random() * cols.length) | 0] : undefined;
    const jitterH = spot.h + (Math.random() - 0.5) * 0.08;
    veh(type, spot.x, spot.z, jitterH, col);
  });
  Traffic.populate(cfg.traffic);
}
