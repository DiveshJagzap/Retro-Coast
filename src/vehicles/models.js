import * as THREE from 'three';
import { VT } from '../config/vehicles.js';
import { KEY_LENTO } from '../data/key-lento/index.js';
import { PI } from '../core/util.js';
import { scene } from '../engine/renderer.js';
import { TM } from '../engine/textures.js';
import { addHull, addSmoothHull } from '../world/outline.js';
import { sign } from '../world/helpers.js';
import { getNightMats, registerBeamMesh } from '../world/nightLights.js';
import { Traffic } from './traffic.js';
import { Veh } from './vehicles.js';

// Remodeled stylized low-poly 3D vehicles (43 classes).
// Uses seam-free smooth-normal inverted-hull outlines (addSmoothHull), carved curved wheel arches,
// painted A/B/C-pillars framing recessed glossy glass, sculpted V-hull boats, alloy rims,
// class-scaled tires, and full geometry/material caching for mobile FPS.

const BEAM_GEO = new THREE.PlaneGeometry(6.8, 2.5).rotateX(-PI / 2);
const FLASH_BEAM_GEO = new THREE.PlaneGeometry(9.2, 3.2).rotateX(-PI / 2);
const BRAKE_GLOW_GEO = new THREE.PlaneGeometry(1.75, 1.05).rotateX(-PI / 2);
const REV_GLOW_GEO = new THREE.PlaneGeometry(1.45, 0.85).rotateX(-PI / 2);
const UB = new THREE.BoxGeometry(1, 1, 1);
const CYL8 = new THREE.CylinderGeometry(1, 1, 1, 8);
const CYL6 = new THREE.CylinderGeometry(1, 1, 1, 6);
export const WG = new THREE.CylinderGeometry(0.42, 0.42, 0.34, 14).rotateX(PI / 2);
export const HB = new THREE.CylinderGeometry(0.24, 0.24, 0.36, 8).rotateX(PI / 2);
export const CONE = new THREE.ConeGeometry(0.48, 1.12, 10);
export const SC = new THREE.SphereGeometry(0.44, 10, 8);

const _G = {};
const _WG = {};
function getGeo(key, maker) {
  if (!_G[key]) _G[key] = maker();
  return _G[key];
}

// Centered beveled ExtrudeGeometry helper (+x = front, +y = up, z centered at 0).
function extrudePts(key, pts, depth, bevel = 0.06, bSeg = 2) {
  return getGeo(key, () => {
    const sh = new THREE.Shape();
    sh.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
    sh.closePath();
    return finishExtrude(sh, depth, bevel, bSeg);
  });
}

// Extrude a THREE.Shape centered across Z.
function finishExtrude(sh, depth, bevel = 0.06, bSeg = 2) {
  const core = Math.max(0.06, depth - bevel * 2);
  const g = new THREE.ExtrudeGeometry(sh, {
    depth: core,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.78,
    bevelSegments: bSeg,
    curveSegments: 6
  });
  g.translate(0, 0, -core / 2);
  g.computeVertexNormals();
  return g;
}

// Horizontal plan-view boat hull extruded vertically (gives true sharp pointed V-bows!).
function boatHullGeo(key, L, W, h, bowSharp = 0.56) {
  return getGeo(key, () => {
    const hl = L / 2, hw = W / 2;
    const sh = new THREE.Shape();
    sh.moveTo(-hl, -hw * 0.86);
    sh.lineTo(hl * 0.22, -hw);
    sh.quadraticCurveTo(hl * 0.76, -hw * (1 - bowSharp * 0.65), hl, 0);
    sh.quadraticCurveTo(hl * 0.76, hw * (1 - bowSharp * 0.65), hl * 0.22, hw);
    sh.lineTo(-hl, hw * 0.86);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: Math.max(0.12, h - 0.12),
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.06,
      bevelSegments: 2,
      curveSegments: 6
    });
    g.rotateX(-PI / 2);
    g.computeVertexNormals();
    return g;
  });
}

// Lower car body side profile with REAL carved curved wheel-arch cutouts!
function carBodyGeo(key, s, y0, ws) {
  return getGeo(key, () => {
    const L = s.L, hl = L / 2, st = s.style;
    const rawBh = s.bh || 0.78;
    const wx = L * 0.305;
    const rearArchX = -wx, frontArchX = wx;
    const lowRear = y0;
    const ay = Math.max(lowRear - 0.02, Math.min(lowRear + 0.08, ws.y - ws.r * 0.06));
    const maxHoriz = Math.max(0.18, Math.min(wx - 0.14, hl - wx - 0.16));
    // Ensure body beltline stays comfortably above wheel arches on low sports cars & buggies.
    const bh = Math.max(rawBh, (ay + Math.min(ws.r * 1.12, maxHoriz) - lowRear) + 0.10);
    const maxVert = Math.max(0.18, (lowRear + bh - 0.08) - ay);
    const ar = Math.min(ws.r * 1.12, maxHoriz, maxVert);
    const sh = new THREE.Shape();

    const rearCutStart = Math.max(-hl + 0.12, rearArchX - ar);
    const frontCutStart = frontArchX - ar;

    // Bottom edge with semicircular arch cutouts around rear & front wheels
    sh.moveTo(-hl + 0.08, lowRear + 0.03);
    sh.lineTo(rearCutStart, lowRear);
    sh.absarc(rearArchX, ay, ar, PI, 0, true);
    sh.lineTo(frontCutStart, lowRear);
    sh.absarc(frontArchX, ay, ar, PI, 0, true);
    sh.lineTo(hl - 0.08, lowRear);

    // Front nose, hood slope, beltline & rear tail profile by class
    if (st === 'super' || st === 'driftcar') {
      const archTop = Math.min(lowRear + bh * 0.98, ay + ar + 0.09);
      sh.lineTo(hl, lowRear + bh * 0.24);
      sh.quadraticCurveTo(hl - 0.06, Math.max(lowRear + bh * 0.72, archTop), hl - 0.44, Math.max(lowRear + bh * 0.88, archTop));
      sh.lineTo(hl * 0.24, lowRear + bh);
      sh.lineTo(-hl * 0.46, lowRear + bh * 1.06);
      sh.lineTo(-hl, lowRear + bh * 0.92);
      sh.lineTo(-hl, lowRear + 0.12);
    } else if (st === 'muscle' || st === 'coupe' || st === 'rally' || st === 'lowrider' || st === 'classic') {
      const archTop = Math.min(lowRear + bh * 0.98, ay + ar + 0.08);
      sh.lineTo(hl, lowRear + bh * 0.34);
      sh.lineTo(hl - 0.06, Math.max(lowRear + bh * 0.82, archTop));
      sh.lineTo(hl - 0.32, Math.max(lowRear + bh * 0.94, archTop));
      sh.lineTo(hl * 0.26, lowRear + bh);
      sh.lineTo(-hl * 0.56, lowRear + bh);
      sh.lineTo(-hl + 0.04, lowRear + bh * 0.92);
      sh.lineTo(-hl, lowRear + bh * 0.36);
    } else if (st === 'pickup' || st === 'towtruck' || st === 'flatbed' || st === 'dumptruck' || st === 'garbage' || st === 'monstercar') {
      sh.lineTo(hl, lowRear + bh * 0.42);
      sh.lineTo(hl - 0.06, lowRear + bh * 0.88);
      sh.lineTo(hl - 0.28, lowRear + bh);
      sh.lineTo(-hl, lowRear + bh);
      sh.lineTo(-hl, lowRear + 0.12);
    } else if (st === 'van' || st === 'panelvan' || st === 'minivan' || st === 'ambulance' || st === 'swat' || st === 'schoolbus' || st === 'frosty') {
      sh.lineTo(hl, lowRear + bh * 0.40);
      sh.lineTo(hl - 0.08, lowRear + bh * 0.90);
      sh.lineTo(hl - 0.30, lowRear + bh);
      sh.lineTo(-hl + 0.05, lowRear + bh);
      sh.lineTo(-hl, lowRear + bh * 0.86);
      sh.lineTo(-hl, lowRear + 0.10);
    } else {
      const archTop = Math.min(lowRear + bh * 0.98, ay + ar + 0.07);
      sh.lineTo(hl, lowRear + bh * 0.36);
      sh.lineTo(hl - 0.08, Math.max(lowRear + bh * 0.82, archTop));
      sh.lineTo(hl - 0.34, Math.max(lowRear + bh * 0.94, archTop));
      sh.lineTo(hl * 0.28, lowRear + bh);
      sh.lineTo(-hl * 0.72, lowRear + bh);
      sh.lineTo(-hl + 0.06, lowRear + bh * 0.88);
      sh.lineTo(-hl, lowRear + 0.12);
    }
    sh.closePath();
    return finishExtrude(sh, s.W, 0.085, 2);
  });
}

