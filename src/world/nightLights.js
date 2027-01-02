import * as THREE from 'three';

// Stage 5 + Stage 25: Automatic Day/Night World Illumination
// - Zero extra PointLights: uses shared emissive-style BasicMaterials and instanced additive glow pools.
// - Smooth dusk/dawn activation for street lamps, vehicle headlights/taillights,
//   building window glow (warm residential & cool commercial), neon shop signs, and marina turquoise dock lights.

function makeRadialGlow(inner, mid, outer) {
  const S = 64;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(S / 2, S / 2, 2, S / 2, S / 2, S / 2);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.48, mid);
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

function makeBeamTex() {
  const W = 64, H = 64;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d');
  const grad = g.createLinearGradient(0, H / 2, W, H / 2);
  grad.addColorStop(0, 'rgba(255,244,185,0.68)');
  grad.addColorStop(0.5, 'rgba(255,234,150,0.28)');
  grad.addColorStop(1, 'rgba(255,220,120,0)');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(0, H * 0.34);
  g.lineTo(W, 0);
  g.lineTo(W, H);
  g.lineTo(0, H * 0.66);
  g.closePath();
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.needsUpdate = true;
  return t;
}

let _mats = null;
let _neonTex = null;
const _neonMatCache = new Map();
const _beamMeshes = [];
const _lampGlowMeshes = [];
const _dockGlowMeshes = [];
const _neonGlowMeshes = [];
const _signMats = [];
const _cTmpA = new THREE.Color();
const _cTmpB = new THREE.Color();

function lerpColor(mat, dayHex, nightHex, t) {
  if (!mat || !mat.color) return;
  _cTmpA.setHex(dayHex);
  _cTmpB.setHex(nightHex);
  mat.color.copy(_cTmpA).lerp(_cTmpB, t);
}

