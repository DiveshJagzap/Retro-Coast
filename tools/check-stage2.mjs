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

check('quality tiers cap pixel scale at px: 2 max with DPR caps and valid shadow maps', () => {
  assert.deepEqual(Object.keys(Q), ['HIGH', 'MEDIUM', 'LOW']);
  for (const [k, v] of Object.entries(Q)) {
    assert.equal(v.px, 2, `${k}.px must be capped at 2 (never 3 or 4)`);
    assert.ok(v.dpr >= 1 && v.dpr <= 2, `${k}.dpr invalid: ${v.dpr}`);
    assert.ok(Number.isInteger(v.sh) && v.sh >= 512, `${k}.sh invalid: ${v.sh}`);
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
    const s2 = snapTargetToGrid(s.x, s.y, s.z, b.rx, b.ry, b.rz, b.ux, b.uy, b.uz, wppX, wppY);
    assert.ok(Math.hypot(s2.x - s.x, s2.y - s.y, s2.z - s.z) < 1e-9, 'snap drift detected');
  }
});

check('textures.js defines 3-band TOON_BANDS, zero Math.random speckle, and mipmap/anisotropy mode switching', () => {
  const src = fs.readFileSync(path.join(root, 'src/engine/textures.js'), 'utf8');
  const m = src.match(/export const TOON_BANDS = \[([^\]]+)\]/);
  assert.ok(m, 'TOON_BANDS export not found');
  const bands = m[1].split(',').map((n) => Number(n.trim()));
  assert.equal(bands.length, 3, 'TOON_BANDS must have exactly 3 bands');
  assert.ok(bands[0] > 0 && bands[0] < bands[1] && bands[1] < bands[2] && bands[2] === 255, `Invalid bands: ${bands}`);
  assert.ok(!src.includes('Math.random()'), 'Procedural textures must not use Math.random() speckle noise');
  assert.ok(src.includes('LinearMipmapLinearFilter'), 'Must use LinearMipmapLinearFilter when PIXEL MODE: OFF');
  assert.ok(src.includes('NearestFilter'), 'Must keep NearestFilter on magFilter and toon ramp');
  assert.ok(src.includes('MeshToonMaterial'), 'Must use MeshToonMaterial');
});

check('renderer.js, save.js, and main.css default to crisp PIXEL MODE: OFF with pixelated .pixel-mode toggle', () => {
  const saveSrc = fs.readFileSync(path.join(root, 'src/core/save.js'), 'utf8');
  assert.ok(/pixelMode:\s*0/.test(saveSrc), 'Default pixelMode must be 0 (OFF)');
  const rSrc = fs.readFileSync(path.join(root, 'src/engine/renderer.js'), 'utf8');
  assert.ok(rSrc.includes('pixel-mode'), 'renderer must toggle pixel-mode class');
  assert.ok(rSrc.includes('setFilterMode'), 'renderer must call TM.setFilterMode');
  const css = fs.readFileSync(path.join(root, 'src/styles/main.css'), 'utf8');
  assert.ok(css.includes('#gl{') && css.includes('image-rendering:auto'), '#gl default must be image-rendering:auto');
  assert.ok(css.includes('#gl.pixel-mode{image-rendering:pixelated;image-rendering:crisp-edges}'), '#gl.pixel-mode must set pixelated/crisp-edges');
});

console.log(`\nStage 2/4 pipeline checks: ${passed}/6 PASSED`);
