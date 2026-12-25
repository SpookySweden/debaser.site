/*
 * How far round the whole the one dark has come, on a whole that closes on itself. Distances are angles from the centre: 0 there, pi at the point farthest off. `edgeAt(t)`, t in minutes after 36:00, with T 26.1 and cap 0.6.
 * What lies within x: (x - sin x cos x) / pi. The pull of the centre's extra weight: (1 - within(x)) / sin(x)^2: strong near by, nothing at the far point, where it draws alike from every side.
 * The dark reaches as far round as its share of everything, but its edge never runs faster than `cap` (a choice; no edge outruns light).
 */
'use strict';
const within = (x) => (x - Math.sin(x) * Math.cos(x)) / Math.PI, pull = (x) => (x > Math.PI - 1e-4 ? 0 : (1 - within(x)) / Math.max(1e-6, Math.sin(x) ** 2));
const FALLS = (() => { const n = 4000, out = new Float64Array(n + 1); let e = 0; for (let k = 0; k <= n; k += 1) { const want = (Math.PI * k) / n; while (e < Math.PI && e + Math.sin(e) < want) e += 0.0002; out[k] = (1 + Math.cos(Math.min(Math.PI, e))) / 2; } return out; })();
const fallOf = (tau) => { if (tau <= 0) return 1; if (tau >= 1) return 0; const x = tau * 4000, k = Math.floor(x); return FALLS[k] + (FALLS[k + 1] - FALLS[k]) * (x - k); };
/** `T`: minutes a place halfway round takes to fall all the way. */
module.exports = function law({ T, cap, m0 = 0.02 }) {
  const half = Math.sqrt(Math.PI / 2 / pull(Math.PI / 2)), time = (x) => (x > Math.PI - 1e-3 ? 1e9 : (T * Math.sqrt(x / Math.max(1e-9, pull(x)))) / half), place = (x, t) => x * fallOf(t / time(x)), share = (x) => m0 + (1 - m0) * within(x);
  const dt = 0.01, N = 1600, edge = new Float64Array(N + 1), shell = new Float64Array(N + 1); let x = 0.002, e = Math.PI * m0 * 0.5;
  for (let i = 0; i <= N; i += 1) { const t = i * dt; e = Math.min(Math.PI * share(x), i === 0 ? e : e + cap * dt); while (x < Math.PI && place(x, t) <= e) { x += 0.001; } e = Math.min(Math.max(e, 0), Math.PI * share(Math.min(Math.PI, x))); edge[i] = e; shell[i] = Math.min(Math.PI, x); }
  const read = (a, t) => { const u = Math.max(0, Math.min(N, t / dt)), k = Math.min(N - 1, Math.floor(u)); return a[k] + (a[k + 1] - a[k]) * (u - k); }, when = (v) => { for (let i = 0; i <= N; i += 1) if (edge[i] >= v) return i * dt; return Infinity; };
  return { place, edgeAt: (t) => read(edge, t), shellAt: (t) => read(shell, t), when };
};
if (require.main === module) { const c = (t) => { const s = Math.round((36 + t) * 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }; for (const T of [14, 16, 18, 20, 24]) for (const cap of [0.6, 1.2, 1e9]) { const L = module.exports({ T, cap }); console.log('T', T, 'cap', cap, '| a tenth round', c(L.when(0.314)), 'a quarter', c(L.when(0.785)), 'flip', c(L.when(Math.PI / 2)), 'three quarters', c(L.when(2.356)), 'all', c(L.when(3.13))); } }
