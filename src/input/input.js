import { Save } from '../core/save.js';
import { $ } from '../core/util.js';
import { nextQ } from '../engine/renderer.js';
import { Game } from '../game/game.js';
import { Shops } from '../game/shops.js';
import { uiSet } from '../ui/ui.js';
import { FullMap } from '../ui/fullmap.js';
import { Aim } from '../player/aim.js';
import { P } from '../player/player.js';
import { Weapons } from '../player/weapons.js';
import { elev } from '../world/geometry.js';
import { Controls } from './controls.js';
import { Radio } from '../audio/radio.js';
import { Missions } from '../missions/engine.js';
import { Veh } from '../vehicles/vehicles.js';
import { isAircraft } from '../vehicles/flight.js';

export const In = { k: {}, jx: 0, jy: 0, run: false, fire: false, fireQueued: false };
const _touchResets = [];

export function clearInput() {
  In.k = {};
  In.jx = 0;
  In.jy = 0;
  In.run = false;
  In.fire = false;
  In.fireQueued = false;
  for (let i = 0; i < _touchResets.length; i++) _touchResets[i]();
  const joy = $('joy');
  if (joy) joy.style.transform = '';
  const knob = $('knob');
  if (knob) knob.style.transform = '';
  const aknob = $('aimknob');
  if (aknob) aknob.style.transform = '';
  const apad = $('aimpad');
  if (apad) {
    apad.classList.remove('on');
    apad.classList.remove('firing');
  }
  Aim.clear();
  document.querySelectorAll('.dn').forEach(el => el.classList.remove('dn'));
}

addEventListener('keydown', e => {
  In.k[e.code] = 1;
  if (e.code === 'Space' || e.code === 'Tab' || e.code.startsWith('Arrow')) e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'Escape') {
    if (Radio.tunerOpen) Radio.setTunerOpen(false);
    else if (FullMap.isOpen) FullMap.close();
    else if (Shops.isOpen) Shops.close();
    else if (Weapons.deckOpen) Weapons.setDeckOpen(false);
    else Game.pause(!Game.paused);
  } else if (e.code === 'KeyP') {
    if (!FullMap.isOpen && !Shops.isOpen && !Radio.tunerOpen) Game.pause(!Game.paused);
  } else if (e.code === 'KeyE' || e.code === 'Enter') {
    if (Game.playing && !Game.paused && !Shops.isOpen && !Radio.tunerOpen) Game.use();
  } else if (e.code === 'KeyG') {
    if (Game.playing && !Game.paused && !Shops.isOpen && !FullMap.isOpen) Missions.triggerAction();
  } else if (e.code === 'KeyF') {
    if (Game.playing && !Game.paused && !Shops.isOpen && !FullMap.isOpen && !P.veh && !Weapons.deckOpen) {
      In.fireQueued = true;
    }
  } else if (e.code === 'KeyR') {
    if (Game.playing && !Game.paused && !Shops.isOpen && !FullMap.isOpen) {
      if (P.veh) Radio.cycle(e.shiftKey ? -1 : 1);
      else Weapons.startReload();
    }
  } else if (e.code === 'KeyH') {
    if (Game.playing && !Game.paused && !Shops.isOpen && !FullMap.isOpen && P.veh) Veh.honk(P.veh, true);
  } else if (e.code === 'KeyL') {
    if (Game.playing && !Game.paused && !Shops.isOpen && !FullMap.isOpen && P.veh && !isAircraft(P.veh)) Veh.toggleHighBeam(P.veh);
  } else if (e.code === 'KeyU') {
    if (Game.playing && !Game.paused && !Shops.isOpen && !FullMap.isOpen && P.veh) Radio.toggleTuner();
  } else if (e.code === 'Tab') {
    if (Game.playing && !Game.paused && !Shops.isOpen && !FullMap.isOpen && !P.veh) Weapons.toggleDeck();
  } else if (e.code === 'BracketLeft') {
    if (Game.playing && !Game.paused && !Shops.isOpen && !FullMap.isOpen) {
      if (P.veh) Radio.nextTrack(-1);
      else Weapons.cycle(-1);
    }
  } else if (e.code === 'BracketRight') {
    if (Game.playing && !Game.paused && !Shops.isOpen && !FullMap.isOpen) {
      if (P.veh) Radio.nextTrack(1);
      else Weapons.cycle(1);
    }
  } else if (e.code >= 'Digit1' && e.code <= 'Digit7') {
    if (Game.playing && !Game.paused && !Shops.isOpen && !FullMap.isOpen && !P.veh) {
      Weapons.select(Number(e.code.slice(5)) - 1, false);
      Weapons.setDeckOpen(false);
    }
  } else if (e.code === 'KeyM') {
    if (Game.playing && !Radio.tunerOpen) FullMap.toggle();
  } else if (e.code === 'KeyN') {
    Save.d.mute = Save.d.mute ? 0 : 1;
    uiSet(); Save.store();
  } else if (e.code === 'KeyQ' && Game.playing) {
    nextQ();
  }
});

