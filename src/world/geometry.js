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

export const oceanBounds = () => ({ w: KEY_LENTO.island.oceanW || 1120, d: KEY_LENTO.island.oceanD || 760 });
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

const ROAD_DATA = KEY_LENTO.roads || {};
const HWY_CFG = ROAD_DATA.highway || {};
const CROSS_STREETS = ROAD_DATA.crossStreets || [];
const COASTAL_ROADS = ROAD_DATA.coastalRoads || [];
const BRIDGES = ROAD_DATA.bridges || [];
const PAVED_LOTS = (() => {
  const lm = KEY_LENTO.landmarks || {};
  const lots = [];
  for (const k of ['diner', 'gas', 'mall', 'police', 'bar', 'downtown']) {
    if (lm[k] && lm[k].lot) lots.push(lm[k].lot);
  }
  return lots;
})();

export function surfaceAt(x, z) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return 'asphalt';
  if (elev(x, z) > 0.22) return 'wood';
  const hz = typeof HWY_CFG.curveZ === 'function' ? HWY_CFG.curveZ(x) : (HWY_CFG.z || 0);
  if (x >= (HWY_CFG.xMin ?? -292) - 2 && x <= (HWY_CFG.xMax ?? 292) + 2 && Math.abs(z - hz) <= (HWY_CFG.width || 18) * 0.5 + 2.6) {
    return 'asphalt';
  }
  for (let i = 0; i < BRIDGES.length; i++) {
    const b = BRIDGES[i];
    if (Math.abs(x - b.x) <= b.length * 0.5 + 1 && Math.abs(z - b.z) <= b.width * 0.5 + 1) return 'asphalt';
  }
  for (let i = 0; i < CROSS_STREETS.length; i++) {
    const cs = CROSS_STREETS[i];
    if (Math.abs(x - cs.x) <= cs.width * 0.5 + 2.2 && Math.abs(z - cs.z) <= cs.length * 0.5 + 1) return 'asphalt';
  }
  for (let i = 0; i < COASTAL_ROADS.length; i++) {
    const cr = COASTAL_ROADS[i];
    if (Math.abs(x - cr.x) <= cr.length * 0.5 + 1 && Math.abs(z - cr.z) <= cr.width * 0.5 + 1.8) return 'asphalt';
  }
  for (let i = 0; i < PAVED_LOTS.length; i++) {
    const lot = PAVED_LOTS[i];
    if (Math.abs(x - lot.x) <= lot.w * 0.5 + 1 && Math.abs(z - lot.z) <= lot.d * 0.5 + 1) return 'asphalt';
  }
  const a = Math.atan2(z / RZ, x / RX);
  const gFn = KEY_LENTO.island && KEY_LENTO.island.grassFn;
  if (land(x, z) && gFn && Math.hypot(x / RX, z / RZ) < gFn(a)) return 'grass';
  return 'sand';
}

