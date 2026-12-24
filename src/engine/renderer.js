import * as THREE from 'three';
import { Q } from '../config/quality.js';
import { Save } from '../core/save.js';
import { $ } from '../core/util.js';
import { uiSet } from '../ui/ui.js';

// antialias:false + low internal resolution + CSS image-rendering:pixelated => crisp square pixels.
export const rend = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: false, powerPreference: 'high-performance' });
rend.shadowMap.enabled = true;
rend.shadowMap.type = THREE.PCFSoftShadowMap;

export const scene = new THREE.Scene();
export const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 5, 160);
export const hemi = new THREE.HemisphereLight(0xcad8f8, 0x4f2b82, 0.58);
export const sun = new THREE.DirectionalLight(0xfff0d4, 0.78);
scene.add(hemi, sun, sun.target);

sun.castShadow = true;
sun.shadow.bias = -0.002;
sun.shadow.normalBias = 0.04;
Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 200 });

// Live render buffer dimensions used by 1-pixel camera snapping.
export const renderState = { internalW: 480, internalH: 270, px: 2 };

export function resize() {
  const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), a = w / h;
  const preset = Q[Save.d.q] || Q.HIGH;
  const px = preset.px || 2;
  const internalW = Math.max(160, Math.round(w / px));
  const internalH = Math.max(90, Math.round(h / px));

  renderState.px = px;
  renderState.internalW = internalW;
  renderState.internalH = internalH;

  rend.setPixelRatio(1);
  rend.setSize(internalW, internalH, false);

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
