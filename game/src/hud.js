// Nusantara Reach II — hud.js
// The in-flight interface: fuel/hull/boost bars, speed, credits, cargo,
// objective line, discovery log, radar minimap (canvas) and target info.
// All DOM updates happen here; game.js only passes a snapshot per frame.

import { fmtInt, fmtTime, fmtDist, clamp } from './util.js';

export function makeHud() {
  const el = (id) => document.getElementById(id);
  const radar = el('radar');
  const radarCtx = radar ? radar.getContext('2d') : null;
  const logEl = el('log');
  const logEntries = [];

  function setBar(id, frac) {
    const bar = el(id);
    if (bar) bar.style.width = `${Math.round(clamp(frac, 0, 1) * 100)}%`;
  }
  function setText(id, txt) {
    const n = el(id);
    if (n && n.textContent !== txt) n.textContent = txt;
  }

  return {
    // Snapshot: {fuel, fuelMax, hull, hullMax, boost, speed, credits,
    // cargo, cargoMax, systemName, systemIndex, objective, targetName,
    // targetDist, relics, relicsTotal, time, scanTarget, scanProgress,
    // shipName, difficultyLabel, mineTarget}
    update(s) {
      setBar('fuel-bar', s.fuel / s.fuelMax);
      setBar('hull-bar', s.hull / s.hullMax);
      setBar('boost-bar', s.boost / 100);
      setText('fuel-text', `${Math.ceil(s.fuel)} / ${Math.ceil(s.fuelMax)}`);
      setText('hull-text', `${Math.ceil(s.hull)} / ${Math.ceil(s.hullMax)}`);
      setText('speed-text', `${Math.round(s.speed)} u/s`);
      setText('credits-text', fmtInt(s.credits));
      setText('cargo-text', `${Math.floor(s.cargo)} / ${Math.floor(s.cargoMax)}`);
      setText('system-text', `${s.systemName} · Sistem ${s.systemIndex + 1}`);
      setText('objective-text', s.objective);
      setText('relic-text', `Relik ${s.relics}/${s.relicsTotal}`);
      setText('time-text', fmtTime(s.time));
      setText('ship-text', `${s.shipName} · ${s.difficultyLabel}`);
      if (s.targetName) {
        setText('target-text', `${s.targetName} · ${fmtDist(s.targetDist)}`);
        el('target-box').style.display = 'block';
      } else {
        el('target-box').style.display = 'none';
      }
      if (s.scanTarget) {
        setText('scan-text', `Memindai ${s.scanTarget}… ${Math.round(s.scanProgress * 100)}%`);
        el('scan-box').style.display = 'block';
      } else {
        el('scan-box').style.display = 'none';
      }
      // Low fuel / hull warnings.
      el('fuel-box').classList.toggle('warn', s.fuel < s.fuelMax * 0.25);
      el('hull-box').classList.toggle('warn', s.hull < s.hullMax * 0.3);
    },

    // Radar: ship at centre, planets (dots), station (square), gate
    // (diamond), events (triangle), target (ring). range = world units
    // shown across the radar.
    drawRadar(sys, shipPos, targetId) {
      if (!radarCtx) return;
      const W = radar.width, H = radar.height, cx = W / 2, cy = H / 2;
      const range = 320;
      radarCtx.clearRect(0, 0, W, H);
      radarCtx.fillStyle = 'rgba(6, 18, 30, 0.72)';
      radarCtx.fillRect(0, 0, W, H);
      radarCtx.strokeStyle = 'rgba(90, 200, 255, 0.35)';
      radarCtx.beginPath(); radarCtx.arc(cx, cy, W / 2 - 2, 0, Math.PI * 2); radarCtx.stroke();
      const toRadar = (p) => ({
        x: cx + (p.x - shipPos.x) / range * (W / 2),
        y: cy + (p.z - shipPos.z) / range * (H / 2),
      });
      const dot = (p, color, r) => {
        const q = toRadar(p);
        if (q.x < 0 || q.x > W || q.y < 0 || q.y > H) return;
        radarCtx.fillStyle = color;
        radarCtx.beginPath(); radarCtx.arc(q.x, q.y, r, 0, Math.PI * 2); radarCtx.fill();
      };
      // Star at centre of system.
      dot({ x: 0, z: 0 }, '#ffd27a', 4);
      for (const p of sys.planets) {
        dot(p.pos, p.scanned ? '#7dff9a' : '#e8e8e8', p.id === sys.relic.planetId ? 4 : 3);
        if (p.id === targetId) {
          const q = toRadar(p.pos);
          radarCtx.strokeStyle = '#ffd27a';
          radarCtx.beginPath(); radarCtx.arc(q.x, q.y, 7, 0, Math.PI * 2); radarCtx.stroke();
        }
      }
      if (sys.station) dot(sys.station.pos, '#35d0ff', 3);
      if (sys.gate) {
        const q = toRadar(sys.gate.pos);
        radarCtx.strokeStyle = '#c07cff';
        radarCtx.strokeRect(q.x - 4, q.y - 4, 8, 8);
      }
      for (const ev of sys.events) if (!ev.visited) dot(ev.pos, '#ffb020', 3);
      // Ship: centre triangle.
      radarCtx.fillStyle = '#ffffff';
      radarCtx.beginPath();
      radarCtx.moveTo(cx, cy - 5); radarCtx.lineTo(cx - 4, cy + 4); radarCtx.lineTo(cx + 4, cy + 4);
      radarCtx.closePath(); radarCtx.fill();
    },

    log(text, kind = 'info') {
      logEntries.push({ text, kind, t: Date.now() });
      if (logEntries.length > 40) logEntries.shift();
      if (!logEl) return;
      const div = document.createElement('div');
      div.className = `log-line log-${kind}`;
      div.textContent = text;
      logEl.prepend(div);
      while (logEl.children.length > 8) logEl.removeChild(logEl.lastChild);
    },
    getLog() { return logEntries.map((e) => e.text); },
  };
}
