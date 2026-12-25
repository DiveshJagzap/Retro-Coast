// 128 m spatial chunk grid for fast per-chunk collision & nogo lookups (replacing full-world linear scans).

export class ChunkGrid {
  constructor(size = 128) {
    this.size = size;
    this.buckets = new Map();
    this.items = [];
    this._stamp = 0;
  }

  _key(cx, cz) {
    return `${cx},${cz}`;
  }

  clear() {
    this.buckets.clear();
    this.items.length = 0;
  }

  insert(box) {
    if (!box) return box;
    this.items.push(box);
    const s = this.size;
    const cx0 = Math.floor(box.x0 / s);
    const cx1 = Math.floor(box.x1 / s);
    const cz0 = Math.floor(box.z0 / s);
    const cz1 = Math.floor(box.z1 / s);
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const k = this._key(cx, cz);
        let list = this.buckets.get(k);
        if (!list) {
          list = [];
          this.buckets.set(k, list);
        }
        list.push(box);
      }
    }
    return box;
  }

  rebuild(list) {
    this.clear();
    for (let i = 0; i < list.length; i++) this.insert(list[i]);
  }

  // Returns deduplicated colliders overlapping the square [x-r, x+r] x [z-r, z+r].
  query(x, z, r = 0) {
    const s = this.size;
    const cx0 = Math.floor((x - r) / s);
    const cx1 = Math.floor((x + r) / s);
    const cz0 = Math.floor((z - r) / s);
    const cz1 = Math.floor((z + r) / s);

    // Fast path: single chunk lookup (vast majority of queries).
    if (cx0 === cx1 && cz0 === cz1) {
      return this.buckets.get(this._key(cx0, cz0)) || EMPTY;
    }

    const out = [];
    const stamp = ++this._stamp;
    for (let cx = cx0; cx <= cx1; cx++) {
      for (let cz = cz0; cz <= cz1; cz++) {
        const list = this.buckets.get(this._key(cx, cz));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          if (item._qs === stamp) continue;
          item._qs = stamp;
          out.push(item);
        }
      }
    }
    return out;
  }

  stats() {
    let maxPerChunk = 0;
    let totalRefs = 0;
    for (const list of this.buckets.values()) {
      totalRefs += list.length;
      if (list.length > maxPerChunk) maxPerChunk = list.length;
    }
    const chunks = this.buckets.size;
    return {
      chunkSize: this.size,
      chunks,
      items: this.items.length,
      avgPerChunk: chunks ? +(totalRefs / chunks).toFixed(2) : 0,
      maxPerChunk
    };
  }
}

const EMPTY = [];
