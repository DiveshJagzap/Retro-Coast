import { Radio } from '../audio/radio.js';
import { Save } from '../core/save.js';
import { $ } from '../core/util.js';
import { Game } from '../game/game.js';
import { Aim } from '../player/aim.js';
import { P } from '../player/player.js';
import { Weapons } from '../player/weapons.js';
import { Veh } from '../vehicles/vehicles.js';

let prevPause = false, prevUse = false, prevLb = false, prevRb = false, prevDpadR = false, prevL3 = false;

export const Pad = {
  x: 0,
  y: 0,
  run: false,
  gas: false,
  rev: false,
  brk: false,
  fire: false,
  connected: false,
  read() {
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    const l = pads[0];
    this.x = this.y = 0;
    this.run = this.gas = this.rev = this.brk = this.fire = false;
    this.connected = !!l;
    if (!l) return;

    const dzVal = Save.d.deadzone || 0.15;
    const dz = v => Math.abs(v) < dzVal ? 0 : v;
    const b = i => !!(l.buttons[i] && (l.buttons[i].pressed || l.buttons[i].value > 0.25));
    const bv = i => (l.buttons[i] ? l.buttons[i].value : 0);

    // Left stick + D-pad buttons (12 up, 13 down, 14 left, 15 right)
    const sx = dz(l.axes[0] || 0) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0);
    const sy = -dz(l.axes[1] || 0) + (b(12) ? 1 : 0) - (b(13) ? 1 : 0);
    this.x = Math.max(-1, Math.min(1, sx));
    this.y = Math.max(-1, Math.min(1, sy));

    // Analog triggers (RT=7 gas/fire, LT=6 reverse)
    this.gas = bv(7) > 0.2;
    this.fire = bv(7) > 0.2;
    this.rev = bv(6) > 0.2;
    if (this.gas && this.y < 0.4) this.y = 1;
    if (this.rev && this.y > -0.4) this.y = -1;

    // Right stick twin-stick aim (axes 2/3)
    const rx = dz(l.axes[2] || 0);
    const ry = -dz(l.axes[3] || 0);
    Aim.setPadAim(rx, ry);

    // Buttons: A=run, B=handbrake, X/Y=enter-exit, LB/RB=weapon card cycle, D-pad Right=radio in vehicle, Start=pause
    this.run = b(0);
    this.brk = b(1);
    const useNow = b(2) || b(3);
    const lbNow = b(4);
    const rbNow = b(5);
    const pauseNow = b(9);
    const l3Now = b(10);
    const dpadRNow = b(15);
    if (useNow && !prevUse && Game.playing && !Game.paused) Game.use();
    if (lbNow && !prevLb && Game.playing && !Game.paused) Weapons.cycle(-1);
    if (rbNow && !prevRb && Game.playing && !Game.paused) Weapons.cycle(1);
    if (l3Now && !prevL3 && Game.playing && !Game.paused && P.veh) Veh.honk(P.veh, true);
    if (dpadRNow && !prevDpadR && Game.playing && !Game.paused && P.veh) Radio.cycle(1);
    if (pauseNow && !prevPause && Game.playing) Game.pause(!Game.paused);
    prevUse = useNow;
    prevLb = lbNow;
    prevRb = rbNow;
    prevL3 = l3Now;
    prevDpadR = dpadRNow;
    prevPause = pauseNow;
  }
};

