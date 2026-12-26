/**
 * ONE BLACK HOLE, the carry-on (docs/lanes/one-hole/FEEDBACK.md, 25 December): the ring's pieces, small rings, the great dark that grows, and THE BLOCK. Universe 456, by the site's own code:
 *   TURNS: the ring is SEEN to turn: what moves in its light, against its light, is well over what it was before the pieces (0.27 at 60 cells; at 18 it was 0.37, but that was single dots blinking), and it is as full;
 *   SMALL: at 6 and 18 cells a ring has light all round it at every moment (36 parts: 80 and 90 in 100), and is quiet: far fewer of its lit cells come or go in one picture than single dots had (36 and 66 in 100);
 *   PIECES: a piece that comes in and one that ends: no galaxy's light changes by more than a set share of its most from one picture to the next (30 a second);
 *   GROWS: from 48:00 to 50:36 the edge never goes back on the picture, never leaps, and there is no corner where the view goes over to it;
 *   THE WAY: at 49:36 and 50:12, in the resting view and the whole one, galaxies are on the picture in each fifth of the band, the gold one too;
 *   ONE STAGE: the same galaxy is at the same stage at the same moment in both views;
 *   LETS GO: what a hole bends comes back to its place over more than a second as the dark takes the hole, never at once;
 *   NECK: where a hole goes in the dark swells out round, with no ruled piece (no more than 30 rows one above the other at 49:36, resting);
 *   BESIDE: a hole that all but touches the dark where that is swollen towards another one is reached for as well: the dark takes notice of it before it stands against it;
 *   NO NAME: while the map is drawn out no name comes up by itself;
 *   AT REST: the tiny rings of the resting map, worked out every third picture, are never behind by more than what moves in two pictures, and on another view they are its own at once;
 *   BY TURNS: at rest no picture works out more than a third of the tiny rings and one, from the start and after a roll in and out: the work never comes in one lump;
 *   BOXES: bending box by box gives the picture that bending all of it gives, cell for cell;
 *   BLOCK: with THE DRAWING OUT a place has the same date at every depth (x 0.5: 47:57).
 * Plants (each must fail its own claim). Run: node Temp/check-omega-one-hole-dark.cjs
 */
