// Pure-data road lane spline graph with curved quadratic Bezier intersection turns.
// Headless (no Three.js or DOM dependency) so validate-data.mjs and future Stage 7 traffic AI share it.

export function sampleQuadBezier(p0, p1, p2, samples = 8) {
  const pts = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const u = 1 - t;
    pts.push({
      x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
      z: u * u * p0.z + 2 * u * t * p1.z + t * t * p2.z
    });
  }
  return pts;
}

export function polylineLength(pts) {
  let len = 0;
  for (let i = 1; i < pts.length; i++) {
    len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
  }
  return len;
}

export function samplePolyline(pts, t) {
  if (!pts.length) return { x: 0, z: 0, dx: 1, dz: 0 };
  if (pts.length === 1) return { x: pts[0].x, z: pts[0].z, dx: 1, dz: 0 };
  const clamped = Math.max(0, Math.min(1, t));
  const total = polylineLength(pts) || 1;
  let target = clamped * total;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const seg = Math.hypot(b.x - a.x, b.z - a.z);
    if (target <= seg || i === pts.length - 1) {
      const f = seg > 1e-6 ? Math.max(0, Math.min(1, target / seg)) : 0;
      const dx = seg > 1e-6 ? (b.x - a.x) / seg : 1;
      const dz = seg > 1e-6 ? (b.z - a.z) / seg : 0;
      return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, dx, dz };
    }
    target -= seg;
  }
  const last = pts[pts.length - 1], prev = pts[pts.length - 2];
  const l = Math.hypot(last.x - prev.x, last.z - prev.z) || 1;
  return { x: last.x, z: last.z, dx: (last.x - prev.x) / l, dz: (last.z - prev.z) / l };
}

function sampleHighwaySegment(curveZ, x0, x1, laneOffset, step = 10) {
  const n = Math.max(2, Math.ceil(Math.abs(x1 - x0) / step));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * (i / n);
    pts.push({ x, z: curveZ(x) + laneOffset });
  }
  return pts;
}

/**
 * Builds directed lane segments and quadratic Bezier curved turn connectors at every
 * main highway x cross-street intersection and secondary road junction.
 */
