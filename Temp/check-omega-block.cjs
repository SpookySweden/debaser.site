/*
 * CYCLICAL OMEGA's block (`cyclical/block.ts`, off unless the address ends in ?block=1), in plain node:
 *  1. exact: at depth 0 the block IS the map. Its ripples, made on the map's own grid, put every one of the map's galaxies in the
 *     same place at seven moments of the cycle, fold it at the same times (so it lights by the same rule), and leave it to the
 *     same black hole; nothing moves off the cut;
 *  2. off: with the switch off every picture is WHOLE's engine's own, dot for dot, and its keys do nothing;
 *  3. first: on the first cut the picture is WHOLE's own, dot for dot; as points, every galaxy is in the cell the map has it in,
 *     and no other galaxy is there;
 *     law: one law for every cut (a galaxy shows while the cut is within its own reach): at nought degrees it gives the map's
 *     living galaxies, each at full light, and no stranger, at four moments; half a degree on, the picture is all but the same;
 *  4. turn: a quarter turn takes about five seconds, it rests where it is let go, and B brings the map back dot for dot;
 *     what stays still is the screen's middle or the universe's;
 *     let: depth comes by itself, as much as the picture bears (looked for anew here, in pictures of every thickness), slowly, more in a turn; nothing lit goes
 *     out or changes colour by it;
 *     glide: from picture to picture no more cells change than in those round it, at rest, turning, settling, and on a cut that is a map: nothing hops with all the
 *     others (Luke saw it at once in a film whose mean said it did not);
 *  5. more: all twelve cuts are as much as the whole block holds, at any angle, evenly from row to row (no seam); never near white;
 *  6. when: it turns from 4:48 to 51:00 of an hour's cycle, and comes home by itself after;
 *     esc: turned, ESC is B; on the map it is the sky's own, and brings you out of a galaxy, with motion on and off;
 *     helper: waited for while it can't be started yet, ended when it fails, and when another sky takes over;
 *  7. calm: with motion off, a press is one step;  8. page: the switch, the keys, the words.
 *   --plants: each fault below in turn    --only <part>    --plant <name>: a fault put in on purpose; it ends well only if a claim goes red: third, slope, copies, seam, face, edge, greedy, home, clock, leak, esc
 */
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { REPO, block, sky } = require('./BLOCK/run.cjs');

/** The part of the check that catches each. */
const CAUGHT_BY = { crawls: 'clock', eases: 'clock', ending: 'when', rigid: 'let', fused: 'let', bent: 'let', fades: 'let', points: 'let', shuffles: 'let', halfway: 'let', leaps: 'let', fog: 'let', asleep: 'let', climbs: 'let', quick: 'let', hops: 'glide', late: 'glide', dotted: 'glide', folds: 'rest', dims: 'rest', stuck: 'rest', stands: 'glide', dull: 'glide', long: 'page', order: 'door', heavy: 'door', early: 'door', deaf: 'door', third: 'exact', slope: 'exact', greedy: 'exact', face: 'law', edge: 'law', copies: 'more', seam: 'more', home: 'turn', clock: 'clock', leak: 'off', esc: 'esc' };
const PLANTS = {
  // The first cut's curve across it not asked for; its slope not; the block's copies round it not looked at; half the light in the top rows; one hard face for every newcomer, so strangers stand within their own; the edge's fade not minding where the map's own stand; the holes off the cut not held back; home reached a degree short; a roll in lost with the switch off.
  third: ['block-fields.ts', 'const curve = det > 1e-12 * s0 * s4;', 'const curve = false && det > 0;'],
  slope: ['block-fields.ts', 'const Br = -br / s2;', 'const Br = 0 * s2;'],
  seam: ['block-room.ts', 'hitForce[n] = light;', 'hitForce[n] = fy > y0 + bh / 3 ? light : light * 0.5;'],
  copies: ['block-room.ts', 'if (light <= LEAST) continue;', 'if (k > 0 || light <= LEAST) continue;'],
  face: ['block-life.ts', 'if (Math.abs(pz) < reach[i]) continue;', 'if (Math.abs(pz) < HALF_CUT) continue;'],
  edge: ['block-room.ts', 'Math.max(made.depth[i], -made.depth[i], reach * (1 - EDGE))', 'reach * (1 - EDGE)'],
  greedy: ['block-life.ts', 'pull = Math.min(pull, (SPARE * own.pull * its) / theirs);', ''],
  home: ['block.ts', 'if (to >= 1) land(b);', 'if (to >= 1) Object.assign(b, { way: null, angle: 1 });'],
  // (`clock`: steps counted, not time.)
  clock: ['block.ts', 'behind > 0.02 ? Math.min(BEHIND.most, behind) : 0', '0'],
  // (`crawls`: a tenth of a second made up a picture and no more; `eases`: the speed taken up by steps; `ending`: the time till it can be turned given out for the next beginning.)
  crawls: ['block.ts', 'const BEHIND = { most: 1, stop: 3 };', 'const BEHIND = { most: 0.1, stop: 0.5 };'],
  eases: ['block.ts', '(1 - (1 - TURN.soft) ** (dt * 60))', 'TURN.soft'],
  ending: ['block.ts', "(when === 'opens' ? SPREAD_TO : 1) - f", '(f < SPREAD_TO ? SPREAD_TO : 1 + SPREAD_TO) - f'],
  esc: ['block.ts', "if (name === 'wide') return act(state, b, BLOCK.map, values, env);", ''],
  // LET MORE IN: a dot going out as the cut comes to it; the map given up for points; a cell changing hands; the sheet never finished.
  fades: ['block-room.ts', 'let_[k] = Math.max(ROOM.light, ROOM.let * Math.exp(-off / ROOM.thick));', 'let_[k] = 0.3 * ROOM.let * Math.exp(-off / ROOM.thick);'],
  points: ['block.ts', "|| b.drag !== null || b.glide !== null || b.turn !== 0;", "|| b.drag !== null || b.glide !== null || b.turn !== 0 || b.growing;"],
  shuffles: ['block-room.ts', 'const d = deep[i];\n  // (On the cut itself', 'const d = deep[(i + Math.round(lights[DEPTHS + 400] * 90)) % deep.length];\n  // (On the cut itself'],
  // (`rigid`: the map slid, and all that is let in slid as far, whatever its depth.)
  rigid: ['block-slid.ts', 'let from = (x[i] - ax) * p + cx;', 'let from = (x[i] - ax) * p + cx + ax * (p - 1);'],
  // (`bent`: the turning kernel is told of another eye.)
  bent: ['block-turned.ts', 'm.lens.set(through);', 'm.lens.set(through.map((v, k) => (k === 14 ? v * 1.01 : v)));'],
  // (`fused`: the kernel is told of another place than the plain way.)
  fused: ['block-slid.ts', 'w, h, ws, hs, ax, ay, cx, cy);\n    pixels', 'w, h, ws, hs, ax + 0.4, ay, cx, cy);\n    pixels'],
  halfway: ['block-room.ts', '{ list: sheet.next, next: sheet.list, ready: true }', '{ list: sheet.next, next: sheet.list }'],
  // DEPTH BY ITSELF: at its measure at once; as much as there is, whether it pays or not; a turn that asks for no more; more still coming in after a turn, when the picture is read anew.
  leaps: ['block.ts', 'b.cuts *= Math.exp(', 'b.cuts = aim * Math.exp(0 * '],
  fog: ['block-room.ts', 'pays: 0.01,', 'pays: -1,'],
  asleep: ['block.ts', '(b.bears.turn - b.bears.rest) * ease(b.stirred)', '0'],
  climbs: ['block.ts', 'const sinks = b.stirred > 0 &&', 'const sinks = false &&'],
  // (`quick`: the turning room's quick way forgets the light behind the cut.)
  quick: ['block-room.ts', 'if (lit > most) most = lit;', ''],
  // NOTHING HOPS: the next sheet taken all at once; everything drawn where it was last heard of; a cut's galaxies standing till it is filled again; the dwarfs' glitter not told of while it turns.
  hops: ['block-room.ts', 'takeNext(sheet, things, now, whole || !sheet.ready, first)', 'takeNext(sheet, things, now, true, first)'],
  late: ['block-room.ts', '(to > f ? Math.min(2, Math.max(0, (now - f) / (to - f))) : 0)', '(to > f ? 0 * now : 0)'],
  stands: ['block-cut.ts', 'const goes = (goX !== 0 || goY !== 0) && g > AT_ONCE;', 'const goes = false && g > until;'],
  dull: ['block.ts', 'if (b.off >= 1) sparkleOn(things.cosmos, env);', ''],
  // LETTING GO CHANGES NOTHING: folded into the cut after all; the light of the turn gone with it; the room never giving way to somebody who goes in.
  folds: ['block.ts', 'const stays = REST.room &&', 'const stays = false &&'],
  dims: ['block.ts', 'b.moving + (stays ? TURN.moves : -TURN.moves)', 'b.moving - TURN.moves'],
  stuck: ['block.ts', '    b.off = Math.max(0, b.off - 1 / TURN.leave);\n    if (!surveying(state)) cut.entered = true;', '    if (!surveying(state)) cut.entered = true;'],
  // (`dotted`: the line it turns about, drawn again.)
  dotted: ['block-room.ts', 'if (part >= 1) return pixels.set(inks);', 'if (part >= 1) { pixels.set(inks); for (let x = 0; x < env.w; x += 1) if (x % 6 < 2) pixels[(env.h >> 1) * env.w + x] = 0xff888888; return; }'],
  // Words longer than the page has room for on one line.
  long: ['block-words.ts', "' BACK'", "' BACK, SO FAR ROUND THAT IT IS NEARLY WHERE IT WAS BEFORE'"],
  // The block named before the sky, so that the builder cuts the sky up for everybody.
  order: ['block-far.ts', "export { surveyEngine } from './survey';\n", ''],
  // The block fetched with the page, for everybody; fetched for any of its words; its engine never taken up.
  heavy: ['block-door.ts', "import { surveyEngine } from './survey';", "import { surveyEngine } from './survey';\nimport { D } from './block-fields';\nexport const depth = D;"],
  early: ['block-door.ts', 'if (name === BLOCK.on) fetchBlock();', 'fetchBlock();'],
  deaf: ['block-door.ts', 'block?.blockEngine ?? surveyEngine', 'surveyEngine'],
  leak: ['block.ts', 'if (b === undefined) return OURS.has(name) ?', "if (b === undefined) return OURS.has(name) || name === 'wheel-in' ?"],
};
const opt = (name) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : null);
if (process.argv.includes('--plants')) {
  // Every fault in turn, each in a run of its own.
  const { spawnSync } = require('node:child_process');
  let missed = 0;
  for (const [name, by] of Object.entries(CAUGHT_BY)) {
    const run = spawnSync(process.execPath, [__filename, '--only', by, '--plant', name], { encoding: 'utf8', maxBuffer: 1 << 26 });
    if (run.status !== 0) missed += 1;
    console.log(`${run.status === 0 ? 'caught    ' : 'NOT CAUGHT'} ${name}\n${run.stdout.split('\n').filter((line) => /^ {2}RED/.test(line)).slice(0, 3).join('\n')}${run.stderr.split('\n').filter((line) => /Error/.test(line)).slice(0, 2).join('\n')}`);
  }
  process.exit(missed === 0 ? 0 : 1);
}
const [only, plant] = [opt('only'), opt('plant')];
const planted = (file, source) => {
  if (plant === null || path.basename(file) !== PLANTS[plant][0]) return source;
  const [, from, to] = PLANTS[plant];
  assert.equal(source.split(from).length, 2, `the plant "${plant}" still has its line`);
  return source.replace(from, () => to);
};
/** Each time the door fetches the block. */
globalThis.fetchedBlock = [];
const e = block((file, source) => (path.basename(file) === 'block-door.ts' ? planted(file, source).replace("[import('./block-far'), boot]", "[(globalThis.fetchedBlock.push('block-far.ts'), import('./block-far')), boot]") : planted(file, source)));
const { B, F, L, R, C, S, V, BLOCK, blockLines } = e;
const { PUT } = e.lib('cyclical/block-room.ts');
PUT.all = true;
// (Depth comes by itself: held back here, so that what is asked of the map and of a cut is asked of them alone. Part `let` has it as the page does.)
const QUICK = B.DEPTH.quick;
B.DEPTH.quick = 0;
// (LETTING GO CHANGES NOTHING: part `rest` has it as the page does. The others ask of the cut as a map, which lies under the room all the same: here it is drawn.)
B.REST.room = false;
const { W, H } = R;
let claims = 0;
const wrong = [];
const ok = (told, words) => {
  claims += 1;
  console.log(`  ${told ? 'ok  ' : 'RED '} ${words}`);
  if (!told) wrong.push(words);
};
const part = (name, run) => {
  if (only !== null && !only.split(',').includes(name)) return;
  const from = Date.now();
  run();
  console.log(`  (${name}: ${((Date.now() - from) / 1000).toFixed(1)} s)`);
};
const off = (a, b) => {
  let n = 0;
  for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1;
  return n;
};
const near = (d, span) => d - span * Math.round(d / span);

