import * as THREE from 'three';

// Stage 5: Night headlights, brake/reverse taillights & cheap additive ground glow pools
// under street lamps (zero extra PointLights so mobile FPS stays smooth).

function makeRadialGlow(inner, mid, outer) {
  const S = 64;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(S / 2, S / 2, 2, S / 2, S / 2, S / 2);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.5, mid);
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
const _beamMeshes = [];
const _lampGlowMeshes = [];

export function getNightMats() {
  if (_mats) return _mats;
  _mats = {
    lampGlow: new THREE.MeshBasicMaterial({
      map: makeRadialGlow('rgba(255,234,155,0.58)', 'rgba(255,205,105,0.24)', 'rgba(255,180,75,0)'),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    }),
    lampHead: new THREE.MeshBasicMaterial({ color: 0xe6d699 }),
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

export function clearNightRefs() {
  _beamMeshes.length = 0;
  _lampGlowMeshes.length = 0;
}

export function registerBeamMesh(mesh) {
  _beamMeshes.push(mesh);
  return mesh;
}

export function registerLampGlow(mesh) {
  _lampGlowMeshes.push(mesh);
  return mesh;
}

// Active full-brightness night window: hour >= 18 || hour < 6.
export function isNightHour(h) {
  const hr = ((h % 24) + 24) % 24;
  return hr >= 18 || hr < 6;
}

// Smooth transition ramps into dusk (17.5 -> 18) and out of dawn (6 -> 6.5).
export function computeNightFactor(h) {
  const hr = ((h % 24) + 24) % 24;
  if (hr >= 18 || hr < 6) return 1;
  if (hr >= 17.5 && hr < 18) return (hr - 17.5) / 0.5;
  if (hr >= 6 && hr < 6.5) return 1 - (hr - 6) / 0.5;
  return 0;
}

export function updateNightLights(h) {
  const amt = computeNightFactor(h);
  const mats = getNightMats();
  mats.lampGlow.opacity = amt * 0.78;
  mats.beam.opacity = amt * 0.88;
  mats.lampHead.color.setHex(amt > 0.1 ? 0xfff8c8 : 0xd8ca94);
  mats.headlight.color.setHex(amt > 0.1 ? 0xffffff : 0xe8dba4);
  mats.taillight.color.setHex(amt > 0.1 ? 0xff4238 : 0x992020);

  const show = amt > 0.02;
  for (let i = 0; i < _beamMeshes.length; i++) _beamMeshes[i].visible = show;
  for (let i = 0; i < _lampGlowMeshes.length; i++) _lampGlowMeshes[i].visible = show;
  return amt;
}
