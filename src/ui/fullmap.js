import { KEY_LENTO } from '../data/key-lento/index.js';
import { $ } from '../core/util.js';
import { Game } from '../game/game.js';
import { Controls } from '../input/controls.js';
import { clearInput } from '../input/input.js';
import { P } from '../player/player.js';
import { Veh } from '../vehicles/vehicles.js';
import { outline } from '../world/geometry.js';

// Stage 7: Tap-to-open full-screen retro Key Lento map overlay.
// Supports drag-to-pan, 2-finger pinch zoom, mouse wheel, +/-/CENTER buttons,
// district names, landmark icons, and live player arrow.

const DISTRICTS = [
  { name: 'DOWNTOWN',         x: -20,  z: -80 },
  { name: 'COMMERCIAL STRIP', x: 8,    z: -34 },
  { name: 'TRAILER PARK',     x: -182, z: 32 },
  { name: 'RESIDENTIAL',      x: 24,   z: 36 },
  { name: 'MARINA',           x: 158,  z: -102 },
  { name: 'SEAPLANE PIER',    x: 294,  z: -34 },
  { name: 'BEACH',            x: -95,  z: 102 }
];

const LANDMARK_ICONS = (area) => {
  const lm = area.landmarks;
  return [
    { x: lm.diner.x, z: lm.diner.z, code: 'D', col: '#d62828', label: "DOT'S" },
    { x: lm.gas.x, z: lm.gas.z, code: 'G', col: '#f9c74f', label: 'GAS' },
    { x: lm.mall.mapX, z: lm.mall.z, code: 'S', col: '#e4572e', label: 'MALL' },
    { x: lm.police.x, z: lm.police.z, code: 'P', col: '#2a4fb8', label: 'KLPD' },
    { x: lm.bar.x, z: lm.bar.z, code: 'B', col: '#7b3fa0', label: "MELODY'S" },
    { x: lm.waterTower.x, z: lm.waterTower.z, code: 'W', col: '#6b7a80', label: 'TOWER' },
    { x: lm.fruitStand.x, z: lm.fruitStand.z, code: 'F', col: '#2e9b4a', label: 'FRUIT' },
    { x: lm.fishHouse.x, z: lm.fishHouse.z, code: 'M', col: '#1fb5a8', label: "MULLET'S" },
    { x: lm.marina.mapMarker.x, z: lm.marina.mapMarker.z, code: '⚓', col: '#2ee6a8', label: 'MARINA' },
    { x: lm.seaplanePier.mapMarker.x, z: lm.seaplanePier.mapMarker.z, code: '✈', col: '#f4efe6', label: 'PIER' },
    { x: lm.dropZone.x, z: lm.dropZone.z, code: '◎', col: '#ff5fa2', label: 'DROP' },
    { x: 14, z: -15, code: '!', col: '#f9c74f', label: 'BRIAN' }
  ];
};

const MIN_ZOOM = 0.55;
const MAX_ZOOM = 4.0;

