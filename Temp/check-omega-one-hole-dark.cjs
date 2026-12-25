/**
 * ONE BLACK HOLE, the carry-on (docs/lanes/one-hole/FEEDBACK.md, 25 December): the ring's pieces, the arc under the disc, the great dark that grows, and THE BLOCK. Universe 456, by the site's own code:
 *   TURNS: the ring is SEEN to turn: what moves in its light, against its light, is well over what it was before the pieces (0.27 at 60 cells; at 18 it was 0.37, but that was single dots blinking), and it is as full;
 *   SMALL: at 6 and 18 cells a ring has light all round it at every moment (36 parts: 80 and 90 in 100), and is quiet: far fewer of its lit cells come or go in one picture than single dots had (36 and 66 in 100);
 *   PIECES: a piece that comes in and one that ends: no galaxy's light changes by more than a set share of its most from one picture to the next (30 a second);
 *   ARC: under the disc, weaker than the ring, with gaps; and it does not go at once as its hole is taken by another or by the dark;
 *   GROWS: from 48:00 to 50:36 the edge never goes back on the picture, never leaps, and there is no corner where the view goes over to it;
 *   THE WAY: at 49:36 and 50:12, in the resting view and the whole one, galaxies are on the picture in each fifth of the band, the gold one too;
 *   ONE STAGE: the same galaxy is at the same stage at the same moment in both views;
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
  'the arc at once': ['one-hole.ts', '? ARC.light * soft', '&& Math.floor(r * 8) % 2 === 0 ? ARC.light * soft', /ARC/, 'one-hole.ts', 'lot < ARC.some ? arcLight(r) * soft(', 'lot < ARC.some && (Math.floor(r * 20) & 1) === 0 ? arcLight(r) * soft('],
  'the edge is held': ['drawing-out.ts', 'to: 0.425', 'to: 0.2', /GROWS/],
  'the band as it was': ['mass-holes.ts', 'wide: BAND_OUT.wide * c01', 'wide: 0.9 * BAND_OUT.wide * edge * c01', /THE WAY/],
  'a band for each view': ['mass-holes.ts', 'wide: BAND_OUT.wide * c01', 'wide: (300 / s) * BAND_OUT.wide * c01', /ONE STAGE/],
  'no dark in the block': ['block-dark.ts', 'coast.side !== undefined ? edgeDateAt(coast, x, y) : ', '', /BLOCK/],
};
PLANTS['the arc at once'].splice(0, 3, ...PLANTS['the arc at once'].splice(4, 3));
const NAMES = ['TURNS', 'SMALL', 'PIECES', 'ARC', 'GROWS', 'THE WAY', 'ONE STAGE', 'BLOCK'];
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

claim('ARC: weaker than the ring, with gaps, and never gone at once', () => {
  const plane = O.planeOf(11);
  const all = (hole, meals, t) => { const dots = ring(hole, meals, t); let sum = 0; for (let n = 0; n < dots.n; n += 1) sum += dots.light[n]; return sum; };
  const arcOf = (hole, meals, t) => { const with_ = all(hole, meals, t); const some = O.ARC.some; O.ARC.some = 0; const without = all(hole, meals, t); O.ARC.some = some; return [with_ - without, without]; };
  const meals = steady(30, 200);
  const [arc, own] = arcOf({ x: 0, y: 0, r: 30, plane }, meals, 3);
  assert.ok(arc > own * 0.0005 && arc < own * 0.1, `its light is ${(arc / own).toFixed(4)} of the ring's`);
  // As two become one, from their first round to the one they are; and drawn into the dark.
  const [a, b] = [{ x: 0, y: 0, r: 30, plane }, { x: 100, y: 14, r: 22, plane: O.planeOf(5) }];
  let [was, worst] = [null, 0];
  for (let left = O.MEET_HOLES.circle; left > -4.4; left -= 1 / 30) {
    const met = O.meet({ a, b, whole: 37, left, pace: 1 }, 100, 14);
    const [is] = arcOf(met.a, meals, 3 - left);
    if (was !== null) worst = Math.max(worst, Math.abs(is - was) / arc);
    was = is;
  }
  assert.ok(worst < 0.15, `as two become one ${(worst * 100).toFixed(0)} in 100 of it in one picture`);
  let dark = 0;
  was = null;
  const cycle = R.makeCycle(0, N, { detail: 'low' });
  const [w, h] = [480, 270];
  const f0 = 47.9 / 60;
  let id = -1;
  for (let k = 0; k < 90; k += 1) {
    const f = f0 + k / 30 / 600;
    const now = X.nowOf(cycle, f, w, { s: w, ox: 0, oy: -15 });
    const ones = X.onesOf(cycle, now, w, h, { w, h, f, minutes: 10, ground: 0xff000000, s: w, flat: null, disc: (mass) => X.greatDark(mass) * w, grown: null, ink: () => 0xffc0c0ff, size: () => 0.6, one: () => false, ws: 0, hs: 0, cell: null }, 1);
    X.layLineOf(now, h, ones.darks, ones.marks);
    // (The largest that the edge is about to have.)
    if (id < 0) id = ones.shown.filter((s) => s.near > 0.05 && s.rings.length === 1).sort((p, q) => q.discs[0].r - p.discs[0].r)[0]?.id ?? -1;
    const one = ones.shown.find((s) => s.id === id);
    if (one === undefined) { if (was !== null) dark = Math.max(dark, was / arc); break; }
    const { hole } = one.rings[0];
    const mine = steady(hole.r, 60).map((m) => ({ ...m, at: m.at - 3 }));
    const [is] = arcOf({ ...hole }, mine, k / 30);
    if (was !== null) dark = Math.max(dark, Math.abs(is - was) / arc);
    was = is;
  }
  assert.ok(id >= 0, 'one that goes in is found');
  assert.ok(dark < 0.1, `as the dark takes it ${(dark * 100).toFixed(0)} in 100 in one picture`);
  return `${(arc / own * 100).toFixed(1)} in 100 of the ring's light; at the most ${(worst * 100).toFixed(1)} in 100 of it in one picture as two become one, ${(dark * 100).toFixed(1)} as the dark takes it`;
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

claim('BLOCK: the same date at every depth', () => {
  const coast = { x: new Float32Array(0), y: new Float32Array(0), heaviest: -1, spacing: 0.1, side: 1 };
  const [face, deep] = [0, 0.2].map((z) => B.darkDateAt(coast, 0.5, 0.3, z) * 60);
  assert.ok(Number.isFinite(deep) && deep === face, `at the first cut ${face}, at depth 0.2 ${deep}`);
  assert.ok(Math.abs(face - 47.95) < 0.03, clock(face));
  return `x 0.5: ${clock(face)} at the first cut and at depth 0.2`;
});
