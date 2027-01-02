/**
 * PAST THE SHAPE (`?whole=1`, app/lib/backdrops/cyclical/through-journey.ts, farther-out.ts): from THE WHOLE's last stop a roll out more goes back in time, to a point, into the black where the crossing begins; and all of it backwards.
 *   1. LAW: the way back only goes back, never by more minutes than the way is long, from every hour of the cycle; and there and back is the same hour.
 *   2. BACK: rolled out from the shape the hour only falls, with no leap, and the shape only gets smaller; then it is black, in line 1 of the same universe, at 0:00, and a roll on is the crossing with its ball.
 *   3. AGAIN: rolled in again the hour only rises, to the hour there is by then, and the picture is that of whoever stood there all along.
 *   4. UP: out of the black, rolled in, one comes back up to the shape, turned as one left it, in everybody's line.
 *   5. KEPT: a tab pinned to a universe and an hour of its own gets those back, from the shape and from the black.
 *   6. HOME: by W from the stretch and from the black one is at the map, now.
 *   7. WORDS: at the last stop that a roll more goes on, past it that it is earlier; the page's clock goes along and is given back.
 *   8. OFF: short of the last stop a roll is THE WHOLE's own.
 * Plants (each must fail its own claim). Run: node Temp/check-omega-farther-out.cjs
 */
'use strict';
const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { crossing } = require('./THROUGH/kit.cjs');

const PLANTS = {
  'by the width alone': ['farther-out.ts', 'const MINUTES = 5;', 'const MINUTES = 5000;', /LAW/],
  'it stops short': ['through-journey.ts', 'way.to = way.to >= all ? all + 1 : way.to;', 'way.to = Math.min(all - 1, way.to);', /BACK/],
  'the point does not shrink': ['through-journey.ts', 'smallerAt(state.cosmos.rails.f) * 2 ** ((-BACK.small * past) / BACK.last)', 'smallerAt(state.cosmos.rails.f)', /BACK/],
  'everybody\'s line in the black': ['through-journey.ts', '    THROUGH.line = 1;\n', '', /BACK/],
  'nobody beside the centre': ['through-journey.ts', '    cosmos.root.roamed = false;\n', '', /BACK/],
  'its hour stands still meanwhile': ['through-journey.ts', '  way.own = ownHour(way, values);\n  const all = allBack(way);\n  // (A', '  const all = allBack(way);\n  // (A', /AGAIN/],
  'turned another way': ['through-journey.ts', 'turn: way.road.turn, tip: way.road.tip', 'turn: way.road.turn + 1, tip: way.road.tip', /UP/],
  'the pin is lost': ['through-journey.ts', 'whole: true, pin: PINNED.by }', 'whole: true, pin: null }', /KEPT/],
  'home in the other line': ['through-journey.ts', '  THROUGH.line = 0;\n  PINNED.by = way.pin;\n', '  PINNED.by = way.pin;\n', /HOME/],
  'home, but not at the map': ['through-journey.ts', '  if ((outOf(state)?.road ?? null) !== null) wholeDoor', '  if (false) wholeDoor', /HOME/],
  'nobody is held': ['through-journey.ts', 'holds: BACK.holds });', 'holds: 0 });', /BACK/],
  'it says nothing': ['through-journey.ts', 'had.push({ id: THROUGH_ON', '[].push({ id: THROUGH_ON', /WORDS/],
  'from anywhere': ['through-journey.ts', "if (!OUTWARD.has(name) || THROUGH.line !== 0 || !standsWhole(state, env)) return", "if (!OUTWARD.has(name) || THROUGH.line !== 0 || outOf(state)?.road == null) return", /OFF/],
};
const plant = PLANTS[process.env.FARTHER_PLANT ?? ''];
if (process.env.FARTHER_CHILD !== '1') {
  const run = (name) => new Promise((done) => {
    execFile(process.execPath, [__filename], { env: { ...process.env, FARTHER_CHILD: '1', FARTHER_PLANT: name }, encoding: 'utf8', maxBuffer: 1 << 26 }, (error, out, err) => done({ name, code: error ? 1 : 0, out: `${out}${err}` }));
  });
  (async () => {
    const names = ['', ...Object.keys(PLANTS)], all = [];
    await Promise.all([0, 1, 2, 3].map(async () => { while (names.length > 0) all.push(await run(names.shift())); }));
    const clean = all.find((one) => one.name === '');
    process.stdout.write(clean.out);
    let missed = clean.code;
    for (const [name, [, , , want]] of Object.entries(PLANTS)) {
      const { code, out } = all.find((one) => one.name === name);
      const failed = out.split('\n').filter((line) => line.includes('FAIL'));
      const red = code !== 0 && failed.some((line) => want.test(line));
      console.log(`  ${red ? 'red ' : 'MISS'} plant ${name}: ${failed.map((line) => line.trim().slice(5, 130)).join(' | ') || out.slice(-300)}`);
      if (!red) missed += 1;
    }
    if (missed === 0) console.log(`check-omega-farther-out: green, and ${Object.keys(PLANTS).length} plants red`);
    process.exit(missed === 0 ? 0 : 1);
  })();
  return;
}

