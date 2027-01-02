import * as THREE from 'three';
import { Aud } from '../audio/audio.js';
import { Radio } from '../audio/radio.js';
import { CamC } from '../camera/camera.js';
import { PI } from '../core/util.js';
import { getToonGradientMap } from '../engine/textures.js';
import { Controls, Pad } from '../input/controls.js';
import { In } from '../input/input.js';
import { P } from '../player/player.js';
import { toast } from '../ui/ui.js';
import { drivable, queryCols, water } from '../world/geometry.js';
import { getNightMats } from '../world/nightLights.js';
import { Game } from '../game/game.js';
import { Dust } from './dust.js';
import { Traffic } from './traffic.js';
import { SAFE_EXIT_ALT, isAircraft, updateFlight } from './flight.js';
import { NPC } from '../npc/npc.js';

export function getHornKind(v) {
  if (!v || !v.s) return 'sedan';
  if (v.boat || v.s.boat) return 'boat';
  const st = v.s.style || '';
  if (st === 'police' || st === 'ambulance' || st === 'firetruck' || st === 'swat') return 'police';
  if (st === 'garbage' || st === 'dumptruck' || st === 'schoolbus' || st === 'flatbed' || st === 'towtruck' || st === 'monstercar') return 'airhorn';
  if (st === 'classic' || st === 'lowrider' || st === 'wagon' || st === 'limo') return 'classic';
  if (st === 'pickup' || st === 'suv' || st === 'van' || st === 'panelvan' || st === 'minivan' || st === 'frosty') return 'truck';
  if (st === 'compact' || st === 'hatch' || st === 'buggy' || st === 'golfcart' || v.s.bike) return 'compact';
  return 'sedan';
}

function setTailState(v, nextState, nm) {
  if (v.lightState === nextState) return;
  v.lightState = nextState;
  const isBrake = nextState === 'brake';
  const isRev = nextState === 'rev';
  const tm = isBrake ? nm.brake : nm.taillight;
  if (v.tailMeshes) for (let i = 0; i < v.tailMeshes.length; i++) v.tailMeshes[i].material = tm;
  if (v.brakeMeshes) for (let i = 0; i < v.brakeMeshes.length; i++) v.brakeMeshes[i].visible = isBrake;
  const rm = isRev ? nm.reverseOn : nm.reverseOff;
  if (v.reverseMeshes) for (let i = 0; i < v.reverseMeshes.length; i++) v.reverseMeshes[i].material = rm;
  if (v.reverseGlowMeshes) for (let i = 0; i < v.reverseGlowMeshes.length; i++) v.reverseGlowMeshes[i].visible = isRev;
}

function updateLights(v, dt, T, nm) {
  if (v.hornCd > 0) v.hornCd = Math.max(0, v.hornCd - dt);
  if (v.wrecked || v.exploded) return;

  // Double high-beam flash pulse (0.58 s -> ON, OFF, ON, OFF)
  if (v.flashT > 0) v.flashT = Math.max(0, v.flashT - dt);
  const flashPulse = v.flashT > 0 && ((v.flashT > 0.43) || (v.flashT > 0.14 && v.flashT < 0.29));
  const headLit = Boolean(v.highBeam || flashPulse);
  if (v._headLit !== headLit) {
    v._headLit = headLit;
    const hm = headLit ? nm.headlightFlash : nm.headlight;
    if (v.headMeshes) for (let i = 0; i < v.headMeshes.length; i++) v.headMeshes[i].material = hm;
    if (v.flashBeamMeshes) for (let i = 0; i < v.flashBeamMeshes.length; i++) v.flashBeamMeshes[i].visible = headLit;
  }

  // Turn signal / hazard blinkers (~1.3 Hz pulse); hazards auto-blink on damaged or abandoned-on-road vehicles
  const hazardAuto = (v.dmgStage || 0) >= 2 || (!v.drv && !v.ai && !v.parked && !v.boat && v.occupied === false && v.abandoned);
  const sig = hazardAuto ? 2 : (v.turnSignal || 0);
  const onPhase = sig !== 0 && ((Math.floor(T * 2.6 + (v.x || 0) * 0.13) & 1) === 0);
  const blinkCode = !onPhase ? 0 : sig;
  if (v._blinkState !== blinkCode) {
    v._blinkState = blinkCode;
    const lMat = (blinkCode === -1 || blinkCode === 2) ? nm.blinkerOn : nm.blinkerOff;
    const rMat = (blinkCode === 1 || blinkCode === 2) ? nm.blinkerOn : nm.blinkerOff;
    if (v.blinkerL) for (let i = 0; i < v.blinkerL.length; i++) v.blinkerL[i].material = lMat;
    if (v.blinkerR) for (let i = 0; i < v.blinkerR.length; i++) v.blinkerR[i].material = rMat;
  }
}

