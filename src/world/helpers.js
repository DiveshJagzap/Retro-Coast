import * as THREE from 'three';
import { XS } from '../config/map.js';
import { PI } from '../core/util.js';
import { scene } from '../engine/renderer.js';
import { TM } from '../engine/textures.js';
import { COL, NOGO } from './geometry.js';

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
  if (o.e !== 0) {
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

// High-clarity 256px-wide retro shop sign with bold #1b1024 ink border & drop shadow.
export function sign(txt, fg, bg, w, h, x, y, z, ry) {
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
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: t })
  );
  m.position.set(x, y, z);
  m.rotation.y = ry || 0;
  m.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(w, h)), EM));
  scene.add(m);
  return m;
}

// Framed window with crisp #1b1024 outline, glass sheen & mullion crossbars.
export function wins(n, gap, w, h, x, y, z, col) {
  for (let i = 0; i < n; i++) {
    const wx = x + (i - (n - 1) / 2) * gap;
    const frame = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.18, h + 0.18), TM.m('plain', 0x1b1024));
    frame.position.set(wx, y, z);
    scene.add(frame);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), TM.m('plain', col || 0x4ba8bd));
    pane.position.set(wx, y, z + 0.02);
    scene.add(pane);
    const hl = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.25, h * 0.8), TM.m('plain', 0xa6e5f2));
    hl.position.set(wx - w * 0.28, y, z + 0.03);
    scene.add(hl);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.16, 0.24), TM.m('concrete', 0xd6cab0));
    sill.position.set(wx, y - h / 2 - 0.06, z + 0.08);
    scene.add(sill);
  }
}

export function door(x, y, z, col) {
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 2.36), TM.m('plain', 0x1b1024));
  frame.position.set(x, y || 1.15, z);
  scene.add(frame);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.18), TM.m('plain', col || 0x6e4226));
  m.position.set(x, y || 1.12, z + 0.02);
  scene.add(m);
  const knob = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.14), TM.m('plain', 0xf9c74f));
  knob.position.set(x + 0.38, y || 1.05, z + 0.04);
  scene.add(knob);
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
