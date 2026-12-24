// Pure math helper for 1-pixel orthographic camera snapping (anti-shimmer).
// Projects the target onto the camera's right/up basis vectors, rounds each coordinate
// to the exact world-units-per-pixel increment, and returns the snapped target offset.
export function snapTargetToGrid(tx, ty, tz, rx, ry, rz, ux, uy, uz, wppX, wppY) {
  if (!(wppX > 0) || !(wppY > 0)) return { x: tx, y: ty, z: tz };
  const pr = tx * rx + ty * ry + tz * rz;
  const pu = tx * ux + ty * uy + tz * uz;
  const dr = Math.round(pr / wppX) * wppX - pr;
  const du = Math.round(pu / wppY) * wppY - pu;
  return {
    x: tx + rx * dr + ux * du,
    y: ty + ry * dr + uy * du,
    z: tz + rz * dr + uz * du
  };
}

// Compute camera basis vectors (right, up) for an offset vector pointing from target to camera.
export function computeOrthoBasis(ox, oy, oz) {
  // Forward points from camera to target: (-ox, -oy, -oz)
  const fl = Math.hypot(ox, oy, oz) || 1;
  const fx = -ox / fl, fy = -oy / fl, fz = -oz / fl;
  // right = normalize(forward x worldUp(0,1,0)) = (-fz, 0, fx)
  const rl = Math.hypot(-fz, fx) || 1;
  const rx = -fz / rl, ry = 0, rz = fx / rl;
  // up = right x forward
  const ux = ry * fz - rz * fy;
  const uy = rz * fx - rx * fz;
  const uz = rx * fy - ry * fx;
  return { rx, ry, rz, ux, uy, uz };
}
