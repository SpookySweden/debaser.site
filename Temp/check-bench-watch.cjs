/*
 * A BENCH THAT TIMES BY THE PRETEND STOPWATCH SAYS SO BY ITSELF (Temp/THE-VIEW/watch.cjs).
 *   1 a bench that reads the time and forgot the real watch: PRETEND STOPWATCH stands beside its slow pictures, and beside nothing else      2 with --watch, WATCH=real or `engine(null, { watch: 'real' })`: beside none, and the engine's three clocks go by the
 *     machine's      3 a bench that sets the three by hand is seen as what it is      4 one that only draws is left alone      5 by default the pretend one ticks as it always did: a quarter of a millisecond at each asking      6 the processes it starts have the same watch
 * Run: node Temp/check-bench-watch.cjs [--plants]     (each planted fault must be caught)
 */
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawnSync } = require('node:child_process');
const VIEW = path.join(__dirname, 'THE-VIEW'), WATCH = path.join(VIEW, 'watch.cjs'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'watch-')), env = { ...process.env }; delete env.WATCH;
const LINES = `console.log('middle 8.1 ms, one in twenty 14.0'); console.log('a picture 8.1 / 14.0'); console.log('over 35 ms: 3'); console.log('43 cells unlike, all well'); console.log(JSON.stringify({ longest: 41 }));`;
const bench = (name, making, more = '') => { const file = path.join(dir, `${name}.cjs`); fs.writeFileSync(file, `'use strict'; const { engine } = require(${JSON.stringify(path.join(VIEW, 'load.cjs'))}); const e = ${making}; ${more} ${LINES} console.log('WATCH IS ' + e.watch() + ', ' + [e.S.CYCLICAL_CLOCK.perf, e.lib('starfieldplus/grand.ts').CARE.now, e.lib('cyclical/aim-path.ts').AIM_CLOCK.now].map((f) => { const a = f(); return f() - a === 0.25 ? 'ticks' : 'runs'; }).join(' '));`); return file; };
const run = (file, words = [], extra = {}) => { const r = spawnSync(process.execPath, [file, ...words], { encoding: 'utf8', env: { ...env, ...extra } }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim().split('\n'); };
const marked = (out) => out.slice(0, 5).map((l) => (l.includes('PRETEND STOPWATCH') ? 1 : 0)).join('');
function claims() {
  const forgot = bench('forgot', 'engine()', 'const t = performance.now();'), out = run(forgot);
  assert.equal(marked(out), '11100', 'a bench that forgot is told, beside its slow pictures alone'); assert.equal(out[5], 'WATCH IS pretend, ticks ticks ticks', 'by default the pretend one ticks');
  for (const [words, extra] of [[['--watch'], {}], [[], { WATCH: 'real' }], [[], { WATCH: '1' }]]) { const real = run(forgot, words, extra); assert.equal(marked(real), '00000', 'with the real one nothing is written'); assert.equal(real[5], 'WATCH IS real, runs runs runs', 'all three go by the machine'); }
  const asked = run(bench('asked', "engine(null, { watch: 'real' })", 'const t = performance.now();')); assert.equal(marked(asked), '00000'); assert.equal(asked[5], 'WATCH IS real, runs runs runs');
  const byHand = run(bench('byhand', 'engine()', "const real = () => performance.now(); e.S.CYCLICAL_CLOCK.perf = real; e.lib('starfieldplus/grand.ts').CARE.now = real; e.lib('cyclical/aim-path.ts').AIM_CLOCK.now = real;")); assert.equal(marked(byHand), '00000', 'set by hand it is real'); assert.equal(byHand[5], 'WATCH IS real, runs runs runs');
  const two = run(bench('two', 'engine()', "const real = () => performance.now(); e.S.CYCLICAL_CLOCK.perf = real; e.lib('starfieldplus/grand.ts').CARE.now = real;")); assert.equal(marked(two), '11100', 'two of three by hand is not enough');
  const draws = run(bench('draws', 'engine()')); assert.equal(marked(draws), '00000', 'one that only draws is left alone'); assert.equal(draws[5], 'WATCH IS pretend, ticks ticks ticks');
  const child = bench('child', 'engine()', 'const t = performance.now();'), parent = bench('parent', "engine(null, { watch: 'real' })", `process.stdout.write(require('node:child_process').execFileSync(process.execPath, [${JSON.stringify(child)}], { encoding: 'utf8' }));`), both = run(parent); assert.equal(both[5], 'WATCH IS real, runs runs runs', 'what it starts has the same watch');
}
const PLANTS = { silent: ['if (times([require.main?.filename, by])) tell();', ''], everywhere: ['if (times([require.main?.filename, by])) tell();', 'tell();'], one: ["for (const [file, name, key] of PLACES) {", 'for (const [file, name, key] of PLACES.slice(0, 1)) {'], deaf: ["process.env.WATCH ?? ", ''], alone: ["process.env.WATCH = 'real';", ';'], hand: ['pretended.some(({ holder, key, by }) => holder[key] === by)', 'pretended.length > 0'] };
if (process.argv.includes('--plants')) {
  const was = fs.readFileSync(WATCH, 'utf8'); let missed = 0;
  try { for (const [name, [a, b]] of Object.entries(PLANTS)) { assert.equal(was.split(a).length, 2, `${name}: its place`); fs.writeFileSync(WATCH, was.replace(a, () => b)); let caught = ''; try { claims(); } catch (x) { caught = String(x.message).split('\n')[0]; } console.log(`plant ${name}: ${caught ? `caught (${caught})` : 'MISSED'}`); if (!caught) missed += 1; } } finally { fs.writeFileSync(WATCH, was); }
  assert.equal(missed, 0, 'every planted fault is caught');
}
claims(); fs.rmSync(dir, { recursive: true, force: true });
console.log('ok: a bench that times by the pretend stopwatch says so by itself');