/* ---------------------------------------------------------------- 1. the block at depth 0 is the map */
part('exact', () => {
  const { seeded } = e.lib('starfieldplus/universe.ts');
  const cycle = R.makeCycle(0, 424);
  const fields = F.makeFields(cycle, { half: false, exact: true });
  // (THE MAP GATHERS GENTLY: there a galaxy's folds are of its way, which ends at a thread. The ripples, the push and the folds the lights are read from are asked of the
  // same cycle without it; which hole takes each, and strangers, below, of the cycle as it is.)
  const was = R.GENTLE.on;
  R.GENTLE.on = false;
  const m = R.makeCycle(0, 424).matter;
  R.GENTLE.on = was;
  const rails = F.newRails3(m.n, true);
  // (Where each starts, as `makeSpecies` works it out before it is kept in 32 bits.)
  const random = seeded(R.hash(R.CYCLICAL_SEED, 9, 0, 424));
  for (let i = 0; i < m.n; i += 1) {
    const c = i % m.cols;
    const r = (i - c) / m.cols;
    const x = ((c + 0.5 + 0.9 * (random() - 0.5)) / m.cols) * W;
    const y = ((r + 0.5 + 0.9 * (random() - 0.5)) / m.rows) * H;
    assert.ok(Math.fround(x) === m.qx[i] && Math.fround(y) === m.qy[i], 'the same start');
    F.railAt(fields, rails, i, x, y, 0);
  }
  /** The map's own rule (`rails.ts` webAt). */
  const onMap = (i, g, by = m) => {
    const m = by;
    const first = Math.min(g, m.d1[i]);
    const along = Math.max(0, Math.min(g, m.d2[i]) - m.d1[i]) * m.slide[i];
    return [m.qx[i] + first * m.px[i] + along * m.ex[i], m.qy[i] + first * m.py[i] + along * m.ey[i]];
  };
  const lights = (d) => d <= C.growthAt(C.STILL_FROM - R.LAG);
  let [folds, rule] = [0, 0];
  for (let i = 0; i < m.n; i += 1) {
    const [a, b] = F.foldsOf(rails, i);
    if (lights(a) !== lights(m.d1[i]) || lights(b) !== lights(m.d2[i])) rule += 1;
    for (const [p, q] of [[a, m.d1[i]], [b, m.d2[i]]]) if (q < 5 && Math.abs(p - q) > 1e-5 * q) folds += 1;
  }
  let [far, deep, cells, all] = [0, 0, 0, 0];
  for (const f of [0.1, 0.2, 0.3, 0.45, 0.6, 0.75, 0.85]) {
    const g = C.growthAt(f - R.LAG);
    for (let i = 0; i < m.n; i += 1) {
      const [x, y] = onMap(i, g);
      F.webAt3(rails, i, g);
      far = Math.max(far, Math.hypot(F.P3[0] - x, F.P3[1] - y));
      deep = Math.max(deep, Math.abs(F.P3[2]));
      all += 1;
      if (Math.floor(F.P3[0] * 1920) === Math.floor(x * 1920) && Math.floor(F.P3[1] * 1920) === Math.floor(y * 1920)) cells += 1;
    }
  }
  ok(far * 1920 < 0.001, `${m.n} galaxies at 7 moments: the farthest from its place on the map is ${(far * 1920).toExponential(1)} of a pixel of a 1920 screen (the same pixel ${cells} of ${all})`);
  ok(deep * 1920 < 0.001, `none leaves the cut (${(deep * 1920).toExponential(1)} of a pixel at most)`);
  ok(rule === 0, `each lights by the same rule (${rule} by another)`);
  ok(folds === 0, `and folds at the same time (${folds} at another)`);
  // Which hole takes each, with every hole of the block pulling. (A dot lives the life of its patch's galaxy, K1 ONE LIFE 2026-12-22: asked where that one stands, not the dot.)
  const patches = R.patchRailsOf(cycle);
  const life = L.makeLife(cycle);
  const g = R.carriedAt(424, C.STILL_FROM - R.LAG);
  const whole = R.movesAt(424, C.STILL_FROM);
  for (const detail of ['high', 'medium', 'low']) {
    const shown = detail === 'high' ? cycle : R.makeCycle(0, 424, { detail });
    let taken = 0;
    for (let i = 0; i < shown.matter.n; i += 1) {
      const [x, y] = onMap(R.lifePatchOf(R.patchAt(shown.matter.qx[i], shown.matter.qy[i])), g, patches);
      let [best, most] = [-1, -1];
      life.holes.forEach((hole, k) => {
        const pull = hole.pull / (near(hole.x + whole * hole.px - x, W) ** 2 + near(hole.y + whole * hole.py - y, H) ** 2 + near(hole.z + whole * hole.pz, F.D) ** 2 + 1e-5);
        if (pull > most) [best, most] = [k, pull];
      });
      if (best !== shown.owner[i]) taken += 1;
    }
    ok(taken === 0, `at ${detail.toUpperCase()} each goes to the same black hole, with ${life.holes.length} pulling and not ${cycle.holes.length} (${taken} to another; ${life.held} held back)`);
  }
  const by = (list) => [0.28, 0.4, 0.5, 0.65, 0.8].map((q) => { let n = 0; for (let i = 0; i < life.count; i += 1) if (list[i] <= q) n += 1; return `${q}: ${((100 * n) / life.count).toFixed(0)}%`; }).join('  ');
  console.log(`       (${life.count} galaxies off the first cut, ${life.leftOut} left out; lit by ${by(life.ignite)}; taken by ${by(life.swallow)})`);
  let strangers = 0;
  for (const f of [0.09, 0.3, 0.45, 0.6, 0.7, 0.8]) {
    const { count, z, reach } = L.placesAt(life, f);
    for (let i = 0; i < count; i += 1) if (Math.abs(z[i]) < reach[i]) strangers += 1;
  }
  ok(strangers === 0, `no other galaxy is ever within its reach of the first cut (${strangers} at six moments)`);
});

