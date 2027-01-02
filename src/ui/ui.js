import { Aud } from '../audio/audio.js';
import { Radio } from '../audio/radio.js';
import { Save } from '../core/save.js';
import { $ } from '../core/util.js';
import { setQ } from '../engine/renderer.js';
import { Game } from '../game/game.js';
import { Controls } from '../input/controls.js';

export const OVS = ['title', 'pause', 'set', 'hlp', 'shop'];
export const ZS = [0.8, 1, 1.25];
export const CS = [0.85, 1, 1.15, 1.3];
export const CN = ['S', 'M', 'L', 'XL'];

export function ov(id) {
  OVS.forEach(o => { const el = $(o); if (el) el.style.display = o === id ? 'flex' : 'none'; });
  const rc = $('rconfirm');
  if (rc && id !== 'pause') rc.style.display = 'none';
}

export function openSet(f) {
  Game.back = f;
  uiSet();
  ov('set');
}

export function uiSet() {
  const d = Save.d;
  // Graphics tab
  $('sq').textContent = 'QUALITY: ' + d.q;
  if ($('spix')) $('spix').textContent = 'PIXEL MODE: ' + (d.pixelMode ? 'ON' : 'OFF');
  $('sa').textContent = 'AUTO Q: ' + (d.auto ? 'ON' : 'OFF');
  $('sfps').textContent = 'FPS: ' + (d.showFps ? 'ON' : 'OFF');
  $('smm').textContent = 'MINIMAP: ' + (d.showMm ? 'ON' : 'OFF');
  $('sf').value = d.fov; $('sfv').textContent = d.fov + '%';
  $('su').value = Math.round((d.uiScale || 1) * 100); $('suv').textContent = Math.round((d.uiScale || 1) * 100) + '%';

  // Controls tab
    $('swlk').textContent = 'WALK: ' + (d.moveMode === 'dpad' ? 'D-PAD' : 'STICK');
  $('sdr').textContent = 'STEER: ' + (d.driveMode === 'arrows' ? 'ARROWS' : 'STICK / WHEEL');

  $('sc').textContent = 'SIZE: ' + CN[Math.max(0, CS.indexOf(d.cs))];
  $('stm').textContent = 'TOUCH: ' + String(d.touchMode || 'auto').toUpperCase();
  $('ssw').textContent = 'SWAP SIDES: ' + (d.swapSides ? 'ON' : 'OFF');
  $('shapt').textContent = 'HAPTICS: ' + (d.haptics ? 'ON' : 'OFF');
  $('shnt').textContent = 'HINTS: ' + (d.showHints ? 'ON' : 'OFF');
  if ($('saim')) $('saim').textContent = 'AIM LINE: ' + (d.aimLine ? 'ON' : 'OFF');
  $('sop').value = Math.round((d.ctrlOpacity || 1) * 100); $('sopv').textContent = Math.round((d.ctrlOpacity || 1) * 100) + '%';
  $('sdz').value = Math.round((d.deadzone || 0.15) * 100); $('sdzv').textContent = Math.round((d.deadzone || 0.15) * 100) + '%';
  document.documentElement.style.setProperty('--cop', String(d.ctrlOpacity ?? 1));

  // Audio tab
  $('sm').value = Math.round(d.vm * 100); $('smv').textContent = Math.round(d.vm * 100) + '%';
  $('ss').value = Math.round(d.vs * 100); $('ssv').textContent = Math.round(d.vs * 100) + '%';
  $('sw').value = Math.round(d.va * 100); $('swv').textContent = Math.round(d.va * 100) + '%';
  if ($('sr') && $('srv')) {
    const vr = d.vr == null ? 0.72 : d.vr;
    $('sr').value = Math.round(vr * 100);
    $('srv').textContent = Math.round(vr * 100) + '%';
  }
  $('sx').textContent = 'SOUND: ' + (d.mute ? 'OFF' : 'ON');
  $('snd').textContent = d.mute ? 'MUTE' : 'SND';

  Controls.applyLayout();
  Aud.amb();
  Radio.syncVolume();
}

export function toast(t) {
  const e = $('toast');
  e.textContent = t;
  e.style.display = 'block';
  clearTimeout(toast.t);
  toast.t = setTimeout(() => e.style.display = 'none', 2500);
}

export let fa = 0, fn = 0, lw = 0;

export function autoQ(r) {
  if (r > 0 && r < 0.5) {
    fa += r; fn++;
    if (fa >= 0.75) {
      const fpsNow = Math.round(fn / fa);
      if (Save.d.showFps && $('fps')) $('fps').textContent = fpsNow + ' FPS';
      if (Game.playing && !Game.paused && Save.d.auto && fa >= 0.75) {
        lw = fpsNow < 26 ? lw + 1 : 0;
        if (lw >= 6) {
          lw = 0;
          if (Save.d.q !== 'LOW') {
            setQ(Save.d.q === 'HIGH' ? 'MEDIUM' : 'LOW');
            toast('AUTO QUALITY: ' + Save.d.q);
          }
        }
      }
      fa = fn = 0;
    }
  }
}
