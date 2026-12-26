/**
 * THE NEW ENDING (`MASS.on` with `ONE_HOLE.on`) in the other ways of looking at the map (docs/lanes/one-hole/FEEDBACK.md, 26 December, 7 to 9), by the site's own code:
 *   PANES: PARALLEL's four panes, the first at 42:12, 43:00, 44:12 and 48:36: each is drawn as if its own moment alone said whether the map goes round;
 * Plants (each must fail its own claim). Run: node Temp/check-omega-ending-ways.cjs
 */
'use strict';
const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { engine, random } = require('./THE-VIEW/load.cjs');
const PLANTS = {
  "the first pane's sheet for all": ['sim.ts', '    SHEET.flat = pane.rails.flat === true;\n', '', 'PANES'],
};
const NAMES = ['PANES'];
const plant = PLANTS[process.env.WAYS_PLANT ?? ''];
if (process.env.WAYS_CHILD === undefined) {
  const run = (name, only) => new Promise((done) => execFile(process.execPath, [__filename], { env: { ...process.env, WAYS_CHILD: only, WAYS_PLANT: name }, encoding: 'utf8', maxBuffer: 1 << 26 }, (error, out, err) => done({ name, only, code: error ? 1 : 0, out: `${out}${err}` })));
  (async () => {
    const jobs = [...NAMES.map((n) => ['', n]), ...Object.entries(PLANTS).map(([name, p]) => [name, p[3]])];
    const all = [];
    await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length > 0) all.push(await run(...jobs.shift())); }));
    let missed = 0;
    for (const one of all) {
      if (one.name === '') { process.stdout.write(one.out); missed += one.code; continue; }
      const red = one.out.includes(`FAIL ${one.only}`);
      if (!red) missed += 1;
      console.log(`  ${red ? 'red ' : 'MISS'} plant ${one.name}: ${one.out.trim().slice(0, 190)}`);
    }
    if (missed === 0) console.log(`check-omega-ending-ways: green, and ${Object.keys(PLANTS).length} plants red`);
    process.exit(missed === 0 ? 0 : 1);
  })();
  return;
}
const clock = (m) => `${Math.floor(m)}:${String(Math.round((m % 1) * 60)).padStart(2, '0')}`;
/** An engine with both switches on; `also`: one more edit of its source. */
function made(also = null) {
  const e = engine((file, given) => {
    const name = file.replace(/\\/g, '/');
    let source = given;
    if (also !== null) source = also(name, source);
    if (plant === undefined || !name.endsWith(`cyclical/${plant[0]}`)) return source;
    assert.ok(source.includes(plant[1]), 'the plant finds its place');
    return source.split(plant[1]).join(plant[2]);
  });
  const law = e.lib('cyclical/drawing-in.ts');
  [law.DRAWN.from, law.MASS.on] = [0, true];
  e.lib('cyclical/one-hole.ts').ONE_HOLE.on = true;
  return e;
}
/** A sky at minute `m` of universe `n`: `how`: its values; `whole`: the whole view. */
function sky(e, n, m, { w = 480, h = 270, whole = false, how = {}, layer = 'off' } = {}) {
  const see = e.lib('seeing/layers.ts').SEEING;
  const env = { w, h, pointer: null, solids: [], random: random(7), ground: e.lib('theme.ts').themeGround('signal', true) };
  const values = e.values({ minutes: 10, ...how });
  const px = new Uint32Array(w * h);
  e.clock.now = e.moment(n, m / 60, 10);
  see.layer = layer;
  const state = e.V.surveyEngine.init(env, values);
  if (whole) e.V.surveyEngine.action(state, 'survey', values, { ...env, still: true });
  const go = (at) => { e.clock.now = e.moment(n, at / 60, 10); see.layer = layer; e.V.surveyEngine.step(state, values, env); px.fill(0); e.V.surveyEngine.render(state, values, px, e.palette, env); return px; };
  go(m);
  return { state, px, go, env, values, w, h };
}
const claim = (name, fn) => {
  if (process.env.WAYS_CHILD !== name.split(':')[0]) return;
  try { console.log(`  ok   ${name}: ${fn()}`); } catch (error) { console.log(`  FAIL ${name}: ${String(error.message).split('\n')[0]}`); process.exitCode = 1; }
};

claim('PANES: each pane goes round or not by its own moment', () => {
  const call = '    renderPane(pane, buf,';
  // (The reference: the sheet set for each pane before anything of it is asked, by the check itself.)
  const four = { parallel: '4', spread: 'spread' };
  const said = [];
  for (const m of [42.2, 43, 44.2, 48.6]) {
    const it = sky(made(), 456, m, { how: four });
    const other = sky(made((name, source) => {
      if (!name.endsWith('cyclical/sim.ts')) return source;
      assert.equal(source.split(call).length, 2, 'where a pane is drawn');
      return source.replace(call, `    SHEET.flat = (pane.rails as { flat?: boolean }).flat === true;\n${call}`);
    }), 456, m, { how: four });
    const panes = (s) => [s.state.cosmos, ...s.state.cosmos.panes];
    const [a, b] = [panes(it), panes(other)];
    assert.equal(a.length, 4, 'four panes');
    const apart = a.map((pane, k) => pane.buf.reduce((sum, p, i) => sum + (p === b[k].buf[i] ? 0 : 1), 0));
    assert.ok(a.some((pane) => pane.rails.flat === true) && a.some((pane) => pane.rails.flat !== true), `at ${clock(m)} all panes are alike`);
    assert.ok(a.every((pane) => pane.buf.some((p) => p !== 0)) || m > 48, `at ${clock(m)} a pane is empty`);
    assert.ok(apart.every((v) => v === 0), `the first at ${clock(m)}: ${apart.join(', ')} cells apart in the four`);
    said.push(clock(m));
  }
  return `the first at ${said.join(', ')}: 0 cells apart in each of the four`;
});