/* ---------------------------------------------------------------- 2. the switch off */
part('off', () => {
  for (const [f, w, h] of [[0.03, 240, 135], [0.3, 240, 129], [0.45, 384, 216], [0.95, 240, 135]]) {
    const pictures = [V.surveyEngine, B.blockEngine].map((engine) => {
      const run = sky(e, { f, w, h, engine });
      run.step(3);
      const out = [run.draw()];
      if (engine === B.blockEngine) Object.values(BLOCK).filter((name) => name !== BLOCK.on).forEach((name) => run.act(name));
      run.act('survey');
      run.step(4);
      out.push(run.draw());
      run.step(90);
      out.push(run.draw());
      run.act('wheel-in');
      run.step(20);
      out.push(run.draw());
      return out;
    });
    const differ = pictures[0].map((one, k) => off(one, pictures[1][k]));
    ok(differ.every((n) => n === 0) && pictures[0].every((one) => one.some((p) => p !== 0)), `f ${f}: the web, the way to WHOLE, WHOLE and a roll in are the same dot for dot (${differ.join(', ')} cells differ)`);
  }
});

/** A sky with the block on, at rest on the whole universe. */
function turned(options = {}) {
  const run = sky(e, options);
  run.step(2);
  run.act(BLOCK.on);
  run.step(100);
  run.b = B.blockOf(run.state);
  return run;
}

/* ---------------------------------------------------------------- 3. the first cut */
part('first', () => {
  const run = turned();
  const plain = sky(e, { engine: V.surveyEngine });
  plain.step(2);
  plain.act('survey');
  plain.step(100);
  ok(off(run.draw(), plain.draw()) === 0, 'on the first cut the picture is WHOLE\'s own, dot for dot');
  const { rails, cycle, root } = run.state.cosmos;
  for (const [x, y] of [[root.cam.x, root.cam.y], [0.137, 0.402]]) {
    root.cam = { ...root.cam, x, y };
    run.step(1);
    Object.assign(run.b, { off: 1, rings: false });
    const shown = run.draw();
    const { x0, y0, bw, bh } = V.fitBox(run.env.w, run.env.h);
    const view = S.viewAt(bw, bh, root.cam, e.spreadAt(rails.f));
    const there = new Set();
    let galaxies = 0;
    for (let i = 0; i < cycle.matter.n; i += 1) {
      if (rails.matterIn[i] === 1) continue;
      let fx = rails.matterX[i] * view.s - view.ox;
      let fy = rails.matterY[i] * view.s - view.oy;
      if (fx < 0) fx += view.ws;
      if (fy < 0) fy += view.hs;
      if (fx >= bw || fy >= bh) continue;
      galaxies += 1;
      there.add((Math.floor(fy) + y0) * run.env.w + Math.floor(fx) + x0);
    }
    // (A hole's disc hides what is behind it: those cells are not asked.)
    const discs = new Set();
    const holes = Array.from(rails.holeX, (hx, k) => [hx, rails.holeY[k], rails.holeMass[k]]).filter(([, , mass]) => mass > 0);
    for (const [hx, hy, mass] of holes) {
      const r = Math.max(2.5, S.discOf(mass, view.s / e.spreadAt(rails.f))) + 3;
      const cx = ((((hx * view.s - view.ox) % view.ws) + view.ws) % view.ws) + x0;
      const cy = ((((hy * view.s - view.oy) % view.hs) + view.hs) % view.hs) + y0;
      for (let yy = Math.floor(cy - r); yy <= cy + r; yy += 1) for (let xx = Math.floor(cx - r); xx <= cx + r; xx += 1) discs.add(yy * run.env.w + (((xx - x0 + bw) % bw) + x0));
    }
    let [missing, extra] = [0, 0];
    for (let yy = y0; yy < y0 + bh; yy += 1) {
      for (let xx = x0; xx < x0 + bw; xx += 1) {
        const i = yy * run.env.w + xx;
        if (discs.has(i)) continue;
        if (there.has(i) && shown[i] === 0) missing += 1;
        if (!there.has(i) && shown[i] !== 0) extra += 1;
      }
    }
    ok(missing === 0 && extra === 0 && PUT.is === galaxies, `as points, the chart's middle at ${x.toFixed(3)}, ${y.toFixed(3)}: ${galaxies} galaxies in their own cells and no other (${missing} missing, ${extra} too many, ${PUT.is} drawn)`);
    run.b.off = 0;
  }
});

/** How alike two pictures are, 1 the same: their light in squares of 6 by 6 cells, compared (as a correlation). */
function likeness(a, b, w, h) {
  const boxes = (p) => {
    const out = [];
    for (let y = 0; y + 6 <= h; y += 6) for (let x = 0; x + 6 <= w; x += 6) {
      let sum = 0;
      for (let dy = 0; dy < 6; dy += 1) for (let dx = 0; dx < 6; dx += 1) sum += (p[(y + dy) * w + x + dx] >>> 8) & 255;
      out.push(sum);
    }
    return out;
  };
  const [p, q] = [boxes(a), boxes(b)];
  const [mp, mq] = [p, q].map((l) => l.reduce((x, y) => x + y, 0) / l.length);
  let [pq, pp, qq] = [0, 0, 0];
  p.forEach((v, i) => {
    pq += (v - mp) * (q[i] - mq);
    pp += (v - mp) ** 2;
    qq += (q[i] - mq) ** 2;
  });
  return pq / Math.sqrt(pp * qq);
}

part('law', () => {
  for (const f of [0.3, 0.45, 0.6, 0.8]) {
    const run = turned({ f });
    run.b.rings = false;
    const { matterIn } = run.state.cosmos.rails;
    const living = matterIn.reduce((n, gone) => n + (gone === 1 ? 0 : 1), 0);
    const at = (angle) => {
      Object.assign(run.b, { angle, cuts: 1, off: 1 });
      return [run.draw(), PUT.is, PUT.light];
    };
    const [nought, shown, light] = at(0);
    // (On a grid this shape the whole chart is on the screen to within a cell's width of its edge.)
    ok(shown <= living && shown >= living * 0.99 && light === shown, `f ${f}: at nought degrees, ${shown} of the map's ${living} living galaxies, their light together ${light.toFixed(1)}`);
    const strangers = [...run.b.places.places.z].filter((z, i) => Math.abs(z) < run.b.places.places.reach[i]).length;
    ok(strangers === 0, `f ${f}: and no stranger (${strangers})`);
    const [half, there] = at(0.5);
    const like = likeness(nought, half, run.env.w, run.env.h);
    ok(like > 0.98, `f ${f}: half a degree on, the picture is ${like.toFixed(3)} like it (${there} galaxies)`);
  }
});

