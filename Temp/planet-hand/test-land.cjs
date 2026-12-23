// The land by itself, no browser. One part a call, so that they run side by side: node Temp/planet-hand/test-land.cjs totals|same|laws|time [--plant <fault>]
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const part = process.argv[2] || 'totals';
const plant = process.argv.includes('--plant') ? process.argv[process.argv.indexOf('--plant') + 1] : '';
let code = fs.readFileSync(path.join(__dirname, 'land.js'), 'utf8');
// (A plant that finds nothing to change ends well, so that the run, which waits for a red, goes red itself.)
const swap = (a, b) => { if (!code.includes(a)) { console.log('PLANT NOT APPLIED: ' + plant); process.exit(0); } code = code.replace(a, b); };
if (plant === 'leak') swap('sand[a] -= m; sand[b] += m;', 'sand[a] -= m; sand[b] += m - 1;');
if (plant === 'dice') swap('L.t += 1; skyRain();', 'L.t += 1; if (Math.random() < 0.01) L.sky -= 0, fx[5000] += 1, water[5000] += 40, water[5001] = Math.max(0, water[5001] - 40); skyRain();');
if (plant === 'corners') swap('diag: 1', 'diag: 0');
if (plant === 'open') swap('creep: 1', 'creep: 0');
if (plant === 'slack') swap(': 330) * far', ': 4200) * far');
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
if (part.startsWith('air')) {
  // The land under other airs: what must happen, happens.
  const a = { exports: {} }; vm.runInThisContext('(function (module) {' + fs.readFileSync(path.join(__dirname, 'air.js'), 'utf8') + '\n})')(a); const { makeAir, AIRS } = a.exports;
  const go = (change, steps, L = born()) => { const A = makeAir(AIRS.EARTH); A.settle(1500); A.over(L); change(A, L); A.over(L); const before = L.totals(); L.put = { water: 0, sand: 0, earth: 0 }; for (let k = 0; k < steps; k += 1) { L.step(); if (L.t % 3 === 0) { A.live(L); if (L.t % 15 === 0) A.over(L); } } const t = L.totals(); is(t.water === before.water, 'no drop lost under this air'); let w = 0, g = 0, c = 0; for (let i = 0; i < N * N; i += 1) { w += L.water[i]; g += L.green[i]; c += L.ice[i]; } return { L, A, water: w / 1024, green: g / 65536, ice: c / 1024 }; };
  const lend = (n) => (A) => { for (const k of ['n2', 'o2', 'co2', 'ch4']) A[k] = Math.round((AIRS[n][k] * AIRS[n].pull) / A.pull); A.sulphur = AIRS[n].sulphur || 0; };
  const OUR = { water: 5600 }; // (what our own air leaves standing, from the first case)
  if (part === 'air') { const our = go(() => {}, 2500); console.log('     our air: water ' + our.water.toFixed(0) + ', green ' + our.green.toFixed(0) + ', ice ' + our.ice.toFixed(0) + ', here ' + (our.L.base / 16).toFixed(0) + ' C, carbon dioxide ' + our.A.co2);
  is(Math.abs(our.L.base / 16 - 18) < 4, 'our own air keeps this land mild: ' + (our.L.base / 16).toFixed(1) + ' C'); is(our.A.co2 > 4000 && our.A.co2 < 11000, 'and green and breath keep the carbon dioxide near where it was: ' + our.A.co2); }
  if (part === 'air-venus') { const hot = go(lend('VENUS'), 4500); is(hot.water < OUR.water / 20 && hot.green < 5, "Venus's air boils the sea away and nothing grows: water " + hot.water.toFixed(0) + ', ' + (hot.L.base / 16).toFixed(0) + ' C'); }
  if (part === 'air-mars') { const thin = go(lend('MARS'), 2500); is(thin.water < OUR.water / 5 && thin.green < 5, "Mars's air leaves no water standing: water " + thin.water.toFixed(0) + ', ice ' + thin.ice.toFixed(0) + ', ' + (thin.L.base / 16).toFixed(0) + ' C'); }
  const none = go((A, L) => { A.n2 += A.o2; A.o2 = 0; }, 30); let lit = 0; for (let k = 0; k < 20; k += 1) none.L.act('fire', 100, 100, 10); for (const f of none.L.fire) lit += f; is(lit === 0, 'without oxygen no fire takes: ' + lit);
}
if (part.startsWith('laws')) {
  const M = 128, flat = () => { const L = makeLand(M, 1); L.rock.fill(4096); L.crag.fill(256); L.settle(); return L; };
  if (part !== 'laws-water') { const L = flat(); for (let k = 0; k < 60; k += 1) L.act('sand', 64, 64, 10); for (let k = 0; k < 1500; k += 1) L.step(); let most = 0; for (let y = 8; y < 120; y += 1) for (let x = 8; x < 120; x += 1) most = Math.max(most, Math.abs(L.G[y * M + x] - L.G[y * M + x + 1])); is(most <= 350 && most > 200, `a sand heap rests at its own slope: steepest step ${most} (330 allowed, 31 degrees)`); }
  { const L = flat(); for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) L.rock[y * M + x] = 4096 + x * 60; L.settle(); for (let k = 0; k < 40; k += 1) L.act('rain', 100, 64, 12); for (let k = 0; k < 900; k += 1) L.step(); let l = 0, r = 0; for (let i = 0; i < M * M; i += 1) if (i % M < 64) l += L.water[i]; else r += L.water[i]; is(l > 0 && l > r * 3, `water runs downhill: ${Math.round(l / 1024)} below, ${Math.round(r / 1024)} above`); }
  { const L = flat(); for (let k = 0; k < 500; k += 1) { L.act('sand', 64, 64, 8); L.step(); } for (let k = 0; k < 3000; k += 1) L.step(); const reach = (dx, dy) => { const at = (q) => L.G[(64 + dy * q) * M + 64 + dx * q] - 4496; let q = 1; while (q < 60 && at(q) > 0) q += 1; return (q - 1 + at(q - 1) / (at(q - 1) - at(q))) * Math.sqrt(dx * dx + dy * dy); }; const row = reach(1, 0) + reach(-1, 0) + reach(0, 1) + reach(0, -1), corner = reach(1, 1) + reach(-1, 1) + reach(1, -1) + reach(-1, -1); is(corner / row > 0.9 && corner / row < 1.1, `a heap is round: across the corner it reaches ${(corner / row).toFixed(2)} of what it reaches along a row`); }
  { const dug = (half) => { const L = flat(); L.soil.fill(2200); L.settle(); for (let x = 10; x < 118; x += 1) for (let y = 64 - half; y <= 64 + half; y += 1) { const i = y * M + x; L.soil[i] -= 500; L.G[i] -= 500; } for (let k = 0; k < 1800; k += 1) L.step(); return L.G[40 * M + 64] - L.G[64 * M + 64]; }; const thin = dug(0), wide = dug(7); is(thin < 300 && wide > 480, `a dry ditch one place wide closes (500 deep, then ${thin}), a hollow somebody dug stays (${wide})`); }
  { const L = flat(); L.rock.fill(8192); L.settle(); for (let k = 0; k < 260; k += 1) L.act('sand', 64, 64, 30); for (let k = 0; k < 300; k += 1) L.step(); const i = 64 * M + 64, soon = L.heat(i) / 16, high = L.G[i] / 1024; for (let k = 0; k < 14000; k += 1) L.step(); const late = L.heat(i) / 16; is(high > 14 && soon > 2 && late < 0, `a heap ${high.toFixed(0)} high wears no snow at first (${soon.toFixed(0)} C at its top) and is cold later (${late.toFixed(0)} C)`); }
  { const L = flat(); for (let k = 0; k < 30; k += 1) L.act('lava', 64, 64, 8); for (let k = 0; k < 4000; k += 1) L.step(); let hot = 0; for (const v of L.lava) hot += v; is(hot === 0, `lava ends as rock: ${hot} still runs`); }
  { const L = flat(); for (let k = 0; k < 20; k += 1) L.act('rain', 64, 64, 12); for (let k = 0; k < 100; k += 1) L.step(); for (let k = 0; k < 30; k += 1) { L.act('frost', 64, 64, 40); L.step(); } let ice = 0; for (const v of L.ice) ice += v; for (let k = 0; k < 6000; k += 1) L.step(); let late = 0; for (const v of L.ice) late += v; is(ice > 1000 && late < ice / 4, `frost locks water (${Math.round(ice / 1024)}) and lets it go (${Math.round(late / 1024)})`); }
}
if (part === 'old') {
  const L = born(), wet = () => { let w = 0, i2 = 0; for (let i = 0; i < N * N; i += 1) { if (L.water[i] > 300) w += 1; i2 += L.ice[i]; } return [w, Math.round(i2 / 1024)]; };
  for (let k = 0; k < 900; k += 1) L.step(); const [w0, i0] = wet(); for (let k = 0; k < 14000; k += 1) L.step(); const [w1, i1] = wet();
  is(w1 > w0 * 0.6 && w1 < w0 * 1.8, `after 14,000 steps a sea is left: ${w1} places under water, ${w0} at first; ice ${i0} to ${i1}, the sky ${Math.round(L.sky / 1024)}`);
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
