import { person, swing } from '../characters/person.js';
import { KEY_LENTO } from '../data/key-lento/index.js';
import { PI, pick, rnd } from '../core/util.js';
import { LM } from '../world/geometry.js';
import { sign } from '../world/helpers.js';

export const NPC = {
  list: [],
  build(cfg = KEY_LENTO.npcs) {
    const pal = cfg.palettes;
    const mk = (x, z, o) => {
      const g = person(Object.assign({
        skin: pick(pal.skin),
        shirt: pick(pal.shirt),
        pants: pick(pal.pants),
        hair: pick(pal.hair),
        sc: pick(pal.bodyScale),
        hat: Math.random() < 0.5 ? 1 + ((Math.random() * 3) | 0) : 0,
        hatc: pick(pal.hatColor),
        glasses: Math.random() < 0.3
      }, o || {}));
      g.position.set(x, 0.1, z);
      return g;
    };

    const curveZ = KEY_LENTO.highwayZ || (() => 0);
    const w = cfg.wanderers;
    for (let i = 0; i < w.count; i++) {
      const lz = w.sidewalkZ[i % w.sidewalkZ.length];
      const x = rnd(w.xMin, w.xMax);
      const z = curveZ(x) + lz;
      const g = mk(x, z);
      this.list.push({ g, lz, tx: rnd(w.xMin, w.xMax), idle: rnd(0, 3), sp: rnd(w.speedMin, w.speedMax), x, z, mv: 1, xMin: w.xMin, xMax: w.xMax });
    }

    cfg.standing.forEach(p => {
      const g = mk(p.x, p.z);
      g.rotation.y = rnd(-1, 1);
      this.list.push({ g, x: p.x, z: p.z, mv: 0, role: p.role });
    });

    cfg.special.forEach(sp => {
      const g = mk(sp.x, sp.z, { shirt: sp.shirt, hat: sp.hat, hatc: sp.hatColor, glasses: sp.glasses });
      g.rotation.y = 0;
      g.add(sign(sp.label, '#f4efe6', '#1b1024', 3, 0.9, 0, 3.1, 0, PI / 4));
      this.list.push({ g, x: sp.x, z: sp.z, mv: 0, id: sp.id });
      if (sp.mapColor) LM.push([sp.x, sp.z, sp.mapColor]);
    });
  },
  update(dt) {
    const curveZ = KEY_LENTO.highwayZ || (() => 0);
    for (const n of this.list) {
      if (!n.mv) continue;
      const g = n.g;
      if (n.idle > 0) { n.idle -= dt; swing(g, 0, 0); continue; }
      const d = n.tx - n.x;
      if (Math.abs(d) < 0.3) { n.idle = rnd(1, 5); n.tx = rnd(n.xMin ?? -210, n.xMax ?? 210); continue; }
      const s = Math.sign(d) * n.sp * dt;
      n.x += s;
      n.z = curveZ(n.x) + n.lz;
      g.position.x = n.x;
      g.position.z = n.z;
      g.rotation.y = d > 0 ? PI / 2 : -PI / 2;
      g.userData.ph += dt * n.sp * 4.5;
      swing(g, g.userData.ph, 0.7);
    }
  }
};
