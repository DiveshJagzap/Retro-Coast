import { $ } from '../core/util.js';
import { Controls } from '../input/controls.js';
import { P } from '../player/player.js';
import { WEAPONS, Weapons } from '../player/weapons.js';
import { toast } from './ui.js';

// Stage 23: Retro Playing-Card Weapon Selector UI
// - Compact equipped playing card in HUD corner (#wcard-btn) + quick prev/next chevrons
// - Interactive 5-card hand/deck (#wdeck) with crisp SVG weapon silhouettes, suits & ammo counts
// - Zero rounded pills; crisp #1b1024 ink borders & offset shadows

const SVG_ICONS = {
  fists: `<svg viewBox="0 0 48 36" aria-hidden="true">
    <path d="M12 19V11h5v6h2V9h5v8h2V10h5v7h2v-5h4v12c0 5-4 8-10 8h-5c-6 0-10-3-10-9z" fill="#e0a878" stroke="#1b1024" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M16 21h15" stroke="#1b1024" stroke-width="2.2" stroke-linecap="square"/>
  </svg>`,
  pistol: `<svg viewBox="0 0 48 36" aria-hidden="true">
    <path d="M9 11h29v7H22l-3 12h-7l3-12H9z" fill="#3b4252" stroke="#1b1024" stroke-width="2.6" stroke-linejoin="round"/>
    <rect x="20" y="18" width="6" height="4" fill="none" stroke="#1b1024" stroke-width="2"/>
  </svg>`,
  bat: `<svg viewBox="0 0 48 36" aria-hidden="true">
    <path d="M10 26l4 4 24-21-5-5z" fill="#c68b59" stroke="#1b1024" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M10 26l4 4 5-5-4-4z" fill="#1b1024"/>
  </svg>`,
  smg: `<svg viewBox="0 0 48 36" aria-hidden="true">
    <path d="M6 12h29v6h6v4h-6v1h-9v8h-5v-8h-5l-2 7H9l2-7H6z" fill="#262b36" stroke="#1b1024" stroke-width="2.5" stroke-linejoin="round"/>
    <rect x="11" y="9" width="6" height="3" fill="#1b1024"/>
  </svg>`,
  shotgun: `<svg viewBox="0 0 48 36" aria-hidden="true">
    <path d="M5 18l9-3h30v5H24l-2 4h-6l-8 5-3-4z" fill="#3b4252" stroke="#1b1024" stroke-width="2.5" stroke-linejoin="round"/>
    <rect x="24" y="19" width="11" height="4" fill="#9c5a32" stroke="#1b1024" stroke-width="2"/>
    <path d="M6 20l8-3 4 4-9 6z" fill="#9c5a32" stroke="#1b1024" stroke-width="2"/>
  </svg>`
};

function fmtAmmo(w) {
  if (w.infinite) return '∞';
  return String(Weapons.getAmmo(w.id));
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
    const deck = $('wdeck');
    if (btn) {
      btn.addEventListener('pointerdown', e => { e.stopPropagation(); });
      btn.onclick = () => {
        if (P.veh) return;
        Controls.haptic(8);
        Weapons.toggleDeck();
      };
    }
    if (prev) {
      prev.addEventListener('pointerdown', e => { e.stopPropagation(); });
      prev.onclick = () => {
        if (P.veh) return;
        Controls.haptic(6);
        const w = Weapons.cycle(-1);
        toast(`${w.suit} ${w.name}`);
      };
    }
    if (next) {
      next.addEventListener('pointerdown', e => { e.stopPropagation(); });
      next.onclick = () => {
        if (P.veh) return;
        Controls.haptic(6);
        const w = Weapons.cycle(1);
        toast(`${w.suit} ${w.name}`);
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
        card.innerHTML = `
          <div class="pc-top"><span class="pc-rk">${w.rank}</span><span class="pc-st">${w.suit}</span></div>
          <div class="pc-art">${SVG_ICONS[w.id] || ''}</div>
          <div class="pc-foot"><b>${w.name}</b><span class="pc-ammo">${fmtAmmo(w)} · [${w.slot}]</span></div>
        `;
        card.addEventListener('pointerdown', e => e.stopPropagation());
        card.onclick = () => {
          Controls.haptic(10);
          const eq = Weapons.select(idx, false);
          Weapons.setDeckOpen(false);
          toast(`${eq.suit} ${eq.name} EQUIPPED`);
        };
        deck.appendChild(card);
        return card;
      });
    }

    Weapons.onChange((cur, playToast) => {
      this.render();
      if (playToast && !Weapons.deckOpen) {
        toast(`${cur.suit} ${cur.name}`);
      }
    });
    this.render();
  },

  render() {
    const wrap = $('wcard-wrap');
    const btn = $('wcard-btn');
    const deck = $('wdeck');
    const cur = Weapons.current();
    const inVeh = Boolean(P.veh);

    if (wrap) {
      wrap.classList.toggle('holstered', inVeh);
    }
    if (btn && cur) {
      btn.className = `pcard-mini tone-${cur.tone}` + (Weapons.deckOpen ? ' open' : '');
      btn.innerHTML = `
        <div class="pc-top"><span class="pc-rk">${cur.rank}</span><span class="pc-st">${cur.suit}</span></div>
        <div class="pc-art">${SVG_ICONS[cur.id] || ''}</div>
        <div class="pc-foot"><b>${cur.name}</b><span>${inVeh ? 'DRIVE' : fmtAmmo(cur)}</span></div>
      `;
    }
    if (deck) {
      const showDeck = Weapons.deckOpen && !inVeh;
      deck.classList.toggle('open', showDeck);
      deck.setAttribute('aria-hidden', showDeck ? 'false' : 'true');
      this.cardEls.forEach((el, i) => {
        const w = WEAPONS[i];
        const active = i === Weapons.index;
        el.classList.toggle('on', active);
        const ammoEl = el.querySelector('.pc-ammo');
        if (ammoEl) ammoEl.textContent = `${fmtAmmo(w)} · [${w.slot}]`;
      });
    }
  }
};
