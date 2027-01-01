/**
 * What a notch feels like (docs/disc.md): a tick of the phone's own vibration where it has one, and a short dry click
 * made in the browser (no sound file). Off in one press, kept in this browser. Nothing sounds before the first touch: a
 * browser only lets a page make a sound after one.
 */
const KEY = 'debaser.disc.clicks.v1';

let on: boolean | null = null;
const hearing = new Set<() => void>();

export function clicksOn(): boolean {
  if (on !== null) return on;
  try {
    on = window.localStorage.getItem(KEY) !== 'off';
  } catch {
    on = true;
  }
  return on;
}

export function setClicks(next: boolean) {
  on = next;
  try {
    window.localStorage.setItem(KEY, next ? 'on' : 'off');
  } catch {
    // Kept for this visit only.
  }
  hearing.forEach((tell) => tell());
}

export function subscribeToClicks(tell: () => void): () => void {
  hearing.add(tell);
  return () => hearing.delete(tell);
}

let sound: AudioContext | null = null;
let noise: AudioBuffer | null = null;

/** On a touch: the browser lets sound start from here on. */
export function wakeFeel() {
  if (!clicksOn()) return;
  try {
    if (sound === null) {
      sound = new AudioContext({ latencyHint: 'interactive' });
      const length = Math.floor(sound.sampleRate * 0.03);
      noise = sound.createBuffer(1, length, sound.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sound.sampleRate * 0.0035));
    }
    if (sound.state === 'suspended') void sound.resume();
  } catch {
    sound = null;
  }
}

/** One click: `pitch` is the band of noise let through, `loud` 0 to 1. */
function click(pitch: number, loud: number) {
  if (sound === null || noise === null || sound.state !== 'running') return;
  const source = sound.createBufferSource();
  const band = sound.createBiquadFilter();
  const level = sound.createGain();
  source.buffer = noise;
  band.type = 'bandpass';
  band.frequency.value = pitch;
  band.Q.value = 1.1;
  level.gain.value = loud;
  source.connect(band).connect(level).connect(sound.destination);
  source.start();
}

let last = 0;

/** A buzz alone, for a hand that turns round while it scratches. */
export function buzz(ms: number) {
  if (!clicksOn()) return;
  try {
    navigator.vibrate?.(ms);
  } catch {
    // A browser that refuses simply does not buzz.
  }
}

/** `quiet`: felt but not heard, while the hand scratches. */
export function feelNotch(kind: 'tick' | 'land', speed: number, quiet = false) {
  if (!clicksOn()) return;
  const now = performance.now();
  // A fast spin is a purr, not a hundred clicks at once.
  if (now - last < 24) return;
  last = now;
  const hard = Math.min(1, Math.abs(speed) / 12);
  if (quiet) {
    buzz(kind === 'tick' ? 6 : 12);
    return;
  }
  if (kind === 'tick') click(2600 + 1400 * hard, 0.1 + 0.08 * hard);
  else click(900, 0.22);
  try {
    navigator.vibrate?.(kind === 'tick' ? 6 : 12);
  } catch {
    // A browser that refuses simply does not buzz.
  }
}
