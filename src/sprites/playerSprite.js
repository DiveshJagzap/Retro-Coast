import * as THREE from 'three';
import { cam } from '../engine/renderer.js';

const W = 16, H = 24;
const PAL = {
  '.': null,
  'O': '#1b1024',
  'H': '#6b4226',
  'h': '#432519',
  's': '#e8a878',
  'S': '#c97e53',
  't': '#f4efe6',
  'T': '#cfd2db',
  'B': '#4a2e1f',
  'j': '#2d68b8',
  'J': '#1c3e75',
  'k': '#f4efe6',
  'K': '#3c2b47',
  'e': '#1b1024'
};

const FRONT_IDLE = [
  '.....OOOOOO.....','....OHHHHHHO....','...OHHHHHhHhO...','...OhHssssHhO...',
  '...OHseSSesHO...','...OOsSSSSsOO...','....OOsSSsOO....','.OOO..OSSO..OOO.',
  'OsSsOOTttTOOOsSO','OsSsOOtTTtOOOsSO','OsSsOOtTTtOOOsSO','OsSsOOtTTtOOOsSO',
  'OsSsOOBBBBOOOsSO','OSSO.OjjjJJO.OSO','.OO..OjJ.JjO..O.','.....OjJ.JjO....',
  '.....OjJ.JjO....','.....OjJ.JjO....','.....OjJ.JjO....','.....Okk.kkO....',
  '.....OKK.KKO....','.....OOO.OOO....','................','................'
];
const FRONT_WALK1 = [
  '.....OOOOOO.....','....OHHHHHHO....','...OHHHHHhHhO...','...OhHssssHhO...',
  '...OHseSSesHO...','...OOsSSSSsOO...','....OOsSSsOO....','.OOO..OSSO..OOO.',
  'OsSsOOTttTOOOsSO','OsSsOOtTTtOOOsSO','OsSsOOtTTtOOOsSO','.OO.OOtTTtOOOsSO',
  '....OOBBBBO.OSSO','.....OjjjJJO.OO.','.....OjJ.JjO....','.....OjJ.JjO....',
  '.....Okk.JjO....','.....OKK.JjO....','.....OOO.JjO....','.........kkO....',
  '.........KKO....','.........OOO....','................','................'
];
const FRONT_WALK2 = [
  '.....OOOOOO.....','....OHHHHHHO....','...OHHHHHhHhO...','...OhHssssHhO...',
  '...OHseSSesHO...','...OOsSSSSsOO...','....OOsSSsOO....','.OOO..OSSO..OOO.',
  'OsSsOOTttTOOOsSO','OsSsOOtTTtOOOsSO','OsSsOOtTTtOOOsSO','OsSsOOtTTtOO.OO.',
  'OSSO.OBBBBO.....','.OO.OjjjJJO.....','....OjJ.JjO.....','....OjJ.JjO.....',
  '....OjJ.kkO.....','....OjJ.KKO.....','....OjJ.OOO.....','....Okk.........',
  '....OKK.........','....OOO.........','................','................'
];
const BACK_IDLE = [
  '.....OOOOOO.....','....OHHHHHHO....','...OHHHHHhHhO...','...OHHhHHhHHO...',
  '...OHHhHHhHHO...','...OhhhHHhhhO...','....OOsSSsOO....','.OOO..OSSO..OOO.',
  'OsSsOOTttTOOOsSO','OsSsOOtTTtOOOsSO','OsSsOOtTTtOOOsSO','OsSsOOtTTtOOOsSO',
  'OsSsOOBBBBOOOsSO','OSSO.OjjjJJO.OSO','.OO..OjJ.JjO..O.','.....OjJ.JjO....',
  '.....OjJ.JjO....','.....OjJ.JjO....','.....OjJ.JjO....','.....Okk.kkO....',
  '.....OKK.KKO....','.....OOO.OOO....','................','................'
];
const SIDE_IDLE = [
  '.....OOOOOO.....','....OHHHHHHO....','....OHHHhHhO....','....OHssSsHO....',
  '....OHsSseHO....','.....OsSSsO.....','......OSSO......','.....OTttTO.....',
  '.....OtSSsO.....','.....OtSsSO.....','.....OtSsSO.....','.....OtSsSO.....',
  '.....OBBBBO.....','.....OjjjJO.....','.....OjJJjO.....','.....OjJJjO.....',
  '.....OjJJjO.....','.....OjJJjO.....','.....OjJJjO.....','.....OkkkOO.....',
  '.....OKKKO......','.....OOOOO......','................','................'
];
const SIDE_WALK1 = [
  '.....OOOOOO.....','....OHHHHHHO....','....OHHHhHhO....','....OHssSsHO....',
  '....OHsSseHO....','.....OsSSsO.....','......OSSO......','.....OTttTO.....',
  '....OOTSsSOO....','...OsSOtSsSO....','...OSSO.OO.O....','....OOtTTtO.....',
  '.....OBBBBO.....','....Ojjj.jJO....','...OjjO..OjjO...','...OjjO...OjjO..',
  '..OjjO....OjjO..','..OkkO....OkkO..','..OKKO....OKKO..','..OOOO....OOOO..',
  '................','................','................','................'
];
const SIDE_WALK2 = [
  '.....OOOOOO.....','....OHHHHHHO....','....OHHHhHhO....','....OHssSsHO....',
  '....OHsSseHO....','.....OsSSsO.....','......OSSO......','.....OTttTO.....',
  '.....OOTSsSO....','.....OtSssSO....','.....OtTTtOO....','.....OtTTtO.....',
  '.....OBBBBO.....','.....OjjjjO.....','....OjjOjjO.....','....Ojj.jjO.....',
  '....Ojj.jjO.....','....Okk.kkO.....','....OKK.KKO.....','....OOOOOOO.....',
  '................','................','................','................'
];

