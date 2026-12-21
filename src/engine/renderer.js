import * as THREE from 'three';
import { Q } from '../config/quality.js';
import { Save } from '../core/save.js';
import { $ } from '../core/util.js';
import { uiSet } from '../ui/ui.js';

export const rend = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: true, powerPreference: 'high-performance' });
rend.shadowMap.enabled = true;
rend.shadowMap.type = THREE.PCFSoftShadowMap;

export const scene = new THREE.Scene();
export const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 5, 140);
export const hemi = new THREE.HemisphereLight(0xdfeaff, 0x7a6a50, 0.75);
export const sun = new THREE.DirectionalLight(0xfff4dc, 1.1);
scene.add(hemi, sun, sun.target);

sun.castShadow = true;
sun.shadow.bias = -0.002;
sun.shadow.normalBias = 0.04;
Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 200 });

export function resize() {
  const w = innerWidth, h = innerHeight, a = w / h;
  rend.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5) * Q[Save.d.q].s);
  rend.setSize(w, h, false);
  const H = 19 * Save.d.fov / 100;
  cam.left = -H * a; cam.right = H * a; cam.top = H; cam.bottom = -H;
  cam.updateProjectionMatrix();
  const baseUi = Math.min(1.25, Math.max(0.68, h / 430));
  const st = document.documentElement.style;
  st.setProperty('--ui', String(baseUi * (Save.d.uiScale || 1)));
  st.setProperty('--cs', String(Save.d.cs || 1));
  $('rot').style.display = h > w ? 'flex' : 'none';
}

export function setQ(q) {
  if (!Q[q]) q = 'HIGH';
  Save.d.q = q;
  sun.shadow.mapSize.set(Q[q].sh, Q[q].sh);
  if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
  $('q').textContent = q;
  uiSet();
  resize();
  Save.store();
}

export const nextQ = () => setQ({ HIGH: 'MEDIUM', MEDIUM: 'LOW', LOW: 'HIGH' }[Save.d.q]);
