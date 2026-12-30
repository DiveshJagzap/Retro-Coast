import * as THREE from 'three';
import { TD } from '../config/textures.js';

// Quantized 3-band ramp: Shadow (76), Mid-tone (168), Lit (255).
export const TOON_BANDS = [76, 168, 255];

let _gradMap = null;
export function getToonGradientMap() {
  if (_gradMap) return _gradMap;
  const data = new Uint8Array(TOON_BANDS);
  const tex = new THREE.DataTexture(data, TOON_BANDS.length, 1, THREE.LuminanceFormat, THREE.UnsignedByteType);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return (_gradMap = tex);
}

// Deterministic hash (zero Math.random speckle shimmer!).
function hash2(x, y, seed = 1) {
  let n = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function drawPattern(g, S, base, t) {
  if (t !== 'f') {
    g.fillStyle = base;
    g.fillRect(0, 0, S, S);
  } else {
    g.clearRect(0, 0, S, S);
  }

  if (t === 'a') {
    // Clean asphalt with subtle deterministic wheel-track tonal bands & fine seam blocks
    g.fillStyle = 'rgba(27,16,36,0.12)';
    for (let y = 0; y < S; y += 16) g.fillRect(0, y, S, 2);
    g.fillStyle = 'rgba(255,255,255,0.06)';
    for (let y = 0; y < S; y += 32) {
      for (let x = (y % 64 === 0 ? 0 : 12); x < S; x += 24) g.fillRect(x, y + 6, 8, 2);
    }
    g.fillStyle = 'rgba(27,16,36,0.16)';
    for (let i = 0; i < 18; i++) {
      const rx = ((hash2(i, 3, 7) * (S - 8)) | 0);
      const ry = ((hash2(i, 11, 7) * (S - 4)) | 0);
      g.fillRect(rx, ry, 4, 2);
    }
  } else if (t === 'c') {
    // Warm sidewalk/concrete slabs with clean expansion joints
    g.fillStyle = 'rgba(27,16,36,0.22)';
    for (let i = 0; i < S; i += 32) {
      g.fillRect(0, i, S, 2);
      g.fillRect(i, 0, 2, S);
    }
    g.fillStyle = 'rgba(255,248,225,0.22)';
    for (let i = 0; i < S; i += 32) {
      g.fillRect(2, i + 2, 28, 2);
      g.fillRect(i + 2, 2, 2, 28);
    }
  } else if (t === 'g') {
    // Warm, toned-down coastal grass (lets vibrant vehicles and flowering trees pop)
    g.fillStyle = '#688c49';
    for (let y = 0; y < S; y += 64) {
      g.fillRect(0, y, S, 32);
    }
    // Subtle deterministic pixel grass tufts
    for (let i = 0; i < 16; i++) {
      const tx = ((hash2(i, 1, 13) * (S - 8)) | 0) + 2;
      const ty = ((hash2(i, 5, 13) * (S - 8)) | 0) + 2;
      g.fillStyle = '#4c6d33';
      g.fillRect(tx, ty + 2, 2, 4);
      g.fillRect(tx + 4, ty + 3, 2, 3);
      g.fillStyle = '#89ab60';
      g.fillRect(tx + 2, ty, 2, 5);
    }
  } else if (t === 's') {
    // Warm sand with gentle horizontal ripple bands
    g.fillStyle = 'rgba(182,135,58,0.20)';
    for (let y = 8; y < S; y += 24) {
      g.fillRect(0, y, 42, 2);
      g.fillRect(58, y + 6, 48, 2);
    }
    g.fillStyle = 'rgba(255,246,205,0.28)';
    for (let y = 4; y < S; y += 24) {
      g.fillRect(18, y, 32, 2);
      g.fillRect(74, y + 8, 38, 2);
    }
  } else if (t === 'b') {
    // Clean running-bond brick with mortar & subtle brick variation
    for (let y = 0; y < S; y += 16) {
      const row = y / 16;
      const off = (row % 2) * 16;
      for (let x = -16; x < S + 16; x += 32) {
        const shade = hash2(x, y, 21);
        g.fillStyle = shade > 0.65 ? 'rgba(255,235,200,0.12)' : shade < 0.3 ? 'rgba(27,16,36,0.14)' : 'rgba(0,0,0,0)';
        g.fillRect(x + off + 2, y + 2, 28, 12);
      }
      g.fillStyle = 'rgba(27,16,36,0.34)';
      g.fillRect(0, y, S, 2);
      for (let x = off; x < S; x += 32) g.fillRect(x, y, 2, 16);
    }
  } else if (t === 't') {
    // Soft warm stucco siding with crisp horizontal trim bands
    g.fillStyle = 'rgba(120,96,68,0.12)';
    for (let y = 0; y < S; y += 24) g.fillRect(0, y, S, 2);
    g.fillStyle = 'rgba(255,250,235,0.18)';
    for (let y = 2; y < S; y += 24) g.fillRect(0, y, S, 2);
  } else if (t === 'm' || t === 'mr') {
    // Corrugated metal roof with crisp ribs & optional rust patches
    for (let x = 0; x < S; x += 8) {
      g.fillStyle = 'rgba(255,255,255,0.22)';
      g.fillRect(x, 0, 3, S);
      g.fillStyle = 'rgba(27,16,36,0.26)';
      g.fillRect(x + 5, 0, 3, S);
    }
    if (t === 'mr') {
      g.fillStyle = '#9e5332';
      g.fillRect(16, 12, 16, 36);
      g.fillRect(88, 68, 16, 40);
      g.fillStyle = '#b9693d';
      g.fillRect(18, 16, 12, 20);
      g.fillRect(90, 74, 12, 22);
      g.fillStyle = 'rgba(27,16,36,0.24)';
      for (let x = 16; x < 32; x += 8) g.fillRect(x + 5, 12, 3, 36);
      for (let x = 88; x < 104; x += 8) g.fillRect(x + 5, 68, 3, 40);
    }
    g.fillStyle = 'rgba(27,16,36,0.18)';
    g.fillRect(0, 62, S, 2);
  } else if (t === 'w') {
    // Warm wooden deck / siding planks
    for (let y = 0; y < S; y += 16) {
      const shade = hash2(y, 9, 31);
      g.fillStyle = shade > 0.5 ? 'rgba(255,220,165,0.12)' : 'rgba(27,16,36,0.12)';
      g.fillRect(0, y + 2, S, 12);
      g.fillStyle = 'rgba(27,16,36,0.34)';
      g.fillRect(0, y, S, 2);
      const jx = ((y * 5) % (S - 16)) + 8;
      g.fillRect(jx, y, 2, 16);
      // Small plank nail marks
      g.fillStyle = 'rgba(27,16,36,0.45)';
      g.fillRect(jx + 4, y + 5, 2, 2);
      g.fillRect(jx - 6, y + 10, 2, 2);
    }
  } else if (t === 'f') {
    // Transparent diamond chain-link fence texture
    g.strokeStyle = '#1b1024';
    g.lineWidth = 3;
    for (let i = -S; i < S * 2; i += 24) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S, S); g.stroke();
      g.beginPath(); g.moveTo(i + S, 0); g.lineTo(i, S); g.stroke();
    }
    g.strokeStyle = '#b4c0cc';
    g.lineWidth = 1.5;
    for (let i = -S; i < S * 2; i += 24) {
      g.beginPath(); g.moveTo(i, 0); g.lineTo(i + S, S); g.stroke();
      g.beginPath(); g.moveTo(i + S, 0); g.lineTo(i, S); g.stroke();
    }
  } else if (t === 'r') {
    // Clean turquoise water with crisp pixel foam wave ripples
    g.fillStyle = '#1d938a';
    for (let y = 0; y < S; y += 32) {
      g.fillRect((y % 64 === 0 ? 0 : 28), y + 14, 48, 4);
      g.fillRect((y % 64 === 0 ? 64 : 88), y + 24, 30, 3);
    }
    g.fillStyle = 'rgba(210,255,248,0.45)';
    for (let y = 6; y < S; y += 32) {
      const off = (y % 64 === 6 ? 12 : 44);
      g.fillRect(off, y, 22, 3);
      g.fillRect(off + 46, y + 12, 14, 2);
    }
  }
}

