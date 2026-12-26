/**
 * THE NEW ENDING (`MASS.on` with `ONE_HOLE.on`) in the other ways of looking at the map (docs/lanes/one-hole/FEEDBACK.md, 26 December, 7 to 9), by the site's own code:
 *   PANES: PARALLEL's four panes, the first at 42:12, 43:00, 44:12 and 48:36: each is drawn as if its own moment alone said whether the map goes round;
 *   RINGS: the rings of today's map in HEAT and GASES: every star that glows does so in that view's own run and none in the plain one's; in NATURAL and without a view every picture is as it was, and so it is again after HEAT was looked through;
<<<<<<< HEAD
 *   DUST: the new ending in HEAT and GASES has none of the plain picture's blue dust and none of its pale points, in the picture's own lines and in the helpers' alike; NATURAL and off as they were;
 *   WEIGHT: at 46:00, 49:00 and 50:12, resting and whole, the dark from the left and from the right: no cell has a colour that is not on WEIGHT's scale, all of the dark is at its top, every hole is as well and lies in something lighter, and no helper is asked;
 *   PASSES: in WEIGHT nothing comes or goes at once, at the turn (36:00), nor as the last of it goes (to POINT B);
 *   READY: what is practised before the turn leaves nothing behind: from 34:47 to 36:00 every picture is the one without it, cell for cell, and the helpers are asked before 36:00;
 *   TURN: at 36:00 the picture goes on: from the last before it to the first after it hardly more changes than anywhere, resting, whole and near; with the old haze still there, and gone by 36:42;
 *   THREADS: one step in, the web's threads go on at 36:00 as they were, and one of them followed from 42:00 to 47:12 never breaks; in the opening and the whole view every picture is as without them, cell for cell;
 *   AGAIN: a helper that was lost, answered, was lost, answered and was lost is asked again; one lost twice with no answer between is not;
=======
>>>>>>> origin/main
 * Plants (each must fail its own claim). Run: node Temp/check-omega-ending-ways.cjs
 */
'use strict';
const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { engine, random } = require('./THE-VIEW/load.cjs');
const PLANTS = {
  "the first pane's sheet for all": ['sim.ts', '    SHEET.flat = pane.rails.flat === true;\n', '', 'PANES'],
  'orange in every view': ['sim.ts', '  if (ONE_HOLE.on) seeRings(palette);\n', '', 'RINGS'],
<<<<<<< HEAD
  'the dust stays blue': ['mass-draw.ts', "if (layer === 'heat' || layer === 'gases') {", 'if (false) {', 'DUST'],
  'the last points stay': ['mass-draw.ts', 'dull: mix(ground, run[0], 0.45), place: 0 }', 'dull: mix(ground, run[0], 0.45), place: pixel(190, 208, 255) }', 'DUST'],
  'the light on the scale': ['sim.ts', "  const weighs = SEEING.layer === 'weight';\n  if (weighs) {", "  const weighs = false;\n  if (SEEING.layer === 'weight') { drawMass(pixels, w, h, low, cycle, trueRails(rails), ask, palette, state.ground, env.still === true, own); weighLight(pixels, w, palette, state.ground); } else if (weighs) {", 'WEIGHT'],
  'the practice stays': ['sim.ts', '    state.rails = rails;\n    MASS_K.is = k;', '    MASS_K.is = k;', 'READY'],
  'the new dust at once': ['mass-draw.ts', 'turns[row + x] >= come ? old : fresh', 'fresh', 'TURN'],
  'its neighbours at once': ['mass-draw.ts', '  if (comes !== undefined) goesRound(pixels, w, h, view, comes);\n', '', 'TURN'],
  'loose grains near by': ['mass-weave.ts', '(WEAVE.on ? soft(', '(WEAVE.on && false ? soft(', 'THREADS'],
  'threads in every view': ['mass-weave.ts', 'from: 1.5, whole: 2.6', 'from: 0.5, whole: 2.6', 'THREADS'],
  'read a step aside': ['mass-weave.ts', 'colD[a] = colK[a] * s;', 'colD[a] = 1;', 'THREADS'],
  'never forgiven': ['mass-rings-helper.ts', '  failed = 0;\n  const at', '  const at', 'AGAIN'],
  'nor the dust': ['mass-dust-helper.ts', '  failed = 0;\n  // (The one before', '  // (The one before', 'AGAIN'],
  'all gone at once': ['mass-weigh.ts', '/ 16 < gone) pixels[i] = 0;', '/ 16 < gone - 9) pixels[i] = 0;', 'PASSES'],
  'the tiny rings keep the last view': ['one-hole-map.ts', 'ask.ground, ask.palette, ask.layer]', 'ask.ground, ask.palette]', 'RINGS'],
};
const NAMES = ['PANES', 'RINGS', 'DUST', 'WEIGHT', 'PASSES', 'READY', 'TURN', 'THREADS', 'AGAIN'];
=======
  'the tiny rings keep the last view': ['one-hole-map.ts', 'ask.ground, ask.palette, ask.layer]', 'ask.ground, ask.palette]', 'RINGS'],
};
const NAMES = ['PANES', 'RINGS'];
>>>>>>> origin/main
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
<<<<<<< HEAD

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

