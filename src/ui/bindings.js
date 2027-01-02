import { Aud } from '../audio/audio.js';
import { Radio } from '../audio/radio.js';
import { Save } from '../core/save.js';
import { $ } from '../core/util.js';
import { nextQ, resize, setQ } from '../engine/renderer.js';
import { Game, fullscreen } from '../game/game.js';
import { Controls } from '../input/controls.js';
import { bindTouchControls } from '../input/input.js';
import { P } from '../player/player.js';
import { Weapons } from '../player/weapons.js';
import { CS, openSet, ov, toast, uiSet } from './ui.js';
import { FullMap } from './fullmap.js';
import { WeaponHUD } from './weaponCard.js';
import { Missions } from '../missions/engine.js';
import { Veh } from '../vehicles/vehicles.js';

function bindTabs(containerId, btnAttr, paneAttr) {
  const wrap = $(containerId);
  if (!wrap) return;
  wrap.querySelectorAll(`[${btnAttr}]`).forEach(btn => {
    btn.onclick = () => {
      Aud.unlock();
      Aud.uiClick();
      Controls.haptic(5);
      const target = btn.getAttribute(btnAttr);
      wrap.querySelectorAll(`[${btnAttr}]`).forEach(b => b.classList.toggle('on', b === btn));
      const card = wrap.parentElement;
      card.querySelectorAll(`[${paneAttr}]`).forEach(p => {
        p.classList.toggle('on', p.getAttribute(paneAttr) === target);
      });
    };
  });
}

