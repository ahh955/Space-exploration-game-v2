// Nusantara Reach II — main.js
// Bootstrap: load saved settings, create the game, hand it the canvas.
// If WebGL or a module fails, show a clear message instead of a blank page.

import { makeGame } from './game.js';
import { DEFAULT_SETTINGS } from './config.js';

const SAVE_SETTINGS_KEY = 'nusantara-reach-2-save-v1-settings';

function loadSettings() {
  try {
    const raw = localStorage.getItem(SAVE_SETTINGS_KEY);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch { /* no storage */ }
  return { ...DEFAULT_SETTINGS };
}

function showFatal(msg) {
  const el = document.getElementById('fatal');
  if (el) {
    el.style.display = 'flex';
    el.textContent = msg;
  }
}

window.addEventListener('error', (e) => {
  if (e.message) showFatal(`Game gagal dimuat: ${e.message}`);
});

try {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) throw new Error('Canvas tidak ditemukan.');
  const test = canvas.getContext('webgl2') || canvas.getContext('webgl');
  if (!test) throw new Error('Peramban ini tidak mendukung WebGL. Coba Chrome desktop atau peramban HP yang lebih baru.');
  const game = makeGame(canvas);
  game.init(loadSettings());
} catch (err) {
  showFatal(`Game gagal dimuat: ${err && err.message ? err.message : err}`);
}
