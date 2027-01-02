import * as THREE from 'three';
import { Aud } from '../audio/audio.js';
import { Save } from '../core/save.js';
import { $ } from '../core/util.js';
import { scene } from '../engine/renderer.js';
import { Controls } from '../input/controls.js';
import { clearInput } from '../input/input.js';
import { P } from '../player/player.js';
import { GPS } from '../ui/gps.js';
import { MissionHUD } from '../ui/missionHud.js';
import { Wanted } from '../game/wanted.js';
import { elev } from '../world/geometry.js';

// Stage 26: Reusable Mission Framework & Retro Banner Cards
// State machine: 'idle' -> 'briefing' -> 'active' -> 'passed' / 'failed'
// Shared geometries keep draw calls & memory low on mobile.

const RING_GEO = new THREE.RingGeometry(1.45, 2.0, 20).rotateX(-Math.PI / 2);
const BEACON_GEO = new THREE.CylinderGeometry(0.18, 0.55, 6.5, 10, 1, true);
const OBJ_RING_GEO = new THREE.RingGeometry(2.1, 2.85, 24).rotateX(-Math.PI / 2);
const OBJ_COL_GEO = new THREE.CylinderGeometry(0.45, 1.35, 9.5, 12, 1, true);

const _registry = new Map();
const _order = [];

export function registerMission(def) {
  if (!def || !def.id) throw new Error('Mission definition requires an id');
  if (!_registry.has(def.id)) _order.push(def.id);
  _registry.set(def.id, def);
  return def;
}

