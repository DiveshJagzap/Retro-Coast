import { Aud } from '../audio/audio.js';
import { $ } from '../core/util.js';
import { Controls } from '../input/controls.js';
import { P } from '../player/player.js';
import { WEAPONS, Weapons } from '../player/weapons.js';
import { toast } from './ui.js';

// Remade Stage 23/24: Retro Playing-Card Weapon Selector UI
// - 7-card Key Lento deck with crisp SVG silhouettes, suits, MAG/RES ammo & DMG/ROF/RNG stat bars
// - Animated reload progress bar & tap-to-reload button on HUD corner dock
// - Zero rounded pills; crisp #1b1024 ink borders & offset shadows

const SVG_ICONS = {
  fists: `<svg viewBox="0 0 48 36" aria-hidden="true">
    <path d="M12 19V11h5v6h2V9h5v8h2V10h5v7h2v-5h4v12c0 5-4 8-10 8h-5c-6 0-10-3-10-9z" fill="#e0a878" stroke="#1b1024" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M16 21h15" stroke="#1b1024" stroke-width="2.2" stroke-linecap="square"/>
  </svg>`,
  bat: `<svg viewBox="0 0 48 36" aria-hidden="true">
    <path d="M10 26l4 4 24-21-5-5z" fill="#c68b59" stroke="#1b1024" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M10 26l4 4 5-5-4-4z" fill="#1b1024"/>
  </svg>`,
  pistol: `<svg viewBox="0 0 48 36" aria-hidden="true">
    <path d="M9 11h29v7H22l-3 12h-7l3-12H9z" fill="#4b5563" stroke="#1b1024" stroke-width="2.6" stroke-linejoin="round"/>
    <rect x="20" y="18" width="6" height="4" fill="none" stroke="#1b1024" stroke-width="2"/>
  </svg>`,
  smg: `<svg viewBox="0 0 48 36" aria-hidden="true">
    <path d="M6 12h29v6h6v4h-6v1h-9v8h-5v-8h-5l-2 7H9l2-7H6z" fill="#262b36" stroke="#1b1024" stroke-width="2.5" stroke-linejoin="round"/>
    <rect x="11" y="9" width="6" height="3" fill="#1b1024"/>
  </svg>`,
  revolver: `<svg viewBox="0 0 48 36" aria-hidden="true">
    <path d="M10 14h10v-2h10v2h13v5H27l-2 2h-6l-2 9h-7l4-10H10z" fill="#d8dee9" stroke="#1b1024" stroke-width="2.5" stroke-linejoin="round"/>
    <rect x="18" y="13" width="8" height="7" fill="#4b5563" stroke="#1b1024" stroke-width="2"/>
    <path d="M10 21l6-1-3 9H7z" fill="#8f5630" stroke="#1b1024" stroke-width="2"/>
  </svg>`,
  shotgun: `<svg viewBox="0 0 48 36" aria-hidden="true">
    <path d="M5 18l9-3h30v5H24l-2 4h-6l-8 5-3-4z" fill="#3b4252" stroke="#1b1024" stroke-width="2.5" stroke-linejoin="round"/>
    <rect x="24" y="19" width="11" height="4" fill="#9c5a32" stroke="#1b1024" stroke-width="2"/>
    <path d="M6 20l8-3 4 4-9 6z" fill="#9c5a32" stroke="#1b1024" stroke-width="2"/>
  </svg>`,
  rifle: `<svg viewBox="0 0 48 36" aria-hidden="true">
    <path d="M3 16h9l3-3h17v3h13v4H30l-1 4h-4l-1-4h-3l-2 8h-5l2-8H11l-4 6H3z" fill="#262b36" stroke="#1b1024" stroke-width="2.3" stroke-linejoin="round"/>
    <rect x="19" y="10" width="9" height="4" fill="#4b5563" stroke="#1b1024" stroke-width="1.8"/>
    <path d="M23 20h4l2 9h-5z" fill="#4b5563" stroke="#1b1024" stroke-width="1.8"/>
  </svg>`
};

function fmtAmmoShort(w) {
  if (w.infinite) return '∞';
  return `${Weapons.getMag(w.id)}/${Weapons.getReserve(w.id)}`;
}

function statBar(label, val, col) {
  const pct = Math.max(10, Math.min(100, (val || 5) * 10));
  return `<div class="pc-bar"><span>${label}</span><i><b style="width:${pct}%;background:${col}"></b></i></div>`;
}

