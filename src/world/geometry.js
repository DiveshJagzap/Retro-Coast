import { KEY_LENTO } from '../data/key-lento/index.js';
import { RX, RZ, shore } from '../config/map.js';
import { PI } from '../core/util.js';
import { ChunkGrid } from './chunks.js';

export const COL = [];
export const NOGO = [];
export const LM = [];
export const WALK = [];

// 128 m spatial chunk indices backed by COL and NOGO.
export const colChunks = new ChunkGrid(KEY_LENTO.chunkSize);
export const nogoChunks = new ChunkGrid(KEY_LENTO.chunkSize);

export const addCol = (c) => {
  COL.push(c);
  colChunks.insert(c);
  return c;
};

export const addNogo = (c) => {
  NOGO.push(c);
  nogoChunks.insert(c);
  return c;
};

export const queryCols = (x, z, r = 4) => (
  colChunks.items.length === COL.length ? colChunks.query(x, z, r) : COL
);

export const queryNogo = (x, z, r = 4) => (
  nogoChunks.items.length === NOGO.length ? nogoChunks.query(x, z, r) : NOGO
);

export const rebuildSpatialChunks = () => {
  colChunks.rebuild(COL);
  nogoChunks.rebuild(NOGO);
};

export const land = (x, z) => Math.hypot(x / RX, z / RZ) < shore(Math.atan2(z / RZ, x / RX));

export const outline = (k, pad) => {
  const p = [];
  for (let i = 0; i < 160; i++) {
    const a = (i / 160) * 2 * PI;
    const s = shore(a) * k(a) + pad;
    p.push([RX * s * Math.cos(a), RZ * s * Math.sin(a)]);
  }
  return p;
};

export const walk = (cx, cz, hw, hd, r, h) => WALK.push({ cx, cz, hw, hd, c: Math.cos(r), s: Math.sin(r), h });

export function elev(x, z) {
  let e = 0.12;
  for (const w of WALK) {
    const dx = x - w.cx, dz = z - w.cz;
    const lx = dx * w.c - dz * w.s, lz = dx * w.s + dz * w.c;
    if (Math.abs(lx) < w.hw && Math.abs(lz) < w.hd) e = Math.max(e, w.h);
  }
  return e;
}

export function inWalk(x, z, mh) {
  for (const w of WALK) {
    if (w.h >= mh) continue;
    const dx = x - w.cx, dz = z - w.cz;
    const lx = dx * w.c - dz * w.s, lz = dx * w.s + dz * w.c;
    if (Math.abs(lx) < w.hw && Math.abs(lz) < w.hd) return true;
  }
  return false;
}

const MAX_WX = (KEY_LENTO.island.oceanW || 1120) / 2 - 20;
const MAX_WZ = (KEY_LENTO.island.oceanD || 760) / 2 - 20;

export const drivable = (x, z) => land(x, z) || inWalk(x, z, 0.2);
export const water = (x, z) => !land(x, z) && Math.abs(x) < MAX_WX && Math.abs(z) < MAX_WZ && !inWalk(x, z, 9);

export function walkable(x, z) {
  if (land(x, z)) return true;
  for (const w of WALK) {
    const dx = x - w.cx, dz = z - w.cz;
    const lx = dx * w.c - dz * w.s, lz = dx * w.s + dz * w.c;
    if (Math.abs(lx) < w.hw && Math.abs(lz) < w.hd) return true;
  }
  return false;
}
