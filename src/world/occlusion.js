// See-through occlusion fade system.
// When the player or driven vehicle moves behind a tall building or tree canopy along the
// camera line-of-sight (+28, +34, +28), smoothly fades that occluder to translucent so the
// player never loses sight of themselves.

const CAM_DX = 28;
const CAM_DZ = 28;
const CAM_LEN = Math.hypot(CAM_DX, CAM_DZ);
const DIR_X = CAM_DX / CAM_LEN;
const DIR_Z = CAM_DZ / CAM_LEN;

export const Occlusion = {
  items: [],
  clear() {
    this.items.length = 0;
  },
  // Registers a mesh (or array of meshes) whose material(s) can be cloned/faded safely.
  register(meshes, x, z, radius, height = 4) {
    const list = Array.isArray(meshes) ? meshes : [meshes];
    const mats = [];
    for (const m of list) {
      if (!m || !m.material) continue;
      const cloned = m.material.clone();
      cloned.transparent = true;
      cloned.opacity = 1;
      m.material = cloned;
      mats.push(cloned);
    }
    if (mats.length) {
      this.items.push({ mats, x, z, r: radius, h: height, cur: 1 });
    }
  },
  update(px, pz, dt = 0.016) {
    const rate = 1 - Math.exp(-10 * dt);
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      const dx = it.x - px;
      const dz = it.z - pz;
      // Project onto camera direction (positive = closer to camera than player).
      const along = dx * DIR_X + dz * DIR_Z;
      const across = Math.abs(-dx * DIR_Z + dz * DIR_X);
      const blocks = along > 0.2 && along < it.h * 2.6 + 6.0 && across < it.r + 2.4;
      const target = blocks ? 0.30 : 1.0;
      if (Math.abs(it.cur - target) > 0.01) {
        it.cur += (target - it.cur) * rate;
        if (Math.abs(it.cur - target) <= 0.01) it.cur = target;
        const needAlpha = it.cur < 0.99;
        for (let j = 0; j < it.mats.length; j++) {
          const mat = it.mats[j];
          mat.opacity = it.cur;
          mat.transparent = needAlpha;
          mat.depthWrite = !needAlpha;
        }
      }
    }
  }
};