'use strict';
const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { engine, random } = require('./THE-VIEW/load.cjs');
const PLANTS = {
  'no pieces': ['one-hole.ts', 'share: 0.7, many', 'share: 0, many', /TURNS/],
  'single dots again': ['one-hole.ts', 'const LEAST_STROKE = 0.12', 'const LEAST_STROKE = 9', /SMALL/],
  'as few as there were': ['one-hole.ts', 'strokes: 0.45, always: 100', 'strokes: 0.9, always: 10', /SMALL/],
  'gone at once': ['one-hole.ts', 'light = soft((life - age) / (0.1 * life));', 'light = 1;', /PIECES/],
  'the edge is held': ['drawing-out.ts', 'to: 0.425', 'to: 0.2', /GROWS/],
  'the band as it was': ['mass-holes.ts', 'wide: BAND_OUT.wide * c01', 'wide: 0.9 * BAND_OUT.wide * edge * c01', /THE WAY/],
  'a band for each view': ['mass-holes.ts', 'wide: BAND_OUT.wide * c01', 'wide: (300 / s) * BAND_OUT.wide * c01', /ONE STAGE/],
  'the bend by nearness': ['mass-holes.ts', 'const bend = 1 - soft((since + LETS_GO.before) / (LETS_GO.before + LETS_GO.after));', 'const bend = 1 - 0.8 * near;', /LETS GO/],
  'the neck cut off': ['mass-draw.ts', 'Math.max(line[y], ...row.map((d) => d.x + d.r)) + 1 + swells)', 'Math.max(line[y], ...row.map((d) => d.x + d.r)) + 1)', /NECK/],
  'the straight edge only': ['mass-holes.ts', 'darks.forEach((d, k) => (d.near = near[k]));', '', /BESIDE/],
  'a name by itself': ['light-way.ts', 'if (massAt(state.cycle.n, state.rails.f)) return;', '', /NO NAME/],
  'tiny rings that stand still': ['one-hole-map.ts', 'each: 3, within: 0.07', 'each: 40, within: 9', /AT REST/],
  'all in one picture': ['one-hole-map.ts', '(tinies.picture + one.id) % TINY.each === 0', 'tinies.picture % TINY.each === 0', /BY TURNS/],
  'a box too small': ['one-hole.ts', 'SUMS.boxes.push(a0, a1, b0, b1);', 'SUMS.boxes.push(a0, a1 - 1, b0, b1);', /BOXES/],
  'no dark in the block': ['block-dark.ts', 'coast.side !== undefined ? edgeDateAt(coast, x, y) : ', '', /BLOCK/],
};
const NAMES = ['TURNS', 'SMALL', 'PIECES', 'GROWS', 'THE WAY', 'ONE STAGE', 'LETS GO', 'NECK', 'BESIDE', 'NO NAME', 'AT REST', 'BY TURNS', 'BOXES', 'BLOCK'];
const plant = PLANTS[process.env.DARK_PLANT ?? ''];
if (process.env.DARK_CHILD === undefined) {
  const run = (name, only) => new Promise((done) => execFile(process.execPath, [__filename], { env: { ...process.env, DARK_CHILD: only, DARK_PLANT: name }, encoding: 'utf8', maxBuffer: 1 << 26 }, (error, out, err) => done({ name, only, code: error ? 1 : 0, out: `${out}${err}` })));
  (async () => {
    const jobs = [...NAMES.map((n) => ['', n]), ...Object.entries(PLANTS).map(([name, p]) => [name, NAMES.find((n) => p[3].test(n))])];
    const all = [];
    await Promise.all(Array.from({ length: 4 }, async () => { while (jobs.length > 0) all.push(await run(...jobs.shift())); }));
    let missed = 0;
    for (const one of all) {
      if (one.name === '') { process.stdout.write(one.out); missed += one.code; continue; }
      const red = one.out.includes(`FAIL ${one.only}`);
      if (!red) missed += 1;
      console.log(`  ${red ? 'red ' : 'MISS'} plant ${one.name}: ${one.out.trim().slice(0, 170)}`);
    }
    if (missed === 0) console.log(`check-omega-one-hole-dark: green, and ${Object.keys(PLANTS).length} plants red`);
    process.exit(missed === 0 ? 0 : 1);
  })();
  return;
}
/** (The holes by the dark's edge in the picture last drawn, told for BESIDE.) */
const told = (source) => { const end = 'return { ask, shown, bents: behindsOf(ask, shown), darks, marks };'; assert.ok(source.includes(end)); return source.replace(end, `globalThis.DARKS = darks; ${end}`); };
const e = engine((file, given) => {
  const source = file.replace(/\\/g, '/').endsWith('cyclical/mass-holes.ts') ? told(given) : given;
  if (plant === undefined || !file.replace(/\\/g, '/').endsWith(`cyclical/${plant[0]}`)) return source;
  assert.ok(source.includes(plant[1]), 'the plant finds its place');
  return source.split(plant[1]).join(plant[2]);
});
const [O, M, D, V, X, R, B] = ['one-hole', 'one-hole-map', 'drawing-in', 'drawing-out', 'mass-holes', 'rails', 'block-dark'].map((f) => e.lib(`cyclical/${f}.ts`));
D.DRAWN.from = 0;
D.MASS.on = true;
O.ONE_HOLE.on = true;
const claim = (name, fn) => {
  if (process.env.DARK_CHILD !== name.split(':')[0]) return;
  try { console.log(`  ok   ${name}: ${fn()}`); } catch (error) { console.log(`  FAIL ${name}: ${String(error.message).split('\n')[0]}`); process.exitCode = 1; }
};
const N = 456;
const clock = (m) => `${Math.floor(m)}:${String(Math.round((m % 1) * 60)).padStart(2, '0')}`;
const TURN = 36;
/** A hole that takes a galaxy every two seconds. */
const steady = (r, stay) => Array.from({ length: 57 }, (_, k) => {
  const id = 1000 + k * 7 + 3;
  const heavy = O.weightOf(id);
  return { id, at: -92 + k * 1.95, fall: 7, dx: 6.3 * r * O.cosTurn(O.luck(k, 3, 1)), dy: 6.3 * r * O.sinTurn(O.luck(k, 3, 1)), size: r / 6, flat: 0.5, inks: [0xffbeecff, 0xff4ab0ee, 0xff3c78d6], stars: Math.max(6, stay * heavy + 1), stay: stay * heavy, beam: 0 }; // (Six at the least go in to be seen, as on the map.)
});
/** (As many stars for each as the map gives.) */
const roomFor = (r) => (0.93 * O.roomIn(r, O.planeOf(11))) / (85 / 1.95 + 36);
const ring = (hole, meals, t) => { O.DOTS.n = 0; for (const meal of meals) O.starsOf(hole, meal, t, 600); return O.DOTS; };

