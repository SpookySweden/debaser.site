/**
 * THE ONE CENTRE (`?ending=1`, app/lib/backdrops/cyclical/ending.ts): from the turn everything on the map falls to its heaviest hole, whose dark grows by what it takes.
 *   1. GROWS: the dark reaches nowhere at the turn, only ever farther after it, past the top of the map before the end, and everything is in by the last swallow.
 *   2. LAST: no place goes in later than the one farthest from the centre, and that place never moves.
 *   3. FALLS: nobody is farther from the centre a minute later than before; who is nearer goes in sooner; and what is left outside spreads out: the mean gap between near neighbours grows.
 *   4. ONE WAY: a picture of the whole map is thinner on the centre's side than on the other (what one sees from a place that is not the centre).
 *   5. WEIGHT: every hole weighs at POINT B what it weighs with the switch off.
 *   6. OFF: with the switch off every date and every place is what the law without it gives; and with it on, all of it up to the turn and from POINT B on.
 *   7. HOLES: a hole goes into the dark as it meets it: at its date it stands at the edge. So do the galaxies the dark takes, 95 in 100 to a hundredth of the map.
 *   8. ONE SUM: the quick way all places are moved by is the plain one's answer.
 *   9. ONE SIDE: in the resting view the dark is in the middle at first, then at one side of the picture and gaining, with nothing of it at the other until 47:00; at the end the last place is in the middle.
 *  10. CROWDED: the last light is a crowd and no few specks: at 48:00 and 49:00 there are so many galaxies still outside.
 * Plants (each must fail its own claim). Run: node Temp/check-omega-one-centre.cjs
 */
'use strict';
const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { light } = require('./THE-VIEW/load.cjs');

const PLANTS = {
  'the dark shrinks as the map does': ['ending.ts', 'reach = Math.min(Math.max(reach, (ONE_CENTRE.wide * mass) / width)', 'reach = Math.min((ONE_CENTRE.wide * mass) / width / (1 + k / 300)', /GROWS/],
  'a map that does not close': ['ending.ts', 'let [px, py] = [0, -y / (W * H)];', 'let [px, py] = [0, 0];', /LAST/],
  'it pushes': ['ending.ts', 'const part = Math.sqrt(off / far);', 'const part = Math.sqrt(far / off);', /FALLS/],
  'the quick sum is another': ['ending.ts', 'const keep = Math.sqrt(left / (far * (1 + aside * aside)));', 'const keep = Math.sqrt(left / far) * 0.99;', /ONE SUM/],
  'nothing falls': ['ending.ts', 'FELL.x = cx + (dx - dy * aside) * keep;', 'FELL.x = x; FELL.y = y; return;', /FALLS|ONE WAY/],
  'what the edge takes is nobody\'s': ['rails.ts', 'weighedAt(swallow[i], joins[h]);', 'Infinity;', /WEIGHT/],
  'the dark comes late': ['ending.ts', 'made.date[i] = Math.min(hi * dt,', 'made.date[i] = Math.min(hi * dt * 0.8,', /HOLES/],
  'the view stays with the centre': ['ending.ts', 'return { x: x * there + on, y:', 'return { x: x * there, y:', /ONE SIDE/],
  'the switch left on': ['ending-switch.ts', 'on: false as boolean', 'on: true as boolean', /OFF/],
  'the holes take nearly all': ['drawing-in.ts', 'distance > ONE_CENTRE.holds * coast.spacing', 'false', /CROWDED/],
  'all leaps at the turn': ['ending.ts', '(f - WIDTH.turn) / (STILL_FROM - WIDTH.turn))) * SERIES;', '(f + 0.04 - WIDTH.turn) / (STILL_FROM - WIDTH.turn))) * SERIES;', /OFF/],
};
const plant = PLANTS[process.env.ONE_CENTRE_PLANT ?? ''];
if (process.env.ONE_CENTRE_CHILD !== '1') {
  const run = (name) => new Promise((done) => {
    execFile(process.execPath, [__filename], { env: { ...process.env, ONE_CENTRE_CHILD: '1', ONE_CENTRE_PLANT: name }, encoding: 'utf8', maxBuffer: 1 << 26 }, (error, out, err) => done({ name, code: error ? 1 : 0, out: `${out}${err}` }));
  });
  (async () => {
    const names = ['', ...Object.keys(PLANTS)], all = [];
    await Promise.all([0, 1, 2].map(async () => { while (names.length > 0) all.push(await run(names.shift())); }));
    const clean = all.find((one) => one.name === '');
    process.stdout.write(clean.out);
    let missed = clean.code;
    for (const [name, [, , , want]] of Object.entries(PLANTS)) {
      const { code, out } = all.find((one) => one.name === name);
      const failed = out.split('\n').filter((line) => line.includes('FAIL'));
      const red = code !== 0 && failed.some((line) => want.test(line));
      console.log(`  ${red ? 'red ' : 'MISS'} plant ${name}: ${failed.map((line) => line.trim().slice(5, 110)).join(' | ') || out.slice(-300)}`);
      if (!red) missed += 1;
    }
    if (missed === 0) console.log(`check-omega-one-centre: green, and ${Object.keys(PLANTS).length} plants red`);
    process.exit(missed === 0 ? 0 : 1);
  })();
  return;
}

