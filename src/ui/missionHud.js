import { $ } from '../core/util.js';

function fmtTime(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r < 10 ? '0' : ''}${r}`;
}

export const MissionHUD = {
  _bound: false,
  _handlers: {},
  _bannerT: null,

  ensureDOM(handlers = {}) {
    this._handlers = { ...this._handlers, ...handlers };
    if (this._bound) return;
    this._bound = true;

    const bind = (id, fn) => {
      const el = $(id);
      if (el) el.onclick = () => { if (this._handlers[fn]) this._handlers[fn](); };
    };
    bind('mb-start', 'onStart');
    bind('mb-cancel', 'onCancel');
    bind('mr-ok', 'onDismiss');
    bind('mr-retry', 'onRetry');
    bind('mr-free', 'onDismiss');
  },

  flashBanner(label, sub = '', tone = 'start') {
    const el = $('m-banner');
    if (!el) return;
    el.className = `m-banner px tone-${tone}`;
    const t = $('m-ban-t');
    const s = $('m-ban-s');
    if (t) t.textContent = label;
    if (s) {
      s.textContent = sub;
      s.style.display = sub ? 'block' : 'none';
    }
    el.style.display = 'block';
    clearTimeout(this._bannerT);
    this._bannerT = setTimeout(() => {
      el.style.display = 'none';
    }, tone === 'pass' ? 2800 : 2200);
  },

  showBriefing(def, alreadyDone = false) {
    this.hideResult();
    const wrap = $('m-brief');
    if (!wrap) return;
    const tag = $('mb-tag');
    const title = $('mb-title');
    const giver = $('mb-giver');
    const desc = $('mb-desc');
    const rew = $('mb-reward');
    const btn = $('mb-start');
    if (tag) tag.textContent = alreadyDone ? 'REPLAY CONTRACT' : 'MISSION START';
    if (title) title.textContent = def.title || 'MISSION';
    if (giver) giver.textContent = def.giver ? `FROM: ${def.giver}` : '';
    if (desc) desc.textContent = def.brief || '';
    if (rew) rew.textContent = `REWARD: $${def.reward || 0}`;
    if (btn) btn.textContent = alreadyDone ? 'REPLAY' : 'START';
    wrap.style.display = 'flex';
  },

  hideBriefing() {
    const wrap = $('m-brief');
    if (wrap) wrap.style.display = 'none';
  },

  updateActive({ title = '', objective = '', timeLeft = null, progress = '' } = {}) {
    const box = $('m-obj');
    if (!box) return;
    box.style.display = 'flex';
    const tt = $('mo-title');
    const tx = $('mo-text');
    const tm = $('mo-time');
    const pr = $('mo-prog');
    if (tt && tt.textContent !== title) tt.textContent = title;
    if (tx && tx.textContent !== objective) tx.textContent = objective;
    if (pr) {
      pr.style.display = progress ? 'inline-block' : 'none';
      if (progress && pr.textContent !== progress) pr.textContent = progress;
    }
    if (tm) {
      if (timeLeft !== null && Number.isFinite(timeLeft)) {
        tm.style.display = 'inline-block';
        const txt = fmtTime(timeLeft);
        if (tm.textContent !== txt) tm.textContent = txt;
        tm.classList.toggle('low', timeLeft <= 15);
      } else {
        tm.style.display = 'none';
        tm.classList.remove('low');
      }
    }
  },

  hideActive() {
    const box = $('m-obj');
    if (box) box.style.display = 'none';
  },

  showPassed(title, reward) {
    this.hideBriefing();
    this.hideActive();
    this.flashBanner('PASSED!', `+$${reward}`, 'pass');
    const wrap = $('m-result');
    if (!wrap) return;
    wrap.dataset.mode = 'passed';
    const card = wrap.querySelector('.m-card');
    if (card) card.className = 'panel-card m-card tone-pass';
    const hd = $('mr-head');
    const tt = $('mr-title');
    const rs = $('mr-reason');
    const ok = $('mr-ok');
    const rt = $('mr-retry');
    const fr = $('mr-free');
    if (hd) hd.textContent = `PASSED! +$${reward}`;
    if (tt) tt.textContent = title || 'MISSION COMPLETE';
    if (rs) rs.textContent = 'Cash added to your wallet and progress saved.';
    if (ok) ok.style.display = 'inline-block';
    if (rt) rt.style.display = 'none';
    if (fr) fr.style.display = 'none';
    wrap.style.display = 'flex';
  },

  showFailed(title, reason = 'TRY AGAIN') {
    this.hideBriefing();
    this.hideActive();
    this.flashBanner('FAILED', reason, 'fail');
    const wrap = $('m-result');
    if (!wrap) return;
    wrap.dataset.mode = 'failed';
    const card = wrap.querySelector('.m-card');
    if (card) card.className = 'panel-card m-card tone-fail';
    const hd = $('mr-head');
    const tt = $('mr-title');
    const rs = $('mr-reason');
    const ok = $('mr-ok');
    const rt = $('mr-retry');
    const fr = $('mr-free');
    if (hd) hd.textContent = 'FAILED — RETRY';
    if (tt) tt.textContent = title || 'MISSION FAILED';
    if (rs) rs.textContent = reason;
    if (ok) ok.style.display = 'none';
    if (rt) rt.style.display = 'inline-block';
    if (fr) fr.style.display = 'inline-block';
    wrap.style.display = 'flex';
  },

  hideResult() {
    const wrap = $('m-result');
    if (wrap) wrap.style.display = 'none';
  },

  hideAll() {
    clearTimeout(this._bannerT);
    const ban = $('m-banner');
    if (ban) ban.style.display = 'none';
    this.hideBriefing();
    this.hideActive();
    this.hideResult();
  }
};