claim('TURNS: the ring is seen to turn, and is full', () => {
  const said = [];
  for (const [r, stay, least, full] of [[30, 240, 0.47, 2300], [9, roomFor(9), 0.48, 200]]) {
    const [meals, plane, rows] = [steady(r, stay), O.planeOf(11), []];
    let lit = 0;
    for (let t = 2; t < 6; t += 0.1) {
      const dots = ring({ x: 0, y: 0, r, plane }, meals, t);
      const [row, seen] = [new Float64Array(72), new Map()];
      for (let n = 0; n < dots.n; n += 1) {
        const [x, y, p] = [Math.floor(dots.x[n]), Math.floor(dots.y[n]), dots.ink[n]];
        if (Math.hypot(x, y) > r * O.roomAt(r) * 4.2) continue;
        const v = dots.light[n] * (0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255));
        if (v > (seen.get(x * 4096 + y)?.[0] ?? 0)) seen.set(x * 4096 + y, [v, Math.atan2(y + 0.5, x + 0.5)]);
      }
      lit += seen.size / 40;
      for (const [v, a] of seen.values()) row[Math.floor((a / (2 * Math.PI) + 1) * 72) % 72] += v;
      rows.push(row.map((_, k) => [-2, -1, 0, 1, 2].reduce((sum, d) => sum + row[(k + d + 72) % 72], 0) / 5));
    }
    let [left, mean] = [0, 0];
    for (let k = 0; k < 72; k += 1) {
      const own = rows.reduce((sum, row) => sum + row[k], 0) / rows.length;
      mean += own / 72;
      for (const row of rows) left += (row[k] - own) ** 2 / 72 / rows.length;
    }
    const turns = Math.sqrt(left) / mean;
    said.push(`${r * 2} cells ${turns.toFixed(2)}, ${lit.toFixed(0)} lit`);
    assert.ok(turns > least, `${r * 2} cells: ${turns.toFixed(2)}`);
    assert.ok(lit > full, `${r * 2} cells: ${lit.toFixed(0)} cells lit`);
  }
  return said.join('; ');
});

claim('SMALL: a small ring is round and quiet', () => {
  const said = [];
  for (const [r, stay, least, most] of [[3, roomFor(3), 80, 28], [9, roomFor(9), 90, 36]]) {
    const [meals, hole] = [steady(r, stay), { x: 0.5, y: 0.5, r, plane: O.planeOf(11) }];
    let [was, worst, moved, pictures] = [null, 100, 0, 0];
    for (let k = 0; k < 120; k += 1) {
      const dots = ring(hole, meals, 2 + k / 30);
      const [on, round] = [new Set(), new Set()];
      for (let n = 0; n < dots.n; n += 1) {
        const [i, j] = [Math.floor(dots.x[n]), Math.floor(dots.y[n])];
        if (Math.hypot(i, j) > r * O.roomAt(r) * 4.2 || dots.light[n] < 0.1 || (dots.z[n] < 0 && Math.hypot(i, j) < r)) continue;
        on.add(i * 4096 + j);
        round.add(Math.floor((Math.atan2(j, i) / (2 * Math.PI) + 1) * 36) % 36);
      }
      worst = Math.min(worst, (100 * round.size) / 36);
      if (was !== null) { moved += (50 * ([...on].filter((c) => !was.has(c)).length + [...was].filter((c) => !on.has(c)).length)) / Math.max(1, on.size); pictures += 1; }
      was = on;
    }
    said.push(`${r * 2} cells: at the least ${worst.toFixed(0)} in 100 of the way round, ${(moved / pictures).toFixed(0)} in 100 come or go`);
    assert.ok(worst >= least && moved / pictures <= most, said[said.length - 1]);
  }
  return said.join('; ');
});

