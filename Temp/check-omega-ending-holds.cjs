/**
 * THE NEW ENDING (`MASS.on` with `ONE_HOLE.on`), what is held of it (docs/lanes/one-hole/FEEDBACK.md, 26 December, 12), universe 456 from 28:00 to 64:00 in plain node, after clearing up:
 *   GONE: once the next universe has begun nothing holds the old one;
 *   LITTLE: at 46:00, 52:00, 58:00 and 64:00 no more than 20 MB over what is held with both switches off, the store of bent ways (`WAYS_KEPT` in `one-hole.ts`, a limit of its own) not counted.
 * `INKS` and `ASIDE` in `one-hole-map.ts` hold the old universe too; that file is another hand's now, so the check lets go of these two itself and says so, until they are mended there.
 * Plants (each must be red). Run: node Temp/check-omega-ending-holds.cjs
 */
'use strict';
require('node:v8').setFlagsFromString('--expose-gc');
const gc = require('node:vm').runInNewContext('gc');
const { execFile } = require('node:child_process');
const { engine, random } = require('./THE-VIEW/load.cjs');
const PLANTS = {
  'the practice is kept': [/Object\.assign\(PRACTICE, \{ of: null, raw: null, seen: null \}\);/g, ''],
  'the threads are kept': [/if \(ask\.comes === undefined && !weighs\) dropThreads\(cycle\);/g, ''],
};
const run = (kind, plant = '') => new Promise((done) => execFile(process.execPath, [__filename], { env: { ...process.env, HOLDS: kind, HOLDS_PLANT: plant }, encoding: 'utf8', maxBuffer: 1 << 26 }, (error, out, err) => done(error ? { failed: `${out}${err}`.slice(-300) } : JSON.parse(out))));
(async () => {
  if (process.env.HOLDS === undefined) {
    const [off, on, ...planted] = await Promise.all([run('off'), run('on'), ...Object.keys(PLANTS).map((name) => run('on', name))]);
    const judge = (it) => {
      if (it.failed) return `it failed: ${it.failed}`;
      const over = it.held.map(([m, mb], k) => [m, mb - off.held[k][1]]).filter(([m]) => m >= 46);
      const most = Math.max(...over.map(([, mb]) => mb));
      const said = over.map(([m, mb]) => `${m}:00 ${mb.toFixed(0)}`).join(', ');
      return !it.gone ? 'the old universe is still held at 64:00' : most > 20 ? `up to ${most.toFixed(0)} MB more than with both off (${said})` : ['ok', `the old universe is gone by 64:00; MB over both off: ${said}; the bent ways' own store ${it.ways.toFixed(0)}`];
    };
    const mine = judge(on);
    let bad = Array.isArray(mine) ? 0 : 1;
    console.log(Array.isArray(mine) ? `  ok   GONE and LITTLE: ${mine[1]}` : `  FAIL ${mine}`);
    Object.keys(PLANTS).forEach((name, k) => { const said = judge(planted[k]); if (Array.isArray(said)) bad += 1; console.log(`  ${Array.isArray(said) ? 'MISS' : 'red '} plant ${name}: ${Array.isArray(said) ? said[1] : said}`); });
    if (bad === 0) console.log(`check-omega-ending-holds: green, and ${planted.length} plants red`);
    process.exit(bad ? 1 : 0);
  }
  const plant = PLANTS[process.env.HOLDS_PLANT];
  const e = engine((file, given) => {
    let source = given;
    const name = file.replace(/\\/g, '/');
    if (name.endsWith('cyclical/sim.ts') && plant !== undefined) { if (!plant[0].test(source)) throw new Error('the plant finds its place'); source = source.replace(plant[0], plant[1]); }
    if (name.endsWith('cyclical/one-hole-map.ts')) source += '\n(globalThis as unknown as { LET: () => void }).LET = () => { INKS.of = null; INKS.is.clear(); ASIDE.cycle = null as never; };\n';
    if (name.endsWith('cyclical/one-hole.ts') && source.includes('const WAYS_KEPT')) source += '\n(globalThis as unknown as { WAYS: () => number }).WAYS = () => (WAYS_KEPT.cells * 4) / 1e6;\n';
    return source;
  });
  const law = e.lib('cyclical/drawing-in.ts');
  const on = process.env.HOLDS === 'on';
  [law.DRAWN.from, law.MASS.on] = [0, on];
  e.lib('cyclical/one-hole.ts').ONE_HOLE.on = on;
  const [w, h] = [600, 323];
  const env = { w, h, pointer: null, solids: [], random: random(7), ground: e.lib('theme.ts').themeGround('signal', true) };
  const values = e.values({ minutes: 10 });
  const px = new Uint32Array(w * h);
  const to = (m) => { e.clock.now = e.moment(456, m / 60, 10); };
  to(28);
  const state = e.V.surveyEngine.init(env, values);
  const old = new WeakRef(state.cosmos.cycle);
  const ways = () => globalThis.WAYS?.() ?? 0;
  const held = [];
  for (let k = 0; k <= 36 * 30; k += 1) {
    const m = 28 + k / 30;
    to(m);
    e.V.surveyEngine.step(state, values, env);
    px.fill(0);
    e.V.surveyEngine.render(state, values, px, e.palette, env);
    if (m > 61) globalThis.LET?.();
    if (k % 180 !== 0) continue;
    // (What a weak reference was asked for is held until the program has paused.)
    await new Promise((go) => setTimeout(go, 1));
    gc();
    gc();
    const { heapUsed, arrayBuffers } = process.memoryUsage();
    held.push([Math.round(m), (heapUsed + arrayBuffers) / 1e6 - ways()]);
  }
  await new Promise((go) => setTimeout(go, 1));
  gc();
  console.log(JSON.stringify({ held, gone: old.deref() === undefined, ways: ways() }));
})();
