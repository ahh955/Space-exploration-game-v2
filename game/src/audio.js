// audio.js — procedural WebAudio sound for Nusantara Reach III.
// No audio files: every beep, sweep and rumble is synthesised in code.

function playThrustSound(audio) { startEngineHum(audio); }

function startEngineHum(audio) {
  if (!audio.ctx || audio.muted || audio.hum) return;
  const osc = audio.ctx.createOscillator();
  const gain = audio.ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.value = 55;
  gain.gain.value = 0.0;
  osc.connect(gain); gain.connect(audio.ctx.destination);
  osc.start();
  audio.hum = { osc: osc, gain: gain };
}

function stopEngineHum(audio) {
  if (!audio.hum) return;
  try { audio.hum.gain.gain.value = 0; audio.hum.osc.stop(); } catch (e) { /* already stopped */ }
  audio.hum = null;
}

function setEngineHum(audio, level) {
  if (audio.hum && !audio.muted) audio.hum.gain.gain.value = 0.05 * level;
}

function playScanSound(audio) { playToneSweep(audio, 440, 880, 0.5, 'sine', 0.12); }

function playMineSound(audio) { playToneSweep(audio, 180, 90, 0.25, 'square', 0.1); }

function playRelicSound(audio) {
  playToneSweep(audio, 523, 523, 0.16, 'sine', 0.14);
  setTimeout(function () { playToneSweep(audio, 659, 659, 0.16, 'sine', 0.14); }, 140);
  setTimeout(function () { playToneSweep(audio, 784, 784, 0.3, 'sine', 0.16); }, 280);
}

function playJumpSound(audio) { playToneSweep(audio, 220, 1400, 0.9, 'sawtooth', 0.1); }

function playCoinSound(audio) { playToneSweep(audio, 880, 1320, 0.18, 'triangle', 0.12); }

function playWinFanfare(audio) {
  const notes = [523, 659, 784, 1047];
  for (let i = 0; i < notes.length; i++) {
    (function (n, delay) {
      setTimeout(function () { playToneSweep(audio, n, n, 0.35, 'triangle', 0.16); }, delay);
    })(notes[i], i * 170);
  }
}

function playAlarmSound(audio) { playToneSweep(audio, 320, 180, 0.4, 'square', 0.12); }

function playToneSweep(audio, fromHz, toHz, seconds, type, volume) {
  if (!audio.ctx || audio.muted) return;
  try {
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(fromHz, audio.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, toHz), audio.ctx.currentTime + seconds);
    gain.gain.setValueAtTime(volume || 0.1, audio.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.ctx.currentTime + seconds);
    osc.connect(gain); gain.connect(audio.ctx.destination);
    osc.start();
    osc.stop(audio.ctx.currentTime + seconds + 0.05);
  } catch (e) { /* audio unavailable */ }
}

function initAudioContext(audio) {
  if (audio.ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    audio.ctx = new AC();
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
  } catch (e) { audio.ctx = null; }
}