claim('PIECES: they come and end little by little', () => {
  const hole = { x: 0, y: 0, r: 30, plane: O.planeOf(11) };
  const meals = steady(30, 40).filter((m) => m.stay > 40).slice(0, 8);
  let worst = 0;
  for (const meal of meals) {
    const light = [];
    for (let t = meal.at - 7; t < meal.at + 90; t += 1 / 30) { const dots = ring(hole, [meal], t); let sum = 0; for (let n = 0; n < dots.n; n += 1) sum += dots.light[n]; light.push(sum); }
    const most = Math.max(...light);
    for (let k = 1; k < light.length; k += 1) worst = Math.max(worst, Math.abs(light[k] - light[k - 1]) / most);
    assert.ok(light[light.length - 1] === 0, 'it ends');
  }
  assert.ok(worst < 0.035, `${(worst * 100).toFixed(1)} in 100 of a galaxy's light in one picture: less than a second for all of it`);
  return `at the most ${(worst * 100).toFixed(1)} in 100 of a galaxy's light in one picture (a second for all of it: 3.3), ${meals.length} heavy ones from their first to their last`;
});

claim('GROWS: the dark only ever grows on the picture', () => {
  const at = (m) => 0.5 + D.massEdge((m - TURN) / 60) - V.massMiddle((m - TURN) / 60);
  const step = 1 / 300;
  let [least, most, corner] = [9, 0, 0];
  for (let m = 48; m < 50.6; m += step) { const d = at(m + step) - at(m); least = Math.min(least, d); most = Math.max(most, d); }
  assert.ok(least > -1e-9, `it goes back by ${(-least * 600).toFixed(3)} cells`);
  assert.ok(most * 600 < 0.5, `${(most * 600).toFixed(2)} cells in one picture`);
  for (let m = 47; m < 48; m += step) corner = Math.max(corner, Math.abs(at(m + 2 * step) - 2 * at(m + step) + at(m)));
  assert.ok(corner * 600 < 0.4, `its pace changes by ${(corner * 600).toFixed(2)} cells a picture at once`);
  assert.ok(Math.abs(at(48.4) - 0.325) < 0.01 && Math.abs(at(50.6) - 0.425) < 0.005, `${at(48.4).toFixed(3)} and ${at(50.6).toFixed(3)} of the map in`);
  return `${[48.4, 49.6, 50.2, 50.6].map((m) => `${clock(m)} ${(at(m) * 100).toFixed(1)}`).join(', ')} in 100 of the map; at the most ${(most * 600).toFixed(2)} cells of 600 in one picture, its pace never changes by more than ${(corner * 600).toFixed(2)}`;
});

/** The two views, 600 x 323: the whole map, and the resting one, which shows 0.30 of its width. */
const VIEWS = { resting: { w: 600, h: 323, s: 2000 }, whole: { w: 600, h: 323, s: 600 } };
const lies = ({ w, h, s }) => ({ s, ox: s / 2 - w / 2, oy: (R.H * s) / 2 - h / 2 });
claim('THE WAY: every stage of it is on the picture', () => {
  const cycle = R.makeCycle(0, N, { detail: 'high' });
  const { matter, swallow, by } = cycle;
  const said = [];
  for (const [name, view] of Object.entries(VIEWS)) for (const m of [49.6, 50.2]) {
    const f = m / 60;
    const now = X.nowOf(cycle, f, view.w, lies(view));
    const st = R.stateAt(cycle, f);
    const fifths = [0, 0, 0, 0, 0];
    for (let i = 0; i < matter.n; i += 1) {
      if (by[i] !== D.BY_EDGE) continue;
      for (let row = -4; row <= 4; row += 1) for (let more = -3; more <= 3; more += 1) {
        const Y = st.matterY[i] - R.H / 2 + row * R.H;
        const far = D.massFar(now.side, st.matterX[i]) + X.slide(Y) + more;
        if (far < 3.6 || far > D.MASS.end) continue;
        const r = D.fallen(far, now.t);
        const u = X.through(now, r);
        if (!(u >= 0 && u < 1)) continue;
        const [x, y] = [r * now.s + now.at, ((Y * r) / far) * now.s + now.down];
        if (x >= 0 && x < view.w && y >= 0 && y < view.h) fifths[Math.floor(u * 5)] += 1;
      }
    }
    said.push(`${name} ${clock(m)} ${fifths.join(' ')}`);
    assert.ok(fifths.every((n) => n > 0), `${name}, ${clock(m)}: ${fifths.join(' ')} galaxies from the gold to the last`);
  }
  return said.join('; ');
});

