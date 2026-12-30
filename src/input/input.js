import { Save } from '../core/save.js';
import { $ } from '../core/util.js';
import { nextQ } from '../engine/renderer.js';
import { Game } from '../game/game.js';
import { uiSet } from '../ui/ui.js';
import { FullMap } from '../ui/fullmap.js';
import { Aim } from '../player/aim.js';
import { P } from '../player/player.js';
import { Weapons } from '../player/weapons.js';
import { Controls } from './controls.js';

export const In = { k: {}, jx: 0, jy: 0, run: false };

export function clearInput() {
  In.k = {};
  In.jx = 0;
  In.jy = 0;
  In.run = false;
  const knob = $('knob');
  if (knob) knob.style.transform = '';
  const aknob = $('aimknob');
  if (aknob) aknob.style.transform = '';
  const apad = $('aimpad');
  if (apad) apad.classList.remove('on');
  Aim.clear();
  document.querySelectorAll('.dn').forEach(el => el.classList.remove('dn'));
}

addEventListener('keydown', e => {
  In.k[e.code] = 1;
  if (e.code === 'Space' || e.code === 'Tab' || e.code.startsWith('Arrow')) e.preventDefault();
  if (e.repeat) return;
  if (e.code === 'Escape') {
    if (FullMap.isOpen) FullMap.close();
    else if (Weapons.deckOpen) Weapons.setDeckOpen(false);
    else Game.pause(!Game.paused);
  } else if (e.code === 'KeyP') {
    if (!FullMap.isOpen) Game.pause(!Game.paused);
  } else if (e.code === 'KeyE' || e.code === 'Enter') {
    if (Game.playing && !Game.paused) Game.use();
  } else if (e.code === 'Tab') {
    if (Game.playing && !Game.paused && !FullMap.isOpen && !P.veh) Weapons.toggleDeck();
  } else if (e.code === 'BracketLeft') {
    if (Game.playing && !Game.paused && !FullMap.isOpen && !P.veh) Weapons.cycle(-1);
  } else if (e.code === 'BracketRight') {
    if (Game.playing && !Game.paused && !FullMap.isOpen && !P.veh) Weapons.cycle(1);
  } else if (e.code >= 'Digit1' && e.code <= 'Digit5') {
    if (Game.playing && !Game.paused && !FullMap.isOpen && !P.veh) {
      Weapons.select(Number(e.code.slice(5)) - 1, false);
      Weapons.setDeckOpen(false);
    }
  } else if (e.code === 'KeyM') {
    if (Game.playing) FullMap.toggle();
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
      const r = joy.getBoundingClientRect(), R = r.width / 2, M = R * 0.6;
      let dx = e.clientX - r.left - R, dy = e.clientY - r.top - R;
      const l = Math.hypot(dx, dy), m = Math.min(l, M);
      if (l > 0) { dx *= m / l; dy *= m / l; }
      knob.style.transform = `translate(${dx}px,${dy}px)`;
      const n = m / M;
      const dz = Save.d.deadzone || 0.15;
      In.jx = n < dz ? 0 : dx / M;
      In.jy = n < dz ? 0 : -dy / M;
    };
    const end = e => {
      if (e.pointerId === id) { id = null; In.jx = In.jy = 0; knob.style.transform = ''; }
    };
    joy.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; joy.setPointerCapture(id); Controls.haptic(6); mv(e); });
    joy.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); });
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
      b.setPointerCapture(pid);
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
    b.addEventListener('pointerdown', down);
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('lostpointercapture', up);
  });

  // Hold action buttons (RUN, GAS, REV, BRK)
  document.querySelectorAll('[data-hold]').forEach(b => {
    let pid = null;
    const c = b.dataset.hold;
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (pid !== null) return;
      pid = e.pointerId;
      b.setPointerCapture(pid);
      In.k[c] = 1;
      b.classList.add('dn');
      Controls.haptic(8);
    });
    const up = e => {
      if (e.pointerId !== pid) return;
      pid = null;
      In.k[c] = 0;
      b.classList.remove('dn');
    };
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('lostpointercapture', up);
  });

  // Right-side 16-Direction Touch Aim Pad (Stage 22)
  const apad = $('aimpad'), aknob = $('aimknob');
  if (apad && aknob) {
    let apid = null;
    const moveAim = e => {
      const r = apad.getBoundingClientRect(), R = r.width / 2, M = R * 0.6;
      let dx = e.clientX - r.left - R, dy = e.clientY - r.top - R;
      const l = Math.hypot(dx, dy), m = Math.min(l, M);
      if (l > 0) { dx *= m / l; dy *= m / l; }
      aknob.style.transform = `translate(${dx}px,${dy}px)`;
      const n = m / M;
      const dz = Math.max(0.08, (Save.d.deadzone || 0.15) * 0.8);
      if (n >= dz) Aim.setTouchAim(dx / M, -dy / M, true);
    };
    const endAim = e => {
      if (e.pointerId !== apid) return;
      apid = null;
      aknob.style.transform = '';
      apad.classList.remove('on');
      Aim.setTouchAim(0, 0, false);
    };
    apad.addEventListener('pointerdown', e => {
      e.preventDefault();
      if (apid !== null) return;
      apid = e.pointerId;
      apad.setPointerCapture(apid);
      apad.classList.add('on');
      Controls.haptic(6);
      moveAim(e);
    });
    apad.addEventListener('pointermove', e => { if (e.pointerId === apid) moveAim(e); });
    apad.addEventListener('pointerup', endAim);
    apad.addEventListener('pointercancel', endAim);
    apad.addEventListener('lostpointercapture', endAim);
  }

  // Desktop mouse / trackpad cursor aiming (auto-engages on canvas movement, ignores HUD buttons/overlays)
  const isUiTarget = t => Boolean(t && t.closest && t.closest('#hud button, #wcard-wrap, #wdeck, #mm, .ov, #joy, #dpad, #steer, #aimpad, #hint'));
  addEventListener('pointermove', e => {
    if (e.pointerType === 'touch') Controls.noteTouch(true);
    if (!Game.playing || Game.paused || FullMap.isOpen) return;
    if (e.pointerType && e.pointerType !== 'mouse') return;
    if (isUiTarget(e.target)) return;
    Aim.setMouseClient(e.clientX, e.clientY);
  });
  addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch') Controls.noteTouch(true);
    if (e.target && e.target.closest && e.target.closest('#hud button') && e.target.closest('#hud button').blur) {
      e.target.closest('#hud button').blur();
    }
    if (!Game.playing || Game.paused || FullMap.isOpen) return;
    if (e.pointerType && e.pointerType !== 'mouse') return;
    if (e.button !== 0 || isUiTarget(e.target)) return;
    Aim.setMouseHeld(true, e.clientX, e.clientY);
  });
  addEventListener('pointerup', e => {
    if (!e.pointerType || e.pointerType === 'mouse') Aim.setMouseHeld(false, e.clientX, e.clientY);
  });
  document.addEventListener('pointerleave', () => Aim.setMouseHeld(false));
  document.addEventListener('wheel', e => {
    if (e.ctrlKey) e.preventDefault();
  }, { passive: false });
}

document.addEventListener('contextmenu', e => e.preventDefault());
