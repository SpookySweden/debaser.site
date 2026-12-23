// What a piece costs to grow: node Temp/living-ground/time.cjs (on the laptop, alone: heavy-step sends a speed step there by itself). About 20 seconds.
// A piece as the design has it: 128 samples a side and 32 more all round, begun from its parent's land.
const G = require('./grid.cjs');
const C = require('./causes.cjs');
const L = require('./life.cjs');
const { fbm, blur, clamp } = G;
const M = 192;
const map = (f) => { const out = new Float32Array(M * M); for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) out[y * M + x] = f(x, y, y * M + x); return out; };
const land = () => { const h = map((x, y) => 0.25 + 0.12 * fbm(x / 60, y / 60, 3, 4)); C.rain(h, M, { rounds: 25, lift: 0.01, cut: 0.4, least: 200, lean: 0.012, creep: 0.3 }); return h; };
const base = land();
const run = (name, f, n = 12) => { for (let k = 0; k < 3; k += 1) f(); const t = []; for (let k = 0; k < n; k += 1) { const a = process.hrtime.bigint(); f(); t.push(Number(process.hrtime.bigint() - a) / 1e6); } t.sort((a, b) => a - b); console.log(`${name}: ${t[n >> 1].toFixed(0)} ms (least ${t[0].toFixed(0)}, most ${t[n - 1].toFixed(0)})`); };
const f0 = G.flow(base, M);
const slope = map((x, y, i) => Math.hypot(base[y * M + Math.min(M - 1, x + 1)] - base[y * M + Math.max(0, x - 1)], base[Math.min(M - 1, y + 1) * M + x] - base[Math.max(0, y - 1) * M + x]) / 2);
const up = C.overWater(f0, base, M, 300);
run('where water goes, once', () => G.flow(base, M));
run('rain, 6 rounds', () => C.rain(Float32Array.from(base), M, { rounds: 6, lift: 0.01, cut: 0.4, least: 200, lean: 0.012, creep: 0.3 }));
run('ice', () => C.ice(Float32Array.from(base), M, { line: 0.4, feed: 0.35, melt: 1.1, wide: 1.35, deep: 0.013 }));
run('who lives where, 3 rounds', () => L.settle(M, { heat: map(() => 12), rain: map((x) => x / M), up, slope, h: base, rounds: 3 }), 8);
run('thirst, 30 rounds', () => C.thirst(M, { wet: map(() => 0.5), sx: map(() => 0.3), sy: map(() => 0), near: 4, far: 11, rounds: 30 }), 8);
run('crumbs away', () => G.tidy(Uint8Array.from(base, (v) => (v > 0.3 ? 1 : 0)), M, 60));
run('rivers as lines', () => G.rivers(f0, M, { least: 300, width: 0.9 }), 8);
const s0 = map((x, y) => Math.floor(3 + G.hash(x, y, 1) * 4)), r0 = new Float32Array(M * M);
run('wind, 10 rounds', () => C.wind(Float32Array.from(s0), r0, M, { rounds: 10 }), 5);
