import * as THREE from 'three';
import { KEY_LENTO } from '../data/key-lento/index.js';
import { PI, rnd } from '../core/util.js';
import { scene } from '../engine/renderer.js';
import { TM } from '../engine/textures.js';
import { Game } from '../game/game.js';
import { spawn } from '../vehicles/models.js';
import { COL, NOGO, land, outline, walk } from './geometry.js';
import { box, inst, plane, rep, spans } from './helpers.js';
import { bar, diner, fishHouse, gas, houses, mall, marina, misc, police, seaplane, trailers } from './landmarks.js';

export function buildWorld(area = KEY_LENTO) {
  const { island, roads, crossStreetsX } = area;

  // ocean + shallows + sand + grass
  const oc = new THREE.Mesh(
    rep(new THREE.PlaneGeometry(island.oceanW, island.oceanD), 50, 36).rotateX(-PI / 2),
    TM.m('water', 0xffffff)
  );
  oc.position.y = -0.3;
  scene.add(oc);
  Game.ocean = oc;

  const shp = (pts, k, col, y, o) => {
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], -p[1])));
    const g = new THREE.ShapeGeometry(s);
    rep(g, 0.1, 0.1);
    g.rotateX(-PI / 2);
    const m = new THREE.Mesh(
      g,
      o ? new THREE.MeshLambertMaterial({ color: col, transparent: true, opacity: 0.55 }) : TM.m(k, col, 1)
    );
    m.position.y = y;
    m.receiveShadow = true;
    scene.add(m);
  };
  shp(outline(() => 1, island.shallowsPad), '', 0x8ff5e6, -0.15, 1);
  shp(outline(() => 1, 0), 'sand', 0xffffff, 0);
  shp(outline(island.grassFn, 0), 'grass', 0xffffff, 0.02);

  // Main highway
  const hw = roads.highway;
  plane(hw.length, hw.width, 'asphalt', 0xffffff, 0, 0.06, hw.z);
  spans(-hw.length / 2, hw.length / 2, hw.intersectionGap).forEach(s => {
    const cx = (s[0] + s[1]) / 2, w = s[1] - s[0];
    box(w, 0.25, hw.medianWidth, 0xffffff, cx, 0, hw.z, { t: 'grass', e: 0, u: [w / 8, 1] });
    [-1, 1].forEach(k => {
      plane(w, 0.15, 'plain', 0xe8b923, cx, 0.1, hw.z + k * hw.medianLineZ);
      plane(w, hw.sidewalkWidth, 'concrete', 0xffffff, cx, 0.09, hw.z + k * hw.sidewalkZ);
    });
  });
  const dash = [];
  spans(-hw.length / 2 + 2, hw.length / 2 - 2, hw.dashGap).forEach(s => {
    for (let x = s[0] + 2; x < s[1]; x += 6) {
      dash.push([x, 0.1, hw.z + hw.dashZ, 1, 1], [x, 0.1, hw.z - hw.dashZ, 1, 1]);
    }
  });
  inst(new THREE.PlaneGeometry(3, 0.18).rotateX(-PI / 2), 0xffffff, dash, 0);

  // Cross streets + coastal roads
  roads.crossStreets.forEach(cs => {
    plane(cs.width, cs.length, 'asphalt', 0xffffff, cs.x, 0.08, cs.z);
    plane(0.15, cs.length - 2, 'plain', 0xe8b923, cs.x, 0.1, cs.z);
  });
  roads.coastalRoads.forEach(cr => {
    plane(cr.length, cr.width, 'asphalt', 0xffffff, cr.x, 0.07, cr.z);
    plane(cr.length, 0.15, 'plain', 0xe8b923, cr.x, 0.1, cr.z);
  });

  // Bridges
  roads.bridges.forEach(br => {
    const grp = new THREE.Group();
    grp.position.set(br.x, 0, br.z);
    grp.rotation.y = br.rotY || 0;
    scene.add(grp);
    const g = new THREE.PlaneGeometry(br.length, br.width).rotateX(-PI / 2);
    const deck = new THREE.Mesh(g, TM.m('asphalt', 0xffffff));
    deck.position.y = 0.06;
    grp.add(deck);
    box(br.length, 0.6, br.width, 0xc4beb0, 0, -0.6, 0, { p: grp, t: 'concrete' });
    if (br.centerLine) {
      const cl = new THREE.Mesh(new THREE.PlaneGeometry(br.length, 0.15).rotateX(-PI / 2), TM.m('plain', 0xe8b923));
      cl.position.y = 0.1;
      grp.add(cl);
    }
    [-1, 1].forEach(k => box(br.length, 0.9, 0.4, 0xf4efe6, 0, 0.06, k * (br.width / 2 - 0.2), { p: grp }));
    br.pillarXs.forEach(px => {
      const lx = br.rotY ? px : px - br.x;
      br.pillarZs.forEach(pz => box(br.pillarSize, 3, br.pillarSize, 0xc4beb0, lx, -3.2, pz, { p: grp, t: 'concrete' }));
    });
    walk(br.x, br.z, br.length / 2, br.width / 2, br.rotY || 0, br.walkHeight);
  });

  // Landmarks, vehicles & vegetation
  diner(area.landmarks.diner);
  gas(area.landmarks.gas);
  mall(area.landmarks.mall);
  police(area.landmarks.police);
  bar(area.landmarks.bar);
  misc(area);
  houses(area.landmarks.houses);
  trailers(area.landmarks.trailers);
  fishHouse(area.landmarks.fishHouse);
  marina(area.landmarks.marina);
  seaplane(area.landmarks.seaplanePier);
  spawn(area.spawns);
  plants(area, crossStreetsX);
}