let found = plant === undefined;
const planted = plant === undefined ? null : (file, source) => {
  if (!file.replace(/\\/g, '/').endsWith(`cyclical/${plant[0]}`)) return source;
  found = source.split(plant[1]).length === 2;
  return source.replace(plant[1], () => plant[2]);
};
const BLACK = 0xff000000;
const differ = (a, b) => { let n = a.length === b.length ? 0 : Infinity; for (let i = 0; i < a.length && i < b.length; i += 1) if (a[i] !== b[i]) n += 1; return n; };
/** Matter of our own, a ball of it, for the hours with a web. */
function bodyOf(P, n, many = 40_000) {
  const at = new Int16Array(many * 3 * P.MOMENTS), thick = new Uint8Array(many * P.MOMENTS), share = new Uint8Array(many), hot = new Uint8Array(many);
  let seed = 11;
  const random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  for (let i = 0; i < many; i += 1) {
    const [a, r, u] = [random() * 6.283, Math.cbrt(random()) * 0.8, random() * 2 - 1];
    [share[i], hot[i]] = [40 + random() * 200, random() * 240];
    for (let k = 0; k < P.MOMENTS; k += 1) {
      const o = (k * many + i) * 3, s = Math.sqrt(1 - u * u);
      [at[o], at[o + 1], at[o + 2]] = [Math.cos(a) * r * s * P.UNIT, u * r * P.UNIT, Math.sin(a) * r * s * P.UNIT];
      thick[k * many + i] = 40 + random() * 150;
    }
  }
  return { off: [0.1, -0.05], n, count: many, grow: Float32Array.from([0.05, 0.1, 0.2, 0.4]), at, thick, share, hot };
}
/** A tab at the whole map, THE WHOLE's road open. `pin`: a moment of its own. */
async function atMap({ f = 0.5, pin = null, ...over } = {}) {
  const c = crossing({ w: 240, h: 136, line: 0, f, minutes: 60, planted, ...over });
  if (!found) { console.log('  the plant has no place in the file'); process.exit(2); }
  const J = c.e.lib('cyclical/whole-journey.ts'), P = c.e.lib('cyclical/whole-points.ts');
  if (pin !== null) c.e.C.PINNED.by = { at: pin, from: c.e.clock.now, minutes: 60 };
  c.act('whole-on');
  await new Promise((done) => setTimeout(done, 30));
  c.step(3);
  c.act('survey');
  c.step(120);
  const put = () => { const out = J.outOf(c.state); if (out.bodies.here?.n !== c.state.cosmos.n) Object.assign(out.bodies, { here: bodyOf(P, c.state.cosmos.n), asked: c.state.cosmos.n }); };
  put();
  return { ...c, J, put, out: () => J.outOf(c.state), id: (name) => c.E.meters(c.state, c.values, c.env).find((m) => m.id === name)?.value };
}
/** And rolled out to all of it. */
async function atShape(over) {
  const c = await atMap(over);
  for (let k = 0; k < 14; k += 1) { if (!c.J.standsWhole(c.state, c.env)) c.act('wheel-out'); c.step(20); }
  c.step(200);
  assert.ok(c.J.standsWhole(c.state, c.env), 'one does not stand at the whole');
  return c;
}
/** How many cells the shape is high. (What it hangs in is the corner's.) */
const highOf = (px, w, h) => { let [top, foot] = [h, -1]; for (let y = 0; y < h; y += 1) { let lit = 0; for (let x = 0; x < w; x += 1) { const v = px[y * w + x]; if (v !== px[0] && ((v & 255) + ((v >>> 8) & 255) + ((v >>> 16) & 255)) > 40) lit += 1; } if (lit > 0) { top = Math.min(top, y); foot = y; } } return Math.max(0, foot - top + 1); };
let failed = 0;
const claims = [];
const claim = (name, fn) => void claims.push([name, fn]);

