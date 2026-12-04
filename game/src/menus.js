// Nusantara Reach II — menus.js
// Every screen of the game: title, difficulty, ship select, settings,
// how to play, credits, pause, game over, win, shop and the tutorial
// overlay. One job: DOM screens. game.js owns state; this file only
// shows screens and reports the player's choices back through callbacks.

import { DIFFICULTIES, DIFFICULTY_ORDER, SHIPS, SHIP_ORDER, SHIP_COLORS, UPGRADES, UPGRADE_ORDER, QUALITY_ORDER, QUALITY, DEFAULT_SETTINGS } from './config.js';
import { fmtInt } from './util.js';

export function makeMenus(callbacks) {
  // callbacks: onNewGame(difficultyId, shipId, colorId), onContinue(),
  // onResume(), onRestart(), onQuitToMenu(), onSettingsChanged(settings),
  // onBuyUpgrade(id), onCloseShop(), onTutorialDone(), onRescue()
  const screens = {};
  for (const id of ['screen-title', 'screen-difficulty', 'screen-ships', 'screen-settings', 'screen-howto', 'screen-credits', 'screen-pause', 'screen-gameover', 'screen-win', 'screen-shop', 'hud', 'touch-controls']) {
    screens[id] = document.getElementById(id);
  }
  let settings = { ...DEFAULT_SETTINGS };
  let pickedDifficulty = 'normal';
  let pickedShip = 'balanced';
  let pickedColor = 'std';

  function show(id) {
    for (const [key, el] of Object.entries(screens)) {
      if (!el) continue;
      if (key === 'hud' || key === 'touch-controls') continue;
      el.style.display = key === id ? 'flex' : 'none';
    }
    const inGame = id === 'hud';
    if (screens.hud) screens.hud.style.display = inGame ? 'block' : 'none';
    const touch = screens['touch-controls'];
    if (touch) touch.style.display = (inGame && isTouchDevice()) ? 'block' : 'none';
  }
  function isTouchDevice() {
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }
  function bind(id, fn) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', () => { callbacksClick(fn); });
  }
  function callbacksClick(fn) { fn(); }
  const click = (id, fn) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', fn);
  };

  // ---- title ----
  click('btn-new', () => { renderDifficulties(); show('screen-difficulty'); });
  click('btn-continue', () => callbacks.onContinue());
  click('btn-settings', () => { renderSettings(); show('screen-settings'); });
  click('btn-howto', () => show('screen-howto'));
  click('btn-credits', () => show('screen-credits'));
  for (const back of ['btn-howto-back', 'btn-credits-back', 'btn-diff-back', 'btn-ships-back']) {
    click(back, () => show('screen-title'));
  }
  click('btn-settings-back', () => show('screen-title'));

  // ---- difficulty ----
  function renderDifficulties() {
    const wrap = document.getElementById('difficulty-list');
    if (!wrap) return;
    wrap.innerHTML = '';
    for (const id of DIFFICULTY_ORDER) {
      const d = DIFFICULTIES[id];
      const card = document.createElement('button');
      card.className = 'card' + (pickedDifficulty === id ? ' picked' : '');
      card.innerHTML = `<b>${d.label}</b><span>${d.blurb}</span><small>Bahan bakar ×${d.fuelUse} · Kerusakan ×${d.hullDamage} · Tambang ×${d.miningYield}</small>`;
      card.addEventListener('click', () => { pickedDifficulty = id; renderDifficulties(); });
      wrap.appendChild(card);
    }
  }
  click('btn-diff-next', () => { renderShips(); show('screen-ships'); });

  // ---- ship select ----
  function statBar(label, frac) {
    return `<div class="stat"><span>${label}</span><div class="stat-bar"><div style="width:${Math.round(frac * 100)}%"></div></div></div>`;
  }
  function renderShips() {
    const wrap = document.getElementById('ship-list');
    if (!wrap) return;
    wrap.innerHTML = '';
    for (const id of SHIP_ORDER) {
      const s = SHIPS[id];
      const card = document.createElement('button');
      card.className = 'card ship-card' + (pickedShip === id ? ' picked' : '');
      card.innerHTML = `<b>${s.name} — ${s.role}</b><span>${s.blurb}</span>` +
        statBar('Kecepatan', s.speed / 1.5) + statBar('Kelincahan', s.agility / 1.5) +
        statBar('Badan', s.hull / 170) + statBar('Bahan bakar', s.fuel / 160) +
        statBar('Muatan', s.cargo / 180) + statBar('Pemindai', s.scan / 1.6);
      card.addEventListener('click', () => { pickedShip = id; renderShips(); callbacks.onShipPreview(id); });
      wrap.appendChild(card);
    }
    const colors = document.getElementById('color-list');
    if (colors) {
      colors.innerHTML = '';
      for (const c of SHIP_COLORS) {
        const b = document.createElement('button');
        b.className = 'chip' + (pickedColor === c.id ? ' picked' : '');
        b.textContent = c.name;
        b.addEventListener('click', () => { pickedColor = c.id; renderShips(); callbacks.onShipPreview(pickedShip); });
        colors.appendChild(b);
      }
    }
    // Show the 3D preview of the picked ship behind the list.
    callbacks.onShipPreview(pickedShip);
  }
  click('btn-ships-start', () => callbacks.onNewGame(pickedDifficulty, pickedShip, pickedColor));

  // ---- settings ----
  function renderSettings() {
    const q = document.getElementById('set-quality');
    if (q) {
      q.innerHTML = '';
      for (const id of QUALITY_ORDER) {
        const o = document.createElement('option');
        o.value = id; o.textContent = QUALITY[id].label;
        if (settings.quality === id) o.selected = true;
        q.appendChild(o);
      }
      q.onchange = () => { settings.quality = q.value; applySettings(); };
    }
    const bindRange = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.value = settings[key];
      el.oninput = () => { settings[key] = parseFloat(el.value); applySettings(); };
    };
    bindRange('set-sound', 'soundVolume');
    bindRange('set-music', 'musicVolume');
    bindRange('set-sens', 'sensitivity');
    const inv = document.getElementById('set-invert');
    if (inv) { inv.checked = settings.invertY; inv.onchange = () => { settings.invertY = inv.checked; applySettings(); }; }
    const hints = document.getElementById('set-hints');
    if (hints) { hints.checked = settings.hints; hints.onchange = () => { settings.hints = hints.checked; applySettings(); }; }
    const assist = document.getElementById('set-assist');
    if (assist) { assist.checked = settings.flightAssist; assist.onchange = () => { settings.flightAssist = assist.checked; applySettings(); }; }
    const fs = document.getElementById('set-fullscreen');
    if (fs) fs.onclick = () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen().catch(() => {});
    };
  }
  function applySettings() { callbacks.onSettingsChanged({ ...settings }); }

  // ---- pause ----
  click('btn-resume', () => callbacks.onResume());
  click('btn-pause-settings', () => { renderSettings(); show('screen-settings'); });
  click('btn-restart', () => callbacks.onRestart());
  click('btn-quit-menu', () => callbacks.onQuitToMenu());
  click('btn-pause-shop', () => callbacks.onOpenShop());

  // ---- game over / win ----
  click('btn-over-retry', () => callbacks.onRestart());
  click('btn-over-menu', () => callbacks.onQuitToMenu());
  click('btn-win-menu', () => callbacks.onQuitToMenu());
  click('btn-win-again', () => callbacks.onRestart());
  click('btn-rescue', () => callbacks.onRescue());

  // ---- shop ----
  click('btn-shop-close', () => callbacks.onCloseShop());
  function renderShop(credits, levels) {
    const wrap = document.getElementById('shop-list');
    if (!wrap) return;
    wrap.innerHTML = '';
    const credEl = document.getElementById('shop-credits');
    if (credEl) credEl.textContent = fmtInt(credits);
    for (const id of UPGRADE_ORDER) {
      const u = UPGRADES[id];
      const lvl = levels[id] || 0;
      const maxed = lvl >= u.max;
      const cost = Math.round(u.base * Math.pow(u.mult, lvl));
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.innerHTML = `<div><b>${u.name} ${'★'.repeat(lvl)}${'☆'.repeat(u.max - lvl)}</b><span>${u.desc}</span></div>`;
      const btn = document.createElement('button');
      btn.textContent = maxed ? 'MAKS' : `Beli · ${fmtInt(cost)}`;
      btn.disabled = maxed || credits < cost;
      btn.addEventListener('click', () => callbacks.onBuyUpgrade(id));
      row.appendChild(btn);
      wrap.appendChild(row);
    }
  }

  // ---- tutorial overlay ----
  click('btn-tutorial-done', () => callbacks.onTutorialDone());

  return {
    show,
    renderSettings,
    renderShop,
    setContinueVisible(v) {
      const b = document.getElementById('btn-continue');
      if (b) b.style.display = v ? 'block' : 'none';
    },
    setSettings(s) { settings = { ...DEFAULT_SETTINGS, ...s }; },
    getSettings() { return { ...settings }; },
    showGameOver(summary) {
      const el = document.getElementById('gameover-summary');
      if (el) el.innerHTML = summary;
      show('screen-gameover');
    },
    showWin(summary) {
      const el = document.getElementById('win-summary');
      if (el) el.innerHTML = summary;
      show('screen-win');
    },
    showRescue(credits) {
      const el = document.getElementById('rescue-box');
      if (el) el.style.display = 'block';
      const c = document.getElementById('rescue-cost');
      if (c) c.textContent = credits >= 100 ? '100 kredit' : 'GRATIS (darurat)';
    },
    hideRescue() {
      const el = document.getElementById('rescue-box');
      if (el) el.style.display = 'none';
    },
    showTutorial(showIt) {
      const el = document.getElementById('tutorial-box');
      if (el) el.style.display = showIt ? 'block' : 'none';
    },
    setShopOpen(open) { if (open) show('screen-shop'); },
  };
}