let found = plant === undefined;
const e = light((file, source) => {
  if (plant === undefined || !file.replace(/\\/g, '/').endsWith(`cyclical/${plant[0]}`)) return source;
  found = source.split(plant[1]).length === 2;
  return source.replace(plant[1], () => plant[2]);
});
const [E, S, D, R, O] = ['ending.ts', 'ending-switch.ts', 'drawing-in.ts', 'rails.ts', 'drawing-out.ts'].map((name) => e.lib(`cyclical/${name}`));
assert.ok(found, 'the plant finds its place');
let failed = 0;
const claim = (name, fn) => {
  try {
    console.log(`  ok   ${name}: ${fn()}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL ${name}: ${String(error.message).split('\n')[0]}`);
  }
};
const [TURN, STILL, LAST, N] = [0.6, 0.85, R.LAST_SWALLOW, 4093];
const as = S.ONE_CENTRE.on;
const off = R.makeCycle(0, N, { detail: 'low' });
const offAt = [0.3, 0.595, 0.6, 0.7, 0.8, 0.85, 0.93].map((f) => R.stateAt(off, f));
S.ONE_CENTRE.on = true;
const on = R.makeCycle(0, N, { detail: 'low' });
const at = (f) => R.stateAt(on, f);
const { coast, heaviest, joins } = D.drawnIn(on);
const [cx, cy] = [coast.x[heaviest], coast.y[heaviest]];
const far = (x, y) => D.apart(x, y, cx, cy);
const minute = (m) => m / 60;

/** How many of two long lists differ. (Never `deepEqual` for these: where they differ it writes the whole difference out, and a computer of GitHub's ran out of memory on it, twice.) */
const differ = (a, b) => { let n = a.length === b.length ? 0 : Infinity; for (let i = 0; i < a.length && i < b.length; i += 1) if (a[i] !== b[i]) n += 1; return n; };