claim('1 LAW', async () => {
  const c = crossing({ w: 240, h: 136, line: 0, planted }), F = c.e.lib('cyclical/farther-out.ts');
  if (!found) { console.log('  the plant has no place in the file'); process.exit(2); }
  let most = 0;
  for (const from of [0.05, 0.3, 0.6, 0.7, 0.8, 0.9, 0.99]) {
    const whole = F.wayBackFrom(from);
    let was = from;
    for (let way = 0.05; way < whole; way += 0.05) {
      const now = F.hourBack(from, way), minutes = (was - now) * 60;
      assert.ok(now < was, `from ${(from * 60).toFixed(0)}:00 it does not go back at ${(was * 60).toFixed(2)}`);
      assert.ok(minutes < 0.4, `from ${(from * 60).toFixed(0)}:00 it leaps by ${minutes.toFixed(2)} minutes at ${(was * 60).toFixed(1)}`);
      assert.ok(Math.abs(F.wayBackFrom(now) + way - whole) < 1e-3, 'there and back is another hour');
      most = Math.max(most, minutes);
      was = now;
    }
    assert.equal(F.hourBack(from, whole + 0.1), 0);
  }
  return `from seven hours: at most ${(most * 60).toFixed(0)} seconds of the universe a picture at full speed; 24:00 is ${F.wayBackFrom(0.4).toFixed(1)} doublings from the beginning, 48:00 ${F.wayBackFrom(0.8).toFixed(1)}`;
});
claim('2 BACK', async () => {
  const c = await atShape({ f: 0.4 }), high = [], began = c.hour().f;
  let [f, rolls, tall] = [c.hour().f, 0, highOf(c.draw(), c.w, c.h)];
  assert.ok(tall > 60, `the shape is ${tall} cells high`);
  high.push(tall);
  for (; rolls < 60 && c.way()?.at !== 'black'; rolls += 1) {
    c.act('wheel-out');
    for (let k = 0; k < 8 && c.way()?.at !== 'black'; k += 1) {
      c.step(1);
      const now = c.hour().f;
      if (c.way()?.at !== 'back') break;
      assert.ok(now <= f + 1e-4 && (f - now) * 60 < 0.5, `at roll ${rolls} the hour goes from ${(f * 60).toFixed(2)} to ${(now * 60).toFixed(2)}`);
      f = now;
      if (k % 4 === 3) {
        const cells = highOf(c.draw(), c.w, c.h);
        assert.ok(cells <= tall + 3, `at ${(f * 60).toFixed(2)} the shape is ${cells} cells high, and was ${tall}`);
        high.push((tall = cells));
      }
    }
  }
  assert.equal(c.way()?.at, 'black', `after ${rolls} rolls it is ${c.way()?.at}`);
  assert.ok(tall <= 3, `the last picture of it is ${tall} cells high: no point`);
  const px = c.draw();
  assert.ok(px.every((v) => v === BLACK), 'there is something in the black');
  assert.ok(c.T.THROUGH.line === 1 && c.hour().n === c.n && c.hour().f < 1e-6, `line ${c.T.THROUGH.line}, universe ${c.hour().n}, ${c.hour().f}`);
  // (Rolling on and on one is held in it, for a little.)
  for (let k = 0; k < 4; k += 1) { c.act('wheel-out'); c.step(8); }
  assert.equal(c.way().at, 'black', 'who rolls on and on goes through the black and never knows');
  c.step(40);
  let steps = 0;
  while (!c.way().inside && c.way().at === 'black' && steps < 200) { c.step(1); steps += 1; }
  assert.ok(c.way().inside, `after ${steps} steps nobody stands beside the centre`);
  for (let k = 0; k < 19; k += 1) { c.act('wheel-out'); c.step(8); }
  const ball = c.draw(), black = ball.reduce((n, v) => n + (v === BLACK ? 1 : 0), 0) / ball.length;
  assert.ok(c.way().at === 'out' && black > 0.02 && black < 0.9, `it is ${c.way().at}, ${(black * 100).toFixed(0)} in 100 black`);
  return `${rolls} rolls from ${(began * 60).toFixed(0)}:00; the shape ${high.filter((v, k) => k % 6 === 0).join(', ')} cells high; beside the centre after ${steps} steps; the ball is there`;
});
claim('3 AGAIN', async () => {
  const c = await atShape({ f: 0.45 }), t0 = c.e.clock.now;
  for (let k = 0; k < 9; k += 1) { c.act('wheel-out'); c.step(8); }
  c.step(3000);
  assert.ok(c.way()?.at === 'back' && c.hour().f < 0.3, `it is ${(c.hour().f * 60).toFixed(1)}`);
  let f = c.hour().f;
  for (let k = 0; k < 40 && c.way() !== undefined; k += 1) {
    c.act('wheel-in');
    for (let j = 0; j < 8 && c.way() !== undefined; j += 1) { c.step(1); const now = c.hour().f; assert.ok(now >= f - 1e-9 && (now - f) * 60 < 0.5, `the hour goes from ${(f * 60).toFixed(2)} to ${(now * 60).toFixed(2)}`); f = now; }
  }
  assert.equal(c.way(), undefined, 'rolled in again one is still past the shape');
  const real = c.e.C.cycleAt(c.e.clock.now, 60);
  assert.ok(Math.abs(c.hour().f - real.f) < 1e-9, `it is ${(c.hour().f * 60).toFixed(3)}, for everybody ${(real.f * 60).toFixed(3)}`);
  const at = c.e.clock.now, turn = c.out().road.turn;
  c.step(60);
  const mine = c.draw(), d = await atShape({ f: 0.45 });
  d.e.clock.now = at;
  d.step(60);
  const theirs = d.draw(), cells = differ(mine, theirs);
  assert.ok(cells < 0.01 * mine.length, `${cells} of ${mine.length} cells are not those of who stood there all along`);
  return `back at ${(f * 60).toFixed(1)}, ${((at - t0) / 1000).toFixed(0)} seconds after, everybody's own hour; ${cells} cells of ${mine.length} differ; turned by ${turn.toFixed(2)}`;
});
claim('4 UP', async () => {
  const c = await atShape({ f: 0.5 });
  c.out().road = { ...c.out().road, turn: 2.1, tip: 0.2 };
  for (let k = 0; k < 60 && c.way()?.at !== 'black'; k += 1) { c.act('wheel-out'); c.step(8); }
  c.step(200);
  assert.ok(c.way().at === 'black' && c.way().inside, 'never in the black');
  c.act('wheel-in');
  assert.ok(c.way().at === 'back' && c.T.THROUGH.line === 0, `rolled in out of the black it is ${c.way().at}, line ${c.T.THROUGH.line}`);
  let f = 0;
  for (let k = 0; k < 60 && c.way() !== undefined; k += 1) {
    c.act('wheel-in');
    for (let j = 0; j < 8 && c.way() !== undefined; j += 1) { c.step(1); const now = c.hour().f; assert.ok(now >= f - 1e-9 && (now - f) * 60 < 0.5, `the hour goes from ${(f * 60).toFixed(2)} to ${(now * 60).toFixed(2)}`); f = now; }
  }
  const real = c.e.C.cycleAt(c.e.clock.now, 60), { turn, tip } = c.out().road;
  assert.ok(c.way() === undefined && c.J.standsWhole(c.state, c.env), 'one does not stand at the whole again');
  assert.ok(Math.abs(c.hour().f - real.f) < 1e-9 && c.hour().n === real.n, `it is ${(c.hour().f * 60).toFixed(2)}`);
  assert.ok(Math.abs(turn - 2.1) < 1e-6 && Math.abs(tip - 0.2) < 1e-6, `it is turned by ${turn.toFixed(2)}, ${tip.toFixed(2)}`);
  assert.equal(c.state.rung, 'cosmos', 'a galaxy of the other line stands beneath it');
  c.act('wheel-out');
  c.step(30);
  assert.equal(c.way()?.at, 'back', 'the road cannot be gone a second time');
  return `up to ${(f * 60).toFixed(1)}, turned as it was, and out again`;
});
claim('5 KEPT', async () => {
  const said = [];
  for (const far of [6, 60]) {
    const c = await atShape({ n: 4300, f: 0.2, pin: 674.75 }), by = c.e.C.PINNED.by;
    for (let k = 0; k < far && c.way()?.at !== 'black'; k += 1) { c.act('wheel-out'); c.step(8); }
    assert.equal(c.way().at, far > 6 ? 'black' : 'back');
    c.step(150);
    for (let k = 0; k < 70 && c.way() !== undefined; k += 1) { c.act('wheel-in'); c.step(8); }
    assert.ok(c.way() === undefined && c.e.C.PINNED.by === by, 'its pin is not given back');
    const { n, f } = c.hour();
    assert.ok(n === 674 && f > 0.75 && f < 0.78, `it is ${n}, ${(f * 60).toFixed(2)}`);
    said.push(`${n} at ${(f * 60).toFixed(2)}`);
  }
  return said.join(' and ');
});
claim('6 HOME', async () => {
  const said = [];
  for (const far of [8, 60, 90]) {
    const c = await atShape({ f: 0.5 });
    for (let k = 0; k < far && c.way()?.at !== 'black'; k += 1) { c.act('wheel-out'); c.step(8); }
    c.step(100);
    // (And from the whole of the other line, a roll out for everything there is.)
    if (far === 90) { for (let k = 0; k < 80 && !c.J.standsWhole(c.state, c.env); k += 1) { c.act('wheel-out'); c.step(20); } assert.ok(c.J.standsWhole(c.state, c.env) && c.T.THROUGH.line === 1, `it is ${c.way().at}, line ${c.T.THROUGH.line}`); }
    c.act('survey');
    c.step(200);
    const real = c.e.C.cycleAt(c.e.clock.now, 60);
    assert.ok(c.T.THROUGH.line === 0 && Math.abs(c.hour().f - real.f) < 1e-9, `line ${c.T.THROUGH.line}, ${(c.hour().f * 60).toFixed(2)}, for everybody ${(real.f * 60).toFixed(2)}`);
    assert.ok(c.Wh.surveying(c.state) && (c.out()?.road ?? null) === null, 'it is not the map');
    said.push(`${far > 60 ? 'from the whole of line 1' : far > 8 ? 'from the black' : 'from the stretch'} at ${(c.hour().f * 60).toFixed(1)}`);
  }
  return said.join(', ');
});
claim('7 WORDS', async () => {
  const c = await atMap({ f: 0.5 }), H = c.e.lib('through-here.ts'), { PINNED } = c.e.C;
  assert.ok(H.throughAhead('?whole=1'));
  assert.equal(c.id('through-on'), undefined, 'at the map it says that a roll goes back in time');
  for (let k = 0; k < 14; k += 1) { if (!c.J.standsWhole(c.state, c.env)) c.act('wheel-out'); c.step(20); }
  c.step(100);
  assert.equal(c.id('through-on'), 1, 'at the last stop it says nothing of a way on');
  // (The page beside its thread: two clocks, so its pin is put in and taken out by hand.)
  const page = { pin: null };
  const hear = () => { const said = c.E.meters(c.state, c.values, c.env), mine = [PINNED.by, c.T.THROUGH.line]; PINNED.by = page.pin; c.T.THROUGH.line = page.line ?? 0; const real = Date.now; Date.now = () => c.e.clock.now; const words = H.throughHeard(said, true); const f = c.e.C.cycleAt(c.e.C.universeMs(c.e.clock.now), 60); Date.now = real; Object.assign(page, { pin: PINNED.by, line: c.T.THROUGH.line }); [PINNED.by, c.T.THROUGH.line] = mine; return { words, ...f }; };
  hear();
  for (let k = 0; k < 8; k += 1) { c.act('wheel-out'); c.step(8); hear(); }
  c.step(1);
  let heard = hear();
  assert.ok(c.id('through-back') > 1 && c.id('through-on') === undefined && c.id('through-line') === undefined, 'past the stop it says nothing of it');
  assert.ok(Math.abs(heard.f - c.hour().f) < 1e-6 && heard.words === '' && page.line === 0, `the page has ${(heard.f * 60).toFixed(2)}, the sky ${(c.hour().f * 60).toFixed(2)}`);
  for (let k = 0; k < 60 && c.way()?.at !== 'black'; k += 1) { c.act('wheel-out'); c.step(8); hear(); }
  heard = hear();
  assert.ok(heard.words.startsWith('NO SCALE') && page.line === 1, `in the black the page is in line ${page.line}: ${heard.words}`);
  c.step(200);
  for (let k = 0; k < 70 && c.way() !== undefined; k += 1) { c.act('wheel-in'); c.step(8); hear(); }
  heard = hear();
  assert.ok(page.pin === null && page.line === 0 && heard.words === '', `at the shape again the page is pinned (${JSON.stringify(page.pin)}), line ${page.line}, says: ${heard.words}`);
  for (let k = 0; k < 60 && c.way()?.at !== 'black'; k += 1) { c.act('wheel-out'); c.step(8); hear(); }
  c.act('survey');
  c.step(10);
  heard = hear();
  assert.ok(page.pin === null && page.line === 0 && heard.words === '', `home by W the page is pinned (${JSON.stringify(page.pin)}), line ${page.line}, says: ${heard.words}`);
  return 'the corner says it where it is so; the page goes along and is given its own hour back, twice';
});
claim('8 OFF', async () => {
  const c = await atMap({ f: 0.5 });
  const real = () => c.e.C.cycleAt(c.e.clock.now, 60).f;
  for (let k = 0; k < 3; k += 1) { c.act('wheel-out'); c.step(4); assert.ok(c.way() === undefined && Math.abs(c.hour().f - real()) < 1e-9, `at roll ${k} out of the map it is ${c.way()?.at}`); }
  return 'on the way to the shape the hour is everybody\'s';
});
(async () => {
  for (const [name, fn] of claims) {
    if (plant !== undefined && !plant[3].test(name)) continue;
    const t0 = Date.now();
    try {
      console.log(`  ok   ${name}: ${await fn()} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
    } catch (error) {
      failed += 1;
      console.log(`  FAIL ${name}: ${String(error.message).split('\n')[0]}${error.code === 'ERR_ASSERTION' ? '' : ` ${String(error.stack).split('\n')[1]}`}`);
    }
  }
  process.exit(failed === 0 ? 0 : 1);
})();