/* ---------------------------------------------------------------- 4. turning */
part('turn', () => {
  const run = turned();
  const before = run.draw();
  const cam = { ...run.state.cosmos.root.cam };
  run.act(BLOCK.turn);
  run.step(300, 0);
  ok(run.b.angle > 80 && run.b.angle < 92, `held for five seconds it turns a quarter (${run.b.angle.toFixed(1)} degrees)`);
  run.act(BLOCK.turnStop);
  run.step(60, 0);
  const rest = run.b.angle;
  const cut = run.draw();
  run.step(200, 0);
  const settled = run.draw();
  ok(run.b.cut !== null && run.b.off === 0 && off(cut, settled) > 0, 'let go, the cut is drawn as a map of its own');
  run.step(120, 0);
  run.b.room.of = '';
  ok(run.b.angle === rest && off(settled, run.draw()) === 0, `and it rests (${rest.toFixed(1)} degrees, and nothing moves)`);
  ok(off(before, cut) > 5000, 'the cut is another picture');
  ok(blockLines(run.says())[0] === `TURNED ${Math.round(rest)}°`, `it says so: ${blockLines(run.says()).join(' / ')}`);
  run.act(BLOCK.map);
  run.step(330, 0);
  const root = run.state.cosmos.root;
  ok(run.b.angle === 0 && run.b.off === 0 && root.cam.x === cam.x && root.cam.y === cam.y, 'B turns it home, to the same place');
  ok(off(before, run.draw()) === 0, 'and the map is the map again, dot for dot');
  ok(run.says().view === 'map', 'and says so');
  // From past half a turn, on round.
  Object.assign(run.b, { angle: 200, off: 1 });
  run.act(BLOCK.map);
  run.step(400, 0);
  ok(run.b.angle === 0 && run.b.off === 0 && off(before, run.draw()) === 0, `turned past half way, it goes home on round (${run.b.angle} degrees)`);
  // Dragged off the middle and turned: the screen's middle stays, or the universe's.
  for (const still of ['screen', 'universe']) {
    const at = turned();
    at.b.still = still;
    const own = at.state.cosmos.root;
    own.cam = { ...own.cam, y: 0.33 };
    own.camTo = { ...own.cam };
    at.step(1, 0);
    at.act(BLOCK.turn);
    at.step(160, 0);
    const a = (at.b.angle * Math.PI) / 180;
    const { y, z } = at.b.middle;
    const v = (py, pz) => near(py - y, H) * Math.cos(a) + near(pz - z, F.D) * Math.sin(a);
    if (still === 'screen') ok(Math.abs(y - 0.33) < 1e-9 && z === 0, 'dragged and turned, the place in the middle of the screen stays there');
    else ok(Math.abs(v(H / 2, 0) + 0.08) < 1e-6 && Math.abs(z) > 0.02, `or the middle of the universe stays where it was on the screen (${v(H / 2, 0).toFixed(4)})`);
  }
  // Dragged while turned: it slides along the cut, and stays on it.
  run.act(BLOCK.turn);
  run.step(120, 0);
  run.act(BLOCK.turnStop);
  run.step(60, 0);
  const a = (run.b.angle * Math.PI) / 180;
  const from = { ...run.b.middle };
  run.env.pointer = { x: 200, y: 100, down: true };
  run.step(2, 0);
  run.env.pointer = { x: 200, y: 80, down: true };
  run.step(1, 0);
  run.env.pointer = null;
  run.step(1, 0);
  const [dy, dz] = [near(run.b.middle.y - from.y, H), near(run.b.middle.z - from.z, F.D)];
  ok(Math.hypot(dy, dz) > 0.02 && Math.abs(dz * Math.cos(a) - dy * Math.sin(a)) < 1e-9, 'dragged while turned, it slides along its own cut');
  // W and back: where the cut was is remembered.
  run.step(60, 0);
  const was = run.b.angle;
  run.act('survey');
  run.step(100, 0);
  ok(!V.surveying(run.state) && B.blockOf(run.state).off === 0, 'W leaves the whole universe from a turned cut');
  run.act('survey');
  run.step(420, 0);
  ok(Math.abs(run.b.angle - was) < 1e-9, `and W again brings the cut back as it was (${run.b.angle.toFixed(1)} degrees)`);
  // At rest a picture stands for a few frames; then it is drawn again, and shows what has moved.
  const stood = run.draw();
  e.clock.now += 20_000;
  run.step(1, 0);
  run.b.places = { ...run.b.places };
  const kept = Array.from({ length: 40 }, () => off(stood, run.draw()));
  ok(kept.some((n) => n > 0), `at rest it is drawn again, and shows what has moved, within ${kept.findIndex((n) => n > 0) + 1} pictures`);
});

part('clock', () => {
  // Five seconds held: at sixty pictures a second, and on a machine that manages ten, three steps at a time.
  const after = (pictures, steps) => {
    const run = turned();
    run.act(BLOCK.turn);
    for (let k = 0; k < pictures * 5; k += 1) {
      e.clock.now += 1000 / pictures;
      run.step(steps, 0);
    }
    return run.b.angle;
  };
  const [quick, slow] = [after(60, 1), after(10, 3)];
  ok(quick > 80 && Math.abs(slow - quick) < 6, `held five seconds it turns as far on a slow machine (${slow.toFixed(1)} degrees) as on a quick one (${quick.toFixed(1)})`);
  const twice = after(30, 2);
  ok(Math.abs(twice - quick) < 3, `and at thirty pictures a second, two steps each (${twice.toFixed(1)})`);
  // (A machine with much else to do: Luke's SERVER drew one or two a second, and after three and a half it stood at 2 to 4 degrees.)
  for (const [pictures, steps] of [[2, 3], [1, 3], [1, 1]]) {
    const busy = after(pictures, steps);
    ok(Math.abs(busy - quick) < 14, `and at ${pictures} a second, ${steps} steps each: it turns by time, not by pictures (${busy.toFixed(1)})`);
  }
});

