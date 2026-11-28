// WebAudio synth: no audio files, every sound is built in code.
// An engine hum that follows speed, a gobble for corn, a swish for the
// knife, an oven roar, a crunch for a crash, a victory jingle on escape
// and a sad trombone on caught.
let context = null;
let muted = false;
let engineNodes = null;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  if (muted) stopEngine();
  return muted;
}

function audio() {
  if (context === null) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    context = new AudioContext();
  }
  if (context.state === 'suspended') context.resume();
  return context;
}

function tone(freq, seconds, type, gain, when, slideTo) {
  if (muted) return;
  const ctx = audio();
  if (!ctx) return;
  const start = ctx.currentTime + (when || 0);
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  amp.gain.setValueAtTime(gain || 0.12, start);
  amp.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.02);
}

function noise(seconds, gain, when, lowpass) {
  if (muted) return;
  const ctx = audio();
  if (!ctx) return;
  const start = ctx.currentTime + (when || 0);
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass || 1200;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(gain || 0.1, start);
  amp.gain.exponentialRampToValueAtTime(0.001, start + seconds);
  source.connect(filter);
  filter.connect(amp);
  amp.connect(ctx.destination);
  source.start(start);
}

export const sfx = {
  gobble() {
    tone(520, 0.07, 'square', 0.09, 0, 380);
    tone(520, 0.07, 'square', 0.09, 0.09, 380);
    tone(660, 0.12, 'square', 0.09, 0.18, 420);
  },
  dash() { noise(0.3, 0.14, 0, 3000); tone(300, 0.3, 'triangle', 0.1, 0, 900); },
  feather() { tone(880, 0.1, 'sine', 0.1, 0, 1320); tone(1320, 0.16, 'sine', 0.08, 0.1); },
  pie() { [523, 659, 784].forEach((f, i) => tone(f, 0.14, 'triangle', 0.1, i * 0.09)); },
  crash() { noise(0.25, 0.2, 0, 600); tone(140, 0.25, 'sawtooth', 0.12, 0, 60); },
  swish() { noise(0.22, 0.12, 0, 2600); },
  oven() { noise(0.7, 0.16, 0, 700); tone(90, 0.7, 'sawtooth', 0.08, 0, 55); },
  overtake() { tone(660, 0.12, 'square', 0.08, 0, 990); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, i * 0.11)); },
  lose() { [392, 370, 349, 311].forEach((f, i) => tone(f, 0.4, 'sawtooth', 0.09, i * 0.28)); },
  click() { tone(700, 0.06, 'sine', 0.08); },
  countdown(final) { tone(final ? 880 : 440, final ? 0.4 : 0.18, 'square', 0.12); },
};

export function startEngine() {
  if (muted) return;
  const ctx = audio();
  if (!ctx || engineNodes !== null) return;
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.value = 70;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 320;
  const amp = ctx.createGain();
  amp.gain.value = 0.03;
  osc.connect(filter);
  filter.connect(amp);
  amp.connect(ctx.destination);
  osc.start();
  engineNodes = { osc, amp };
}

export function setEngine(speedFrac) {
  if (engineNodes === null) return;
  engineNodes.osc.frequency.value = 70 + speedFrac * 160;
  engineNodes.amp.gain.value = 0.02 + speedFrac * 0.04;
}

export function stopEngine() {
  if (engineNodes !== null) {
    try { engineNodes.osc.stop(); } catch (error) { /* already stopped */ }
    engineNodes = null;
  }
}