// Materials (all cached)
const TIRE       = TM.m('plain', 0x1e1828);
const RIM        = TM.m('plain', 0xd8dfe8);
const RIM_DARK   = TM.m('plain', 0x3b3348);
const DARK       = TM.m('plain', 0x1b1024);
const CHROME     = TM.m('plain', 0xb6beca);
const CREAM      = TM.m('plain', 0xf0e7d6);
const GLASS      = TM.m('plain', 0x2d5875);
const GLASS_HI   = new THREE.MeshBasicMaterial({ color: 0x9ae6fa, transparent: true, opacity: 0.42, depthWrite: false });
const RUB        = TM.m('plain', 0x2b2435);

function getWheelGeo(r, w) {
  const k = `${r.toFixed(2)}_${w.toFixed(2)}`;
  if (!_WG[k]) {
    _WG[k] = {
      tire:  new THREE.CylinderGeometry(r, r, w, 14).rotateX(PI / 2),
      rim:   new THREE.CylinderGeometry(r * 0.62, r * 0.62, w + 0.02, 10).rotateX(PI / 2),
      dish:  new THREE.CylinderGeometry(r * 0.48, r * 0.48, w + 0.035, 8).rotateX(PI / 2),
      spoke: new THREE.BoxGeometry(r * 1.12, r * 0.15, w + 0.048),
      cap:   new THREE.CylinderGeometry(r * 0.17, r * 0.17, w + 0.065, 6).rotateX(PI / 2)
    };
  }
  return _WG[k];
}

function getWheelSpec(s) {
  const st = s.style;
  if (st === 'monstercar') return { r: 0.88, w: 0.68, y: 0.88, rise: 0.60 };
  if (st === 'firetruck' || st === 'garbage' || st === 'dumptruck' || st === 'schoolbus' || st === 'flatbed') {
    return { r: 0.56, w: 0.44, y: 0.56, rise: 0.16 };
  }
  if (st === 'ambulance' || st === 'swat' || st === 'towtruck' || st === 'suv' || st === 'pickup' || st === 'van' || st === 'panelvan' || st === 'minivan' || st === 'frosty') {
    return { r: 0.48, w: 0.38, y: 0.48, rise: 0.08 };
  }
  if (st === 'buggy') return { r: 0.46, w: 0.40, y: 0.46, rise: 0.10 };
  if (st === 'compact' || st === 'golfcart') return { r: 0.33, w: 0.26, y: 0.33, rise: -0.05 };
  if (st === 'scooter') return { r: 0.27, w: 0.17, y: 0.27, rise: 0 };
  if (st === 'sportbike' || st === 'cruiser' || st === 'dirtbike') return { r: 0.36, w: 0.22, y: 0.36, rise: 0 };
  if (st === 'super' || st === 'muscle' || st === 'driftcar' || st === 'rally') {
    return { r: 0.43, w: 0.40, y: 0.43, rise: 0.01 };
  }
  return { r: 0.42, w: 0.34, y: 0.42, rise: 0.02 };
}

function addWheel(g, x, y, z, r = 0.42, w = 0.34) {
  const wg = getWheelGeo(r, w);
  const tire = new THREE.Mesh(wg.tire, TIRE);
  tire.position.set(x, y, z);
  tire.castShadow = true;
  addSmoothHull(tire, 0.028);

  const sideSign = z >= 0 ? 1 : -1;
  const rim = new THREE.Mesh(wg.rim, RIM_DARK);
  rim.position.set(x, y, z + sideSign * 0.008);
  rim.castShadow = false;

  const dish = new THREE.Mesh(wg.dish, RIM);
  dish.position.set(x, y, z + sideSign * 0.012);
  dish.castShadow = false;

  const sp1 = new THREE.Mesh(wg.spoke, RIM);
  sp1.position.set(x, y, z + sideSign * 0.014);
  sp1.castShadow = false;
  const sp2 = new THREE.Mesh(wg.spoke, RIM);
  sp2.position.set(x, y, z + sideSign * 0.014);
  sp2.rotation.z = PI / 2;
  sp2.castShadow = false;

  const cap = new THREE.Mesh(wg.cap, DARK);
  cap.position.set(x, y, z + sideSign * 0.018);
  cap.castShadow = false;

  g.add(tire, rim, dish, sp1, sp2, cap);
}

// Fast shared-box helper (zero per-call BoxGeometry allocation!)
function part(g, w, h, d, colOrMat, px, py, pz, hullThick = 0, cast = false) {
  const mat = typeof colOrMat === 'number' ? TM.m('plain', colOrMat) : colOrMat;
  const m = new THREE.Mesh(UB, mat);
  m.scale.set(w, h, d);
  m.position.set(px, py + h / 2, pz);
  m.castShadow = cast;
  m.receiveShadow = false;
  if (hullThick > 0) addHull(m, 0, hullThick);
  g.add(m);
  return m;
}

function cyl(g, r, len, colOrMat, px, py, pz, rx = 0, ry = 0, rz = 0, cast = false) {
  const mat = typeof colOrMat === 'number' ? TM.m('plain', colOrMat) : colOrMat;
  const m = new THREE.Mesh(CYL8, mat);
  m.scale.set(r, len, r);
  m.position.set(px, py, pz);
  m.rotation.set(rx, ry, rz);
  m.castShadow = cast;
  g.add(m);
  return m;
}