export const WeaponHUD = {
  bound: false,
  cardEls: [],

  ensureDOM() {
    if (this.bound) return;
    this.bound = true;

    const btn = $('wcard-btn');
    const prev = $('wcard-prev');
    const next = $('wcard-next');
    const rld = $('rld-btn');
    const deck = $('wdeck');
    if (btn) {
      btn.addEventListener('pointerdown', e => { e.stopPropagation(); });
      btn.onclick = () => {
        if (P.veh) return;
        Aud.unlock();
        Aud.uiClick();
        Controls.haptic(8);
        Weapons.toggleDeck();
      };
    }
    if (prev) {
      prev.addEventListener('pointerdown', e => { e.stopPropagation(); });
      prev.onclick = () => {
        if (P.veh) return;
        Aud.unlock();
        Aud.uiClick();
        Controls.haptic(6);
        const w = Weapons.cycle(-1);
        toast(`${w.suit} ${w.name}`);
      };
    }
    if (next) {
      next.addEventListener('pointerdown', e => { e.stopPropagation(); });
      next.onclick = () => {
        if (P.veh) return;
        Aud.unlock();
        Aud.uiClick();
        Controls.haptic(6);
        const w = Weapons.cycle(1);
        toast(`${w.suit} ${w.name}`);
      };
    }
    if (rld) {
      rld.addEventListener('pointerdown', e => { e.stopPropagation(); });
      rld.onclick = () => {
        if (P.veh) return;
        Aud.unlock();
        Aud.uiClick();
        Controls.haptic(8);
        if (Weapons.startReload()) toast(`RELOADING ${Weapons.current().name}...`);
      };
    }
    if (deck) {
      deck.innerHTML = '';
      this.cardEls = WEAPONS.map((w, idx) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `pcard tone-${w.tone}`;
        card.setAttribute('data-wid', w.id);
        card.setAttribute('aria-label', `${w.name} (${w.rank}${w.suit})`);
        const b = w.bars || { dmg: 5, rof: 5, rng: 5 };
        card.innerHTML = `
          <div class="pc-top"><span class="pc-rk">${w.rank}</span><span class="pc-slot">[${w.slot}]</span><span class="pc-st">${w.suit}</span></div>
          <div class="pc-art">${SVG_ICONS[w.id] || ''}</div>
          <div class="pc-stats">
            ${statBar('DMG', b.dmg, '#e4572e')}
            ${statBar('ROF', b.rof, '#f9c74f')}
            ${statBar('RNG', b.rng, '#2ee6a8')}
          </div>
          <div class="pc-foot"><b>${w.name}</b><span class="pc-ammo">${fmtAmmoShort(w)}</span></div>
        `;
        card.addEventListener('pointerdown', e => e.stopPropagation());
        card.onclick = () => {
          Controls.haptic(10);
          if (!Weapons.isOwned(w.id)) {
            Weapons.select(idx, false);
            return;
          }
          const eq = Weapons.select(idx, false);
          Weapons.setDeckOpen(false);
          toast(`${eq.suit} ${eq.name} EQUIPPED`);
        };
        deck.appendChild(card);
        return card;
      });
    }

    Weapons.onChange((cur, playToast, lockedTarget) => {
      this.render();
      if (lockedTarget) {
        toast(`LOCKED — BUY AT PAWN SHOP ($${lockedTarget.price})`);
        return;
      }
      if (playToast && !Weapons.deckOpen) {
        toast(`${cur.suit} ${cur.name}`);
      }
    });
    this.render();
  },

  render() {
    const wrap = $('wcard-wrap');
    const btn = $('wcard-btn');
    const rld = $('rld-btn');
    const deck = $('wdeck');
    const cur = Weapons.current();
    const inVeh = Boolean(P.veh);

    if (wrap) {
      wrap.classList.toggle('holstered', inVeh);
    }
    if (rld && cur) {
      const canReload = !inVeh && !cur.infinite && !Weapons.reloading && Weapons.getMag(cur.id) < cur.magSize && Weapons.getReserve(cur.id) > 0;
      rld.style.display = (!inVeh && !cur.infinite) ? 'block' : 'none';
      rld.disabled = !canReload;
      rld.textContent = Weapons.reloading ? 'RLD...' : 'RLD';
    }
    if (btn && cur) {
      const mag = Weapons.getMag(cur.id);
      const res = Weapons.getReserve(cur.id);
      const isEmpty = !cur.infinite && (mag + res) <= 0;
      const reloadBar = Weapons.reloading
        ? `<div class="pc-rld"><i style="width:${Math.round(Weapons.reloadPct() * 100)}%"></i></div>`
        : '';
      const ammoText = inVeh ? 'DRIVE' : Weapons.reloading ? 'RELOAD' : fmtAmmoShort(cur);
      btn.className = `pcard-mini tone-${cur.tone}` + (Weapons.deckOpen ? ' open' : '');
      btn.innerHTML = `
        <div class="pc-top"><span class="pc-rk">${cur.rank}</span><span class="pc-st">${cur.suit}</span></div>
        <div class="pc-art">${SVG_ICONS[cur.id] || ''}</div>
        ${reloadBar}
        <div class="pc-foot"><b>${cur.name}</b><span class="${isEmpty && !inVeh ? 'empty' : (!cur.infinite && mag === 0 && !inVeh ? 'low' : '')}">${ammoText}</span></div>
      `;
    }
    if (deck) {
      const showDeck = Weapons.deckOpen && !inVeh;
      deck.classList.toggle('open', showDeck);
      deck.setAttribute('aria-hidden', showDeck ? 'false' : 'true');
      this.cardEls.forEach((el, i) => {
        const w = WEAPONS[i];
        const owned = Weapons.isOwned(w.id);
        const active = i === Weapons.index;
        const isEmpty = owned && !w.infinite && Weapons.getAmmo(w.id) <= 0;
        el.classList.toggle('on', active);
        el.classList.toggle('locked', !owned);
        const ammoEl = el.querySelector('.pc-ammo');
        if (ammoEl) {
          ammoEl.textContent = owned ? fmtAmmoShort(w) : `LOCK $${w.price}`;
          ammoEl.classList.toggle('empty', isEmpty);
        }
      });
    }
    Controls.syncContext();
  }
};