// Stage 16: Dedicated shared charred wreck materials (never mutate globally cached TM.m() materials).
let WRECK_BODY_MAT = null;
let WRECK_DARK_MAT = null;
function getWreckMats() {
  if (!WRECK_BODY_MAT) {
    const grad = getToonGradientMap();
    WRECK_BODY_MAT = new THREE.MeshToonMaterial({ color: 0x322a3b, gradientMap: grad });
    WRECK_DARK_MAT = new THREE.MeshToonMaterial({ color: 0x1b1024, gradientMap: grad });
  }
  return { body: WRECK_BODY_MAT, dark: WRECK_DARK_MAT };
}

const IMPACT_MIN_SPEED = 6.0;
const HIT_COOLDOWN = 0.35;
const MAX_HIT_FRAC = 0.22;
const FIRE_FUSE_MIN = 5.5;
const FIRE_FUSE_MAX = 7.5;

function getDmgStage(v) {
  const ratio = v.hp / (v.maxHp || 270);
  if (ratio <= 0) return 4;     // dead / wrecked shell
  if (ratio <= 0.15) return 3;  // 1-15%: hood fire with 5.5-7.5 s bail-out countdown
  if (ratio <= 0.35) return 2;  // 15-35%: thick dark smoke + top-speed loss
  if (ratio <= 0.60) return 1;  // 35-60%: light white smoke
  return 0;                     // >60%: clean
}

function applyWreck(v) {
  if (v.wrecked) return;
  v.wrecked = true;
  v.hp = 0;
  v.dmgStage = 3;
  v.ai = 0;
  v.occupied = false;
  if (v.driverMesh) v.driverMesh.visible = false;
  v.lightState = 'off';
  const wm = getWreckMats();
  const skip = new Set([
    ...(v.brakeMeshes || []),
    ...(v.reverseGlowMeshes || []),
    ...(v.flashBeamMeshes || [])
  ]);
  v.g.traverse(obj => {
    if (!obj.isMesh || skip.has(obj)) return;
    if (obj.material && obj.material.side === THREE.BackSide) return;
    if (obj.material && obj.material.transparent && !obj.material.alphaTest) {
      obj.visible = false;
      return;
    }
    const c = obj.material && obj.material.color ? obj.material.color.getHex() : 0xffffff;
    obj.material = (c === 0x1b1024 || c === 0x1e1828 || c === 0x2b2435 || c === 0x2d5875 || c === 0x5ab0cc || c === 0x3b6f8c || c === 0x7fd4e8 || c === 0xfff0a3 || c === 0xd62828) ? wm.dark : wm.body;
  });
  v.brakeMeshes && v.brakeMeshes.forEach(m => { m.visible = false; });
  v.reverseGlowMeshes && v.reverseGlowMeshes.forEach(m => { m.visible = false; });
  v.flashBeamMeshes && v.flashBeamMeshes.forEach(m => { m.visible = false; });
  v.turnSignal = 0;
  v.flashT = 0;
  v.highBeam = false;
  v.g.rotation.z = v.wreckTilt || 0.055;
  if (!v.boat) v.g.position.y = -0.06;
}

const BLAST_R = 12.0;

