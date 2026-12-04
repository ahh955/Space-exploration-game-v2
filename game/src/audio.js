// Nusantara Reach II — audio.js
// Procedural sound only (WebAudio, no files): engine hum that follows
// thrust, scan beeps, button clicks, discovery chimes, explosion noise
// and a calm generative music pad. Audio starts only after the first
// user gesture; everything is mutable through volumes.

export function makeAudio() {
  let ctx = null;
  let master = null, musicGain = null, sfxGain = null;
  let engineOsc = null, engineGain = null, engineFilter = null;
  let musicTimer = null;
  let started = false;
  let soundVolume = 0.8, musicVolume = 0.5;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 1;
      master.connect(ctx.destination);
      sfxGain = ctx.createGain();
      sfxGain.gain.value = soundVolume;
      sfxGain.connect(master);
      musicGain = ctx.createGain();
      musicGain.gain.value = musicVolume * 0.5;
      musicGain.connect(master);
      // Engine hum: two detuned saws through a low-pass filter.
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 48;
      const osc2 = ctx.createOscillator();
      osc2.type = 'sawtooth';
      osc2.frequency.value = 48.7;
      engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 220;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineOsc.connect(engineFilter);
      osc2.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(sfxGain);
      engineOsc.start();
      osc2.start();
      return true;
    } catch {
      return false;
    }
  }

  // Must be called from a user gesture (click/touch/key).
  function unlock() {
    if (!ensure()) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (!started) {
      started = true;
      startMusic();
    }
  }

  function beep(freq, dur, type = 'sine', vol = 0.25, when = 0) {
    if (!ctx || !started) return;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(sfxGain);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function noiseBurst(dur, vol = 0.3) {
    if (!ctx || !started) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 900;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f); f.connect(g); g.connect(sfxGain);
    src.start();
  }

  // Calm generative music: slow pentatonic pad notes.
  const SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25];
  function startMusic() {
    if (musicTimer) return;
    let step = 0;
    const playNote = () => {
      if (!ctx || !started) return;
      const freq = SCALE[step % SCALE.length] * (step % 7 === 3 ? 0.5 : 1);
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      o.type = 'triangle'; o.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.8);
      g.gain.exponentialRampToValueAtTime(0.001, t + 3.2);
      o.connect(g); g.connect(musicGain);
      o.start(t); o.stop(t + 3.4);
      step += Math.floor(Math.random() * 2) + 1;
    };
    playNote();
    musicTimer = window.setInterval(playNote, 2400);
  }

  return {
    unlock,
    setVolumes(sound, music) {
      soundVolume = sound; musicVolume = music;
      if (sfxGain) sfxGain.gain.value = sound;
      if (musicGain) musicGain.gain.value = music * 0.5;
    },
    setEngine(on, power) {
      if (!ctx || !started || !engineGain) return;
      const target = on ? 0.05 + power * 0.09 : 0;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.1);
      engineOsc.frequency.setTargetAtTime(48 + power * 55, ctx.currentTime, 0.1);
    },
    click() { beep(660, 0.07, 'square', 0.12); },
    scan() { beep(880, 0.12, 'sine', 0.2); beep(1320, 0.18, 'sine', 0.15, 0.12); },
    discover() { beep(523, 0.15, 'sine', 0.22); beep(659, 0.15, 'sine', 0.22, 0.12); beep(784, 0.3, 'sine', 0.22, 0.24); },
    mine() { beep(220, 0.08, 'square', 0.1); },
    buy() { beep(740, 0.1, 'sine', 0.2); beep(988, 0.2, 'sine', 0.2, 0.09); },
    error() { beep(160, 0.2, 'square', 0.15); },
    explosion() { noiseBurst(0.7, 0.4); beep(70, 0.5, 'sine', 0.3); },
    jump() { beep(440, 0.4, 'sine', 0.2); beep(880, 0.5, 'sine', 0.15, 0.2); },
  };
}
