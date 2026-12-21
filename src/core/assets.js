// AssetManager: loads external textures/audio listed in config/assets.js with progress and graceful fallback.
// A failed asset never stops the game: procedural textures (engine/textures.js) and synthesized audio are used instead.
import * as THREE from 'three';
export class AssetManager {
  constructor() { this.textures = new Map(); this.buffers = new Map(); this.failed = []; }
  async load(manifest, onProgress) {
    const jobs = [];
    for (const [k, u] of Object.entries(manifest.textures || {})) jobs.push(['t', k, u]);
    for (const [k, u] of Object.entries(manifest.audio || {})) jobs.push(['a', k, u]);
    let done = 0;
    const tick = () => onProgress && onProgress(++done / jobs.length);
    await Promise.all(jobs.map(async ([t, k, u]) => {
      try {
        if (t === 't') this.textures.set(k, await new Promise((ok, no) => new THREE.TextureLoader().load(u, ok, undefined, no)));
        else { const r = await fetch(u); if (!r.ok) throw new Error('HTTP ' + r.status); this.buffers.set(k, await r.arrayBuffer()); }
      } catch (e) { this.failed.push(k); console.warn('Asset failed, using fallback:', k, e); }
      tick();
    }));
    if (!jobs.length && onProgress) onProgress(1);
  }
  texture(k) { return this.textures.get(k) || null; }
}
export const assets = new AssetManager();
