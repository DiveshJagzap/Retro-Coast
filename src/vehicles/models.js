import * as THREE from 'three';
import { VT } from '../config/vehicles.js';
import { KEY_LENTO } from '../data/key-lento/index.js';
import { PI } from '../core/util.js';
import { scene } from '../engine/renderer.js';
import { TM } from '../engine/textures.js';
import { Traffic } from './traffic.js';
import { Veh } from './vehicles.js';
import { EM, box, sign } from '../world/helpers.js';
import { getNightMats, registerBeamMesh } from '../world/nightLights.js';

const BEAM_GEO = new THREE.PlaneGeometry(6.6, 2.5).rotateX(-PI / 2);
const BRAKE_GLOW_GEO = new THREE.PlaneGeometry(1.7, 1.0).rotateX(-PI / 2);

export const WG = new THREE.CylinderGeometry(0.42, 0.42, 0.34, 12).rotateX(PI / 2);
export const HB = new THREE.CylinderGeometry(0.24, 0.24, 0.36, 8).rotateX(PI / 2);
export const CONE = new THREE.ConeGeometry(0.5, 1.1, 8);
export const SC = new THREE.SphereGeometry(0.46, 8, 6);
const TIRE = new THREE.MeshToonMaterial({ color: 0x1b1024 });
const HUB = new THREE.MeshToonMaterial({ color: 0xc8cdd8 });
const WELL = new THREE.MeshBasicMaterial({ color: 0x140b1c });

function addWheel(g, x, y, z) {
  const m = new THREE.Mesh(WG, TIRE);
  const hb = new THREE.Mesh(HB, HUB);
  m.position.set(x, y, z);
  hb.position.set(x, y, z + (z > 0 ? 0.03 : -0.03));
  m.castShadow = true;
  m.add(new THREE.LineSegments(new THREE.EdgesGeometry(WG), EM));
  g.add(m, hb);
}