export function plants(area = KEY_LENTO, crossStreetsX = area.crossStreetsX) {
  const { island, vegetation } = area;
  const { palms: pCfg, oaks: oCfg, poinciana: poCfg, clearZones, clearRects } = vegetation;

  const free = (x, z, p) => {
    if (!land(x, z) || Math.abs(z) < 13 || Math.abs(Math.abs(z) - 39) < 4.5) return false;
    for (const c of crossStreetsX) if (Math.abs(x - c) < 6 && Math.abs(z) < 41) return false;
    for (const c of COL) if (x > c.x0 - p && x < c.x1 + p && z > c.z0 - p && z < c.z1 + p) return false;
    for (const c of NOGO) if (x > c.x0 - p && x < c.x1 + p && z > c.z0 - p && z < c.z1 + p) return false;
    for (const cz of clearZones) if (Math.hypot(x - cz.x, z - cz.z) < cz.r) return false;
    for (const cr of clearRects) if (x > cr.x0 && x < cr.x1 && z > cr.z0 && z < cr.z1) return false;
    return true;
  };

  const palms = [], oaks = [], pc = [];
  let n = 0;
  while (palms.length < pCfg.target && n++ < pCfg.maxAttempts) {
    const a = rnd(0, 2 * PI), s = island.shoreFn(a) * island.grassFn(a) * rnd(0.9, 1.04);
    const x = island.rx * s * Math.cos(a), z = island.rz * s * Math.sin(a);
    if (free(x, z, pCfg.radiusPad)) {
      palms.push([x, 2.5, z, rnd(pCfg.scaleMin, pCfg.scaleMax), rnd(0.8, 1.3), rnd(0, 6)]);
      COL.push({ x0: x - 0.3, x1: x + 0.3, z0: z - 0.3, z1: z + 0.3 });
    }
  }
  n = 0;
  while (oaks.length < oCfg.target && n++ < oCfg.maxAttempts) {
    const x = rnd(-island.rx + 15, island.rx - 15), z = rnd(-island.rz + 6, island.rz - 6);
    if (Math.hypot(x / island.rx, z / island.rz) < oCfg.maxEllipse && free(x, z, oCfg.radiusPad)) {
      oaks.push([x, 2, z, rnd(0.9, 1.3), rnd(0.9, 1.2)]);
      COL.push({ x0: x - 0.4, x1: x + 0.4, z0: z - 0.4, z1: z + 0.4 });
    }
  }
  for (let x = poCfg.xStart; x < poCfg.xEnd; x += poCfg.step) {
    if (!crossStreetsX.some(c => Math.abs(x - c) < poCfg.crossGap)) pc.push([x, 2, 0, 1.1, 1.1]);
  }
  inst(new THREE.CylinderGeometry(0.18, 0.3, 5, 5), 0x8a6034, palms);
  inst(new THREE.IcosahedronGeometry(1.9, 0).scale(1, 0.35, 1).translate(0, 5.2, 0), 0x2e9b4a, palms.map(p => [p[0], 0, p[2], p[3], p[3], p[5]]));
  inst(new THREE.CylinderGeometry(0.3, 0.45, 4, 5), 0x6b4a2a, oaks);
  inst(new THREE.IcosahedronGeometry(2.6, 0).translate(0, 4.4, 0), 0x3f8a36, oaks.map(p => [p[0], 0, p[2], p[3], p[4]]));
  inst(new THREE.CylinderGeometry(0.25, 0.4, 4, 5), 0x6b4a2a, pc);
  inst(new THREE.IcosahedronGeometry(3.1, 0).scale(1, 0.5, 1).translate(0, 4.3, 0), 0xe8452c, pc.map(p => [p[0], 0, p[2], p[3], p[4]]));
}
