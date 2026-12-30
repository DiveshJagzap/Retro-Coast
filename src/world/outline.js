import * as THREE from 'three';

// Shared inverted-hull comic-ink outline helper for Revamps A–D.
// Reuses a single BackSide material and each mesh's own geometry (zero wireframe clutter, zero extra geometry memory).
export const INK_HEX = 0x1b1024;
export const OUTLINE_MAT = new THREE.MeshBasicMaterial({
  color: INK_HEX,
  side: THREE.BackSide
});

// Compute per-axis scale so the outline keeps an even world-space thickness on thin/elongated parts.
export function hullScale(w, h, d, thick = 0.032) {
  return [
    1 + (thick * 2) / Math.max(0.08, w),
    1 + (thick * 2) / Math.max(0.08, h),
    1 + (thick * 2) / Math.max(0.08, d)
  ];
}

// Attach a BackSide silhouette hull sharing mesh.geometry (no cast/receive shadow).
export function addHull(mesh, scale = 1.055, thick = 0) {
  const hull = new THREE.Mesh(mesh.geometry, OUTLINE_MAT);
  if (Array.isArray(scale)) {
    hull.scale.set(scale[0], scale[1], scale[2]);
  } else if (thick > 0) {
    // Expand using the mesh's own scale-compensated axes (ideal for unit primitives).
    const sx = Math.abs(mesh.scale.x) || 1;
    const sy = Math.abs(mesh.scale.y) || 1;
    const sz = Math.abs(mesh.scale.z) || 1;
    hull.scale.set(
      1 + (thick * 2) / sx,
      1 + (thick * 2) / sy,
      1 + (thick * 2) / sz
    );
  } else {
    hull.scale.setScalar(scale);
  }
  hull.castShadow = false;
  hull.receiveShadow = false;
  mesh.add(hull);
  return hull;
}

// Build a toon mesh with an attached inverted-hull outline.
export function withHull(geo, mat, scale = 1.055, thick = 0) {
  const m = new THREE.Mesh(geo, mat);
  addHull(m, scale, thick);
  return m;
}

// Cached seam-free smooth-normal inverted-hull outline for beveled/extruded or off-center shapes.
// Averages normals across vertices sharing the same quantized position so hard corners never split or drift.
const _SHULL = {};
export function buildSmoothHullGeo(srcGeo, thick = 0.04) {
  const key = `${srcGeo.uuid}_${thick.toFixed(3)}`;
  if (_SHULL[key]) return _SHULL[key];

  const g = srcGeo.clone();
  const pos = g.attributes.position;
  if (!g.attributes.normal) g.computeVertexNormals();
  const nrm = g.attributes.normal;

  const acc = new Map();
  for (let i = 0; i < pos.count; i++) {
    const k = `${Math.round(pos.getX(i) * 1000)},${Math.round(pos.getY(i) * 1000)},${Math.round(pos.getZ(i) * 1000)}`;
    let v = acc.get(k);
    if (!v) { v = [0, 0, 0]; acc.set(k, v); }
    v[0] += nrm.getX(i);
    v[1] += nrm.getY(i);
    v[2] += nrm.getZ(i);
  }
  for (let i = 0; i < pos.count; i++) {
    const k = `${Math.round(pos.getX(i) * 1000)},${Math.round(pos.getY(i) * 1000)},${Math.round(pos.getZ(i) * 1000)}`;
    const v = acc.get(k);
    const len = Math.hypot(v[0], v[1], v[2]) || 1;
    pos.setXYZ(
      i,
      pos.getX(i) + (v[0] / len) * thick,
      pos.getY(i) + (v[1] / len) * thick,
      pos.getZ(i) + (v[2] / len) * thick
    );
  }
  pos.needsUpdate = true;
  _SHULL[key] = g;
  return g;
}

export function addSmoothHull(mesh, thick = 0.04) {
  const hull = new THREE.Mesh(buildSmoothHullGeo(mesh.geometry, thick), OUTLINE_MAT);
  hull.castShadow = false;
  hull.receiveShadow = false;
  mesh.add(hull);
  return hull;
}