claim('1 GROWS', () => {
  assert.equal(E.reachAt(TURN), 0);
  let was = 0;
  for (let f = TURN; f <= LAST; f += 0.0005) { const now = E.reachAt(f); assert.ok(now >= was - 1e-12, `smaller at ${(f * 60).toFixed(2)}`); was = now; }
  const reach = [40, 44, 48, 50].map((m) => E.reachAt(minute(m)));
  assert.ok(reach[0] > 0.02 && reach[0] < 0.08 && reach[1] > 1.5 * reach[0] && reach[2] > 0.25, `it reaches ${reach.map((r) => r.toFixed(3))}`);
  const last = E.centreDate(0.5, 0.25);
  assert.ok(last > minute(50) && last < LAST, `the last place goes in at ${(last * 60).toFixed(2)}`);
  return `${reach.map((r) => r.toFixed(3)).join(', ')} of the map's width at 40, 44, 48 and 50; the last place at ${(last * 60).toFixed(2)}`;
});
claim('2 LAST', () => {
  const last = E.centreDate(0.5, 0.25);
  for (let x = 0; x <= 0.5; x += 0.025) for (let y = 0; y <= 0.25; y += 0.025) assert.ok(E.centreDate(x, y) <= last + 1e-9, `${x.toFixed(3)}, ${y.toFixed(3)} goes in later`);
  let moved = 0;
  for (const m of [40, 45, 48, 50]) { E.fallTo(E.flowAt(minute(m)), 0.3, 0.2, 0.8 - 1e-9, 0.45 - 1e-9); moved = Math.max(moved, D.apart(E.FELL.x, E.FELL.y, 0.8, 0.45)); }
  assert.ok(moved < 1e-3, `the farthest place has gone ${moved.toFixed(4)}`);
  return `nobody later; it has gone ${moved.toFixed(5)}`;
});
claim('3 FALLS', () => {
  const places = Array.from({ length: 400 }, (_, i) => [((i * 0.61803) % 1), ((i * 0.38197 * 1.7) % 1) / 2]);
  let most = 0;
  for (const [x, y] of places) {
    let was = far(x, y);
    for (let m = 36.5; m < 50; m += 1) { E.fallTo(E.flowAt(minute(m)), cx, cy, x, y); const now = far(E.FELL.x, E.FELL.y); assert.ok(now <= was + 1e-6, `one goes out again at ${m}`); most = Math.max(most, was - now); was = now; }
  }
  assert.ok(most > 0.05, `the farthest step in a minute is ${most.toFixed(3)}`);
  // (Two neighbours far from the centre: a small square's size then, against what it was.)
  const size = (m) => { const o = [[0, 0], [0.01, 0], [0, 0.01]].map(([a, b]) => { E.fallTo(E.flowAt(minute(m)), 0.3, 0.2, 0.62 + a, 0.38 + b); return [E.FELL.x, E.FELL.y]; }); return Math.abs((o[1][0] - o[0][0]) * (o[2][1] - o[0][1]) - (o[1][1] - o[0][1]) * (o[2][0] - o[0][0])) / 1e-4; };
  const spread = [40, 44, 47].map(size);
  assert.ok(spread[0] > 1.005 && spread[1] > spread[0] && spread[2] > spread[1] + 0.05, `a small square is ${spread.map((v) => v.toFixed(2))} of itself`);
  return `nobody goes out; a small square far off is ${spread.map((v) => v.toFixed(2)).join(', ')} times itself at 40, 44 and 47`;
});
claim('4 ONE WAY', () => {
  // (From a place a quarter of the map from the centre: how many are still outside on its side and on the other, each way as far, in a strip along the way to it.)
  const thin = [36.1, 46.5].map((m) => {
    const s = at(minute(m)), ex = cx + 0.25;
    let [near, other] = [0, 0];
    for (let i = 0; i < s.matterX.length; i += 1) { if (s.matterIn[i] === 1) continue; let d = s.matterX[i] - ex; d -= Math.round(d); if (Math.abs(d) > 0.22 || D.apart(s.matterX[i], s.matterY[i], s.matterX[i], cy) > 0.1) continue; if (d < 0) near += 1; else other += 1; }
    return near / other;
  });
  assert.ok(thin[1] < 0.6 * thin[0] && thin[1] < 0.9, `towards the centre against away from it: ${thin.map((v) => v.toFixed(2))}`);
  return `towards the centre against away from it ${thin.map((v) => v.toFixed(2)).join(' at 36:06, ')} at 46:30`;
});
claim('5 WEIGHT', () => {
  const [a, b] = [offAt[5].holeMass, at(STILL).holeMass];
  assert.equal(a.length, b.length);
  for (let k = 0; k < a.length; k += 1) assert.ok(Math.abs(a[k] - b[k]) < 1e-9, `hole ${k}: ${b[k].toFixed(3)} against ${a[k].toFixed(3)}`);
  return `${a.length} holes, each the same`;
});
claim('6 OFF', () => {
  assert.equal(as, false, 'the switch is on as the site is shipped');
  const same = (a, b, what) => { for (const key of ['gooX', 'gooY', 'matterX', 'matterY', 'holeX', 'holeY']) assert.equal(differ(a[key], b[key]), 0, `${what}: ${key} differs`); };
  [0.3, 0.595, 0.6].forEach((f, k) => same(offAt[k], at(f), `on, at ${(f * 60).toFixed(1)}`));
  // (And at the first moment after the turn nobody has leapt: a tenth of a cell of the widest picture at most.)
  // (The one of them with the switch off: it is asked as the places are laid.)
  S.ONE_CENTRE.on = false;
  const a = R.stateAt(off, 0.60002);
  S.ONE_CENTRE.on = true;
  const b = at(0.60002);
  let leap = 0;
  for (let i = 0; i < a.matterX.length; i += 1) if (D.apart(a.matterX[i], a.matterY[i], cx, cy) > 0.02) leap = Math.max(leap, D.apart(a.matterX[i], a.matterY[i], b.matterX[i], b.matterY[i]));
  assert.ok(leap < 0.0002, `one has leapt ${leap.toFixed(5)} of the map at the turn`);
  // (From POINT B all is inside, and the holes are where they were; where a thing stands that is inside is nobody's to see.)
  [[5, 0.85], [6, 0.93]].forEach(([k, f]) => { const now = at(f); for (const key of ['holeX', 'holeY', 'holeMass']) assert.equal(differ(offAt[k][key], now[key]), 0, `on, at ${(f * 60).toFixed(1)}: ${key} differs`); for (const s of [offAt[k], now]) assert.ok(s.matterIn.every((v) => v === 1) && s.gooIn.every((v) => v === 1), 'something is still outside'); });
  S.ONE_CENTRE.on = false;
  try {
    const again = R.makeCycle(0, N, { detail: 'low' });
    assert.equal(differ(again.swallow, off.swallow), 0, 'other dates');
    assert.equal(D.centreAt(again, 0.7), null);
    assert.deepEqual(O.massPlace(again, 0.3, 0.2, 0.7), { x: 0.3, y: 0.2 });
    same(offAt[3], R.stateAt(again, 0.7), 'off, at 42');
  } finally { S.ONE_CENTRE.on = true; }
  assert.ok(differ(offAt[3].matterX, at(0.7).matterX) > 1000, 'on, at 42:00, nothing is elsewhere');
  return 'switched off all is as without it; switched on it is so to the turn and from POINT B on';
});
claim('7 HOLES', () => {
  let [n, worst] = [0, 0];
  for (let k = 0; k < joins.length; k += 1) {
    if (k === heaviest || !(joins[k] > TURN) || !(joins[k] < LAST - 1e-4)) continue;
    const s = at(joins[k]), ahead = far(s.holeX[k], s.holeY[k]) - E.reachAt(joins[k]);
    assert.ok(Math.abs(ahead) < 0.02, `hole ${k} is ${ahead.toFixed(3)} from the edge at its date`);
    worst = Math.max(worst, Math.abs(ahead));
    n += 1;
  }
  assert.ok(n >= 5, `${n} holes go in`);
  const outside = [];
  for (const m of [40, 44, 47, 49]) {
    const s = at(minute(m)), reach = E.reachAt(minute(m));
    for (let i = 0; i < on.matter.n; i += 1) if (on.by[i] === D.BY_EDGE && on.swallow[i] < minute(m) && on.swallow[i] > minute(m) - 0.002) outside.push(far(s.matterX[i], s.matterY[i]) - reach);
  }
  // (The moment is its patch's; one dot in a hundred is drawn on the thread beside, and goes a little early.)
  outside.sort((a, b) => a - b);
  const [most, few] = [outside[Math.floor(outside.length * 0.95)], outside[outside.length - 1]];
  assert.ok(outside.length > 20 && most < 0.012 && few < 0.06, `${outside.length} galaxies gone in the last seconds: 95 in 100 within ${most.toFixed(3)} of the edge, the farthest ${few.toFixed(3)} outside`);
  return `${n} holes, each within ${worst.toFixed(3)} of the edge at its date; ${outside.length} galaxies just gone, 95 in 100 no more than ${most.toFixed(3)} outside, the farthest ${few.toFixed(3)}`;
});
claim('10 CROWDED', () => {
  const left = [48, 49].map((m) => { const s = at(minute(m)); let n = 0; for (let i = 0; i < s.matterIn.length; i += 1) if (s.matterIn[i] !== 1) n += 1; return (100 * n) / s.matterIn.length; });
  assert.ok(left[0] > 17 && left[1] > 9, `outside, in 100: ${left.map((v) => v.toFixed(0))}`);
  return `outside at 48:00 and 49:00 are ${left.map((v) => v.toFixed(0)).join(' and ')} in 100`;
});
claim('8 ONE SUM', () => {
  const [xs, ys] = [new Float32Array(500), new Float32Array(500)];
  for (let i = 0; i < 500; i += 1) [xs[i], ys[i]] = [(i * 0.61803) % 1, ((i * 0.7548) % 1) / 2];
  let most = 0;
  for (const m of [38, 43, 47, 50]) {
    const [a, b] = [xs.slice(), ys.slice()];
    E.fallMany(E.flowAt(minute(m)), cx, cy, a, b, 0, 1);
    for (let i = 0; i < 500; i += 1) { E.fallTo(E.flowAt(minute(m)), cx, cy, xs[i], ys[i]); most = Math.max(most, D.apart(a[i], b[i], E.FELL.x, E.FELL.y)); assert.ok(a[i] >= 0 && a[i] < 1 && b[i] >= 0 && b[i] < 0.5, 'one is off the map'); }
  }
  assert.ok(most < 1e-5, `they differ by ${most.toFixed(5)}`);
  return `2,000 places, the same to ${most.toExponential(1)} of the map`;
});
claim('9 ONE SIDE', () => {
  // (Where the two edges of the dark stand across the picture, in half pictures from its middle: over 1, it is not seen.)
  const seen = (m, x0 = 0.3, y0 = 0.2) => { const f = minute(m), by = E.slidAt(f, x0, y0), half = 0.5 / E.nearerAt(f); let o = by.x + 0.5 - x0; o -= Math.round(o); if (o < 0) o += 1; return { near: (o - E.reachAt(f)) / half, other: (1 - o - E.reachAt(f)) / half, o }; };
  for (const m of [41, 41.7, 42.3]) { const { o } = seen(m); assert.ok(Math.min(o, 1 - o) < 0.01, `at ${m} the centre is ${o.toFixed(2)} off the middle`); }
  let was = 1;
  for (let m = 45.5; m <= 49.5; m += 0.5) { const { near, other } = seen(m); assert.ok(near > 0.05 && near < 0.65 && near <= was + 0.01, `at ${m} its edge is ${near.toFixed(2)} from the middle, ${was.toFixed(2)} before`); if (m <= 47) assert.ok(other > 1, `at ${m} it is at the other side too: ${other.toFixed(2)}`); was = near; }
  const end = E.slidAt(minute(50.5), 0.3, 0.2), off = D.apart(0.5 + end.x, 0.25 + end.y, 0.8, 0.45);
  assert.ok(off < 0.01, `the last place is ${off.toFixed(3)} off the middle at the end`);
  return `its edge ${[46, 47, 48, 49].map((m) => seen(m).near.toFixed(2)).join(', ')} half pictures from the middle at 46, 47, 48 and 49; the other ${[46, 47, 49].map((m) => seen(m).other.toFixed(2)).join(', ')} at 46, 47 and 49`;
});
process.exit(failed === 0 ? 0 : 1);
