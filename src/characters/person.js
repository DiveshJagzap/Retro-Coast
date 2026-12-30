import * as THREE from 'three';
import { scene } from '../engine/renderer.js';
import { TM } from '../engine/textures.js';
import { addHull } from '../world/outline.js';

// Revamp A: Stylized low-poly 3D characters with tapered limbs, rounded heads, neck,
// dark shoe soles, grounded contact shadow disc, and shared inverted-hull ink silhouettes.
const _G = {};
function geo(key, maker) {
  if (!_G[key]) _G[key] = maker();
  return _G[key];
}

const SHADOW_MAT = new THREE.MeshBasicMaterial({
  color: 0x26133d,
  transparent: true,
  opacity: 0.34,
  depthWrite: false
});

function getGeos() {
  return {
    shadow:   geo('sh',  () => new THREE.CircleGeometry(0.46, 12).rotateX(-Math.PI / 2)),
    torso:    geo('tr',  () => new THREE.CylinderGeometry(0.32, 0.25, 0.68, 8)),
    pelvis:   geo('pl',  () => new THREE.CylinderGeometry(0.25, 0.23, 0.18, 8)),
    belt:     geo('bl',  () => new THREE.CylinderGeometry(0.258, 0.258, 0.085, 8)),
    buckle:   geo('bk',  () => new THREE.BoxGeometry(0.11, 0.065, 0.05)),
    collar:   geo('cl',  () => new THREE.CylinderGeometry(0.145, 0.19, 0.08, 8)),
    neck:     geo('nk',  () => new THREE.CylinderGeometry(0.085, 0.10, 0.15, 7)),
    head:     geo('hd',  () => new THREE.SphereGeometry(0.235, 10, 8)),
    ear:      geo('er',  () => new THREE.SphereGeometry(0.052, 6, 5)),
    nose:     geo('ns',  () => new THREE.SphereGeometry(0.042, 6, 5)),
    eye:      geo('ey',  () => new THREE.SphereGeometry(0.032, 6, 5)),
    brow:     geo('br',  () => new THREE.BoxGeometry(0.085, 0.025, 0.03)),
    shoulder: geo('shd', () => new THREE.SphereGeometry(0.108, 7, 6)),
    upperArm: geo('ua',  () => new THREE.CylinderGeometry(0.095, 0.082, 0.31, 7)),
    foreArm:  geo('fa',  () => new THREE.CylinderGeometry(0.08, 0.066, 0.31, 7)),
    hand:     geo('hn',  () => new THREE.SphereGeometry(0.072, 6, 5)),
    thigh:    geo('th',  () => new THREE.CylinderGeometry(0.132, 0.112, 0.38, 7)),
    calf:     geo('cf',  () => new THREE.CylinderGeometry(0.108, 0.088, 0.35, 7)),
    shoe:     geo('sn',  () => new THREE.SphereGeometry(0.115, 8, 6)),
    sole:     geo('sl',  () => new THREE.CylinderGeometry(0.115, 0.12, 0.045, 8)),
    hairCap:  geo('hc',  () => new THREE.SphereGeometry(0.25, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.62)),
    hairBack: geo('hb',  () => new THREE.CylinderGeometry(0.21, 0.17, 0.24, 8)),
    hairLong: geo('hl',  () => new THREE.CylinderGeometry(0.22, 0.25, 0.48, 8)),
    hairPuff: geo('hp',  () => new THREE.SphereGeometry(0.155, 7, 6)),
    capCrown: geo('cc',  () => new THREE.SphereGeometry(0.252, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.56)),
    capBrim:  geo('cb',  () => new THREE.BoxGeometry(0.32, 0.042, 0.24)),
    strawBrm: geo('sb',  () => new THREE.CylinderGeometry(0.26, 0.44, 0.075, 10)),
    strawTop: geo('st',  () => new THREE.CylinderGeometry(0.19, 0.24, 0.19, 9)),
    beanie:   geo('bn',  () => new THREE.SphereGeometry(0.26, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.6)),
    beanieRm: geo('bm',  () => new THREE.CylinderGeometry(0.258, 0.258, 0.07, 10)),
    badge:    geo('bd',  () => new THREE.BoxGeometry(0.07, 0.07, 0.03)),
    glasses:  geo('gl',  () => new THREE.BoxGeometry(0.34, 0.095, 0.055)),
    bag:      geo('bg',  () => new THREE.BoxGeometry(0.38, 0.46, 0.20)),
    bagTop:   geo('bt',  () => new THREE.CylinderGeometry(0.1, 0.1, 0.38, 6).rotateZ(Math.PI / 2))
  };
}

