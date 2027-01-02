import { KEY_LENTO } from '../data/key-lento/index.js';
import { $ } from '../core/util.js';
import { P } from '../player/player.js';
import { LM, outline } from '../world/geometry.js';
import { GPS } from './gps.js';
import { Wanted } from '../game/wanted.js';
import { Missions } from '../missions/engine.js';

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

    // Mission giver markers (gold 'M') & active objective beacon
    if (Missions.built) {
      const toMM = (wx, wz) => [52 + (wx - P.x) * SCALE, 52 + (wz - P.z) * SCALE];
      if (Missions.state === 'idle') {
        for (const m of Missions.giverMarkers) {
          if (!m.mesh.visible) continue;
          const q = toMM(m.def.marker.x, m.def.marker.z);
          const mx = Math.max(8, Math.min(96, q[0])), my = Math.max(8, Math.min(96, q[1]));
          g.fillStyle = '#1b1024'; g.fillRect(mx - 5, my - 5, 10, 10);
          g.fillStyle = '#f9c74f'; g.fillRect(mx - 4, my - 4, 8, 8);
          g.fillStyle = '#1b1024'; g.font = '700 7px "Courier New",monospace';
          g.textAlign = 'center'; g.fillText('M', mx, my + 2.5); g.textAlign = 'left';
        }
      } else if (Missions.state === 'active') {
        if (Missions.extraBlips && Missions.extraBlips.length) {
          for (const b of Missions.extraBlips) {
            const bq = toMM(b.x, b.z);
            const bx = Math.max(8, Math.min(96, bq[0])), by = Math.max(8, Math.min(96, bq[1]));
            const br = b.r || 3.5;
            g.save();
            g.strokeStyle = '#1b1024'; g.lineWidth = 2.6;
            g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.stroke();
            g.strokeStyle = b.color || '#38b6ff'; g.lineWidth = 1.5;
            g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.stroke();
            g.restore();
          }
        }
        if (Missions.objective && Number.isFinite(Missions.objective.x)) {
          const q = toMM(Missions.objective.x, Missions.objective.z);
          const off = q[0] < 8 || q[0] > 96 || q[1] < 8 || q[1] > 96;
          const mx = Math.max(8, Math.min(96, q[0])), my = Math.max(8, Math.min(96, q[1]));
          const pulse = 3.5 + ((Date.now() / 160) % 2) * 1.4;
          const hex = Missions.objective.color != null ? '#' + Missions.objective.color.toString(16).padStart(6, '0') : '#2ee6a8';
          g.save();
          if (off) {
            const ang = Math.atan2(q[1] - 52, q[0] - 52);
            g.translate(mx, my);
            g.rotate(ang);
            g.fillStyle = '#1b1024';
            g.beginPath(); g.moveTo(6.5, 0); g.lineTo(-4.5, -5); g.lineTo(-4.5, 5); g.closePath(); g.fill();
            g.fillStyle = hex;
            g.beginPath(); g.moveTo(4.2, 0); g.lineTo(-3.2, -3.2); g.lineTo(-3.2, 3.2); g.closePath(); g.fill();
          } else {
            g.strokeStyle = '#1b1024'; g.lineWidth = 3;
            g.beginPath(); g.arc(mx, my, pulse, 0, Math.PI * 2); g.stroke();
            g.strokeStyle = hex; g.lineWidth = 1.6;
            g.beginPath(); g.arc(mx, my, pulse, 0, Math.PI * 2); g.stroke();
          }
          g.restore();
        }
        if (Missions.targets && Missions.targets.length) {
          for (const t of Missions.targets) {
            if (!t.active) continue;
            const q = toMM(t.x, t.z);
            if (q[0] < 4 || q[0] > 100 || q[1] < 4 || q[1] > 100) continue;
            const hex = t.color != null ? '#' + t.color.toString(16).padStart(6, '0') : '#ff5a36';
            g.fillStyle = '#1b1024'; g.fillRect(q[0] - 3.5, q[1] - 3.5, 7, 7);
            g.fillStyle = hex; g.fillRect(q[0] - 2.2, q[1] - 2.2, 4.4, 4.4);
          }
        }
      }
    }

    if (Wanted.stars > 0) {
      const toMM = (wx, wz) => [52 + (wx - P.x) * SCALE, 52 + (wz - P.z) * SCALE];
      const strobe = ((Date.now() / 180) | 0) % 2;

      // GTA 4-style translucent red/blue search circle centered on lastKnown position
      if (Wanted.lastKnown) {
        const lq = toMM(Wanted.lastKnown.x, Wanted.lastKnown.z);
        const sr = Math.max(8, (Wanted.searchRadius || 42) * SCALE);
        const searchCol = Wanted.evading
          ? (strobe ? 'rgba(214,40,40,0.16)' : 'rgba(42,111,219,0.18)')
          : 'rgba(214,40,40,0.14)';
        const strokeCol = Wanted.evading
          ? (strobe ? 'rgba(255,77,77,0.72)' : 'rgba(86,170,255,0.72)')
          : 'rgba(255,77,77,0.58)';
        g.save();
        g.beginPath();
        g.arc(lq[0], lq[1], sr, 0, Math.PI * 2);
        g.fillStyle = searchCol;
        g.fill();
        g.strokeStyle = strokeCol;
        g.lineWidth = 1.5;
        g.stroke();
        g.restore();
      }

      // GTA 5-style translucent cop vision cones
      const drawCone = (wx, wz, yaw, range, halfRad) => {
        const q = toMM(wx, wz);
        if (q[0] < -30 || q[0] > 134 || q[1] < -30 || q[1] > 134) return;
        const r = (range || 32) * SCALE;
        // Map world yaw (sin=x, cos=z) to canvas angle (0=+x, +PI/2=+y)
        const ang = Math.atan2(Math.cos(yaw), Math.sin(yaw));
        g.save();
        g.beginPath();
        g.moveTo(q[0], q[1]);
        g.arc(q[0], q[1], r, ang - halfRad, ang + halfRad);
        g.closePath();
        g.fillStyle = strobe ? 'rgba(255,77,77,0.22)' : 'rgba(86,170,255,0.22)';
        g.fill();
        g.restore();
      };
      for (const o of Wanted.officers) if (o.active) drawCone(o.x, o.z, o.yaw || 0, o.coneRange || 34, o.coneHalfRad || 1.13);
      for (const c of Wanted.cruisers) if (c.active) drawCone(c.x, c.z, c.h || 0, c.coneRange || 40, c.coneHalfRad || 0.96);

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
