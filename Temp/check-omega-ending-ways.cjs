/**
 * THE NEW ENDING (`MASS.on` with `ONE_HOLE.on`) in the other ways of looking at the map (docs/lanes/one-hole/FEEDBACK.md, 26 December, 7 to 9), by the site's own code:
 *   PANES: PARALLEL's four panes, the first at 42:12, 43:00, 44:12 and 48:36: each is drawn as if its own moment alone said whether the map goes round;
 *   RINGS: the rings of today's map in HEAT and GASES: every star that glows does so in that view's own run and none in the plain one's; in NATURAL and without a view every picture is as it was, and so it is again after HEAT was looked through;
 * Plants (each must fail its own claim). Run: node Temp/check-omega-ending-ways.cjs
 */
'use strict';
const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { engine, random } = require('./THE-VIEW/load.cjs');
const PLANTS = {
  "the first pane's sheet for all": ['sim.ts', '    SHEET.flat = pane.rails.flat === true;\n', '', 'PANES'],
  'orange in every view': ['sim.ts', '  if (ONE_HOLE.on) seeRings(palette);\n', '', 'RINGS'],
  'the tiny rings keep the last view': ['sim.ts', 'ground, state.palette, SEEING.layer],', 'ground, state.palette],', 'RINGS'],
};
const NAMES = ['PANES', 'RINGS'];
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
      // (Not by a plant that has no line to go to any more: that proves nothing.)
      const red = one.out.includes(`FAIL ${one.only}`) && !one.out.includes('the plant finds its place');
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
function made(also = null, mass = true) {
  const e = engine((file, given) => {
    const name = file.replace(/\\/g, '/');
    let source = given;
    if (also !== null) source = also(name, source);
    if (plant === undefined || !name.endsWith(`cyclical/${plant[0]}`)) return source;
    assert.ok(source.includes(plant[1]), 'the plant finds its place');
    return source.split(plant[1]).join(plant[2]);
  });
  const law = e.lib('cyclical/drawing-in.ts');
  [law.DRAWN.from, law.MASS.on] = [0, mass];
  e.lib('cyclical/one-hole.ts').ONE_HOLE.on = true;
  return e;
}
/** A sky at minute `m` of universe `n`: `how`: its values; `whole`: the whole view. */
function sky(e, n, m, { w = 480, h = 270, whole = false, how = {}, layer = 'off' } = {}) {
  const env = { w, h, pointer: null, solids: [], random: random(7), ground: e.lib('theme.ts').themeGround('signal', true) };
  // (A way of seeing is no setting: the page lays it over them. NATURAL goes by COLOURS TRUE.)
  const seenIn = (through) => ({ ...e.values({ minutes: 10, ...how, ...(through === 'natural' ? { colours: 'true' } : {}) }), ...(through === 'natural' || through === 'off' ? {} : { layer: through }) });
  let values = seenIn(layer);
  const px = new Uint32Array(w * h);
  e.clock.now = e.moment(n, m / 60, 10);
  const state = e.V.surveyEngine.init(env, values);
  if (whole) e.V.surveyEngine.action(state, 'survey', values, { ...env, still: true });
  const seen = (at, through) => { e.clock.now = e.moment(n, at / 60, 10); values = seenIn(through); e.V.surveyEngine.step(state, values, env); px.fill(0); e.V.surveyEngine.render(state, values, px, e.palette, env); return px; };
  const go = (at) => seen(at, layer);
  go(m);
  return { state, px, go, seen, env, values, w, h };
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

claim('RINGS: each view reads the heat of a ring in its own way', () => {
  const said = [];
  const counts = (px, table) => { const has = new Set(table); let n = 0; for (const p of px) if (has.has(p)) n += 1; return n; };
  for (const layer of ['heat', 'gases']) {
    const e = made(null, false);
    const { HEATED } = e.lib('cyclical/one-hole.ts');
    const table = e.lib('cyclical/ring-inks.ts').heatsOf(layer, e.palette);
    const plain = [...HEATED.natural].filter((p) => !table.includes(p));
    const own = [...table].filter((p) => !HEATED.natural.includes(p));
    // (A ring is as bright as its hole eats, since 1 January 2027: most of its dots are their heat's colour dimmed toward the page. So a dot is of a run if it lies on the way from the page to a colour of it, within three steps of 255, and not as near to the other run.)
    const M = e.lib('cyclical/one-hole-map.ts');
    const inks = (it) => M.LAST.shown.flatMap((one) => [...(M.tinyDots(it.state.cosmos.cycle, one.id)?.ink ?? [])]);
    const parts = (p) => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
    const offRun = (ink, run, page) => {
      const [c, g] = [parts(ink), parts(page)];
      let least = Infinity;
      for (const p of run) {
        const way = parts(p).map((v, k) => v - g[k]);
        const t = Math.min(1, Math.max(0, way.reduce((sum, v, k) => sum + v * (c[k] - g[k]), 0) / Math.max(1e-9, way.reduce((sum, v) => sum + v * v, 0))));
        least = Math.min(least, Math.hypot(...way.map((v, k) => c[k] - g[k] - v * t)));
      }
      return least;
    };
    const ofRun = (list, run, other, page) => list.filter((ink) => offRun(ink, run, page) < 3 && offRun(ink, other, page) > 6).length;
    let [theirs, orange, seen] = [0, 0, 0];
    for (const whole of [false, true]) {
      const it = sky(e, 456, 33, { layer, whole, w: 600, h: 338 });
      for (let k = 1; k <= 4; k += 1) it.go(33 + k / 300);
      const dots = inks(it);
      theirs += ofRun(dots, [...table], [...HEATED.natural], it.env.ground);
      orange += counts(dots, plain) + counts(it.px, plain);
      seen += counts(it.px, own);
    }
    assert.ok(theirs > 1000 && seen > 20, `${layer}: only ${theirs} dots in its own run, ${seen} cells of the picture at their full light`);
    assert.equal(orange, 0, `${layer}: ${orange} cells in the plain run`);
    said.push(`${layer} ${theirs} cells`);
  }
  // (Off and in NATURAL: beside an engine that knows of no views here.)
  let same = 0;
  for (const layer of ['off', 'natural']) {
    const no = (name, source) => (name.endsWith('cyclical/sim.ts') ? source.replace('  if (ONE_HOLE.on) seeRings(palette);\n', '') : source);
    const [it, never] = [sky(made(null, false), 456, 33, { layer, w: 600, h: 338 }), sky(made(no, false), 456, 33, { layer, w: 600, h: 338 })];
    for (let k = 1; k <= 6; k += 1) {
      const [px, was] = [it.go(33 + k / 300), never.go(33 + k / 300)];
      assert.equal(px.reduce((sum, p, i) => sum + (p === was[i] ? 0 : 1), 0), 0, `${layer}: another picture`);
      same += 1;
    }
  }
  // (Looked through HEAT and back, within one step of the tiny rings: none of them keeps a colour of it.)
  const e = made(null, false);
  const map = e.lib('cyclical/one-hole-map.ts');
  const { HEATED } = e.lib('cyclical/one-hole.ts');
  const hot = new Set([...e.lib('cyclical/ring-inks.ts').heatsOf('heat', e.palette)].filter((p) => !HEATED.natural.includes(p)));
  const it = sky(e, 456, 33.0002, { w: 600, h: 338 });
  const kept = () => map.LAST.shown.reduce((sum, one) => sum + [...(map.tinyDots(it.state.cosmos.cycle, one.id)?.ink ?? [])].filter((p) => hot.has(p)).length, 0);
  it.seen(33.0003, 'heat');
  // (Their hottest dots alone: a cooler one has its galaxy's own colour in it. At this minute a few dozen.)
  assert.ok(kept() > 20, `HEAT is seen in the tiny rings (${kept()} dots)`);
  it.seen(33.0004, 'off');
  assert.equal(kept(), 0, `${kept()} dots of the tiny rings still have HEAT's colours`);
  return `${said.join(', ')}, none in the plain one; off and NATURAL: ${same} pictures as they were; nothing of HEAT is left when it is gone`;
});
