/*
 * WHERE IT IS DEAR: what each picture of the same way costs the page, today beside new, the middle of several rides picture by picture, by the true stopwatch (`NEBULAE/stopwatch.cjs`). No browser; the helper's work stands outside the watch. Two rides: `roll` (rolled in without a stop, and out again) and `stand` (a turn of the wheel, three seconds of looking, and so on).
 *   node Temp/nebula-near/where.cjs [size=600x323] [rides=8] [names=today,new[,was]] [was=<folder of an older tree>] [ways=roll,stand] [by=6 (how many pictures to a line of the curve)] [curve=1] [parts=1 (new's, thing by thing: the rides are then a little slower)] [save=<file>] [clock=told (the clock that hardly moves, as the benches had till 2026-12-25: to see what it made up)]
 */
const { spawnSync } = require('node:child_process'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const N = 'starfieldplus/nebula/';
/** What is told apart: the file it is in and its name. */
const THINGS = [['live.ts', 'drawNebulae'], ['kept.ts', 'layBetween'], ['kept.ts', 'lay'], ['kept.ts', 'layAlone'], ['kept.ts', 'crossOver'], ['kept.ts', 'putSheet'], ['kept.ts', 'wornBy'], ['kept.ts', 'fireOf'], ['air.ts', 'grainsIn'], ['air.ts', 'mixedAir'], ['air.ts', 'warmed'], ['laying.ts', 'laidByKernel'], ['laying.ts', 'walkedByKernel'], ['laying.ts', 'airByKernel'], ['helper.ts', 'taken']];
if (opt.one !== undefined) {
  const { ride } = require('./ride.cjs'), took = [], stand = opt.way === 'stand';
  let last = null, was = 99, zoom = Infinity, back = 0, parts = null, wrapped = false;
  const wrap = (L) => { wrapped = true; for (const [file, name] of THINGS) { let M; try { M = L.of(N + file); } catch { continue; } const own = M[name]; if (typeof own !== 'function') continue; M[name] = (...a) => { const from = process.hrtime.bigint(), out = own(...a); const it = (parts[name] ??= [0, 0]); it[0] += Number(process.hrtime.bigint() - from) / 1e6; it[1] += 1; return out; }; } };
  ride({ watch_: opt.clock !== 'told', told: '0', thin: 4, ...(stand ? { rest: 3, rests: 3 } : { every: 20 }), stop: 0.2, out: stand ? 0 : 30, size: opt.size, ...(opt.one === 'was' ? { tree: opt.was } : {}), ...(opt.one === 'today' ? {} : { met: 'near,inside', dark: '1' }), clock: (ms, its) => { last = [ms, its, parts]; parts = {}; } }, () => {}, (p) => {
    if (opt.parts === '1' && !wrapped) { parts = {}; wrap(p.L); }
    if (p.it === undefined || last === null) return;
    const off = p.cell(p.it).off / p.it.size, v = p.sky().visit;
    const still = v !== null && Math.abs(Math.log(v.shown / v.zoom)) < 0.02;
    // (The way out begins with the first turn of the wheel that takes you off again.)
    if (v !== null) { if (off < 1 && v.zoom > zoom * 1.05) back = 1; zoom = v.zoom; }
    if (off < 3) took.push([+last[0].toFixed(3), +last[1].toFixed(3), +off.toFixed(3), still ? 0 : off <= was ? -1 : 1, opt.parts === '1' ? last[2] : 0, back, +(p.helped ?? 0).toFixed(1)]);
    was = off; last = null;
  });
  // (By a file: so long a line was cut off at the pipe.)
  if (opt.to === undefined) console.log(JSON.stringify(took)); else fs.writeFileSync(opt.to, JSON.stringify(took));
  process.exit(0);
}
const at = (l, q) => { const s = [...l].sort((a, b) => a - b); return s.length === 0 ? NaN : s[Math.min(s.length - 1, Math.floor(s.length * q))]; }, f = (n) => n.toFixed(1).padStart(5);
const names = (opt.names ?? 'today,new').split(','), rides = Number(opt.rides ?? 8), by = Number(opt.by ?? 6), saved = {};
console.log(`${os.cpus()[0].model.trim()}, ${os.cpus().length} threads, node ${process.version}`);
for (const size of (opt.size ?? '600x323').split(',')) for (const way of (opt.ways ?? 'roll,stand').split(',')) {
  const all = Object.fromEntries(names.map((n) => [n, []]));
  for (let n = 0; n < rides; n += 1) for (const one of n % 2 === 0 ? names : [...names].reverse()) {
    const to = path.join(os.tmpdir(), `where-${process.pid}.json`), r = spawnSync(process.execPath, [__filename, `to=${to}`, `one=${one}`, `size=${size}`, `way=${way}`, ...['was', 'parts', 'clock'].filter((k) => opt[k] !== undefined).map((k) => `${k}=${opt[k]}`)], { encoding: 'utf8', maxBuffer: 1 << 28 });
    if (r.status !== 0) throw new Error(r.stderr.slice(0, 2000));
    all[one].push(JSON.parse(fs.readFileSync(to, 'utf8')));
  }
  saved[`${size} ${way}`] = all;
  const mid = (rs) => rs[0].map((p, k) => [at(rs.map((r) => r[k]?.[0] ?? p[0]), 0.5), p[1], p[2], p[3], 0, p[5]]);
  const PARTS = way === 'stand' ? [['AT REST', (p) => p[3] === 0], ['...outside', (p) => p[3] === 0 && p[2] >= 1], ['...within', (p) => p[3] === 0 && p[2] < 1], ['between stops', (p) => p[3] !== 0]] : [['THE WAY IN', (p) => p[5] === 0], ['THE WAY OUT', (p) => p[5] === 1], ['...in, over 1.0', (p) => p[5] === 0 && p[2] >= 1], ['...within', (p) => p[2] < 1], ['...out, over 1.0', (p) => p[5] === 1 && p[2] >= 1], ['all of it', () => true]];
  console.log(`\n${size}, ${way === 'stand' ? 'a turn of the wheel and three seconds of looking' : 'rolled in without a stop, and out'}; ${rides} rides each, in turns. In ms: middle / one in twenty over / slowest. First every picture of every ride, then each picture by the middle of its rides.`);
  for (const [name, is] of PARTS) for (const one of names) { const l = all[one].flat().filter(is).map((p) => p[0]), m = mid(all[one]).filter(is).map((p) => p[0]); console.log(`${name.padEnd(16)} ${one.padEnd(6)} ${f(at(l, 0.5))} /${f(at(l, 0.95))} /${f(Math.max(...l))}    by their middle ${f(at(m, 0.5))} /${f(at(m, 0.95))} /${f(Math.max(...m))}   (${m.length} pictures)`); }
  // (The bar one can test at GitHub, 19:58Z: against today's page on the same computer, in turns.)
  // (Its helper works in this same process, before the picture, and sweeps the page's things out of the processor's near memory: a picture right after it is dearer than any in a browser, where that has a thread of its own. So once with those and once without.)
  if (names.includes('today') && names.includes('new')) for (const own of [false, true]) for (const [name, which] of PARTS.filter(([q]) => q === q.toUpperCase())) { const is = (p) => which(p) && (!own || p[6] < 0.3); const [t, n] = ['today', 'new'].map((one) => all[one].flat().filter(is).map((p) => p[0])), [mid_, dear] = [0.5, 0.95].map((q) => at(n, q) - at(t, q)); console.log(`BAR ${own ? 'its helper idle, ' : ''}${name.padEnd(12)} the middle ${mid_ >= 0 ? '+' : ''}${mid_.toFixed(2)} (1.5 allowed), one in twenty ${dear >= 0 ? '+' : ''}${dear.toFixed(2)} (0.5 allowed): ${mid_ <= 1.5 && dear <= 0.5 ? 'under it' : 'OVER'}`); }
  for (const one of names) { const l = all[one].flat(), [real, its] = [0, 1].map((k) => l.reduce((s, p) => s + p[k], 0)), off = Math.max(...l.map((p) => Math.abs(p[0] - p[1]))); console.log(`the clock, ${one}: within pictures the page's own said ${(its / 1000).toFixed(2)} s, the real one ${(real / 1000).toFixed(2)} s; never more than ${off.toFixed(2)} ms apart in one picture. Between pictures it goes on by the told 16.67, never back.`); }
  if (opt.curve !== '0') { const ms = names.map((n) => mid(all[n])); console.log(`CURVE, by ${by === 6 ? 'sixes' : by}: ${names.join(', ')} (off): the mean of so many pictures' middles, and the dearest of them`); for (let k = 0; k < ms[0].length; k += by) { const cut = ms.map((m) => m.slice(k, k + by)).filter((c) => c.length > 0); console.log(`${String(k).padStart(5)} ${cut[0][0][2].toFixed(2).padStart(5)} ${cut[0][0][3] === 0 ? 'still' : cut[0][0][3] < 0 ? 'in   ' : 'out  '} ${cut.map((c) => `${f(c.reduce((s, p) => s + p[0], 0) / c.length)} (${f(Math.max(...c.map((p) => p[0])))})`).join('  ')}`); } }
  if (opt.parts === '1') for (const one of names) { const l = all[one].flat(), dear = at(l.map((p) => p[0]), 0.95); for (const [what, set] of [['all', l], ['the dearest twentieth', l.filter((p) => p[0] >= dear)]]) { const sum = {}; for (const p of set) for (const [k, [ms, n]] of Object.entries(p[4] ?? {})) { (sum[k] ??= [0, 0]); sum[k][0] += ms; sum[k][1] += n; } console.log(`PARTS ${one}, ${what}: ${f(set.reduce((s, p) => s + p[0], 0) / set.length)} ms a picture; ${Object.entries(sum).sort((a, b) => b[1][0] - a[1][0]).map(([k, [ms, n]]) => `${k} ${(ms / set.length).toFixed(2)} (${(n / set.length).toFixed(1)}x)`).join(', ')}`); } }
}
if (opt.save) fs.writeFileSync(opt.save, JSON.stringify(saved));
