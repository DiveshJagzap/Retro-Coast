import { KEY_LENTO } from '../data/key-lento/index.js';
import { PI, pick, rnd } from '../core/util.js';
import { P } from '../player/player.js';
import { veh } from './models.js';
import { Veh } from './vehicles.js';

export const Traffic = {
  populate(cfg = KEY_LENTO.spawns.traffic) {
    cfg.lanes.forEach(lane => {
      for (let i = 0; i < lane.count; i++) {
        const t = pick(cfg.types);
        const v = veh(
          t,
          -130 + i * 90 + rnd(-15, 15),
          lane.z,
          lane.dir > 0 ? PI / 2 : -PI / 2,
          t === 'frosty' ? undefined : pick(cfg.colors)
        );
        Object.assign(v, { ai: 1, dir: lane.dir, lane: lane.z, ls: lane.speed, bt: 0, sp: 0, wrapX: cfg.wrapX });
      }
    });
  },
  update(dt) {
    const T = Veh.list.concat(P);
    for (const v of Veh.list) {
      if (!v.ai) continue;
      if (v.drv) { v.ai = 0; continue; }
      let b = 0;
      for (const o of T) {
        if (o === v) continue;
        const dx = (o.x - v.x) * v.dir;
        if (dx > 0 && dx < 9 + v.sp * 0.7 && Math.abs(o.z - v.z) < 2.4) { b = 1; break; }
      }
      v.bt = b ? v.bt + dt : 0;
      if (v.bt > 5) {
        v.lane = v.dir > 0 ? (v.lane < 4 ? 6.7 : 2.85) : (v.lane > -4 ? -6.7 : -2.85);
        v.bt = 0;
      }
      v.sp = b ? Math.max(0, v.sp - 9 * dt) : Math.min(v.ls * 1.05, v.sp + 5 * dt);
      v.vx = v.dir * v.sp;
      v.vz = (v.lane - v.z) * 1.5;
      const wx = v.wrapX || 150;
      if (v.dir > 0 && v.x > wx) v.x = -wx;
      if (v.dir < 0 && v.x < -wx) v.x = wx;
    }
  }
};
