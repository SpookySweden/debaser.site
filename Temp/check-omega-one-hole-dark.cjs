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
 *   NO NAME: while the map is drawn out no name comes up by itself;
 *   EVERYBODY: three pages of the same moments, begun at others, at another pace, one of them rolled in and out on its way: every dot of every tiny ring is the same, 0 apart;
 *   AT REST: the tiny rings of the resting map, worked out every tenth of a second, are never behind by more than what changes from one picture to the next in any case;
 *   NO TICK: at rest, 60 pictures a second, no tiny ring changes more than 40 in 100 of its light from one picture to the next, and none stands still for two, also where the map spreads by a step (28:40, 30:00, 33:00);
 *   BY TURNS: a third of the tiny rings and hardly more is worked out in one picture, but where the map spreads by a step;
 *   BOXES: bending box by box gives the picture that bending all of it gives, cell for cell;
 *   STORE: however many sizes are bent, nothing is kept of it but the two lists, which never grow, and every picture is the one that asking cell by cell (`wayAt`) gives;
 *   STANDS: what stood from the picture before gives the very cells that working all of it out anew gives, however holes come, go, grow, move and overlap, and at rest nothing is worked out;
 *   BEHIND: what stands behind the holes, kept at rest, is what working all of it out gives, for a page that has been there and for one that has just come, and in the very next picture of another view; no galaxy twice, none missing;
 *   FOR NOTHING: near by, a copy of a ring that leaves no dot on the picture is passed over, but for a few, and every picture is the one with all of them worked out;
 *   LET GO: thirty seconds into the next cycle nothing holds the old one any more, with today's ending and with the new one;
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
  'a name by itself': ['light-way.ts', 'if (massAt(state.cycle.n, state.rails.f)) return;', '', /NO NAME/],
  'tiny rings that stand still': ['one-hole-map.ts', 'under: 3.2, step: 0.1', 'under: 3.2, step: 2', /AT REST/],
  'all in one picture': ['one-hole-map.ts', 'const part = (id % (2 * TINY.turns)) / TINY.turns;', 'const part = 0;', /BY TURNS/],
  'one luck for the whole ring': ['one-hole-map.ts', 'const when = (mine + ', 'const when = 0.5 + 1e-9 * (mine + ', /NO TICK/],
  'by the count of pictures': ['one-hole-map.ts', '  const t = ask.f * seconds;\n', '  const own = tinies as unknown as { count: number; t: number }; own.count = (own.count ?? 0) + 1; const t = own.count % 40 === 1 ? (own.t = ask.f * seconds) : own.t;\n', /EVERYBODY/],
  'who has just come has other steps': ['one-hole-map.ts', 'is: r < TINY.small', 'is: kept !== undefined && r < TINY.small', /EVERYBODY/],
  'nearly the same view': ['one-hole-map.ts', 'kept.look.every((v, k) => v === look[k])', 'kept.look.every((v, k) => v === look[k] || (typeof v === "number" && Math.abs(v - (look[k] as number)) < 0.06 * v))', /EVERYBODY/],
  'a box too small': ['one-hole.ts', 'thins, a0, a1, b0, b1 });', 'thins, a0, a1: a1 - 1, b0, b1 });', /BOXES/],
  'the neighbour is not laid anew': ['one-hole.ts', '    comes.push(stands[k]);\n', '', /STANDS/],
  'a hole that moved still stands': ['one-hole.ts', 'a.mx === b.mx && a.my', 'Math.abs(a.mx - b.mx) < 2 && a.my', /STANDS/],
  'a luck rounded': ['one-hole.ts', 'CELLS, { luck: new Uint32Array(', 'CELLS, { luck: new Float32Array(', /STORE/],
  'a wisp from the next row': ['one-hole.ts', 'const row = at[y + half] * wide;', 'const row = (at[y + half] + 1) * wide;', /STORE/],
  'tiles that keep their holes over a change of view': ['one-hole-map.ts', 'if (was === undefined || !alike) kept', 'if (was === undefined) kept', /BEHIND/],
  'arcs that forget their hole': ['one-hole-map.ts', 'if (arcs.mark[q] !== mark || arcs.x[q]', 'if (arcs.mark[q] === 0 || arcs.x[q]', /BEHIND/],
  'one in a meeting taken along': ['sim.ts', ' && (pairs === null || pairs.flags[i] === 0)) addBehind(', ') addBehind(', /BEHIND/],
  'the farthest half as far': ['one-hole-map.ts', '  return most;\n', '  return most * 0.5;\n', /FOR NOTHING/],
  'the inks are kept': ['one-hole-map.ts', '  inksDone();\n', '', /LET GO 0/],
  'the last ring is kept': ['one-hole-map.ts', '  done();\n', '', /LET GO 1/],
  'the moment aside is kept': ['one-hole-map.ts', 'void Object.assign(ASIDE, { cycle: null, f: -1 });', 'undefined;', /LET GO 1/],
  'no dark in the block': ['block-dark.ts', 'coast.side !== undefined ? edgeDateAt(coast, x, y) : ', '', /BLOCK/],
};
const NAMES = ['TURNS', 'SMALL', 'PIECES', 'GROWS', 'THE WAY', 'ONE STAGE', 'LETS GO', 'NECK', 'NO NAME', 'EVERYBODY', 'AT REST', 'BY TURNS', 'NO TICK', 'BOXES', 'STORE', 'STANDS', 'BEHIND', 'FOR NOTHING', 'LET GO 0', 'LET GO 1', 'BLOCK'];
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
const e = engine((file, source) => {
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
/** A page of its own at rest: `go` to a minute; `roll` it in or out; what it lays of each tiny ring. */
function page(m) {
  const own = engine((file, source) => (plant !== undefined && file.replace(/\\/g, '/').endsWith(`cyclical/${plant[0]}`) ? source.split(plant[1]).join(plant[2]) : source));
  const map = own.lib('cyclical/one-hole-map.ts');
  own.lib('cyclical/drawing-in.ts').DRAWN.from = 0;
  own.lib('cyclical/one-hole.ts').ONE_HOLE.on = true;
  const env = { w: 480, h: 270, pointer: null, solids: [], random: random(7), ground: own.lib('theme.ts').themeGround('signal', true) };
  const values = own.values({ minutes: 10 });
  const px = new Uint32Array(480 * 270);
  own.clock.now = own.moment(N, m / 60, 10);
  const state = own.V.surveyEngine.init(env, values);
  const look = (z) => { const { root } = state.cosmos; root.cam = { x: 0.5, y: 0.25, z, lift: 0 }; root.camTo = { ...root.cam }; root.roamed = true; };
  look(0.36);
  const go = (at) => { own.clock.now = own.moment(N, at / 60, 10); own.V.surveyEngine.step(state, values, env); px.fill(0); own.V.surveyEngine.render(state, values, px, own.palette, env); };
  // (Of those with a moment of their own: the disc, and every dot.)
  const tinies = () => new Map(map.LAST.shown.filter((one) => one.rings.length === 1 && one.discs[0].r < map.TINY.under).map((one) => {
    const dots = map.tinyDots(state.cosmos.cycle, one.id);
    const { x, y, r } = one.discs[0];
    return [one.id, [x, y, r, dots.n, ...dots.x, ...dots.y, ...dots.z, ...dots.ink]];
  }));
  return { go, look, tinies, px, worked: () => map.tiniesWorked(state.cosmos.cycle), at: m };
}
claim('EVERYBODY: the same tiny rings at the same moment', () => {
  const pages = [[31, () => 30], [31 + 1 / 3, () => 60], [31 + 2 / 3, (k) => 13 + ((k * 11) % 28)]].map(([m, pace]) => ({ ...page(m), pace, k: 0 }));
  const to = (one, m, roll) => {
    for (;;) {
      one.k += 1;
      const next = one.at + 1 / (6 * one.pace(one.k)) * 0.6;
      if (next >= m) break;
      one.at = next;
      // (In and out again on its way.)
      if (roll) one.look(0.36 * (1 + 0.05 * Math.min(one.k, 24 - one.k > 0 ? 24 - one.k : 0)));
      one.go(next);
    }
    one.at = m;
    if (roll) one.look(0.36);
    one.go(m);
  };
  // (And one that comes to each of those moments as if it had just been opened there: it has drawn nothing for half a second.)
  pages.push({ ...page(31.8), pace: () => 2, k: 0 }); // (It draws two pictures there at the least: in the first of a view there is only a ring's one step.)
  pages.forEach((one, n) => to(one, 31.84, n === 2));
  // (Ten moments anywhere, and ten from a hundredth of a second after the map has spread by one of its small steps.)
  const spreads = [];
  for (let m = 31.86, was = V.mapSpread(N, m / 60); m < 33.5; m += 0.0002) { const now = V.mapSpread(N, m / 60); if (now !== was) spreads.push(m + 0.001); was = now; }
  const moments = [...spreads.slice(0, 10), ...Array.from({ length: 10 }, (_, k) => 31.86 + k * 0.0837)].sort((a, b) => a - b);
  assert.equal(moments.length, 20, 'twenty moments');
  let [rings, dots] = [0, 0];
  for (const m of moments) {
    for (const one of pages) to(one, m, false);
    // (One has only just rolled back to this view, a thirtieth of a second ago.)
    const back = pages[2];
    for (const [z, ago] of [[0.37, 0.0035], [0.36, 0.0025], [0.36, 0]]) { back.look(z); back.go(m - ago); }
    const [a, ...others] = pages.map((one) => one.tinies());
    assert.ok(a.size >= 12, `only ${a.size} tiny rings`);
    for (const b of others) {
      assert.equal(b.size, a.size, `at ${clock(m)}: as many`);
      for (const [id, list] of a) {
        const theirs = b.get(id) ?? [];
        const off = list.reduce((sum, v, i) => sum + (Object.is(v, theirs[i]) ? 0 : 1), Math.abs(list.length - theirs.length));
        assert.equal(off, 0, `at ${clock(m)} ring ${id} is another: ${off} of ${list.length} numbers`);
      }
    }
    rings += a.size;
    for (const list of a.values()) dots += list[3];
  }
  return `three pages at 30, 60 and an uneven 13 to 40 pictures a second, one of them rolled in and out, and one that has just come: at 20 moments ${rings} rings, ${dots} dots, 0 apart`;
});

claim('AT REST: tiny rings keep up', () => {
  // (Beside a page whose tiny rings are worked out for every picture's own moment.)
  let [most, moves, was] = [0, 0, null];
  besides(33, 0.36, false, (file, source) => (/one-hole-map\.ts$/.test(file) ? source.replace('export const TINY = { on: true', 'export const TINY = { on: false') : source), 40, (kept, own, k) => {
    if (k < 5) { was = own.px.slice(); return; }
    moves = Math.max(moves, apart(was, own.px));
    was = own.px.slice();
    most = Math.max(most, apart(kept.px, own.px));
  });
  assert.ok(most > 0 && most < 2000 && most < moves, `${most} cells of 129,600 are behind, where ${moves} change from one picture to the next`);
  return `at the most ${most} cells of 129,600 are another than without it; ${moves} change from one picture to the next in any case`;
});

claim('BY TURNS: never all tiny rings in one picture', () => {
  // (Begun 7 ms into a step: on its very edge, at 30 a second, rounding alone would say in which picture a ring is due.)
  const one = page(33.0007);
  const said = [];
  for (const pace of [60, 30, 15]) {
    const worked = [];
    for (let k = 0; k < 60; k += 1) { one.at += 1 / (10 * pace) ; one.go(one.at); worked.push(one.worked()); }
    const tiny = one.tinies().size;
    assert.ok(tiny >= 12, `${tiny} tiny rings`);
    // (Where the map spreads by one of its small steps the view is another: then all of them.)
    const all = worked.slice(1).filter((v) => v > tiny * 0.9).length;
    const rest = worked.slice(1).filter((v) => v <= tiny * 0.9);
    const most = Math.max(...rest);
    const mean = rest.reduce((sum, v) => sum + v, 0) / rest.length;
    assert.ok(most <= Math.ceil(tiny / 3) * (pace >= 30 ? 1 : 2) + 2, `at ${pace} a second ${most} of ${tiny} in one picture`);
    assert.ok(all <= 60 / pace + 3, `at ${pace} a second ${all} times all of them`);
    said.push(`at ${pace} a second ${mean.toFixed(1)}, at the most ${most}, ${all} times all`);
  }
  return `of ${one.tinies().size}: ${said.join('; ')}`;
});

claim('NO TICK: a tiny ring turns in every picture', () => {
  const said = [];
  for (const m of [28.62, 30, 33]) {
    const it = page(m);
    let [was, most, asked, spreads, spread] = [new Map(), 0, 0, 0, 0];
    const still = new Map();
    for (let k = 0; k < 92; k += 1) {
      const at = m + (k + 0.03) / 600;
      it.look(1 / 3);
      it.go(at);
      const now = new Map();
      for (const [id, numbers] of it.tinies()) {
        const n = numbers[3];
        const cells = new Map();
        let light = 0;
        for (let q = 0; q < n; q += 1) {
          const p = numbers[4 + 3 * n + q];
          const v = 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);
          const cell = Math.floor(numbers[4 + q]) * 4096 + Math.floor(numbers[4 + n + q]);
          light += Math.max(0, v - (cells.get(cell) ?? 0));
          cells.set(cell, Math.max(v, cells.get(cell) ?? 0));
        }
        now.set(id, { cells, light, n });
      }
      const wide = V.mapSpread(N, at / 60);
      if (k > 1 && wide !== spread) spreads += 1;
      spread = wide;
      if (k > 1) for (const [id, a] of now) {
        const b = was.get(id);
        // (One of a few dots is no ring: a hungry one's last.)
        if (b === undefined || a.n < 20 || b.n < 20) continue;
        let other = 0;
        for (const [cell, v] of a.cells) other += Math.abs(v - (b.cells.get(cell) ?? 0));
        for (const [cell, v] of b.cells) if (!a.cells.has(cell)) other += v;
        const share = other / Math.max(a.light, b.light);
        most = Math.max(most, share);
        asked += 1;
        still.set(id, share === 0 ? (still.get(id) ?? 0) + 1 : 0);
        assert.ok(share < 0.4, `${clock(m)}, picture ${k}: ring ${id} changes ${(share * 100).toFixed(0)} in 100 of its light at once`);
        assert.ok(still.get(id) < 2, `${clock(m)}, picture ${k}: ring ${id} stands still`);
      }
      was = now;
    }
    assert.ok(asked > 700, `only ${asked} were asked`);
    said.push(`${clock(m)} at the most ${(most * 100).toFixed(0)} in 100 of ${asked} times, ${spreads} steps of the map's`);
  }
  return said.join('; ');
});

claim('BOXES: the same picture', () => {
  let cells = 0;
  for (const [m, z, mass] of [[33, 0.36, false], [33, 3, false], [46, 0.34, true]]) besides(m, z, mass, (file, source) => (/one-hole\.ts$/.test(file) ? source.replace('for (const { a0, a1, b0, b1 } of boxes)', 'for (const { a0, a1, b0, b1 } of [{ a0: 0, a1: w, b0: 0, b1: h }])') : source), 3, (a, b) => { assert.equal(apart(a.px, b.px), 0, `${clock(m)}: ${apart(a.px, b.px)} cells differ`); cells += a.px.length; });
  return `${cells} cells alike`;
});

claim('STORE: nothing is kept of the bend but two lists', () => {
  const [w, h] = [600, 323];
  const [own, plain] = [false, true].map((plain) => engine((file, source) => {
    if (!/cyclical[\\/]one-hole\.ts$/.test(file)) return source;
    let text = plant !== undefined && !plain ? source.split(plant[1]).join(plant[2]) : source;
    for (const [from, to] of [['const CELLS = {', 'export const CELLS = {'], ...(plain ? [['const kept = Math.abs(y) <= half;', 'const kept = false;']] : [])]) { assert.ok(text.includes(from), from); text = text.replace(from, to); }
    return text;
  }).lib('cyclical/one-hole.ts'));
  const dots = random(5);
  const sky = Uint32Array.from({ length: w * h }, () => (0xff000000 | (dots() * 0xffffff)) >>> 0);
  const room = () => Object.values(own.CELLS).reduce((sum, v) => sum + (v.byteLength ?? 0), 0);
  let [first, pictures, largest] = [0, 0, 0];
  // (Past three holes, one of them off the picture; in to each and out again, till it is far larger than the picture.)
  for (const [cx, cy] of [[300.4, 160.7], [40.2, 300.1], [-210, 100]]) for (let k = 0; k < 60; k += 1) {
    const ring = 1.2 * 700 ** ((k < 30 ? k : 59 - k) / 29);
    const [a, b] = [own, plain].map((o) => { const px = sky.slice(); o.bendCells(px, w, h, cx, cy, ring, k % 2 === 0); return px; });
    assert.equal(apart(a, b), 0, `a ring of ${ring.toFixed(1)} cells at ${cx}, ${cy}: ${apart(a, b)} cells differ`);
    if (first === 0) first = room();
    assert.equal(room(), first, 'what is kept grows');
    largest = Math.max(largest, ring);
    pictures += 1;
  }
  assert.ok(first > 0 && first < 2.7e6, `${(first / 1e6).toFixed(1)} MB kept`);
  // (Every luck that is kept is the very one.)
  const { half, luck, far } = own.CELLS;
  let lucks = 0;
  for (let y = -half; y <= half; y += 1) for (let x = -far[y + half]; x <= far[y + half]; x += 1, lucks += 1) assert.equal(luck[(y + half) * (half * 2 + 1) + x + half], own.luck(x, y, 71) * 2 ** 32, `the luck at ${x}, ${y}`);
  assert.ok(lucks > 100000, `${lucks} lucks`);
  return `${pictures} pictures, rings of 1.2 to ${largest.toFixed(0)} cells past three holes: the same as cell by cell; ${(first / 1e6).toFixed(1)} MB kept from the first to the last, ${lucks} lucks, none rounded`;
});

claim('STANDS: what stands from the picture before is right', () => {
  const [w, h] = [320, 200];
  const [own, anew] = [false, true].map((anew) => engine((file, source) => {
    if (!/cyclical[\\/]one-hole\.ts$/.test(file)) return source;
    let text = plant !== undefined && !anew ? source.split(plant[1]).join(plant[2]) : source;
    for (const [from, to] of [['for (const one of comes) addWays(sums.of, w, one);', 'for (const one of comes) { SUMS.count += 1; addWays(sums.of, w, one); }'], ['const SUMS = {', 'export const SUMS = { count: 0,'], ...(anew ? [['  const goes = [...was];', '  sums.of.fill(0);\n  was.length = 0;\n  const goes = [...was];']] : [])]) { assert.ok(text.includes(from), from); text = text.replace(from, to); }
    return text;
  }).lib('cyclical/one-hole.ts'));
  const luck = random(11);
  const sky = Uint32Array.from({ length: w * h }, () => (0xff000000 | (luck() * 0xffffff)) >>> 0);
  const fresh = () => ({ x: luck() * 360 - 20, y: luck() * 240 - 20, r: 1 + 30 * luck() ** 2, thins: luck() < 0.7 });
  let holes = Array.from({ length: 12 }, fresh);
  const other = own.sumsFor();
  let same = 0;
  const pictures = 300;
  for (let k = 0; k < pictures; k += 1) {
    // (A few at a time: one drifts, one grows, one goes, one comes, two are the very same; every tenth picture another size of picture; and stretches of rest.)
    const rests = k % 30 > 22;
    if (!rests) holes = holes.map((one) => { const v = luck(); return v < 0.1 ? { ...one, x: one.x + 1.3 } : v < 0.15 ? { ...one, r: one.r * 1.05 } : v < 0.17 ? fresh() : v < 0.18 ? { ...holes[0] } : one; });
    const [iw, ih] = !rests && k % 10 === 9 ? [w - 40, h - 30] : [w, h];
    const before = own.SUMS.count;
    const [a, b] = [own, anew].map((o) => { const px = sky.slice(0, iw * ih); for (const { x, y, r, thins } of holes) o.bendOne(iw, ih, x, y, r, thins); o.bendAll(px, iw, ih); return px; });
    assert.equal(apart(a, b), 0, `picture ${k}: ${apart(a, b)} cells differ`);
    // (Another universe on show beside it, on a picture of another size: each has sums of its own.)
    const at = own.SUMS.count;
    const side = sky.slice(0, 200 * 100);
    own.bendOne(200, 100, 90, 50, 12, true);
    own.bendAll(side, 200, 100, other);
    if (k > 0) assert.equal(own.SUMS.count, at, 'the other pane stands too');
    own.SUMS.count = at;
    if (k % 30 > 24) { assert.equal(own.SUMS.count, before, `picture ${k}: at rest ${own.SUMS.count - before} were worked out`); same += 1; }
  }
  assert.ok(own.SUMS.count < anew.SUMS.count * 0.8, 'most of them stood');
  return `${pictures} pictures of 12 holes that come, go, grow, move and overlap: the same as anew; ${own.SUMS.count} worked out instead of ${anew.SUMS.count}, none in ${same} at rest`;
});

/** A page at minute `m` whose list of what is behind can be read; `all`: it keeps nothing, and looks for them among all galaxies before the web is drawn, as it was at first. */
function behindPage(m, all, z) {
  const own = engine((file, source) => {
    const name = file.replace(/\\/g, '/');
    let text = plant !== undefined && !all && name.endsWith(`cyclical/${plant[0]}`) ? source.split(plant[1]).join(plant[2]) : source;
    const edits = name.endsWith('cyclical/one-hole-map.ts') ? [['const BEHINDS:', 'export const BEHINDS:'], ...(all ? [['if (ask.flat === null && ask.of !== undefined) out.kept', 'if (ask.flat === null && ask.s < 0) out.kept']] : [])] : all && name.endsWith('cyclical/sim.ts') ? [['if (bents !== null && isDeep(', 'if (bents !== null || isDeep(']] : [];
    for (const [from, to] of edits) { assert.ok(text.includes(from), from); text = text.replace(from, to); }
    return text;
  });
  own.lib('cyclical/drawing-in.ts').DRAWN.from = 0;
  own.lib('cyclical/drawing-in.ts').MASS.on = false;
  own.lib('cyclical/one-hole.ts').ONE_HOLE.on = true;
  const map = own.lib('cyclical/one-hole-map.ts');
  const [w, h] = [480, 270];
  const env = { w, h, pointer: null, solids: [], random: random(7), ground: own.lib('theme.ts').themeGround('signal', true) };
  const values = own.values({ minutes: 10 });
  const px = new Uint32Array(w * h);
  own.clock.now = own.moment(N, m / 60, 10);
  const state = own.V.surveyEngine.init(env, values);
  return {
    px, map, state,
    go(at, zoom = z, x = 0.5) {
      const { root } = state.cosmos;
      root.roamed = true;
      root.cam = { x, y: 0.25, z: zoom, lift: 0 };
      root.camTo = { ...root.cam };
      own.clock.now = own.moment(N, at / 60, 10);
      own.V.surveyEngine.step(state, values, env);
      px.fill(0);
      own.V.surveyEngine.render(state, values, px, own.palette, env);
    },
    who: () => [...map.BEHINDS.who.subarray(0, map.BEHINDS.n)],
  };
}
claim('BEHIND: kept or not, the same', () => {
  let [pictures, behind] = [0, 0];
  for (const [m, z] of [[23.18, 1 / 3], [33, 0.36]]) {
    const [kept, all] = [behindPage(m, false, z), behindPage(m, true, z)];
    let at = m;
    for (let k = 0; k < 150; k += 1) {
      at = m + k / 600;
      // (Another view for a while: out from nearer by, rolled in, moved aside a little, and back.)
      const [zoom, x] = k < 6 ? [z * 2.5, 0.5] : k >= 90 && k < 95 ? [z * (1 + (k - 89) * 0.1), 0.5] : k >= 100 && k < 120 ? [z, 0.503] : [z, 0.5];
      for (const page of [kept, all]) page.go(at, zoom, x);
      const [a, b] = [kept.who(), all.who()];
      assert.equal(new Set(a).size, a.length, `at ${clock(at)}: one twice`);
      assert.equal(a.join(), b.join(), `at ${clock(at)}: ${a.length} are behind, and ${b.length} should be`);
      assert.equal(apart(kept.px, all.px), 0, `picture ${k} from ${clock(m)}: ${apart(kept.px, all.px)} cells differ`);
      pictures += 1;
      behind += a.length;
    }
    const come = behindPage(at, false, z);
    come.go(at);
    assert.deepEqual(come.who(), kept.who(), 'one that has just come');
    assert.ok(come.map.LAST.shown.length > 10, 'there are holes');
  }
  assert.ok(behind / pictures > 100, `only ${(behind / pictures).toFixed(0)} behind`);
  return `${pictures} pictures, ${(behind / pictures).toFixed(0)} galaxies behind holes in each: the same ones, none twice, 0 cells apart; two views in between, and a page that has just come`;
});
claim('FOR NOTHING: no ring is worked out that nobody sees', () => {
  const [w, h] = [480, 270];
  const pages = [false, true].map((all) => {
    const own = engine((file, source) => {
      if (!/cyclical[\\/]one-hole-map\.ts$/.test(file)) return source;
      let text = plant !== undefined && !all ? source.split(plant[1]).join(plant[2]) : source;
      for (const [from, to] of [['if (!(dark && away > farthest[n] + wide)) ringOf(cycle, one.then ?? ask, ring, { dx, dy });', `${all ? '' : 'if (!(dark && away > farthest[n] + wide)) '}{ const had = DOTS.n; ringOf(cycle, one.then ?? ask, ring, { dx, dy }); COUNT.rings += 1; if (DOTS.n === had) COUNT.none += 1; }`], ['const INKS =', 'export const COUNT = { rings: 0, none: 0 };\nconst INKS =']]) { assert.ok(text.includes(from), from); text = text.replace(from, () => to); }
      return text;
    });
    own.lib('cyclical/drawing-in.ts').DRAWN.from = 0;
    own.lib('cyclical/drawing-in.ts').MASS.on = false;
    own.lib('cyclical/one-hole.ts').ONE_HOLE.on = true;
    const env = { w, h, pointer: null, solids: [], random: random(7), ground: own.lib('theme.ts').themeGround('signal', true) };
    const values = own.values({ minutes: 10 });
    const px = new Uint32Array(w * h);
    own.clock.now = own.moment(N, 30 / 60, 10);
    const state = own.V.surveyEngine.init(env, values);
    const { root, rails } = state.cosmos;
    root.roamed = true;
    return { px, rails, count: own.lib('cyclical/one-hole-map.ts').COUNT, go: (at, x, y, z) => { root.cam = { x, y, z, lift: 0 }; root.camTo = { ...root.cam }; own.clock.now = own.moment(N, at / 60, 10); own.V.surveyEngine.step(state, values, env); px.fill(0); own.V.surveyEngine.render(state, values, px, own.palette, env); } };
  });
  const [own, all] = pages;
  const order = [...own.rails.holeMass].map((m, i) => [m, i]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, i]) => i);
  let pictures = 0;
  // (In to three holes and out; a while near each.)
  for (const i of order) for (let k = 0; k < 70; k += 1) {
    const u = k < 25 ? k / 24 : k < 45 ? 1 : (69 - k) / 24;
    const by = Math.min(1, u * 2.2);
    const cam = [0.5 + (own.rails.holeX[i] - 0.5) * by, 0.25 + (own.rails.holeY[i] - 0.25) * by, (1 / 3) * 36 ** u];
    for (const page of pages) page.go(30 + pictures / 150, ...cam);
    assert.equal(apart(own.px, all.px), 0, `picture ${pictures}: ${apart(own.px, all.px)} cells differ`);
    pictures += 1;
  }
  const said = `${pictures} pictures in to three holes and out, 0 cells apart: ${own.count.rings} rings worked out, ${own.count.none} for nothing, where there were ${all.count.rings} and ${all.count.none}`;
  assert.ok(all.count.none > 1000 && own.count.none < 0.1 * all.count.none, said);
  return said;
});

