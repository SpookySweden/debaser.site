/**
 * THE NEW ENDING (`MASS.on` with `ONE_HOLE.on`) in the other ways of looking at the map (docs/lanes/one-hole/FEEDBACK.md, 26 December, 7 to 9), by the site's own code:
 *   PANES: PARALLEL's four panes, the first at 42:12, 43:00, 44:12 and 48:36: each is drawn as if its own moment alone said whether the map goes round;
 *   RINGS: the rings of today's map in HEAT and GASES: every star that glows does so in that view's own run and none in the plain one's; in NATURAL and without a view every picture is as it was, and so it is again after HEAT was looked through;
 *   DUST: the new ending in HEAT and GASES has none of the plain picture's blue dust and none of its pale points, in the picture's own lines and in the helpers' alike; NATURAL and off as they were;
 * Plants (each must fail its own claim). Run: node Temp/check-omega-ending-ways.cjs
 */
'use strict';
const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { engine, random } = require('./THE-VIEW/load.cjs');
const PLANTS = {
  "the first pane's sheet for all": ['sim.ts', '    SHEET.flat = pane.rails.flat === true;\n', '', 'PANES'],
  'orange in every view': ['sim.ts', '  if (ONE_HOLE.on) seeRings(palette);\n', '', 'RINGS'],
  'the dust stays blue': ['mass-draw.ts', "if (layer === 'heat' || layer === 'gases') {", 'if (false) {', 'DUST'],
  'the last points stay': ['mass-draw.ts', 'dull: mix(ground, run[0], 0.45), place: 0 }', 'dull: mix(ground, run[0], 0.45), place: pixel(190, 208, 255) }', 'DUST'],
  'the tiny rings keep the last view': ['one-hole-map.ts', 'ask.ground, ask.palette, ask.layer]', 'ask.ground, ask.palette]', 'RINGS'],
};
const NAMES = ['PANES', 'RINGS', 'DUST'];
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
    let [theirs, orange] = [0, 0];
    for (const whole of [false, true]) {
      const it = sky(e, 456, 33, { layer, whole, w: 600, h: 338 });
      for (let k = 1; k <= 4; k += 1) it.go(33 + k / 300);
      theirs += counts(it.px, own);
      orange += counts(it.px, plain);
    }
    assert.ok(theirs > 100, `${layer}: only ${theirs} cells in its own run`);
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
  assert.ok(kept() > 100, 'HEAT is seen in the tiny rings');
  it.seen(33.0004, 'off');
  assert.equal(kept(), 0, `${kept()} dots of the tiny rings still have HEAT's colours`);
  return `${said.join(', ')}, none in the plain one; off and NATURAL: ${same} pictures as they were; nothing of HEAT is left when it is gone`;
});

/** Both helper threads of the ending, each with an engine of its own, answering before the next picture. */
function helped(e) {
  const line = [];
  const [dust, rings] = [['mass-dust-helper', 'dustThread'], ['mass-rings-helper', 'ringsThread']].map(([file, name]) => e.lib(`cyclical/${file}.ts`)[name]);
  const ready = e.lib('cyclical/mass-rings-helper.ts');
  const real = ready.ringsReady;
  const taken = { rings: 0 };
  ready.ringsReady = (...given) => { const got = real(...given); if (got) taken.rings += 1; return got; };
  const thread = (hand) => () => { const it = { onmessage: null, onerror: null, terminate() { line.length = 0; }, postMessage(said) { const mine = structuredClone(said); line.push(() => it.onmessage?.({ data: hand(mine) })); } }; return it; };
  dust.start = thread(engine().lib('cyclical/mass-dust-hand.ts').dustHand());
  rings.start = thread(engine().lib('cyclical/mass-rings-hand.ts').ringsHand());
  return { between: () => { for (const job of line.splice(0)) job(); }, taken };
}
claim('DUST: the ending in the colours of each view', () => {
  const said = [];
  // (The plain picture's own colours: its dust's four blue tones, and its pale points. It has thousands of them.)
  for (const layer of ['off', 'heat', 'gases']) for (const m of [46, 48.5, 50.1]) for (const help of [false, true]) {
    const e = made();
    const threads = help ? { at: e } : null;
    const it = sky(e, 456, m, { layer, whole: true, w: 600, h: 338 });
    // (The engines of the threads are made last: the loader's own is that of the engine made last.)
    const hands = threads === null ? null : helped(e);
    for (let k = 1; k <= 14; k += 1) { hands?.between(); it.go(m + k / 600); }
    if (hands !== null) assert.ok(hands.taken.rings > 5, `the rings' helper was taken ${hands.taken.rings} times`);
    const { mix, pixel, dye } = e.lib('engine.ts');
    const page = it.env.ground;
    const dust = mix(dye(e.palette, 'royal-blue'), dye(e.palette, 'orchid'), 0.25);
    const plain = new Set([...[1, 2, 3, 4].map((n) => mix(page, dust, 0.125 * n)), mix(page, pixel(190, 208, 255), 0.95)]);
    let [cells, lit] = [0, 0];
    for (const p of it.px) if (p !== 0 && p !== page && (p & 0xffffff) !== 0) { lit += 1; if (plain.has(p)) cells += 1; }
    assert.ok(lit > 4000, `${layer} at ${clock(m)}: only ${lit} cells lit`);
    if (layer === 'off') { assert.ok(cells > 1000, `the plain picture has only ${cells} of them`); continue; }
    assert.equal(cells, 0, `${layer} at ${clock(m)}${help ? ' with the helpers' : ''}: ${cells} of ${lit} cells have the plain picture's blue`);
    said.push(lit);
  }
  return `none of ${said.reduce((a, b) => a + b, 0)} lit cells has the plain picture's blue, with the helpers or without`;
});
