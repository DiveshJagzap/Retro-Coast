import { CamC } from '../camera/camera.js';
import { Save } from '../core/save.js';
import { $ } from '../core/util.js';
import { setQ } from '../engine/renderer.js';
import { Controls } from '../input/controls.js';
import { clearInput } from '../input/input.js';
import { P } from '../player/player.js';
import { ov, toast } from '../ui/ui.js';
import { NPC } from '../npc/npc.js';
import { Veh } from '../vehicles/vehicles.js';

export const Game = {
  paused: false,
  playing: false,
  ocean: null,
  wanted: 0,
  lastCrime: null,
  triggerCrime(label = 'CRIME', x = P.x, z = P.z) {
    this.wanted = Math.min(6, Math.max(1, this.wanted + 1));
    this.lastCrime = { label, x, z, t: performance.now() / 1000 };
    NPC.alert(x, z, label, label === 'EXPLOSION' ? 38 : 28);
    this.hud();
    toast(`${label}! (+1★)`);
  },
  onExplosion(x, z, radius = 38) {
    NPC.alert(x, z, 'EXPLOSION', radius);
  },
  start(cont) {
    if (!cont) Save.reset();
    P.x = Save.d.x; P.z = Save.d.z;
    if (!P.ok(P.x, P.z)) { P.x = 6; P.z = -12.5; }
    CamC.x = P.x; CamC.z = P.z;
    P.g.position.set(P.x, 0.12, P.z);
    ov('none');
    $('hud').style.display = 'block';
    $('hint').style.display = Save.d.showHints ? 'block' : 'none';
    if (P.veh) { P.veh.drv = false; P.veh = null; P.g.visible = true; }
    Controls.set('walk');
    clearInput();
    this.playing = true;
    this.paused = false;
    this.hud();
    setQ(Save.d.q);
  },
  use() {
    if (!this.playing || this.paused) return;
    if (P.veh) Veh.exit();
    else { const v = Veh.near(); if (v) Veh.enter(v); }
  },
  prompt() {
    const v = P.veh ? null : Veh.near();
    const u = $('use'), p = $('pr'), sb = $('spdbox');
    const on = !!(v || P.veh);
    u.style.display = on ? 'block' : 'none';
    if (P.veh) {
      u.textContent = 'EXIT';
      u.style.background = '#d64045';
      u.style.color = '#ffffff';
      p.style.display = 'none';
      sb.style.display = 'block';
      const kmh = Math.round(Math.hypot(P.vx, P.vz) * 3.6);
      const hpPct = Math.max(0, Math.min(100, Math.round((P.veh.hp / (P.veh.maxHp || 100)) * 100)));
      $('spd-val').textContent = String(kmh);
      $('spd-name').textContent = P.veh.onFire ? 'ON FIRE!' : (P.veh.wrecked || P.veh.hp <= 0) ? 'WRECKED' : P.veh.name;
      const bar = $('vhp-b');
      bar.style.width = hpPct + '%';
      bar.style.background = hpPct > 55 ? '#8be04e' : hpPct > 25 ? '#f9c74f' : '#e4572e';
    } else {
      sb.style.display = 'none';
      p.style.display = on ? 'block' : 'none';
      if (v) {
        const act = v.boat ? 'BOARD' : (v.occupied && !v.wrecked) ? 'HIJACK' : 'ENTER';
        u.textContent = act;
        u.style.background = v.boat ? '#3a86ff' : act === 'HIJACK' ? '#e4572e' : '#2fb5a8';
        u.style.color = (v.boat || act === 'HIJACK') ? '#ffffff' : '#1b1024';
        const t = 'E / ' + act + ' ' + v.name;
        if (p.textContent !== t) p.textContent = t;
      }
    }
  },

  hud() {
    $('cash').textContent = '$' + Save.d.cash;
    document.querySelectorAll('#st i').forEach((e, i) => e.className = i < this.wanted ? 'on' : '');
  },
  pause(p) {
    if (!this.playing) return;
    this.paused = p;
    if (p) clearInput();
    ov(p ? 'pause' : 'none');
    if (p) this.save();
  },
  save() {
    Save.d.x = +P.x.toFixed(1);
    Save.d.z = +P.z.toFixed(1);
    Save.store();
  },
  title() {
    this.paused = false;
    this.playing = false;
    clearInput();
    if (P.veh) { P.veh.drv = false; P.veh = null; P.g.visible = true; }
    $('use').style.display = $('pr').style.display = $('spdbox').style.display = 'none';
    this.save();
    Save.load();
    ov('title');
    $('hud').style.display = 'none';
    $('ct').disabled = !Save.has;
  }
};

export function fullscreen() {
  const d = document.documentElement;
  (d.requestFullscreen ? d.requestFullscreen() : Promise.reject())
    .catch(() => {})
    .then(() => { try { return screen.orientation.lock('landscape'); } catch (e) {} })
    .catch(() => {});
}