claim('WEIGHT: a map of what weighs, and none of the light', () => {
  const said = [];
  for (const n of [456, 458]) for (const m of [46, 49, 50.2]) for (const whole of [false, true]) {
    const e = made();
    const X = e.lib('cyclical/mass-holes.ts');
    const map = e.lib('cyclical/one-hole-map.ts');
    let asked = 0;
    for (const [file, name] of [['mass-dust-helper', 'dustThread'], ['mass-rings-helper', 'ringsThread']]) e.lib(`cyclical/${file}.ts`)[name].start = () => { asked += 1; return { postMessage() {}, terminate() {} }; };
    const it = sky(e, n, m, { layer: 'weight', whole, w: 600, h: 338 });
    for (let k = 1; k <= 4; k += 1) it.go(m + k / 600);
    const { px, w, h } = it;
    const what = `universe ${n} at ${clock(m)}, ${whole ? 'whole' : 'resting'}`;
    const tones = e.lib('seeing/weigh-web.ts').weightInks(e.palette, it.env.ground);
    const top = tones[tones.length - 1];
    const step = new Map([...tones].map((ink, k) => [ink, k]));
    step.set(0, 0);
    const side = e.lib('cyclical/drawing-in.ts').massSide(it.state.cosmos.cycle);
    const at = (x, y) => step.get(px[y * w + (side === 1 ? x : w - 1 - x)]);
    assert.ok(px.every((p) => step.has(p)), `${what}: a colour that is not on the scale`);
    // The dark: all it is up to its edge in each row.
    let [dark, off, sum, others] = [0, 0, 0, 0];
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
      if (x + 0.5 < X.line[y] - 0.5) { dark += 1; if (at(x, y) !== tones.length - 1) off += 1; } else { others += 1; sum += at(x, y); }
    }
    assert.equal(off, 0, `${what}: ${off} of the dark's ${dark} cells are not at the top`);
    if (m > 46.5) assert.ok(dark > w * h * 0.25, `${what}: the dark is only ${dark} cells`);
    assert.ok(sum / others < (tones.length - 1) * 0.6, `${what}: the rest is as heavy as the dark`);
    // The holes: each at the top, and what lies round it (between 1.3 and 1.8 of its half widths off) lighter in the middle.
    let holes = 0;
    for (const one of map.LAST.shown) for (const d of one.discs) {
      if (one.near > 0 || d.r < 2 || d.x - 2 * d.r < 0 || d.x + 2 * d.r > w || d.y - 2 * d.r < 0 || d.y + 2 * d.r > h) continue;
      let [mine, all, round, many] = [0, 0, 0, 0];
      for (let y = Math.floor(d.y - 2 * d.r); y <= d.y + 2 * d.r; y += 1) for (let x = Math.floor(d.x - 2 * d.r); x <= d.x + 2 * d.r; x += 1) {
        const far = Math.hypot(x + 0.5 - d.x, y + 0.5 - d.y) / d.r;
        const v = step.get(px[y * w + x]);
        if (far < 0.8) { all += 1; if (v === tones.length - 1) mine += 1; } else if (far > 1.3 && far < 1.8) { round += v; many += 1; }
      }
      assert.equal(mine, all, `${what}: a hole of ${d.r.toFixed(0)} cells has ${all - mine} cells under the top`);
      // (Two close together lie in each other's round.)
      const alone = !map.LAST.shown.some((o) => o !== one && o.discs.some((q) => Math.hypot(q.x - d.x, q.y - d.y) < 2 * d.r + q.r)) && one.discs.length === 1;
      if (alone) assert.ok(round / many < (tones.length - 1) * 0.8, `${what}: a hole of ${d.r.toFixed(0)} cells in as heavy a round`);
      holes += 1;
    }
    assert.ok(holes > 0 || m > 50, `${what}: no hole was looked at`);
    assert.equal(asked, 0, `${what}: a helper was asked`);
    said.push(holes);
  }
  return `${said.length} pictures of two universes, ${said.reduce((a, b) => a + b, 0)} holes and the whole of the dark at the top, nothing off the scale`;
});

