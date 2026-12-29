import { KEY_LENTO } from '../data/key-lento/index.js';

function closestPointOnSegment(px, pz, a, b) {
  const vx = b.x - a.x, vz = b.z - a.z;
  const len2 = vx * vx + vz * vz;
  if (len2 < 1e-8) return { x: a.x, z: a.z, t: 0, dist: Math.hypot(px - a.x, pz - a.z) };
  const t = Math.max(0, Math.min(1, ((px - a.x) * vx + (pz - a.z) * vz) / len2));
  const x = a.x + vx * t, z = a.z + vz * t;
  return { x, z, t, dist: Math.hypot(px - x, pz - z) };
}

function buildNavGraph(area = KEY_LENTO) {
  const navNodes = [], adj = new Map();
  const addNode = (id, x, z) => { const idx = navNodes.length; navNodes.push({ id, x, z }); adj.set(idx, []); return idx; };
  const link = (a, b, w) => { if (a === b) return; adj.get(a).push({ to: b, w }); adj.get(b).push({ to: a, w }); };

  const hw = area.roads.highway, curveZ = hw.curveZ || (() => hw.z || 0);
  const hwIdx = new Map();
  for (let x = hw.xMin; x <= hw.xMax; x += 20) hwIdx.set(x, addNode(`hw:${x}`, x, curveZ(x)));
  const xs = [...area.crossStreetsX].sort((a, b) => a - b);
  xs.forEach(x => { if (!hwIdx.has(x)) hwIdx.set(x, addNode(`hw:${x}`, x, curveZ(x))); });
  const sortedHwX = [...hwIdx.keys()].sort((a, b) => a - b);
  for (let i = 1; i < sortedHwX.length; i++) {
    const a = hwIdx.get(sortedHwX[i - 1]), b = hwIdx.get(sortedHwX[i]);
    link(a, b, Math.hypot(navNodes[b].x - navNodes[a].x, navNodes[b].z - navNodes[a].z));
  }

  const crossNodes = [];
  area.roads.crossStreets.forEach(cs => {
    const zTop = cs.z - cs.length / 2, zBot = cs.z + cs.length / 2;
    const zSet = new Set([zTop, curveZ(cs.x), zBot]);
    area.roads.coastalRoads.forEach(cr => {
      const half = cr.length / 2;
      if (cs.x >= cr.x - half - 4 && cs.x <= cr.x + half + 4 && cr.z >= zTop - 2 && cr.z <= zBot + 2) zSet.add(cr.z);
    });
    const zs = [...zSet].sort((a, b) => a - b);
    let prev = null;
    zs.forEach(z => {
      const isHw = Math.abs(z - curveZ(cs.x)) < 0.01;
      const idx = isHw ? hwIdx.get(cs.x) : addNode(`cs:${cs.x}:${z.toFixed(1)}`, cs.x, z);
      crossNodes.push({ x: cs.x, z, idx });
      if (prev !== null) link(prev, idx, Math.hypot(navNodes[idx].x - navNodes[prev].x, navNodes[idx].z - navNodes[prev].z));
      prev = idx;
    });
  });

  area.roads.coastalRoads.forEach((cr, ci) => {
    const x0 = cr.x - cr.length / 2, x1 = cr.x + cr.length / 2;
    const pts = new Set([x0, x1]);
    crossNodes.forEach(cn => { if (Math.abs(cn.z - cr.z) <= 2.5 && cn.x >= x0 - 4 && cn.x <= x1 + 4) pts.add(cn.x); });
    const sortedX = [...pts].sort((a, b) => a - b);
    let prev = null;
    sortedX.forEach(x => {
      const match = crossNodes.find(cn => Math.abs(cn.x - x) < 0.5 && Math.abs(cn.z - cr.z) <= 2.5);
      const idx = match ? match.idx : addNode(`cr:${ci}:${x.toFixed(1)}`, x, cr.z);
      if (prev !== null) link(prev, idx, Math.hypot(navNodes[idx].x - navNodes[prev].x, navNodes[idx].z - navNodes[prev].z));
      prev = idx;
    });
  });

  area.roads.bridges.forEach((br, bi) => {
    const endIdx = addNode(`br:${bi}`, br.x, br.z);
    let best = 0, bestD = Infinity;
    for (let i = 0; i < navNodes.length; i++) {
      if (i === endIdx) continue;
      const d = Math.hypot(navNodes[i].x - br.x, navNodes[i].z - br.z);
      if (d < bestD) { bestD = d; best = i; }
    }
    if (bestD < 120) link(endIdx, best, bestD);
  });

  return { nodes: navNodes, adj };
}