export const TM = {
  tex: {},
  mat: {},
  pixelMode: false,
  maxAnisotropy: 4,
  setAnisotropyCap(n) {
    this.maxAnisotropy = Math.max(1, Math.min(4, n || 1));
    this.setFilterMode(this.pixelMode);
  },
  applyFilter(tex, pixelMode) {
    tex.magFilter = THREE.NearestFilter;
    if (pixelMode) {
      tex.minFilter = THREE.NearestFilter;
      tex.generateMipmaps = false;
      tex.anisotropy = 1;
    } else {
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.generateMipmaps = true;
      tex.anisotropy = this.maxAnisotropy;
    }
    tex.needsUpdate = true;
  },
  setFilterMode(pixelMode) {
    this.pixelMode = Boolean(pixelMode);
    Object.values(this.tex).forEach(tex => this.applyFilter(tex, this.pixelMode));
  },
  t(k) {
    if (this.tex[k]) return this.tex[k];
    const entry = TD[k] || TD.plain;
    const [b, , t] = entry;
    const S = 128;
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');
    drawPattern(g, S, b, t);
    const x = new THREE.CanvasTexture(c);
    x.wrapS = x.wrapT = THREE.RepeatWrapping;
    this.applyFilter(x, this.pixelMode);
    return (this.tex[k] = x);
  },
  m(k, col, ds, opts) {
    const trans = opts && opts.transparent;
    const id = k + '|' + col + '|' + (ds ? 'd' : '') + '|' + (trans ? 't' : '');
    if (this.mat[id]) return this.mat[id];
    const mat = new THREE.MeshToonMaterial({
      map: this.t(k),
      gradientMap: getToonGradientMap(),
      color: col,
      side: ds || k === 'fence' ? THREE.DoubleSide : THREE.FrontSide,
      transparent: Boolean(trans || k === 'fence'),
      alphaTest: k === 'fence' ? 0.35 : 0
    });
    return (this.mat[id] = mat);
  }
};
