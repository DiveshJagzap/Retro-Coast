import * as THREE from 'three';
import { XS } from '../config/map.js';
import { PI } from '../core/util.js';
import { scene } from '../engine/renderer.js';
import { TM } from '../engine/textures.js';
import { COL, NOGO } from './geometry.js';
import { addHull } from './outline.js';
import { getNeonGlowMat, getNightMats, registerNeonGlow, registerSignMat } from './nightLights.js';

export const EM = new THREE.LineBasicMaterial({ color: 0x1b1024 });
export const UB = new THREE.BoxGeometry(1, 1, 1);
export const EG = new THREE.EdgesGeometry(UB);

export const rep = (g, u, v) => {
  const a = g.attributes.uv;
  for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v);
  return g;
};

export function box(w, h, d, col, x, y, z, o) {
  o = o || {};
  const g = new THREE.BoxGeometry(w, h, d);
  if (o.u) rep(g, o.u[0], o.u[1]);
  const mat = o.mat || TM.m(o.t || 'plain', col, o.ds, o.trans ? { transparent: true } : undefined);
  const m = new THREE.Mesh(g, mat);
  m.position.set(x, y + h / 2, z);
  m.castShadow = o.s !== 0;
  m.receiveShadow = o.r !== 0;
  (o.p || scene).add(m);
  if (o.hull) {
    addHull(m, 0, typeof o.hull === 'number' ? o.hull : 0.045);
  } else if (o.e !== 0) {
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), EM));
  }
  if (o.c) COL.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2 });
  return m;
}

export function plane(w, d, k, col, x, y, z) {
  const g = rep(new THREE.PlaneGeometry(w, d), w / 8, d / 8);
  g.rotateX(-PI / 2);
  const m = new THREE.Mesh(g, TM.m(k, col));
  m.position.set(x, y, z);
  m.receiveShadow = true;
  scene.add(m);
  return m;
}

// High-clarity 256px-wide retro shop sign with bold #1b1024 ink border, drop shadow & optional night neon halo.
export function sign(txt, fg, bg, w, h, x, y, z, ry, opts = null) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = Math.max(48, Math.round(256 * h / w));
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = '#1b1024';
  g.lineWidth = 8;
  g.strokeRect(4, 4, c.width - 8, c.height - 8);
  g.strokeStyle = 'rgba(255,255,255,0.28)';
  g.lineWidth = 2;
  g.strokeRect(10, 10, c.width - 20, c.height - 20);
  const fs = Math.round(c.height * 0.56);
  g.font = `900 ${fs}px "Courier New", ui-monospace, monospace`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = 'rgba(27,16,36,0.35)';
  g.fillText(txt, c.width / 2 + 2, c.height / 2 + 4, c.width - 26);
  g.fillStyle = fg;
  g.fillText(txt, c.width / 2, c.height / 2 + 2, c.width - 26);

  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter;
  t.minFilter = TM.pixelMode ? THREE.NearestFilter : THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = !TM.pixelMode;
  t.needsUpdate = true;
  const mat = new THREE.MeshBasicMaterial({ map: t });
  registerSignMat(mat);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(x, y, z);
  m.rotation.y = ry || 0;
  m.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, h)), EM));
  scene.add(m);

  if (opts && opts.neon) {
    const gm = getNeonGlowMat(opts.neon);
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.95, h * 2.45), gm);
    halo.position.set(0, 0, -0.06);
    halo.castShadow = false;
    halo.receiveShadow = false;
    halo.visible = false;
    m.add(halo);
    registerNeonGlow(halo);
  }
  return m;
}

// Shared fast helper to place an unoutlined, non-shadow-casting scaled unit box inside a parent group.
function trimBox(p, w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(UB, mat);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.castShadow = false;
  m.receiveShadow = false;
  p.add(m);
  return m;
}

// Recessed 3D framed window with deep outer jambs, lintel, projecting sill, mullions, glass sheen, night glow & optional shutters.
export function wins(n, gap, w, h, x, y, z, col, opts = {}) {
  const frameMat = TM.m('plain', 0x1b1024);
  const trimMat = TM.m('concrete', opts.trim || 0xdcd2be);
  const darkGlassMat = TM.m('plain', col || 0x3b87a6);
  const sheenDayMat = TM.m('plain', 0xa6e5f2);
  const nm = getNightMats();
  const litGlassMat = opts.tone === 'cool' ? nm.winCool : nm.winWarm;
  const shutterMat = opts.shutterColor ? TM.m('plain', opts.shutterColor) : null;
  const ry = opts.ry || 0;
  const depth = 0.16;

  for (let i = 0; i < n; i++) {
    const off = (i - (n - 1) / 2) * gap;
    const wg = new THREE.Group();
    if (ry) {
      wg.position.set(x + Math.cos(ry) * off, y, z - Math.sin(ry) * off);
      wg.rotation.y = ry;
    } else {
      wg.position.set(x + off, y, z);
    }
    scene.add(wg);

    // Deterministic ~68% lit ratio across neighborhoods so nights look warm & lived-in (zero extra draw calls!)
    const hash = Math.abs(Math.round(x * 7 + y * 5 + z * 11 + i * 17)) % 10;
    const isLit = opts.lit !== undefined ? !!opts.lit : hash < 7;
    const glassMat = isLit ? litGlassMat : darkGlassMat;
    const sheenMat = isLit ? nm.winSheen : sheenDayMat;

    // Deep dark recessed back panel + slightly recessed tinted/glowing glass
    trimBox(wg, w + 0.08, h + 0.08, 0.04, frameMat, 0, 0, -0.02);
    trimBox(wg, w - 0.04, h - 0.04, 0.03, glassMat, 0, 0, 0.01);
    trimBox(wg, w * 0.22, h * 0.78, 0.02, sheenMat, -w * 0.26, 0.02, 0.025);

    // Thin center mullions (tucked inside frame depth)
    trimBox(wg, 0.07, h, 0.05, trimMat, 0, 0, 0.04);
    trimBox(wg, w, 0.07, 0.05, trimMat, 0, 0.05, 0.04);

    // Projecting 3D outer reveal jambs + top lintel + sill (creates real recessed shadow pocket!)
    const jw = 0.12;
    trimBox(wg, jw, h + 0.22, depth, trimMat, -w / 2 - jw * 0.45, 0, depth * 0.42);
    trimBox(wg, jw, h + 0.22, depth, trimMat, w / 2 + jw * 0.45, 0, depth * 0.42);
    trimBox(wg, w + jw * 2.2, 0.15, depth + 0.06, trimMat, 0, h / 2 + 0.07, depth * 0.48);
    trimBox(wg, w + jw * 2.5, 0.16, depth + 0.12, trimMat, 0, -h / 2 - 0.07, depth * 0.62);

    // Optional louvered shutters for residential homes
    if (shutterMat) {
      const sw = Math.min(0.38, w * 0.28);
      trimBox(wg, sw, h + 0.06, 0.07, shutterMat, -w / 2 - jw - sw * 0.52, 0, 0.05);
      trimBox(wg, sw, h + 0.06, 0.07, shutterMat, w / 2 + jw + sw * 0.52, 0, 0.05);
    }
  }
}

