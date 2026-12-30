import { KEY_LENTO } from '../data/key-lento/index.js';
import { $ } from '../core/util.js';
import { P } from '../player/player.js';
import { LM, outline } from '../world/geometry.js';
import { GPS } from './gps.js';
import { Wanted } from '../game/wanted.js';

const SCALE = 0.5, OX = 190, OY = 90;

export const MM = {
  off: null,
  build(area = KEY_LENTO) {
    const c = document.createElement('canvas');
    c.width = OX * 2; c.height = OY * 2;
    const g = c.getContext('2d');
    const T = (x, z) => [x * SCALE + OX, z * SCALE + OY];
    g.fillStyle = '#2fb5a8'; g.fillRect(0, 0, c.width, c.height);
    const poly = (pts, col) => {
      g.fillStyle = col; g.beginPath();
      pts.forEach((p, i) => { const q = T(p[0], p[1]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); });
      g.fill();
    };
    poly(outline(() => 1, 0), '#f0d58f');
    poly(outline(area.island.grassFn, 0), '#68ad3f');

    g.fillStyle = '#5b5967';
    const r = (x, z, w, d) => { const q = T(x - w / 2, z - d / 2); g.fillRect(q[0], q[1], Math.max(1, w * SCALE), Math.max(1, d * SCALE)); };
    const hw = area.roads.highway, curveZ = hw.curveZ || (() => hw.z || 0);
    const xMin = hw.xMin ?? -hw.length / 2, xMax = hw.xMax ?? hw.length / 2;
    g.strokeStyle = '#5b5967'; g.lineWidth = Math.max(2, hw.width * SCALE); g.lineCap = 'butt';
    g.beginPath();
    for (let x = xMin; x <= xMax; x += 8) { const q = T(x, curveZ(x)); x === xMin ? g.moveTo(q[0], q[1]) : g.lineTo(q[0], q[1]); }
    g.stroke();

    area.roads.crossStreets.forEach(cs => r(cs.x, cs.z, cs.width, cs.length));
    area.roads.coastalRoads.forEach(cr => r(cr.x, cr.z, cr.length, cr.width));
    area.roads.bridges.forEach(b => r(b.x, b.z, b.length, b.width));
    if (area.landmarks.marina.boatYard) { const by = area.landmarks.marina.boatYard; g.fillStyle = '#c4beb0'; r(by.x, by.z, by.w, by.d); }
    if (area.landmarks.dropZone) {
      const dz = area.landmarks.dropZone, q = T(dz.x, dz.z);
      g.strokeStyle = dz.mapColor || '#ff5fa2'; g.lineWidth = 2; g.beginPath(); g.arc(q[0], q[1], dz.r * SCALE, 0, Math.PI * 2); g.stroke();
    }
    g.fillStyle = '#8c6236';
    area.landmarks.marina.piers.forEach(p => r(p.x, p.z, p.w, p.d));
    const sp = area.landmarks.seaplanePier.pier; r(sp.x, sp.z, sp.w, sp.d);
    const fh = area.landmarks.fishHouse; r(fh.x, fh.z, fh.deckW, fh.deckD);
    LM.forEach(l => {
      const q = T(l[0], l[1]);
      g.fillStyle = '#1b1024'; g.fillRect(q[0] - 2.5, q[1] - 2.5, 5, 5);
      g.fillStyle = l[2]; g.fillRect(q[0] - 1.5, q[1] - 1.5, 3, 3);
    });
    this.off = c;
    this.ctx = $('mm').getContext('2d');
  },
  draw() {
    const g = this.ctx;
    g.fillStyle = '#2fb5a8'; g.fillRect(0, 0, 104, 104);
    g.drawImage(this.off, Math.round(52 - (P.x * SCALE + OX)), Math.round(52 - (P.z * SCALE + OY)));

    GPS.update(P.x, P.z);
    if (GPS.target && GPS.route.length >= 2) {
      const toMM = (wx, wz) => [52 + (wx - P.x) * SCALE, 52 + (wz - P.z) * SCALE];
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath();
      GPS.route.forEach((pt, i) => { const q = toMM(pt.x, pt.z); i === 0 ? g.moveTo(q[0], q[1]) : g.lineTo(q[0], q[1]); });
      g.strokeStyle = '#1b1024'; g.lineWidth = 4.5; g.stroke();
      g.strokeStyle = '#ff5fa2'; g.lineWidth = 2.5; g.stroke();
      g.restore();

      const tq = toMM(GPS.target.x, GPS.target.z);
      const wx = Math.max(7, Math.min(97, tq[0])), wy = Math.max(7, Math.min(97, tq[1]));
      g.fillStyle = '#1b1024'; g.fillRect(wx - 4, wy - 4, 8, 8);
      g.fillStyle = '#ff5fa2'; g.fillRect(wx - 2.5, wy - 2.5, 5, 5);

      g.fillStyle = '#1b1024'; g.fillRect(62, 87, 40, 14);
      g.fillStyle = '#f4efe6'; g.font = '700 9px "Courier New",monospace';
      g.textAlign = 'right'; g.fillText(`${GPS.distanceTo(P.x, P.z)}m`, 99, 97); g.textAlign = 'left';
    } else if (GPS.arrivedFlash > Date.now()) {
      g.fillStyle = '#1b1024'; g.fillRect(20, 84, 64, 15);
      g.fillStyle = '#5ee88b'; g.font = '700 9px "Courier New",monospace';
      g.textAlign = 'center'; g.fillText('ARRIVED!', 52, 95); g.textAlign = 'left';
    }

    if (Wanted.stars > 0) {
      const toMM = (wx, wz) => [52 + (wx - P.x) * SCALE, 52 + (wz - P.z) * SCALE];
      const strobe = ((Date.now() / 180) | 0) % 2;
      const drawBlip = (wx, wz, sz) => {
        const q = toMM(wx, wz);
        if (q[0] < 3 || q[0] > 101 || q[1] < 3 || q[1] > 101) return;
        g.fillStyle = '#1b1024';
        g.fillRect(q[0] - sz - 1, q[1] - sz - 1, (sz + 1) * 2, (sz + 1) * 2);
        g.fillStyle = strobe ? '#ff3b30' : '#2a6fdb';
        g.fillRect(q[0] - sz, q[1] - sz, sz * 2, sz * 2);
      };
      for (const o of Wanted.officers) if (o.active) drawBlip(o.x, o.z, 2);
      for (const c of Wanted.cruisers) if (c.active) drawBlip(c.x, c.z, 3);
    }

    g.save(); g.translate(52, 52); g.rotate(Math.PI - P.yaw);
    g.fillStyle = '#1b1024'; g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 5); g.lineTo(-5, 5); g.fill();
    g.fillStyle = '#f4efe6'; g.beginPath(); g.moveTo(0, -4); g.lineTo(2.5, 2.5); g.lineTo(-2.5, 2.5); g.fill();
    g.restore();
    g.fillStyle = '#f4efe6'; g.fillRect(3, 3, 12, 12); g.fillStyle = '#1b1024'; g.fillText('N', 6, 13);
  }
};