export const Veh = {
  list: [],
  near() {
    let b = null, d = 3.6;
    for (const v of this.list) {
      const e = Math.hypot(P.x - v.x, P.z - v.z) - v.s.L * 0.3;
      if (e < d) { d = e; b = v; }
    }
    return b;
  },
  enter(v) {
    const stolen = Boolean(v.occupied && !v.wrecked);
    if (stolen) {
      Traffic.evictDriver(v);
      Game.triggerCrime('CAR THEFT', v.x, v.z);
    }
    P.veh = v;
    v.drv = true;
    v.ai = 0;
    v.abandoned = false;
    v.turnSignal = 0;
    P.g.visible = false;
    const air = isAircraft(v);
    Controls.set(air ? 'air' : 'drive');
    if (typeof document !== 'undefined' && document.activeElement && document.activeElement.blur) document.activeElement.blur();
    Aud.init();
    if (Aud.c && Aud.c.resume) Aud.c.resume();
    Radio.onEnterVehicle();
    if (!stolen) {
      const msg = v.wrecked ? `${v.name} (WRECKED)` : air ? `${v.name} — ${v.s.plane ? 'W/GAS TO FLY • SPACE/UP TO CLIMB' : 'UP/DOWN/LAND'}` : v.name;
      toast(msg);
    }
  },
  flashLights(v, dur = 0.58) {
    if (!v || v.wrecked || v.exploded || v.boat) return;
    v.flashT = Math.max(v.flashT || 0, dur);
  },
  honk(v = P.veh, isPlayer = true) {
    if (!v || v.wrecked || v.exploded) return false;
    if (!isPlayer && (v.hornCd || 0) > 0) return false;
    const kind = getHornKind(v);
    const dist = isPlayer ? 0 : Math.hypot(v.x - P.x, v.z - P.z);
    if (isPlayer) {
      Aud.unlock();
      Controls.haptic(10);
      this.flashLights(v, 0.52);
    } else {
      v.hornCd = 2.6 + Math.random() * 1.8;
      this.flashLights(v, 0.58);
    }
    const played = Aud.horn(kind, dist, isPlayer);
    NPC.onHorn(v.x, v.z, isPlayer ? 24 : 17, kind);
    return played;
  },
  toggleHighBeam(v = P.veh) {
    if (!v || v.wrecked || v.exploded || v.boat || isAircraft(v)) return false;
    v.highBeam = !v.highBeam;
    if (v.highBeam) toast('HIGH BEAMS ON');
    else toast('LOW BEAMS');
    return v.highBeam;
  },
  exit() {
    const v = P.veh;
    if (isAircraft(v) && (v.alt || 0) > SAFE_EXIT_ALT) {
      toast('DESCEND TO LAND BEFORE EXITING');
      return;
    }
    if (Math.hypot(v.vx, v.vz) > 6) { toast('SLOW DOWN TO EXIT'); return; }
    for (const o of [2.6, -2.6, 4.2, -4.2]) {
      const x = v.x - Math.cos(v.h) * o, z = v.z + Math.sin(v.h) * o;
      if (P.ok(x, z, v)) {
        P.x = x; P.z = z; v.drv = false; v.turnSignal = 0;
        if (!v.parked && !v.boat && !isAircraft(v)) v.abandoned = true;
        P.veh = null; P.g.visible = true;
        P.vx = P.vz = 0; P.g.position.set(x, 0.12, z); Controls.set('walk');
        Radio.onExitVehicle();
        return;
      }
    }
    if (isAircraft(v)) {
      for (const rad of [4.8, 6.2]) {
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * PI * 2;
          const x = v.x + Math.cos(ang) * rad, z = v.z + Math.sin(ang) * rad;
          if (P.ok(x, z, v)) {
            P.x = x; P.z = z; v.drv = false; P.veh = null; P.g.visible = true;
            P.vx = P.vz = 0; P.g.position.set(x, 0.12, z); Controls.set('walk');
            Radio.onExitVehicle();
            return;
          }
        }
      }
    }
    toast(v.boat ? 'MOVE NEXT TO A DOCK TO EXIT' : 'NO ROOM TO EXIT');
  },
  // Ignite hood fire at <= 15% HP with generous 5.5-7.5 s bail-out countdown.
  ignite(v, fuseOverride = null) {
    if (v.onFire || v.exploded || v.wrecked) return;
    v.dmgStage = 3;
    v.onFire = true;
    v.fireCd = 0;
    v.fuse = fuseOverride != null ? fuseOverride : (FIRE_FUSE_MIN + Math.random() * (FIRE_FUSE_MAX - FIRE_FUSE_MIN));
    v.ai = 0;
    if (v.occupied) Traffic.evictDriver(v);
    if (v.drv) toast('ENGINE ON FIRE! BAIL OUT!');
  },
  // Direct / impact / blast / weapon damage helper with safe 0% wrecked state (no surprise instant explosion on bump).
  damage(v, amount, opts = null) {
    if (!v || v.exploded || v.wrecked || !Number.isFinite(amount) || amount <= 0) return;
    const maxHp = v.maxHp || 270;
    v.hp = Math.max(0, v.hp - amount);
    const prevStage = v.dmgStage || 0;
    const nextStage = getDmgStage(v);
    v.dmgStage = nextStage;
    if (nextStage === 4) {
      if (opts && opts.explode) {
        this.explode(v);
      } else if (!v.onFire) {
        applyWreck(v);
        if (v.drv) toast('ENGINE DEAD!');
      } else if (opts && opts.fuse != null) {
        v.fuse = Math.min(v.fuse || opts.fuse, opts.fuse);
      }
    } else if (nextStage === 3) {
      this.ignite(v, opts && opts.fuse != null ? opts.fuse : null);
    } else if (v.drv && prevStage < 2 && nextStage === 2) {
      toast('ENGINE DAMAGED!');
    }
  },
  // Stage 17: Detonate vehicle with shockwave flash, screen shake, explosion SFX, NPC panic & chain reaction.
  explode(v) {
    if (!v || v.exploded) return;
    v.onFire = false;
    v.exploded = true;
    v.fuse = 0;
    applyWreck(v);

    const y0 = v.boat ? 0.25 : 0.4;
    Dust.spawnExplosion(v.x, y0, v.z, BLAST_R);
    v.hopV = 4.6 + Math.random() * 1.4;

    const pDist = Math.hypot(v.x - P.x, v.z - P.z);
    const distScale = Math.max(0, 1 - pDist / 58);
    if (distScale > 0.04) {
      CamC.shake(0.32 + distScale * 0.72, 0.34 + distScale * 0.22);
      Aud.explode(0.28 + distScale * 0.72);
    }
    if (v.drv) toast('VEHICLE EXPLODED!');
    Game.onExplosion(v.x, v.z, 38, v);

    // Chain reaction blast radius pushes, damages & ignites nearby vehicles on staggered domino fuses
    let chained = 0;
    for (let i = 0; i < this.list.length; i++) {
      const w = this.list[i];
      if (w === v || w.exploded) continue;
      const dx = w.x - v.x;
      const dz = w.z - v.z;
      const dd = Math.hypot(dx, dz);
      if (dd >= BLAST_R || dd < 0.001) continue;
      const f = 1 - dd / BLAST_R;
      const nx = dx / dd, nz = dz / dd;
      const impulse = (w.boat ? 5.0 : 9.2) * f;
      w.vx += nx * impulse;
      w.vz += nz * impulse;
      w.hopV = Math.max(w.hopV || 0, 2.2 * f);

      const wasBurning = w.onFire;
      const blastDmg = (w.maxHp || 100) * (0.58 + 1.22 * f);
      this.damage(w, blastDmg, { fuse: 0.72 + Math.random() * 0.45 });
      if (!wasBurning && w.onFire) chained++;
    }
    if (chained > 0 && pDist < 42) toast('CHAIN REACTION!');
  },
  hit(v, s, silent = false) {
    if (v.wrecked || v.exploded || (v.dmgCd || 0) > 0) return;
    // Ignore gentle bumps, curb scrapes below 6.0 m/s, and any non-finite input
    if (!Number.isFinite(s) || s < IMPACT_MIN_SPEED) return;
    v.dmgCd = HIT_COOLDOWN;
    const maxHp = v.maxHp || 270;
    const rawDmg = (s - IMPACT_MIN_SPEED) * 3.8;
    const dmg = Math.min(maxHp * MAX_HIT_FRAC, Math.max(4, rawDmg));
    if (!silent && (v.drv || (P.veh && Math.hypot(v.x - P.x, v.z - P.z) < 12))) {
      Aud.bump(s);
    }
    this.damage(v, dmg);
  },
  step(dt) {
    const k = In.k, T = performance.now() / 1000, nm = getNightMats();
    for (const v of this.list) {
      const s = v.s, d = v.drv;
      if (v.dmgCd > 0) v.dmgCd -= dt;

      // Stage 17: Active engine fire burns & detonates even on stationary parked cars
      if (v.onFire && !v.exploded) {
        Dust.emitFire(v, dt);
        v.fuse = (v.fuse || 0) - dt;
        if (v.fuse <= 0) this.explode(v);
      } else if (v.dmgStage > 0) {
        Dust.emitDamage(v, dt);
      }

      // Vertical bounce/hop settling after explosion kick
      if (v.hopY > 0 || (v.hopV || 0) !== 0) {
        v.hopV = (v.hopV || 0) - 16 * dt;
        v.hopY = (v.hopY || 0) + v.hopV * dt;
        if (v.hopY <= 0) {
          v.hopY = 0;
          v.hopV = Math.abs(v.hopV) > 2.0 ? -v.hopV * 0.28 : 0;
        }
        if (!v.boat) v.g.position.y = (v.wrecked ? -0.06 : 0) + v.hopY;
      }

      if (isAircraft(v)) {
        const th = d ? ((k.KeyW || k.ArrowUp || Pad.y > 0.35 || Pad.gas ? 1 : 0) - (k.KeyS || k.ArrowDown || Pad.y < -0.35 || Pad.rev ? 1 : 0)) : 0;
        const jx = Number.isFinite(In.jx) ? In.jx : 0;
        const px = Number.isFinite(Pad.x) ? Pad.x : 0;
        const st = d ? Math.max(-1, Math.min(1, (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + jx + px)) : 0;
        const up = d && Boolean(k.Space || k.ShiftLeft || k.ShiftRight || k.AirUp || Pad.run);
        const down = d && Boolean(k.KeyC || k.ControlLeft || k.AirDown || Pad.brk);
        const land = d && Boolean(k.KeyL || k.AirLand);
        updateFlight(v, dt, { th, st, up, down, land });
        continue;
      }

      updateLights(v, dt, T, nm);

      if (!d && v.vx * v.vx + v.vz * v.vz < 0.0025) {
        v.vx = v.vz = 0;
        if (!v.wrecked) {
          // Keep vivid crimson brake lights on while AI car is actively stopped behind traffic/player
          setTailState(v, v.ai && v.aiBraking ? 'brake' : 'idle', nm);
        }
        if (v.boat) {
          v.g.position.y = (v.wrecked ? -0.45 : -0.25) + Math.sin(T * (v.wrecked ? 1.4 : 2) + v.x) * (v.wrecked ? 0.03 : 0.05) + (v.hopY || 0);
        }
        continue;
      }

      if (!Number.isFinite(v.h)) v.h = 0;
      if (!Number.isFinite(v.vx) || !Number.isFinite(v.vz)) { v.vx = 0; v.vz = 0; }

      let th = 0, st = 0;
      if (d) {
        // Stage X2: Left joystick/wheel is strictly steer-only (In.jy never drives gas/brake)
        th = (k.KeyW || k.ArrowUp || Pad.y > 0.35 || Pad.gas ? 1 : 0)
           - (k.KeyS || k.ArrowDown || Pad.y < -0.35 || Pad.rev ? 1 : 0);
        const jx = Number.isFinite(In.jx) ? In.jx : 0;
        const px = Number.isFinite(Pad.x) ? Pad.x : 0;
        st = Math.max(-1, Math.min(1, (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + jx + px));
      }

      let fx = Math.sin(v.h), fz = Math.cos(v.h), vf = v.vx * fx + v.vz * fz;
      const lx = Math.cos(v.h), lz = -Math.sin(v.h), vl = v.vx * lx + v.vz * lz;
      if (d && !v.wrecked && v.hp > 0) {
        const msEff = s.ms * ((v.dmgStage || 0) >= 2 ? 0.84 : 1);
        if (th > 0) vf += s.ac * dt * Math.max(0, 1 - Math.max(vf, 0) / msEff);
        else if (th < 0) {
          if (vf > 0.5) vf -= s.ac * 1.6 * dt;
          else vf = Math.max(vf - s.ac * 0.5 * dt, -msEff * 0.3);
        }
      }

      let dr = d ? (th && !v.wrecked ? 0.12 : 0.6) : (v.ai ? 0 : 2.5);
      const brk = !!(k.Space || Pad.brk);
      if (d && brk) dr = 1.5;
      if (v.wrecked) dr = Math.max(dr, 2.2);
      if (!v.ai || d || v.wrecked) {
        vf *= Math.exp(-dr * dt * (v.boat ? 2 : 1));
        v.vx = fx * vf + lx * vl;
        v.vz = fz * vf + lz * vl;
      }

      if (!v.wrecked && v.tailMeshes && v.tailMeshes.length) {
        const nextState = d
          ? (th < 0 && vf < -0.25 ? 'rev' : (brk || (th < 0 && vf > 0.15)) ? 'brake' : 'idle')
          : (v.ai && v.aiBraking ? 'brake' : 'idle');
        setTailState(v, nextState, nm);
      }

      if (d && Math.abs(vf) > 0.3) {
        v.h += -st * s.st * dt * Math.min(1, Math.abs(vf) / 6) / (1 + Math.abs(vf) / 40) * (vf < 0 ? -1 : 1);
      }

      let f2 = vf;
      if (!v.ai || d || v.wrecked) {
        fx = Math.sin(v.h); fz = Math.cos(v.h);
        const mx = Math.cos(v.h), mz = -Math.sin(v.h);
        f2 = v.vx * fx + v.vz * fz;
        let l2 = v.vx * mx + v.vz * mz;
        l2 *= Math.exp(-s.gr * (d && brk ? 0.25 : 1) * dt);
        v.vx = fx * f2 + mx * l2;
        v.vz = fz * f2 + mz * l2;
        if (d) Dust.emitVehicle(v, th, brk, f2, l2, fx, fz, mx, mz);
      }
      this.move(v, dt);

      if (d && !v.wrecked && v.hp > 0 && th && Math.abs(f2) < 0.4) {
        v.stuck += dt;
        if (v.stuck > 3) {
          v.stuck = 0;
          const bx = v.x - fx * 2.5, bz = v.z - fz * 2.5;
          if (v.boat ? water(bx, bz) : drivable(bx, bz)) { v.x = bx; v.z = bz; }
          v.hp = Math.max(v.hp, Math.round((v.maxHp || 100) * 0.4));
          v.dmgStage = getDmgStage(v);
          toast('RECOVERED');
        }
      } else v.stuck = 0;

      v.g.position.x = v.x;
      v.g.position.z = v.z;
      v.g.rotation.y = v.h - PI / 2;
      if (v.boat) {
        v.g.position.y = (v.wrecked ? -0.45 : -0.25) + Math.sin(T * (v.wrecked ? 1.4 : 2) + v.x) * (v.wrecked ? 0.03 : 0.05) + (v.hopY || 0);
      }
    }
    Dust.update(dt);
  },
  move(v, dt) {
    const nx = v.x + v.vx * dt, nz = v.z + v.vz * dt, fx = Math.sin(v.h), fz = Math.cos(v.h), a = v.s.L * 0.4;
    const ok = (x, z) => v.boat ? water(x, z) : drivable(x, z);
    if (ok(nx + fx * a, nz + fz * a) && ok(nx - fx * a, nz - fz * a) && ok(nx, nz)) {
      v.x = nx; v.z = nz; v.sx = nx; v.sz = nz;
    } else {
      this.hit(v, Math.hypot(v.vx, v.vz));
      if (!v.boat && v.sx !== undefined && ok(v.sx, v.sz)) { v.x = v.sx; v.z = v.sz; }
      else if (!v.boat) { const dl = Math.hypot(v.x, v.z) || 1; v.x -= v.x / dl * 0.6; v.z -= v.z / dl * 0.6; }
      v.vx *= -0.35; v.vz *= -0.35;
    }
    const r = v.s.W * 0.55;
    for (const q of [a * 0.7, -a * 0.7]) {
      const cx = v.x + fx * q, cz = v.z + fz * q, cols = queryCols(cx, cz, r);
      for (const c of cols) {
        if (cx < c.x0 - r || cx > c.x1 + r || cz < c.z0 - r || cz > c.z1 + r) continue;
        const px = Math.max(c.x0, Math.min(cx, c.x1)), pz = Math.max(c.z0, Math.min(cz, c.z1));
        let dx = cx - px, dz = cz - pz, dd = Math.hypot(dx, dz);
        if (dd >= r) continue;
        if (dd < 1e-4) { dx = cx - (c.x0 + c.x1) / 2; dz = cz - (c.z0 + c.z1) / 2; dd = Math.hypot(dx, dz) || 1; }
        const n1 = dx / dd, n2 = dz / dd;
        v.x += n1 * (r - dd); v.z += n2 * (r - dd);
        const vn = v.vx * n1 + v.vz * n2;
        if (vn < 0) { v.vx -= 1.35 * vn * n1; v.vz -= 1.35 * vn * n2; this.hit(v, -vn); }
      }
    }
    for (const w of this.list) {
      if (w === v) continue;
      const dx = w.x - v.x, dz = w.z - v.z, dd = Math.hypot(dx, dz), m = (v.s.L + w.s.L) * 0.38;
      if (dd < m && dd > 0.01) {
        const n1 = dx / dd, n2 = dz / dd, o = (m - dd) / 2;
        v.x -= n1 * o; v.z -= n2 * o; w.x += n1 * o; w.z += n2 * o;
        const rv = (v.vx - w.vx) * n1 + (v.vz - w.vz) * n2;
        if (rv > 0) {
          w.vx += n1 * rv * 0.6; w.vz += n2 * rv * 0.6;
          v.vx -= n1 * rv * 0.6; v.vz -= n2 * rv * 0.6;
          this.hit(v, rv);
          this.hit(w, rv * 0.85, true);
        }
      }
    }
  }
};
