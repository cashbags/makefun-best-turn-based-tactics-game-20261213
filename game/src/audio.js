// WebAudio synth: no assets, every sound is an oscillator with an envelope.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const t = ac.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, gain, lowpass) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const frames = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, frames, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start();
}

export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.05),
  move: () => { noise(0.12, 0.04, 900); tone(220, 0.1, 'sine', 0.03, 160); },
  swing: () => noise(0.14, 0.07, 2400),
  hit: () => { tone(140, 0.16, 'square', 0.06, 70); noise(0.1, 0.06, 1200); },
  miss: () => tone(880, 0.12, 'sine', 0.04, 520),
  shot: () => { noise(0.08, 0.05, 3600); tone(1180, 0.09, 'triangle', 0.03, 700); },
  blast: () => { noise(0.4, 0.12, 500); tone(90, 0.4, 'sine', 0.1, 45); },
  heal: () => { tone(523, 0.16, 'sine', 0.05); setTimeout(() => tone(784, 0.2, 'sine', 0.05), 90); },
  ward: () => tone(392, 0.22, 'triangle', 0.05, 587),
  fire: () => noise(0.5, 0.06, 700),
  bell: () => { tone(196, 0.9, 'sine', 0.09); tone(294, 0.7, 'sine', 0.04); tone(98, 1.1, 'sine', 0.07); },
  death: () => tone(330, 0.35, 'sawtooth', 0.04, 80),
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.06), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.06), i * 160)),
  turn: () => tone(440, 0.08, 'triangle', 0.04),
};
