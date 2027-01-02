/**
 * THE CROSSING (`?through=1`, app/lib/backdrops/cyclical/through-journey.ts, ball.ts): out of NO SCALE by a black hole to the start of the same universe in another line, and home.
 *   1. LAW: the black ball and the bent light are what a ray followed step by step gives, half the sky is black at one and a half half-widths, and what lies somewhere is met where its light comes from.
 *   2. BLACK: one begins in the black, at 0:00, and there it stays black and 0:00 whatever one presses, until one rolls.
 *   3. OUT: rolled out the eye only gets farther and the hour later; there are pictures with much black and much light; then the ball is gone, and the picture after it is the one before but for a few cells.
 *      And the ball stands in the middle of the picture, whatever lies on the page and wherever the pointer is, and stays there, and one stays in the crossing, when windows are opened and hidden or the dots grow on the way; but the hand can turn from it.
 *   4. EARLIER: rolled back in the hour goes back, to 0:00 in the black; the same way once more, and one is home.
 *   5. HOME: by W too; then it is everybody's line, moment and picture (the whole map settles for some seconds after one has come to it out of a galaxy, for everybody: so no more cells differ than where one pressed W in a galaxy, and ever fewer), and nothing of the other line's galaxies is kept.
 *   6. BELOW: in the line below one rolls in, and there is no ball.
 *   7. NET: the sky aimed by the net, but close about the ball, is the sky aimed cell by cell.
 *   8. OFF: in everybody's line every picture and word is as without the crossing.
 * Plants (each must fail its own claim). Run: node Temp/check-omega-crossing.cjs
 */
'use strict';
const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { crossing } = require('./THROUGH/kit.cjs');

