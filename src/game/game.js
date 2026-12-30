import { CamC } from '../camera/camera.js';
import { Save } from '../core/save.js';
import { $ } from '../core/util.js';
import { setQ } from '../engine/renderer.js';
import { Controls } from '../input/controls.js';
import { clearInput } from '../input/input.js';
import { P } from '../player/player.js';
import { Weapons } from '../player/weapons.js';
import { ov, toast } from '../ui/ui.js';
import { WeaponHUD } from '../ui/weaponCard.js';
import { NPC } from '../npc/npc.js';
import { Veh } from '../vehicles/vehicles.js';
import { Light } from '../world/lighting.js';
import { Wanted } from './wanted.js';

export const Game = {
  paused: false,
  playing: false,
  ocean: null,
  wanted: 0,
  lastCrime: null,
  triggerCrime(label = 'CRIME', x = P.x, z = P.z, opts = {}) {
    const res = Wanted.reportCrime(label, x, z, opts);
    this.wanted = Wanted.stars;
    this.lastCrime = Wanted.lastCrime;
    toast(`${label}! (${this.wanted}★)`);
    return res;
  },
  onExplosion(x, z, radius = 38, v = null) {
    const nearPlayer = this.playing && ((v && v.drv) || Math.hypot(x - P.x, z - P.z) < 28);
    if (nearPlayer) {
      this.triggerCrime('VEHICLE EXPLOSION', x, z, { radius });
    } else {
      NPC.alert(x, z, 'EXPLOSION', radius);
    }
  },
  syncSaveInfo() {
    const summary = Save.summary();
    const ctMeta = $('ct-meta');
    if (ctMeta) ctMeta.textContent = summary;
    const pInfo = $('psave-info');
    if (pInfo) pInfo.textContent = summary;
    const ct = $('ct');
    if (ct) ct.disabled = !Save.has;
  },
  start(cont) {
    if (!cont) Save.reset();
    P.x = Save.d.x; P.z = Save.d.z;
    if (!P.ok(P.x, P.z)) { P.x = 6; P.z = -12.5; }
    P.yaw = cont && Number.isFinite(Save.d.yaw) ? Save.d.yaw : 0;
    P.hp = cont && Number.isFinite(Save.d.hp) ? Math.max(1, Math.min(P.maxHp, Save.d.hp)) : P.maxHp;
    P.invuln = 0;
    if (cont && Number.isFinite(Save.d.tod)) {
      Light.h = ((Save.d.tod % 24) + 24) % 24;
      Light.set(Light.h);
    }
    CamC.x = P.x; CamC.z = P.z;
    P.g.position.set(P.x, 0.12, P.z);
    P.g.rotation.y = P.yaw;
    ov('none');
    $('hud').style.display = 'block';
    $('hint').style.display = Save.d.showHints ? 'block' : 'none';
    if (P.veh) { P.veh.drv = false; P.veh = null; P.g.visible = true; }
    Wanted.reset();
    Weapons.setDeckOpen(false);
    if (cont) Weapons.syncFromSave();
    else Weapons.resetDefaults();
    Controls.set('walk');
    clearInput();
    this.playing = true;
    this.paused = false;
    this.hud();
    WeaponHUD.render();
    this.syncSaveInfo();
    setQ(Save.d.q);
  },
  _wasInVeh: false,
  use() {
    if (!this.playing || this.paused) return;
    if (P.veh) Veh.exit();
    else { const v = Veh.near(); if (v) Veh.enter(v); }
  },
  prompt() {
    const inVeh = Boolean(P.veh);
    if (inVeh !== this._wasInVeh) {
      this._wasInVeh = inVeh;
      if (inVeh) Weapons.setDeckOpen(false);
      WeaponHUD.render();
    }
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
    const st = $('st');
    if (st) {
      st.classList.toggle('blink', Wanted.evading && this.wanted > 0 && this.wanted < 6);
      st.classList.toggle('max', this.wanted >= 6);
      const stars = st.querySelectorAll('i');
      stars.forEach((e, i) => {
        const on = i < this.wanted;
        const flash = on && Wanted.flashT > 0 && i === Wanted.flashStar;
        e.className = (on ? 'on' : '') + (flash ? ' flash' : '');
      });
    }
    const hb = $('hpb');
    if (hb) {
      const pct = Math.max(0, Math.min(100, Math.round((P.hp / (P.maxHp || 100)) * 100)));
      hb.style.width = pct + '%';
      hb.style.background = pct > 55 ? '#8be04e' : pct > 25 ? '#f9c74f' : '#d62828';
    }
  },
  pause(p) {
    if (!this.playing) return;
    this.paused = p;
    if (p) { clearInput(); Weapons.setDeckOpen(false); this.save(false); }
    ov(p ? 'pause' : 'none');
  },
  save(manual = false) {
    Save.d.x = +P.x.toFixed(1);
    Save.d.z = +P.z.toFixed(1);
    Save.d.yaw = +P.yaw.toFixed(3);
    Save.d.hp = Math.max(1, Math.round(P.hp || P.maxHp));
    Save.d.tod = +Light.h.toFixed(3);
    Save.d.savedAt = Date.now();
    Weapons.writeToSave();
    Save.store();
    this.syncSaveInfo();
    if (manual) toast('GAME SAVED ON DEVICE');
  },
  title() {
    this.paused = false;
    this.playing = false;
    clearInput();
    Weapons.setDeckOpen(false);
    if (P.veh) { P.veh.drv = false; P.veh = null; P.g.visible = true; }
    Wanted.reset();
    $('use').style.display = $('pr').style.display = $('spdbox').style.display = 'none';
    this.save(false);
    Save.load();
    ov('title');
    $('hud').style.display = 'none';
    this.syncSaveInfo();
  }
};

Wanted.attach(Game);
NPC.onPedHit = (n) => {
  if (Game.playing) Game.triggerCrime(n.isCop ? 'HIT OFFICER' : 'HIT PEDESTRIAN', n.x, n.z);
};

export function fullscreen() {
  const d = document.documentElement;
  (d.requestFullscreen ? d.requestFullscreen() : Promise.reject())
    .catch(() => {})
    .then(() => { try { return screen.orientation.lock('landscape'); } catch (e) {} })
    .catch(() => {});
}