// Multi-part retro low-poly 3D vehicle builder matching references 33568.jpg & 33570.jpg.
export function veh(t, x, z, h, col) {
  const s = VT[t] || VT.sedan;
  const g = new THREE.Group();
  const b = s.boat;
  const bh = s.bh || 0.78;
  const c = col !== undefined ? col : s.col;
  const y0 = b ? 0.05 : 0.42;
  const L = s.L, W = s.W;
  const GL = 0x5ab0cc;
  const GR = 0x8f96a4;
  const BK = 0x1b1024;
  const CR = 0xe3d9c3;

  g.position.set(x, b ? -0.25 : 0, z);
  g.rotation.y = h - PI / 2;
  scene.add(g);

  const bx = (w, hh, d, cc, px, py, pz, e = 1, tex = 'plain', mat) =>
    box(w, hh, d, cc, px, py, pz, { p: g, e: e ? 1 : 0, t: tex, mat });

  if (b) {
        if (s.style === 'jetski') {
      bx(L * 0.82, bh, W * 0.88, c, -L * 0.05, y0, 0, 1);
      const bow = bx(W * 0.6, bh * 0.9, W * 0.6, c, L * 0.34, y0 + 0.02, 0, 1);
      bow.rotation.y = PI / 4;
      bx(L * 0.86, 0.12, W * 0.94, 0x1fb5a8, -L * 0.02, y0 + bh * 0.45, 0, 0);
      bx(1.15, 0.34, 0.56, BK, -0.35, y0 + bh, 0, 1);
      bx(0.16, 0.48, 0.78, 0x2a2836, 0.52, y0 + bh + 0.08, 0, 1);
    } else if (s.style === 'speedboat') {
      bx(L * 0.78, bh, W, c, -L * 0.11, y0, 0, 1);
      const bow = bx(W / 1.414, bh * 0.98, W / 1.414, c, L * 0.28, y0 + 0.02, 0, 1);
      bow.rotation.y = PI / 4;
      bx(L * 0.76, 0.14, W + 0.06, 0xf4efe6, -L * 0.1, y0 + bh * 0.6, 0, 0);
      const ws = bx(0.14, 0.55, W * 0.76, GL, 0.6, y0 + bh, 0, 1);
      ws.rotation.z = 0.68;
      bx(1.2, 0.32, W * 0.7, CR, -0.85, y0 + bh - 0.04, 0, 1);
      [-0.38, 0.38].forEach(oz => bx(0.5, 0.82, 0.36, 0x2a2736, -L / 2 - 0.14, y0, oz, 1));
    } else if (s.style === 'yacht') {
      bx(L * 0.82, bh, W, 0xf4efe6, -L * 0.09, y0, 0, 1);
      const bow = bx(W / 1.414, bh * 0.98, W / 1.414, 0xf4efe6, L * 0.32, y0 + 0.02, 0, 1);
      bow.rotation.y = PI / 4;
      bx(L * 0.84, 0.22, W + 0.06, 0x1d3557, -L * 0.09, y0 + bh * 0.45, 0, 0);
      bx(4.4, 1.05, W * 0.84, 0xf4efe6, -0.25, y0 + bh, 0, 1);
      bx(4.46, 0.42, W * 0.88, GL, -0.25, y0 + bh + 0.35, 0, 0);
      bx(2.4, 0.65, W * 0.62, 0xf4efe6, -0.65, y0 + bh + 1.05, 0, 1);
      bx(0.12, 0.5, W * 0.62, GL, 0.52, y0 + bh + 1.08, 0, 1);
    } else if (s.style === 'fishingboat') {
      bx(L * 0.82, bh, W, c, -L * 0.09, y0, 0, 1);
      bx(L * 0.84, 0.16, W + 0.06, 0xf4efe6, -L * 0.09, y0 + bh * 0.55, 0, 0);
      bx(2.1, 1.45, W * 0.68, 0xf4efe6, 0.95, y0 + bh, 0, 1);
      bx(2.14, 0.52, W * 0.72, GL, 0.95, y0 + bh + 0.68, 0, 0);
      bx(0.16, 2.5, 0.16, GR, -1.65, y0 + bh, 0, 1);
      bx(2.2, 0.12, 0.12, GR, -1.65, y0 + bh + 1.85, 0, 1);
    } else if (s.style === 'inflatable') {
      bx(L * 0.78, bh * 0.75, W * 0.64, 0x3b3d4a, -L * 0.05, y0, 0, 1);
      [-1, 1].forEach(k => bx(L * 0.88, bh * 0.95, 0.36, c, 0, y0, k * (W * 0.42), 1));
      bx(0.36, bh * 0.95, W * 0.86, c, L * 0.42, y0, 0, 1);
      bx(0.55, 0.78, 0.38, 0x2a2736, -L / 2 - 0.12, y0, 0, 1);
    } else {
      bx(L * 0.78, bh, W, c, -L * 0.11, y0, 0, 1);
      const bow = bx(W / 1.414, bh * 0.98, W / 1.414, c, L * 0.28, y0 + 0.02, 0, 1);
      bow.rotation.y = PI / 4;
      bx(L * 0.78 + 0.04, 0.16, W + 0.04, 0xd62828, -L * 0.11, y0 + bh * 0.56, 0, 0);
      bx(L * 0.62, 0.2, W * 0.76, 0xc9b99a, -L * 0.18, y0 + bh - 0.12, 0, 1, 'wood');
      const ws = bx(0.12, 0.85, W * 0.78, GL, 0.52, y0 + bh, 0, 1);
      ws.rotation.z = 0.52;
      bx(0.85, 0.55, 0.95, 0x353242, -0.1, y0 + bh, 0, 1);
      bx(0.75, 0.34, W * 0.72, CR, -1.65, y0 + bh, 0, 1);
      bx(0.55, 0.95, 0.44, 0x2a2736, -L / 2 - 0.14, y0 - 0.06, 0, 1);
    }
  } else if (s.bike) {
    addWheel(g, L * 0.34, 0.38, 0);
    addWheel(g, -L * 0.34, 0.38, 0);
    bx(L * 0.68, bh * 0.72, W * 0.52, c, 0, 0.42, 0, 1);
    bx(L * 0.38, 0.22, W * 0.46, BK, -0.22, 0.42 + bh * 0.7, 0, 1);
    bx(0.14, 0.52, 0.82, GR, L * 0.24, 0.42 + bh * 0.52, 0, 1);
    bx(0.16, 0.2, 0.24, 0xfff0a3, L * 0.36, 0.42 + bh * 0.56, 0, 1);
    if (s.style === 'scooter') {
      bx(0.16, 0.72, W * 0.68, c, L * 0.26, 0.42, 0, 1);
      bx(0.46, 0.42, 0.46, CR, -L * 0.42, 0.9, 0, 1);
    } else if (s.style === 'cruiser') {
      bx(0.95, 0.14, 0.14, GR, -0.55, 0.46, 0.28, 0);
    }
  } else if (s.heli) {
    [-0.9, 0.9].forEach(k => {
      bx(3.2, 0.14, 0.18, BK, 0.2, 0.12, k, 1);
      bx(0.14, 0.55, 0.14, GR, -0.6, 0.24, k * 0.7, 1);
      bx(0.14, 0.55, 0.14, GR, 0.9, 0.24, k * 0.7, 1);
    });
    bx(3.0, 1.45, 1.75, c, 0.25, 0.72, 0, 1);
    bx(1.25, 1.05, 1.55, GL, 1.45, 0.88, 0, 1);
    bx(3.05, 0.2, 1.8, 0xf9c74f, 0.25, 1.25, 0, 0);
    bx(3.6, 0.42, 0.36, c, -2.55, 1.28, 0, 1);
    bx(0.55, 0.98, 0.14, 0xf9c74f, -4.15, 1.15, 0, 1);
    bx(0.24, 0.55, 0.24, BK, 0.2, 2.15, 0, 1);
    bx(7.2, 0.08, 0.26, BK, 0.2, 2.66, 0, 1);
    bx(0.26, 0.08, 7.2, BK, 0.2, 2.66, 0, 1);
    bx(0.1, 1.25, 0.14, BK, -4.18, 1.25, 0.22, 1);
  } else {

    // Base lower body chassis + rocker panel trim
    bx(L, bh, W, c, 0, y0, 0, 1);
    bx(L * 0.98, 0.16, W + 0.04, BK, 0, y0 - 0.02, 0, 0);

    // Front & rear bumpers + chrome trim
    bx(0.32, 0.28, W + 0.12, s.pol ? 0x2a2836 : GR, L / 2 + 0.02, y0 - 0.02, 0, 1);
    bx(0.28, 0.26, W + 0.1, s.pol ? 0x2a2836 : GR, -L / 2 - 0.02, y0 - 0.02, 0, 1);

    // Front grille + slatted bars + rear license plate
    bx(0.08, bh * 0.44, W * 0.54, BK, L / 2 + 0.04, y0 + bh * 0.34, 0, 1);
    bx(0.09, 0.06, W * 0.48, GR, L / 2 + 0.06, y0 + bh * 0.48, 0, 0);
    bx(0.06, 0.2, 0.68, CR, -L / 2 - 0.06, y0 + bh * 0.34, 0, 1);

    // Headlights, beam cones, taillights, brake glow & side mirrors
    const nightMats = getNightMats();
    const tailMeshes = [];
    const brakeMeshes = [];
    [-1, 1].forEach(k => {
      bx(0.12, 0.22, 0.44, 0xfff0a3, L / 2 + 0.03, y0 + bh * 0.58, k * W * 0.34, 1, 'plain', nightMats.headlight);
      const tail = bx(0.12, 0.22, 0.44, 0xd62828, -L / 2 - 0.03, y0 + bh * 0.58, k * W * 0.34, 1, 'plain', nightMats.taillight);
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
      if (!s.van && s.style !== 'garbage') {
        bx(0.24, 0.14, 0.2, c, s.cx + s.cl / 2 - 0.12, y0 + bh + 0.1, k * (W / 2 + 0.12), 1);
      }
    });
    g.userData.tailMeshes = tailMeshes;
    g.userData.brakeMeshes = brakeMeshes;

    // Wheel arches / dark wells + 4 rimmed tires
    const wx = L * 0.32;
    [-1, 1].forEach(f => {
      [-1, 1].forEach(k => {
        const well = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.42, 0.14), WELL);
        well.position.set(f * wx, y0 + 0.08, k * (W / 2 - 0.02));
        g.add(well);
        addWheel(g, f * wx, 0.42, k * (W / 2 - 0.04));
      });
    });

    if (s.style === 'frosty') {
      // Ice cream truck cab + box body + serving window + giant cone roof sign
      bx(s.cl, s.ch, W * 0.96, 0xf2ebd9, s.cx, y0 + bh, 0, 1);
      bx(s.cl + 0.06, 0.16, W * 0.99, 0xff8fb1, s.cx, y0 + bh + s.ch * 0.18, 0, 0);
      const ws = bx(0.12, s.ch * 0.72, W * 0.86, GL, s.cx + s.cl / 2 + 0.08, y0 + bh + 0.25, 0, 1);
      ws.rotation.z = 0.24;
      const cn = new THREE.Mesh(CONE, TM.m('plain', 0xf9d29a));
      const sc = new THREE.Mesh(SC, TM.m('plain', 0xff8fb1));
      cn.rotation.z = PI;
      cn.position.set(s.cx + 0.7, y0 + bh + s.ch + 0.78, 0);
      sc.position.set(s.cx + 0.7, y0 + bh + s.ch + 1.48, 0);
      cn.add(new THREE.LineSegments(new THREE.EdgesGeometry(CONE), EM));
      g.add(cn, sc);
      [[1, 0], [-1, PI]].forEach(q => {
        const sg = sign('ICE CREAM', '#d62828', '#f4efe6', 2.4, 0.65, s.cx - 0.35, y0 + bh + s.ch * 0.66, q[0] * (W / 2 + 0.03), q[1]);
        g.add(sg);
        bx(0.95, 0.55, 0.05, BK, s.cx + 0.95, y0 + bh + 0.48, q[0] * (W / 2 + 0.02), 1);
      });
        } else if (s.style === 'ambulance') {
      bx(s.cl, s.ch, W * 0.96, 0xf4efe6, s.cx, y0 + bh, 0, 1);
      bx(s.cl + 0.06, 0.22, W * 0.99, 0xd62828, s.cx, y0 + bh + 0.16, 0, 0);
      const ws = bx(0.12, s.ch * 0.56, W * 0.86, GL, s.cx + s.cl / 2 + 0.08, y0 + bh + 0.22, 0, 1);
      ws.rotation.z = 0.22;
      [-1, 1].forEach(k => {
        bx(0.55, 0.18, 0.06, 0xd62828, s.cx - 0.5, y0 + bh + 0.82, k * (W / 2 + 0.02), 0);
        bx(0.18, 0.55, 0.06, 0xd62828, s.cx - 0.5, y0 + bh + 0.64, k * (W / 2 + 0.02), 0);
      });
      bx(0.36, 0.2, 0.72, 0xd62828, s.cx + 1.25, y0 + bh + s.ch + 0.1, 0.4, 1);
      bx(0.36, 0.2, 0.72, 0x2a6fdb, s.cx + 1.25, y0 + bh + s.ch + 0.1, -0.4, 1);
    } else if (s.style === 'firetruck') {
      bx(s.cl, s.ch, W * 0.94, 0xd62828, s.cx, y0 + bh, 0, 1);
      const ws = bx(0.12, s.ch * 0.62, W * 0.86, GL, s.cx + s.cl / 2 + 0.08, y0 + bh + 0.22, 0, 1);
      ws.rotation.z = 0.16;
      bx(4.8, 1.55, W * 0.98, 0xb81d1d, -1.0, y0 + bh - 0.04, 0, 1);
      bx(4.84, 0.18, W * 1.01, 0xf4efe6, -1.0, y0 + bh + 0.55, 0, 0);
      bx(4.4, 0.16, 0.72, GR, -0.95, y0 + bh + 1.52, 0, 1);
      [-1, 1].forEach(k => bx(4.2, 0.08, 0.1, 0xf4efe6, -0.95, y0 + bh + 1.68, k * 0.28, 0));
      bx(0.36, 0.22, 0.95, 0xff4d4d, s.cx + 0.2, y0 + bh + s.ch + 0.12, 0, 1);
    } else if (s.style === 'swat') {
      bx(s.cl, s.ch, W * 0.98, 0x2b3240, s.cx, y0 + bh, 0, 1);
      bx(s.cl * 0.96, 0.12, W * 1.0, 0x181c24, s.cx, y0 + bh + s.ch, 0, 1);
      bx(0.12, 0.45, W * 0.8, GL, s.cx + s.cl / 2 + 0.06, y0 + bh + 0.36, 0, 1);
      bx(0.85, 0.18, 0.85, 0x181c24, -0.4, y0 + bh + s.ch + 0.12, 0, 1);
      bx(0.3, 0.65, W * 0.88, GR, L / 2 + 0.22, y0 - 0.02, 0, 1);
      bx(0.36, 0.18, 0.7, 0x2a6fdb, s.cx + 1.2, y0 + bh + s.ch + 0.1, 0, 1);
    } else if (s.style === 'schoolbus') {
      bx(s.cl, s.ch, W * 0.96, 0xf9c74f, s.cx, y0 + bh, 0, 1);
      bx(s.cl * 0.98, 0.12, W * 0.98, 0xe0aa2c, s.cx, y0 + bh + s.ch, 0, 1);
      bx(s.cl * 0.86, 0.56, W * 0.99, GL, s.cx - 0.15, y0 + bh + 0.35, 0, 0);
      bx(s.cl * 0.99, 0.14, W * 1.01, BK, s.cx, y0 + bh * 0.62, 0, 0);
      bx(0.12, s.ch * 0.62, W * 0.88, GL, s.cx + s.cl / 2 + 0.06, y0 + bh + 0.32, 0, 1);
    } else if (s.style === 'garbage') {

      // Green Key Lento Sanitation Garbage Truck matching 33568.jpg
      bx(s.cl, s.ch, W * 0.92, 0xe8e0cf, s.cx, y0 + bh, 0, 1); // White cab
      const ws = bx(0.12, s.ch * 0.65, W * 0.84, GL, s.cx + s.cl / 2 + 0.06, y0 + bh + 0.22, 0, 1);
      ws.rotation.z = 0.14;
      // Large green compactor rear drum
      bx(3.7, 1.85, W * 0.98, 0x2e8b4a, -1.0, y0 + bh - 0.08, 0, 1);
      bx(3.8, 0.18, W * 1.02, 0x1e6032, -1.0, y0 + bh + 1.72, 0, 1);
      bx(0.55, 1.35, W * 0.92, 0x252a33, -2.9, y0 + bh + 0.05, 0, 1); // Rear hopper
      [[1, 0], [-1, PI]].forEach(q => {
        const sg = sign('SANITATION', '#f4efe6', '#2e8b4a', 2.6, 0.65, -0.9, y0 + bh + 0.95, q[0] * (W / 2 + 0.02), q[1]);
        g.add(sg);
      });
    } else if (s.style === 'van' || s.style === 'panelvan') {
      // Delivery cargo van or retro Surf Van with roof-strapped surfboards
      bx(s.cl, s.ch, W * 0.95, c, s.cx, y0 + bh, 0, 1);
      bx(s.cl * 0.96, 0.12, W * 0.98, s.style === 'panelvan' ? 0xf4efe6 : 0x2c3430, s.cx, y0 + bh + s.ch, 0, 1);
      const ws = bx(0.12, s.ch * 0.62, W * 0.86, GL, s.cx + s.cl / 2 + 0.08, y0 + bh + 0.25, 0, 1);
      ws.rotation.z = 0.28;
      [-1, 1].forEach(k => bx(1.05, 0.56, 0.06, GL, s.cx + 1.15, y0 + bh + 0.5, k * (W / 2 - 0.02), 1));
      bx(0.06, s.ch * 0.82, 0.08, BK, -L / 2 + 0.22, y0 + bh + 0.08, 0, 0);
      if (s.style === 'panelvan') {
        bx(s.cl * 0.98, 0.14, W * 0.99, 0xf4efe6, s.cx, y0 + bh * 0.45, 0, 0);
        // Two vibrant surfboards strapped on roof rack
        bx(2.85, 0.1, 0.52, 0xff6b8b, s.cx - 0.1, y0 + bh + s.ch + 0.14, -0.36, 1);
        bx(2.65, 0.1, 0.48, 0xffcf33, s.cx - 0.05, y0 + bh + s.ch + 0.14, 0.36, 1);
      }
    } else if (s.style === 'convertible') {
      // Open-top Sun Cruiser with raked windshield, cream seats & chrome roll hoop
      const ws = bx(0.12, 0.66, W * 0.88, GL, s.cx + s.cl * 0.58, y0 + bh - 0.02, 0, 1);
      ws.rotation.z = 0.58;
      bx(1.85, 0.22, W * 0.84, 0x262030, s.cx - 0.1, y0 + bh - 0.04, 0, 0);
      bx(0.55, 0.5, W * 0.78, CR, s.cx - 0.55, y0 + bh, 0, 1);
      bx(0.35, 0.42, W * 0.78, CR, s.cx + 0.3, y0 + bh, 0, 1);
      bx(0.16, 0.34, W * 0.78, GR, s.cx - 0.95, y0 + bh + 0.12, 0, 1);
    } else if (s.style === 'buggy') {
      // Open Dune Buggy with exposed roll-cage bars, bucket seats & rear engine block
      bx(1.5, 0.36, W * 0.76, 0x25202e, -0.1, y0 + bh - 0.05, 0, 0);
      bx(0.45, 0.52, W * 0.72, 0xd64045, -0.55, y0 + bh, 0, 1);
      bx(0.75, 0.48, 0.95, GR, -L / 2 + 0.35, y0 + bh, 0, 1);
      [-1, 1].forEach(k => {
        bx(0.12, 0.95, 0.12, BK, 0.68, y0 + bh, k * W * 0.38, 1);
        bx(0.12, 1.05, 0.12, BK, -0.82, y0 + bh, k * W * 0.38, 1);
        bx(1.62, 0.12, 0.12, BK, -0.07, y0 + bh + 0.92, k * W * 0.38, 1);
      });
      bx(0.12, 0.12, W * 0.8, BK, -0.82, y0 + bh + 0.94, 0, 1);
      bx(0.12, 0.12, W * 0.8, BK, 0.68, y0 + bh + 0.88, 0, 1);
    } else {
      // Passenger cabin + pillars + roof cap + sloped front & rear windshields
      bx(s.cl, s.ch, W * 0.9, GL, s.cx, y0 + bh, 0, 1);
      bx(s.cl * 0.9, 0.14, W * 0.93, s.pol ? 0xf0eadb : c, s.cx, y0 + bh + s.ch, 0, 1);
      [1, -1].forEach(f => {
        const w = bx(0.12, s.ch * 1.12, W * 0.86, GL, s.cx + f * (s.cl / 2 + 0.1), y0 + bh - 0.03, 0, 1);
        w.rotation.z = f * 0.52;
      });
      // Center B-pillar divider on side windows
      [-1, 1].forEach(k => bx(0.18, s.ch * 0.96, 0.08, BK, s.cx, y0 + bh, k * (W * 0.45), 0));

      if (s.style === 'pickup') {
        bx(1.85, 0.52, W * 0.94, 0x4f3524, -1.52, y0 + bh - 0.06, 0, 1, 'wood');
        [-1, 1].forEach(k => bx(1.85, 0.26, 0.1, GR, -1.52, y0 + bh + 0.46, k * W * 0.46, 1));
      } else if (s.style === 'suv') {
        // Roof luggage rails + rear spare tire
        [-1, 1].forEach(k => bx(s.cl * 0.72, 0.14, 0.1, BK, s.cx, y0 + bh + s.ch + 0.12, k * W * 0.34, 0));
        bx(0.28, 0.68, 0.68, BK, -L / 2 - 0.12, y0 + 0.35, 0, 1);
      } else if (s.style === 'super') {
        // Hypercar rear aero wing, dual hood vents & center cockpit stripe
        bx(0.55, 0.1, W * 0.94, BK, -L / 2 + 0.28, y0 + bh + 0.42, 0, 1);
        [-1, 1].forEach(k => bx(0.14, 0.44, 0.12, BK, -L / 2 + 0.28, y0 + bh, k * W * 0.3, 0));
        bx(L * 0.9, 0.06, 0.34, BK, 0, y0 + bh + 0.02, 0, 0);
        bx(0.6, 0.08, W * 0.45, BK, L * 0.28, y0 + bh + 0.02, 0, 0);
      } else if (s.style === 'muscle') {
        // Dual racing stripes + hood scoop + ducktail rear spoiler
        [-0.22, 0.22].forEach(oz => bx(L * 0.92, 0.05, 0.2, 0xf2e4c4, 0, y0 + bh + 0.02, oz, 0));
        bx(0.85, 0.18, 0.52, BK, L * 0.22, y0 + bh + 0.02, 0, 1);
        bx(0.26, 0.22, W * 0.94, BK, -L / 2 + 0.16, y0 + bh + 0.04, 0, 1);
      } else if (s.style === 'taxi') {
        // Checker beltline band + glowing yellow TAXI roof sign
        bx(L * 0.96, 0.12, W + 0.05, BK, 0, y0 + bh * 0.78, 0, 0);
        bx(0.55, 0.28, 0.85, 0xfff0a3, s.cx, y0 + bh + s.ch + 0.14, 0, 1);
      } else if (s.style === 'coupe') {
        // Sleek rear lip spoiler
        bx(0.24, 0.16, W * 0.86, BK, -L / 2 + 0.18, y0 + bh + 0.04, 0, 1);
      } else if (s.style === 'police') {
        // KLPD black-and-white doors, red/blue lightbar, push bumper
        bx(L * 0.44, bh * 0.86, W + 0.04, 0xf0eadb, 0, y0 + 0.06, 0, 1);
        bx(0.36, 0.2, 0.72, 0xd62828, s.cx, y0 + bh + s.ch + 0.14, 0.42, 1);
        bx(0.36, 0.2, 0.72, 0x2a6fdb, s.cx, y0 + bh + s.ch + 0.14, -0.42, 1);
        bx(0.24, 0.52, W * 0.78, GR, L / 2 + 0.24, y0, 0, 1);
      } else if (s.style === 'hatch') {
        bx(0.28, 0.12, W * 0.88, BK, -L / 2 + 0.3, y0 + bh + s.ch + 0.06, 0, 1);
      } else if (s.style === 'wagon') {
        [-1, 1].forEach(k => {
          bx(L * 0.78, bh * 0.52, 0.06, 0x9c6638, -0.15, y0 + 0.2, k * (W / 2 + 0.02), 1, 'wood');
          bx(s.cl * 0.76, 0.12, 0.09, GR, s.cx, y0 + bh + s.ch + 0.12, k * W * 0.34, 0);
        });
      } else if (s.style === 'lowrider') {
        bx(L * 0.96, 0.1, W + 0.05, 0xf9c74f, 0, y0 + bh * 0.68, 0, 0);
        bx(0.22, 0.14, W * 0.9, 0xf9c74f, -L / 2 + 0.18, y0 + bh + 0.02, 0, 1);
      } else if (s.style === 'minivan') {
        [-1, 1].forEach(k => {
          bx(s.cl * 0.7, 0.12, 0.09, BK, s.cx, y0 + bh + s.ch + 0.12, k * W * 0.34, 0);
          bx(0.08, bh * 0.78, 0.06, BK, -0.25, y0 + 0.08, k * (W / 2 + 0.02), 0);
        });
      } else if (s.style === 'limo') {
        [-1, 1].forEach(k => {
          bx(0.22, s.ch * 0.96, 0.09, BK, s.cx - 1.25, y0 + bh, k * (W * 0.45), 0);
          bx(0.22, s.ch * 0.96, 0.09, BK, s.cx + 1.15, y0 + bh, k * (W * 0.45), 0);
          bx(L * 0.96, 0.08, 0.06, GR, 0, y0 + bh * 0.72, k * (W / 2 + 0.02), 0);
        });
      } else if (s.style === 'classic') {
        [-1, 1].forEach(k => {
          bx(1.15, 0.36, 0.18, c, -L / 2 + 0.62, y0 + bh, k * (W / 2 - 0.1), 1);
          bx(0.18, 0.12, 0.18, GR, -L / 2 + 0.08, y0 + bh + 0.28, k * (W / 2 - 0.1), 0);
        });
                bx(s.cl * 0.92, 0.16, W * 0.94, 0xf4efe6, s.cx, y0 + bh + s.ch, 0, 1);
      } else if (s.style === 'towtruck') {
        const boom = bx(2.6, 0.22, 0.28, 0x2a2836, -1.4, y0 + bh + 0.85, 0, 1);
        boom.rotation.z = -0.45;
        bx(2.1, 0.28, W * 0.94, 0x3b3847, -1.55, y0 + bh - 0.04, 0, 1);
        bx(0.32, 0.2, 0.88, 0xffbe2e, s.cx, y0 + bh + s.ch + 0.12, 0, 1);
      } else if (s.style === 'dumptruck') {
        bx(3.9, 1.48, W * 0.98, 0xd4a63f, -1.05, y0 + bh, 0, 1);
        bx(3.95, 0.14, W * 1.02, 0x8f6c1e, -1.05, y0 + bh + 1.44, 0, 1);
      } else if (s.style === 'flatbed') {
        bx(4.4, 0.24, W * 0.98, 0x8a6034, -1.05, y0 + bh - 0.02, 0, 1, 'wood');
        bx(1.15, 0.95, 1.25, 0xc29864, -0.45, y0 + bh + 0.22, 0, 1, 'wood');
        bx(0.95, 0.72, 0.95, 0xe4572e, -2.0, y0 + bh + 0.22, 0.3, 1);
      } else if (s.style === 'rally') {
        bx(0.65, 0.18, 0.42, 0xf9c74f, s.cx, y0 + bh + s.ch + 0.1, 0, 1);
        bx(0.45, 0.12, W * 0.98, 0xf9c74f, -L / 2 + 0.26, y0 + bh + 0.48, 0, 1);
        [-1, 1].forEach(k => bx(0.14, 0.48, 0.12, BK, -L / 2 + 0.26, y0 + bh, k * W * 0.34, 0));
        [-0.36, 0.36].forEach(oz => bx(0.16, 0.22, 0.22, 0xfff0a3, L / 2 + 0.05, y0 + bh + 0.05, oz, 1));
      } else if (s.style === 'driftcar') {
        bx(0.5, 0.1, W * 1.06, BK, -L / 2 + 0.2, y0 + bh + 0.56, 0, 1);
        [-1, 1].forEach(k => {
          bx(0.12, 0.56, 0.1, BK, -L / 2 + 0.2, y0 + bh, k * W * 0.38, 0);
          bx(L * 0.86, 0.14, 0.16, 0x2a142d, 0, y0 - 0.02, k * (W / 2 + 0.04), 0);
        });
        bx(0.85, 0.08, 0.65, BK, L * 0.22, y0 + bh + 0.02, 0, 0);
      } else if (s.style === 'monstercar') {
        bx(1.85, 0.56, W * 0.92, 0x2e6e1c, -1.52, y0 + bh - 0.04, 0, 1);
        [-1, 1].forEach(k => bx(0.14, 0.88, 0.14, BK, -0.58, y0 + bh + 0.2, k * W * 0.36, 1));
        bx(0.14, 0.14, W * 0.78, BK, -0.58, y0 + bh + 1.06, 0, 1);
                [-0.3, 0.3].forEach(oz => bx(0.18, 0.2, 0.24, 0xfff0a3, -0.52, y0 + bh + 1.2, oz, 1));
      } else if (s.style === 'golfcart') {
        [-1, 1].forEach(k => {
          bx(0.08, 1.08, 0.08, GR, 0.72, y0 + bh, k * (W * 0.4), 0);
          bx(0.08, 1.08, 0.08, GR, -0.78, y0 + bh, k * (W * 0.4), 0);
        });
        bx(2.05, 0.14, W * 0.96, 0x2fb5a8, -0.05, y0 + bh + 1.08, 0, 1);
      }
    }
  }

  const maxHp = s.style === 'firetruck' || s.style === 'swat' ? 220
    : s.style === 'dumptruck' || s.style === 'schoolbus' || s.style === 'garbage' || s.style === 'flatbed' || s.style === 'monstercar' ? 180
    : s.style === 'ambulance' || s.style === 'towtruck' || s.style === 'suv' || s.style === 'van' || s.style === 'pickup' || s.style === 'limo' || s.style === 'yacht' ? 140
    : s.bike || s.style === 'buggy' || s.style === 'jetski' || s.style === 'inflatable' || s.style === 'golfcart' ? 70
    : 100;

  const v = {
    g, x, z, h, vx: 0, vz: 0, s, hp: maxHp, maxHp, dmgCd: 0, smokeCd: 0, dmgStage: 0, wrecked: false,
    wreckTilt: (Math.random() < 0.5 ? -1 : 1) * (b ? 0.14 : 0.055),
    r: s.L / 2, drv: false, stuck: 0, boat: !!b, name: s.n, sx: x, sz: z,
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

