// Pure-data pedestrian sidewalk, crosswalk, cross-street walkway, boardwalk & doorway graph.
// Headless (no Three.js or DOM dependency) so validate-data.mjs and Stage 20 NPC AI share it.

export function buildPedestrianGraph(area) {
  const { highway, crossStreets, coastalRoads } = area.roads;
  const curveZ = highway.curveZ || (() => highway.z || 0);
  const xs = [...area.crossStreetsX].sort((a, b) => a - b);
  const swZ = highway.sidewalkZ || 10.2;
  const xwOff = 4.3; // Matches world.js zebra crosswalk placement (cx ± 4.3)
  const csWalkOff = 4.6; // Safe sidewalk verge beside 7 m wide cross streets

  const nodes = [];
  const edges = [];
  const byId = new Map();
  const adj = new Map();

  const addNode = (id, x, z, kind = 'sidewalk', extra = null) => {
    if (byId.has(id)) return byId.get(id);
    const n = Object.assign({ id, x: +x.toFixed(2), z: +z.toFixed(2), kind }, extra || {});
    nodes.push(n);
    byId.set(id, n);
    adj.set(id, []);
    return n;
  };

  const addEdge = (aId, bId, kind = 'sidewalk', weight = 1) => {
    const a = byId.get(aId), b = byId.get(bId);
    if (!a || !b || aId === bId) return null;
    if (adj.get(aId).some(e => e.to === bId)) return null;
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    if (len < 0.05) return null;
    const edge = { a: aId, b: bId, kind, len, weight };
    edges.push(edge);
    adj.get(aId).push({ to: bId, kind, len, weight });
    adj.get(bId).push({ to: aId, kind, len, weight });
    return edge;
  };

  const linkChain = (ids, kind = 'sidewalk', weight = 1) => {
    for (let i = 1; i < ids.length; i++) addEdge(ids[i - 1], ids[i], kind, weight);
  };

  // 1. Main highway north & south sidewalk spines (curved along highwayZ).
  // Include outer ends, every crosswalk edge (cx ± 4.3), and key doorway/midblock junctions.
  const hwPtsSet = new Set([-256, 256, -158, -98, -4, 44, 53.5, 63, 72.5, 158]);
  xs.forEach(cx => {
    hwPtsSet.add(+(cx - xwOff).toFixed(2));
    hwPtsSet.add(+(cx + xwOff).toFixed(2));
  });
  const hwXs = [...hwPtsSet].sort((a, b) => a - b);

  const northIds = [];
  const southIds = [];
  hwXs.forEach(x => {
    const hz = curveZ(x);
    const nId = addNode(`hw-n@${x}`, x, hz - swZ, 'sidewalk').id;
    const sId = addNode(`hw-s@${x}`, x, hz + swZ, 'sidewalk').id;
    northIds.push(nId);
    southIds.push(sId);
  });
  linkChain(northIds, 'sidewalk', 1.0);
  linkChain(southIds, 'sidewalk', 1.0);

  // 2. Zebra crosswalks connecting north <-> south sidewalk at every cross-street intersection
  xs.forEach(cx => {
    const lx = +(cx - xwOff).toFixed(2);
    const rx = +(cx + xwOff).toFixed(2);
    addEdge(`hw-n@${lx}`, `hw-s@${lx}`, 'crosswalk', 0.55);
    addEdge(`hw-n@${rx}`, `hw-s@${rx}`, 'crosswalk', 0.55);
  });

  // 3. Cross-street side walkways (north & south of highway, aligned with crosswalk edges)
  const northBack = coastalRoads.find(r => r.id === 'north-back-rd');
  const southCoast = coastalRoads.find(r => r.id === 'south-coastal-rd');
  const nbZ = northBack ? northBack.z - northBack.width * 0.5 - 1.4 : -56.9; // -56.9 clear of lot
  const scZ = southCoast ? southCoast.z + southCoast.width * 0.5 + 1.4 : 58.9; // +58.9 south verge

  const nbConnectXs = [];
  const scConnectXs = [];

  crossStreets.forEach(cs => {
    const cx = cs.x;
    const hz = curveZ(cx);
    const lx = +(cx - xwOff).toFixed(2);
    const rx = +(cx + xwOff).toFixed(2);
    const wl = +(cx - csWalkOff).toFixed(2);
    const wr = +(cx + csWalkOff).toFixed(2);
    const topZ = Math.max(nbZ, cs.z - cs.length * 0.5 + 2.5);
    const botZ = Math.min(scZ, cs.z + cs.length * 0.5 - 2.5);

    // North cross-street legs
    const nbl = addNode(`cs-nb-l@${cx}`, wl, topZ, 'sidewalk').id;
    const nbr = addNode(`cs-nb-r@${cx}`, wr, topZ, 'sidewalk').id;
    addEdge(`hw-n@${lx}`, nbl, 'cross-walkway', 0.7);
    addEdge(`hw-n@${rx}`, nbr, 'cross-walkway', 0.7);
    addEdge(nbl, nbr, 'crosswalk', 0.35);
    nbConnectXs.push({ x: wl, id: nbl }, { x: wr, id: nbr });

    // South cross-street legs
    const sbl = addNode(`cs-sc-l@${cx}`, wl, botZ, 'sidewalk').id;
    const sbr = addNode(`cs-sc-r@${cx}`, wr, botZ, 'sidewalk').id;
    addEdge(`hw-s@${lx}`, sbl, 'cross-walkway', 0.7);
    addEdge(`hw-s@${rx}`, sbr, 'cross-walkway', 0.7);
    addEdge(sbl, sbr, 'crosswalk', 0.35);
    scConnectXs.push({ x: wl, id: sbl }, { x: wr, id: sbr });

    // Keep local mid-block walkway nodes accessible for residential / trailer park feel
    if (cx === -140) {
      const trEdge = addNode('cs-trailer-junc', wl, 36.2, 'sidewalk').id;
      addEdge(`hw-s@${lx}`, trEdge, 'cross-walkway', 0.75);
      addEdge(trEdge, sbl, 'cross-walkway', 0.75);
      // Trailer park walkway spur (clear south of parked vehicles at z=32 and north of trailers at z=42)
      const t1 = addNode('trailer-east', -158, 36.2, 'sidewalk').id;
      const t2 = addNode('trailer-mid', -178, 36.2, 'doorway', { door: true, label: 'TRAILERS' }).id;
      const t3 = addNode('trailer-west', -202, 36.2, 'doorway', { door: true, label: 'DALE' }).id;
      linkChain([trEdge, t1, t2, t3], 'doorway', 0.45);
    }

    // Extra south walkway tie-in for north-back-rd / marina corner
    if (cx === 115 || cx === 205) {
      const mTop = addNode(`marina-edge@${cx}`, cx === 115 ? wl : wr, -76.5, 'sidewalk').id;
      addEdge(cx === 115 ? nbl : nbr, mTop, 'cross-walkway', 0.5);
    }
    void hz;
  });

  // 4. North Back Road & Downtown Storefront Promenade
  const nbStops = new Map();
  nbConnectXs.forEach(p => nbStops.set(p.x, p.id));
  // Add downtown storefront walkway spurs on safe apron north of north-back-rd parking (-59)
  const dtBank = addNode('dt-bank-door', -46, -61.8, 'doorway', { door: true, label: 'COAST BANK' }).id;
  const dtPlaza = addNode('dt-plaza-door', -20, -61.8, 'doorway', { door: true, label: 'LENTO PLAZA' }).id;
  const dtArcade = addNode('dt-arcade-door', 6, -61.8, 'doorway', { door: true, label: 'ARCADE' }).id;
  const dtWest = addNode('dt-west-apron', -55.5, -56.9, 'sidewalk').id;
  const dtEast = addNode('dt-east-apron', 18.0, -56.9, 'sidewalk').id;
  const dtWestBack = addNode('dt-west-front', -55.5, -61.8, 'sidewalk').id;
  const dtEastBack = addNode('dt-east-front', 18.0, -61.8, 'sidewalk').id;
  nbStops.set(-55.5, dtWest);
  nbStops.set(18.0, dtEast);
  linkChain([dtWest, dtWestBack, dtBank, dtPlaza, dtArcade, dtEastBack, dtEast], 'doorway', 0.6);

  const nbChain = [...nbStops.entries()].sort((a, b) => a[0] - b[0]).map(e => e[1]);
  linkChain(nbChain, 'sidewalk', 0.8);

  // Marina promenade east-west link
  const mDockWalk = addNode('marina-dock-walk', 158, -77.5, 'doorway', { door: true, label: 'MARINA' }).id;
  linkChain(['marina-edge@115', mDockWalk, 'marina-edge@205'], 'sidewalk', 0.55);

  // 5. South Coastal Road walkway + Fruit Stand + KLPD Police + Beach Boardwalk
  const scStops = new Map();
  scConnectXs.forEach(p => scStops.set(p.x, p.id));

  // Ramp tie-ins matching props.js buildBoardwalk({ x: -16, z: 84, length: 216, width: 5.2, deckY: 0.42 })
  const bwRamps = [-86.2, -16, 54.2];
  bwRamps.forEach((rx, i) => {
    const topId = addNode(`sc-ramp@${i}`, rx, scZ, 'sidewalk').id;
    scStops.set(rx, topId);
    const bwId = addNode(`bw-ramp@${i}`, rx, 84, 'boardwalk').id;
    addEdge(topId, bwId, 'boardwalk-ramp', 0.75);
  });

  // Boardwalk west-east deck spine (y = 0.42 resolved dynamically via elev())
  const bwWest = addNode('bw-west', -116, 84, 'boardwalk').id;
  const bwEast = addNode('bw-east', 84, 84, 'boardwalk').id;
  linkChain([bwWest, 'bw-ramp@0', 'bw-ramp@1', 'bw-ramp@2', bwEast], 'boardwalk', 0.9);

  // Fruit stand spur south of south-coastal-rd
  const fruitWalk = addNode('sc-fruit', 56, scZ, 'sidewalk').id;
  scStops.set(56, fruitWalk);
  const fruitDoor = addNode('door-fruit', 56, 65.2, 'doorway', { door: true, label: 'FRUIT' }).id;
  addEdge(fruitWalk, fruitDoor, 'doorway', 0.45);

  // KLPD Police walkway spur (between cruisers at x=154 & x=162)
  const klpdWalk = addNode('sc-klpd', 158, scZ, 'sidewalk').id;
  scStops.set(158, klpdWalk);
  const klpdMid = addNode('klpd-lot-aisle', 158, 39.2, 'sidewalk').id;
  const klpdDoor = addNode('door-klpd', 158, 33.2, 'doorway', { door: true, label: 'KLPD' }).id;
  linkChain([klpdWalk, klpdMid, klpdDoor], 'doorway', 0.45);

  const scChain = [...scStops.entries()].sort((a, b) => a[0] - b[0]).map(e => e[1]);
  linkChain(scChain, 'sidewalk', 0.85);

  // 6. Highway Commercial Doorway Spurs (placed cleanly along aprons clear of parked car centers)
  const addDoorSpur = (hwX, doorX, doorZ, label) => {
    const base = byId.get(`hw-n@${hwX}`);
    if (!base) return;
    const dId = addNode(`door-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`, doorX, doorZ, 'doorway', { door: true, label }).id;
    addEdge(base.id, dId, 'doorway', 0.35);
  };
  addDoorSpur(-4, -4, -12.6, "DOT'S DINER");
  addDoorSpur(-98, -98, -12.6, 'GAS');
  addDoorSpur(44, 44, -12.4, 'THRIFT');
  addDoorSpur(53.5, 53.5, -12.4, 'PAWN');
  addDoorSpur(63, 63, -12.4, 'VIDEO');
  addDoorSpur(72.5, 72.5, -12.4, 'LAUNDRY');
  addDoorSpur(158, 158, -16.8, "MELODY'S");

  return { nodes, edges, byId, adj };
}

export function getPedNeighbors(graph, nodeId) {
  return graph.adj.get(nodeId) || [];
}

export function nearestPedNode(graph, x, z, filterFn = null) {
  let best = null;
  let bestD = Infinity;
  for (let i = 0; i < graph.nodes.length; i++) {
    const n = graph.nodes[i];
    if (filterFn && !filterFn(n)) continue;
    const d = Math.hypot(n.x - x, n.z - z);
    if (d < bestD) {
      bestD = d;
      best = n;
    }
  }
  return best;
}
