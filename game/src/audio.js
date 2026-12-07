// Every sound in the game, synthesized with WebAudio: no audio files, no
// network. The context is created on the first user gesture (browsers demand
// it), the sea is a looping filtered-noise wash, and each effect is a small
// oscillator/noise recipe. Mute silences the master gain.
let ctx = null;
let master = null;
let seaNodes = null;
let muted = false;

function ensure() {
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = value ? 0 : 0.5;
}
export function isMuted() {
  return muted;
}

/** Short noise buffer, reused by every noise-based effect. */
function noiseBuffer(seconds) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function playNoise({ duration, filterType, from, to, gain, when = 0 }) {
  const t0 = ctx.currentTime + when;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(duration + 0.1);
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(from, t0);
  if (to !== undefined) filter.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + duration);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  source.connect(filter).connect(g).connect(master);
  source.start(t0);
  source.stop(t0 + duration + 0.05);
}

function playTone({ type, from, to, duration, gain, when = 0 }) {
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  if (to !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + duration);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + duration + 0.05);
}

/** The sea: a slow-breathing low wash that runs under the whole game. */
export function startSea() {
  if (!ensure() || seaNodes) return;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(4);
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const g = ctx.createGain();
  g.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.11;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain).connect(g.gain);
  source.connect(filter).connect(g).connect(master);
  source.start();
  lfo.start();
  seaNodes = { source, lfo };
}

function guard(fn) {
  return () => {
    if (!ensure()) return;
    fn();
  };
}

export const sfx = {
  click: guard(() => playTone({ type: 'sine', from: 660, to: 520, duration: 0.07, gain: 0.12 })),
  pickup: guard(() => {
    playTone({ type: 'sine', from: 880, duration: 0.09, gain: 0.14 });
    playTone({ type: 'sine', from: 1318, duration: 0.12, gain: 0.12, when: 0.07 });
  }),
  keyJingle: guard(() => {
    [1568, 2093, 1760, 2349].forEach((f, i) => playTone({ type: 'triangle', from: f, duration: 0.08, gain: 0.1, when: i * 0.05 }));
  }),
  doorCreak: guard(() => {
    playTone({ type: 'sawtooth', from: 110, to: 210, duration: 0.7, gain: 0.06 });
    playNoise({ duration: 0.7, filterType: 'bandpass', from: 500, to: 900, gain: 0.05 });
  }),
  oilPour: guard(() => playNoise({ duration: 0.9, filterType: 'bandpass', from: 1400, to: 500, gain: 0.12 })),
  windCrank: guard(() => {
    for (let i = 0; i < 9; i += 1) {
      playTone({ type: 'square', from: 300 + i * 40, duration: 0.05, gain: 0.07, when: i * 0.11 });
    }
    playTone({ type: 'sine', from: 180, to: 420, duration: 1.1, gain: 0.05 });
  }),
  flintSpark: guard(() => {
    playNoise({ duration: 0.12, filterType: 'highpass', from: 3000, gain: 0.18 });
    playTone({ type: 'sine', from: 2400, to: 900, duration: 0.1, gain: 0.08 });
  }),
  lampHum: guard(() => {
    playTone({ type: 'sine', from: 220, duration: 0.9, gain: 0.08 });
    playTone({ type: 'sine', from: 330, duration: 0.9, gain: 0.05, when: 0.05 });
  }),
  gull: guard(() => {
    playTone({ type: 'sine', from: 1500, to: 900, duration: 0.28, gain: 0.06 });
    playTone({ type: 'sine', from: 1700, to: 1000, duration: 0.22, gain: 0.05, when: 0.3 });
  }),
  wrong: guard(() => playTone({ type: 'sine', from: 220, to: 160, duration: 0.22, gain: 0.1 })),
  meow: guard(() => {
    playTone({ type: 'sine', from: 620, to: 880, duration: 0.22, gain: 0.09 });
    playTone({ type: 'sine', from: 880, to: 520, duration: 0.25, gain: 0.07, when: 0.2 });
  }),
  winChime: guard(() => {
    [523, 659, 784, 1047, 1319].forEach((f, i) => playTone({ type: 'sine', from: f, duration: 0.7, gain: 0.12, when: i * 0.13 }));
  }),
  foghorn: guard(() => {
    playTone({ type: 'sawtooth', from: 98, to: 92, duration: 1.8, gain: 0.16 });
    playTone({ type: 'sawtooth', from: 147, to: 140, duration: 1.8, gain: 0.08, when: 0.1 });
  }),
};

export function unlockAudio() {
  ensure();
  startSea();
}
