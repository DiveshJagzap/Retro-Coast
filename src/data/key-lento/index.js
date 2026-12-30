// Area bundle for Key Lento. World builders read this structure so maps can change without touching code.
import { CROSS_STREETS_X, ISLAND, ROADS, highwaySlope, highwayZ } from './roads.js';
import { LANDMARKS } from './landmarks.js';
import { SPAWNS } from './spawns.js';
import { NPCS } from './npcs.js';
import { VEGETATION } from './vegetation.js';
import { buildRoadGraph } from './splines.js';
import { buildPedestrianGraph } from './pedGraph.js';

export const KEY_LENTO = {
  id: 'key-lento',
  name: 'KEY LENTO',
  chunkSize: 128,
  island: ISLAND,
  crossStreetsX: CROSS_STREETS_X,
  roads: ROADS,
  highwayZ,
  highwaySlope,
  landmarks: LANDMARKS,
  spawns: SPAWNS,
  npcs: NPCS,
  vegetation: VEGETATION
};

KEY_LENTO.roadGraph = buildRoadGraph(KEY_LENTO);
KEY_LENTO.pedGraph = buildPedestrianGraph(KEY_LENTO);