/* ---------------------------------------------------------------- 5a. LET MORE IN: what is lit stays where it is, in its own colour */
part('let', () => {
  /** How many cells lit in `a` are gone, dimmer or of another colour in `b`: each may only come up, away from the ground, in its own ink. */
  const spoiled = (a, b, ground) => {
    let n = 0;
    for (let i = 0; i < a.length; i += 1) {
      if (a[i] === 0 || a[i] === b[i]) continue;
      const [was, is] = [a, b].map((of) => [0, 8, 16].map((by) => ((of[i] >>> by) & 255) - ((ground >>> by) & 255)));
      const [long, now] = [Math.hypot(...was), Math.hypot(...is)];
      const along = was.reduce((sum, v, k) => sum + v * is[k], 0) / Math.max(1e-6, long * now);
      // (Rounded to whole steps of light: two either way, and the direction as near as that lets one tell.)
      if (b[i] === 0 || now < long - 2 || (long > 12 && along < Math.cos(3.5 / long))) n += 1;
    }
    return n;
  };
  B.DEPTH.quick = QUICK;
  const M = e.lib('cyclical/block-room.ts');
  const lit = (one) => one.reduce((sum, p) => sum + (p !== 0 ? 1 : 0), 0);
  const go = (run, count) => {
    for (let k = 0; k < count; k += 1) {
      run.step(1, 0);
      run.draw();
    }
  };
  const cutsOf = (thicker) => 1 + thicker / L.HALF_CUT;
  /** How much a picture bears, looked for anew: a picture of each thickness, its threads and hollows told by the map alone. */
  const bearsOf = (run, bare) => {
    const { w, h, ground } = run.env;
    const T = M.MEASURE.tile;
    const [cols, rows] = [Math.floor(w / T), Math.floor(h / T)];
    const bright = (p) => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);
    const tiles = (one) => {
      const sum = new Float64Array(cols * rows);
      for (let y = 0; y < rows * T; y += 1) for (let x = 0; x < cols * T; x += 1) if (one[y * w + x] !== 0) sum[Math.floor(y / T) * cols + Math.floor(x / T)] += Math.max(0, bright(one[y * w + x]) - bright(ground)) / T / T;
      return sum;
    };
    const own = tiles(bare);
    const soft = Array.from(own, (_, i) => {
      let [sum, by] = [0, 0];
      for (let j = 0; j < own.length; j += 1) {
        const [dx, dy] = [Math.abs((j % cols) - (i % cols)), Math.abs(Math.floor(j / cols) - Math.floor(i / cols))];
        if (dx > 1 || dy > 1) continue;
        sum += own[j] * (i === j ? 2 : 1);
        by += i === j ? 2 : 1;
      }
      return sum / by;
    });
    const order = soft.map((_, i) => i).sort((a, b) => soft[a] - soft[b]);
    const quarter = order.length >> 2;
    const mean = (one, which) => which.reduce((sum, i) => sum + one[i], 0) / quarter;
    const kept = { cuts: run.b.cuts, bears: run.b.bears };
    const all = Array.from({ length: 23 }, (_, k) => {
      run.b.cuts = 1 + k / 2;
      const now = tiles(run.draw());
      const [hollow, thread] = [mean(now, order.slice(0, quarter)), mean(now, order.slice(-quarter))];
      return { cuts: 1 + k / 2, hollow, thread, apart: thread - hollow, black: (thread - hollow) ** 2 / thread };
    });
    Object.assign(run.b, kept);
    const stop = (of) => {
      let k = 0;
      while ([1, 2, 3].some((j) => k + 2 * j < all.length && all[k + 2 * j][of] > all[k][of] * (1 + j * M.MEASURE.pays))) k += 1;
      return all[k].cuts;
    };
    return { rest: stop('black'), turn: stop('apart'), all };
  };
  const hold = (run, what) => {
    const { cam } = run.state.cosmos.root;
    const [stand, cut, map] = [{ ...cam }, run.b.cut, run.draw()];
    // (The map alone, without what lies under it.)
    const bare = new Uint32Array(map.length);
    V.surveyEngine.render(run.state, run.values, bare, e.palette, run.env);
    const box = V.fitBox(run.env.w, run.env.h, run.env.solids);
    const inBox = (i) => { const [x, y] = [i % run.env.w, Math.floor(i / run.env.w)]; return x >= box.x0 && x < box.x0 + box.bw && y >= box.y0 && y < box.y0 + box.bh; };
    let [last, gone, touched, jump, hurry, at] = [map, 0, 0, 0, 0, run.b.cuts];
    for (let k = 0; k < 900; k += 1) {
      run.step(1, 0);
      hurry = Math.max(hurry, Math.abs(Math.log(run.b.cuts / at)));
      at = run.b.cuts;
      const now = run.draw();
      if (k % 5 !== 0) continue;
      gone += spoiled(last, now, run.env.ground);
      for (let i = 0; i < map.length; i += 1) if (bare[i] !== 0 && map[i] === bare[i] && inBox(i) && now[i] !== bare[i]) touched += 1;
      jump = Math.max(jump, (lit(now) - lit(last)) / now.length);
      last = now;
    }
    // (Never read: then every claim about it is red.)
    const { cuts, bears } = { ...run.b, bears: run.b.bears ?? { rest: NaN, turn: NaN } };
    ok(cuts === cutsOf(bears.rest) && !run.b.growing && cuts > 1.4 && lit(last) > lit(map) * 1.15, `${what}: left alone, ${cuts.toFixed(2)} cuts are in after fifteen seconds, and ${lit(last)} cells lit where ${lit(map)} were`);
    ok(gone === 0, `${what}: while they come nothing that is lit goes out, dims or changes its colour (${gone} cells)`);
    ok(touched === 0 && run.b.off === 0 && run.b.cut === cut && run.state.cosmos.root.cam.x === stand.x && run.state.cosmos.root.cam.y === stand.y, `${what}: the map itself stays as it is, cell for cell (${touched} touched)`);
    ok(jump < 0.03 && hurry < 0.0102, `${what}: and nothing jumps (${(100 * jump).toFixed(1)} in 100 of the window lights up in a twelfth of a second at most, ${(100 * hurry).toFixed(2)} in 100 more depth from picture to picture)`);
    // As much as the picture bears: as found here in the pictures themselves.
    const { rest, turn, all } = bearsOf(run, bare);
    ok(Math.abs(cuts - rest) <= 0.76 && Math.abs(cutsOf(bears.turn) - turn) <= 1.01, `${what}: that is what the picture bears: ${cuts.toFixed(2)} at rest and ${cutsOf(bears.turn).toFixed(2)} turning, by pictures of every thickness ${rest} and ${turn}`);
    const [mine, much] = [all[Math.round((cuts - 1) * 2)], all[22]];
    ok(mine.hollow < much.hollow * 0.62 && mine.thread > all[0].thread * 1.1, `${what}: the threads have more light than the map gives them (${mine.thread.toFixed(1)}, not ${all[0].thread.toFixed(1)}), and the hollows stay black (${mine.hollow.toFixed(1)}; ${much.hollow.toFixed(1)} with all of it in)`);
    ok(off(last, run.draw()) === 0, `${what}: (and the looking has changed nothing)`);
    // And out again the same way.
    run.b.bears = { rest: 0, turn: 0 };
    let back = 0;
    for (let k = 0; k < 900 && run.b.cuts > 1; k += 1) {
      run.step(1, 0);
      if (k % 10 !== 0) continue;
      const now = run.draw();
      back += spoiled(now, last, run.env.ground);
      last = now;
    }
    run.step(60, 0);
    ok(back === 0 && run.b.cuts === 1 && off(map, run.draw()) === 0, `${what}: where it bears none it goes the same way back, to the map dot for dot (${back} cells otherwise)`);
    run.b.bears = bears;
    go(run, 900);
    return cuts;
  };
  const [wide, narrow] = [[384, 216], [230, 223]].map(([w, h]) => hold(turned({ w, h }), `the map, ${w} by ${h}`));
  // (A window so small that over half of it is lit by the map alone.)
  const tiny = turned({ w: 160, h: 120 });
  go(tiny, 900);
  ok(tiny.b.bears !== null && tiny.b.cuts < Math.min(narrow, wide) - 1, `where it is far more crowded less comes in (${tiny.b.cuts.toFixed(2)} cuts, not ${wide.toFixed(2)} or ${narrow.toFixed(2)})`);
  const run = turned();
  run.act(BLOCK.turn);
  run.step(160, 0);
  run.act(BLOCK.turnStop);
  run.step(160, 0);
  hold(run, `a cut turned ${run.b.angle.toFixed(0)} degrees`);
  // A turn asks for more, and after it that goes again, whatever is read in the picture meanwhile.
  {
    const rest = run.b.cuts;
    run.act(BLOCK.turn);
    let [down, last] = [0, rest];
    for (let k = 0; k < 240; k += 1) {
      go(run, 1);
      down = Math.max(down, last - run.b.cuts);
      last = run.b.cuts;
    }
    const most = cutsOf(run.b.bears.turn);
    ok(run.b.off === 1 && down === 0 && last > rest + 0.3 && last <= most + 1e-6, `turning, more comes in by itself (${rest.toFixed(2)} cuts, after four seconds ${last.toFixed(2)}, of ${most.toFixed(2)})`);
    run.act(BLOCK.turnStop);
    // (Until it stands; and then as if the picture were found to bear far more.)
    for (let k = 0; k < 200 && Math.abs(run.b.spin) > 0.5; k += 1) go(run, 1);
    let up = 0;
    last = run.b.cuts;
    for (let k = 0; k < 280; k += 1) {
      run.b.bears = { rest: 3 * L.HALF_CUT, turn: 9 * L.HALF_CUT };
      run.step(1, 0);
      up = Math.max(up, run.b.cuts - last);
      last = run.b.cuts;
      if (k % 10 === 0) run.draw();
    }
    ok(up === 0 && run.b.stirred > 0, `let go, no more comes in for five seconds, though the picture were read to bear ten cuts (${last.toFixed(2)} in)`);
    go(run, 1200);
    run.b.unread = true;
    go(run, 1200);
    ok(run.b.cut !== null && run.b.off === 0 && Math.abs(Math.log(run.b.cuts / cutsOf(run.b.bears.rest))) <= B.DEPTH.off && run.b.cuts > 1.4, `and it rests as a map of the new cut, as deep as that bears (${run.b.cuts.toFixed(2)} cuts, ${cutsOf(run.b.bears.rest).toFixed(2)})`);
  }
  // The turning room drawn the quick way is what it is looked at galaxy by galaxy.
  {
    const one = turned({ w: 300, h: 223 });
    one.draw();
    const { TURNING } = e.lib('cyclical/block-turned.ts');
    const ways = [];
    let [most, all, byKernel] = [0, 0, 0];
    for (const [angle, cuts] of [[3, 1], [12, 1], [49, 4], [90, 6.3], [200, 2.2], [300, 12]]) {
      const [kernel, quick, careful] = [0, 1, 2].map((each) => {
        PUT.all = each === 2;
        TURNING.kernel = each === 0;
        Object.assign(one.b, { angle, cuts, off: 1, spin: 0, way: null });
        one.b.room.of = '';
        const picture = one.draw();
        if (each < 2) ways.push(TURNING.last);
        return picture;
      });
      byKernel = Math.max(byKernel, off(kernel, quick));
      most = Math.max(most, off(quick, careful));
      all += lit(careful);
    }
    PUT.all = true;
    TURNING.kernel = true;
    // (It reckons in singles: a dot at the very edge of its cell may come to the next one.)
    ok(byKernel <= all / 6 / 1000 && ways.join() === Array(6).fill('kernel,plain').join(), `turning, the kernel paints the cells of the plain way (${byKernel} of some ${Math.round(all / 6)} lit differ at the most; ${ways.length / 2} pictures by each)`);
    ok(most === 0 && all > 60000, `turning, the quick way of drawing it gives the very cells of the careful one (${most} differ at the most, ${all} lit in six pictures)`);
  }
  // The sheet made a part a picture is the one made at once.
  run.draw();
  // (It is, when the helper has told anew where everything is.)
  for (let k = 0, had = run.b.sheetAt; k < 600 && (run.b.sheetAt === had || run.b.sheetAt === null); k += 1) {
    run.step(1);
    run.draw();
  }
  {
    const { over, goal } = run.b.sheet;
    const lies = goal.deep.reduce((sum, d) => sum + (d === Infinity ? 0 : 1), 0);
    ok(over.on && run.b.sheetIs.places === run.b.sheetAt && lies > 20000, `told anew where everything is, the sheet for the end of its way is made as the pictures go by (${lies} cells)`);
    // (The same places, as if that end were now.)
    const { f, to } = run.b.sheetAt;
    const now = run.state.cosmos.rails.f;
    Object.assign(run.b, { places: { ...run.b.sheetAt, f: now - (to - f), to: now }, sheet: M.newSheet(), sheetOf: '' });
    run.draw();
    const { is } = run.b.sheet;
    const others = goal.deep.reduce((sum, d, i) => sum + ((d === Infinity ? is.deep[i] !== Infinity : !(Math.abs(d - is.deep[i]) < 1e-4) || goal.luck[i] !== is.luck[i]) ? 1 : 0), 0);
    // (The map's own move on while it is made.)
    ok(others < lies / 100, `and in parts it is the same sheet as made at once (${others} cells otherwise)`);
  }
  // The map with depth in it is still the map in the hand.
  const at = turned();
  go(at, 600);
  const { x } = at.state.cosmos.root.cam;
  at.env.pointer = { x: 200, y: 100, down: true };
  at.step(2, 0);
  at.env.pointer = { x: 230, y: 100, down: true };
  at.step(1, 0);
  at.env.pointer = null;
  at.step(1, 0);
  ok(at.b.cuts > 1.4 && at.b.off === 0 && Math.abs(near(at.state.cosmos.root.cam.x - x, 1)) > 0.02, `with ${at.b.cuts.toFixed(1)} cuts in, the map is slid by the hand as ever`);
  // Slid, what is let in goes along, each by its own depth: as good as looked for anew, and that it is once the hand rests.
  {
    const one = turned();
    Object.assign(one.b, { cuts: 6 });
    one.draw();
    const { root } = one.state.cosmos;
    root.cam = { ...root.cam, x: root.cam.x + 0.09, y: root.cam.y + 0.04 };
    root.camTo = { ...root.cam };
    const moved = one.draw();
    // (Then the hand rests: it is laid behind what is shown, in seven pictures.)
    for (let k = 0; k < 8; k += 1) one.draw();
    const rested = one.draw();
    one.b.sheet = M.newSheet();
    one.b.sheetOf = '';
    const anew = one.draw();
    // (Four or five in a thousand are another while it slides: `slideList` says which.)
    ok(off(moved, anew) <= lit(anew) / 200, `the map slid, what is let in is at once as if it were looked for there (${off(moved, anew)} cells differ, of ${lit(anew)} lit)`);
    ok(one.b.sheet.sliding === false && off(rested, anew) === 0, `and when the hand rests it is soon the very same (${off(rested, anew)} cells differ)`);
    // And it is the block's own: the same as the room paints, looked for galaxy by galaxy.
    const [w, h] = [one.env.w, one.env.h];
    const bare = new Uint32Array(w * h);
    V.surveyEngine.render(one.state, one.values, bare, e.palette, one.env);
    const box = V.fitBox(w, h, one.env.solids);
    const cells = Math.max(box.bw / W, box.bh / H);
    const { places } = one.b.places;
    const seat = M.seatAt(one.state.cosmos, root.cam.x, root.cam.y, { ...box, cells });
    const near1 = new Set();
    for (let i = 0; i < places.count; i += 1) {
      const full = places.reach[i] * (1 - L.EDGE);
      const far = Math.abs(places.z[i]);
      if (far < places.reach[i]) continue;
      const p = 1 / (1 + (Math.sign(places.z[i]) * (far - full)) / M.ROOM.eye);
      for (let a = -2; a <= 2; a += 1) for (let c = -2; c <= 2; c += 1) {
        const x = (places.x[i] * cells - seat.ox + a * W * cells - box.bw / 2) * p + box.bw / 2 + box.x0;
        const y = (seat.middle + (near(places.y[i] - root.cam.y, H) + c * H) * cells - box.bh / 2) * p + box.bh / 2 + box.y0;
        if (x >= 0 && y >= 0 && x < w && y < h) near1.add(Math.floor(y) * w + Math.floor(x));
      }
    }
    let [seen, there] = [0, 0];
    for (let i = 0; i < w * h; i += 1) if (bare[i] === 0 && moved[i] !== 0 && one.b.sheet.is.much[i] === 255) {
      seen += 1;
      if (near1.has(i)) there += 1;
    }
    ok(seen > 5000 && there / seen > 0.995, `and each of them stands where the block has a galaxy (${there} of ${seen})`);
    // The kernel and the plain way, one after the other on the same place, slid a little on each time.
    const { SLIDING } = e.lib('cyclical/block-slid.ts');
    const ways = [];
    let otherwise = 0;
    let most = 0;
    for (let k = 0; k < 8; k += 1) {
      root.cam = { ...root.cam, x: root.cam.x + 0.013 * (k + 1), y: root.cam.y - 0.007 };
      root.camTo = { ...root.cam };
      const kept = { ...one.b.sheet };
      const [quick, plain] = [true, false].map((kernel) => {
        SLIDING.kernel = kernel;
        Object.assign(one.b.sheet, kept, { slid: null, sliding: false });
        const picture = one.draw();
        ways.push(SLIDING.last);
        return picture;
      });
      otherwise += off(quick, plain);
      most = Math.max(most, lit(plain));
    }
    SLIDING.kernel = true;
    ok(otherwise === 0 && most > 40000 && ways.join() === Array(8).fill('kernel,plain').join(), `slid, the kernel puts each on the very cell the plain way does (${otherwise} otherwise in eight pictures, ${most} lit)`);
  }
  B.DEPTH.quick = 0;
});