function nearestNode(nav, x, z) {
  let best = 0, bestD = Infinity;
  for (let i = 0; i < nav.nodes.length; i++) {
    const d = Math.hypot(nav.nodes[i].x - x, nav.nodes[i].z - z);
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

let _nav = null;
const ensureNav = () => (_nav || (_nav = buildNavGraph(KEY_LENTO)));

export function computeRoute(fromX, fromZ, toX, toZ, area = KEY_LENTO) {
  const nav = area === KEY_LENTO ? ensureNav() : buildNavGraph(area);
  if (Math.hypot(toX - fromX, toZ - fromZ) < 22) return [{ x: fromX, z: fromZ }, { x: toX, z: toZ }];
  const start = nearestNode(nav, fromX, fromZ), goal = nearestNode(nav, toX, toZ);
  if (start === goal) return [{ x: fromX, z: fromZ }, { x: toX, z: toZ }];

  const N = nav.nodes.length;
  const dist = new Float64Array(N).fill(Infinity);
  const prev = new Int32Array(N).fill(-1);
  const used = new Uint8Array(N);
  dist[start] = 0;

  for (let step = 0; step < N; step++) {
    let u = -1, best = Infinity;
    for (let i = 0; i < N; i++) if (!used[i] && dist[i] < best) { best = dist[i]; u = i; }
    if (u === -1 || u === goal) break;
    used[u] = 1;
    const edges = nav.adj.get(u);
    for (let j = 0; j < edges.length; j++) {
      const e = edges[j], nd = dist[u] + e.w;
      if (nd < dist[e.to]) { dist[e.to] = nd; prev[e.to] = u; }
    }
  }
  if (prev[goal] === -1) return [{ x: fromX, z: fromZ }, { x: toX, z: toZ }];

  const roadPts = [];
  for (let cur = goal; cur !== -1; cur = prev[cur]) roadPts.push({ x: nav.nodes[cur].x, z: nav.nodes[cur].z });
  roadPts.reverse();
  return [{ x: fromX, z: fromZ }, ...roadPts, { x: toX, z: toZ }];
}

export const GPS = {
  target: null,
  route: [],
  roadPts: [],
  lastRecompute: 0,
  arrivedFlash: 0,
  rerouteCount: 0,

  setWaypoint(wx, wz, label = 'WAYPOINT', fromX = 0, fromZ = 0) {
    this.target = { x: wx, z: wz, label };
    const full = computeRoute(fromX, fromZ, wx, wz);
    this.roadPts = full.slice(1);
    this.route = full;
    this.lastRecompute = Date.now();
    this.arrivedFlash = 0;
    return this.route;
  },
  clear() { this.target = null; this.route = []; this.roadPts = []; },
  distanceTo(px, pz) {
    if (!this.target) return 0;
    if (this.route.length < 2) return Math.round(Math.hypot(this.target.x - px, this.target.z - pz));
    let total = 0;
    for (let i = 1; i < this.route.length; i++) total += Math.hypot(this.route[i].x - this.route[i - 1].x, this.route[i].z - this.route[i - 1].z);
    return Math.round(total);
  },
  update(px, pz) {
    if (!this.target) return false;
    if (Math.hypot(this.target.x - px, this.target.z - pz) < 10) {
      this.clear(); this.arrivedFlash = Date.now() + 2000; return true;
    }

    let bestIdx = 0, bestDist = Infinity, bestPt = null;
    if (this.roadPts.length >= 2) {
      for (let i = 0; i < this.roadPts.length - 1; i++) {
        const cp = closestPointOnSegment(px, pz, this.roadPts[i], this.roadPts[i + 1]);
        if (cp.dist < bestDist) { bestDist = cp.dist; bestIdx = i; bestPt = { x: cp.x, z: cp.z }; }
      }
    } else if (this.roadPts.length === 1) {
      bestDist = Math.hypot(this.roadPts[0].x - px, this.roadPts[0].z - pz);
    }

    const now = Date.now();
    if (bestDist > 16 && now - this.lastRecompute > 500) {
      const full = computeRoute(px, pz, this.target.x, this.target.z);
      this.roadPts = full.slice(1);
      this.route = full;
      this.lastRecompute = now;
      this.rerouteCount++;
      return false;
    }

    if (bestPt && this.roadPts.length >= 2) {
      this.roadPts = [bestPt, ...this.roadPts.slice(bestIdx + 1)];
      this.route = [{ x: px, z: pz }, ...this.roadPts];
    } else {
      this.route = [{ x: px, z: pz }, { x: this.target.x, z: this.target.z }];
    }
    return false;
  }
};
