import { Radio } from '../audio/radio.js';
import { CamC } from '../camera/camera.js';
import { Save } from '../core/save.js';
import { $ } from '../core/util.js';
import { setQ } from '../engine/renderer.js';
import { Controls } from '../input/controls.js';
import { clearInput } from '../input/input.js';
import { P } from '../player/player.js';
import { Combat } from '../player/combat.js';
import { Weapons } from '../player/weapons.js';
import { ov, toast } from '../ui/ui.js';
import { WeaponHUD } from '../ui/weaponCard.js';
import { NPC } from '../npc/npc.js';
import { Veh } from '../vehicles/vehicles.js';
import { isAircraft } from '../vehicles/flight.js';
import { Light } from '../world/lighting.js';
import { Wanted } from './wanted.js';
import { Shops } from './shops.js';
import { Missions } from '../missions/engine.js';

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
    P.armor = cont && Number.isFinite(Save.d.armor) ? Math.max(0, Math.min(P.maxArmor, Save.d.armor)) : 0;
    P.invuln = 0;
    P.hitFlashT = 0;
    const hf = $('hitflash');
    if (hf) hf.classList.remove('on');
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
    Radio.onExitVehicle();
    Radio.initFromSave();
    Radio.setPaused(false);
    Wanted.reset();
    Combat.reset();
    Shops.reset();
    Missions.reset();
    Weapons.setDeckOpen(false);
    if (cont) Weapons.syncFromSave();
    else Weapons.resetDefaults();
    Controls.set('walk');
    clearInput();
    this.playing = true;
    this.paused = false;
    this._wasInVeh = false;
    this.hud();
    WeaponHUD.render();
    this.syncSaveInfo();
    setQ(Save.d.q);
  },
  _wasInVeh: false,
  use() {
    if (!this.playing || this.paused) return;
    if (P.veh) Veh.exit();
    else if (Missions.nearMarker) Missions.openBriefing(Missions.nearMarker.id);
    else if (Shops.nearSpot) Shops.interact(Shops.nearSpot);
    else { const v = Veh.near(); if (v) Veh.enter(v); }
  },
  prompt() {
    const inVeh = Boolean(P.veh);
    if (inVeh !== this._wasInVeh) {
      this._wasInVeh = inVeh;
      if (inVeh) {
        Weapons.setDeckOpen(false);
        if (!Radio.inVehicle) Radio.onEnterVehicle();
      } else if (Radio.inVehicle) {
        Radio.onExitVehicle();
      }
      WeaponHUD.render();
    }
    const mkr = P.veh ? null : Missions.nearMarker;
    const spot = (P.veh || mkr) ? null : Shops.nearSpot;
    const v = (P.veh || mkr || spot) ? null : Veh.near();
    const u = $('use'), p = $('pr'), sb = $('spdbox');
    const on = !!(mkr || spot || v || P.veh);
    u.style.display = on ? 'block' : 'none';
    if (P.veh) {
      u.textContent = 'EXIT';
      u.style.background = '#d64045';
      u.style.color = '#ffffff';
      p.style.display = 'none';
      sb.style.display = 'block';
      const kmh = Math.round(Math.hypot(P.vx, P.vz) * 3.6);
      const hpPct = Math.max(0, Math.min(100, Math.round((P.veh.hp / (P.veh.maxHp || 270)) * 100)));
      const air = isAircraft(P.veh);
      const altBox = $('alt-box'), altVal = $('alt-val');
      if (altBox && altVal) {
        altBox.style.display = air ? 'inline-flex' : 'none';
        if (air) altVal.textContent = String(Math.round(P.veh.alt || 0));
      }
      $('spd-val').textContent = String(kmh);
      const status = P.veh.onFire ? 'ON FIRE!' : (P.veh.wrecked || P.veh.hp <= 0) ? 'WRECKED' : air ? ((P.veh.alt || 0) > 0.35 ? `${P.veh.name} • AIRBORNE` : `${P.veh.name} • LANDED`) : P.veh.name;
      $('spd-name').textContent = status;
      const bar = $('vhp-b');
      bar.style.width = hpPct + '%';
      bar.style.background = hpPct > 60 ? '#8be04e' : hpPct > 35 ? '#f9c74f' : '#e4572e';
    } else {
      sb.style.display = 'none';
      const altBox = $('alt-box');
      if (altBox) altBox.style.display = 'none';
      p.style.display = on ? 'block' : 'none';
      if (mkr) {
        u.textContent = 'MISSION';
        u.style.background = '#f9c74f';
        u.style.color = '#1b1024';
        const lbl = mkr.def.marker && mkr.def.marker.label ? mkr.def.marker.label : mkr.def.title;
        const t = `E / ${lbl}`;
        if (p.textContent !== t) p.textContent = t;
      } else if (spot) {
        if (spot.id === 'diner') {
          u.textContent = `EAT $${spot.price}`;
          u.style.background = '#8be04e';
          u.style.color = '#1b1024';
          const t = `E / EAT MEAL ($${spot.price}, +${spot.heal} HP)`;
          if (p.textContent !== t) p.textContent = t;
        } else {
          u.textContent = 'SHOP';
          u.style.background = '#f9c74f';
          u.style.color = '#1b1024';
          const t = 'E / PAWN & GUN SHOP';
          if (p.textContent !== t) p.textContent = t;
        }
      } else if (v) {
        const board = Boolean(v.boat || isAircraft(v));
        const act = board ? 'BOARD' : 'ENTER';
        u.textContent = act;
        u.style.background = board ? '#3a86ff' : '#2fb5a8';
        u.style.color = board ? '#ffffff' : '#1b1024';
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
    const aw = $('armw'), ab = $('armb');
    if (aw && ab) {
      const hasArmor = (P.armor || 0) > 0;
      aw.style.display = hasArmor ? 'block' : 'none';
      if (hasArmor) {
        const apct = Math.max(0, Math.min(100, Math.round((P.armor / (P.maxArmor || 100)) * 100)));
        ab.style.width = apct + '%';
      }
    }
    const hb = $('hpb');
    if (hb) {
      const pct = Math.max(0, Math.min(100, Math.round((P.hp / (P.maxHp || 180)) * 100)));
      hb.style.width = pct + '%';
      hb.style.background = pct > 55 ? '#8be04e' : pct > 25 ? '#f9c74f' : '#d62828';
    }
  },
  pause(p) {
    if (!this.playing) return;
    if (Missions.isModalOpen) {
      if (Missions.state === 'briefing') Missions.cancelBriefing();
      else Missions.dismiss();
      return;
    }
    this.paused = p;
    Radio.setPaused(p);
    if (p) { clearInput(); Weapons.setDeckOpen(false); this.save(false); }
    ov(p ? 'pause' : 'none');
  },
  save(manual = false) {
    Save.d.x = +P.x.toFixed(1);
    Save.d.z = +P.z.toFixed(1);
    Save.d.yaw = +P.yaw.toFixed(3);
    Save.d.hp = Math.max(1, Math.min(P.maxHp, Math.round(P.hp || P.maxHp)));
    Save.d.armor = Math.max(0, Math.min(P.maxArmor, Math.round(P.armor || 0)));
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
    this._wasInVeh = false;
    clearInput();
    Weapons.setDeckOpen(false);
    if (P.veh) { P.veh.drv = false; P.veh = null; P.g.visible = true; }
    Radio.onExitVehicle();
    Wanted.reset();
    Combat.reset();
    Shops.reset();
    Missions.reset();
    const hf = $('hitflash');
    if (hf) hf.classList.remove('on');
    $('use').style.display = $('pr').style.display = $('spdbox').style.display = 'none';
    this.save(false);
    Save.load();
    ov('title');
    $('hud').style.display = 'none';
    this.syncSaveInfo();
  }
};

Wanted.attach(Game);
Shops.attach(Game);
Missions.attach(Game);
NPC.onPedHit = (n) => {
  if (!Game.playing) return;
  if (n.isCop) {
    Game.triggerCrime('HIT OFFICER', n.x, n.z);
    return;
  }
  const now = typeof performance !== 'undefined' ? performance.now() / 1000 : Date.now() / 1000;
  Wanted.hitHistory = Wanted.hitHistory.filter(t => now - t < 12);
  Wanted.hitHistory.push(now);
  const repeated = Wanted.hitHistory.length >= 2;
  const copLOS = Wanted.hasNearbyOfficerLOS(n.x, n.z, 34);
  if (repeated || copLOS) {
    Game.triggerCrime('HIT PEDESTRIAN', n.x, n.z);
    return;
  }
  const res = NPC.startWitnessCall(n.x, n.z, 'HIT PEDESTRIAN', 28);
  if (res.copDirect) {
    Game.triggerCrime('HIT PEDESTRIAN', n.x, n.z);
  } else if (res.witness) {
    toast('WITNESS CALLING POLICE!');
  }
};
NPC.onCallComplete = (kind, x, z) => {
  if (Game.playing) Game.triggerCrime(kind || 'HIT PEDESTRIAN', x, z);
};

export function fullscreen() {
  const d = document.documentElement;
  (d.requestFullscreen ? d.requestFullscreen() : Promise.reject())
    .catch(() => {})
    .then(() => { try { return screen.orientation.lock('landscape'); } catch (e) {} })
    .catch(() => {});
}
