// All sound is synthesised with WebAudio: no audio files, no network, nothing to load.
// Every call is guarded, so a browser that refuses audio never breaks the game.
export function makeAudio() {
  return {
    ctx: null,
    master: null,
    musicGain: null,
    muted: false,
    musicTimer: null,
    musicStep: 0,
    started: false,
  };
}

/** Create the context on the first user gesture; safe to call any number of times. */
export function ensureAudio(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
    return;
  }
  try {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return;
    audio.ctx = new Ctx();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = audio.muted ? 0 : 0.5;
    audio.master.connect(audio.ctx.destination);
    audio.musicGain = audio.ctx.createGain();
    audio.musicGain.gain.value = 0.16;
    audio.musicGain.connect(audio.master);
  } catch {
    audio.ctx = null;
  }
}

export function setMuted(audio, muted) {
  audio.muted = muted;
  if (audio.master && audio.ctx) audio.master.gain.setTargetAtTime(muted ? 0 : 0.5, audio.ctx.currentTime, 0.02);
}

function tone(audio, { type = 'square', from = 440, to = null, seconds = 0.1, volume = 0.2, delay = 0 }) {
  if (!audio.ctx || !audio.master) return;
  try {
    const t0 = audio.ctx.currentTime + delay;
    const osc = audio.ctx.createOscillator();
    const gain = audio.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    if (to !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  } catch { /* sound is decoration; never fail the frame */ }
}

function noise(audio, { seconds = 0.2, volume = 0.25, from = 1200, to = 200, delay = 0 }) {
  if (!audio.ctx || !audio.master) return;
  try {
    const t0 = audio.ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(audio.ctx.sampleRate * seconds));
    const buffer = audio.ctx.createBuffer(1, length, audio.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const src = audio.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = audio.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(from, t0);
    filter.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + seconds);
    const gain = audio.ctx.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(audio.master);
    src.start(t0);
  } catch { /* sound is decoration; never fail the frame */ }
}

export const sfx = {
  shoot(audio) { tone(audio, { type: 'square', from: 880, to: 320, seconds: 0.07, volume: 0.08 }); },
  explode(audio) { noise(audio, { seconds: 0.25, volume: 0.3, from: 1600, to: 120 }); },
  bigExplode(audio) { noise(audio, { seconds: 0.5, volume: 0.4, from: 2400, to: 80 }); tone(audio, { type: 'sawtooth', from: 160, to: 40, seconds: 0.4, volume: 0.2 }); },
  pickup(audio) { tone(audio, { type: 'sine', from: 660, to: 990, seconds: 0.09, volume: 0.16 }); tone(audio, { type: 'sine', from: 990, to: 1320, seconds: 0.1, volume: 0.14, delay: 0.07 }); },
  hurt(audio) { tone(audio, { type: 'sawtooth', from: 220, to: 55, seconds: 0.35, volume: 0.3 }); noise(audio, { seconds: 0.2, volume: 0.25, from: 900, to: 100 }); },
  nova(audio) { noise(audio, { seconds: 0.6, volume: 0.35, from: 3000, to: 100 }); tone(audio, { type: 'sine', from: 120, to: 720, seconds: 0.5, volume: 0.18 }); },
  waveHorn(audio) { tone(audio, { type: 'triangle', from: 392, seconds: 0.16, volume: 0.2 }); tone(audio, { type: 'triangle', from: 523, seconds: 0.24, volume: 0.2, delay: 0.16 }); },
  powerup(audio) { tone(audio, { type: 'triangle', from: 523, seconds: 0.1, volume: 0.18 }); tone(audio, { type: 'triangle', from: 659, seconds: 0.1, volume: 0.18, delay: 0.09 }); tone(audio, { type: 'triangle', from: 784, seconds: 0.16, volume: 0.18, delay: 0.18 }); },
  gameOver(audio) { [392, 311, 233, 175].forEach((f, i) => tone(audio, { type: 'triangle', from: f, seconds: 0.3, volume: 0.2, delay: i * 0.22 })); },
};

// A quiet eight-step bass pulse under the game, scheduled a bar ahead.
const BASSLINE = [55, 0, 55, 65.41, 55, 0, 49, 58.27];
const STEP_SECONDS = 60 / 112 / 2;

export function startMusic(audio) {
  if (!audio.ctx || audio.musicTimer !== null) return;
  audio.musicTimer = window.setInterval(() => {
    if (!audio.ctx || audio.muted) return;
    try {
      const freq = BASSLINE[audio.musicStep % BASSLINE.length];
      audio.musicStep += 1;
      if (freq === 0) return;
      const t0 = audio.ctx.currentTime + 0.05;
      const osc = audio.ctx.createOscillator();
      const gain = audio.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.5, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + STEP_SECONDS * 0.95);
      osc.connect(gain);
      gain.connect(audio.musicGain);
      osc.start(t0);
      osc.stop(t0 + STEP_SECONDS);
    } catch { /* music is decoration */ }
  }, STEP_SECONDS * 1000);
}

export function stopMusic(audio) {
  if (audio.musicTimer !== null) {
    window.clearInterval(audio.musicTimer);
    audio.musicTimer = null;
  }
}
