import { KEY_LENTO } from '../data/key-lento/index.js';
import { $ } from '../core/util.js';
import { Game } from '../game/game.js';
import { Controls } from '../input/controls.js';
import { clearInput } from '../input/input.js';
import { P } from '../player/player.js';
import { Veh } from '../vehicles/vehicles.js';
import { outline } from '../world/geometry.js';
import { GPS } from './gps.js';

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

const MIN_ZOOM = 0.55, MAX_ZOOM = 4.0;

export const FullMap = {
  isOpen: false, wasPaused: false, cx: 0, cz: 0, zoom: 1.0,
  cv: null, ctx: null, bound: false, shorePts: null, grassPts: null, shallowsPts: null, icons: null,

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
      mm.addEventListener('pointerdown', e => { e.stopPropagation(); if (Game.playing) this.open(); });
    }
    const bind = (id, fn) => { const el = $(id); if (el) el.onclick = fn; };
    bind('fm-close', () => this.close());
    bind('fm-in', () => this.zoomBy(1.35));
    bind('fm-out', () => this.zoomBy(1 / 1.35));
    bind('fm-ctr', () => this.centerOnPlayer());
    bind('fm-clr', () => { GPS.clear(); Controls.haptic(6); this.syncClearBtn(); this.draw(); });

    if (this.cv) this.bindGestures();
    addEventListener('resize', () => { if (this.isOpen) this.resize(); });
  },

  syncClearBtn() { const zclr = $('fm-clr'); if (zclr) zclr.style.display = GPS.target ? 'inline-block' : 'none'; },

  handleTap(clientX, clientY) {
    if (!this.cv || !this.isOpen) return;
    const rect = this.cv.getBoundingClientRect();
    const lx = clientX - rect.left, ly = clientY - rect.top;
    for (let i = 0; i < this.icons.length; i++) {
      const ic = this.icons[i], q = this.worldToScreen(ic.x, ic.z);
      if (Math.hypot(q[0] - lx, q[1] - ly) < 18) {
        GPS.setWaypoint(ic.x, ic.z, ic.label, P.x, P.z);
        Controls.haptic(10); this.syncClearBtn(); this.draw(); return;
      }
    }
    const w = this.screenToWorld(lx, ly);
    GPS.setWaypoint(w[0], w[1], 'WAYPOINT', P.x, P.z);
    Controls.haptic(8); this.syncClearBtn(); this.draw();
  },

  bindGestures() {
    const cv = this.cv, ptrs = new Map();
    let lastDist = 0, tapStart = null, dragged = false;
    const getPinch = () => {
      const a = [...ptrs.values()];
      if (a.length < 2) return null;
      return { dist: Math.hypot(a[1].x - a[0].x, a[1].y - a[0].y) };
    };
    cv.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      cv.setPointerCapture(e.pointerId);
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (ptrs.size === 1) { tapStart = { id: e.pointerId, x: e.clientX, y: e.clientY }; dragged = false; }
      else { tapStart = null; dragged = true; }
      const p = getPinch(); if (p) lastDist = p.dist;
    });
    cv.addEventListener('pointermove', e => {
      if (!ptrs.has(e.pointerId)) return;
      const prev = ptrs.get(e.pointerId), dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (tapStart && tapStart.id === e.pointerId && Math.hypot(e.clientX - tapStart.x, e.clientY - tapStart.y) > 8) dragged = true;
      const p = getPinch();
      if (p && lastDist > 8) { this.zoomBy(p.dist / lastDist); lastDist = p.dist; return; }
      if (ptrs.size === 1 && dragged) {
        const sc = this.pixelsPerMeter();
        this.cx = Math.max(-360, Math.min(360, this.cx - dx / sc));
        this.cz = Math.max(-180, Math.min(180, this.cz - dy / sc));
        this.draw();
      }
    });
    cv.addEventListener('pointerup', e => {
      const wasTap = !dragged && tapStart && tapStart.id === e.pointerId && ptrs.size === 1;
      ptrs.delete(e.pointerId);
      if (ptrs.size < 2) lastDist = 0;
      if (wasTap) this.handleTap(e.clientX, e.clientY);
      if (ptrs.size === 0) { tapStart = null; dragged = false; }
    });
    cv.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); if (ptrs.size < 2) lastDist = 0; tapStart = null; dragged = false; });
    cv.addEventListener('wheel', e => {
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 28 : e.deltaMode === 2 ? 240 : 1;
      const dx = e.deltaX * unit;
      const dy = e.deltaY * unit;
      if (!e.ctrlKey && e.deltaMode === 0 && Math.abs(dx) > 1.5) {
        // Laptop trackpad two-finger drag pans smoothly instead of jumping zoom
        const sc = this.pixelsPerMeter();
        this.cx = Math.max(-360, Math.min(360, this.cx + dx / sc));
        this.cz = Math.max(-180, Math.min(180, this.cz + dy / sc));
        this.draw();
      } else {
        // Proportional smooth zoom (handles trackpad pinch ctrlKey, 2-finger scroll, & mouse wheel)
        const sens = e.ctrlKey ? 0.01 : 0.0022;
        const factor = Math.max(0.78, Math.min(1.28, Math.exp(-dy * sens)));
        this.zoomBy(factor);
      }
    }, { passive: false });
  },

  pixelsPerMeter() {
    const w = this.cv ? this.cv.clientWidth || 800 : 800, h = this.cv ? this.cv.clientHeight || 420 : 420;
    return Math.max(0.4, Math.min(w / 690, h / 310) * this.zoom);
  },
  worldToScreen(wx, wz) {
    const w = this.cv.clientWidth || 800, h = this.cv.clientHeight || 420, sc = this.pixelsPerMeter();
    return [w / 2 + (wx - this.cx) * sc, h / 2 + (wz - this.cz) * sc];
  },
  screenToWorld(sx, sy) {
    const w = this.cv.clientWidth || 800, h = this.cv.clientHeight || 420, sc = this.pixelsPerMeter();
    return [this.cx + (sx - w / 2) / sc, this.cz + (sy - h / 2) / sc];
  },
  zoomBy(factor) { this.zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.zoom * factor)); this.draw(); },
  centerOnPlayer() { this.cx = P.x; this.cz = P.z; this.zoom = Math.max(1.25, this.zoom); this.draw(); },
  resize() {
    if (!this.cv || !this.ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, this.cv.clientWidth), h = Math.max(1, this.cv.clientHeight);
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.draw();
  },
  open() {
    this.ensureDOM();
    if (this.isOpen || !Game.playing) return;
    this.isOpen = true; this.wasPaused = Game.paused; Game.paused = true;
    clearInput(); Controls.haptic(8);
    this.cx = P.x * 0.4; this.cz = P.z * 0.4; this.zoom = 1.0;
    this.syncClearBtn();
    const el = $('fmap'); if (el) el.style.display = 'flex';
    this.resize();
  },
  close() {
    if (!this.isOpen) return;
    this.isOpen = false; Controls.haptic(6);
    const el = $('fmap'); if (el) el.style.display = 'none';
    if (!this.wasPaused) Game.paused = false;
  },
  toggle() { this.isOpen ? this.close() : this.open(); },

  draw() {
    if (!this.isOpen || !this.cv || !this.ctx) return;
    const g = this.ctx, w = this.cv.clientWidth || 800, h = this.cv.clientHeight || 420, sc = this.pixelsPerMeter();
    const T = (x, z) => [w / 2 + (x - this.cx) * sc, h / 2 + (z - this.cz) * sc];
    const rect = (x, z, rw, rd, col) => { const q = T(x - rw / 2, z - rd / 2); g.fillStyle = col; g.fillRect(q[0], q[1], Math.max(1, rw * sc), Math.max(1, rd * sc)); };

    g.fillStyle = '#1f9890'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(27,16,36,0.12)'; g.lineWidth = 1;
    for (let x = -384; x <= 384; x += 64) { const sx = T(x, 0)[0]; g.beginPath(); g.moveTo(sx, 0); g.lineTo(sx, h); g.stroke(); }
    for (let z = -256; z <= 256; z += 64) { const sy = T(0, z)[1]; g.beginPath(); g.moveTo(0, sy); g.lineTo(w, sy); g.stroke(); }

    const poly = (pts, col, stroke) => {
      g.beginPath(); pts.forEach((p, i) => { const q = T(p[0], p[1]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); });
      g.closePath(); g.fillStyle = col; g.fill();
      if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); }
    };
    poly(this.shallowsPts, '#55d8cd');
    poly(this.shorePts, '#e8ce86', '#1b1024');
    poly(this.grassPts, '#60a63b');

    const area = KEY_LENTO, hw = area.roads.highway, curveZ = hw.curveZ || (() => 0);
    g.lineCap = 'butt'; g.strokeStyle = '#4e4b5d'; g.lineWidth = Math.max(3, hw.width * sc);
    g.beginPath(); for (let x = hw.xMin; x <= hw.xMax; x += 8) { const q = T(x, curveZ(x)); x === hw.xMin ? g.moveTo(q[0], q[1]) : g.lineTo(q[0], q[1]); } g.stroke();
    g.strokeStyle = '#e8b923'; g.lineWidth = Math.max(1, 0.9 * sc);
    g.beginPath(); for (let x = hw.xMin; x <= hw.xMax; x += 8) { const q = T(x, curveZ(x)); x === hw.xMin ? g.moveTo(q[0], q[1]) : g.lineTo(q[0], q[1]); } g.stroke();

    area.roads.crossStreets.forEach(cs => rect(cs.x, cs.z, cs.width, cs.length, '#4e4b5d'));
    area.roads.coastalRoads.forEach(cr => rect(cr.x, cr.z, cr.length, cr.width, '#4e4b5d'));
    area.roads.bridges.forEach(b => rect(b.x, b.z, b.length, b.width, '#726f82'));

    const lm = area.landmarks;
    if (lm.marina.boatYard) rect(lm.marina.boatYard.x, lm.marina.boatYard.z, lm.marina.boatYard.w, lm.marina.boatYard.d, '#c9bca2');
    lm.marina.piers.forEach(p => rect(p.x, p.z, p.w, p.d, '#8f6137'));
    rect(lm.seaplanePier.pier.x, lm.seaplanePier.pier.z, lm.seaplanePier.pier.w, lm.seaplanePier.pier.d, '#8f6137');
    rect(lm.fishHouse.x, lm.fishHouse.z, lm.fishHouse.deckW, lm.fishHouse.deckD, '#8f6137');
    rect(lm.diner.x, lm.diner.z, lm.diner.w, lm.diner.d, '#a83232');
    rect(lm.gas.x, lm.gas.z, lm.gas.canopyW, lm.gas.canopyD, '#d99e2e');
    lm.mall.shops.forEach((s, i) => rect(lm.mall.startX + i * lm.mall.spacing, lm.mall.z, lm.mall.spacing - 0.5, 8, '#3f3d4d'));
    rect(lm.police.x, lm.police.z, lm.police.w, lm.police.d, '#2a4fb8');
    rect(lm.bar.x, lm.bar.z, lm.bar.w, lm.bar.d, '#5d2d7e');
    lm.downtown.buildings.forEach(b => rect(b.x, b.z, b.w, b.d, '#4a5568'));
    lm.houses.items.forEach(hs => rect(hs.x, hs.z, hs.w, hs.d, '#8c6236'));
    lm.stiltHouses.items.forEach(sh => rect(sh.x, sh.z, sh.deckW, sh.deckD, '#7b9c96'));
    lm.trailers.items.forEach(tr => rect(tr.x, tr.z, 8, 4, '#c97b5d'));
    if (lm.dropZone) {
      const q = T(lm.dropZone.x, lm.dropZone.z);
      g.strokeStyle = '#ff5fa2'; g.lineWidth = 2.5; g.beginPath(); g.arc(q[0], q[1], Math.max(4, lm.dropZone.r * sc), 0, Math.PI * 2); g.stroke();
    }

    if (GPS.target && GPS.route.length >= 2) {
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
      GPS.route.forEach((pt, i) => { const q = T(pt.x, pt.z); i === 0 ? g.moveTo(q[0], q[1]) : g.lineTo(q[0], q[1]); });
      g.strokeStyle = '#1b1024'; g.lineWidth = Math.max(5, 4.5 * Math.sqrt(this.zoom)); g.stroke();
      g.strokeStyle = '#ff5fa2'; g.lineWidth = Math.max(2.5, 2.5 * Math.sqrt(this.zoom)); g.stroke();
      g.restore();
    }

    g.fillStyle = '#f4efe6';
    for (let i = 0; i < Veh.list.length; i++) { const v = Veh.list[i]; if (v === P.veh) continue; const q = T(v.x, v.z); g.fillRect(q[0] - 1.5, q[1] - 1.5, 3, 3); }

    g.textAlign = 'center'; g.textBaseline = 'middle';
    const df = Math.max(10, Math.min(16, Math.round(11 * Math.sqrt(this.zoom))));
    g.font = `700 ${df}px "Pixelify Sans","Courier New",monospace`;
    DISTRICTS.forEach(d => { const q = T(d.x, d.z); g.lineWidth = 3; g.strokeStyle = '#1b1024'; g.strokeText(d.name, q[0], q[1]); g.fillStyle = '#f4efe6'; g.fillText(d.name, q[0], q[1]); });

    this.icons.forEach(ic => {
      const q = T(ic.x, ic.z);
      g.fillStyle = '#1b1024'; g.fillRect(q[0] - 9, q[1] - 9, 18, 18);
      g.fillStyle = ic.col; g.fillRect(q[0] - 7, q[1] - 7, 14, 14);
      g.fillStyle = ic.col === '#f9c74f' || ic.col === '#f4efe6' || ic.col === '#2ee6a8' ? '#1b1024' : '#f4efe6';
      g.font = '700 10px "Courier New",monospace'; g.fillText(ic.code, q[0], q[1] + 0.5);
    });

    if (GPS.target) {
      const wq = T(GPS.target.x, GPS.target.z);
      g.fillStyle = '#1b1024'; g.beginPath(); g.arc(wq[0], wq[1], 10, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ff5fa2'; g.beginPath(); g.arc(wq[0], wq[1], 7, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#f4efe6'; g.beginPath(); g.arc(wq[0], wq[1], 2.8, 0, Math.PI * 2); g.fill();
      const lbl = `${GPS.target.label} · ${GPS.distanceTo(P.x, P.z)}m`;
      g.font = '700 11px "Courier New",monospace';
      const tw = g.measureText(lbl).width + 12, bx = Math.max(8, Math.min(w - tw - 8, wq[0] - tw / 2)), by = Math.max(8, wq[1] - 30);
      g.fillStyle = '#1b1024'; g.fillRect(bx, by, tw, 18);
      g.fillStyle = '#f4efe6'; g.textAlign = 'center'; g.fillText(lbl, bx + tw / 2, by + 9.5);
    }

    const pq = T(P.x, P.z);
    g.save(); g.translate(pq[0], pq[1]); g.rotate(Math.PI - P.yaw);
    g.fillStyle = '#1b1024'; g.beginPath(); g.moveTo(0, -10); g.lineTo(7, 7); g.lineTo(-7, 7); g.closePath(); g.fill();
    g.fillStyle = '#ff5fa2'; g.beginPath(); g.moveTo(0, -6); g.lineTo(4, 4); g.lineTo(-4, 4); g.closePath(); g.fill();
    g.restore();

    const zp = $('fm-zoom'); if (zp) zp.textContent = this.zoom.toFixed(1) + '×';
  }
};

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => FullMap.ensureDOM());
  else FullMap.ensureDOM();
}