// Add a crisp angled pillar bar between 2 side points (A, B, or C pillar!)
function addPillar(g, x0, y0, x1, y1, z, thick, mat) {
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy);
  const m = new THREE.Mesh(UB, mat);
  m.scale.set(len, thick, thick * 0.9);
  m.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5, z);
  m.rotation.z = Math.atan2(dy, dx);
  m.castShadow = false;
  g.add(m);
}

// Painted sculpted greenhouse with inset glossy glass, diagonal windshield sheen & A/B/C pillars!
function addGreenhouse(g, s, cabY, bodyMat, roofMat, opts = {}) {
  const st = s.style;
  const ch = s.ch || 0.72;
  const cx = s.cx || -0.2;
  const cl = s.cl || 2.3;
  const gw = s.W * (opts.wScale || 0.85);
  const x0 = cx - cl / 2;
  const x1 = cx + cl / 2;

  // Determine front/rear roof rake by silhouette style
  let bx0 = x0 - 0.24, bx1 = x1 + 0.30;
  let tx0 = x0 + 0.18, tx1 = x1 - 0.24;
  if (st === 'super' || st === 'coupe' || st === 'driftcar') {
    bx0 = x0 - 0.38; bx1 = x1 + 0.36;
    tx0 = x0 + 0.32; tx1 = x1 - 0.26;
  } else if (st === 'hatch' || st === 'wagon' || st === 'suv' || st === 'minivan' || st === 'compact' || st === 'rally') {
    bx0 = x0 - 0.14; bx1 = x1 + 0.26;
    tx0 = x0 + 0.04; tx1 = x1 - 0.24;
  } else if (opts.upright) {
    bx0 = x0; bx1 = x1 + 0.20;
    tx0 = x0 + 0.02; tx1 = x1 - 0.14;
  }

  // Inset glossy tinted glass greenhouse core
  const gPts = [[bx0, cabY], [bx1, cabY], [tx1, cabY + ch - 0.06], [tx0, cabY + ch - 0.06]];
  const glGeo = extrudePts(`gh_${st}_${s.L}_${s.W}_${ch}`, gPts, gw, 0.04, 1);
  const glM = new THREE.Mesh(glGeo, GLASS);
  glM.castShadow = true;
  addSmoothHull(glM, 0.03);
  g.add(glM);

  // Subtle windshield sky sheen strip on front & rear sloped glass
  const wsDx = bx1 - tx1, wsDy = ch - 0.06;
  const wsLen = Math.hypot(wsDx, wsDy) * 0.62;
  const wsAng = Math.atan2(wsDy, -wsDx);
  const wsHi = new THREE.Mesh(UB, GLASS_HI);
  wsHi.scale.set(0.03, wsLen, gw * 0.72);
  wsHi.position.set((bx1 + tx1) * 0.5 + 0.045, cabY + wsDy * 0.52, 0);
  wsHi.rotation.z = -(PI / 2 - wsAng);
  wsHi.castShadow = false;
  g.add(wsHi);

  // Painted solid roof cap (slightly wider than glass for crisp overhang)
  const rLen = (tx1 - tx0) + 0.22;
  const rPts = [
    [tx0 - 0.08, cabY + ch - 0.09],
    [tx1 + 0.08, cabY + ch - 0.09],
    [tx1 + 0.02, cabY + ch + 0.06],
    [tx0 - 0.02, cabY + ch + 0.06]
  ];
  const rGeo = extrudePts(`roof_${st}_${s.L}_${s.W}_${ch}`, rPts, gw + 0.09, 0.035, 1);
  const roofM = new THREE.Mesh(rGeo, roofMat);
  roofM.castShadow = true;
  addSmoothHull(roofM, 0.028);
  g.add(roofM);

  // Real painted A, B, and C pillars framing the recessed glass on BOTH sides!
  const pZ = gw * 0.5 + 0.015;
  [-1, 1].forEach(k => {
    addPillar(g, bx1 - 0.02, cabY + 0.02, tx1 - 0.02, cabY + ch - 0.06, k * pZ, 0.09, roofMat);
    addPillar(g, bx0 + 0.03, cabY + 0.02, tx0 + 0.03, cabY + ch - 0.06, k * pZ, 0.13, roofMat);
    if (st !== 'pickup' && st !== 'towtruck' && st !== 'flatbed' && st !== 'dumptruck' && st !== 'monstercar') {
      const midX = (tx0 + tx1) * 0.5 + 0.08;
      addPillar(g, midX, cabY + 0.02, midX, cabY + ch - 0.06, k * pZ, 0.09, DARK);
    }
    if (st === 'limo') {
      addPillar(g, cx - 1.25, cabY + 0.02, cx - 1.25, cabY + ch - 0.06, k * pZ, 0.14, DARK);
      addPillar(g, cx + 1.15, cabY + 0.02, cx + 1.15, cabY + ch - 0.06, k * pZ, 0.14, DARK);
    }
  });

  return { bx0, bx1, tx0, tx1, topY: cabY + ch + 0.06, rLen };
}

// Boxy commercial/emergency rear body with clean beveled corners & smooth hull
function addBoxModule(g, key, w, h, d, colOrMat, px, py, pz, bevel = 0.07) {
  const geo = extrudePts(key, [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]], d, bevel, 2);
  const mat = typeof colOrMat === 'number' ? TM.m('plain', colOrMat) : colOrMat;
  const m = new THREE.Mesh(geo, mat);
  m.position.set(px, py, pz);
  m.castShadow = true;
  addSmoothHull(m, 0.032);
  g.add(m);
  return m;
}