const PLANTS = {
  'light goes straight': ['ball.ts', 'return Math.PI - turn;', 'return psi;', /LAW/],
  'the edge a little off': ['ball.ts', 'const JUST = 1.5 * Math.sqrt(3);', 'const JUST = 1.45 * Math.sqrt(3);', /LAW/],
  'the black has an hour': ['through-journey.ts', "if (way.at === 'out') {\n    way.f += went;", "way.f += went;\n  if (way.at === 'out') {", /BLACK/],
  'the hour does not go back': ['through-journey.ts', 'way.f *= hourAt(way.q) / hourAt(was);', 'way.f *= 1;', /EARLIER/],
  'the ball never closes': ['through-journey.ts', "if (way.at === 'out' && (way.q >= CROSSING.all", "if (way.at === 'out' && (way.q >= 2 * CROSSING.all", /OUT/],
  'the ball wherever it falls': ['through-journey.ts', "  if (way.at === 'out' && way.inside) holdIt(state, way, env);\n", '', /OUT/],
  'one stands at the far end': ['through-journey.ts', 'const WELL_INSIDE = 0.1;', 'const WELL_INSIDE = 1;', /OUT/],
  'the ball goes with the eye wherever it turns': ['through-journey.ts', 'if (way.hand > 0) way.seen = now;', '', /OUT/],
  'home in the other line': ['through-journey.ts', '  THROUGH.line = 0;\n  PINNED.by = way.pin;\n', '  PINNED.by = way.pin;\n', /HOME/],
  'home at the tab\'s own hour': ['through-journey.ts', '  THROUGH.line = 0;\n  PINNED.by = way.pin;\n', '  THROUGH.line = 0;\n', /HOME/],
  'the other line\'s things kept': ['through-journey.ts', '  state.cosmos.cycle = { ...state.cosmos.cycle };\n  // (From this', '  // (From this', /HOME/],
  'a ball in the line below': ['through-journey.ts', '(way.q >= CROSSING.all || THROUGH.line < 0)', '(way.q >= CROSSING.all)', /BELOW/],
  'a net too wide': ['ball.ts', 'fine: 0.12 };', 'fine: 0.004 };', /NET/],
  'the ball left on': ['ball.ts', '= { by: null, look: 0,', '= { by: ballAt(6), look: 0,', /OFF/],
};
const plant = PLANTS[process.env.CROSSING_PLANT ?? ''];
if (process.env.CROSSING_CHILD !== '1') {
  const run = (name) => new Promise((done) => {
    execFile(process.execPath, [__filename], { env: { ...process.env, CROSSING_CHILD: '1', CROSSING_PLANT: name }, encoding: 'utf8', maxBuffer: 1 << 26 }, (error, out, err) => done({ name, code: error ? 1 : 0, out: `${out}${err}` }));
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
      console.log(`  ${red ? 'red ' : 'MISS'} plant ${name}: ${failed.map((line) => line.trim().slice(5, 110)).join(' | ') || out.slice(-300)}`);
      if (!red) missed += 1;
    }
    if (missed === 0) console.log(`check-omega-crossing: green, and ${Object.keys(PLANTS).length} plants red`);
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
/** A tab, on a small sky. (Only the newest one is asked for pictures: they share what the files keep.) */
const tab = (over = {}) => { const c = crossing({ w: 320, h: 180, planted, ...over }); if (!found) { console.log('  the plant has no place in the file'); process.exit(2); } return c; };
const BLACK = 0xff000000;
const blackOf = (px) => px.reduce((n, v) => n + (v === BLACK ? 1 : 0), 0) / px.length;
const differ = (a, b) => { let n = a.length === b.length ? 0 : Infinity; for (let i = 0; i < a.length && i < b.length; i += 1) if (a[i] !== b[i]) n += 1; return n; };
let failed = 0;
const claim = (name, fn) => {
  // (A planted fault is asked only of the claim that has to see it.)
  if (plant !== undefined && !plant[3].test(name)) return;
  try {
    console.log(`  ok   ${name}: ${fn()}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL ${name}: ${String(error.message).split('\n')[0]}`);
  }
};
/** A ray followed back from the eye step by step: how far round the ball it has come (null: out of the ball). */
function followed(r, psi) {
  let u = 1 / r, v = (u * Math.cos(psi) * Math.sqrt(1 - 1 / r)) / Math.sin(psi), turn = 0;
  const pull = (x) => 1.5 * x * x - x, d = 0.001;
  for (; turn < 30; turn += d) {
    const [a1, b1] = [v, pull(u)], [a2, b2] = [v + (d / 2) * b1, pull(u + (d / 2) * a1)], [a3, b3] = [v + (d / 2) * b2, pull(u + (d / 2) * a2)], [a4, b4] = [v + d * b3, pull(u + d * a3)];
    const next = u + (d / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
    if (next >= 1) return null;
    if (next <= 0) return Math.PI - (turn + (d * u) / (u - next));
    u = next;
    v += (d / 6) * (b1 + 2 * b2 + 2 * b3 + b4);
  }
  return null;
}

claim('1 LAW', () => {
  const { B } = tab();
  let most = 0;
  for (const r of [1.01, 1.2, 1.5, 2, 5, 20, 200]) {
    const ball = B.ballAt(r);
    assert.equal(followed(r, ball.edge - 0.004), null, `at ${r} half-widths light comes from within the edge`);
    for (const past of [0.01, 0.05, 0.2, 0.6, 1.5]) {
      const psi = ball.edge + past;
      if (psi > Math.PI - 0.01) continue;
      const [want, got] = [followed(r, psi), B.lightAt(ball, psi)];
      assert.ok(want !== null && Math.abs(want - got) < 0.004, `at ${r}, ${past} past the edge: ${got.toFixed(4)}, a ray gives ${want?.toFixed(4)}`);
      most = Math.max(most, Math.abs(want - got));
    }
    for (const from of [0.1, 1, 2, 3]) assert.ok(Math.abs(B.lightAt(ball, B.seenAt(ball, from)) - from) < 0.003, `at ${r}: what lies at ${from} is met where other light comes from`);
  }
  assert.ok(Math.abs(B.blackOf(B.ballAt(1.5)) - 0.5) < 1e-6, `at one and a half ${B.blackOf(B.ballAt(1.5))} of the sky is black`);
  return `seven distances, within ${most.toFixed(4)} of a ray followed step by step; half the sky at one and a half`;
});
let c = null;
claim('2 BLACK', () => {
  c = tab();
  c.step(3);
  for (const name of ['left', 'wide', 'up', 'add-star']) c.act(name);
  const px = c.rest(150), { n, f } = c.hour();
  assert.equal(blackOf(px), 1, 'there is something in the black');
  assert.ok(n === c.n && f < 1e-6, `after ${150} steps it is ${(f * 3600).toFixed(2)} seconds past`);
  assert.ok(c.way().at === 'black' && c.way().inside, `it is ${c.way().at}`);
  // (And the corner gives no measure: by what the sky says of itself, and before it has said anything.)
  const said = c.E.meters(c.state, c.values, c.env);
  assert.ok(c.T.inBlack(said) && c.T.blackTitle(n).endsWith('· NO SCALE'), 'the corner does not know of the black');
  assert.ok(!c.T.inBlack(said.map((m) => (m.id === c.T.THROUGH_NEAR ? { ...m, value: 5 } : m))) && !c.T.inBlack([]), 'the corner is silent outside of it');
  return 'black, and 0:00, for 150 steps; the corner gives no measure';
});
const seen = [];
claim('3 OUT', () => {
  if (c === null) { c = tab(); c.step(3); }
  let [q, f, last, before] = [0, 0, null, null], after = null, rolls = 0;
  for (; rolls < 40 && c.way().at !== 'past'; rolls += 1) {
    c.act('wheel-out');
    for (let k = 0; k < 8 && c.way().at !== 'past'; k += 1) {
      c.step(1);
      const now = c.hour().f;
      if (c.way().at === 'past') break;
      assert.ok(c.way().q >= q - 1e-9 && now >= f - 1e-9, `at roll ${rolls} it goes back`);
      [q, f, before, last] = [c.way().q, now, last, c.draw()];
      seen.push(blackOf(last));
    }
  }
  assert.equal(c.way().at, 'past', `after ${rolls} rolls the ball is still there`);
  after = c.draw();
  assert.ok(seen.some((b) => b > 0.4 && b < 0.6) && seen.some((b) => b > 0.03 && b < 0.3), 'no picture is half black, or has a ball in it');
  assert.ok(blackOf(after) < 0.001, 'there is black left');
  assert.ok(c.e.O.atFarEnd(c.state, c.values), 'after it one does not stand at the far end: a roll out is not the way to the map');
  // (The opening's colours run on meanwhile: so against what changes from one picture to the next just before.)
  const [cells, ever] = [differ(last, after), differ(before, last)];
  assert.ok(cells < 1.5 * ever + 0.02 * after.length, `at its end ${cells} of ${after.length} cells change, ${ever} the picture before`);
  assert.ok(f < c.e.lib('cyclical/soup.ts').SOUP.from, 'the soup has begun');
  const aside = [];
  for (const [n, change] of [[674, {}], [4123, { pointer: { x: 180, y: 80, down: false }, solids: [{ x0: 3, y0: 120, x1: 120, y1: 158 }, { x0: 0, y0: 162, x1: 320, y1: 180 }] }]]) {
    const d = tab({ n });
    Object.assign(d.env, change);
    d.step(200);
    // (On the page one stood turned away from where the opening comes from, by some 37 degrees; no bench does so by itself.)
    const { galaxy } = d.state, TO = d.e.O.TO_MIDDLE, { x, y, z } = TO.get(galaxy), [co, si] = [Math.cos(0.65), Math.sin(0.65)];
    TO.set(galaxy, { x: x * co + z * si, y, z: z * co - x * si });
    for (let k = 0; k < 40 && d.way().q < 11.6; k += 1) { d.act('wheel-out'); d.step(8); }
    const px = d.draw();
    let [across, down, many] = [0, 0, 0];
    for (let i = 0; i < px.length; i += 1) if (px[i] === BLACK) { across += i % 320; down += Math.floor(i / 320); many += 1; }
    assert.ok(many > 300, `universe ${n}: no ball in the picture`);
    aside.push(Math.hypot(across / many - 159.5, down / many - 89.5));
  }
  // (A window is opened, and hidden; the dots grow, so that there are fewer cells; and then the reader turns away by the key.)
  const g = tab({ n: 4123 }), middle = () => { const k = g.e.lib('starfieldplus/whereabouts.ts').galaxyCameraOf(g.state.galaxy), m = g.e.O.TO_MIDDLE.get(g.state.galaxy); return Math.acos(Math.min(1, m.x * k.fx + m.y * k.fy + m.z * k.fz)) * 57.3; };
  g.step(60);
  for (let k = 0; k < 4; k += 1) { g.act('wheel-out'); g.step(8); }
  for (const [what, change] of [['a window is opened', { solids: [{ x0: 20, y0: 10, x1: 230, y1: 150 }] }], ['it is hidden', { solids: [] }], ['the dots grow', { w: 200, h: 112 }]]) {
    Object.assign(g.env, change);
    let most = 0;
    for (let k = 0; k < 200; k += 1) { g.step(1); assert.ok(g.state.rung === 'galaxy' && g.way().at === 'out', `${what}, and one is out of the crossing (${g.state.rung}, ${g.way().at})`); most = Math.max(most, middle()); }
    assert.ok(most < 0.5, `${what}, and the ball goes ${most.toFixed(1)} degrees aside`);
  }
  for (let k = 0; k < 6; k += 1) { g.act('left'); g.step(20); }
  const turned = middle();
  assert.ok(turned > 3, `turned by the key it is ${turned.toFixed(1)} degrees off: it cannot be looked away from`);
  assert.ok(Math.max(...aside) < 12, `the ball stands ${aside.map((v) => v.toFixed(0))} cells off the middle`);
  return `${rolls} rolls, ${(f * 60).toFixed(1)} minutes of the hour; at the end ${((100 * cells) / after.length).toFixed(1)} in 100 cells change, ${((100 * ever) / after.length).toFixed(1)} the picture before; the ball ${aside.map((v) => v.toFixed(1)).join(' and ')} cells off the middle`;
});
claim('4 EARLIER', () => {
  const d = tab();
  d.step(3);
  d.roll('wheel-out', 19);
  d.rest(20);
  const was = d.hour().f;
  assert.ok(d.way().at === 'out' && was > 0.002, `it is ${d.way().at} at ${(was * 3600).toFixed(1)} seconds`);
  let f = was;
  for (let k = 0; k < 700 && d.way().at === 'out'; k += 1) { if (k < 320 && k % 8 === 0) d.act('wheel-in'); const q = d.way().q; d.step(1); const now = d.hour().f; assert.ok(d.way().q >= q || now <= f + 1e-4, 'nearer the edge it is later'); if (d.way().at === 'out') f = now; }
  assert.ok(f < 0.05 * was, `close to the edge it is ${(f * 3600).toFixed(1)} seconds, from ${(was * 3600).toFixed(1)}`);
  assert.equal(d.way().at, 'black', 'rolled all the way in it is not black');
  assert.ok(d.hour().f < 1e-6, `in the black it is ${(d.hour().f * 3600).toFixed(1)} seconds past`);
  assert.equal(blackOf(d.draw()), 1);
  d.act('wheel-in');
  assert.ok(d.T.THROUGH.line === 0 && d.way().at === 'home', 'once more and one is not home');
  return `from ${(was * 3600).toFixed(0)} seconds back to 0:00, the black, and home`;
});
claim('5 HOME', () => {
  const said = [];
  for (const where of ['past', 'black']) {
    const d = tab();
    d.step(3);
    if (where === 'past') { d.roll('wheel-out', 27); d.rest(160); assert.equal(d.way().at, 'past', 'the crossing has not ended'); }
    const theirs = d.e.lib('cyclical/galaxies.ts').galaxySeed(0, d.n, d.state.cosmos.cycle.matter, 500), web = d.state.cosmos.cycle;
    d.act('survey');
    assert.notEqual(d.state.cosmos.cycle, web, 'what was kept by the other line\'s cycle is kept still');
    d.rest(300);
    assert.equal(d.T.THROUGH.line, 0, 'it is another line still');
    assert.notEqual(d.e.lib('cyclical/galaxies.ts').galaxySeed(0, d.n, d.state.cosmos.cycle.matter, 500), theirs, 'its galaxies are the other line\'s');
    const { n, f } = d.hour(), everybody = d.e.C.cycleAt(d.e.clock.now, d.minutes);
    assert.ok(n === everybody.n && Math.abs(f - everybody.f) < 1e-9, `it is ${(f * 60).toFixed(1)}, for everybody ${(everybody.f * 60).toFixed(1)}`);
    assert.ok(d.Wh.surveying(d.state), 'it is not the whole map');
    // (Everybody's own tab, at the whole map at the same moment.)
    const at = d.e.clock.now, mine = d.draw(), everybodys = (inside) => {
      const one = tab({ line: 0 });
      one.e.clock.now = at - (inside ? 421 : 300) * (1000 / 60);
      one.step(1);
      if (inside) {
        const { cycle } = one.state.cosmos;
        let dot = 0;
        while (!(cycle.ignite[dot] < 0.3 && cycle.swallow[dot] > 0.6)) dot += 1;
        one.e.O.dive(one.state, dot, one.values, one.env);
        one.rest(120);
        assert.equal(one.state.rung, 'galaxy', 'never in a galaxy');
      }
      one.act('survey');
      one.rest(inside ? 300 : 299);
      return one.draw();
    };
    const [theirs2, out] = [everybodys(false), everybodys(true)], ever = differ(theirs2, out), cells = differ(mine, theirs2), tiles = new Map();
    for (let i = 0; i < mine.length; i += 1) if (mine[i] !== theirs2[i]) { const key = `${Math.floor((i % 320) / 20) * 20},${Math.floor(i / 320 / 20) * 20}`; tiles.set(key, (tiles.get(key) ?? 0) + 1); }
    const most = [...tiles].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${v} at ${k}`).join('; ');
    assert.ok(ever < 0.02 * mine.length && cells < 2 * ever + 60, `${where}: ${cells} of ${mine.length} cells are not everybody's, where one who pressed W in a galaxy has ${ever} (${most}; of ${tiles.size} squares)`);
    said.push(`${cells} (pressed W in a galaxy: ${ever})`);
  }
  return `the whole map at everybody's moment, but for ${said.join(' and ')} cells of 57600`;
});
claim('6 BELOW', () => {
  const d = tab({ line: -1 });
  d.step(3);
  assert.equal(blackOf(d.rest(20)), 1);
  d.act('wheel-in');
  d.step(2);
  assert.equal(d.way().at, 'past', `after one roll it is ${d.way().at}`);
  const px = d.rest(90);
  assert.ok(blackOf(px) < 0.01, `${(100 * blackOf(px)).toFixed(0)} in 100 of it is black`);
  const e = tab({ line: -1 });
  e.step(3);
  e.act('wheel-out');
  assert.equal(e.T.THROUGH.line, 0, 'rolled out of the black it is not home');
  return 'one roll in and the light is all round; one out and it is home';
});
claim('7 NET', () => {
  const { e, I, B, state } = tab({ black: false });
  const [w, h] = [320, 180], { cycle } = state.cosmos, eye = { focal: 190, fx: 0.25, fy: 0.1, fz: 0.963, rx: 0.968, ry: 0, rz: -0.251, ux: -0.025, uy: 0.995, uz: -0.097 }, from = { x: 0, y: 0, z: 1 };
  e.D.pourOf(cycle, Infinity);
  const sky = (ball) => { B.BALL.by = ball; const px = new Uint32Array(w * h); for (let k = 0; k < 40; k += 1) I.openingSky(px, w, h, eye, cycle, 0.03, 0.47, 0.26, e.palette, 0, k, false, from); B.BALL.by = null; return px; };
  const said = [];
  for (const r of [1.6, 3, 8, 40]) {
    const ball = B.ballAt(r), net = sky(ball), fine = B.BALL.fine;
    B.BALL.fine = Math.PI;
    const all = sky(ball);
    B.BALL.fine = fine;
    const cells = differ(net, all);
    assert.ok(cells < 0.03 * net.length, `at ${r} half-widths ${((100 * cells) / net.length).toFixed(1)} in 100 cells are others`);
    said.push(((100 * cells) / net.length).toFixed(1));
  }
  return `${said.join(', ')} in 100 cells differ at 1.6, 3, 8 and 40 half-widths`;
});
claim('8 OFF', () => {
  const a = tab({ line: 0 }), shots = (x, E) => [0.02, 0.4, 0.75].map((f) => { x.e.clock.now = x.e.moment(674, f, 10); const s = E.init(x.env, x.values), px = new Uint32Array(x.w * x.h); for (let k = 0; k < 10; k += 1) { x.e.clock.now += 16; E.step(s, x.values, x.env); } E.render(s, x.values, px, x.e.palette, x.env); return { px, words: JSON.stringify(E.meters(s, x.values, x.env)) }; });
  assert.equal(a.e.fresh.by, null, 'there is a ball as the site is shipped');
  // (Once for nothing: what the files keep of a first picture is then kept for both.)
  shots(a, a.E);
  const mine = shots(a, a.E), b = tab({ line: 0 }), plain = shots(b, b.D.wholeDoor);
  mine.forEach((one, k) => { assert.equal(differ(one.px, plain[k].px), 0, `picture ${k} is another`); const [p, q] = [JSON.parse(one.words), JSON.parse(plain[k].words)], other = p.filter((m, i) => m.id !== 'frame-ms' && JSON.stringify(m) !== JSON.stringify(q[i])).map((m) => `${m.id} ${m.value}`); assert.ok(p.length === q.length && other.length === 0, `words ${k} are others: ${other.slice(0, 4).join(', ')}`); });
  return 'three pictures and their words, the same';
});
process.exit(failed === 0 ? 0 : 1);
