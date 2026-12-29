import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { TM } from '../engine/textures.js';
import { EG, EM, UB } from '../world/helpers.js';

export function person(o = {}) {
  const g = new THREE.Group();
  const sc = o.sc || [1, 1, 1];
  const useLine = o.line !== false;

  const part = (w, h, d, col, x, y, z, parent = g, outline = useLine) => {
    const p = new THREE.Group();
    p.position.set(x, y, z);
    const m = new THREE.Mesh(UB, TM.m('plain', col));
    m.scale.set(w, h, d);
    m.position.y = -h / 2;
    m.castShadow = true;
    if (outline) m.add(new THREE.LineSegments(EG, EM));
    p.add(m);
    parent.add(p);
    return p;
  };

  // Legs: pants or shorts + skin calves + retro sneakers
  const L = part(0.3, o.shorts ? 0.44 : 0.8, 0.32, o.pants, -0.18, 0.85, 0);
  const R = part(0.3, o.shorts ? 0.44 : 0.8, 0.32, o.pants, 0.18, 0.85, 0);
  [L, R].forEach(l => {
    if (o.shorts) {
      const calf = new THREE.Mesh(UB, TM.m('plain', o.skin));
      calf.scale.set(0.24, 0.36, 0.26);
      calf.position.set(0, -0.62, 0);
      calf.castShadow = true;
      l.add(calf);
    }
    const s = new THREE.Mesh(UB, TM.m('plain', o.shoe != null ? o.shoe : 0xf4efe6));
    s.scale.set(0.32, 0.14, 0.44);
    s.position.set(0, -0.77, 0.05);
    if (useLine) s.add(new THREE.LineSegments(EG, EM));
    l.add(s);
    const sole = new THREE.Mesh(UB, TM.m('plain', 0x1b1024));
    sole.scale.set(0.33, 0.05, 0.45);
    sole.position.set(0, -0.84, 0.05);
    l.add(sole);
  });

  // Torso + belt
  part(0.72, 0.78, 0.42, o.shirt, 0, 1.65, 0);
  const belt = new THREE.Mesh(UB, TM.m('plain', o.belt != null ? o.belt : 0x3b261b));
  belt.scale.set(0.74, 0.1, 0.44);
  belt.position.set(0, 0.9, 0);
  g.add(belt);

  // Arms: tank top shows bare skin; regular shirt shows short sleeves + skin forearms
  const AL = part(0.22, o.tank ? 0.74 : 0.3, 0.25, o.tank ? o.skin : o.shirt, -0.47, 1.64, 0);
  const AR = part(0.22, o.tank ? 0.74 : 0.3, 0.25, o.tank ? o.skin : o.shirt, 0.47, 1.64, 0);
  if (!o.tank) {
    [AL, AR].forEach(a => {
      const f = new THREE.Mesh(UB, TM.m('plain', o.skin));
      f.scale.set(0.19, 0.46, 0.22);
      f.position.set(0, -0.52, 0);
      f.castShadow = true;
      if (useLine) f.add(new THREE.LineSegments(EG, EM));
      a.add(f);
    });
  }

  if (o.bag) part(0.46, 0.56, 0.24, o.bagc || 0x4b5d67, 0, 1.58, -0.32);

  // Head + eyes
  part(0.5, 0.5, 0.5, o.skin, 0, 2.2, 0);
  const eyeL = new THREE.Mesh(UB, TM.m('plain', 0x1b1024));
  eyeL.scale.set(0.08, 0.1, 0.05);
  eyeL.position.set(-0.11, 2.0, 0.255);
  g.add(eyeL);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.11;
  g.add(eyeR);

  // Hair styles: 0=short, 1=long, 2=curly/afro, 3=bald
  const hs = o.hairStyle || 0;
  if (hs !== 3) {
    part(0.55, 0.2, 0.55, o.hair, 0, 2.27, -0.02);
    if (hs === 0) part(0.54, 0.26, 0.12, o.hair, 0, 2.1, -0.22);
    if (hs === 1) part(0.58, 0.5, 0.2, o.hair, 0, 2.12, -0.21);
    if (hs === 2) part(0.66, 0.34, 0.64, o.hair, 0, 2.38, -0.03);
  }

  // Hats: 1=cap, 2=straw hat, 3=bucket/beanie, 4=police cap
  const hc = o.hatc != null ? o.hatc : 0x1b1024;
  if (o.hat === 1) {
    part(0.58, 0.16, 0.58, hc, 0, 2.38, -0.01);
    part(0.56, 0.07, 0.32, hc, 0, 2.28, 0.28);
  } else if (o.hat === 2) {
    part(0.92, 0.08, 0.92, hc, 0, 2.31, 0);
    part(0.56, 0.22, 0.56, hc, 0, 2.46, 0);
  } else if (o.hat === 3) {
    part(0.6, 0.22, 0.6, hc, 0, 2.44, 0);
  } else if (o.hat === 4) {
    part(0.62, 0.18, 0.62, 0x1f3d7a, 0, 2.4, 0);
    part(0.56, 0.07, 0.3, 0x1b1024, 0, 2.28, 0.28);
  }

  if (o.glasses) part(0.46, 0.12, 0.06, 0x1b1024, 0, 2.06, 0.26, g, false);

  g.scale.set(0.85 * sc[0], 0.85 * sc[1], 0.85 * sc[2]);
  g.userData = { L, R, AL, AR, ph: Math.random() * 6 };
  scene.add(g);
  return g;
}

export function swing(g, ph, amp) {
  const u = g.userData;
  if (!u || !u.L) return;
  u.L.rotation.x = Math.sin(ph) * amp;
  u.R.rotation.x = -Math.sin(ph) * amp;
  u.AL.rotation.x = -Math.sin(ph) * amp;
  u.AR.rotation.x = Math.sin(ph) * amp;
}
