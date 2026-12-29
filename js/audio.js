// Lightweight Web Audio — rotor hum, wind, success/fail
let ctx = null;
let rotorOsc = null, rotorGain = null;
let windOsc = null, windGain = null;
let started = false;

function ensure() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function startAudio() {
  if (started) return;
  const c = ensure();

  // Rotor
  rotorOsc = c.createOscillator();
  rotorOsc.type = 'sawtooth';
  rotorOsc.frequency.value = 55;
  const rotorFilter = c.createBiquadFilter();
  rotorFilter.type = 'lowpass';
  rotorFilter.frequency.value = 180;
  rotorGain = c.createGain();
  rotorGain.gain.value = 0;
  rotorOsc.connect(rotorFilter);
  rotorFilter.connect(rotorGain);
  rotorGain.connect(c.destination);
  rotorOsc.start();

  // Wind
  windOsc = c.createOscillator();
  windOsc.type = 'triangle';
  windOsc.frequency.value = 90;
  const windFilter = c.createBiquadFilter();
  windFilter.type = 'bandpass';
  windFilter.frequency.value = 400;
  windFilter.Q.value = 0.6;
  windGain = c.createGain();
  windGain.gain.value = 0;
  windOsc.connect(windFilter);
  windFilter.connect(windGain);
  windGain.connect(c.destination);
  windOsc.start();

  started = true;
}

export function updateAudio(rotorRpm, speed, collective) {
  if (!started || !rotorGain) return;
  const t = ctx.currentTime;
  const rotorVol = Math.min(0.12, rotorRpm * collective * 0.14);
  rotorGain.gain.setTargetAtTime(rotorVol, t, 0.08);
  rotorOsc.frequency.setTargetAtTime(48 + rotorRpm * 40 + collective * 15, t, 0.1);

  const windVol = Math.min(0.06, speed * 0.004);
  windGain.gain.setTargetAtTime(windVol, t, 0.15);
}

function beep(freq, dur, vol = 0.15, type = 'sine') {
  const c = ensure();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.value = vol;
  o.connect(g);
  g.connect(c.destination);
  o.start();
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.stop(c.currentTime + dur + 0.02);
}

export function playSuccess() {
  beep(523, 0.12, 0.12);
  setTimeout(() => beep(659, 0.12, 0.12), 100);
  setTimeout(() => beep(784, 0.25, 0.14), 200);
}

export function playFail() {
  beep(200, 0.35, 0.14, 'square');
  setTimeout(() => beep(140, 0.4, 0.12, 'square'), 180);
}

export function playPickup() {
  beep(440, 0.1, 0.1);
  setTimeout(() => beep(660, 0.15, 0.12), 90);
}