export function getNightMats() {
  if (_mats) return _mats;
  _neonTex = makeRadialGlow('rgba(255,255,255,0.82)', 'rgba(255,255,255,0.34)', 'rgba(255,255,255,0)');
  _mats = {
    lampGlow: new THREE.MeshBasicMaterial({
      map: makeRadialGlow('rgba(255,234,155,0.62)', 'rgba(255,205,105,0.26)', 'rgba(255,180,75,0)'),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    }),
    lampHead: new THREE.MeshBasicMaterial({ color: 0xe6d699 }),
    dockGlow: new THREE.MeshBasicMaterial({
      map: makeRadialGlow('rgba(46,230,168,0.72)', 'rgba(46,230,168,0.28)', 'rgba(46,230,168,0)'),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    }),
    dockHead: new THREE.MeshBasicMaterial({ color: 0x269e7d }),
    winWarm: new THREE.MeshBasicMaterial({ color: 0x3b87a6 }),
    winCool: new THREE.MeshBasicMaterial({ color: 0x3b87a6 }),
    winSheen: new THREE.MeshBasicMaterial({ color: 0xa6e5f2 }),
    beam: new THREE.MeshBasicMaterial({
      map: makeBeamTex(),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    }),
    headlight: new THREE.MeshBasicMaterial({ color: 0xe6d699 }),
    taillight: new THREE.MeshBasicMaterial({ color: 0x992020 }),
    brake: new THREE.MeshBasicMaterial({ color: 0xff3b30 }),
    reverse: new THREE.MeshBasicMaterial({ color: 0xf4f4f0 }),
    brakeGlow: new THREE.MeshBasicMaterial({
      map: makeRadialGlow('rgba(255,58,48,0.62)', 'rgba(255,40,30,0.24)', 'rgba(255,20,20,0)'),
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  };
  return _mats;
}

export function getNeonGlowMat(hex = 0xff5fa2) {
  getNightMats();
  const key = typeof hex === 'string' ? new THREE.Color(hex).getHex() : (hex | 0);
  if (_neonMatCache.has(key)) return _neonMatCache.get(key);
  const m = new THREE.MeshBasicMaterial({
    map: _neonTex,
    color: key,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  _neonMatCache.set(key, m);
  return m;
}

export function clearNightRefs() {
  _beamMeshes.length = 0;
  _lampGlowMeshes.length = 0;
  _dockGlowMeshes.length = 0;
  _neonGlowMeshes.length = 0;
  _signMats.length = 0;
}

export function registerBeamMesh(mesh) {
  _beamMeshes.push(mesh);
  return mesh;
}

export function registerLampGlow(mesh) {
  _lampGlowMeshes.push(mesh);
  return mesh;
}

export function registerDockGlow(mesh) {
  _dockGlowMeshes.push(mesh);
  return mesh;
}

export function registerNeonGlow(mesh) {
  _neonGlowMeshes.push(mesh);
  return mesh;
}

export function registerSignMat(mat) {
  _signMats.push(mat);
  return mat;
}

export function getNightRefCounts() {
  return {
    beams: _beamMeshes.length,
    lampGlows: _lampGlowMeshes.length,
    dockGlows: _dockGlowMeshes.length,
    neonGlows: _neonGlowMeshes.length,
    neonMats: _neonMatCache.size,
    signMats: _signMats.length
  };
}

// Active full-brightness night window: hour >= 18 || hour < 6.
export function isNightHour(h) {
  const hr = ((h % 24) + 24) % 24;
  return hr >= 18 || hr < 6;
}

export function getPeriodName(h) {
  const hr = ((h % 24) + 24) % 24;
  if (hr >= 5.5 && hr < 7.5) return 'DAWN';
  if (hr >= 7.5 && hr < 11) return 'MORNING';
  if (hr >= 11 && hr < 16.5) return 'DAY';
  if (hr >= 16.5 && hr < 19) return 'SUNSET';
  return 'NIGHT';
}

// Smooth transition ramps into dusk (17.0 -> 18.0) and out of dawn (6.0 -> 7.0).
export function computeNightFactor(h) {
  const hr = ((h % 24) + 24) % 24;
  if (hr >= 18 || hr < 6) return 1;
  if (hr >= 17.0 && hr < 18) return (hr - 17.0);
  if (hr >= 6 && hr < 7.0) return 1 - (hr - 6);
  return 0;
}

export function updateNightLights(h) {
  const amt = computeNightFactor(h);
  const mats = getNightMats();

  mats.lampGlow.opacity = amt * 0.82;
  mats.dockGlow.opacity = amt * 0.85;
  mats.beam.opacity = amt * 0.88;

  lerpColor(mats.lampHead, 0xd8ca94, 0xfff8c8, amt);
  lerpColor(mats.dockHead, 0x1d8a72, 0x4dffbe, amt);
  lerpColor(mats.headlight, 0xe8dba4, 0xffffff, amt);
  lerpColor(mats.taillight, 0x992020, 0xff4238, amt);

  // Building windows shift smoothly from cool coastal blue glass to warm amber / cool shop glow at dusk
  lerpColor(mats.winWarm, 0x3b87a6, 0xffd67a, amt);
  lerpColor(mats.winCool, 0x3b87a6, 0xa8efff, amt);
  lerpColor(mats.winSheen, 0xa6e5f2, 0xfff5d4, amt);

  // Cached neon sign halo opacity
  const neonOp = amt * 0.72;
  _neonMatCache.forEach(m => { m.opacity = neonOp; });

  const show = amt > 0.02;
  for (let i = 0; i < _beamMeshes.length; i++) _beamMeshes[i].visible = show;
  for (let i = 0; i < _lampGlowMeshes.length; i++) _lampGlowMeshes[i].visible = show;
  for (let i = 0; i < _dockGlowMeshes.length; i++) _dockGlowMeshes[i].visible = show;
  for (let i = 0; i < _neonGlowMeshes.length; i++) _neonGlowMeshes[i].visible = show;
  return amt;
}