export const Controls = {
  mode: 'walk',
  seenTouch: false,
  noteTouch(isTouch) {
    if (isTouch && !this.seenTouch) {
      this.seenTouch = true;
      if (Save.d.touchMode === 'auto') this.applyLayout();
    }
  },
  isTouchDevice() {
    if (this.seenTouch) return true;
    try {
      const coarse = matchMedia('(pointer:coarse)').matches;
      const fine = matchMedia('(pointer:fine)').matches;
      if (coarse && !fine) return true;
      if (!fine && (('ontouchstart' in window) || navigator.maxTouchPoints > 0)) return true;
    } catch (e) {
      return ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    }
    return false;
  },
  applyLayout() {
    const hud = $('hud');
    const d = Save.d;
    if (!hud) return;

    const showTouch = d.touchMode === 'always' || (d.touchMode === 'auto' && this.isTouchDevice());
    hud.classList.toggle('no-touch', !showTouch);
    hud.classList.toggle('swap', !!d.swapSides);

    const joy = $('joy'), dpad = $('dpad'), steer = $('steer');
    const inVeh = this.mode === 'drive' || this.mode === 'air';
    if (joy && dpad && steer) {
      if (inVeh && d.driveMode === 'arrows') {
        joy.style.display = 'none';
        joy.classList.remove('wheel');
        dpad.style.display = 'none';
        steer.style.display = 'flex';
      } else if (inVeh) {
        dpad.style.display = 'none';
        steer.style.display = 'none';
        joy.style.display = 'block';
        joy.classList.add('wheel');
      } else if (d.moveMode === 'dpad') {
        joy.style.display = 'none';
        joy.classList.remove('wheel');
        steer.style.display = 'none';
        dpad.style.display = 'grid';
      } else {
        dpad.style.display = 'none';
        steer.style.display = 'none';
        joy.style.display = 'block';
        joy.classList.remove('wheel');
      }
    }

    this.syncContext();

    const mm = $('mm');
    if (mm) mm.style.display = d.showMm ? 'block' : 'none';
    const fps = $('fps');
    if (fps) fps.style.display = d.showFps ? 'block' : 'none';
    const hint = $('hint');
    if (hint && !d.showHints) hint.style.display = 'none';
  },
  syncContext() {
    const w = Weapons.current();
    const onFoot = this.mode === 'walk';
    const inDrive = this.mode === 'drive';
    const inAir = this.mode === 'air';
    const armedGun = onFoot && Boolean(w && !w.melee);
    const apad = $('aimpad');
    const fire = $('fire');
    const run = $('run');
    const gas = $('gas');
    const rev = $('rev');
    const drift = $('drift');
    const horn = $('horn');
    const airUp = $('air-up');
    const airDn = $('air-down');
    const airLand = $('air-land');
    const airCol = $('air-col');

    if (apad) {
      apad.style.display = armedGun ? '' : 'none';
      if (!armedGun) {
        apad.classList.remove('on', 'firing');
        Aim.setTouchAim(0, 0, false);
      }
    }
    if (fire) {
      fire.style.display = onFoot ? '' : 'none';
      if (onFoot) {
        const lbl = armedGun ? 'SHOOT' : (w && w.id === 'bat' ? 'SWING' : 'PUNCH');
        if (fire.textContent !== lbl) fire.textContent = lbl;
        fire.classList.toggle('act-punch', !armedGun);
        fire.setAttribute('aria-label', armedGun ? 'Shoot Weapon' : 'Melee Attack');
      }
    }
    if (run) run.style.display = onFoot ? '' : 'none';
    if (gas) gas.style.display = (inDrive || inAir) ? '' : 'none';
    if (rev) rev.style.display = (inDrive || inAir) ? '' : 'none';
    if (drift) drift.style.display = inDrive ? '' : 'none';
    if (horn) horn.style.display = inDrive ? '' : 'none';
    if (airCol) airCol.style.display = inAir ? 'flex' : 'none';
    if (airUp) airUp.style.display = inAir ? '' : 'none';
    if (airDn) airDn.style.display = inAir ? '' : 'none';
    if (airLand) airLand.style.display = inAir ? '' : 'none';
  },
  set(m) {
    this.mode = m;
    document.querySelectorAll('[data-modes]').forEach(e => {
      e.style.display = e.dataset.modes.split(' ').includes(m) ? '' : 'none';
    });
    this.applyLayout();
  },
  haptic(ms = 10) {
    if (!Save.d.haptics || !navigator.vibrate) return;
    try { navigator.vibrate(ms); } catch (e) {}
  }
};