claim('PASSES: in WEIGHT nothing comes or goes at once', () => {
  const said = [];
  for (const whole of [false, true]) for (const [from, to] of [[35.97, 36.12], [50.9, 51.02]]) {
    const it = sky(made(), 456, from, { layer: 'weight', whole });
    let [was, most, when] = [null, 0, 0];
    for (let m = from; m < to; m += 1 / 600) {
      const px = it.go(m).slice();
      if (was !== null) { let n = 0; for (let i = 0; i < px.length; i += 1) if (px[i] !== was[i]) n += 1; if (n > most) [most, when] = [n, m]; }
      was = px;
    }
    const share = (100 * most) / was.length;
    assert.ok(share < 14, `${share.toFixed(0)} in 100 of the picture change at once at ${Math.floor(when)}:${((when % 1) * 60).toFixed(1)}`);
    said.push(`${clock(from)} ${share.toFixed(1)}`);
  }
  return `at the most so many in 100 cells from one picture to the next: ${said.join(', ')}`;
});

claim('READY: what is practised leaves nothing behind', () => {
  let n = 0;
  for (const whole of [false, true]) {
    const never = (name, source) => { if (!name.endsWith('cyclical/sim.ts')) return source; assert.ok(source.includes('from: 12, last: 1')); return source.replace('from: 12, last: 1', 'from: 0, last: 1'); };
    const [e, other] = [made(), made(never)];
    const [it, plain] = [sky(e, 456, 34.79, { whole }), sky(other, 456, 34.79, { whole })];
    for (let m = 34.79; m < 36; m += 1 / 300) {
      const [px, was] = [it.go(m), plain.go(m)];
      let apart = 0;
      for (let i = 0; i < px.length; i += 1) if (px[i] !== was[i]) apart += 1;
      assert.equal(apart, 0, `at ${clock(m)}, ${whole ? 'whole' : 'resting'}: ${apart} cells are others`);
      n += 1;
    }
  }
  // (A page with threads: both are asked before the first picture that needs them.)
  const e = made();
  let first = { dust: null, rings: null };
  let now = 0;
  for (const [file, name, what] of [['mass-dust-helper', 'dustThread', 'dust'], ['mass-rings-helper', 'ringsThread', 'rings']]) e.lib(`cyclical/${file}.ts`)[name].start = () => ({ postMessage() { first[what] ??= now; }, terminate() {} });
  const it = sky(e, 456, 34.7);
  for (let m = 34.7; m < 36.003; m += 1 / 600) { now = m; it.go(m); }
  assert.ok(first.rings !== null && first.rings < 35 && first.dust !== null && first.dust < 36, `the rings' helper asked at ${first.rings}, the dust's at ${first.dust}`);
  return `${n} pictures cell for cell; the rings' helper woken at ${clock(first.rings)}, the dust's asked at ${first.dust.toFixed(3)}`;
});