/* ---------------------------------------------------------------- 5b. nothing hops with all the others */
part('glide', () => {
  B.DEPTH.quick = QUICK;
  const run = turned();
  const far = (p, q) => Math.max(...[0, 8, 16].map((by) => Math.abs(((p >>> by) & 255) - ((q >>> by) & 255))));
  /** How many cells change by more than 40 of 255. */
  const changed = (p, q) => {
    let n = 0;
    for (let i = 0; i < p.length; i += 1) if (p[i] !== q[i] && far(p[i], q[i]) > 40) n += 1;
    return n;
  };
  // Thirty pictures a second: till the depth is in; five seconds at rest; three or more turning, let go so that the helper's next answer comes while it settles; four settling; five on the
  // new cut.
  const begins = e.clock.now;
  for (let k = 0; k < 300; k += 1) {
    run.step(2);
    run.draw();
  }
  const rows = [];
  let [dotted, rowsSeen] = [0, 0];
  const turns = 150;
  let [was, stops, ends, f] = [run.draw(), Infinity, Infinity, 0];
  for (let k = 0; k < ends; k += 1) {
    if (k === turns) run.act(BLOCK.turn);
    const { places } = run.b;
    const now = run.state.cosmos.rails.f;
    const left = (places.to - now) / (now - f);
    f = now;
    if (stops === Infinity && k >= turns + 90 && left > 16 && left < 20) {
      run.act(BLOCK.turnStop);
      [stops, ends] = [k, k + 270];
    }
    run.step(2);
    const is = run.draw();
    rows.push(changed(was, is));
    was = is;
    if (k > turns + 30 && k < stops) for (let y = 0; y < run.env.h; y += 1) {
      // (The share of black cells, among the first two of every six and among the others.)
      const black = [0, 0];
      for (let x = 0; x < run.env.w; x += 1) if (is[y * run.env.w + x] === 0) black[x % 6 < 2 ? 0 : 1] += 1;
      const [first, others] = [(black[0] * 3) / run.env.w, (black[1] * 1.5) / run.env.w];
      if (others < 0.1) continue;
      dotted = Math.max(dotted, 1 - first / others);
      rowsSeen += 1;
    }
  }
  const settled = stops + 120;
  // Turning, nothing is drawn on the room: in no row are the first two of every six cells without the gaps the others have (the dotted line it once turned about).
  ok(dotted < 0.8 && rowsSeen > 5000, `turning, no dotted line stands in the room (in no row have the first two cells in six over ${(100 * dotted).toFixed(0)} in 100 fewer gaps than the others, in ${rowsSeen} rows)`);
  // The sky without the block, by itself, over the same minute. (Not beside it: what one tells the glitter the other would hear.)
  e.clock.now = begins;
  const plain = sky(e, { engine: V.surveyEngine });
  plain.step(2);
  plain.act('survey');
  plain.step(700);
  let itself = 0;
  let own = plain.draw();
  for (let k = 0; k < ends; k += 1) {
    plain.step(2);
    const is = plain.draw();
    itself = Math.max(itself, changed(own, is));
    own = is;
  }
  // (Now and then the map's own galaxies do so without the block: that much more is let pass.)
  const usual = (k) => {
    const round = rows.map((n, j) => [n, j]).filter(([, j]) => j !== k && Math.abs(j - k) <= 6).map(([n]) => n).sort((a, b) => a - b);
    return round[round.length >> 1];
  };
  for (const [name, from, to] of [['at rest on the map, with depth', 0, turns], ['turning and settling', turns, settled], ['at rest on the new cut', settled, ends]]) {
    let [worst, at] = [-Infinity, from];
    for (let k = from; k < to; k += 1) {
      const over = rows[k] - 2 * usual(k) - 40 - itself;
      if (over > worst) [worst, at] = [over, k];
    }
    ok(worst <= 0, `${name}: no picture in which many change at once (the most, picture ${at}: ${rows[at]} cells, where ${usual(at)} are usual; the sky alone has up to ${itself})`);
  }
  ok(run.b.cut !== null && run.b.cuts > 1.4, '(and it was a cut made into a map, with depth)');
  B.DEPTH.quick = 0;
});