// Remodeled hero 3D vehicle builder (43 classes).
export function veh(t, x, z, h, col) {
  const s = VT[t] || VT.sedan;
  const g = new THREE.Group();
  const b = !!s.boat;
  const st = s.style;
  const bh = s.bh || 0.78;
  const c = col !== undefined ? col : s.col;
  const bodyMat = TM.m('plain', c);
  const ws = getWheelSpec(s);
  const y0 = b ? 0.05 : (0.34 + ws.rise);
  const L = s.L, W = s.W;

  g.position.set(x, b ? -0.25 : 0, z);
  g.rotation.y = h - PI / 2;
  scene.add(g);

  if (b) {
    // --- BOATS (True pointed V-hulls extruded vertically + sleek decks & glass) ---
    const hCol = st === 'yacht' ? 0xf4efe6 : c;
    const hGeo = boatHullGeo(`vhull_${st}_${L}_${W}_${bh}`, L, W, bh, st === 'fishingboat' ? 0.42 : 0.72);
    const hullM = new THREE.Mesh(hGeo, TM.m('plain', hCol));
    hullM.position.y = y0;
    hullM.castShadow = true;
    addSmoothHull(hullM, 0.04);
    g.add(hullM);

    if (st === 'jetski') {
      part(g, L * 0.62, 0.10, W * 0.78, 0x1fb5a8, -0.15, y0 + bh * 0.90, 0);
      const seat = new THREE.Mesh(extrudePts('js_seat', [[-0.65, 0], [0.45, 0], [0.22, 0.34], [-0.55, 0.28]], 0.46, 0.06), DARK);
      seat.position.set(-0.28, y0 + bh * 0.88, 0);
      addSmoothHull(seat, 0.025);
      g.add(seat);
      part(g, 0.14, 0.36, 0.72, 0x2a2836, 0.46, y0 + bh * 0.96, 0, 0.02);
    } else if (st === 'speedboat') {
      part(g, L * 0.68, 0.11, W * 0.92, 0xf4efe6, -0.25, y0 + bh * 0.68, 0);
      part(g, L * 0.56, 0.10, W * 0.72, 0x262030, -0.42, y0 + bh * 0.88, 0);
      const wsG = extrudePts('sb_ws', [[-0.35, 0], [0.68, 0], [0.10, 0.48], [-0.35, 0.48]], W * 0.72, 0.03, 1);
      const wsm = new THREE.Mesh(wsG, GLASS);
      wsm.position.set(0.50, y0 + bh * 0.92, 0);
      addSmoothHull(wsm, 0.025);
      g.add(wsm);
      part(g, 1.0, 0.28, W * 0.64, CREAM, -0.95, y0 + bh * 0.90, 0, 0.02);
      [-0.38, 0.38].forEach(oz => addBoxModule(g, 'ob_sm', 0.44, 0.74, 0.30, 0x252030, -L / 2 - 0.16, y0 + 0.06, oz, 0.04));
    } else if (st === 'yacht') {
      part(g, L * 0.72, 0.16, W * 0.92, 0x1d3557, -0.35, y0 + bh * 0.52, 0);
      part(g, L * 0.66, 0.06, W * 0.80, 0xc9a97a, -0.15, y0 + bh * 0.94, 0);
      const cabG = extrudePts('yc_cab', [[-2.5, 0], [2.2, 0], [1.45, 0.98], [-2.35, 0.98]], W * 0.78, 0.08);
      const cabM = new THREE.Mesh(cabG, CREAM);
      cabM.position.set(-0.25, y0 + bh * 0.94, 0);
      cabM.castShadow = true;
      addSmoothHull(cabM, 0.038);
      g.add(cabM);
      part(g, 3.6, 0.34, W * 0.82, GLASS, -0.15, y0 + bh + 0.38, 0);
      const topG = extrudePts('yc_top', [[-1.65, 0], [1.10, 0], [0.58, 0.58], [-1.52, 0.58]], W * 0.56, 0.06);
      const topM = new THREE.Mesh(topG, CREAM);
      topM.position.set(-0.65, y0 + bh + 0.98, 0);
      addSmoothHull(topM, 0.03);
      g.add(topM);
      part(g, 1.5, 0.24, W * 0.58, GLASS, -0.30, y0 + bh + 1.18, 0);
    } else if (st === 'fishingboat') {
      part(g, L * 0.72, 0.14, W * 0.94, 0xf4efe6, -0.30, y0 + bh * 0.58, 0);
      addBoxModule(g, 'fb_cab', 2.0, 1.38, W * 0.62, CREAM, 0.92, y0 + bh * 0.90, 0, 0.06);
      part(g, 2.08, 0.44, W * 0.66, GLASS, 0.92, y0 + bh + 0.68, 0);
      cyl(g, 0.07, 2.45, CHROME, -1.65, y0 + bh + 1.15, 0);
      cyl(g, 0.055, 2.1, CHROME, -1.65, y0 + bh + 1.85, 0, PI / 2, 0, 0);
    } else if (st === 'inflatable') {
      [-1, 1].forEach(k => {
        cyl(g, 0.26, L * 0.78, bodyMat, -0.15, y0 + 0.28, k * W * 0.40, 0, 0, PI / 2, true);
      });
      part(g, L * 0.55, 0.12, W * 0.60, 0x3b3d4a, -0.15, y0 + 0.12, 0);
      addBoxModule(g, 'ob_inf', 0.48, 0.70, 0.34, 0x252030, -L / 2 - 0.10, y0 + 0.06, 0, 0.04);
    } else {
      part(g, L * 0.70, 0.14, W * 0.94, 0xd62828, -0.25, y0 + bh * 0.60, 0);
      part(g, L * 0.58, 0.12, W * 0.72, 0xc9a97a, -0.22, y0 + bh * 0.86, 0);
      const wsG = extrudePts('std_ws', [[-0.25, 0], [0.52, 0], [0.06, 0.64], [-0.25, 0.64]], W * 0.72, 0.03, 1);
      const wsm = new THREE.Mesh(wsG, GLASS);
      wsm.position.set(0.55, y0 + bh * 0.92, 0);
      addSmoothHull(wsm, 0.025);
      g.add(wsm);
      addBoxModule(g, 'ob_std', 0.48, 0.86, 0.38, 0x252030, -L / 2 - 0.14, y0, 0, 0.04);
      part(g, 0.72, 0.32, W * 0.66, CREAM, -1.65, y0 + bh * 0.90, 0, 0.02);
    }
  } else if (s.bike) {
    // --- BIKES & SCOOTER (Forks, fenders, sculpted tank/fairing, saddle, exhaust) ---
    addWheel(g, L * 0.36, ws.y, 0, ws.r, ws.w);
    addWheel(g, -L * 0.36, ws.y, 0, ws.r, ws.w);
    const bkPts = st === 'scooter'
      ? [[-L * 0.44, 0.36], [L * 0.22, 0.32], [L * 0.30, 0.96], [L * 0.12, 0.96], [L * 0.05, 0.48], [-L * 0.12, 0.78], [-L * 0.44, 0.78]]
      : [[-L * 0.44, 0.56], [-L * 0.08, 0.46], [L * 0.24, 0.54], [L * 0.30, 1.00], [L * 0.02, 1.12], [-L * 0.18, 0.82], [-L * 0.46, 0.88]];
    const bkM = new THREE.Mesh(extrudePts(`bk2_${st}`, bkPts, W * 0.48, 0.06), bodyMat);
    bkM.castShadow = true;
    addSmoothHull(bkM, 0.032);
    g.add(bkM);
    // Front twin fork tubes
    [-0.10, 0.10].forEach(oz => cyl(g, 0.032, 0.68, CHROME, L * 0.31, ws.y + 0.24, oz, 0, 0, 0.28));
    part(g, L * 0.34, 0.12, W * 0.46, DARK, -0.22, 0.78, 0);
    cyl(g, 0.028, 0.76, CHROME, L * 0.23, 1.06, 0, PI / 2, 0, 0);
    part(g, 0.14, 0.16, 0.18, 0xfff0a3, L * 0.34, 0.90, 0);
    if (st !== 'scooter') cyl(g, 0.05, 0.85, CHROME, -L * 0.24, 0.44, 0.18, 0, 0, PI / 2);
    if (st === 'scooter') addBoxModule(g, 'sc_box', 0.42, 0.38, 0.42, CREAM, -L * 0.44, 0.86, 0, 0.05);
  } else if (s.heli) {
    // --- SKY CHOPPER (Sculpted teardrop bubble fuselage + skids + rotor hub) ---
    [-0.90, 0.90].forEach(k => {
      cyl(g, 0.07, 3.3, DARK, 0.2, 0.10, k, 0, 0, PI / 2);
      cyl(g, 0.055, 0.62, CHROME, -0.6, 0.36, k * 0.78, k * 0.35, 0, 0);
      cyl(g, 0.055, 0.62, CHROME, 0.88, 0.36, k * 0.78, k * 0.35, 0, 0);
    });
    const cabPts = [[-1.40, 0.68], [1.40, 0.68], [2.18, 1.08], [1.68, 1.92], [0.42, 2.28], [-1.18, 2.15], [-1.52, 1.48]];
    const cabM = new THREE.Mesh(extrudePts('hl_cab2', cabPts, 1.78, 0.18, 3), bodyMat);
    cabM.castShadow = true;
    addSmoothHull(cabM, 0.045);
    g.add(cabM);
    const glPts = [[0.80, 1.04], [2.12, 1.10], [1.64, 1.84], [0.80, 1.86]];
    const glM = new THREE.Mesh(extrudePts('hl_gl2', glPts, 1.66, 0.08, 2), GLASS);
    g.add(glM);
    part(g, 3.05, 0.15, 1.84, 0xf9c74f, 0.18, 1.24, 0);
    part(g, 3.55, 0.34, 0.30, bodyMat, -2.55, 1.32, 0, 0.03, true);
    const finM = new THREE.Mesh(extrudePts('hl_fin2', [[-0.38, 0], [0.34, 0], [0.06, 1.22], [-0.48, 1.08]], 0.14, 0.03, 1), TM.m('plain', 0xf9c74f));
    finM.position.set(-4.12, 1.02, 0);
    addSmoothHull(finM, 0.025);
    g.add(finM);
    cyl(g, 0.14, 0.48, DARK, 0.2, 2.40, 0);
    const mainRotor = new THREE.Group();
    mainRotor.position.set(0.2, 2.64, 0);
    part(mainRotor, 7.2, 0.06, 0.24, DARK, 0, 0, 0);
    part(mainRotor, 0.24, 0.06, 7.2, DARK, 0, 0, 0);
    g.add(mainRotor);
    g.userData.mainRotor = mainRotor;
    const tailRotor = new THREE.Group();
    tailRotor.position.set(-4.18, 1.25, 0.20);
    part(tailRotor, 0.08, 1.15, 0.12, DARK, 0, 0, 0);
    part(tailRotor, 0.08, 0.12, 1.15, DARK, 0, 0, 0);
    g.add(tailRotor);
    g.userData.tailRotor = tailRotor;
  } else {
    // --- ALL 4-WHEEL VEHICLES (Carved wheel arches + smooth normal hull + framed cabin) ---
    const bGeo = carBodyGeo(`cb2_${st}_${L}_${W}_${bh}_${ws.r}`, s, y0, ws);
    const bodyMesh = new THREE.Mesh(bGeo, bodyMat);
    bodyMesh.castShadow = true;
    addSmoothHull(bodyMesh, 0.038);
    g.add(bodyMesh);

    // Subtle dark rocker panel trim between axles
    const wx = L * 0.305;
    const wbSpan = wx * 2 - ws.r * 2.22;
    if (wbSpan > 0.4) part(g, wbSpan, 0.12, W + 0.03, RUB, 0, y0 - 0.01, 0);

    // Integrated front/rear bumpers (beveled, snug against nose/tail!)
    const bmpMat = s.pol || st === 'swat' ? DARK : CHROME;
    addBoxModule(g, `bf_${W}`, 0.22, 0.24, W + 0.06, bmpMat, L / 2 + 0.04, y0, 0, 0.04);
    addBoxModule(g, `br_${W}`, 0.20, 0.22, W + 0.06, bmpMat, -L / 2 - 0.03, y0, 0, 0.04);

    // Front grille opening + chrome bar + rear license plate
    part(g, 0.08, bh * 0.34, W * 0.50, DARK, L / 2 + 0.04, y0 + bh * 0.32, 0);
    part(g, 0.09, 0.05, W * 0.44, CHROME, L / 2 + 0.05, y0 + bh * 0.46, 0);
    part(g, 0.06, 0.18, 0.62, CREAM, -L / 2 - 0.05, y0 + bh * 0.30, 0);

    // Upgraded Headlights, high-beam flash cones, dim/vivid taillights, recessed dual reverse lamps,
    // amber corner turn-signal/hazard blinkers, exhaust & side mirrors.
    const nightMats = getNightMats();
    const headMeshes = [];
    const flashBeamMeshes = [];
    const tailMeshes = [];
    const brakeMeshes = [];
    const reverseMeshes = [];
    const reverseGlowMeshes = [];
    const blinkerL = [];
    const blinkerR = [];
    const dualLamp = st === 'classic' || st === 'muscle' || st === 'rally';
    [-1, 1].forEach(k => {
      const bArr = k > 0 ? blinkerR : blinkerL;
      // Crisp dual headlight lenses (outer + inner optics inside dark bezel)
      if (dualLamp) {
        headMeshes.push(cyl(g, 0.105, 0.10, nightMats.headlight, L / 2 + 0.035, y0 + bh * 0.64, k * W * 0.35, 0, 0, PI / 2));
        headMeshes.push(cyl(g, 0.088, 0.10, nightMats.headlight, L / 2 + 0.035, y0 + bh * 0.64, k * W * 0.22, 0, 0, PI / 2));
      } else {
        part(g, 0.08, 0.20, 0.44, DARK, L / 2 + 0.025, y0 + bh * 0.545, k * W * 0.33);
        headMeshes.push(part(g, 0.095, 0.135, 0.19, nightMats.headlight, L / 2 + 0.042, y0 + bh * 0.578, k * W * 0.37));
        headMeshes.push(part(g, 0.095, 0.125, 0.16, nightMats.headlight, L / 2 + 0.042, y0 + bh * 0.578, k * W * 0.26));
      }
      // Front amber corner blinker lens
      bArr.push(part(g, 0.10, 0.10, 0.12, nightMats.blinkerOff, L / 2 + 0.035, y0 + bh * 0.43, k * (W * 0.44)));

      // Rear housing bezel + dim-red outer taillight + recessed dual inner reverse lamp + outer amber corner blinker
      part(g, 0.08, 0.21, 0.58, DARK, -L / 2 - 0.025, y0 + bh * 0.54, k * W * 0.31);
      tailMeshes.push(part(g, 0.095, 0.145, 0.22, nightMats.taillight, -L / 2 - 0.044, y0 + bh * 0.575, k * W * 0.34));
      reverseMeshes.push(part(g, 0.092, 0.085, 0.145, nightMats.reverseOff, -L / 2 - 0.042, y0 + bh * 0.59, k * W * 0.20));
      bArr.push(part(g, 0.095, 0.095, 0.12, nightMats.blinkerOff, -L / 2 - 0.042, y0 + bh * 0.45, k * (W * 0.44)));

      // Warm low-beam ground cone + brighter high-beam flash pulse cone
      const beam = new THREE.Mesh(BEAM_GEO, nightMats.beam);
      beam.position.set(L / 2 + 3.3, 0.145, k * W * 0.33);
      beam.visible = false;
      g.add(beam);
      registerBeamMesh(beam);

      const fBeam = new THREE.Mesh(FLASH_BEAM_GEO, nightMats.beamFlash);
      fBeam.position.set(L / 2 + 4.45, 0.155, k * W * 0.30);
      fBeam.visible = false;
      g.add(fBeam);
      flashBeamMeshes.push(fBeam);

      // Vivid crimson rear brake ground wash + subtle warm-white reverse wash (shown only while reversing)
      const bGlow = new THREE.Mesh(BRAKE_GLOW_GEO, nightMats.brakeGlow);
      bGlow.position.set(-L / 2 - 0.72, 0.145, k * W * 0.34);
      bGlow.visible = false;
      g.add(bGlow);
      brakeMeshes.push(bGlow);

      const rGlow = new THREE.Mesh(REV_GLOW_GEO, nightMats.reverseGlow);
      rGlow.position.set(-L / 2 - 0.56, 0.142, k * W * 0.20);
      rGlow.visible = false;
      g.add(rGlow);
      reverseGlowMeshes.push(rGlow);

      if (!s.van && st !== 'garbage') {
        part(g, 0.20, 0.11, 0.16, bodyMat, s.cx + s.cl / 2 - 0.10, y0 + bh + 0.06, k * (W / 2 + 0.08), 0.02);
      }
      // Chrome exhaust tip(s) tucked under rear bumper
      if (st === 'super' || st === 'muscle' || st === 'driftcar' || st === 'rally' || k > 0) {
        cyl(g, 0.055, 0.22, CHROME, -L / 2 - 0.08, y0 + 0.08, k * W * 0.26, 0, 0, PI / 2);
      }
    });
    g.userData.headMeshes = headMeshes;
    g.userData.flashBeamMeshes = flashBeamMeshes;
    g.userData.tailMeshes = tailMeshes;
    g.userData.brakeMeshes = brakeMeshes;
    g.userData.reverseMeshes = reverseMeshes;
    g.userData.reverseGlowMeshes = reverseGlowMeshes;
    g.userData.blinkerL = blinkerL;
    g.userData.blinkerR = blinkerR;

    // Class-specific alloy wheels (cleanly seated inside carved wheel arches!)
    const wz = W / 2 - ws.w * 0.14;
    if (st === 'monstercar') {
      // Visible solid axles + lift struts for monster truck authenticity!
      [-1, 1].forEach(f => cyl(g, 0.10, W * 0.92, DARK, f * wx, ws.y, 0, PI / 2, 0, 0));
      part(g, L * 0.72, 0.24, W * 0.56, DARK, 0, ws.y - 0.04, 0);
    }
    [-1, 1].forEach(f => {
      const wr = (f < 0 && (st === 'super' || st === 'muscle' || st === 'driftcar')) ? ws.r * 1.06 : ws.r;
      [-1, 1].forEach(k => addWheel(g, f * wx, wr, k * wz, wr, ws.w));
    });

    // Upper sculpted cabin / cargo bodies
    const cabY = y0 + bh - 0.03;
    const roofMat = (s.pol || st === 'classic') ? CREAM : bodyMat;

    if (st === 'convertible') {
      const wg = extrudePts('cv_ws2', [[-0.08, 0], [0.44, 0], [-0.08, 0.58]], W * 0.84, 0.03, 1);
      const wsm = new THREE.Mesh(wg, GLASS);
      wsm.position.set(s.cx + s.cl * 0.34, cabY, 0);
      addSmoothHull(wsm, 0.025);
      g.add(wsm);
      part(g, 1.75, 0.16, W * 0.82, 0x262030, s.cx - 0.1, cabY - 0.04, 0);
      part(g, 0.50, 0.44, W * 0.74, CREAM, s.cx - 0.55, cabY, 0, 0.02);
      part(g, 0.32, 0.36, W * 0.74, CREAM, s.cx + 0.30, cabY, 0, 0.02);
      cyl(g, 0.045, W * 0.76, CHROME, s.cx - 0.92, cabY + 0.34, 0, PI / 2, 0, 0);
    } else if (st === 'buggy') {
      part(g, 1.45, 0.28, W * 0.74, 0x25202e, -0.1, cabY - 0.04, 0);
      part(g, 0.42, 0.46, W * 0.68, 0xd64045, -0.52, cabY, 0, 0.02);
      part(g, 0.72, 0.46, 0.88, CHROME, -L / 2 + 0.36, cabY, 0, 0.02);
      [-1, 1].forEach(k => {
        cyl(g, 0.055, 0.92, DARK, 0.65, cabY + 0.44, k * W * 0.38);
        cyl(g, 0.055, 1.00, DARK, -0.80, cabY + 0.48, k * W * 0.38);
        cyl(g, 0.055, 1.56, DARK, -0.07, cabY + 0.92, k * W * 0.38, 0, 0, PI / 2);
      });
      cyl(g, 0.055, W * 0.80, DARK, -0.80, cabY + 0.94, 0, PI / 2, 0, 0);
      cyl(g, 0.055, W * 0.80, DARK, 0.65, cabY + 0.88, 0, PI / 2, 0, 0);
    } else if (st === 'frosty') {
      addBoxModule(g, 'fr_box', s.cl, s.ch, W * 0.94, CREAM, s.cx, cabY, 0, 0.08);
      part(g, s.cl + 0.04, 0.16, W * 0.98, 0xff8fb1, s.cx, cabY + s.ch * 0.16, 0);
      part(g, 0.18, s.ch * 0.48, W * 0.82, GLASS, s.cx + s.cl / 2 + 0.03, cabY + 0.36, 0);
      const cn = new THREE.Mesh(CONE, TM.m('plain', 0xf9d29a));
      const sc = new THREE.Mesh(SC, TM.m('plain', 0xff8fb1));
      cn.rotation.z = PI;
      cn.position.set(s.cx + 0.7, cabY + s.ch + 0.78, 0);
      sc.position.set(s.cx + 0.7, cabY + s.ch + 1.48, 0);
      addSmoothHull(cn, 0.035); addSmoothHull(sc, 0.035);
      g.add(cn, sc);
      [[1, 0], [-1, PI]].forEach(q => g.add(sign('ICE CREAM', '#d62828', '#f4efe6', 2.4, 0.65, s.cx - 0.35, cabY + s.ch * 0.64, q[0] * (W / 2 + 0.03), q[1])));
    } else if (st === 'ambulance') {
      addBoxModule(g, 'am_box', s.cl, s.ch, W * 0.94, CREAM, s.cx, cabY, 0, 0.08);
      part(g, s.cl + 0.04, 0.22, W * 0.98, 0xd62828, s.cx, cabY + 0.16, 0);
      part(g, 0.18, s.ch * 0.48, W * 0.82, GLASS, s.cx + s.cl / 2 + 0.03, cabY + 0.34, 0);
      [-1, 1].forEach(k => {
        part(g, 0.56, 0.18, 0.05, 0xd62828, s.cx - 0.5, cabY + 0.82, k * (W / 2 + 0.02));
        part(g, 0.18, 0.56, 0.05, 0xd62828, s.cx - 0.5, cabY + 0.64, k * (W / 2 + 0.02));
      });
      part(g, 0.34, 0.18, 0.72, 0xd62828, s.cx + 1.25, cabY + s.ch + 0.06, 0.40);
      part(g, 0.34, 0.18, 0.72, 0x2a6fdb, s.cx + 1.25, cabY + s.ch + 0.06, -0.40);
    } else if (st === 'firetruck') {
      addGreenhouse(g, s, cabY, bodyMat, bodyMat, { upright: true, wScale: 0.90 });
      addBoxModule(g, 'ft_box', 4.8, 1.54, W * 0.94, 0xb81d1d, -1.0, cabY - 0.01, 0, 0.08);
      part(g, 4.84, 0.18, W * 0.98, CREAM, -1.0, cabY + 0.54, 0);
      part(g, 4.4, 0.14, 0.68, CHROME, -0.95, cabY + 1.52, 0);
      part(g, 0.34, 0.20, 0.92, 0xff4d4d, s.cx + 0.2, cabY + s.ch + 0.08, 0);
    } else if (st === 'swat') {
      addBoxModule(g, 'sw_box', s.cl, s.ch, W * 0.96, 0x2b3240, s.cx, cabY, 0, 0.08);
      part(g, 0.18, 0.42, W * 0.80, GLASS, s.cx + s.cl / 2 + 0.04, cabY + 0.38, 0);
      part(g, 0.82, 0.16, 0.82, 0x181c24, -0.4, cabY + s.ch + 0.05, 0);
      part(g, 0.34, 0.18, 0.70, 0x2a6fdb, s.cx + 1.2, cabY + s.ch + 0.05, 0);
    } else if (st === 'schoolbus') {
      addBoxModule(g, 'sb_box', s.cl, s.ch, W * 0.94, 0xf9c74f, s.cx, cabY, 0, 0.08);
      part(g, s.cl * 0.86, 0.50, W * 0.98, GLASS, s.cx - 0.15, cabY + 0.38, 0);
      part(g, s.cl * 0.98, 0.13, W * 0.99, DARK, s.cx, cabY + 0.04, 0);
      for (let i = -3; i <= 2; i++) {
        [-1, 1].forEach(k => part(g, 0.10, 0.52, 0.06, 0xf9c74f, s.cx + i * 0.98, cabY + 0.37, k * (W / 2 + 0.01)));
      }
    } else if (st === 'garbage') {
      addGreenhouse(g, s, cabY, CREAM, CREAM, { upright: true, wScale: 0.86 });
      addBoxModule(g, 'gb_box', 3.7, 1.82, W * 0.96, 0x2e8b4a, -1.0, cabY - 0.02, 0, 0.09);
      addBoxModule(g, 'gb_hop', 0.52, 1.32, W * 0.90, 0x252a33, -2.9, cabY + 0.06, 0, 0.05);
      [[1, 0], [-1, PI]].forEach(q => g.add(sign('SANITATION', '#f4efe6', '#2e8b4a', 2.6, 0.65, -0.9, cabY + 0.92, q[0] * (W / 2 + 0.02), q[1])));
    } else if (st === 'van' || st === 'panelvan') {
      addBoxModule(g, `vn_${st}`, s.cl, s.ch, W * 0.94, bodyMat, s.cx, cabY, 0, 0.09);
      part(g, 0.18, s.ch * 0.48, W * 0.82, GLASS, s.cx + s.cl / 2 + 0.03, cabY + 0.34, 0);
      [-1, 1].forEach(k => part(g, 1.05, 0.48, 0.06, GLASS, s.cx + 1.15, cabY + 0.46, k * (W / 2 - 0.02)));
      if (st === 'panelvan') {
        part(g, s.cl * 0.96, 0.14, W * 0.98, CREAM, s.cx, y0 + bh * 0.45, 0);
        part(g, 2.8, 0.10, 0.48, 0xff6b8b, s.cx - 0.1, cabY + s.ch + 0.08, -0.36, 0.02);
        part(g, 2.6, 0.10, 0.46, 0xffcf33, s.cx - 0.05, cabY + s.ch + 0.08, 0.36, 0.02);
      }
    } else if (st === 'golfcart') {
      [-1, 1].forEach(k => {
        cyl(g, 0.04, 1.04, CHROME, 0.68, cabY + 0.52, k * W * 0.40);
        cyl(g, 0.04, 1.04, CHROME, -0.74, cabY + 0.52, k * W * 0.40);
      });
      part(g, 0.72, 0.38, W * 0.74, CREAM, -0.18, cabY + 0.04, 0, 0.02);
      addBoxModule(g, 'gc_roof', 2.02, 0.12, W * 0.94, 0x2fb5a8, -0.05, cabY + 1.02, 0, 0.03);
    } else {
      // Sculpted painted greenhouse (sedan, coupe, muscle, super, taxi, police, suv, pickup, wagon, etc.)
      const gh = addGreenhouse(g, s, cabY, bodyMat, roofMat, {
        upright: st === 'pickup' || st === 'towtruck' || st === 'flatbed' || st === 'dumptruck'
      });

      if (st === 'pickup') {
        part(g, 1.85, 0.46, W * 0.92, 0x4f3524, -1.52, cabY - 0.04, 0, 0.02);
        [-1, 1].forEach(k => part(g, 1.85, 0.20, 0.09, CHROME, -1.52, cabY + 0.42, k * W * 0.45));
      } else if (st === 'suv') {
        [-1, 1].forEach(k => cyl(g, 0.05, s.cl * 0.72, DARK, s.cx, gh.topY + 0.08, k * W * 0.34, 0, 0, PI / 2));
        cyl(g, 0.32, 0.26, DARK, -L / 2 - 0.10, y0 + bh * 0.56, 0, 0, 0, PI / 2);
      } else if (st === 'super') {
        part(g, 0.56, 0.08, W * 0.98, DARK, -L / 2 + 0.24, cabY + 0.42, 0, 0.02);
        [-1, 1].forEach(k => part(g, 0.14, 0.42, 0.12, DARK, -L / 2 + 0.24, cabY, k * W * 0.32));
        part(g, L * 0.88, 0.04, 0.32, DARK, 0, cabY + 0.04, 0);
      } else if (st === 'muscle') {
        [-0.22, 0.22].forEach(oz => part(g, L * 0.90, 0.04, 0.19, CREAM, 0, cabY + 0.03, oz));
        addBoxModule(g, 'm_scoop', 0.84, 0.18, 0.52, DARK, L * 0.20, cabY + 0.02, 0, 0.03);
        part(g, 0.24, 0.19, W * 0.94, DARK, -L / 2 + 0.16, cabY + 0.04, 0, 0.02);
      } else if (st === 'taxi') {
        part(g, L * 0.92, 0.10, W + 0.04, DARK, 0, y0 + bh * 0.70, 0);
        addBoxModule(g, 'tx_sgn', 0.52, 0.26, 0.80, 0xfff0a3, s.cx, gh.topY, 0, 0.03);
      } else if (st === 'coupe') {
        part(g, 0.24, 0.14, W * 0.86, DARK, -L / 2 + 0.18, cabY + 0.04, 0, 0.02);
      } else if (st === 'police') {
        part(g, L * 0.44, bh * 0.82, W + 0.04, CREAM, 0, y0 + 0.08, 0);
        part(g, 0.34, 0.18, 0.68, 0xd62828, s.cx, gh.topY, 0.38);
        part(g, 0.34, 0.18, 0.68, 0x2a6fdb, s.cx, gh.topY, -0.38);
        part(g, 0.22, 0.48, W * 0.78, CHROME, L / 2 + 0.22, y0, 0, 0.02);
      } else if (st === 'hatch') {
        part(g, 0.28, 0.10, W * 0.88, DARK, -L / 2 + 0.30, gh.topY - 0.02, 0, 0.02);
      } else if (st === 'wagon') {
        [-1, 1].forEach(k => {
          part(g, L * 0.76, bh * 0.48, 0.06, 0x9c6638, -0.15, y0 + 0.22, k * (W / 2 + 0.02));
          cyl(g, 0.045, s.cl * 0.72, CHROME, s.cx, gh.topY + 0.08, k * W * 0.34, 0, 0, PI / 2);
        });
      } else if (st === 'lowrider') {
        part(g, L * 0.92, 0.09, W + 0.04, 0xf9c74f, 0, y0 + bh * 0.66, 0);
      } else if (st === 'classic') {
        [-1, 1].forEach(k => {
          const fin = new THREE.Mesh(extrudePts('cl_fin', [[-0.6, 0], [0.55, 0], [-0.55, 0.42]], 0.14, 0.02, 1), bodyMat);
          fin.position.set(-L / 2 + 0.58, cabY, k * (W / 2 - 0.10));
          addSmoothHull(fin, 0.02);
          g.add(fin);
        });
      } else if (st === 'towtruck') {
        const boom = part(g, 2.5, 0.20, 0.24, 0x2a2836, -1.4, cabY + 0.82, 0, 0.02);
        boom.rotation.z = -0.45;
        part(g, 2.0, 0.24, W * 0.92, 0x3b3847, -1.55, cabY - 0.02, 0, 0.02);
        part(g, 0.30, 0.18, 0.82, 0xffbe2e, s.cx, gh.topY, 0);
      } else if (st === 'dumptruck') {
        addBoxModule(g, 'dm_box', 3.85, 1.44, W * 0.94, 0xd4a63f, -1.05, cabY - 0.01, 0, 0.07);
        part(g, 3.92, 0.14, W * 1.00, 0x8f6c1e, -1.05, cabY + 1.38, 0);
      } else if (st === 'flatbed') {
        part(g, 4.4, 0.22, W * 0.94, 0x8a6034, -1.05, cabY - 0.02, 0, 0.03);
        addBoxModule(g, 'fb_cr1', 1.15, 0.90, 1.25, 0xc29864, -0.45, cabY + 0.20, 0, 0.04);
        addBoxModule(g, 'fb_cr2', 0.90, 0.68, 0.90, 0xe4572e, -2.0, cabY + 0.20, 0.3, 0.04);
      } else if (st === 'rally') {
        part(g, 0.60, 0.16, 0.38, 0xf9c74f, s.cx, gh.topY, 0, 0.02);
        part(g, 0.44, 0.10, W * 0.96, 0xf9c74f, -L / 2 + 0.24, cabY + 0.46, 0, 0.02);
        [-0.36, 0.36].forEach(oz => cyl(g, 0.11, 0.12, 0xfff0a3, L / 2 + 0.05, cabY + 0.12, oz, 0, 0, PI / 2));
      } else if (st === 'driftcar') {
        part(g, 0.48, 0.08, W * 1.08, DARK, -L / 2 + 0.20, cabY + 0.56, 0, 0.02);
        [-1, 1].forEach(k => part(g, 0.12, 0.54, 0.10, DARK, -L / 2 + 0.20, cabY, k * W * 0.38));
      } else if (st === 'monstercar') {
        part(g, 1.85, 0.52, W * 0.90, 0x2e6e1c, -1.52, cabY - 0.02, 0, 0.03);
        [-1, 1].forEach(k => cyl(g, 0.06, 0.86, DARK, -0.58, cabY + 0.62, k * W * 0.36));
        cyl(g, 0.06, W * 0.78, DARK, -0.58, cabY + 1.02, 0, PI / 2, 0, 0);
        [-0.36, -0.12, 0.12, 0.36].forEach(oz => cyl(g, 0.09, 0.12, 0xfff0a3, -0.52, cabY + 1.12, oz, 0, 0, PI / 2));
      }
    }
  }

  // Class-scaled maxHp from src/config/vehicles.js VT table
  const maxHp = s.hp || 270;

  const v = {
    g, x, z, h, vx: 0, vz: 0, s, hp: maxHp, maxHp, dmgCd: 0, smokeCd: 0, fireCd: 0, dmgStage: 0,
    wrecked: false, onFire: false, exploded: false, fuse: 0, hopY: 0, hopV: 0,
    wreckTilt: (Math.random() < 0.5 ? -1 : 1) * (b ? 0.14 : 0.055),
    r: s.L / 2, drv: false, stuck: 0, boat: b, name: s.n, sx: x, sz: z,
    headMeshes: g.userData.headMeshes || [],
    flashBeamMeshes: g.userData.flashBeamMeshes || [],
    tailMeshes: g.userData.tailMeshes || [],
    brakeMeshes: g.userData.brakeMeshes || [],
    reverseMeshes: g.userData.reverseMeshes || [],
    reverseGlowMeshes: g.userData.reverseGlowMeshes || [],
    blinkerL: g.userData.blinkerL || [],
    blinkerR: g.userData.blinkerR || [],
    mainRotor: g.userData.mainRotor || null,
    tailRotor: g.userData.tailRotor || null,
    prop: g.userData.prop || null,
    alt: 0,
    vy: 0,
    rotorSpin: 0,
    lightState: 'idle',
    flashT: 0,
    highBeam: false,
    turnSignal: 0,
    hornCd: 0,
    _headLit: false,
    _blinkState: 0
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

export function pickModelColor(type, cfg = KEY_LENTO.spawns) {
  const pal = (cfg.modelColors && cfg.modelColors[type]) || cfg.parkingColors || [];
  return pal.length ? pal[(Math.random() * pal.length) | 0] : undefined;
}

export function spawn(cfg = KEY_LENTO.spawns) {
  cfg.vehicles.forEach(s => veh(s.type, s.x, s.z, s.h, s.color));
  const pools = cfg.parkingPools || {};
  (cfg.parkingSpots || []).forEach(spot => {
    if (Math.random() > (spot.chance ?? 0.65)) return;
    const pool = pools[spot.pool];
    if (!pool || !pool.length) return;
    const type = pickWeighted(pool);
    const col = pickModelColor(type, cfg);
    const jitterH = spot.h + (Math.random() - 0.5) * 0.08;
    const v = veh(type, spot.x, spot.z, jitterH, col);
    v.parked = true;
    v.spotPool = spot.pool;
  });
  Traffic.populate(cfg.traffic);
}
