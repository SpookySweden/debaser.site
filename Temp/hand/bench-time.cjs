// A step's time, the hand's land beside the bench's own (PLANET HAND), on the bench's land: 256 tiles awake, its sea, rivers and rain.
//   node Temp/hand/bench-time.cjs [bench's land.js] [--prof]      (without one: taken out of git, origin/claude/planet-hand-1223-70f2e8)
const { load, madeUp } = require('./lib.cjs');
const path = require('node:path'), fs = require('node:fs');
let bench = process.argv[2] && !process.argv[2].startsWith('--') ? path.resolve(process.argv[2]) : null;
if (bench === null) { bench = path.join(fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'hand-bench-')), 'land.js'); fs.writeFileSync(bench, require('node:child_process').execFileSync('git', ['show', 'origin/claude/planet-hand-1223-70f2e8:Temp/planet-hand/land.js'], { cwd: path.join(__dirname, '..', '..') })); }
const { makeLand, growLand } = require(bench);
const B = makeLand(256, 3); growLand(B, 3); for (let k = 0; k < 600; k += 1) B.step();
const H = load(), { places, land, step, hands } = H;
const i0 = 1024 - 8;
const g = madeUp(H, (X, Y) => { const x = X - i0 * 16, y = Y - i0 * 16; if (x < 0 || y < 0 || x > 255 || y > 255) return { top: 90000 }; const i = y * 256 + x; return { top: B.G[i], soil: B.soil[i], sand: B.sand[i], green: B.green[i] }; });
const L = land.makeLand(g, 7);
for (let j = 0; j < 16; j += 1) for (let i = 0; i < 16; i += 1) L.near.add(places.keyOf(0, i0 + i, i0 + j));
for (const key of [...L.near]) { const s = land.slotFor(L, key); land.wake(L, s); }
for (const s of L.awake) { const X = (places.iIn(L.key[s]) - i0) * 16, Y = (places.jIn(L.key[s]) - i0) * 16; for (let y = 0; y < 16; y += 1) for (let x = 0; x < 16; x += 1) { const i = land.at(s, x, y), b = (Y + y) * 256 + X + x; L.water[i] = B.water[b]; L.damp[i] = Math.min(60, B.damp[b]); } L.wet[s] = 1; L.moved[s] = 0; L.dug[s] = 0; }
L.born.water = 0; L.born.water -= land.balance(L).water * -1;
// Rain on both: the bench's sky, and as many drops here from hands of its own.
const drops = (k) => { for (let d = 0; d < 48; d += 1) { const s = L.awake[(k * 48 + d * 37) % L.awake.length], i = land.at(s, (k * 7 + d) & 15, (k * 3 + d * 5) & 15); L.water[i] += 24; L.wet[s] = 1; L.moved[s] = L.t; } };
const time = (f, n) => { const t = process.hrtime.bigint(); for (let k = 0; k < n; k += 1) f(k); return Number(process.hrtime.bigint() - t) / 1e6 / n; };
const pour = (k) => { drops(k); step.step(L); };
time(pour, 400); time(() => B.step(), 300);
let a = [], b = [];
let prof = null;
if (process.argv.includes('--prof')) { const { Session } = require('node:inspector'); prof = new Session(); prof.connect(); prof.post('Profiler.enable'); prof.post('Profiler.setSamplingInterval', { interval: 200 }); prof.post('Profiler.start'); }
for (let r = 0; r < 5; r += 1) { a.push(time(pour, 300)); if (prof === null) b.push(time(() => B.step(), 200)); }
if (prof !== null) prof.post('Profiler.stop', (e, { profile }) => { const by = {}; let all = 0; const own = new Map(profile.nodes.map((x) => [x.id, x])); profile.samples.forEach((id, i) => { const f = own.get(id).callFrame, n = `${f.functionName || '(top)'}:${f.lineNumber + 1}`; by[n] = (by[n] || 0) + profile.timeDeltas[i]; all += profile.timeDeltas[i]; }); const ms = a.reduce((x, y) => x + y, 0) / a.length; for (const [k, v] of Object.entries(by).sort((x, y) => y[1] - x[1]).slice(0, 14)) console.log(`  ${k} ${(v / all * ms).toFixed(3)} ms`); });
let wet = 0; for (const s of L.awake) for (let y = 0; y < 16; y += 1) for (let x = 0; x < 16; x += 1) if (L.water[land.at(s, x, y)] > 0) wet += 1;
let wetB = 0; for (const v of B.water) if (v > 0) wetB += 1;
const med = (v) => [...v].sort((x, y) => x - y)[v.length >> 1];
console.log(`${L.awake.length} tiles awake, ${wet} of 65536 places wet (the bench ${wetB}); a step ${med(a).toFixed(2)} ms${b.length ? `, the bench ${med(b).toFixed(2)} ms: ${(med(a) / med(b)).toFixed(2)} of it` : ''}`);