claim('ONE STAGE: in both views at once', () => {
  let n = 0;
  const cycle = R.makeCycle(0, N, { detail: 'low' });
  for (let m = 46; m < 50.6; m += 0.05) {
    const [a, b] = Object.values(VIEWS).map((view) => X.nowOf(cycle, m / 60, view.w, lies(view)));
    for (let r = a.edge; r < a.edge + 0.25; r += 0.01) { assert.ok(Math.abs(X.through(a, r) - X.through(b, r)) < 1e-12, `${clock(m)}: ${X.through(a, r).toFixed(2)} and ${X.through(b, r).toFixed(2)} of the way`); n += 1; }
  }
  return `${n} places alike`;
});

claim('LETS GO: the bend goes little by little', () => {
  const cycle = R.makeCycle(0, N, { detail: 'low' });
  const [w, h] = [600, 323];
  let [worst, when, going, last] = [0, 0, 0, new Map()];
  for (let m = 47.6; m < 50.55; m += 1 / 300) {
    const f = m / 60;
    const now = X.nowOf(cycle, f, w, lies(VIEWS.whole));
    const { shown } = X.onesOf(cycle, now, w, h, { w, h, f, minutes: 10, ground: 0xff000000, s: w, flat: null, disc: (mass) => X.greatDark(mass) * w, grown: null, ink: () => 0xffc0c0ff, size: () => 0.6, one: () => false, ws: 0, hs: 0, cell: null }, 1);
    const is = new Map(shown.filter((s) => s.rings.length === 1 && s.discs[0].r > 5).map((s) => [s.id, { bend: s.lenses[0].r / s.discs[0].r, near: s.near, y: s.discs[0].y }]));
    for (const [id, was] of last) {
      const one = is.get(id);
      // (Off the picture, or one with another from now on: another matter.)
      if (was.y < -60 || was.y > h + 60 || (one === undefined && was.near < 0.5)) continue;
      const d = Math.abs((one?.bend ?? 0) - was.bend) / 1.1;
      if (one !== undefined && one.near > 0) going += 1;
      if (d > worst) [worst, when] = [d, m];
    }
    last = is;
  }
  assert.ok(going > 300, `${going} pictures of holes going in`);
  assert.ok(worst < 1 / 30, `${(worst * 100).toFixed(1)} in 100 of a hole's bend in one picture at ${clock(when)}`);
  return `at the most ${(worst * 100).toFixed(1)} in 100 of a hole's bend in one picture (a second for all of it: 3.3)`;
});