export function buildRoadGraph(area) {
  const { highway, crossStreets, coastalRoads } = area.roads;
  const curveZ = highway.curveZ || (() => highway.z || 0);
  const xs = [...area.crossStreetsX].sort((a, b) => a - b);

  const nodes = [];
  const segments = [];
  const turns = [];
  const byId = new Map();

  const addSeg = (id, kind, fromNode, toNode, pts, speed = 10) => {
    const seg = { id, kind, from: fromNode, to: toNode, pts, length: polylineLength(pts), speed, next: [] };
    segments.push(seg);
    byId.set(id, seg);
    return seg;
  };

  // Highway intersection nodes (east-west along curveZ)
  xs.forEach(x => {
    nodes.push({ id: `hw@${x}`, kind: 'highway-cross', x, z: curveZ(x) });
  });

  // Highway continuous two-way lane splines split across intersections
  const hwStops = [highway.xMin, ...xs, highway.xMax];
  const laneOffsetE = 3.2;
  const laneOffsetW = -3.2;
  const rTurn = 4.5;

  for (let i = 0; i < hwStops.length - 1; i++) {
    const a = hwStops[i], b = hwStops[i + 1];
    const fromId = i === 0 ? 'hw-west-end' : `hw@${a}`;
    const toId = i === hwStops.length - 2 ? 'hw-east-end' : `hw@${b}`;
    const eSeg = addSeg(`hw-e-${i}`, 'highway-lane', fromId, toId, sampleHighwaySegment(curveZ, a, b, laneOffsetE), 11.5);
    const wSeg = addSeg(`hw-w-${i}`, 'highway-lane', toId, fromId, sampleHighwaySegment(curveZ, b, a, laneOffsetW), 11.5);
    if (i === hwStops.length - 2) eSeg.wrapTo = 'hw-e-0';
    if (i === 0) wSeg.wrapTo = `hw-w-${hwStops.length - 2}`;
  }

  // Cross-street north/south lane splines (two-way, offset +-1.75 m) with curved end turnarounds
  crossStreets.forEach(cs => {
    const zTop = cs.z - cs.length / 2 + 4.2;
    const zBot = cs.z + cs.length / 2 - 4.2;
    const hwz = curveZ(cs.x);
    nodes.push({ id: `cs-n@${cs.x}`, kind: 'cross-end', x: cs.x, z: zTop });
    nodes.push({ id: `cs-s@${cs.x}`, kind: 'cross-end', x: cs.x, z: zBot });

    // North leg <-> Highway intersection
    const nIn = addSeg(`cs-n-in-${cs.x}`, 'cross-lane', `cs-n@${cs.x}`, `hw@${cs.x}`, [{ x: cs.x - 1.75, z: zTop }, { x: cs.x - 1.75, z: hwz - rTurn }], 8.5);
    const nOut = addSeg(`cs-n-out-${cs.x}`, 'cross-lane', `hw@${cs.x}`, `cs-n@${cs.x}`, [{ x: cs.x + 1.75, z: hwz - rTurn }, { x: cs.x + 1.75, z: zTop }], 8.5);
    // Highway intersection <-> South leg
    const sOut = addSeg(`cs-s-out-${cs.x}`, 'cross-lane', `hw@${cs.x}`, `cs-s@${cs.x}`, [{ x: cs.x - 1.75, z: hwz + rTurn }, { x: cs.x - 1.75, z: zBot }], 8.5);
    const sIn = addSeg(`cs-s-in-${cs.x}`, 'cross-lane', `cs-s@${cs.x}`, `hw@${cs.x}`, [{ x: cs.x + 1.75, z: zBot }, { x: cs.x + 1.75, z: hwz + rTurn }], 8.5);

    // Smooth curved U-turn loop-backs at both dead-end cross-street tips (keeps cars inside asphalt)
    const nTurn = addSeg(
      `uturn-n-${cs.x}`,
      'turn-uturn',
      `cs-n@${cs.x}`,
      `cs-n@${cs.x}`,
      sampleQuadBezier({ x: cs.x + 1.75, z: zTop }, { x: cs.x, z: zTop - 3.6 }, { x: cs.x - 1.75, z: zTop }, 6),
      5.2
    );
    nOut.next.push(nTurn.id);
    nTurn.next.push(nIn.id);
    turns.push(nTurn.id);

    const sTurn = addSeg(
      `uturn-s-${cs.x}`,
      'turn-uturn',
      `cs-s@${cs.x}`,
      `cs-s@${cs.x}`,
      sampleQuadBezier({ x: cs.x - 1.75, z: zBot }, { x: cs.x, z: zBot + 3.6 }, { x: cs.x + 1.75, z: zBot }, 6),
      5.2
    );
    sOut.next.push(sTurn.id);
    sTurn.next.push(sIn.id);
    turns.push(sTurn.id);
  });

  // Coastal / loop road two-way lane splines
  coastalRoads.forEach((cr, idx) => {
    const x0 = cr.x - cr.length / 2;
    const x1 = cr.x + cr.length / 2;
    const off = Math.min(1.6, cr.width * 0.25);
    addSeg(`cr-e-${idx}`, 'coastal-lane', `cr-w@${cr.id || idx}`, `cr-e@${cr.id || idx}`, [{ x: x0, z: cr.z + off }, { x: x1, z: cr.z + off }], 8.0);
    addSeg(`cr-w-${idx}`, 'coastal-lane', `cr-e@${cr.id || idx}`, `cr-w@${cr.id || idx}`, [{ x: x1, z: cr.z - off }, { x: x0, z: cr.z - off }], 8.0);
  });

  // Curved quadratic Bezier intersection turns at every highway x cross-street junction
  xs.forEach((x, idx) => {
    const hwz = curveZ(x);
    const eIn = byId.get(`hw-e-${idx}`);
    const eOut = byId.get(`hw-e-${idx + 1}`);
    const wIn = byId.get(`hw-w-${idx + 1}`);
    const wOut = byId.get(`hw-w-${idx}`);
    const nOut = byId.get(`cs-n-out-${x}`);
    const sOut = byId.get(`cs-s-out-${x}`);
    const nIn = byId.get(`cs-n-in-${x}`);
    const sIn = byId.get(`cs-s-in-${x}`);

    const corner = { x, z: hwz };
    const addTurn = (fromSeg, toSeg, p0, ctrl, p2, kind) => {
      if (!fromSeg || !toSeg) return;
      const pts = sampleQuadBezier(p0, ctrl, p2, 6);
      const tSeg = addSeg(`turn-${fromSeg.id}->${toSeg.id}`, kind, fromSeg.to, toSeg.from, pts, 6.8);
      fromSeg.next.push(tSeg.id);
      tSeg.next.push(toSeg.id);
      turns.push(tSeg.id);
    };

    // Straight-through connections
    if (eIn && eOut) eIn.next.push(eOut.id);
    if (wIn && wOut) wIn.next.push(wOut.id);
    if (nIn && sOut) nIn.next.push(sOut.id);
    if (sIn && nOut) sIn.next.push(nOut.id);

    // Eastbound turns (right -> south, left -> north)
    addTurn(eIn, sOut, { x: x - rTurn, z: curveZ(x - rTurn) + laneOffsetE }, { x: x - 1.75, z: hwz + laneOffsetE }, { x: x - 1.75, z: hwz + rTurn }, 'turn-right');
    addTurn(eIn, nOut, { x: x - rTurn, z: curveZ(x - rTurn) + laneOffsetE }, { x: x + 1.75, z: hwz + laneOffsetE }, { x: x + 1.75, z: hwz - rTurn }, 'turn-left');

    // Westbound turns (right -> north, left -> south)
    addTurn(wIn, nOut, { x: x + rTurn, z: curveZ(x + rTurn) + laneOffsetW }, { x: x + 1.75, z: hwz + laneOffsetW }, { x: x + 1.75, z: hwz - rTurn }, 'turn-right');
    addTurn(wIn, sOut, { x: x + rTurn, z: curveZ(x + rTurn) + laneOffsetW }, { x: x - 1.75, z: hwz + laneOffsetW }, { x: x - 1.75, z: hwz + rTurn }, 'turn-left');

    // Southbound turns (from north leg -> east / west)
    addTurn(nIn, eOut, { x: x - 1.75, z: hwz - rTurn }, { x: x - 1.75, z: hwz + laneOffsetE }, { x: x + rTurn, z: curveZ(x + rTurn) + laneOffsetE }, 'turn-left');
    addTurn(nIn, wOut, { x: x - 1.75, z: hwz - rTurn }, { x: x - 1.75, z: hwz + laneOffsetW }, { x: x - rTurn, z: curveZ(x - rTurn) + laneOffsetW }, 'turn-right');

    // Northbound turns (from south leg -> west / east)
    addTurn(sIn, wOut, { x: x + 1.75, z: hwz + rTurn }, { x: x + 1.75, z: hwz + laneOffsetW }, { x: x - rTurn, z: curveZ(x - rTurn) + laneOffsetW }, 'turn-left');
    addTurn(sIn, eOut, { x: x + 1.75, z: hwz + rTurn }, { x: x + 1.75, z: hwz + laneOffsetE }, { x: x + rTurn, z: curveZ(x + rTurn) + laneOffsetE }, 'turn-right');

    // Keep corner referenced cleanly for debugging
    corner.id = `hw@${x}`;
  });

  return { nodes, segments, turns, byId };
}

export function getNextSegments(graph, segId) {
  const seg = graph.byId.get(segId);
  if (!seg) return [];
  return seg.next.map(id => graph.byId.get(id)).filter(Boolean);
}
