// Validates src/data/key-lento/ data modules, lane spline graph, and 128 m spatial ChunkGrid headlessly.
import { KEY_LENTO } from '../src/data/key-lento/index.js';
import { VT } from '../src/config/vehicles.js';
import { getNextSegments, samplePolyline } from '../src/data/key-lento/splines.js';
import { ChunkGrid } from '../src/world/chunks.js';

const checks = [];
const ok = (name, cond, detail = '') => {
  checks.push(Boolean(cond));
  console.log((cond ? 'PASS ' : 'FAIL ') + name + (detail ? ' - ' + detail : ''));
};

const finite = n => typeof n === 'number' && Number.isFinite(n);

ok('area id and chunkSize set', KEY_LENTO.id === 'key-lento' && KEY_LENTO.chunkSize === 128);
ok('island expanded to ~2x scale', finite(KEY_LENTO.island.rx) && KEY_LENTO.island.rx >= 300 && KEY_LENTO.island.rz >= 130, `${KEY_LENTO.island.rx * 2}x${KEY_LENTO.island.rz * 2} m`);
ok('cross streets populated (>=6)', KEY_LENTO.crossStreetsX.length >= 6, `${KEY_LENTO.crossStreetsX.length}`);
ok('bridges have valid geometry', KEY_LENTO.roads.bridges.every(b => finite(b.x) && finite(b.z) && b.length > 0 && b.width > 0));
ok('vehicle spawns use known types', KEY_LENTO.spawns.vehicles.every(v => Boolean(VT[v.type]) && finite(v.x) && finite(v.z)));
ok('traffic types all valid', KEY_LENTO.spawns.traffic.types.every(t => Boolean(VT[t])));
ok('total NPCs >= 34', KEY_LENTO.npcs.wanderers.count + KEY_LENTO.npcs.standing.length + KEY_LENTO.npcs.special.length >= 34);
ok('Brian special NPC present', KEY_LENTO.npcs.special.some(s => s.id === 'brian' && s.x === 14 && s.z === -15));
ok('all core & Stage 3 landmarks defined',
  ['diner', 'gas', 'mall', 'police', 'bar', 'downtown', 'waterTower', 'fruitStand', 'dropZone', 'houses', 'stiltHouses', 'trailers', 'fishHouse', 'marina', 'seaplanePier']
    .every(k => Boolean(KEY_LENTO.landmarks[k])) &&
  KEY_LENTO.landmarks.mall.shops.length >= 4 &&
  Boolean(KEY_LENTO.landmarks.marina.boatYard)
);

// Curved highway sanity check
const hwzCenter = KEY_LENTO.highwayZ(0);
const hwzWest = KEY_LENTO.highwayZ(-280);
const hwzEast = KEY_LENTO.highwayZ(280);
ok('main highway curves at ends while straight through strip',
  hwzCenter === 0 && hwzWest < -10 && hwzEast > 8,
  `w=${hwzWest.toFixed(1)}, c=${hwzCenter.toFixed(1)}, e=${hwzEast.toFixed(1)}`
);

// Road lane spline graph & curved intersection turns
const rg = KEY_LENTO.roadGraph;
const sampleTurn = rg.turns.length ? rg.byId.get(rg.turns[0]) : null;
const midPt = sampleTurn ? samplePolyline(sampleTurn.pts, 0.5) : null;
ok('roadGraph contains curved Bezier intersection turns',
  Boolean(rg) && rg.segments.length >= 40 && rg.turns.length >= 48 &&
  sampleTurn.pts.length >= 5 && finite(midPt.x) && finite(midPt.z) &&
  getNextSegments(rg, 'hw-e-0').length >= 2,
  `${rg.segments.length} segments, ${rg.turns.length} curved turns`
);

// Pedestrian sidewalk/crosswalk/boardwalk/doorway graph connectivity
const pg = KEY_LENTO.pedGraph;
const seen = new Set();
if (pg && pg.nodes.length) {
  const q = [pg.nodes[0].id];
  seen.add(q[0]);
  while (q.length) {
    const id = q.shift();
    for (const e of pg.adj.get(id) || []) {
      if (!seen.has(e.to)) { seen.add(e.to); q.push(e.to); }
    }
  }
}
const xwCount = pg ? pg.edges.filter(e => e.kind === 'crosswalk').length : 0;
const doorCount = pg ? pg.nodes.filter(n => n.door).length : 0;
const bwCount = pg ? pg.nodes.filter(n => n.kind === 'boardwalk').length : 0;
ok('pedGraph is single connected graph with crosswalks, doorways & boardwalk',
  Boolean(pg) && pg.nodes.length >= 50 && seen.size === pg.nodes.length &&
  xwCount >= 12 && doorCount >= 8 && bwCount >= 3 &&
  pg.nodes.every(n => finite(n.x) && finite(n.z)),
  `${pg.nodes.length} nodes (${seen.size} connected), ${pg.edges.length} edges, ${xwCount} crosswalks, ${doorCount} doorways, ${bwCount} boardwalk`
);

// 128 m spatial ChunkGrid correctness check
const grid = new ChunkGrid(128);
const b1 = grid.insert({ x0: -10, x1: 10, z0: -10, z1: 10 }); // crosses 4 chunks around (0,0)
const b2 = grid.insert({ x0: 200, x1: 210, z0: 20, z1: 30 });
const qOrigin = grid.query(0, 0, 5);
const qFar = grid.query(205, 25, 4);
const qEmpty = grid.query(-300, -300, 4);
ok('ChunkGrid 128m deduplicates cross-chunk hits and isolates far chunks',
  qOrigin.length === 1 && qOrigin[0] === b1 &&
  qFar.length === 1 && qFar[0] === b2 &&
  qEmpty.length === 0,
  JSON.stringify(grid.stats())
);

// Check trailer park, boat yard, and marina coordinates land/water intent
const { rx, rz, shoreFn } = KEY_LENTO.island;
const isLand = (x, z) => Math.hypot(x / rx, z / rz) < shoreFn(Math.atan2(z / rz, x / rx));
const sp = KEY_LENTO.landmarks.seaplanePier.plane;
const fh = KEY_LENTO.landmarks.fishHouse;
const boatSpawn = KEY_LENTO.spawns.vehicles.find(v => v.type === 'boat');
ok('seaplane, fish house, and marina boat sit over water',
  !isLand(sp.x, sp.z) && !isLand(fh.x, fh.z) && boatSpawn && !isLand(boatSpawn.x, boatSpawn.z),
  `plane=${isLand(sp.x, sp.z)}, fish=${isLand(fh.x, fh.z)}, boat=${boatSpawn ? isLand(boatSpawn.x, boatSpawn.z) : 'missing'}`
);

process.exit(checks.every(Boolean) ? 0 : 1);
