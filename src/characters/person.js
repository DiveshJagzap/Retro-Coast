import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { TM } from '../engine/textures.js';
import { createJasonBillboard, updateBillboard } from '../sprites/playerSprite.js';
import { EG, EM, UB } from '../world/helpers.js';

export function person(o) {
  if (o && o.billboard) {
    const g = createJasonBillboard();
    scene.add(g);
    return g;
  }
  const g = new THREE.Group(), sc = o.sc || [1, 1, 1];
  const part = (w, h, d, col, x, y, z) => {
    const p = new THREE.Group(); p.position.set(x, y, z);
    const m = new THREE.Mesh(UB, TM.m('plain', col)); m.scale.set(w, h, d); m.position.y = -h / 2; m.castShadow = true;
    if (o.line) m.add(new THREE.LineSegments(EG, EM));
    p.add(m); g.add(p); return p;
  };
  const L = part(.3, .8, .32, o.pants, -.18, .85, 0), R = part(.3, .8, .32, o.pants, .18, .85, 0);
  [L, R].forEach(l => {
    const s = new THREE.Mesh(UB, TM.m('plain', 0x1b1024));
    s.scale.set(.32, .16, .44); s.position.set(0, -.76, .05); l.add(s);
  });
  part(.72, .8, .42, o.shirt, 0, 1.65, 0);
  const AL = part(.2, .75, .24, o.skin, -.46, 1.65, 0), AR = part(.2, .75, .24, o.skin, .46, 1.65, 0);
  part(.5, .5, .5, o.skin, 0, 2.2, 0);
  part(.54, .2, .54, o.hair, 0, 2.24, -.02);
  if (o.hat == 1) part(.6, .14, .7, o.hatc, 0, 2.38, .08);
  if (o.hat == 2) part(.9, .08, .9, o.hatc, 0, 2.3, 0);
  if (o.hat == 3) part(.58, .2, .58, o.hatc, 0, 2.46, 0);
  if (o.glasses) part(.46, .1, .06, 0x111111, 0, 2.05, .27);
  g.scale.set(.85 * sc[0], .85 * sc[1], .85 * sc[2]);
  g.userData = { L, R, AL, AR, ph: Math.random() * 6 };
  scene.add(g);
  return g;
}

export function swing(g, ph, amp, yaw = 0) {
  const u = g.userData;
  if (u && u.billboard) { updateBillboard(g, ph, amp > 0.05, yaw); return; }
  u.L.rotation.x = Math.sin(ph) * amp; u.R.rotation.x = -Math.sin(ph) * amp;
  u.AL.rotation.x = -Math.sin(ph) * amp; u.AR.rotation.x = Math.sin(ph) * amp;
}

