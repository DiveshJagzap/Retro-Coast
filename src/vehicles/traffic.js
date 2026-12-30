import { KEY_LENTO } from '../data/key-lento/index.js';
import { PI, pick, rnd } from '../core/util.js';
import { P } from '../player/player.js';
import { veh } from './models.js';
import { Veh } from './vehicles.js';

export const Traffic = {
  populate(cfg = KEY_LENTO.spawns.traffic, area = KEY_LENTO) {
    const curveZ = area.roads.highway.curveZ || (() => 0);
    const wx = cfg.wrapX || 280;
    cfg.lanes.forEach(lane => {
      const span = (wx * 1.85) / Math.max(1, lane.count);
      for (let i = 0; i < lane.count; i++) {
        const t = pick(cfg.types);
        const sx = -wx * 0.92 + i * span + rnd(-18, 18);
        const sz = curveZ(sx) + lane.z;
        const v = veh(
          t,
          sx,
          sz,
          lane.dir > 0 ? PI / 2 : -PI / 2,
          t === 'frosty' ? undefined : pick(cfg.colors)
        );
        Object.assign(v, { ai: 1, dir: lane.dir, lane: lane.z, ls: lane.speed, bt: 0, sp: 0, wrapX: wx, curveZ });
      }
    });
  },
  update(dt) {
    const T = Veh.list.concat(P);
    for (const v of Veh.list) {
      if (!v.ai) continue;
      if (v.drv || v.wrecked) { v.ai = 0; continue; }
      const curveZ = v.curveZ || KEY_LENTO.highwayZ || (() => 0);
      let b = 0;
      for (const o of T) {
        if (o === v) continue;
        const dx = (o.x - v.x) * v.dir;
        if (dx > 0 && dx < 10 + v.sp * 0.7 && Math.abs(o.z - v.z) < 2.6) { b = 1; break; }
      }
      v.bt = b ? v.bt + dt : 0;
      if (v.bt > 5) {
        v.lane = v.dir > 0 ? (v.lane < 4 ? 6.7 : 2.85) : (v.lane > -4 ? -6.7 : -2.85);
        v.bt = 0;
      }
      v.sp = b ? Math.max(0, v.sp - 9 * dt) : Math.min(v.ls * 1.05, v.sp + 5 * dt);
      const targetZ = curveZ(v.x + v.dir * 2.5) + v.lane;
      v.vx = v.dir * v.sp;
      v.vz = (targetZ - v.z) * 2.4;
      if (Math.hypot(v.vx, v.vz) > 0.4) v.h = Math.atan2(v.vx, v.vz);
      const wx = v.wrapX || 280;
      if (v.dir > 0 && v.x > wx) { v.x = -wx; v.z = curveZ(v.x) + v.lane; }
      if (v.dir < 0 && v.x < -wx) { v.x = wx; v.z = curveZ(v.x) + v.lane; }
    }
  }
};