function drawFrame(rows, flipX = false) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  for (let y = 0; y < H; y++) {
    const row = rows[y] || '';
    for (let x = 0; x < W; x++) {
      const col = PAL[row[x] || '.'];
      if (col) { g.fillStyle = col; g.fillRect(flipX ? W - 1 - x : x, y, 1, 1); }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false; tex.needsUpdate = true;
  return tex;
}

let _cache = null;
function getFrames() {
  if (_cache) return _cache;
  _cache = {
    frontIdle: drawFrame(FRONT_IDLE, false),
    frontWalk: [drawFrame(FRONT_WALK1, false), drawFrame(FRONT_WALK2, false)],
    backIdle: drawFrame(BACK_IDLE, false),
    backWalk: [drawFrame(BACK_IDLE, false), drawFrame(BACK_IDLE, true)],
    sideIdleR: drawFrame(SIDE_IDLE, false),
    sideIdleL: drawFrame(SIDE_IDLE, true),
    sideWalkR: [drawFrame(SIDE_WALK1, false), drawFrame(SIDE_WALK2, false)],
    sideWalkL: [drawFrame(SIDE_WALK1, true), drawFrame(SIDE_WALK2, true)]
  };
  return _cache;
}

export function createJasonBillboard() {
  const g = new THREE.Group(), frames = getFrames();
  const mat = new THREE.SpriteMaterial({ map: frames.frontIdle, transparent: true, alphaTest: 0.4, depthWrite: true });
  const sprite = new THREE.Sprite(mat);
  sprite.center.set(0.5, 0.08);
  sprite.scale.set(1.75, 2.6, 1);
  sprite.renderOrder = 2;
  g.add(sprite);

  const sh = new THREE.Mesh(
    new THREE.CircleGeometry(0.62, 16),
    new THREE.MeshBasicMaterial({ color: 0x2b174a, transparent: true, opacity: 0.44, depthWrite: false })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.scale.set(1.05, 0.62, 1);
  sh.position.y = 0.04;
  g.add(sh);

  g.userData = { billboard: true, sprite, frames, ph: 0 };
  return g;
}

const _camDir = new THREE.Vector3(), _camRight = new THREE.Vector3();

export function updateBillboard(g, ph, moving, yaw) {
  const u = g.userData; if (!u || !u.billboard) return;
  const f = u.frames;
  cam.getWorldDirection(_camDir); _camDir.y = 0; _camDir.normalize();
  _camRight.set(-_camDir.z, 0, _camDir.x);

  const fx = Math.sin(yaw), fz = Math.cos(yaw);
  const fwdDot = fx * _camDir.x + fz * _camDir.z;
  const rightDot = fx * _camRight.x + fz * _camRight.z;
  const step = Math.floor(ph * 1.4) & 1;

  let tex = f.frontIdle;
  if (Math.abs(rightDot) > Math.abs(fwdDot) * 0.9) {
    tex = moving ? (rightDot >= 0 ? f.sideWalkR[step] : f.sideWalkL[step]) : (rightDot >= 0 ? f.sideIdleR : f.sideIdleL);
  } else if (fwdDot > 0.25) {
    tex = moving ? f.backWalk[step] : f.backIdle;
  } else {
    tex = moving ? f.frontWalk[step] : f.frontIdle;
  }
  if (u.sprite.material.map !== tex) { u.sprite.material.map = tex; u.sprite.material.needsUpdate = true; }
  u.sprite.position.y = moving ? Math.abs(Math.sin(ph)) * 0.1 : 0;
  g.rotation.y = 0;
}
