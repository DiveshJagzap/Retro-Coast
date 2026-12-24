import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Q } from '../src/config/quality.js';
import { N, D, G, DAWN, STOPS } from '../src/config/lighting.js';
import { computeOrthoBasis, snapTargetToGrid } from '../src/camera/pixelSnap.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0;
function check(name, fn) {
  fn();
  passed++;
  console.log(`PASS ${name}`);
}

check('quality tiers define integer pixel sizes and valid shadow maps', () => {
  assert.deepEqual(Object.keys(Q), ['HIGH', 'MEDIUM', 'LOW']);
  assert.equal(Q.HIGH.px, 2);
  assert.equal(Q.MEDIUM.px, 3);
  assert.equal(Q.LOW.px, 4);
  for (const [k, v] of Object.entries(Q)) {
    assert.ok(Number.isInteger(v.px) && v.px >= 2, `${k}.px invalid`);
    assert.ok(Number.isInteger(v.sh) && v.sh >= 256, `${k}.sh invalid`);
  }
});

check('lighting stops use purple-tinted shadow ground bounce (never gray/black)', () => {
  for (const [label, stop] of [['N', N], ['D', D], ['G', G], ['DAWN', DAWN]]) {
    assert.equal(stop.length, 6, `${label} must have 6 entries`);
    const hex = stop[5];
    const r = (hex >> 16) & 255;
    const g = (hex >> 8) & 255;
    const b = hex & 255;
    assert.ok(b > g && r > g, `${label} shadow 0x${hex.toString(16)} must lean purple (r=${r}, g=${g}, b=${b})`);
    assert.ok(hex !== 0x000000 && !(r === g && g === b), `${label} shadow must not be pure gray/black`);
  }
  assert.equal(STOPS[0][0], 0);
  assert.equal(STOPS[STOPS.length - 1][0], 24);
});

check('ortho basis is orthonormal', () => {
  const { rx, ry, rz, ux, uy, uz } = computeOrthoBasis(28, 34, 28);
  const rLen = Math.hypot(rx, ry, rz);
  const uLen = Math.hypot(ux, uy, uz);
  const dot = rx * ux + ry * uy + rz * uz;
  assert.ok(Math.abs(rLen - 1) < 1e-9, `rLen=${rLen}`);
  assert.ok(Math.abs(uLen - 1) < 1e-9, `uLen=${uLen}`);
  assert.ok(Math.abs(dot) < 1e-9, `dot=${dot}`);
});

check('snapTargetToGrid snaps to exact integer pixel increments with zero drift', () => {
  const b = computeOrthoBasis(28, 34, 28);
  const wppX = 0.125;
  const wppY = 0.125;
  for (let i = 0; i < 50; i++) {
    const tx = -20 + i * 0.73;
    const tz = 12 - i * 0.41;
    const s = snapTargetToGrid(tx, 0, tz, b.rx, b.ry, b.rz, b.ux, b.uy, b.uz, wppX, wppY);
    const pr = (s.x * b.rx + s.y * b.ry + s.z * b.rz) / wppX;
    const pu = (s.x * b.ux + s.y * b.uy + s.z * b.uz) / wppY;
    assert.ok(Math.abs(pr - Math.round(pr)) < 1e-7, `pr not snapped: ${pr}`);
    assert.ok(Math.abs(pu - Math.round(pu)) < 1e-7, `pu not snapped: ${pu}`);
    // Re-snapping an already snapped target must be a fixed point
    const s2 = snapTargetToGrid(s.x, s.y, s.z, b.rx, b.ry, b.rz, b.ux, b.uy, b.uz, wppX, wppY);
    assert.ok(Math.hypot(s2.x - s.x, s2.y - s.y, s2.z - s.z) < 1e-9, 'snap drift detected');
  }
});

check('textures.js defines 3-band quantized TOON_BANDS and NearestFilter MeshToonMaterial', () => {
  const src = fs.readFileSync(path.join(root, 'src/engine/textures.js'), 'utf8');
  const m = src.match(/export const TOON_BANDS = \[([^\]]+)\]/);
  assert.ok(m, 'TOON_BANDS export not found');
  const bands = m[1].split(',').map((n) => Number(n.trim()));
  assert.equal(bands.length, 3, 'TOON_BANDS must have exactly 3 bands');
  assert.ok(bands[0] > 0 && bands[0] < bands[1] && bands[1] < bands[2] && bands[2] === 255, `Invalid bands: ${bands}`);
  assert.ok(src.includes('MeshToonMaterial'), 'Must use MeshToonMaterial');
  assert.ok(src.includes('NearestFilter'), 'Must use NearestFilter');
  assert.ok(src.includes('generateMipmaps = false'), 'Must disable mipmaps on pixel textures');
});

check('renderer.js and main.css enforce crisp nearest-neighbor low-res scaling', () => {
  const rSrc = fs.readFileSync(path.join(root, 'src/engine/renderer.js'), 'utf8');
  assert.ok(rSrc.includes('antialias: false') || rSrc.includes('antialias:false'), 'antialias must be false');
  assert.ok(rSrc.includes('setPixelRatio(1)'), 'pixel ratio must be locked to 1');
  const css = fs.readFileSync(path.join(root, 'src/styles/main.css'), 'utf8');
  assert.ok(css.includes('image-rendering:pixelated'), '#gl must set image-rendering:pixelated');
  assert.ok(css.includes('image-rendering:crisp-edges'), '#gl must set image-rendering:crisp-edges');
});

console.log(`\nStage 2 checks: ${passed}/6 PASSED`);