claim('TURN: the picture goes on at 36:00', () => {
  const luma = (p) => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);
  const said = [];
  for (const [what, z, most] of [['resting', null, 1.2], ['whole', 'whole', 2.4], ['near', 0.6, 1.2]]) {
    const it = sky(made(), 456, 35.95, { whole: z === 'whole' });
    if (typeof z === 'number') { const { root } = it.state.cosmos; root.cam = { x: 0.5, y: 0.25, z, lift: 0 }; root.camTo = { ...root.cam }; root.roamed = true; }
    const { ground } = it.env;
    let [was, at, usual] = [null, 0, 0];
    for (let k = 0; k < 60; k += 1) {
      const m = 35.95 + (k + 0.5) / 600;
      const px = it.go(m).slice();
      if (was !== null) {
        let n = 0;
        for (let i = 0; i < px.length; i += 1) if (px[i] !== was[i] && Math.abs(luma(px[i] || ground) - luma(was[i] || ground)) > 30) n += 1;
        if (m > 36 && m < 36 + 1 / 600) at = n; else usual = Math.max(usual, n);
      }
      was = px;
    }
    const share = (v) => (100 * v) / was.length;
    assert.ok(share(at) < most, `${what}: ${share(at).toFixed(1)} in 100 cells change clearly at 36:00, elsewhere at the most ${share(usual).toFixed(1)}`);
    said.push(`${what} ${share(at).toFixed(2)} (elsewhere at the most ${share(usual).toFixed(2)})`);
  }
  return `cells in 100 that change clearly from the last picture before to the first after: ${said.join(', ')}`;
});


claim('THREADS: near by the web keeps them', () => {
  const luma = (p) => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);
  // (The wide views: beside an engine that knows of no threads.)
  let same = 0;
  for (const whole of [false, true]) for (const m of [36.3, 44, 47.8]) {
    const none = (name, source) => (name.endsWith('cyclical/mass-weave.ts') ? source.replace('  on: true,', '  on: false,') : source);
    const [it, other] = [sky(made(), 456, m, { whole }), sky(made(none), 456, m, { whole })];
    for (let k = 1; k <= 4; k += 1) {
      const [a, b] = [it.go(m + k / 600), other.go(m + k / 600)];
      let apart = 0;
      for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) apart += 1;
      assert.equal(apart, 0, `${whole ? 'whole' : 'resting'} at ${clock(m)}: ${apart} cells are others than without threads`);
      same += 1;
    }
  }
  const near = (e, m, x, y) => {
    const it = sky(e, 456, m, { w: 440, h: 246 });
    const { root } = it.state.cosmos;
    root.cam = { x, y, z: 1, lift: 0 };
    root.camTo = { ...root.cam };
    root.roamed = true;
    return it;
  };
  // (At 36:00.)
  // (With nothing bent: a great hole moves the light of a thread behind it.)
  const straight = (name, source) => { if (!name.endsWith('cyclical/one-hole-map.ts')) return source; assert.ok(source.includes('if (l.r >= 1) eachWay(')); return source.replace('if (l.r >= 1) eachWay(', 'if (l.r >= 1e9) eachWay('); };
  const e = made(straight);
  const it = near(e, 35.94, 0.5, 0.17);
  const { ground } = it.env;
  let [was, at] = [null, 0];
  for (let k = 0; k < 40; k += 1) {
    const m = 35.95 + (k + 0.5) / 600;
    const px = it.go(m).slice();
    if (was !== null && m > 36 && m < 36 + 1 / 600) for (let i = 0; i < px.length; i += 1) if (px[i] !== was[i] && Math.abs(luma(px[i] || ground) - luma(was[i] || ground)) > 30) at += 1;
    was = px;
  }
  assert.ok(at < was.length * 0.012, `${at} of ${was.length} cells change clearly at 36:00`);
  // (Points along one thread, and where the law has them later: worked out here, forward.)
  const D = e.lib('cyclical/drawing-in.ts');
  const X = e.lib('cyclical/mass-holes.ts');
  const M = e.lib('cyclical/one-hole-map.ts');
  const side = D.massSide(it.state.cosmos.cycle);
  const view = () => M.LAST.ask.s;
  const thread = (p) => { const [r, g, b] = [p & 255, (p >>> 8) & 255, (p >>> 16) & 255]; return p !== 0 && p !== ground && luma(p) > 14 && luma(p) < 75 && (b > r || r > 1.6 * g); };
  const where = (sky2, m, x, y) => {
    const s = view();
    const { root } = sky2.state.cosmos;
    const low = { s, ox: root.cam.x * s - 220, oy: root.cam.y * s - 123 };
    const now = X.nowOf(sky2.state.cosmos.cycle, m / 60, 440, low);
    const far = D.massFar(side, x);
    const r = D.fallen(far, now.t);
    const a = r * s + now.at;
    return { x: side === 1 ? a : 440 - a, y: (((y - 0.25) * r) / far) * s + now.down, v: X.through(now, r) };
  };
  const last = it.go(36.02);
  const points = [];
  const s0 = view();
  for (let x = 0.45; x < 0.6; x += 0.004) {
    const col = Math.floor((x - 0.5) * s0 + 220);
    const rows = [];
    for (let y = 40; y < 200; y += 1) if (thread(last[y * 440 + col])) rows.push(y);
    if (rows.length < 3) continue;
    // (The thickest place of that column.)
    const best = rows.reduce((top, y) => { const n = rows.filter((q) => Math.abs(q - y) < 5).length; return n > top[0] ? [n, y] : top; }, [0, 0]);
    if (best[0] >= 4) points.push([x, (best[1] + 0.5 - 123) / s0 + 0.17]);
  }
  assert.ok(points.length >= 15, `only ${points.length} points of a thread`);
  let [asked, there] = [0, 0];
  for (const m of [42, 43, 44, 45, 46, 47, 47.2]) {
    // (The camera goes along with its middle.)
    const probe = near(e, m, 0.5, 0.2);
    const [px0, py0] = points[points.length >> 1];
    const first = where(probe, m, px0, py0);
    const { root } = probe.state.cosmos;
    root.cam = { x: root.cam.x + (first.x - 220) / view(), y: root.cam.y + (first.y - 123) / view(), z: 1, lift: 0 };
    root.camTo = { ...root.cam };
    let px = null;
    for (let k = 1; k <= 50; k += 1) px = probe.go(m + k / 1200);
    let [mine, all] = [0, 0];
    for (const [x, y] of points) {
      const p = where(probe, m + 50 / 1200, x, y);
      if (!(p.x > 6 && p.x < 434 && p.y > 6 && p.y < 240) || p.v > 0.1) continue;
      all += 1;
      // (A thread and not a grain or two: of the 63 cells about it at the least eight.)
      let lit = 0;
      for (let b = -4; b <= 4; b += 1) for (let a = -3; a <= 3; a += 1) if (thread(px[Math.floor(p.y + b) * 440 + Math.floor(p.x + a)])) lit += 1;
      if (lit >= 8) mine += 1;
    }
    assert.ok(all < 4 || mine >= all * 0.85, `at ${clock(m)} the thread is there at ${mine} of ${all} points`);
    asked += all;
    there += mine;
  }
  assert.ok(asked > 40, `only ${asked} points were on a picture`);
  return `${same} wide pictures as without; ${((100 * at) / was.length).toFixed(2)} in 100 cells change clearly at 36:00; a thread followed from 42:00 to 47:12 is there at ${there} of ${asked} points`;
});

