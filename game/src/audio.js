// Tiny WebAudio synth: bell tolls, splashes and strikes, generated live.
// Nothing plays until the first user gesture creates the context.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx && typeof window !== 'undefined' && window.AudioContext) {
    ctx = new window.AudioContext();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, gain, slideTo) {
  if (!ctx || muted) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
  amp.gain.setValueAtTime(gain, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + dur);
}

function noiseBurst(dur, gain, lowpass) {
  if (!ctx || muted) return;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = ctx.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start();
}

export function playBell() {
  ensureAudio();
  tone(392, 1.4, 'sine', 0.16);
  tone(587, 1.0, 'sine', 0.08);
  tone(1175, 0.6, 'sine', 0.04);
}

export function playStrike() {
  ensureAudio();
  noiseBurst(0.12, 0.18, 2400);
  tone(160, 0.14, 'triangle', 0.12, 70);
}

export function playSplash() {
  ensureAudio();
  noiseBurst(0.35, 0.12, 700);
}

export function playHeal() {
  ensureAudio();
  tone(523, 0.35, 'sine', 0.07);
  setTimeout(() => tone(784, 0.45, 'sine', 0.07), 110);
}

export function playSelect() {
  ensureAudio();
  tone(880, 0.07, 'sine', 0.045);
}

export function playMiss() {
  ensureAudio();
  tone(300, 0.18, 'sawtooth', 0.035, 180);
}