/* ---------------------------------------------------------------- 5c. letting go changes nothing */
part('rest', () => {
  Object.assign(B.DEPTH, { quick: QUICK });
  B.REST.room = true;
  const run = turned();
  const go = (many) => {
    for (let k = 0; k < many; k += 1) {
      run.step(2);
      run.draw();
    }
  };
  const light = (one) => one.reduce((sum, p) => sum + (p & 255) + ((p >>> 8) & 255) + ((p >>> 16) & 255), 0);
  const lit = (one) => one.reduce((n, p) => n + (p !== 0 ? 1 : 0), 0);
  go(300);
  run.act(BLOCK.turn);
  go(90);
  const turning = run.draw();
  const [bright, many] = [light(turning), lit(turning)];
  run.act(BLOCK.turnStop);
  // (Its glide out: some three degrees more.)
  go(30);
  const stood = run.draw();
  ok(run.b.spin === 0 && Math.abs(light(stood) / bright - 1) < 0.12 && Math.abs(lit(stood) / many - 1) < 0.12, `let go, it stands: as much light as in the turn (${(light(stood) / bright).toFixed(2)}), as many cells lit (${(lit(stood) / many).toFixed(2)})`);
  let worst = 0;
  for (let k = 0; k < 10; k += 1) {
    go(30);
    const now = run.draw();
    worst = Math.max(worst, Math.abs(light(now) / light(stood) - 1), Math.abs(lit(now) / lit(stood) - 1));
  }
  ok(worst < 0.05, `and for ten seconds nothing about it changes (its light and its lit cells by ${(100 * worst).toFixed(1)} in 100 at the most)`);
  ok(run.b.cut !== null && run.b.off === 1 && run.says().view === 'cut', 'the cut lies under it all the while, made into a map');
  // What is clicked is flown to, and the room gives way.
  run.act('wheel-in');
  go(40);
  ok(run.b.off === 0 && run.b.cut !== null, `rolled in, the room gives way to it (${run.b.off.toFixed(2)})`);
  const inside = run.draw();
  const bare = new Uint32Array(inside.length);
  V.surveyEngine.render(run.state, run.values, bare, e.palette, run.env);
  ok(off(inside, bare) === 0, `and the picture is the cut's own, dot for dot (${off(inside, bare)} cells otherwise)`);
  B.REST.room = false;
  B.DEPTH.quick = 0;
});

/* ---------------------------------------------------------------- 5. all of it let in */
part('more', () => {
  const run = turned();
  for (const angle of [0, 37, 45, 90, 211]) {
    Object.assign(run.b, { angle, cuts: 12, off: 1 });
    const shown = run.draw();
    let all = run.b.places.places.count;
    const { matterIn } = run.state.cosmos.rails;
    for (let i = 0; i < matterIn.length; i += 1) if (matterIn[i] !== 1) all += 1;
    ok(Math.abs(PUT.light / all - 1) < 0.04, `twelve cuts, turned ${angle}: as much light as all the block's galaxies (${PUT.light.toFixed(0)} of ${all})`);
    // A seam: a row where the light steps, and stays so.
    // (NO BARS: of its middle, where none of its light is gone.)
    const box = V.fitBox(run.env.w, run.env.h);
    const [y0, bh, from, to] = [box.y0 + Math.ceil(box.bh * 0.1), Math.floor(box.bh * 0.8), box.x0 + (box.bw >> 2), box.x0 + ((box.bw * 3) >> 2)];
    const rows = Array.from({ length: bh }, (_, y) => shown.subarray((y0 + y) * run.env.w + from, (y0 + y) * run.env.w + to).reduce((sum, p) => sum + ((p >>> 8) & 255), 0));
    const mid = rows.reduce((x, y) => x + y, 0) / bh;
    // (Ten rows on each side; the web's own knots come and go within them.)
    let step = 0;
    const over = (from) => rows.slice(from, from + 10).reduce((x, y) => x + y, 0) / 10;
    for (let y = 30; y < bh - 30; y += 1) step = Math.max(step, Math.abs(over(y) - over(y - 10)) / mid);
    ok(step < 0.36, `and no seam across it (the largest step from row to row ${(100 * step).toFixed(0)}% of the usual row)`);
    const most = shown.reduce((n, p) => n + (Math.min(p & 255, (p >>> 8) & 255, (p >>> 16) & 255) > 215 ? 1 : 0), 0) / shown.length;
    const mean = shown.reduce((sum, p) => sum + ((p >>> 8) & 255), 0) / shown.length;
    ok(most < 0.06 && mean < 100, `and it is not white (${(100 * most).toFixed(1)} in 100 cells near it, the mean ${mean.toFixed(0)} of 255)`);
  }
  const said = [1, 1.4, 4.8, 12].map((cuts) => (Object.assign(run.b, { angle: 30, cuts, off: 1 }), blockLines(run.says()).join('')));
  ok(said.join() === 'TURNED 30°,TURNED 30°,TURNED 30°,TURNED 30°', `the words say how far it is turned, and nothing of cuts (${said.join(', ')})`);
});

/* ---------------------------------------------------------------- 6. when it turns */
part('when', () => {
  ok(!B.turnable(0.0799) && B.turnable(0.08) && B.turnable(0.8499) && !B.turnable(0.85), 'from 4:48 to 51:00 of an hour');
  const run = turned({ f: 0.845 });
  run.act(BLOCK.turn);
  run.step(200, 0);
  run.act(BLOCK.turnStop);
  run.at(0.851);
  run.step(330, 0);
  ok(run.b.angle === 0 && run.b.off === 0 && run.says().can === false, `at POINT B it comes home by itself (${blockLines(run.says()).join(' / ')})`);
  // What it says of the end and of the beginning, and that the time it gives is the time there is (an hour's cycle).
  for (const [f, first, second, till] of [[0.9, 'THE UNIVERSE HAS ENDED', 'THE NEXT ONE BEGINS IN ', 1], [0.99, 'THE UNIVERSE HAS ENDED', 'THE NEXT ONE BEGINS IN ', 1], [0.03, 'A NEW UNIVERSE OPENS', 'YOU CAN TURN IT IN ', 0.08]]) {
    const there = sky(e, { f });
    there.step(2);
    there.act(BLOCK.on);
    there.step(110);
    const lines = blockLines(e.B.blockEngine.marks(there.state, there.values, there.env).block);
    const [m, s] = lines[1].slice(second.length).split(':').map(Number);
    const left = (till - f) * 3600;
    ok(lines[0] === first && lines[1].startsWith(second) && Math.abs(m * 60 + s - left) < 8, `${(f * 60).toFixed(0)} minutes in it says ${lines.join('. ')} (${Math.round(left)} seconds are left)`);
  }
  run.act(BLOCK.turn);
  run.step(60, 0);
  ok(run.b.angle === 0, 'and does not turn');
  run.act(BLOCK.turnStop);
  const plain = sky(e, { f: 0.845, engine: V.surveyEngine });
  plain.step(2);
  plain.act('survey');
  plain.step(100);
  plain.at(0.95);
  plain.step(20, 0);
  run.at(0.95);
  run.step(20, 0);
  const differ = off(plain.draw(), run.draw());
  ok(differ === 0, `the crunch is the picture it always was (${differ} cells differ)`);
});

/* ---------------------------------------------------------------- ESC, as the sky hears it */
part('esc', () => {
  for (const still of [false, true]) {
    const how = still ? 'motion off' : 'motion on';
    const run = sky(e, { still });
    run.step(2);
    run.act(BLOCK.on);
    run.act(BLOCK.look);
    run.step(still ? 0 : 100);
    const b = B.blockOf(run.state);
    run.act(BLOCK.turn);
    run.step(still ? 0 : 90, 0);
    run.act(BLOCK.turnStop);
    const turned = b.angle;
    run.act('wide');
    run.step(still ? 0 : 240, 0);
    ok(turned > 5 && b.angle === 0 && b.off === 0 && V.surveying(run.state), `${how}: turned ${turned.toFixed(0)} degrees, ESC goes back to the map, and the whole universe stays`);
    run.act('wide');
    run.step(still ? 0 : 120, 0);
    ok(!V.surveying(run.state), `${how}: on the map, ESC leaves the whole universe, as it always has`);
    // From a star in a galaxy it steps out in stages: as many presses with the block on as without it.
    const plain = sky(e, { still, engine: V.surveyEngine });
    plain.step(2);
    const presses = [run, plain].map((one) => {
      e.O.dive(one.state, one.state.cosmos.cycle.matter.n >> 1, one.values, one.env);
      for (let k = 0; k < 400 && one.state.rung !== 'galaxy'; k += 1) one.step(1);
      if (one.state.rung !== 'galaxy') return -1;
      let count = 0;
      while (one.state.rung !== 'cosmos' && count < 9) {
        one.act('wide');
        one.step(300);
        count += 1;
      }
      return count;
    });
    ok(presses[0] > 0 && presses[0] < 9 && presses[0] === presses[1], `${how}: in a galaxy, ESC brings you out as without the block (${presses[0]} presses, and ${presses[1]})`);
  }
});