export const FullMap = {
  isOpen: false,
  wasPaused: false,
  cx: 0,
  cz: 0,
  zoom: 1.0,
  cv: null,
  ctx: null,
  bound: false,
  shorePts: null,
  grassPts: null,
  shallowsPts: null,
  icons: null,

  ensureDOM() {
    if (this.bound) return;
    this.bound = true;
    this.cv = $('fm-cv');
    this.ctx = this.cv ? this.cv.getContext('2d') : null;
    this.shallowsPts = outline(() => 1, KEY_LENTO.island.shallowsPad);
    this.shorePts = outline(() => 1, 0);
    this.grassPts = outline(KEY_LENTO.island.grassFn, 0);
    this.icons = LANDMARK_ICONS(KEY_LENTO);

    const mm = $('mm');
    if (mm) {
      mm.style.cursor = 'pointer';
      mm.title = 'Tap to open full map (M)';
      mm.addEventListener('pointerdown', e => {
        e.stopPropagation();
        if (Game.playing) this.open();
      });
    }

    const closeBtn = $('fm-close');
    if (closeBtn) closeBtn.onclick = () => this.close();
    const zin = $('fm-in');
    if (zin) zin.onclick = () => this.zoomBy(1.35);
    const zout = $('fm-out');
    if (zout) zout.onclick = () => this.zoomBy(1 / 1.35);
    const zctr = $('fm-ctr');
    if (zctr) zctr.onclick = () => this.centerOnPlayer();

    if (this.cv) this.bindGestures();
    addEventListener('resize', () => { if (this.isOpen) this.resize(); });
  },

  bindGestures() {
    const cv = this.cv;
    const ptrs = new Map();
    let lastDist = 0;

    const getPinch = () => {
      const a = [...ptrs.values()];
      if (a.length < 2) return null;
      return {
        dist: Math.hypot(a[1].x - a[0].x, a[1].y - a[0].y),
        mx: (a[0].x + a[1].x) / 2,
        my: (a[0].y + a[1].y) / 2
      };
    };

    cv.addEventListener('pointerdown', e => {
      cv.setPointerCapture(e.pointerId);
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      const p = getPinch();
      if (p) lastDist = p.dist;
    });

    cv.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId)) return;
      const prev = ptrs.get(e.pointerId);
      const dx = e.clientX - prev.x;
      const dy = e.clientY - prev.y;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });

      const p = getPinch();
      if (p && lastDist > 8) {
        this.zoomBy(p.dist / lastDist);
        lastDist = p.dist;
        return;
      }
      if (ptrs.size === 1) {
        const sc = this.pixelsPerMeter();
        this.cx = Math.max(-360, Math.min(360, this.cx - dx / sc));
        this.cz = Math.max(-180, Math.min(180, this.cz - dy / sc));
        this.draw();
      }
    });

    const end = e => {
      ptrs.delete(e.pointerId);
      if (ptrs.size < 2) lastDist = 0;
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);

    cv.addEventListener('wheel', e => {
      e.preventDefault();
      this.zoomBy(e.deltaY < 0 ? 1.18 : 1 / 1.18);
    }, { passive: false });
  },

  pixelsPerMeter() {
    const w = this.cv ? this.cv.clientWidth || 800 : 800;
    const h = this.cv ? this.cv.clientHeight || 420 : 420;
    const base = Math.min(w / 690, h / 310);
    return Math.max(0.4, base * this.zoom);
  },

  worldToScreen(wx, wz) {
    const w = this.cv.clientWidth || 800;
    const h = this.cv.clientHeight || 420;
    const sc = this.pixelsPerMeter();
    return [w / 2 + (wx - this.cx) * sc, h / 2 + (wz - this.cz) * sc];
  },

  screenToWorld(sx, sy) {
    const w = this.cv.clientWidth || 800;
    const h = this.cv.clientHeight || 420;
    const sc = this.pixelsPerMeter();
    return [this.cx + (sx - w / 2) / sc, this.cz + (sy - h / 2) / sc];
  },

  zoomBy(factor) {
    this.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.zoom * factor));
    this.draw();
  },

  centerOnPlayer() {
    this.cx = P.x;
    this.cz = P.z;
    this.zoom = Math.max(1.25, this.zoom);
    this.draw();
  },

  resize() {
    if (!this.cv || !this.ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, this.cv.clientWidth);
    const h = Math.max(1, this.cv.clientHeight);
    this.cv.width = Math.round(w * dpr);
    this.cv.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.draw();
  },

  open() {
    this.ensureDOM();
    if (this.isOpen || !Game.playing) return;
    this.isOpen = true;
    this.wasPaused = Game.paused;
    Game.paused = true;
    clearInput();
    Controls.haptic(8);
    this.cx = P.x * 0.4;
    this.cz = P.z * 0.4;
    this.zoom = 1.0;
    const el = $('fmap');
    if (el) el.style.display = 'flex';
    this.resize();
  },

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    Controls.haptic(6);
    const el = $('fmap');
    if (el) el.style.display = 'none';
    if (!this.wasPaused) Game.paused = false;
  },

  toggle() {
    if (this.isOpen) this.close();
    else this.open();
  },

  draw() {
    if (!this.isOpen || !this.cv || !this.ctx) return;
    const g = this.ctx;
    const w = this.cv.clientWidth || 800;
    const h = this.cv.clientHeight || 420;
    const sc = this.pixelsPerMeter();
    const T = (x, z) => [w / 2 + (x - this.cx) * sc, h / 2 + (z - this.cz) * sc];
    const rect = (x, z, rw, rd, col) => {
      const q = T(x - rw / 2, z - rd / 2);
      g.fillStyle = col;
      g.fillRect(q[0], q[1], Math.max(1, rw * sc), Math.max(1, rd * sc));
    };

    // Ocean backdrop + subtle retro grid
    g.fillStyle = '#1f9890';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(27,16,36,0.12)';
    g.lineWidth = 1;
    const step = 64;
    for (let x = -384; x <= 384; x += step) {
      const sx = T(x, 0)[0];
      g.beginPath(); g.moveTo(sx, 0); g.lineTo(sx, h); g.stroke();
    }
    for (let z = -256; z <= 256; z += step) {
      const sy = T(0, z)[1];
      g.beginPath(); g.moveTo(0, sy); g.lineTo(w, sy); g.stroke();
    }

    const poly = (pts, col, stroke) => {
      g.beginPath();
      pts.forEach((p, i) => { const q = T(p[0], p[1]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); });
      g.closePath();
      g.fillStyle = col;
      g.fill();
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); }
    };

    poly(this.shallowsPts, '#55d8cd');
    poly(this.shorePts, '#e8ce86', '#1b1024');
    poly(this.grassPts, '#60a63b');

    const area = KEY_LENTO;
    // Roads
    const hw = area.roads.highway;
    const curveZ = hw.curveZ || (() => 0);
    g.lineCap = 'butt';
    g.strokeStyle = '#4e4b5d';
    g.lineWidth = Math.max(3, hw.width * sc);
    g.beginPath();
    for (let x = hw.xMin; x <= hw.xMax; x += 8) {
      const q = T(x, curveZ(x));
      if (x === hw.xMin) g.moveTo(q[0], q[1]);
      else g.lineTo(q[0], q[1]);
    }
    g.stroke();

    // Yellow center line along curved highway
    g.strokeStyle = '#e8b923';
    g.lineWidth = Math.max(1, 0.9 * sc);
    g.beginPath();
    for (let x = hw.xMin; x <= hw.xMax; x += 8) {
      const q = T(x, curveZ(x));
      if (x === hw.xMin) g.moveTo(q[0], q[1]);
      else g.lineTo(q[0], q[1]);
    }
    g.stroke();

    area.roads.crossStreets.forEach(cs => rect(cs.x, cs.z, cs.width, cs.length, '#4e4b5d'));
    area.roads.coastalRoads.forEach(cr => rect(cr.x, cr.z, cr.length, cr.width, '#4e4b5d'));
    area.roads.bridges.forEach(b => rect(b.x, b.z, b.length, b.width, '#726f82'));

    // Boat yard, piers, fish house, drop zone
    const lm = area.landmarks;
    if (lm.marina.boatYard) {
      const by = lm.marina.boatYard;
      rect(by.x, by.z, by.w, by.d, '#c9bca2');
    }
    lm.marina.piers.forEach(p => rect(p.x, p.z, p.w, p.d, '#8f6137'));
    rect(lm.seaplanePier.pier.x, lm.seaplanePier.pier.z, lm.seaplanePier.pier.w, lm.seaplanePier.pier.d, '#8f6137');
    rect(lm.fishHouse.x, lm.fishHouse.z, lm.fishHouse.deckW, lm.fishHouse.deckD, '#8f6137');

    // Building footprints
    const bldg = (x, z, bw, bd, col) => rect(x, z, bw, bd, col);
    bldg(lm.diner.x, lm.diner.z, lm.diner.w, lm.diner.d, '#a83232');
    bldg(lm.gas.x, lm.gas.z, lm.gas.canopyW, lm.gas.canopyD, '#d99e2e');
    lm.mall.shops.forEach((s, i) => bldg(lm.mall.startX + i * lm.mall.spacing, lm.mall.z, lm.mall.spacing - 0.5, 8, '#3f3d4d'));
    bldg(lm.police.x, lm.police.z, lm.police.w, lm.police.d, '#2a4fb8');
    bldg(lm.bar.x, lm.bar.z, lm.bar.w, lm.bar.d, '#5d2d7e');
    lm.downtown.buildings.forEach(b => bldg(b.x, b.z, b.w, b.d, '#4a5568'));
    lm.houses.items.forEach(hs => bldg(hs.x, hs.z, hs.w, hs.d, '#8c6236'));
    lm.stiltHouses.items.forEach(sh => bldg(sh.x, sh.z, sh.deckW, sh.deckD, '#7b9c96'));
    lm.trailers.items.forEach(tr => bldg(tr.x, tr.z, 8, 4, '#c97b5d'));

    // Beach drop zone ring
    if (lm.dropZone) {
      const dz = lm.dropZone;
      const q = T(dz.x, dz.z);
      g.strokeStyle = '#ff5fa2';
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(q[0], q[1], Math.max(4, dz.r * sc), 0, Math.PI * 2);
      g.stroke();
    }

    // Subtle nearby vehicle dots
    g.fillStyle = '#f4efe6';
    for (let i = 0; i < Veh.list.length; i++) {
      const v = Veh.list[i];
      if (v === P.veh) continue;
      const q = T(v.x, v.z);
      g.fillRect(q[0] - 1.5, q[1] - 1.5, 3, 3);
    }

    // District names
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const df = Math.max(10, Math.min(16, Math.round(11 * Math.sqrt(this.zoom))));
    g.font = `700 ${df}px "Pixelify Sans","Courier New",monospace`;
    DISTRICTS.forEach(d => {
      const q = T(d.x, d.z);
      g.lineWidth = 3;
      g.strokeStyle = '#1b1024';
      g.strokeText(d.name, q[0], q[1]);
      g.fillStyle = '#f4efe6';
      g.fillText(d.name, q[0], q[1]);
    });

    // Landmark icons
    this.icons.forEach(ic => {
      const q = T(ic.x, ic.z);
      g.fillStyle = '#1b1024';
      g.fillRect(q[0] - 9, q[1] - 9, 18, 18);
      g.fillStyle = ic.col;
      g.fillRect(q[0] - 7, q[1] - 7, 14, 14);
      g.fillStyle = ic.col === '#f9c74f' || ic.col === '#f4efe6' || ic.col === '#2ee6a8' ? '#1b1024' : '#f4efe6';
      g.font = '700 10px "Courier New",monospace';
      g.fillText(ic.code, q[0], q[1] + 0.5);
    });

    // Player arrow
    const pq = T(P.x, P.z);
    g.save();
    g.translate(pq[0], pq[1]);
    g.rotate(Math.PI - P.yaw);
    g.fillStyle = '#1b1024';
    g.beginPath(); g.moveTo(0, -10); g.lineTo(7, 7); g.lineTo(-7, 7); g.closePath(); g.fill();
    g.fillStyle = '#ff5fa2';
    g.beginPath(); g.moveTo(0, -6); g.lineTo(4, 4); g.lineTo(-4, 4); g.closePath(); g.fill();
    g.restore();

    // Update zoom pill
    const zp = $('fm-zoom');
    if (zp) zp.textContent = this.zoom.toFixed(1) + '×';
  }
};
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => FullMap.ensureDOM());
  } else {
    FullMap.ensureDOM();
  }
}
