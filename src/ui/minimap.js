import { KEY_LENTO } from '../data/key-lento/index.js';
import { $ } from '../core/util.js';
import { P } from '../player/player.js';
import { LM, outline } from '../world/geometry.js';

// Minimap scale: 0.5 px per metre so the full ~2x Key Lento island fits cleanly in 380x180.
const SCALE = 0.5;
const OX = 190;
const OY = 90;

export const MM = {
  off: null,
  build(area = KEY_LENTO) {
    const c = document.createElement('canvas');
    c.width = OX * 2;
    c.height = OY * 2;
    const g = c.getContext('2d');
    const T = (x, z) => [x * SCALE + OX, z * SCALE + OY];

    g.fillStyle = '#2fb5a8';
    g.fillRect(0, 0, c.width, c.height);

    const poly = (pts, col) => {
      g.fillStyle = col;
      g.beginPath();
      pts.forEach((p, i) => { const q = T(p[0], p[1]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); });
      g.fill();
    };
    poly(outline(() => 1, 0), '#f0d58f');
    poly(outline(area.island.grassFn, 0), '#68ad3f');

    // Roads
    g.fillStyle = '#5b5967';
    const r = (x, z, w, d) => {
      const q = T(x - w / 2, z - d / 2);
      g.fillRect(q[0], q[1], Math.max(1, w * SCALE), Math.max(1, d * SCALE));
    };

    const hw = area.roads.highway;
    const curveZ = hw.curveZ || (() => hw.z || 0);
    const xMin = hw.xMin ?? -hw.length / 2;
    const xMax = hw.xMax ?? hw.length / 2;
    g.strokeStyle = '#5b5967';
    g.lineWidth = Math.max(2, hw.width * SCALE);
    g.lineCap = 'butt';
    g.beginPath();
    for (let x = xMin; x <= xMax; x += 8) {
      const q = T(x, curveZ(x));
      if (x === xMin) g.moveTo(q[0], q[1]);
      else g.lineTo(q[0], q[1]);
    }
    g.stroke();

    area.roads.crossStreets.forEach(cs => r(cs.x, cs.z, cs.width, cs.length));
    area.roads.coastalRoads.forEach(cr => r(cr.x, cr.z, cr.length, cr.width));
    area.roads.bridges.forEach(b => r(b.x, b.z, b.length, b.width));

    // Boat yard pad
    if (area.landmarks.marina.boatYard) {
      const by = area.landmarks.marina.boatYard;
      g.fillStyle = '#c4beb0';
      r(by.x, by.z, by.w, by.d);
    }

    // Drop zone ring
    if (area.landmarks.dropZone) {
      const dz = area.landmarks.dropZone;
      const q = T(dz.x, dz.z);
      g.strokeStyle = dz.mapColor || '#ff5fa2';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(q[0], q[1], dz.r * SCALE, 0, Math.PI * 2);
      g.stroke();
    }

    // Piers & fish house
    g.fillStyle = '#8c6236';
    area.landmarks.marina.piers.forEach(p => r(p.x, p.z, p.w, p.d));
    const sp = area.landmarks.seaplanePier.pier;
    r(sp.x, sp.z, sp.w, sp.d);
    const fh = area.landmarks.fishHouse;
    r(fh.x, fh.z, fh.deckW, fh.deckD);

    // Landmark pins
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
    g.save(); g.translate(52, 52); g.rotate(Math.PI - P.yaw);
    g.fillStyle = '#1b1024'; g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 5); g.lineTo(-5, 5); g.fill();
    g.fillStyle = '#f4efe6'; g.beginPath(); g.moveTo(0, -4); g.lineTo(2.5, 2.5); g.lineTo(-2.5, 2.5); g.fill();
    g.restore();
    g.fillStyle = '#f4efe6'; g.fillRect(3, 3, 12, 12); g.fillStyle = '#1b1024'; g.fillText('N', 6, 13);
  }
};