/** A picture of the ending by the site's own engine; `z`: how near (1: the resting view). */
function picture(m, z) {
  const [w, h] = [480, 270];
  const env = { w, h, pointer: null, solids: [], random: random(7), ground: e.lib('theme.ts').themeGround('signal', true) };
  const values = e.values({ minutes: 10 });
  const px = new Uint32Array(w * h);
  e.clock.now = e.moment(N, m / 60, 10);
  const state = e.V.surveyEngine.init(env, values);
  const { root } = state.cosmos;
  root.cam = { x: 0.5, y: 0.25, z, lift: 0 };
  root.camTo = { ...root.cam };
  root.roamed = true;
  const go = (at) => { e.clock.now = e.moment(N, at / 60, 10); e.V.surveyEngine.step(state, values, env); px.fill(0); e.V.surveyEngine.render(state, values, px, e.palette, env); };
  go(m);
  return { state, px, w, h, env, values, go };
}
claim('NECK: the dark swells out round to a hole that goes in', () => {
  const { px, w, h } = picture(49.6, 1);
  const edge = Array.from({ length: h }, (_, y) => { let x = 0; while (x < w && px[y * w + x] === 0xff000000) x += 1; return x; });
  let [most, run, at] = [0, 1, 0];
  for (let y = 1; y < h; y += 1) { run = edge[y] === edge[y - 1] && edge[y] > 0 && edge[y] < w ? run + 1 : 1; if (run > most) [most, at] = [run, y]; }
  assert.ok(edge.some((x) => x > 10), 'the dark is on the picture');
  assert.ok(most <= 30, `${most} rows one above the other, down to row ${at}`);
  return `at the most ${most} rows one above the other`;
});

claim('BESIDE: a hole beside a swelling is reached for too', () => {
  let [n, least] = [0, 1];
  const it = picture(46.5, 1);
  const { h } = it;
  for (let m = 46.5; m < 50.4; m += 1 / 60) {
    it.go(m);
    for (const d of globalThis.DARKS) {
      const row = Math.floor(d.y);
      if (row < 0 || row >= h || d.u > 0 || d.r < 4) continue;
      // (How far its rim is from the dark in its own row, in its own half widths.)
      const gap = (d.x - d.r - X.line[row]) / d.r;
      if (gap > 0.15) continue;
      n += 1;
      least = Math.min(least, d.near);
      assert.ok(d.near > 0.5, `${clock(m)}: a hole of ${d.r.toFixed(0)} cells stands ${(gap * d.r).toFixed(1)} from the dark, which has come ${(d.near * 100).toFixed(0)} in 100 of its way to it`);
    }
  }
  assert.ok(n > 5, `only ${n} looked at`);
  return `${n} times one all but touches: the dark has come at the least ${(least * 100).toFixed(0)} in 100 of its way to it`;
});

claim('NO NAME: none comes up by itself in the ending', () => {
  const it = picture(47, 1);
  const { drawLightWay } = e.lib('cyclical/light-way.ts');
  let pictures = 0;
  for (let m = 49.1; m < 49.25; m += 1 / 300) {
    it.go(m);
    const blank = new Uint32Array(it.w * it.h);
    drawLightWay(it.state.cosmos, blank, e.palette, it.env, 4, 0xff000000);
    assert.ok(blank.every((p) => p === 0), `a name at ${clock(m)}`);
    pictures += 1;
  }
  return `${pictures} pictures round 49:11, where one flashed up`;
});

/** Two skies of the live map or the ending side by side, `change` made to the second one's engine; `each` gets both pictures, one after another, 60 a second. */
function besides(m, z, mass, change, pictures, each) {
  const sides = [null, change].map((edit) => {
    const own = engine(edit ?? ((file, source) => (plant !== undefined && file.replace(/\\/g, '/').endsWith(`cyclical/${plant[0]}`) ? source.split(plant[1]).join(plant[2]) : source)));
    own.lib('cyclical/drawing-in.ts').DRAWN.from = 0;
    own.lib('cyclical/drawing-in.ts').MASS.on = mass;
    own.lib('cyclical/one-hole.ts').ONE_HOLE.on = true;
    const [w, h] = [480, 270];
    const env = { w, h, pointer: null, solids: [], random: random(7), ground: own.lib('theme.ts').themeGround('signal', true) };
    const values = own.values({ minutes: 10 });
    const px = new Uint32Array(w * h);
    own.clock.now = own.moment(N, m / 60, 10);
    const state = own.V.surveyEngine.init(env, values);
    const look = (to) => { const { root } = state.cosmos; root.cam = { x: 0.5, y: 0.25, z: to, lift: 0 }; root.camTo = { ...root.cam }; root.roamed = true; };
    look(z);
    return { px, look, go: () => { own.clock.now += 1000 / 60; own.V.surveyEngine.step(state, values, env); px.fill(0); own.V.surveyEngine.render(state, values, px, own.palette, env); } };
  });
  for (let k = 0; k < pictures; k += 1) { for (const side of sides) side.go(); each(sides[0], sides[1], k); }
}
const apart = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1; return n; };
claim('AT REST: tiny rings keep up', () => {
  let [most, moves, was] = [0, 0, null];
  besides(33, 0.36, false, (file, source) => (/one-hole-map\.ts$/.test(file) ? source.replace('export const TINY = { on: true', 'export const TINY = { on: false') : source), 40, (kept, own, k) => {
    if (k === 30) { kept.look(0.4); own.look(0.4); }
    if (k === 31) assert.ok(apart(kept.px, own.px) < 100, `on another view ${apart(kept.px, own.px)} cells are not its own (a copy round the map may lie a cell aside)`);
    if (k < 5 || k > 29) { was = own.px.slice(); return; }
    moves = Math.max(moves, apart(was, own.px));
    was = own.px.slice();
    most = Math.max(most, apart(kept.px, own.px));
  });
  assert.ok(most > 0 && most < 1300 && most < moves, `${most} cells of 129,600 are behind, where ${moves} change from one picture to the next`);
  return `at the most ${most} cells of 129,600 are another than without it; ${moves} change from one picture to the next in any case`;
});

