/*
 * One old galaxy meets the dark, by its own stars: every mark is one of them, falling. In marks as on the map: one cell a star, a cell more than one stands in is lighter, nothing is blurred.
 *   node Temp/WHOLE/torn-by-the-dark.cjs <out folder> [--stars 60000] [--w 384] [--by 4]
 * The dark is far greater than the galaxy: a straight edge from one side (right). It draws the near side harder than the far one, so the galaxy grows long, then a bridge runs in and a tail is left behind.
 * Stars go round in the pull of their own galaxy, which grows weaker as it loses them; the dark's pull is the usual tide of a far great mass.
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { random, png } = require('../THE-VIEW/load.cjs'), P = require('./paint.cjs'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i === -1 ? or : process.argv[i + 1]; };
const out = process.argv[2], n = Number(opt('stars', 60000)), w = Number(opt('w', 384)), h = Math.round((w * 9) / 16), rnd = random(12), hex = P.hex, ground = P.GROUNDS.signal, mixed = (a, b, t) => a.map((v, q) => v + (b[q] - v) * t), clamp = (v) => Math.max(0, Math.min(1, v)), gauss = () => Math.sqrt(-2 * Math.log(Math.max(1e-9, rnd()))) * Math.cos(2 * Math.PI * rnd());
fs.mkdirSync(out, { recursive: true });
const x = new Float64Array(n), y = new Float64Array(n), z = new Float64Array(n), u = new Float64Array(n), v = new Float64Array(n), k = new Float64Array(n), ink = new Float32Array(n), CORE = 0.18, tilt = 0.95, spin = 0.5;
for (let i = 0; i < n; i += 1) {
  // Old: a round body, a thin disc still in it, no arms.
  const disc = rnd() < 0.5; let r = disc ? -0.34 * Math.log(Math.max(1e-4, rnd() * rnd())) : 0.3 * (rnd() ** 1.6) * 3; if (r > 1.1 + 1.1 * rnd()) r *= 0.3 + 0.5 * rnd(); const f = 2 * Math.PI * rnd(), c = disc ? 0.05 * gauss() : 2 * rnd() - 1, s = disc ? 1 : Math.sqrt(1 - c * c), speed = r / Math.sqrt(r * r + CORE * CORE);
  let X = r * s * Math.cos(f), Y = r * s * Math.sin(f), Z = disc ? c : r * c * 0.75, U = -speed * Math.sin(f), V = speed * Math.cos(f), K = 0; if (!disc) { U = 0.62 * speed * gauss(); V = 0.62 * speed * gauss(); K = 0.5 * speed * gauss(); }
  const ct = Math.cos(tilt), st = Math.sin(tilt), a = Y * ct - Z * st, b = Y * st + Z * ct, d = V * ct - K * st, e = V * st + K * ct, cs = Math.cos(spin), ss = Math.sin(spin); x[i] = X * cs - a * ss; y[i] = X * ss + a * cs; z[i] = b; u[i] = U * cs - d * ss; v[i] = U * ss + d * cs; k[i] = e; ink[i] = rnd();
}
const dt = 0.01, tide = (t) => 0.02 * Math.exp(0.62 * t), edgeAt = (t) => 9.5 - 0.055 * Math.max(0, t - 2) ** 2.35, held = (t) => 1 / (1 + (tide(t) / 7) ** 1.5);
const INKS = ['coral', 'vellum', 'coral', 'daffodil', 'tangerine', 'tangerine'].map(hex), GOLD = hex('daffodil'), PALE = hex('vellum'), RED = hex('light-red'), DEEP = hex('deep-red');
function draw(t, name) {
  const px = new Uint32Array(w * h), many = new Float32Array(w * h), near = new Float32Array(w * h).fill(9), who = new Int32Array(w * h).fill(-1), s = w / 11, edge = edgeAt(t); let left = 0;
  for (let i = 0; i < n; i += 1) { const gap = edge - x[i]; if (gap <= 0) continue; left += 1; const U = Math.floor(w * 0.42 + x[i] * s), V = Math.floor(h / 2 + y[i] * s); if (U < 0 || V < 0 || U >= w || V >= h) continue; const q = V * w + U; many[q] += 1; near[q] = Math.min(near[q], gap); if (who[q] < 0 || ink[i] > ink[who[q]]) who[q] = i; }
  for (let q = 0; q < px.length; q += 1) { let c = ground; if (many[q] > 0) { const i = who[q], gap = near[q], m = many[q], full = clamp(Math.log2(1 + m * (60000 / n)) / 8.5), pressed = clamp((tide(t) - 0.6) / 3); let own = mixed(INKS[Math.floor(ink[i] * 6)], PALE, 0.8 * clamp((full - 0.55) / 0.45)); own = mixed(own, GOLD, 0.55 * pressed * (1 - clamp((full - 0.6) / 0.4))); own = mixed(own, RED, clamp((2.6 - gap) / 1.7)); own = mixed(own, DEEP, clamp((1.1 - gap) / 0.8)); const light = clamp(0.3 + 0.8 * full) * clamp(0.12 + gap / 0.7); c = mixed(ground, own, Math.round(light * 8) / 8); } px[q] = ((255 << 24) | (Math.round(c[2]) << 16) | (Math.round(c[1]) << 8) | Math.round(c[0])) >>> 0; }
  png(path.join(out, `${name}.png`), px, w, h, Number(opt('by', 4))); console.log(`${name}: t ${t.toFixed(1)}, tide ${tide(t).toFixed(2)}, the edge ${edge.toFixed(1)} off, ${((100 * left) / n).toFixed(0)} in 100 of its stars left`);
}
const shots = opt('at', '0,5.5,7.2,8.4,9.6,10.8').split(',').map(Number); let next = 0;
for (let step = 0; next < shots.length; step += 1) { const t = step * dt; if (t + 1e-9 >= shots[next]) { draw(t, `torn-${next + 1}`); next += 1; } const T = tide(t), g = held(t), edge = edgeAt(t); for (let i = 0; i < n; i += 1) { if (x[i] > edge) continue; const q = g / (x[i] * x[i] + y[i] * y[i] + z[i] * z[i] * 1.2 + CORE * CORE); u[i] += dt * (T * x[i] - q * x[i]); v[i] += dt * (-0.5 * T * y[i] - q * y[i]); k[i] += dt * (-0.5 * T * z[i] - q * z[i]); x[i] += dt * u[i]; y[i] += dt * v[i]; z[i] += dt * k[i]; } }
