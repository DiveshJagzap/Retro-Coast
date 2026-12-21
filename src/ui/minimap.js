import { KEY_LENTO } from '../data/key-lento/index.js';
import { $ } from '../core/util.js';
import { P } from '../player/player.js';
import { LM, outline } from '../world/geometry.js';

export const MM = {
  off: null,
  build(area = KEY_LENTO) {
    const c = document.createElement('canvas'); c.width = 340; c.height = 150;
    const g = c.getContext('2d'), T = (x, z) => [x + 170, z + 75];
    g.fillStyle = '#2fb5a8'; g.fillRect(0, 0, 340, 150);
    const poly = (pts, col) => {
      g.fillStyle = col; g.beginPath();
      pts.forEach((p, i) => { const q = T(p[0], p[1]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); });
      g.fill();
    };
    poly(outline(() => 1, 0), '#f0d58f');
    poly(outline(area.island.grassFn, 0), '#68ad3f');

    g.fillStyle = '#5b5967';
    const r = (x, z, w, d) => { const q = T(x - w / 2, z - d / 2); g.fillRect(q[0], q[1], w, d); };
    const hw = area.roads.highway;
    r(0, hw.z, hw.length, hw.width);
    area.roads.crossStreets.forEach(cs => r(cs.x, cs.z, cs.width, cs.length));
    area.roads.coastalRoads.forEach(cr => r(cr.x, cr.z, cr.length, cr.width));
    area.roads.bridges.filter(b => !b.rotY).forEach(b => r(b.x, b.z, b.length, b.width));

    g.fillStyle = '#8c6236';
    area.landmarks.marina.piers.forEach(p => r(p.x, p.z, p.w, p.d));
    const sp = area.landmarks.seaplanePier.pier;
    r(sp.x, sp.z, sp.w, sp.d);
    const fh = area.landmarks.fishHouse;
    r(fh.x, fh.z, fh.deckW, fh.deckD);

    LM.forEach(l => {
      const q = T(l[0], l[1]);
      g.fillStyle = '#1b1024'; g.fillRect(q[0] - 3, q[1] - 3, 6, 6);
      g.fillStyle = l[2]; g.fillRect(q[0] - 2, q[1] - 2, 4, 4);
    });
    this.off = c;
    this.ctx = $('mm').getContext('2d');
  },
  draw() {
    const g = this.ctx;
    g.fillStyle = '#2fb5a8'; g.fillRect(0, 0, 104, 104);
    g.drawImage(this.off, Math.round(52 - (P.x + 170)), Math.round(52 - (P.z + 75)));
    g.save(); g.translate(52, 52); g.rotate(Math.PI - P.yaw);
    g.fillStyle = '#1b1024'; g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 5); g.lineTo(-5, 5); g.fill();
    g.fillStyle = '#f4efe6'; g.beginPath(); g.moveTo(0, -4); g.lineTo(2.5, 2.5); g.lineTo(-2.5, 2.5); g.fill();
    g.restore();
    g.fillStyle = '#f4efe6'; g.fillRect(3, 3, 12, 12); g.fillStyle = '#1b1024'; g.fillText('N', 6, 13);
  }
};