claim('BY TURNS: never all tiny rings in one picture', () => {
  D.MASS.on = false;
  const it = picture(33, 0.36);
  const { cycle } = it.state.cosmos;
  let at = 33;
  const worked = [];
  const rest = (pictures) => { for (let k = 0; k < pictures; k += 1) { at += 1 / 600; it.go(at); worked.push(M.tiniesWorked(cycle)); } };
  rest(30);
  const { root } = it.state.cosmos;
  const cam = { ...root.cam };
  for (let k = 1; k <= 12; k += 1) { root.cam = { ...cam, z: cam.z * (1 + 0.1 * Math.min(k, 12 - k)) }; root.camTo = { ...root.cam }; at += 1 / 600; it.go(at); }
  // (The first of a view works out all there are.)
  rest(31);
  const tiny = M.LAST.shown.filter((s) => s.rings.length === 1 && s.discs[0].r < M.TINY.under).length;
  const later = worked.filter((_, k) => k !== 30);
  D.MASS.on = true;
  const most = Math.max(...later);
  assert.ok(tiny >= 12, `${tiny} tiny rings`);
  assert.ok(most <= Math.ceil(tiny / M.TINY.each) + 1, `${most} of ${tiny} in one picture`);
  assert.ok(later.every((v, k) => k < 2 || k === 30 || k === 31 || v + later[k - 1] + later[k - 2] >= tiny * 0.9), 'every one in three pictures');
  return `of ${tiny} at the most ${most} in one picture, over ${later.length}`;
});

claim('BOXES: the same picture', () => {
  let cells = 0;
  for (const [m, z, mass] of [[33, 0.36, false], [33, 3, false], [46, 0.34, true]]) besides(m, z, mass, (file, source) => (/one-hole\.ts$/.test(file) ? source.replace('if (boxes.length === 0) return;', 'if (boxes.length === 0) return;\n  boxes.splice(0, boxes.length, 0, w, 0, h);') : source), 3, (a, b) => { assert.equal(apart(a.px, b.px), 0, `${clock(m)}: ${apart(a.px, b.px)} cells differ`); cells += a.px.length; });
  return `${cells} cells alike`;
});

claim('BLOCK: the same date at every depth', () => {
  const coast = { x: new Float32Array(0), y: new Float32Array(0), heaviest: -1, spacing: 0.1, side: 1 };
  const [face, deep] = [0, 0.2].map((z) => B.darkDateAt(coast, 0.5, 0.3, z) * 60);
  assert.ok(Number.isFinite(deep) && deep === face, `at the first cut ${face}, at depth 0.2 ${deep}`);
  assert.ok(Math.abs(face - 47.95) < 0.03, clock(face));
  return `x 0.5: ${clock(face)} at the first cut and at depth 0.2`;
});
