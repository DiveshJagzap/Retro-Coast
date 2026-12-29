import * as THREE from 'three';
import { KEY_LENTO } from '../data/key-lento/index.js';
import { PI, rnd } from '../core/util.js';
import { scene } from '../engine/renderer.js';
import { TM } from '../engine/textures.js';
import { Game } from '../game/game.js';
import { spawn } from '../vehicles/models.js';
import { COL, addCol, land, outline, queryNogo, rebuildSpatialChunks, walk } from './geometry.js';
import { box, inst, plane, rep, spans } from './helpers.js';
import { Occlusion } from './occlusion.js';
import { clearNightRefs } from './nightLights.js';
import {
  bar,
  diner,
  downtown,
  dropZone,
  fishHouse,
  gas,
  houses,
  mall,
  marina,
  misc,
  police,
  seaplane,
  stiltHouses,
  trailers
} from './landmarks.js';

function addCurvedStrip(x0, x1, width, y, mat, curveZ, step, uScale = 8) {
  const n = Math.max(1, Math.ceil((x1 - x0) / step));
  const hw = width / 2;
  const pos = [];
  const uv = [];
  const idx = [];
  let len = 0;

  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * (i / n);
    const z = curveZ(x);
    if (i > 0) {
      const px = x0 + (x1 - x0) * ((i - 1) / n);
      len += Math.hypot(x - px, z - curveZ(px));
    }
    pos.push(x, y, z - hw, x, y, z + hw);
    const u = len / uScale;
    const v = width / uScale;
    uv.push(u, 0, u, v);
    if (i < n) {
      const b = i * 2;
      idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  scene.add(m);
  return m;
}

function addCurvedMedian(x0, x1, width, h, curveZ, step = 10) {
  const n = Math.max(1, Math.ceil((x1 - x0) / step));
  const mat = TM.m('grass', 0xffffff);
  for (let i = 0; i < n; i++) {
    const a = x0 + (x1 - x0) * (i / n);
    const b = x0 + (x1 - x0) * ((i + 1) / n);
    const za = curveZ(a), zb = curveZ(b);
    const dx = b - a, dz = zb - za;
    const segLen = Math.hypot(dx, dz) + 0.12;
    const g = rep(new THREE.BoxGeometry(segLen, h, width), segLen / 8, 1);
    const m = new THREE.Mesh(g, mat);
    m.position.set((a + b) / 2, h / 2, (za + zb) / 2);
    m.rotation.y = -Math.atan2(dz, dx);
    m.receiveShadow = true;
    m.castShadow = true;
    scene.add(m);
  }
}

export function buildWorld(area = KEY_LENTO) {
  const { island, roads, crossStreetsX } = area;
  Occlusion.clear();
  clearNightRefs();

  // Ocean + shallows + sand + grass
  const oc = new THREE.Mesh(
    rep(new THREE.PlaneGeometry(island.oceanW, island.oceanD), 88, 60).rotateX(-PI / 2),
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

  // Curved Main Highway (asphalt ribbon, grassy medians, yellow double lines, dashes, sidewalks)
  const hw = roads.highway;
  const xMin = hw.xMin ?? -hw.length / 2;
  const xMax = hw.xMax ?? hw.length / 2;
  const curveZ = hw.curveZ || (() => hw.z || 0);
  const curveSlope = hw.curveSlope || (() => 0);
  const step = hw.segmentStep || 8;

  addCurvedStrip(xMin, xMax, hw.width, 0.06, TM.m('asphalt', 0xffffff, 1), curveZ, step, 8);

  const lineMat = TM.m('plain', 0xe8b923, 1);
  const walkMat = TM.m('concrete', 0xffffff, 1);
  spans(xMin, xMax, hw.intersectionGap).forEach(s => {
    const a = s[0], b = s[1];
    if (b - a < 1) return;
    addCurvedMedian(a, b, hw.medianWidth, 0.25, curveZ, 10);
    [-1, 1].forEach(k => {
      addCurvedStrip(a, b, 0.16, 0.1, lineMat, x => curveZ(x) + k * hw.medianLineZ, step, 8);
      addCurvedStrip(a, b, hw.sidewalkWidth, 0.09, walkMat, x => curveZ(x) + k * hw.sidewalkZ, step, 8);
    });
  });

  const dash = [];
  spans(xMin + 2, xMax - 2, hw.dashGap).forEach(s => {
    for (let x = s[0] + 2; x < s[1]; x += 6) {
      const z = curveZ(x);
      const yaw = -Math.atan(curveSlope(x));
      dash.push([x, 0.1, z + hw.dashZ, 1, 1, yaw], [x, 0.1, z - hw.dashZ, 1, 1, yaw]);
    }
  });
  inst(new THREE.PlaneGeometry(3, 0.18).rotateX(-PI / 2), 0xe6decb, dash, 0);

  // Crisp zebra crosswalk stripes at every highway x cross-street intersection
  const xwalk = [];
  crossStreetsX.forEach(cx => {
    const hz = curveZ(cx);
    for (let sz = -7.0; sz <= 7.0; sz += 1.75) {
      if (Math.abs(sz) < 1.5) continue;
      xwalk.push([cx - 4.3, 0.118, hz + sz, 1, 1, 0], [cx + 4.3, 0.118, hz + sz, 1, 1, 0]);
    }
  });
  inst(new THREE.PlaneGeometry(1.85, 0.56).rotateX(-PI / 2), 0xe6decb, xwalk, 0);

  // Cross streets + coastal/loop roads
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

  // Landmarks, districts, vehicles & vegetation
  diner(area.landmarks.diner);
  gas(area.landmarks.gas);
  mall(area.landmarks.mall);
  police(area.landmarks.police);
  bar(area.landmarks.bar);
  if (area.landmarks.downtown) downtown(area.landmarks.downtown);
  misc(area);
  houses(area.landmarks.houses);
  if (area.landmarks.stiltHouses) stiltHouses(area.landmarks.stiltHouses);
  trailers(area.landmarks.trailers);
  if (area.landmarks.dropZone) dropZone(area.landmarks.dropZone);
  fishHouse(area.landmarks.fishHouse);
  marina(area.landmarks.marina);
  seaplane(area.landmarks.seaplanePier);
  spawn(area.spawns);

  // Build 128 m spatial chunk index before placing trees (so placement uses fast chunk lookups).
  rebuildSpatialChunks();
  plants(area, crossStreetsX);
  rebuildSpatialChunks();
}

export function plants(area = KEY_LENTO, crossStreetsX = area.crossStreetsX) {
  const { island, vegetation, roads } = area;
  const { palms: pCfg, oaks: oCfg, poinciana: poCfg, clearZones, clearRects } = vegetation;
  const curveZ = roads.highway.curveZ || (() => 0);

  const free = (x, z, p) => {
    if (!land(x, z)) return false;
    if (Math.abs(z - curveZ(x)) < 13.5) return false;
    for (const cr of roads.coastalRoads) {
      if (Math.abs(x - cr.x) < cr.length / 2 + 2 && Math.abs(z - cr.z) < cr.width / 2 + 2.5) return false;
    }
    for (const cs of roads.crossStreets) {
      if (Math.abs(x - cs.x) < cs.width / 2 + 2.5 && Math.abs(z - cs.z) < cs.length / 2 + 2) return false;
    }
    for (const cz of clearZones) if (Math.hypot(x - cz.x, z - cz.z) < cz.r) return false;
    for (const cr of clearRects) if (x > cr.x0 && x < cr.x1 && z > cr.z0 && z < cr.z1) return false;

    const localNogo = queryNogo(x, z, p + 4);
    for (let i = 0; i < localNogo.length; i++) {
      const c = localNogo[i];
      if (x > c.x0 - p && x < c.x1 + p && z > c.z0 - p && z < c.z1 + p) return false;
    }
    for (let i = 0; i < COL.length; i++) {
      const c = COL[i];
      if (x > c.x0 - p && x < c.x1 + p && z > c.z0 - p && z < c.z1 + p) return false;
    }
    return true;
  };

  const palms = [], oaks = [], pc = [];
  let n = 0;
  while (palms.length < pCfg.target && n++ < pCfg.maxAttempts) {
    const a = rnd(0, 2 * PI), s = island.shoreFn(a) * island.grassFn(a) * rnd(0.9, 1.04);
    const x = island.rx * s * Math.cos(a), z = island.rz * s * Math.sin(a);
    if (free(x, z, pCfg.radiusPad)) {
      palms.push([x, 2.5, z, rnd(pCfg.scaleMin, pCfg.scaleMax), rnd(0.8, 1.3), rnd(0, 6)]);
      addCol({ x0: x - 0.3, x1: x + 0.3, z0: z - 0.3, z1: z + 0.3 });
    }
  }
  n = 0;
  while (oaks.length < oCfg.target && n++ < oCfg.maxAttempts) {
    const x = rnd(-island.rx + 18, island.rx - 18), z = rnd(-island.rz + 8, island.rz - 8);
    if (Math.hypot(x / island.rx, z / island.rz) < oCfg.maxEllipse && free(x, z, oCfg.radiusPad)) {
      oaks.push([x, 2, z, rnd(0.9, 1.3), rnd(0.9, 1.2)]);
      addCol({ x0: x - 0.4, x1: x + 0.4, z0: z - 0.4, z1: z + 0.4 });
    }
  }
  for (let x = poCfg.xStart; x < poCfg.xEnd; x += poCfg.step) {
    if (!crossStreetsX.some(c => Math.abs(x - c) < poCfg.crossGap)) pc.push([x, 2, curveZ(x), 1.1, 1.1]);
  }
  inst(new THREE.CylinderGeometry(0.18, 0.3, 5, 5), 0x8a6034, palms);
  inst(new THREE.IcosahedronGeometry(1.9, 0).scale(1, 0.35, 1).translate(0, 5.2, 0), 0x2e9b4a, palms.map(p => [p[0], 0, p[2], p[3], p[3], p[5]]));
  inst(new THREE.CylinderGeometry(0.3, 0.45, 4, 5), 0x6b4a2a, oaks);
  inst(new THREE.IcosahedronGeometry(2.6, 0).translate(0, 4.4, 0), 0x3f8a36, oaks.map(p => [p[0], 0, p[2], p[3], p[4]]));
  inst(new THREE.CylinderGeometry(0.25, 0.4, 4, 5), 0x6b4a2a, pc);
  const pcCrownGeo = new THREE.IcosahedronGeometry(3.1, 0).scale(1, 0.5, 1).translate(0, 4.3, 0);
  const pcCrownMat = TM.m('plain', 0xe8452c);
  pc.forEach(p => {
    const crown = new THREE.Mesh(pcCrownGeo, pcCrownMat);
    crown.position.set(p[0], 0, p[2]);
    crown.scale.set(p[3], p[4], p[3]);
    crown.castShadow = true;
    scene.add(crown);
    Occlusion.register(crown, p[0], p[2], 3.1 * p[3], 5.8);
  });
}