function mkMesh(geometry, col, sx = 1, sy = 1, sz = 1, cast = true, outline = false, hullScaleVal = 1.08) {
  const m = new THREE.Mesh(geometry, TM.m('plain', col));
  if (sx !== 1 || sy !== 1 || sz !== 1) m.scale.set(sx, sy, sz);
  m.castShadow = cast;
  m.receiveShadow = false;
  if (outline) addHull(m, hullScaleVal);
  return m;
}

export function person(o = {}) {
  const G = getGeos();
  const g = new THREE.Group();
  const body = new THREE.Group();
  g.add(body);

  const sc = o.sc || [1, 1, 1];
  const useLine = o.line !== false;
  const skin = o.skin != null ? o.skin : 0xe0a878;
  const shirt = o.shirt != null ? o.shirt : 0x2a6fdb;
  const pants = o.pants != null ? o.pants : 0x2d5fa8;
  const hair = o.hair != null ? o.hair : 0x2a1a14;
  const shoeCol = o.shoe != null ? o.shoe : 0xf4efe6;
  const beltCol = o.belt != null ? o.belt : 0x3b261b;
  const hc = o.hatc != null ? o.hatc : 0x1b1024;

  // Grounded contact shadow disc (stays flat while body bobs)
  const sh = new THREE.Mesh(G.shadow, SHADOW_MAT);
  sh.position.y = 0.025;
  sh.castShadow = false;
  sh.receiveShadow = false;
  g.add(sh);

  // Legs: tapered thigh + calf + rounded sneaker + dark sole
  const mkLeg = (xOff) => {
    const leg = new THREE.Group();
    leg.position.set(xOff, 0.80, 0);

    const thigh = mkMesh(G.thigh, pants, 1, 1, 1, true, useLine, [1.14, 1.04, 1.14]);
    thigh.position.y = -0.18;
    leg.add(thigh);

    const calf = mkMesh(G.calf, o.shorts ? skin : pants, 1, 1, 1, true, useLine, [1.16, 1.04, 1.16]);
    calf.position.y = -0.52;
    leg.add(calf);

    const shoe = mkMesh(G.shoe, shoeCol, 1.0, 0.62, 1.48, false, useLine, [1.16, 1.24, 1.12]);
    shoe.position.set(0, -0.71, 0.065);
    leg.add(shoe);

    const sole = mkMesh(G.sole, 0x1b1024, 1.0, 1.0, 1.5, false, false);
    sole.position.set(0, -0.765, 0.065);
    leg.add(sole);

    body.add(leg);
    return leg;
  };
  const L = mkLeg(-0.145);
  const R = mkLeg(0.145);

  // Pelvis / waist + belt + buckle
  const pelvis = mkMesh(G.pelvis, pants, 1.16, 1, 0.82, true, useLine, [1.08, 1.05, 1.12]);
  pelvis.position.y = 0.84;
  body.add(pelvis);

  const belt = mkMesh(G.belt, beltCol, 1.16, 1, 0.83, false, false);
  belt.position.y = 0.90;
  body.add(belt);

  const buckle = mkMesh(G.buckle, 0xe8c55a, 1, 1, 1, false, false);
  buckle.position.set(0, 0.90, 0.215);
  body.add(buckle);

  // Tapered athletic torso + subtle collar
  const torso = mkMesh(G.torso, shirt, 1.16, 1, 0.78, true, useLine, [1.07, 1.05, 1.11]);
  torso.position.y = 1.27;
  body.add(torso);

  if (!o.tank) {
    const collar = mkMesh(G.collar, shirt, 1.1, 1, 0.92, false, false);
    collar.position.y = 1.62;
    body.add(collar);
  }

  // Shoulders + tapered arms + rounded hands
  const mkArm = (side) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.40, 1.54, 0);

    const shd = mkMesh(G.shoulder, o.tank ? skin : shirt, 1, 1, 1, true, useLine, 1.16);
    arm.add(shd);

    const ua = mkMesh(G.upperArm, o.tank ? skin : shirt, 1, 1, 1, true, useLine, [1.18, 1.05, 1.18]);
    ua.position.y = -0.15;
    arm.add(ua);

    const fa = mkMesh(G.foreArm, skin, 1, 1, 1, true, useLine, [1.20, 1.05, 1.20]);
    fa.position.y = -0.43;
    arm.add(fa);

    const hand = mkMesh(G.hand, skin, 0.95, 1.05, 0.9, false, useLine, 1.22);
    hand.position.y = -0.60;
    arm.add(hand);

    arm.rotation.z = side * -0.09;
    body.add(arm);
    return arm;
  };
  const AL = mkArm(-1);
  const AR = mkArm(1);

  // Rounded backpack (optional)
  if (o.bag) {
    const bc = o.bagc || 0x4b5d67;
    const bag = mkMesh(G.bag, bc, 1, 1, 1, true, useLine, [1.10, 1.08, 1.16]);
    bag.position.set(0, 1.28, -0.29);
    body.add(bag);
    const bt = mkMesh(G.bagTop, bc, 1, 1, 1, false, useLine, [1.16, 1.16, 1.08]);
    bt.position.set(0, 1.51, -0.29);
    body.add(bt);
  }

  // Neck + rounded head + ears + nose + eyes + brows
  const neck = mkMesh(G.neck, skin, 1, 1, 1, false, useLine, [1.18, 1.04, 1.18]);
  neck.position.y = 1.67;
  body.add(neck);

  const head = mkMesh(G.head, skin, 0.98, 1.08, 0.98, true, useLine, 1.09);
  head.position.y = 1.94;
  body.add(head);

  [-1, 1].forEach(side => {
    const ear = mkMesh(G.ear, skin, 0.65, 1.0, 0.85, false, false);
    ear.position.set(side * 0.225, 1.93, -0.01);
    body.add(ear);

    const eye = mkMesh(G.eye, 0x1b1024, 0.9, 1.15, 0.7, false, false);
    eye.position.set(side * 0.088, 1.955, 0.215);
    body.add(eye);

    const brow = mkMesh(G.brow, hair, 1, 1, 1, false, false);
    brow.position.set(side * 0.088, 2.025, 0.215);
    body.add(brow);
  });

  const nose = mkMesh(G.nose, skin, 0.85, 0.85, 1.1, false, false);
  nose.position.set(0, 1.905, 0.235);
  body.add(nose);

  // Sculpted hair styles: 0=short, 1=long, 2=curly/afro, 3=bald
  const hs = o.hairStyle || 0;
  if (hs !== 3) {
    const cap = mkMesh(G.hairCap, hair, 1.02, 1.08, 1.02, false, useLine, 1.08);
    cap.position.set(0, 1.97, -0.015);
    body.add(cap);
    if (hs === 0) {
      const bk = mkMesh(G.hairBack, hair, 1.02, 1, 0.68, false, useLine, 1.09);
      bk.position.set(0, 1.92, -0.145);
      body.add(bk);
    } else if (hs === 1) {
      const lg = mkMesh(G.hairLong, hair, 1.04, 1, 0.62, false, useLine, 1.09);
      lg.position.set(0, 1.80, -0.16);
      body.add(lg);
    } else if (hs === 2) {
      [[0, 2.13, -0.04, 1.25], [-0.15, 2.06, -0.02, 0.95], [0.15, 2.06, -0.02, 0.95], [0, 2.05, -0.18, 1.0]]
        .forEach(([px, py, pz, s]) => {
          const pf = mkMesh(G.hairPuff, hair, s, s, s, false, useLine, 1.12);
          pf.position.set(px, py, pz);
          body.add(pf);
        });
    }
  }

  // Sculpted hats: 1=cap, 2=straw sun hat, 3=beanie/hard hat, 4=police cap
  if (o.hat === 1) {
    const cr = mkMesh(G.capCrown, hc, 1.06, 0.95, 1.06, false, useLine, 1.08);
    cr.position.set(0, 2.01, -0.01);
    body.add(cr);
    const bm = mkMesh(G.capBrim, hc, 1, 1, 1, false, useLine, [1.08, 1.35, 1.1]);
    bm.position.set(0, 2.03, 0.24);
    bm.rotation.x = 0.08;
    body.add(bm);
  } else if (o.hat === 2) {
    const br = mkMesh(G.strawBrm, hc, 1, 1, 1, false, useLine, [1.05, 1.25, 1.05]);
    br.position.set(0, 2.07, 0);
    body.add(br);
    const tp = mkMesh(G.strawTop, hc, 1, 1, 1, false, useLine, [1.07, 1.1, 1.07]);
    tp.position.set(0, 2.18, 0);
    body.add(tp);
    const band = mkMesh(G.beanieRm, 0x1b1024, 0.94, 0.72, 0.94, false, false);
    band.position.set(0, 2.11, 0);
    body.add(band);
  } else if (o.hat === 3) {
    const bn = mkMesh(G.beanie, hc, 1.04, 1.05, 1.04, false, useLine, 1.08);
    bn.position.set(0, 2.01, -0.01);
    body.add(bn);
    const rm = mkMesh(G.beanieRm, hc, 1.04, 1, 1.04, false, false);
    rm.position.set(0, 2.04, -0.01);
    body.add(rm);
  } else if (o.hat === 4) {
    const cr = mkMesh(G.strawTop, 0x1f3d7a, 1.15, 0.85, 1.15, false, useLine, [1.07, 1.12, 1.07]);
    cr.position.set(0, 2.13, -0.01);
    body.add(cr);
    const bm = mkMesh(G.capBrim, 0x1b1024, 1.02, 1, 0.92, false, false);
    bm.position.set(0, 2.04, 0.23);
    bm.rotation.x = 0.1;
    body.add(bm);
    const bd = mkMesh(G.badge, 0xf9c74f, 1, 1, 1, false, false);
    bd.position.set(0, 2.14, 0.23);
    body.add(bd);
  }

  // Crisp shades
  if (o.glasses) {
    const gl = mkMesh(G.glasses, 0x1b1024, 1, 1, 1, false, false);
    gl.position.set(0, 1.955, 0.23);
    body.add(gl);
  }

  g.scale.set(0.88 * sc[0], 0.88 * sc[1], 0.88 * sc[2]);
  g.userData = { L, R, AL, AR, body, shadow: sh, ph: Math.random() * 6 };
  scene.add(g);
  return g;
}

export function swing(g, ph, amp, _yaw, aiming = false) {
  const u = g.userData;
  if (!u || !u.L) return;
  const s = Math.sin(ph);
  u.L.rotation.x = s * amp;
  u.R.rotation.x = -s * amp;
  u.AL.rotation.x = -s * amp * 0.88;
  u.AR.rotation.x = aiming ? -Math.PI * 0.44 : (s * amp * 0.88);
  if (u.body) {
    const bob = Math.abs(s) * amp * 0.055;
    u.body.position.y = bob;
    if (u.shadow) u.shadow.scale.setScalar(1 - bob * 1.4);
  }
}