// Recessed 3D doorway with projecting frame jambs, lintel, inset panel, knob & entry step.
export function door(x, y, z, col, opts = {}) {
  const frameMat = TM.m('plain', 0x1b1024);
  const trimMat = TM.m('concrete', opts.trim || 0xdcd2be);
  const panelMat = TM.m('plain', col || 0x6e4226);
  const knobMat = TM.m('plain', 0xf9c74f);
  const glassMat = TM.m('plain', 0x4ba8bd);
  const dy = y || 1.15;
  const dw = opts.w || 1.24;
  const dh = opts.h || 2.18;

  const dg = new THREE.Group();
  dg.position.set(x, dy, z);
  if (opts.ry) dg.rotation.y = opts.ry;
  scene.add(dg);

  // Recessed interior dark frame + inset wooden/painted door slab
  trimBox(dg, dw + 0.1, dh + 0.08, 0.05, frameMat, 0, 0, -0.02);
  trimBox(dg, dw, dh, 0.06, panelMat, 0, -0.02, 0.01);
  // Subtle upper window pane or raised panel + brass handle
  if (opts.glassTop) {
    trimBox(dg, dw * 0.62, dh * 0.28, 0.03, glassMat, 0, dh * 0.24, 0.045);
  } else {
    trimBox(dg, dw * 0.64, dh * 0.34, 0.03, frameMat, 0, dh * 0.20, 0.04);
    trimBox(dg, dw * 0.58, dh * 0.30, 0.035, panelMat, 0, dh * 0.20, 0.045);
  }
  trimBox(dg, 0.12, 0.16, 0.09, knobMat, dw * 0.32, -0.06, 0.07);

  // Projecting 3D jambs + top lintel + base step
  const jw = 0.14, depth = 0.22;
  trimBox(dg, jw, dh + 0.18, depth, trimMat, -dw / 2 - jw * 0.45, 0.02, depth * 0.45);
  trimBox(dg, jw, dh + 0.18, depth, trimMat, dw / 2 + jw * 0.45, 0.02, depth * 0.45);
  trimBox(dg, dw + jw * 2.3, 0.18, depth + 0.08, trimMat, 0, dh / 2 + 0.08, depth * 0.55);
  trimBox(dg, dw + 0.55, 0.16, 0.56, trimMat, 0, -dh / 2 + 0.02, 0.26);
}

export const HG = new THREE.ConeGeometry(1, 1, 4);
HG.rotateY(PI / 4);

export function hip(w, d, h, col, x, y, z, tex = 'metalr') {
  const m = new THREE.Mesh(HG, TM.m(tex, col));
  m.scale.set(w / 1.414, h, d / 1.414);
  m.position.set(x, y + h / 2, z);
  m.castShadow = true;
  m.receiveShadow = true;
  m.add(new THREE.LineSegments(new THREE.EdgesGeometry(HG), EM));
  scene.add(m);
  return m;
}

export function lot(cx, cz, w, d, n) {
  plane(w, d, 'concrete', 0xc9bca2, cx, 0.07, cz);
  NOGO.push({ x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2 });
  // Crisp painted parking stalls + wheel stops
  for (let i = 0; i < n; i++) {
    const sx = cx - w / 2 + 1.5 + i * (w - 3) / Math.max(1, n - 1);
    plane(0.18, 3.6, 'plain', 0xe6decb, sx, 0.095, cz - d / 2 + 2.3);
  }
}

export function inst(geo, col, list, shadow) {
  const m = new THREE.InstancedMesh(geo, new THREE.MeshToonMaterial({ color: col }), list.length);
  const d = new THREE.Object3D();
  list.forEach((p, i) => {
    d.position.set(p[0], p[1], p[2]);
    d.scale.set(p[3], p[4], p[3]);
    d.rotation.y = p[5] || 0;
    d.updateMatrix();
    m.setMatrixAt(i, d.matrix);
  });
  m.castShadow = shadow !== 0;
  m.receiveShadow = true;
  scene.add(m);
  return m;
}

export function spans(a, b, gap) {
  let cur = a;
  const o = [];
  for (const c of XS) {
    if (c - gap > cur) o.push([cur, c - gap]);
    cur = Math.max(cur, c + gap);
  }
  o.push([cur, b]);
  return o;
}