claim('AGAIN: a helper that works again is asked again', () => {
  const e = made();
  for (const [file, name, ask, free, end, answer] of [
    ['mass-dust-helper', 'dustThread', (H) => H.askDust({}, 'k', 0.7, { n: 1, w: 1, h: 1, x: new Float32Array(1), y: new Float32Array(1), in: new Uint8Array(1), by: new Uint8Array(1), falls: new Float32Array(1), num: [] }, 1, new Uint32Array(1), [0]), 'dustFree', 'endDust', { layer: new Uint32Array(1), x: new Float32Array(1), y: new Float32Array(1), in: new Uint8Array(1), by: new Uint8Array(1) }],
    ['mass-rings-helper', 'ringsThread', (H) => H.askRings({}, 'k', { f: 0.7 }), 'ringsFree', 'endRings', { of: new Int32Array(0) }],
  ]) {
    const H = e.lib(`cyclical/${file}.ts`);
    let [it, id] = [null, 0];
    H[name].on = true;
    H[name].start = () => (it = { onmessage: null, onerror: null, terminate() {}, postMessage(said) { id = said.id; } });
    const [lost, heard] = [() => { ask(H); it.onerror({ preventDefault() {} }); }, () => { ask(H); it.onmessage({ data: { ...answer, id } }); }];
    lost(); heard(); lost(); heard(); lost();
    assert.equal(H[free](), true, `${file}: not asked again though it had answered`);
    heard();
    lost(); lost();
    assert.equal(H[free](), false, `${file}: asked on and on`);
    H[end]();
  }
  return 'the dust and the rings alike';
});
=======
>>>>>>> origin/main