/* ---------------------------------------------------------------- the helper thread's life */
part('helper', () => {
  const run = sky(e);
  e.T.registerBlockThread(null);
  run.step(1);
  run.act(BLOCK.on);
  run.step(30);
  const waiting = run.says().made;
  e.T.registerBlockThread(e.made.starter);
  run.step(5);
  ok(waiting === 'making' && run.says().made === 'yes', `asked before it can be started, it waits and tries again (${waiting}, then ${run.says().made})`);
  run.act(BLOCK.off);
  e.T.registerBlockThread(null);
  const never = sky(e);
  never.step(1);
  never.act(BLOCK.on);
  never.step(1300);
  ok(never.says().made === 'failed', `where it can never be started, it says so in the end (${never.says().made})`);
  e.T.registerBlockThread(e.made.starter);
  const sick = sky(e);
  sick.step(1);
  e.made.broken = true;
  const before = e.made.ended;
  sick.act(BLOCK.on);
  sick.step(3);
  e.made.broken = false;
  ok(sick.says().made === 'failed' && e.made.ended === before + 1, `one that fails is ended at once (${e.made.ended - before})`);
  const first = turned();
  const count = e.made.ended;
  const second = turned();
  ok(e.made.ended === count + 1 && B.blockOf(second.state).places !== null, `a sky made anew ends the helper of the one before it (${e.made.ended - count})`);
  first.at(0.5);
  first.step(3);
  const { places } = B.blockOf(first.state);
  ok(places !== null && Math.abs(places.f - first.state.cosmos.rails.f) < 0.003, 'and that one, if it runs on, starts one of its own again');
});

/* ---------------------------------------------------------------- 7. motion off */
part('calm', () => {
  const run = sky(e, { still: true });
  run.step(1);
  run.act(BLOCK.on);
  run.act(BLOCK.look);
  ok(B.blockHere()?.made === 'yes' && B.blockHere().view === 'map', 'the block is made and says so');
  const still = run.draw();
  const { cuts, bears } = B.blockOf(run.state);
  ok(cuts > 1.4 && cuts === 1 + bears.rest / L.HALF_CUT && off(still, run.draw()) === 0, `there is one picture, at once as deep as it bears (${cuts.toFixed(2)} cuts)`);
  run.act(BLOCK.turn);
  run.act(BLOCK.turn);
  ok(run.state && B.blockOf(run.state).angle === 30 && B.blockHere().angle === 30 && B.blockHere().view === 'cut', 'a press is one step of fifteen degrees');
  ok(run.draw().some((p) => p !== 0), 'and there is a picture of it');
  run.act(BLOCK.map);
  ok(B.blockHere().view === 'map' && B.blockOf(run.state).off === 0, 'and home at once');
});

/* ---------------------------------------------------------------- 8. the door: nothing of the block until it is asked for */
part('door', () => {
  // What the page and the thread load with themselves, followed from file to file (what is only a type is not loaded, and `import()` comes later).
  const BASE = path.join(REPO, 'app', 'lib', 'backdrops');
  const seen = new Set();
  const follow = (file) => {
    if (seen.has(file)) return;
    seen.add(file);
    const source = planted(file, fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n')).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    for (const [, what, from] of source.matchAll(/^(?:import|export)\s+(type\s|[^'";]*?\bfrom\s+)?['"](\.[^'"]+)['"]/gm)) {
      if (what !== undefined && what.startsWith('type')) continue;
      const base = path.resolve(path.dirname(file), from);
      const there = [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts')].find((one) => fs.existsSync(one));
      if (there !== undefined) follow(there);
    }
  };
  ['app/lib/backdrops/backdrop.worker.ts', 'app/components/backdrops/Backdrops.tsx', 'app/BackdropThreads.tsx'].forEach((file) => follow(path.join(REPO, file)));
  const loaded = [...seen].filter((file) => path.dirname(file) === path.join(BASE, 'cyclical')).map((file) => path.basename(file));
  const ours = loaded.filter((name) => /^block/.test(name)).sort();
  ok(loaded.includes('survey.ts') && ours.join() === 'block-door.ts,block-words.ts', `of the block the page and the thread load only the door and its words (${ours.join(', ')}; ${seen.size} files followed)`);
  const far = planted('block-far.ts', fs.readFileSync(path.join(BASE, 'cyclical', 'block-far.ts'), 'utf8').replace(/\r\n/g, '\n'));
  const named = [...far.matchAll(/^(?:import|export)[^'";]*['"]([^'"]+)['"]/gm)].map(([, from]) => from);
  ok(named.join() === './survey,./block', `what is fetched names the sky first, then the block (${named.join(', ')})`);
});
/** (Files are fetched, so this part waits: it runs after the others.) */
async function door() {
  const fetched = globalThis.fetchedBlock;
  const { omegaDoor, blockHere } = e.lib('cyclical/block-door.ts');
  const [run, plain] = [omegaDoor, V.surveyEngine].map((engine) => sky(e, { f: 0.45, w: 240, h: 135, engine }));
  // (The same steps at the same moments: they have one clock between them.)
  const both = (count) => {
    const at = e.clock.now;
    plain.step(count);
    e.clock.now = at;
    run.step(count);
  };
  const settle = () => new Promise((done) => setTimeout(done, 50));
  both(3);
  Object.values(BLOCK).filter((name) => name !== BLOCK.on).forEach((name) => run.act(name));
  await settle();
  const before = B.blockOf(run.state);
  run.act(BLOCK.turn);
  ok(fetched.length === 0 && before === undefined && blockHere() === null, `none of its words but the first fetches it (fetched ${fetched.length} times)`);
  [plain, run].forEach((one) => one.act('survey'));
  both(90);
  ok(off(run.draw(), plain.draw()) === 0, 'and the sky is as without it, dot for dot');
  run.act(BLOCK.on);
  ok(B.blockOf(run.state) === undefined, 'asked for, it is fetched first, and the sky goes on');
  both(5);
  await settle();
  both(5);
  ok(fetched.length === 1 && off(run.draw(), plain.draw()) === 0, `its file is there (fetched ${fetched.length} time) and nothing of it shows until it is asked for again`);
  run.act(BLOCK.on);
  run.step(110);
  const b = B.blockOf(run.state);
  ok(b !== undefined && omegaDoor.marks(run.state, run.values, run.env)?.block?.view === 'map', 'asked again, as the page does, it is on and says so');
  run.act(BLOCK.turn);
  run.step(60, 4);
  run.act(BLOCK.turnStop);
  ok(b !== undefined && b.angle > 1, `and it turns (${b?.angle.toFixed(1)} degrees)`);
}

/* ---------------------------------------------------------------- 9. the page */
part('page', () => {
  const read = (file) => fs.readFileSync(path.join(REPO, file), 'utf8');
  const words = e.lib('cyclical/block-words.ts');
  ok(words.blockAsked('?block=1') && words.blockAsked('?a=2&block=1') && !words.blockAsked('') && !words.blockAsked('?block=0') && !words.blockAsked('?block'), 'on only when the address ends in block=1');
  // The words stay on one line in any window: the longest they can be, against what the page's style reckons with.
  let longest = 0;
  for (let angle = -359; angle <= 359; angle += 1) {
    const [first, second] = words.blockLines({ view: 'cut', made: 'yes', can: true, wait: 0, angle, still: 'screen', rings: true });
    longest = Math.max(longest, Math.max(11, first.length) + second.length);
  }
  for (const when of ['ended', 'opens']) longest = Math.max(longest, words.blockLines({ view: 'map', made: 'yes', can: false, when, wait: 3599, angle: 0, still: 'screen', rings: true }).join('').length);
  const room = Number(/\.omega-block-words \{[^}]*\/ ([\d.]+)\)\);/.exec(read('app/globals.css').replace(/\r\n/g, '\n'))?.[1] ?? 0);
  ok(longest * 0.6 <= room, `the words, ${longest} letters at the most, have room on one line in any window (${(longest * 0.6).toFixed(1)} of ${room} times their size)`);
  ok(/if \(!wanted \|\| left \|\| id === null\) return null;/.test(read('app/components/backdrops/OmegaBlock.tsx')), 'the strip is nothing at all without it');
  ok(/import\('\.\/block-boot'\)/.test(read('app/lib/backdrops/cyclical/block-door.ts')), 'whoever fetches the block knows where its helper is');
  const code = ['block.ts', 'block-life.ts', 'block-fields.ts', 'block-thread.ts', 'block-words.ts'].map((name) => read(`app/lib/backdrops/cyclical/${name}`)).join('\n');
  ok(!/Math\.random|Date\.now/.test(code), 'nothing in it is by chance or by its own clock');
});

async function end() {
  if (only === null || only.split(',').includes('door')) await door();
  console.log(`${claims} claims, ${wrong.length} red`);
  if (plant !== null) {
    // (A plant is caught by a claim that ran and went red, never by a crash.)
    console.log(wrong.length > 0 ? `CAUGHT: ${plant}` : `NOT CAUGHT: ${plant}`);
    process.exit(wrong.length > 0 ? 0 : 1);
  }
  if (claims === 0 || wrong.length > 0) process.exit(1);
}
end().catch((failure) => {
  console.error(failure);
  process.exit(2);
});