addEventListener('keyup', e => { In.k[e.code] = 0; });
addEventListener('blur', clearInput);

export function bindTouchControls() {
  // Virtual Joystick (uses configurable deadzone)
  const joy = $('joy'), knob = $('knob');
  if (joy && knob) {
    let id = null;
    const mv = e => {
      const r = joy.getBoundingClientRect();
      const baseW = joy.offsetWidth || r.width;
      const R = baseW / 2, M = R * 0.6;
      if (!(M > 1)) { In.jx = 0; In.jy = 0; return; }
      const steerOnly = Controls.mode === 'drive' || Controls.mode === 'air';
      let dx = e.clientX - (r.left + r.width / 2);
      let dy = steerOnly ? 0 : (e.clientY - (r.top + r.height / 2));
      const l = Math.hypot(dx, dy), m = Math.min(l, M);
      if (l > 0) { dx *= m / l; dy *= m / l; }
      knob.style.transform = steerOnly
        ? `translate(${dx}px,0px)`
        : `translate(${dx}px,${dy}px)`;
      joy.style.transform = steerOnly ? `rotate(${(dx / M) * 24}deg)` : '';
      const n = m / M;
      const dz = Number.isFinite(Save.d.deadzone) ? Save.d.deadzone : 0.15;
      const jx = n < dz ? 0 : dx / M;
      const jy = steerOnly ? 0 : (n < dz ? 0 : -dy / M);
      In.jx = Number.isFinite(jx) ? Math.max(-1, Math.min(1, jx)) : 0;
      In.jy = Number.isFinite(jy) ? Math.max(-1, Math.min(1, jy)) : 0;
    };
    const end = e => {
      if (e.pointerId === id) {
        id = null;
        In.jx = In.jy = 0;
        knob.style.transform = '';
        joy.style.transform = '';
      }
    };
    _touchResets.push(() => { id = null; });
    joy.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (id !== null) return; id = e.pointerId; try { joy.setPointerCapture(id); } catch (err) {} Controls.haptic(6); mv(e); });
    joy.addEventListener('pointermove', e => { if (e.pointerId === id) { e.preventDefault(); mv(e); } });
    joy.addEventListener('pointerup', end);
    joy.addEventListener('pointercancel', end);
    joy.addEventListener('lostpointercapture', end);
  }

  // D-Pad & Steer Arrow buttons (multitouch-safe, independent pointer tracking)
  const dirState = { u: 0, d: 0, l: 0, r: 0 };
  const syncDir = () => {
    In.jx = (dirState.r ? 1 : 0) - (dirState.l ? 1 : 0);
    In.jy = (dirState.u ? 1 : 0) - (dirState.d ? 1 : 0);
  };
  document.querySelectorAll('[data-dir]').forEach(b => {
    let pid = null;
    const dir = b.dataset.dir;
    const down = e => {
      e.preventDefault();
      if (pid !== null) return;
      pid = e.pointerId;
      try { b.setPointerCapture(pid); } catch (err) {}
      dirState[dir]++;
      b.classList.add('dn');
      Controls.haptic(6);
      syncDir();
    };
    const up = e => {
      if (e.pointerId !== pid) return;
      pid = null;
      dirState[dir] = Math.max(0, dirState[dir] - 1);
      b.classList.remove('dn');
      syncDir();
    };
    _touchResets.push(() => { pid = null; dirState[dir] = 0; });
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('lostpointercapture', up);
  });

  // Hold action buttons (RUN, GAS, REV, BRK, FIRE) — buffers quick taps for FireBtn!
  document.querySelectorAll('[data-hold]').forEach(b => {
    let pid = null;
    const c = b.dataset.hold;
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      e.stopPropagation();
      if (pid !== null) return;
      pid = e.pointerId;
      try { b.setPointerCapture(pid); } catch (err) {}
      In.k[c] = 1;
      if (c === 'FireBtn') In.fireQueued = true;
      b.classList.add('dn');
      Controls.haptic(8);
    });
    const up = e => {
      if (e.pointerId !== pid) return;
      pid = null;
      In.k[c] = 0;
      b.classList.remove('dn');
    };
    _touchResets.push(() => { pid = null; });
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('lostpointercapture', up);
  });

  // Right-side 16-Direction Twin-Stick Aim Pad (Stage X2: aims only, never auto-fires)
  const apad = $('aimpad'), aknob = $('aimknob');
  if (apad && aknob) {
    let apid = null;
    const moveAim = e => {
      const r = apad.getBoundingClientRect();
      const baseW = apad.offsetWidth || r.width;
      const R = baseW / 2, M = R * 0.6;
      if (!(M > 1)) return;
      let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      const l = Math.hypot(dx, dy), m = Math.min(l, M);
      if (l > 0) { dx *= m / l; dy *= m / l; }
      aknob.style.transform = `translate(${dx}px,${dy}px)`;
      const n = m / M;
      const dz = Math.max(0.08, (Number.isFinite(Save.d.deadzone) ? Save.d.deadzone : 0.15) * 0.8);
      if (n >= dz) {
        const ax = dx / M, ay = -dy / M;
        if (Number.isFinite(ax) && Number.isFinite(ay)) Aim.setTouchAim(ax, ay, true);
      }
      apad.classList.remove('firing');
    };
    const endAim = e => {
      if (e.pointerId !== apid) return;
      apid = null;
      aknob.style.transform = '';
      apad.classList.remove('on');
      apad.classList.remove('firing');
      Aim.setTouchAim(0, 0, false);
    };
    apad.addEventListener('pointerdown', e => {
      e.preventDefault();
      e.stopPropagation();
      if (apid !== null) return;
      apid = e.pointerId;
      try { apad.setPointerCapture(apid); } catch (err) {}
      apad.classList.add('on');
      Controls.haptic(6);
      moveAim(e);
    });
    apad.addEventListener('pointermove', e => { if (e.pointerId === apid) moveAim(e); });
    _touchResets.push(() => { apid = null; });
    apad.addEventListener('pointerup', endAim);
    apad.addEventListener('pointercancel', endAim);
    apad.addEventListener('lostpointercapture', endAim);
  }

  // Unified PC + Mobile canvas aiming & firing (never drops fast clicks or touch taps!)
  const isUiTarget = t => Boolean(t && t.closest && t.closest('#hud button, #wcard-wrap, #wdeck, #mm, .ov, #shop, #joy, #dpad, #steer, #aimpad, #hint, #rld-btn, #air-drop, #horn, #radio-row, #radio-btn, #radio-toast, #rtuner, #m-banner, #m-obj, #m-brief, #m-result'));
  let firePid = null;
  _touchResets.push(() => { firePid = null; });

  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') Controls.noteTouch(true);
    if (!Game.playing || Game.paused || FullMap.isOpen || Shops.isOpen) return;
    if (e.pointerType === 'touch' && e.pointerId !== firePid) return;
    if (isUiTarget(e.target) && e.pointerId !== firePid) return;
    Aim.setMouseClient(e.clientX, e.clientY);
  });

  addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') Controls.noteTouch(true);
    const btn = e.target && e.target.closest ? e.target.closest('#hud button') : null;
    if (btn && btn.blur) btn.blur();
    if (!Game.playing || Game.paused || FullMap.isOpen || Shops.isOpen) return;
    if (isUiTarget(e.target)) return;
    // Allow left-click (button 0), pen, or direct canvas touch tap to aim + fire immediately!
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (Weapons.deckOpen) {
      Weapons.setDeckOpen(false);
      return;
    }
    const gy = elev(P.x, P.z);
    P.yaw = Aim.aimAtClientNow(e.clientX, e.clientY, P.x, gy, P.z);
    // On mobile touch, canvas taps aim only — dedicated SHOOT/PUNCH button fires.
    // On PC mouse, left-click aims and fires immediately.
    if (e.pointerType === 'mouse') {
      Aim.setMouseHeld(true, e.clientX, e.clientY);
      if (!P.veh) {
        firePid = e.pointerId;
        In.fire = true;
        In.fireQueued = true;
      }
    }
  });

  const endFire = e => {
    if (e && e.pointerId != null && firePid !== null && e.pointerId !== firePid) return;
    firePid = null;
    Aim.setMouseHeld(false, e ? e.clientX : undefined, e ? e.clientY : undefined);
    In.fire = false;
  };
  addEventListener('pointerup', endFire);
  addEventListener('pointercancel', endFire);
  document.addEventListener('pointerleave', endFire);

  // Scroll wheel cycles weapons on PC when playing on foot
  document.addEventListener('wheel', e => {
    if (e.ctrlKey) { e.preventDefault(); return; }
    if (!Game.playing || Game.paused || FullMap.isOpen || Shops.isOpen || P.veh) return;
    if (Math.abs(e.deltaY) < 4) return;
    Weapons.cycle(e.deltaY > 0 ? 1 : -1);
  }, { passive: false });
}

document.addEventListener('contextmenu', e => e.preventDefault());
