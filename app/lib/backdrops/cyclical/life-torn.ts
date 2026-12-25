import { dye, type Palette } from '../engine';

/**
 * THE LIFE OF THE SHAPE: ONE OLD GALAXY MEETS THE DARK, by its own stars. Every mark is one of them, falling by itself in the pull of its own galaxy (which grows weaker as it loses them) and the dark's tide. It draws the near side harder
 * than the far one: the galaxy grows long, a bridge runs in, a tail stays behind; gold where it is pressed, then red, then gone; its heart goes last. Nothing is laid over it, and nothing marks where the dark begins.
 * Places are in the galaxy's own size, the dark along +x. (The law and its numbers: docs/lanes/life-of-the-shape/start/torn-by-the-dark.cjs.txt.)
 */
export const TORN = { stars: 60_000, core: 0.18, tilt: 0.95, spin: 0.5, step: 0.01, /** All of it, in its own time. */ long: 11.6 };
export type Torn = { t: number; x: Float64Array; y: Float64Array; z: Float64Array; u: Float64Array; v: Float64Array; k: Float64Array; ink: Float32Array };
const clamp = (v: number): number => Math.max(0, Math.min(1, v));
const tide = (t: number): number => 0.02 * Math.exp(0.62 * t);
const edgeOf = (t: number): number => 9.5 - 0.055 * Math.max(0, t - 2) ** 2.35;
const held = (t: number): number => 1 / (1 + (tide(t) / 7) ** 1.5);
export function newTorn(random: () => number, n = TORN.stars): Torn {
  const list = (): Float64Array => new Float64Array(n);
  const s: Torn = { t: 0, x: list(), y: list(), z: list(), u: list(), v: list(), k: list(), ink: new Float32Array(n) };
  const bell = (): number => Math.sqrt(-2 * Math.log(Math.max(1e-9, random()))) * Math.cos(2 * Math.PI * random());
  const [ct, st, cs, ss] = [Math.cos(TORN.tilt), Math.sin(TORN.tilt), Math.cos(TORN.spin), Math.sin(TORN.spin)];
  for (let i = 0; i < n; i += 1) {
    // Old: a round body, a thin disc still in it, no arms.
    const disc = random() < 0.5;
    let r = disc ? -0.34 * Math.log(Math.max(1e-4, random() * random())) : 0.3 * random() ** 1.6 * 3;
    if (r > 1.1 + 1.1 * random()) r *= 0.3 + 0.5 * random();
    const f = 2 * Math.PI * random();
    const c = disc ? 0.05 * bell() : 2 * random() - 1;
    const across = disc ? 1 : Math.sqrt(1 - c * c);
    const speed = r / Math.sqrt(r * r + TORN.core * TORN.core);
    const [X, Y, Z] = [r * across * Math.cos(f), r * across * Math.sin(f), disc ? c : r * c * 0.75];
    let [U, V, K] = [-speed * Math.sin(f), speed * Math.cos(f), 0];
    if (!disc) [U, V, K] = [0.62 * speed * bell(), 0.62 * speed * bell(), 0.5 * speed * bell()];
    const [a, b, d, e] = [Y * ct - Z * st, Y * st + Z * ct, V * ct - K * st, V * st + K * ct];
    s.x[i] = X * cs - a * ss;
    s.y[i] = X * ss + a * cs;
    s.z[i] = b;
    s.u[i] = U * cs - d * ss;
    s.v[i] = U * ss + d * cs;
    s.k[i] = e;
    s.ink[i] = random();
  }
  return s;
}
/** On to its own time `t`, in even steps. */
export function tornTo(s: Torn, t: number): void {
  const { x, y, z, u, v, k } = s;
  const dt = TORN.step;
  const core = TORN.core * TORN.core;
  while (s.t + dt / 2 < t) {
    const [T, g, edge] = [tide(s.t), held(s.t), edgeOf(s.t)];
    for (let i = 0; i < x.length; i += 1) {
      if (x[i] > edge) continue;
      const q = g / (x[i] * x[i] + y[i] * y[i] + z[i] * z[i] * 1.2 + core);
      u[i] += dt * (T - q) * x[i];
      v[i] += dt * (-0.5 * T - q) * y[i];
      k[i] += dt * (-0.5 * T - q) * z[i];
      x[i] += dt * u[i];
      y[i] += dt * v[i];
      z[i] += dt * k[i];
    }
    s.t += dt;
  }
}
type Ink = readonly [number, number, number];
const mixed = (a: Ink, b: Ink, t: number): Ink => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
let many = new Float32Array(0);
let near = new Float32Array(0);
let who = new Int32Array(0);
/** Over the picture: its middle at (`cx`, `cy`), `per` cells to its size, the dark in the direction (`c`, `s`). A star is one cell; a cell more than one stands in is lighter. */
export function drawTorn(pixels: Uint32Array, w: number, h: number, st: Torn, cx: number, cy: number, per: number, [c, s]: readonly [number, number], palette: Palette, ground: number): void {
  if (many.length !== w * h) [many, near, who] = [new Float32Array(w * h), new Float32Array(w * h), new Int32Array(w * h)];
  many.fill(0);
  near.fill(9);
  who.fill(-1);
  const { x, y, ink, t } = st;
  const edge = edgeOf(t);
  for (let i = 0; i < x.length; i += 1) {
    const gap = edge - x[i];
    if (gap <= 0) continue;
    const U = Math.floor(cx + (x[i] * c - y[i] * s) * per);
    const V = Math.floor(cy + (x[i] * s + y[i] * c) * per);
    if (U < 0 || V < 0 || U >= w || V >= h) continue;
    const q = V * w + U;
    many[q] += 1;
    if (gap < near[q]) near[q] = gap;
    if (who[q] < 0 || ink[i] > ink[who[q]]) who[q] = i;
  }
  const of = (name: Parameters<typeof dye>[1]): Ink => {
    const v = dye(palette, name);
    return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255];
  };
  const inks = (['coral', 'vellum', 'coral', 'daffodil', 'tangerine', 'tangerine'] as const).map(of);
  const [gold, pale, red, deep] = [of('daffodil'), of('vellum'), of('light-red'), of('deep-red')];
  const back: Ink = [ground & 255, (ground >>> 8) & 255, (ground >>> 16) & 255];
  const pressed = clamp((tide(t) - 0.6) / 3);
  for (let q = 0; q < many.length; q += 1) {
    if (many[q] === 0) continue;
    const gap = near[q];
    const full = clamp(Math.log2(1 + (many[q] * TORN.stars) / x.length) / 8.5);
    let own = mixed(inks[Math.min(5, Math.floor(ink[who[q]] * 6))], pale, 0.8 * clamp((full - 0.55) / 0.45));
    own = mixed(own, gold, 0.55 * pressed * (1 - clamp((full - 0.6) / 0.4)));
    own = mixed(own, red, clamp((2.6 - gap) / 1.7));
    own = mixed(own, deep, clamp((1.1 - gap) / 0.8));
    const light = clamp(0.3 + 0.8 * full) * clamp(0.12 + gap / 0.7);
    const v = mixed(back, own, Math.round(light * 8) / 8);
    pixels[q] = ((255 << 24) | (Math.round(v[2]) << 16) | (Math.round(v[1]) << 8) | Math.round(v[0])) >>> 0;
  }
}
