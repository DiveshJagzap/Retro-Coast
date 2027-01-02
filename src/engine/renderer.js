import * as THREE from 'three';
import { Q } from '../config/quality.js';
import { Save } from '../core/save.js';
import { $ } from '../core/util.js';
import { uiSet } from '../ui/ui.js';
import { TM } from './textures.js';

const glCanvas = $('gl');
export const rend = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: false, powerPreference: 'high-performance' });
export const renderState = { internalW: 1280, internalH: 720, px: 1, pixelMode: false, contextLost: false };
if (glCanvas && glCanvas.addEventListener) {
  glCanvas.addEventListener('webglcontextlost', e => {
    e.preventDefault();
    renderState.contextLost = true;
  }, false);
  glCanvas.addEventListener('webglcontextrestored', () => {
    renderState.contextLost = false;
    resize();
  }, false);
}
rend.shadowMap.enabled = true;
rend.shadowMap.type = THREE.PCFSoftShadowMap;
if (rend.capabilities && typeof rend.capabilities.getMaxAnisotropy === 'function') {
  TM.setAnisotropyCap(rend.capabilities.getMaxAnisotropy());
}

export const scene = new THREE.Scene();
export const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 5, 160);
export const hemi = new THREE.HemisphereLight(0xcad8f8, 0x4f2b82, 0.58);
export const sun = new THREE.DirectionalLight(0xfff0d4, 0.78);
scene.add(hemi, sun, sun.target);

sun.castShadow = true;
sun.shadow.bias = -0.0018;
sun.shadow.normalBias = 0.045;
// Snug frustum around camera gives higher shadow texel density and stable texel snapping.
export const SHADOW_SPAN = 68;
Object.assign(sun.shadow.camera, {
  left: -SHADOW_SPAN / 2,
  right: SHADOW_SPAN / 2,
  top: SHADOW_SPAN / 2,
  bottom: -SHADOW_SPAN / 2,
  near: 1,
  far: 170
});

export function resize() {
  const w = Math.max(1, Number.isFinite(innerWidth) ? innerWidth : 1);
  const h = Math.max(1, Number.isFinite(innerHeight) ? innerHeight : 1);
  const a = w / h;
  const preset = Q[Save.d.q] || Q.HIGH;
  const pixelMode = Boolean(Save.d.pixelMode);

  renderState.pixelMode = pixelMode;
  TM.setFilterMode(pixelMode);

  if (pixelMode) {
    // Retro pixel mode: capped at px: 2 max (never drops to blurry 320x180).
    const px = Math.min(2, preset.px || 2);
    const internalW = Math.max(240, Math.round(w / px));
    const internalH = Math.max(135, Math.round(h / px));
    renderState.px = px;
    renderState.internalW = internalW;
    renderState.internalH = internalH;
    rend.setPixelRatio(1);
    rend.setSize(internalW, internalH, false);
    glCanvas.classList.add('pixel-mode');
    glCanvas.style.imageRendering = 'pixelated';
  } else {
    // Default crisp sharp native mode (DPR capped at preset.dpr: 2.0 / 1.5 / 1.0).
    const dpr = Math.min(window.devicePixelRatio || 1, preset.dpr || 1.5);
    renderState.px = 1;
    renderState.internalW = Math.round(w * dpr);
    renderState.internalH = Math.round(h * dpr);
    rend.setPixelRatio(dpr);
    rend.setSize(w, h, false);
    glCanvas.classList.remove('pixel-mode');
    glCanvas.style.imageRendering = 'auto';
  }

  // Tighter orthographic zoom (14.5 vs 19) frames cars, signs, and characters clearly on phones.
  const H = 14.5 * Save.d.fov / 100;
  cam.left = -H * a;
  cam.right = H * a;
  cam.top = H;
  cam.bottom = -H;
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