// Wires every DOM control (title, pause, tabbed settings, controls guide, HUD) to game systems.
export function bindUI() {
  bindTouchControls();
  FullMap.ensureDOM();
  WeaponHUD.ensureDOM();
  bindTabs('set-tabs', 'data-tab', 'data-pane');
  bindTabs('hlp-tabs', 'data-htab', 'data-hpane');

  Game.syncSaveInfo();
  $('ng').onclick = () => { Controls.haptic(10); Game.start(false); };
  $('ct').onclick = () => { Controls.haptic(10); Game.start(true); };
  $('cb').onclick = () => {
    const h = $('help');
    h.style.display = h.style.display === 'block' ? 'none' : 'block';
  };
  $('st2').onclick = () => openSet('title');
  $('q').onclick = nextQ;
  $('sg').onclick = () => openSet('pause');
  $('rc').onclick = () => { Game.back = 'pause'; ov('hlp'); };
  $('sb').onclick = $('hb').onclick = () => ov(Game.back);

  // Graphics tab
  $('sq').onclick = nextQ;
  if ($('spix')) $('spix').onclick = () => { Save.d.pixelMode = Save.d.pixelMode ? 0 : 1; uiSet(); resize(); Save.store(); };
  $('sa').onclick = () => { Save.d.auto = Save.d.auto ? 0 : 1; uiSet(); Save.store(); };
  $('sfps').onclick = () => { Save.d.showFps = Save.d.showFps ? 0 : 1; uiSet(); Save.store(); };
  $('smm').onclick = () => { Save.d.showMm = Save.d.showMm ? 0 : 1; uiSet(); Save.store(); };
  $('sf').oninput = e => { Save.d.fov = +e.target.value; uiSet(); resize(); };
  $('su').oninput = e => { Save.d.uiScale = +e.target.value / 100; uiSet(); resize(); };

  // Controls tab
  $('swlk').onclick = () => { Save.d.moveMode = Save.d.moveMode === 'dpad' ? 'stick' : 'dpad'; uiSet(); Save.store(); };
  $('sdr').onclick = () => { Save.d.driveMode = Save.d.driveMode === 'arrows' ? 'stick' : 'arrows'; uiSet(); Save.store(); };
  $('sc').onclick = () => { const d = Save.d; d.cs = CS[(CS.indexOf(d.cs) + 1) % CS.length]; uiSet(); resize(); Save.store(); };
  $('stm').onclick = () => {
    const order = ['auto', 'always', 'off'];
    Save.d.touchMode = order[(order.indexOf(Save.d.touchMode || 'auto') + 1) % order.length];
    uiSet(); Save.store();
  };
  $('ssw').onclick = () => { Save.d.swapSides = Save.d.swapSides ? 0 : 1; uiSet(); Save.store(); };
  $('shapt').onclick = () => { Save.d.haptics = Save.d.haptics ? 0 : 1; Controls.haptic(12); uiSet(); Save.store(); };
  $('shnt').onclick = () => {
    Save.d.showHints = Save.d.showHints ? 0 : 1;
    if (Save.d.showHints && Game.playing) $('hint').style.display = 'block';
    uiSet(); Save.store();
  };
  if ($('saim')) $('saim').onclick = () => {
    Save.d.aimLine = Save.d.aimLine ? 0 : 1;
    uiSet(); Save.store();
  };
  $('sop').oninput = e => { Save.d.ctrlOpacity = +e.target.value / 100; uiSet(); };
  $('sdz').oninput = e => { Save.d.deadzone = +e.target.value / 100; uiSet(); };

  // Audio tab
  $('sm').oninput = e => { Save.d.vm = +e.target.value / 100; uiSet(); };
  $('ss').oninput = e => { Save.d.vs = +e.target.value / 100; uiSet(); };
  $('sw').oninput = e => { Save.d.va = +e.target.value / 100; uiSet(); };
  if ($('sr')) $('sr').oninput = e => { Save.d.vr = +e.target.value / 100; uiSet(); };
  $('sx').onclick = $('snd').onclick = () => { Save.d.mute = Save.d.mute ? 0 : 1; uiSet(); Save.store(); };
  $('stest').onclick = () => { Aud.unlock(); Aud.bump(12); Controls.haptic(10); toast('SOUND TEST'); };

  // Save slider changes on release
  ['sf', 'su', 'sop', 'sdz', 'sm', 'ss', 'sw', 'sr'].forEach(i => { const el = $(i); if (el) el.onchange = () => Save.store(); });

  // Reset settings to defaults (keeps cash/position)
  $('sdef').onclick = () => {
    Object.assign(Save.d, {
      fov: 100, uiScale: 1, ctrlOpacity: 1, deadzone: 0.15, pixelMode: 0,
      moveMode: 'stick', driveMode: 'stick', swapSides: 0,
      haptics: 1, showFps: 0, showMm: 1, showHints: 1, aimLine: 1,
      touchMode: 'auto', cs: 1, auto: 1, vm: 0.8, vs: 0.8, va: 0.5, vr: 0.72, mute: 0
    });
    setQ('HIGH'); uiSet(); resize(); Save.store(); toast('SETTINGS RESET');
  };

  // HUD action buttons & first-tap mobile Web Audio unlock
  $('use').addEventListener('pointerdown', e => { e.preventDefault(); Aud.unlock(); Aud.uiClick(); Controls.haptic(10); Game.use(); });
  const ad = $('air-drop');
  if (ad) ad.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Aud.unlock(); Aud.uiClick(); Controls.haptic(14); Missions.triggerAction(); });
  const hn = $('horn');
  if (hn) {
    hn.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      hn.classList.add('dn');
      Veh.honk(P.veh, true);
    });
    const upHn = () => hn.classList.remove('dn');
    hn.addEventListener('pointerup', upHn);
    hn.addEventListener('pointercancel', upHn);
    hn.addEventListener('lostpointercapture', upHn);
    hn.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); });
  }
  const rb = $('radio-btn');
  if (rb) {
    rb.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      Aud.unlock(); Controls.haptic(8); Radio.cycle(1);
    });
    rb.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); });
  }
  const rp = $('radio-prev');
  if (rp) {
    rp.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      Aud.unlock(); Controls.haptic(8); Radio.cycle(-1);
    });
    rp.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); });
  }
  const rs = $('radio-skip');
  if (rs) {
    rs.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      Aud.unlock(); Controls.haptic(8); Radio.nextTrack(1);
    });
    rs.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); });
  }
  const rd = $('radio-dial');
  if (rd) {
    rd.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      Aud.unlock(); Aud.uiClick(); Controls.haptic(8); Radio.toggleTuner();
    });
    rd.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); });
  }
  if ($('rtuner-close')) $('rtuner-close').onclick = () => Radio.setTunerOpen(false);
  if ($('rtuner-prev-song')) $('rtuner-prev-song').onclick = () => { Aud.unlock(); Radio.nextTrack(-1); };
  if ($('rtuner-next-song')) $('rtuner-next-song').onclick = () => { Aud.unlock(); Radio.nextTrack(1); };

  const tryUnlockAudio = () => {
    if (Aud.unlock() && Aud.c && Aud.c.state === 'running') {
      removeEventListener('pointerdown', tryUnlockAudio);
      removeEventListener('touchstart', tryUnlockAudio);
      removeEventListener('keydown', tryUnlockAudio);
    }
  };
  addEventListener('pointerdown', tryUnlockAudio, { passive: true });
  addEventListener('touchstart', tryUnlockAudio, { passive: true });
  addEventListener('keydown', tryUnlockAudio);

  // Crisp retro UI click on menu/tab/settings/HUD corner buttons
  document.addEventListener('click', e => {
    const btn = e.target && e.target.closest && e.target.closest('.panel-card button, #tr-btns button, #fm-btns button');
    if (btn && btn.id !== 'stest') {
      Aud.unlock();
      Aud.uiClick();
    }
  });

  // Pause, manual device save, JSON export/import & inline reset confirmation
  $('mn').onclick = () => Game.pause(true);
  $('rs').onclick = () => Game.pause(false);
  if ($('psv')) $('psv').onclick = () => { Controls.haptic(10); Game.save(true); };
  if ($('pexp')) $('pexp').onclick = () => {
    if (Game.playing) Game.save(false);
    try {
      const blob = new Blob([Save.exportData()], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'retro-coast-save.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast('SAVE FILE DOWNLOADED');
    } catch (e) {
      toast('EXPORT FAILED');
    }
  };
  const triggerImport = () => {
    const inp = $('imp-file');
    if (inp) { inp.value = ''; inp.click(); }
  };
  if ($('pimp')) $('pimp').onclick = triggerImport;
  if ($('ct-imp')) $('ct-imp').onclick = triggerImport;
  if ($('imp-file')) $('imp-file').onchange = async e => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      if (!Save.importData(text)) {
        toast('INVALID SAVE FILE');
        return;
      }
      uiSet(); resize(); setQ(Save.d.q);
      Game.syncSaveInfo();
      if (Game.playing) Game.start(true);
      toast('SAVE LOADED FROM DEVICE');
    } catch (err) {
      toast('COULD NOT READ FILE');
    }
  };

  $('rr').onclick = () => { $('rconfirm').style.display = 'flex'; };
  $('rr-no').onclick = () => { $('rconfirm').style.display = 'none'; };
  $('rr-yes').onclick = () => {
    $('rconfirm').style.display = 'none';
    Save.reset(); Weapons.resetDefaults(); Game.wanted = 0; P.hp = P.maxHp; P.yaw = 0; Game.hud(); WeaponHUD.render(); Game.syncSaveInfo();
    P.x = 6; P.z = -12.5;
    if (P.veh) { P.veh.drv = false; P.veh = null; P.g.visible = true; }
    P.g.position.set(P.x, 0.12, P.z);
    P.g.rotation.y = 0;
    toast('PROGRESS ERASED');
    Game.pause(false);
  };
  $('rt').onclick = () => Game.title();
  $('hx').onclick = () => { $('hint').style.display = 'none'; Save.d.showHints = 0; Save.store(); };

  // Device events
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('touchmove', e => { if (!e.target.closest('.ov')) e.preventDefault(); }, { passive: false });
  document.addEventListener('fullscreenchange', () => setTimeout(resize, 150));
  if (!document.documentElement.requestFullscreen) {
    $('fs').style.display = $('rf').style.display = 'none';
    $('rh').textContent = 'Fullscreen is not available here. On iPhone: Share → Add to Home Screen.';
  }
  $('fs').onclick = fullscreen;
  $('rf').onclick = fullscreen;
  addEventListener('resize', resize);
  addEventListener('orientationchange', () => setTimeout(resize, 200));
  const flushSave = () => { if (Game.playing) Game.save(false); else Save.store(); };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      flushSave();
      Radio.suspend();
      Aud.suspend();
      if (Game.playing) Game.pause(true);
    } else if (!Game.paused) {
      Aud.resume();
      Radio.resume();
    }
  });
  addEventListener('pagehide', () => { flushSave(); Radio.suspend(); Aud.suspend(); });
  addEventListener('beforeunload', flushSave);

  setQ(Save.d.q);
}