/** The cycle on show gets a weak hand on it at 28:00; from there into the next one, a few pictures a minute; then the engine clears up. (`WeakRef` from `globalThis`: the library the checks compile with doesn't know it.) */
async function letsGo(mass) {
  require('node:v8').setFlagsFromString('--expose-gc');
  const clear = require('node:vm').runInNewContext('gc');
  const own = engine((file, source) => {
    const name = file.replace(/\\/g, '/');
    let text = plant !== undefined && name.endsWith(`cyclical/${plant[0]}`) ? source.split(plant[1]).join(plant[2]) : source;
    // (The ending's own hand on it is another lane's: emptied here.)
    if (name.endsWith('cyclical/mass-draw.ts')) { assert.ok(text.includes('\nconst RINGS = {'), 'RINGS has moved'); text = text.replace('\nconst RINGS = {', '\nexport const RINGS = {'); }
    return text;
  });
  own.lib('cyclical/drawing-in.ts').DRAWN.from = 0;
  own.lib('cyclical/drawing-in.ts').MASS.on = mass;
  own.lib('cyclical/one-hole.ts').ONE_HOLE.on = true;
  const [w, h] = [320, 180];
  const env = { w, h, pointer: null, solids: [], random: random(7), ground: own.lib('theme.ts').themeGround('signal', true) };
  const values = own.values({ minutes: 10 });
  const px = new Uint32Array(w * h);
  own.clock.now = own.moment(N, 28 / 60, 10);
  const state = own.V.surveyEngine.init(env, values);
  const go = (at) => { own.clock.now = own.moment(N, at / 60, 10); own.V.surveyEngine.step(state, values, env); px.fill(0); own.V.surveyEngine.render(state, values, px, own.palette, env); };
  const weak = (() => new globalThis.WeakRef(state.cosmos.cycle))();
  let [pictures, rings] = [0, 0];
  for (let m = 28; m < 63; m += 0.25) { go(m); pictures += 1; if (m < 50) rings += own.lib('cyclical/one-hole-map.ts').LAST.shown.length; if (m % 5 === 0) await new Promise((done) => setImmediate(done)); }
  own.lib('cyclical/mass-draw.ts').RINGS.of = null;
  assert.equal(state.cosmos.cycle.n, N + 1, 'the next cycle is on');
  assert.ok(rings > 500, `${rings} holes were drawn on the way`);
  for (let k = 0; k < 4; k += 1) { await new Promise((done) => setTimeout(done, 5)); clear(); }
  assert.ok(weak.deref() === undefined, 'the old cycle is still held');
  return `${pictures} pictures from 28:00 to 3:00 of the next, ${rings} holes: nobody holds the old cycle`;
}
for (const part of [0, 1]) if (process.env.DARK_CHILD === `LET GO ${part}`) letsGo(part === 1).then((said) => console.log(`  ok   LET GO ${part}: ${said}`), (error) => { console.log(`  FAIL LET GO ${part}: ${String(error.message).split('\n')[0]}`); process.exitCode = 1; });

claim('BLOCK: the same date at every depth', () => {
  const coast = { x: new Float32Array(0), y: new Float32Array(0), heaviest: -1, spacing: 0.1, side: 1 };
  const [face, deep] = [0, 0.2].map((z) => B.darkDateAt(coast, 0.5, 0.3, z) * 60);
  assert.ok(Number.isFinite(deep) && deep === face, `at the first cut ${face}, at depth 0.2 ${deep}`);
  assert.ok(Math.abs(face - 47.95) < 0.03, clock(face));
  return `x 0.5: ${clock(face)} at the first cut and at depth 0.2`;
});
