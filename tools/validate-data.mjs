// Validates src/data/key-lento/ data modules headlessly (no DOM or Three.js needed).
import { KEY_LENTO } from '../src/data/key-lento/index.js';
import { VT } from '../src/config/vehicles.js';

const checks = [];
const ok = (name, cond, detail = '') => {
  checks.push(Boolean(cond));
  console.log((cond ? 'PASS ' : 'FAIL ') + name + (detail ? ' - ' + detail : ''));
};

const finite = n => typeof n === 'number' && Number.isFinite(n);

ok('area id and chunkSize set', KEY_LENTO.id === 'key-lento' && KEY_LENTO.chunkSize === 128);
ok('island dimensions valid', finite(KEY_LENTO.island.rx) && finite(KEY_LENTO.island.rz));
ok('cross streets populated', KEY_LENTO.crossStreetsX.length >= 4);
ok('bridges have valid geometry', KEY_LENTO.roads.bridges.every(b => finite(b.x) && finite(b.z) && b.length > 0 && b.width > 0));
ok('vehicle spawns use known types', KEY_LENTO.spawns.vehicles.every(v => Boolean(VT[v.type]) && finite(v.x) && finite(v.z)));
ok('traffic types all valid', KEY_LENTO.spawns.traffic.types.every(t => Boolean(VT[t])));
ok('total NPCs >= 34', KEY_LENTO.npcs.wanderers.count + KEY_LENTO.npcs.standing.length + KEY_LENTO.npcs.special.length >= 34);
ok('Brian special NPC present', KEY_LENTO.npcs.special.some(s => s.id === 'brian' && s.x === 14 && s.z === -15));
ok('all landmarks defined', ['diner', 'gas', 'mall', 'police', 'bar', 'waterTower', 'fruitStand', 'houses', 'trailers', 'fishHouse', 'marina', 'seaplanePier'].every(k => Boolean(KEY_LENTO.landmarks[k])));

process.exit(checks.every(Boolean) ? 0 : 1);
