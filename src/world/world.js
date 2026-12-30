import * as THREE from 'three';
import { KEY_LENTO } from '../data/key-lento/index.js';
import { PI, rnd } from '../core/util.js';
import { scene } from '../engine/renderer.js';
import { TM } from '../engine/textures.js';
import { Game } from '../game/game.js';
import { spawn } from '../vehicles/models.js';
import { Veh } from '../vehicles/vehicles.js';
import { COL, addCol, land, outline, queryNogo, rebuildSpatialChunks, walk } from './geometry.js';
import { box, inst, plane, rep, spans } from './helpers.js';
import { Occlusion } from './occlusion.js';
import { buildBoardwalk } from './props.js';
import { buildBush, buildHedge, buildTree, COAST_TREES, getGrassTuftGeo, PARK_TREES, STREET_TREES, SWAMP_TREES } from './trees.js';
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

// Low raised concrete curb lip following the curved highway or median edge (castShadow = false for FPS).
function addCurvedCurb(x0, x1, width, h, curveZ, step = 10, mat) {
  const n = Math.max(1, Math.ceil((x1 - x0) / step));
  for (let i = 0; i < n; i++) {
    const a = x0 + (x1 - x0) * (i / n);
    const b = x0 + (x1 - x0) * ((i + 1) / n);
    const za = curveZ(a), zb = curveZ(b);
    const dx = b - a, dz = zb - za;
    const segLen = Math.hypot(dx, dz) + 0.14;
    const g = new THREE.BoxGeometry(segLen, h, width);
    const m = new THREE.Mesh(g, mat);
    m.position.set((a + b) / 2, h / 2, (za + zb) / 2);
    m.rotation.y = -Math.atan2(dz, dx);
    m.receiveShadow = true;
    m.castShadow = false;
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
  const curbMat = TM.m('concrete', 0xdcd3c1, 1);
  spans(xMin, xMax, hw.intersectionGap).forEach(s => {
    const a = s[0], b = s[1];
    if (b - a < 1) return;
    addCurvedMedian(a, b, hw.medianWidth, 0.25, curveZ, 10);
    [-1, 1].forEach(k => {
      addCurvedStrip(a, b, 0.16, 0.1, lineMat, x => curveZ(x) + k * hw.medianLineZ, step, 8);
      addCurvedStrip(a, b, hw.sidewalkWidth, 0.11, walkMat, x => curveZ(x) + k * hw.sidewalkZ, step, 8);
      // Raised curbs framing the highway road-facing sidewalk & median edges
      addCurvedCurb(a, b, 0.28, 0.16, x => curveZ(x) + k * (hw.sidewalkZ - hw.sidewalkWidth * 0.5 - 0.10), 10, curbMat);
      addCurvedCurb(a, b, 0.22, 0.18, x => curveZ(x) + k * (hw.medianWidth * 0.5 + 0.08), 10, curbMat);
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

  // Cross streets + raised curb strips + coastal/loop roads
  roads.crossStreets.forEach(cs => {
    plane(cs.width, cs.length, 'asphalt', 0xffffff, cs.x, 0.08, cs.z);
    plane(0.15, cs.length - 2, 'plain', 0xe8b923, cs.x, 0.1, cs.z);
    // Low raised curb edges cleanly clipped to block spans (skip highway & coastal road intersections)
    const hz = curveZ(cs.x);
    const zMin = cs.z - cs.length / 2, zMax = cs.z + cs.length / 2;
    const cuts = [[hz - 11.4, hz + 11.4]];
    roads.coastalRoads.forEach(cr => {
      if (cs.x > cr.x - cr.length / 2 - 2 && cs.x < cr.x + cr.length / 2 + 2) {
        cuts.push([cr.z - cr.width / 2 - 0.5, cr.z + cr.width / 2 + 0.5]);
      }
    });
    cuts.sort((a, b) => a[0] - b[0]);
    let cur = zMin;
    const segs = [];
    for (const [c0, c1] of cuts) {
      if (c0 - cur > 4) segs.push([cur, Math.min(c0, zMax)]);
      cur = Math.max(cur, c1);
    }
    if (zMax - cur > 4) segs.push([cur, zMax]);
    [-1, 1].forEach(k => {
      const cx = cs.x + k * (cs.width / 2 + 0.16);
      segs.forEach(([s0, s1]) => {
        if (s1 - s0 > 4) box(0.28, 0.14, s1 - s0, 0xdcd3c1, cx, 0, (s0 + s1) / 2, { t: 'concrete', e: 0, s: 0 });
      });
    });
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
  // Revamp D: Wooden Beach Boardwalk along south beach (registers NOGO before plants!)
  buildBoardwalk({ x: -16, z: 84, length: 216, width: 5.2, deckY: 0.42 });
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
    // Never place trees/bushes/tufts overlapping spawned vehicles or parking spots (fixes intermittent beach palm overlap!).
    for (let i = 0; i < Veh.list.length; i++) {
      const v = Veh.list[i];
      const vr = Math.max(v.s.L, v.s.W) * 0.5 + p + 1.2;
      if (Math.abs(x - v.x) < vr && Math.abs(z - v.z) < vr) return false;
    }
    const spots = area.spawns && area.spawns.parkingSpots ? area.spawns.parkingSpots : [];
    for (let i = 0; i < spots.length; i++) {
      const sp = spots[i];
      if (Math.hypot(x - sp.x, z - sp.z) < p + 4.0) return false;
    }
    return true;
  };

    // Stage 12: 24 vibrant outlined 3D tree types across coastal, street, park & swamp zones.
  const coastPool = [...COAST_TREES, ...SWAMP_TREES];
  const inlandPool = [...PARK_TREES, ...STREET_TREES];
  let n = 0, coastCount = 0, inlandCount = 0, si = 0;

  while (coastCount < pCfg.target && n++ < pCfg.maxAttempts) {
    const a = rnd(0, 2 * PI), s = island.shoreFn(a) * island.grassFn(a) * rnd(0.9, 1.04);
    const x = island.rx * s * Math.cos(a), z = island.rz * s * Math.sin(a);
    if (free(x, z, pCfg.radiusPad)) {
      const id = coastPool[coastCount % coastPool.length];
      buildTree(id, x, z, rnd(pCfg.scaleMin, pCfg.scaleMax), rnd(0, 2 * PI), false);
      addCol({ x0: x - 0.32, x1: x + 0.32, z0: z - 0.32, z1: z + 0.32 });
      coastCount++;
    }
  }
  n = 0;
  while (inlandCount < oCfg.target && n++ < oCfg.maxAttempts) {
    const x = rnd(-island.rx + 18, island.rx - 18), z = rnd(-island.rz + 8, island.rz - 8);
    if (Math.hypot(x / island.rx, z / island.rz) < oCfg.maxEllipse && free(x, z, oCfg.radiusPad)) {
      const id = inlandPool[inlandCount % inlandPool.length];
      buildTree(id, x, z, rnd(0.88, 1.24), rnd(0, 2 * PI), true);
      addCol({ x0: x - 0.38, x1: x + 0.38, z0: z - 0.38, z1: z + 0.38 });
      inlandCount++;
    }
  }
  for (let x = poCfg.xStart; x < poCfg.xEnd; x += poCfg.step) {
    if (!crossStreetsX.some(c => Math.abs(x - c) < poCfg.crossGap)) {
      const id = STREET_TREES[si++ % STREET_TREES.length];
      buildTree(id, x, curveZ(x), 1.06, rnd(0, 2 * PI), true);
    }
  }

  // Revamp B: Low 2-tone bushes (with occasional tropical blossoms), trimmed hedges & single-draw-call grass tufts.
  const flowerPal = [0, 0, 0xff6b9d, 0xffcf33, 0xff7b54, 0xc792ff];
  let bCount = 0, tries = 0;
  while (bCount < 46 && tries++ < 400) {
    const x = rnd(-island.rx + 22, island.rx - 22);
    const z = rnd(-island.rz + 10, island.rz - 10);
    if (Math.hypot(x / island.rx, z / island.rz) < 0.88 && free(x, z, 1.8)) {
      const fl = flowerPal[bCount % flowerPal.length];
      buildBush(x, z, rnd(0.82, 1.25), rnd(0, 2 * PI), bCount % 2 ? 0x268238 : 0x1e7548, bCount % 2 ? 0x52bd48 : 0x3db86a, fl);
      bCount++;
    }
  }

  // Neat trimmed hedge accents flanking the highway grass median gaps
  spans(roads.highway.xMin ?? -280, roads.highway.xMax ?? 280, roads.highway.intersectionGap).forEach((s, idx) => {
    if (s[1] - s[0] > 28 && idx % 2 === 0) {
      const hx = (s[0] + s[1]) * 0.5;
      buildHedge(hx, curveZ(hx), 4.6, -Math.atan(roads.highway.curveSlope ? roads.highway.curveSlope(hx) : 0));
    }
  });

  // Single InstancedMesh for ~140 grass tufts (1 draw call, castShadow = false)
  const tufts = [];
  let gTries = 0;
  while (tufts.length < 140 && gTries++ < 700) {
    const x = rnd(-island.rx + 18, island.rx - 18);
    const z = rnd(-island.rz + 8, island.rz - 8);
    if (Math.hypot(x / island.rx, z / island.rz) < 0.90 && free(x, z, 1.1)) {
      const sc = rnd(0.75, 1.28);
      tufts.push([x, 0.02, z, sc, sc, rnd(0, 2 * PI)]);
    }
  }
  if (tufts.length) {
    inst(getGrassTuftGeo(), 0x587c3c, tufts, 0);
  }
}