function makeMarkerMesh(ringGeo, colGeo, color) {
  const g = new THREE.Group();
  const rMat = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false
  });
  const bMat = new THREE.MeshBasicMaterial({
    color, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const ring = new THREE.Mesh(ringGeo, rMat);
  const col = new THREE.Mesh(colGeo, bMat);
  col.position.y = colGeo === OBJ_COL_GEO ? 4.75 : 3.25;
  ring.castShadow = ring.receiveShadow = false;
  col.castShadow = col.receiveShadow = false;
  g.add(ring, col);
  g.userData = { ring, col, rMat, bMat };
  return g;
}

function disposeMarkerGroup(g) {
  if (!g) return;
  if (g.parent) g.parent.remove(g);
  if (g.userData) {
    if (g.userData.rMat) g.userData.rMat.dispose();
    if (g.userData.bMat) g.userData.bMat.dispose();
  }
}

export const Missions = {
  built: false,
  state: 'idle',        // 'idle' | 'briefing' | 'active' | 'passed' | 'failed'
  activeId: null,
  lastId: null,
  pendingId: null,
  nearMarker: null,
  giverMarkers: [],
  objective: null,      // { x, z, r, label, color, mesh }
  targets: [],          // combat/interactive NPC targets registered by active mission
  extraMeshes: [],
  extraBlips: [],       // optional minimap preview markers [{ x, z, color, r }]
  actionLabel: '',
  onAction: null,
  timeLeft: null,
  elapsed: 0,
  _bobT: 0,
  _cooldown: 0,
  _resultTimer: 0,
  _snapshot: null,
  _ctx: null,
  _game: null,

  get isModalOpen() {
    return this.state === 'briefing' || this.state === 'passed' || this.state === 'failed';
  },

  attach(game) {
    this._game = game;
  },

  getDef(id) {
    return _registry.get(id) || null;
  },

  list() {
    return _order.map(id => _registry.get(id));
  },

  isDone(id) {
    return Array.isArray(Save.d.doneMissions) && Save.d.doneMissions.includes(id);
  },

  build() {
    if (this.built) return;
    this.built = true;

    MissionHUD.ensureDOM({
      onStart: () => {
        if (this.pendingId) this.start(this.pendingId);
      },
      onCancel: () => this.cancelBriefing(),
      onRetry: () => this.retry(),
      onDismiss: () => this.dismiss()
    });

    this.rebuildGiverMarkers();
  },

  rebuildGiverMarkers() {
    for (const m of this.giverMarkers) disposeMarkerGroup(m.mesh);
    this.giverMarkers = [];
    for (const def of this.list()) {
      if (!def.marker) continue;
      const col = def.marker.color || 0xf9c74f;
      const mesh = makeMarkerMesh(RING_GEO, BEACON_GEO, col);
      const gy = elev(def.marker.x, def.marker.z);
      mesh.position.set(def.marker.x, gy + 0.14, def.marker.z);
      scene.add(mesh);
      this.giverMarkers.push({ id: def.id, def, mesh, gy });
    }
  },

  _syncGiverVisibility() {
    const show = this.state === 'idle';
    for (const m of this.giverMarkers) {
      const done = this.isDone(m.id);
      m.mesh.visible = show && (m.def.repeatable !== false || !done);
    }
  },

  _makeCtx(def) {
    const self = this;
    const ctx = {
      id: def.id,
      def,
      data: {},
      get elapsed() { return self.elapsed; },
      get timeLeft() { return self.timeLeft; },
      get state() { return self.state; },
      setObjective(opts) { self.setObjective(opts); },
      clearObjective() { self.clearObjective(); },
      setObjectiveText(text, progress = '') {
        if (!self.objective) self.objective = { x: null, z: null, r: 0, label: text, progress, color: 0xff5fa2, mesh: null };
        else {
          self.objective.label = text;
          self.objective.progress = progress;
        }
        MissionHUD.updateActive({
          title: def.title,
          objective: text,
          timeLeft: self.timeLeft,
          progress
        });
      },
      pinGps(x, z, label = def.title) {
        GPS.setWaypoint(x, z, label, P.x, P.z);
      },
      addMesh(mesh) {
        if (!mesh) return mesh;
        scene.add(mesh);
        self.extraMeshes.push(mesh);
        return mesh;
      },
      addTarget(target) {
        return self.addTarget(target);
      },
      removeTarget(target) {
        return self.removeTarget(target);
      },
      moveObjective(x, z, label, progress, pinGps = false) {
        return self.moveObjective(x, z, label, progress, pinGps);
      },
      setAction(label, handler) {
        return self.setAction(label, handler);
      },
      clearAction() {
        return self.clearAction();
      },
      setExtraBlips(blips) {
        self.extraBlips = Array.isArray(blips) ? blips : [];
      },
      complete(reward = def.reward) {
        return self.complete(reward);
      },
      fail(reason = 'MISSION FAILED') {
        return self.fail(reason);
      }
    };
    return ctx;
  },

  setAction(label, handler) {
    this.actionLabel = label || '';
    this.onAction = typeof handler === 'function' ? handler : null;
    this._syncActionBtn();
  },

  clearAction() {
    this.actionLabel = '';
    this.onAction = null;
    this._syncActionBtn();
  },

  _syncActionBtn() {
    const btn = $('air-drop');
    if (!btn) return;
    const show = this.state === 'active' && Boolean(this.onAction);
    btn.style.display = show ? 'inline-flex' : 'none';
    if (show && this.actionLabel && btn.textContent !== this.actionLabel) {
      btn.textContent = this.actionLabel;
    }
  },

  triggerAction() {
    if (this.state !== 'active' || typeof this.onAction !== 'function') return false;
    const fn = this.onAction;
    fn(this._ctx);
    return true;
  },

  addTarget(target) {
    if (!target) return null;
    if (target.active === undefined) target.active = true;
    this.targets.push(target);
    return target;
  },

  removeTarget(target) {
    if (!target) return;
    target.active = false;
    const idx = this.targets.indexOf(target);
    if (idx !== -1) this.targets.splice(idx, 1);
  },

  clearTargets() {
    for (const t of this.targets) {
      t.active = false;
      if (t.g && t.g.parent) t.g.parent.remove(t.g);
    }
    this.targets = [];
  },

  hitTarget(target, dmg, kx = 0, kz = 0) {
    if (!target || !target.active) return { hit: false, downed: false };
    if (typeof target.onHit === 'function') {
      return target.onHit(dmg, kx, kz) || { hit: true, downed: false };
    }
    target.hp = Math.max(0, (target.hp == null ? 60 : target.hp) - dmg);
    return { hit: true, downed: target.hp <= 0 };
  },

  setObjective({ x = null, z = null, r = 5, label = '', progress = '', color = 0xff5fa2, pinGps = true } = {}) {
    if (this.objective && this.objective.mesh) {
      disposeMarkerGroup(this.objective.mesh);
    }
    let mesh = null;
    if (Number.isFinite(x) && Number.isFinite(z)) {
      mesh = makeMarkerMesh(OBJ_RING_GEO, OBJ_COL_GEO, color);
      const gy = elev(x, z);
      mesh.position.set(x, gy + 0.14, z);
      const sc = Math.max(0.55, r / 4.2);
      mesh.userData.ring.scale.setScalar(sc);
      scene.add(mesh);
      if (pinGps) GPS.setWaypoint(x, z, label || 'OBJECTIVE', P.x, P.z);
    }
    this.objective = { x, z, r, label, progress, color, mesh };
    const def = this.getDef(this.activeId);
    MissionHUD.updateActive({
      title: def ? def.title : 'MISSION',
      objective: label,
      timeLeft: this.timeLeft,
      progress
    });
  },

  moveObjective(x, z, label, progress, pinGps = false) {
    if (!this.objective) return;
    if (Number.isFinite(x) && Number.isFinite(z)) {
      this.objective.x = x;
      this.objective.z = z;
      if (this.objective.mesh) {
        this.objective.mesh.position.set(x, elev(x, z) + 0.14, z);
      }
      if (pinGps) GPS.setWaypoint(x, z, label || this.objective.label || 'OBJECTIVE', P.x, P.z);
    }
    if (label !== undefined) this.objective.label = label;
    if (progress !== undefined) this.objective.progress = progress;
  },

  clearObjective() {
    if (this.objective && this.objective.mesh) {
      disposeMarkerGroup(this.objective.mesh);
    }
    this.objective = null;
    GPS.clear();
  },

  openBriefing(id) {
    const def = this.getDef(id);
    if (!def || this.state !== 'idle') return false;
    this.pendingId = id;
    this.lastId = id;
    this.state = 'briefing';
    this.nearMarker = null;
    clearInput();
    if (this._game) this._game.paused = true;
    this._syncGiverVisibility();
    MissionHUD.showBriefing(def, this.isDone(id));
    Aud.cardFlip();
    Controls.haptic(8);
    return true;
  },

  cancelBriefing() {
    if (this.state !== 'briefing') return;
    this.pendingId = null;
    this.state = 'idle';
    this._cooldown = 3.5;
    MissionHUD.hideBriefing();
    if (this._game) this._game.paused = false;
    this._syncGiverVisibility();
  },

  start(id) {
    const def = this.getDef(id);
    if (!def) return false;
    this.cleanup();
    this.activeId = id;
    this.lastId = id;
    this.pendingId = null;
    this.state = 'active';
    this.elapsed = 0;
    this.timeLeft = Number.isFinite(def.timeLimit) ? def.timeLimit : null;
    this._snapshot = {
      x: P.ok(P.x, P.z) ? P.x : (def.marker ? def.marker.x : 6),
      z: P.ok(P.x, P.z) ? P.z : (def.marker ? def.marker.z + 3 : -12.5),
      yaw: P.yaw
    };
    if (this._game) this._game.paused = false;
    if (typeof document !== 'undefined' && document.activeElement && document.activeElement.blur) document.activeElement.blur();
    clearInput();
    MissionHUD.hideBriefing();
    MissionHUD.hideResult();
    MissionHUD.flashBanner('MISSION START', def.title, 'start');
    Aud.missionStart();
    Controls.haptic(14);
    this._syncGiverVisibility();

    this._ctx = this._makeCtx(def);
    if (def.clearWantedOnStart !== false) Wanted.reset();
    if (typeof def.onStart === 'function') def.onStart(this._ctx);
    return true;
  },

  complete(rewardOverride) {
    if (this.state !== 'active') return false;
    const def = this.getDef(this.activeId);
    const reward = Number.isFinite(rewardOverride) ? Math.max(0, Math.round(rewardOverride)) : Math.max(0, Math.round((def && def.reward) || 0));
    const title = def ? def.title : 'MISSION';
    const doneId = this.activeId;

    this.cleanup();
    this.activeId = null;
    this.state = 'passed';
    this._resultTimer = 5.0;
    this._cooldown = 4.0;
    clearInput();

    if (reward > 0) Save.d.cash = (Save.d.cash || 0) + reward;
    if (doneId && !this.isDone(doneId)) {
      if (!Array.isArray(Save.d.doneMissions)) Save.d.doneMissions = [];
      Save.d.doneMissions.push(doneId);
    }
    if (def && def.clearWantedOnPass !== false) Wanted.reset();
    Save.store();
    if (this._game) {
      this._game.paused = true;
      this._game.wanted = Wanted.stars;
      this._game.hud();
      this._game.syncSaveInfo();
    }
    Aud.missionPass();
    Controls.haptic(20);
    MissionHUD.showPassed(title, reward);
    this._syncGiverVisibility();
    return true;
  },

  fail(reason = 'MISSION FAILED') {
    if (this.state !== 'active') return false;
    const def = this.getDef(this.activeId);
    const title = def ? def.title : 'MISSION';
    this.cleanup();
    this.activeId = null;
    this.state = 'failed';
    this._cooldown = 3.0;
    clearInput();
    if (this._game) this._game.paused = true;
    Aud.missionFail();
    Controls.haptic(24);
    MissionHUD.showFailed(title, reason);
    this._syncGiverVisibility();
    return true;
  },

  _restorePlayerClean() {
    P.hp = P.maxHp;
    P.invuln = 0.8;
    P.hitFlashT = 0;
    const hf = $('hitflash');
    if (hf) hf.classList.remove('on');
    Wanted.reset();
    if (this._snapshot && P.ok(this._snapshot.x, this._snapshot.z)) {
      if (P.veh) { P.veh.drv = false; P.veh = null; P.g.visible = true; }
      P.x = this._snapshot.x;
      P.z = this._snapshot.z;
      P.vx = P.vz = 0;
      P.yaw = this._snapshot.yaw || 0;
      if (P.g) {
        P.g.position.set(P.x, elev(P.x, P.z) + 0.12, P.z);
        P.g.rotation.y = P.yaw;
      }
      Controls.set('walk');
    }
    if (this._game) this._game.hud();
  },

  retry() {
    const id = this.lastId || _order[0];
    if (!id) return false;
    this._restorePlayerClean();
    MissionHUD.hideResult();
    return this.start(id);
  },

  dismiss() {
    const wasFailed = this.state === 'failed';
    this.cleanup();
    this.state = 'idle';
    this.activeId = null;
    this.pendingId = null;
    this._resultTimer = 0;
    this._cooldown = 3.5;
    if (wasFailed) this._restorePlayerClean();
    MissionHUD.hideAll();
    if (this._game) this._game.paused = false;
    this._syncGiverVisibility();
  },

  cleanup() {
    if (this._ctx && this._ctx.def && typeof this._ctx.def.onCleanup === 'function') {
      try { this._ctx.def.onCleanup(this._ctx); } catch (e) {}
    }
    this.clearObjective();
    this.clearTargets();
    this.clearAction();
    this.extraBlips = [];
    for (const mesh of this.extraMeshes) {
      if (mesh && mesh.parent) mesh.parent.remove(mesh);
    }
    this.extraMeshes = [];
    this._ctx = null;
    MissionHUD.hideActive();
  },

  reset() {
    this.cleanup();
    this.state = 'idle';
    this.activeId = null;
    this.pendingId = null;
    this.nearMarker = null;
    this.timeLeft = null;
    this.elapsed = 0;
    this._cooldown = 1.5;
    this._resultTimer = 0;
    MissionHUD.hideAll();
    this._syncGiverVisibility();
  },

  update(dt) {
    if (!this.built) return;
    this._bobT += dt;
    if (this._cooldown > 0) this._cooldown = Math.max(0, this._cooldown - dt);

    // Pulse giver beacons smoothly
    this.nearMarker = null;
    for (let i = 0; i < this.giverMarkers.length; i++) {
      const m = this.giverMarkers[i];
      if (!m.mesh.visible) continue;
      const pulse = 1 + Math.sin(this._bobT * 3.4 + i) * 0.08;
      m.mesh.userData.ring.scale.setScalar(pulse);
      m.mesh.userData.col.rotation.y += dt * 0.9;
      m.mesh.userData.bMat.opacity = 0.22 + Math.sin(this._bobT * 4.0 + i) * 0.08;

      if (this.state === 'idle' && !P.veh) {
        const d = Math.hypot(P.x - m.def.marker.x, P.z - m.def.marker.z);
        if (d <= (m.def.marker.r || 3.4)) {
          this.nearMarker = m;
          // Auto-trigger on walking straight into the inner core when not on cooldown
          if (d <= 1.65 && this._cooldown <= 0) {
            this.openBriefing(m.id);
            return;
          }
        }
      }
    }

    // Pulse active objective beacon
    if (this.objective && this.objective.mesh) {
      const pulse = 1 + Math.sin(this._bobT * 4.4) * 0.09;
      this.objective.mesh.userData.col.rotation.y += dt * 1.4;
      this.objective.mesh.userData.bMat.opacity = 0.26 + Math.sin(this._bobT * 5.0) * 0.1;
      const baseSc = Math.max(0.55, (this.objective.r || 5) / 4.2);
      this.objective.mesh.userData.ring.scale.setScalar(baseSc * pulse);
    }

    if (this.state === 'passed') {
      this._resultTimer -= dt;
      if (this._resultTimer <= 0) this.dismiss();
      return;
    }

    if (this.state !== 'active') return;
    this.elapsed += dt;

    if (this.timeLeft !== null) {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        this.fail('OUT OF TIME');
        return;
      }
    }

    if (P.hp <= 0) {
      this.fail('WASTED — YOU WERE DOWNED');
      return;
    }

    const def = this.getDef(this.activeId);
    if (def && typeof def.onUpdate === 'function' && this._ctx) {
      def.onUpdate(this._ctx, dt);
    }

    if (this.state === 'active' && this.objective) {
      MissionHUD.updateActive({
        title: def ? def.title : 'MISSION',
        objective: this.objective.label,
        timeLeft: this.timeLeft,
        progress: this.objective.progress || ''
      });
    }
  }
};
