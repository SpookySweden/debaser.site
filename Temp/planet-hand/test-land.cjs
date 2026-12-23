// The land by itself, no browser. One part a call, so that they run side by side: node Temp/planet-hand/test-land.cjs totals|same|laws|time [--plant <fault>]
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const part = process.argv[2] || 'totals';
const plant = process.argv.includes('--plant') ? process.argv[process.argv.indexOf('--plant') + 1] : '';
let code = fs.readFileSync(path.join(__dirname, 'land.js'), 'utf8');
const swap = (a, b) => { if (!code.includes(a)) throw new Error('plant: nothing to change'); code = code.replace(a, b); };
if (plant === 'leak') swap('sand[a] -= m; sand[b] += m;', 'sand[a] -= m; sand[b] += m - 1;');
if (plant === 'dice') swap('L.t += 1; skyRain();', 'L.t += 1; if (Math.random() < 0.01) L.sky -= 0, fx[5000] += 1, water[5000] += 40, water[5001] = Math.max(0, water[5001] - 40); skyRain();');
if (plant === 'slack') swap(': 330;', ': 4200;');
const m = { exports: {} }; vm.runInThisContext(`(function (module) {${code}
})`)(m);
const { makeLand, growLand } = m.exports;
const N = 256; let bad = 0;
const is = (ok, words) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${words}`); if (!ok) bad += 1; };
const born = (seed = 3) => { const L = makeLand(N, seed); growLand(L, seed); return L; };
const HANDS = ['rain', 'sand', 'raise', 'lower', 'lava', 'frost', 'seeds', 'fire'];
const mess = (L, steps) => { for (let k = 0; k < steps; k += 1) { if (k % 40 < 25) { const c = (k / 40) | 0; L.act(HANDS[c % 8], 40 + (c * 53) % 180, 40 + (c * 97) % 180, 6 + (c * 5) % 14, c % 11 === 10); } L.step(); } };
const same = (L, a) => { const b = L.totals(); return ['water', 'sand', 'earth'].map((k) => b[k] - a[k] - L.put[k]); };

if (part === 'totals') {
  const L = born(), a = L.totals();
  mess(L, 900);
  const off = same(L, a);
  is(off.every((v) => v === 0), `nothing lost or made in 900 steps with all eight hands: water ${off[0]}, sand ${off[1]}, rock ${off[2]}`);
  let least = 0; for (const k of ['rock', 'glass', 'soil', 'sand', 'ice', 'lava', 'water', 'damp', 'siltS', 'siltE']) for (const v of L[k]) if (v < least) least = v;
  is(least === 0, `no amount under nothing (least ${least})`);
  console.log(`     meetings seen, as bits: ${L.met.toString(2)}`);
}
if (part === 'same') {
  const a = born(), b = born(); mess(a, 700); mess(b, 700);
  is(a.fingerprint() === b.fingerprint(), `the same acts give the same land: ${a.fingerprint()} and ${b.fingerprint()} on ${process.platform}, node ${process.version}`);
  const kept = a.save(); mess(a, 80); a.load(kept); is(a.fingerprint() === b.fingerprint(), 'UNDO gives back the very land that was');
}
if (part.startsWith('laws')) {
  const M = 128, flat = () => { const L = makeLand(M, 1); L.rock.fill(4096); L.crag.fill(256); L.settle(); return L; };
  if (part !== 'laws-water') { const L = flat(); for (let k = 0; k < 60; k += 1) L.act('sand', 64, 64, 10); for (let k = 0; k < 1500; k += 1) L.step(); let most = 0; for (let y = 8; y < 120; y += 1) for (let x = 8; x < 120; x += 1) most = Math.max(most, Math.abs(L.G[y * M + x] - L.G[y * M + x + 1])); is(most <= 350 && most > 200, `a sand heap rests at its own slope: steepest step ${most} (330 allowed, 31 degrees)`); }
  { const L = flat(); for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) L.rock[y * M + x] = 4096 + x * 60; L.settle(); for (let k = 0; k < 40; k += 1) L.act('rain', 100, 64, 12); for (let k = 0; k < 900; k += 1) L.step(); let l = 0, r = 0; for (let i = 0; i < M * M; i += 1) if (i % M < 64) l += L.water[i]; else r += L.water[i]; is(l > 0 && l > r * 3, `water runs downhill: ${Math.round(l / 1024)} below, ${Math.round(r / 1024)} above`); }
  { const L = flat(); for (let k = 0; k < 30; k += 1) L.act('lava', 64, 64, 8); for (let k = 0; k < 4000; k += 1) L.step(); let hot = 0; for (const v of L.lava) hot += v; is(hot === 0, `lava ends as rock: ${hot} still runs`); }
  { const L = flat(); for (let k = 0; k < 20; k += 1) L.act('rain', 64, 64, 12); for (let k = 0; k < 100; k += 1) L.step(); for (let k = 0; k < 30; k += 1) { L.act('frost', 64, 64, 40); L.step(); } let ice = 0; for (const v of L.ice) ice += v; for (let k = 0; k < 6000; k += 1) L.step(); let late = 0; for (const v of L.ice) late += v; is(ice > 1000 && late < ice / 4, `frost locks water (${Math.round(ice / 1024)}) and lets it go (${Math.round(late / 1024)})`); }
}
if (part === 'old') {
  const L = born(), wet = () => { let w = 0, i2 = 0; for (let i = 0; i < N * N; i += 1) { if (L.water[i] > 300) w += 1; i2 += L.ice[i]; } return [w, Math.round(i2 / 1024)]; };
  for (let k = 0; k < 900; k += 1) L.step(); const [w0, i0] = wet(); for (let k = 0; k < 14000; k += 1) L.step(); const [w1, i1] = wet();
  is(w1 > w0 * 0.6 && w1 < w0 * 1.8, `after 14,000 steps there is still a sea: ${w1} places under water, ${w0} at first; ice ${i0} to ${i1}, the sky ${Math.round(L.sky / 1024)}`);
}
if (part === 'time') {
  const t0 = process.hrtime.bigint(); const L = born(); const ms = (a) => Number(process.hrtime.bigint() - a) / 1e6;
  console.log(`     growing the land: ${ms(t0).toFixed(0)} ms`);
  const t1 = process.hrtime.bigint(); for (let k = 0; k < 900; k += 1) L.step(); console.log(`     its first 900 steps: ${ms(t1).toFixed(0)} ms, ${(ms(t1) / 900).toFixed(2)} each`);
  const H = new Float32Array(N * N), W = new Float32Array(N * N), K = new Uint8Array(N * N), D = new Uint8Array(N * N), F = new Uint8Array(N * N), rim = new Float32Array(N * 28);
  const t2 = process.hrtime.bigint(); for (let k = 0; k < 200; k += 1) L.show(H, W, K, D, F, rim, [1, 0.45, 0.17]); console.log(`     making it ready to draw: ${(ms(t2) / 200).toFixed(2)} ms`);
  let wet = 0, g = 0; for (let i = 0; i < N * N; i += 1) { if (W[i] > 0.055) wet += 1; if (L.green[i] > 200) g += 1; }
  console.log(`     water on ${(wet / 655.36).toFixed(0)}% of it, green on ${(g / 655.36).toFixed(0)}%, the sky holds ${Math.round(L.sky / 1024)}`);
}
process.exitCode = bad ? 1 : 0;
