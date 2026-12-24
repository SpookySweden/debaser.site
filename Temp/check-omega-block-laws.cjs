/*
 * The laws of CYCLICAL OMEGA's block off the first cut (`cyclical/block-fields.ts`, `block-life.ts`, `block-dark.ts`), in plain node, over many
 * cycles (`check-omega-block.cjs` holds the exact fit of one, the turning and the page):
 *  1. lives, for each cycle: making the block leaves every one of the map's arrays as it was, byte for byte; none of the map's galaxies goes to
 *     another hole; no other galaxy is ever within its reach of the first cut; seen from the side the first cut is no thicker than its
 *     neighbours; the block's galaxies light, burn and go as the map's do; nothing goes after the last swallow;
 *  2. dark, in a cycle that is drawn in: at depth 0 the edge is the map's own; it is a ball, farther off with depth; a hole it has
 *     reached takes nothing more and is not drawn, so none is left standing alone;
 *  3. inks: a galaxy's step on the map's inks is the one the map draws it in;
 *  4. next: from POINT B on the next cycle's block is made in the dark, and nothing is asked twice; LOW and MEDIUM show a share of HIGH's.
 *   --only lives,dark    --cycles 0:424,1:462    --plants    --plant <name>: touch, greedy, strangers, oldend, flat, takes, alone, inks, next
 */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { block, sky } = require('./BLOCK/run.cjs');

/** Universe and cycle: before the scars and after, before the drawing in (456) and after, his own hour's and his ten minutes'. */
const CYCLES = [[0, 100], [0, 191], [0, 192], [0, 424], [0, 425], [0, 426], [1, 424], [0, 455], [0, 456], [0, 457], [0, 463], [0, 464], [1, 463], [2, 463], [3, 470], [0, 500], [0, 600], [0, 700], [0, 2779], [0, 2800]];
const CAUGHT_BY = { touch: 'lives', greedy: 'lives', strangers: 'lives', oldend: 'lives', flat: 'dark', takes: 'dark', alone: 'dark', inks: 'inks', next: 'next' };
const PLANTS = {
  // One of the map's galaxies moved; the holes off the cut not held back; newcomers let through the first cut; the old end for the block's own; an edge that minds no depth; a hole that goes on taking; one that is drawn after; another full burn; the next cycle not asked for.
  touch: ['block-life.ts', '  let held = 0;\n', '  let held = 0;\n  cycle.matter.qx[0] += 0.001;\n'],
  greedy: ['block-life.ts', 'pull = Math.min(pull, (SPARE * own.pull * its) / theirs);', ''],
  strangers: ['block-life.ts', 'if (Math.abs(pz) < reach[i]) continue;', ''],
  oldend: ['block-life.ts', 'if (drawn === null) swallow[i] =', 'if (drawn === null || i >= 0) swallow[i] ='],
  flat: ['block-dark.ts', ' ** 2 + z * z);', ' ** 2 + 0 * z);'],
  takes: ['block-dark.ts', 'own > edge || own > joins', 'own > edge'],
  alone: ['block-life.ts', '|| there === 0) return;', ') return;'],
  inks: ['block-life.ts', 'full: 1 / 0.6 };', 'full: 1 / 0.9 };'],
  next: ['block.ts', 'f >= STILL_FROM) askNext(b, cosmos);', 'f >= 2) askNext(b, cosmos);'],
};
const opt = (name) => (process.argv.includes(`--${name}`) ? process.argv[process.argv.indexOf(`--${name}`) + 1] : null);
if (process.argv.includes('--plants')) {
  const { spawnSync } = require('node:child_process');
  let missed = 0;
  for (const [name, by] of Object.entries(CAUGHT_BY)) {
    const run = spawnSync(process.execPath, [__filename, '--only', by, '--plant', name, '--cycles', '0:463'], { encoding: 'utf8', maxBuffer: 1 << 26 });
    if (run.status !== 0) missed += 1;
    console.log(`${run.status === 0 ? 'caught    ' : 'NOT CAUGHT'} ${name}\n${run.stdout.split('\n').filter((line) => /^ {2}RED/.test(line)).slice(0, 2).join('\n')}${run.stderr.split('\n').filter((line) => /Error/.test(line)).slice(0, 2).join('\n')}`);
  }
  process.exit(missed === 0 ? 0 : 1);
}
const [only, plant] = [opt('only'), opt('plant')];
const cycles = opt('cycles') === null ? CYCLES : opt('cycles').split(',').map((one) => one.split(':').map(Number));
const e = block(
  plant === null
    ? null
    : (file, source) => {
        const [name, from, to] = PLANTS[plant];
        if (path.basename(file) !== name) return source;
        assert.equal(source.split(from).length, 2, `the plant "${plant}" still has its line`);
        return source.replace(from, () => to);
      },
);
const { L, R, C, F, S } = e;
const { W, H } = R;
const DI = e.lib('cyclical/drawing-in.ts');
const DARK = e.lib('cyclical/block-dark.ts');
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
const near = (d, span) => d - span * Math.round(d / span);

/** Every typed array of a cycle, copied (its own, its two kinds' and its lists'). */
function arraysIn(thing, at = '', out = new Map()) {
  for (const [key, value] of Object.entries(thing)) {
    if (ArrayBuffer.isView(value)) out.set(`${at}${key}`, value.slice());
    else if (value !== null && typeof value === 'object') arraysIn(value, `${at}${key}.`, out);
  }
  return out;
}
const same = (a, b) => a.size === b.size && [...a].every(([key, one]) => Buffer.compare(Buffer.from(one.buffer, one.byteOffset, one.byteLength), Buffer.from(b.get(key).buffer, b.get(key).byteOffset, b.get(key).byteLength)) === 0);

/* ---------------------------------------------------------------- 1. the lives */
part('lives', () => {
  for (const [u, n] of cycles) {
    const cycle = R.makeCycle(u, n);
    const patches = R.patchRailsOf(cycle);
    const before = arraysIn(cycle);
    const holesBefore = JSON.stringify(cycle.holes);
    const life = L.makeLife(cycle);
    const name = `universe ${u}, cycle ${n}`;
    ok(same(before, arraysIn(cycle)) && holesBefore === JSON.stringify(cycle.holes), `${name}: the map's ${before.size} arrays are as they were, byte for byte`);

    // Which hole pulls each of the map's galaxies hardest at the end, with all of the block's there.
    const g = R.carriedAt(n, C.STILL_FROM - R.LAG);
    const whole = R.movesAt(n, C.STILL_FROM);
    let other = 0;
    for (let i = 0; i < patches.n; i += 1) {
      const first = Math.min(g, patches.d1[i]);
      const along = Math.max(0, Math.min(g, patches.d2[i]) - patches.d1[i]) * patches.slide[i];
      const [x, y] = [patches.qx[i] + first * patches.px[i] + along * patches.ex[i], patches.qy[i] + first * patches.py[i] + along * patches.ey[i]];
      let [best, most] = [-1, -1];
      life.holes.forEach((hole, k) => {
        const pull = hole.pull / (near(hole.x + whole * hole.px - x, W) ** 2 + near(hole.y + whole * hole.py - y, H) ** 2 + near(hole.z + whole * hole.pz, F.D) ** 2 + 1e-5);
        if (pull > most) [best, most] = [k, pull];
      });
      if (life.holes[best].known === false) other += 1;
    }
    ok(other === 0, `${name}: with ${life.holes.length} holes pulling and not ${cycle.holes.length}, ${other} of the map's galaxies go to one off it`);

    // At eight moments: no stranger on the first cut; as many left as on the map; the first cut no thicker than the rest.
    let strangers = 0;
    const [left, thick, lit] = [[], [], []];
    for (const f of [0.1, 0.25, 0.4, 0.45, 0.5, 0.65, 0.72, 0.8]) {
      const { count, z, reach, ink } = L.placesAt(life, f);
      for (let i = 0; i < count; i += 1) if (Math.abs(z[i]) < reach[i]) strangers += 1;
      const t = C.universeTime(f);
      const alive = (list, from, all) => {
        let there = 0;
        let burning = 0;
        for (let i = 0; i < all; i += 1) if (list[i] > t) {
          there += 1;
          if (from[i] <= t) burning += 1;
        }
        return [there / all, burning / Math.max(1, there)];
      };
      const [map, off] = [alive(cycle.swallow, cycle.ignite, cycle.matter.n), alive(life.swallow, life.ignite, life.count)];
      left.push([f, map[0], off[0]]);
      lit.push([f, map[1], off[1]]);
      // (The map's own are the first cut's: a twelfth of the depth. Its share of all there is, against a twelfth.)
      const own = map[0] * cycle.matter.n;
      thick.push([f, (12 * own) / (own + off[0] * life.count)]);
      assert.equal(ink.length, count);
    }
    ok(strangers === 0, `${name}: ${strangers} strangers within their reach of the first cut at eight moments`);
    const gap = (list) => Math.max(...list.map(([, a, b]) => Math.abs(a - b)));
    const told = (list) => list.map(([f, a, b]) => `${f}: ${(100 * a).toFixed(0)}/${(100 * b).toFixed(0)}`).join('  ');
    // (Drawn in, the edge comes to the block's own a little later, never sooner: it is a ball about a hole of the first cut.)
    // (No cycle gathers gently that is not drawn in too, `GENTLE.from`: only this check, asked so, makes one. There as many go, but up to 21 in 100 later.)
    const sooner = Math.max(...left.map(([, map, off]) => map - off));
    ok(DI.drawnFrom(n) ? sooner < 0.03 && gap(left) < 0.35 : gap(left) < (R.gentleFrom(n) ? 0.22 : 0.16), `${name}: ${DI.drawnFrom(n) ? 'the edge comes to the block\'s own no sooner than to the map\'s' : 'as many are left in the block as on the map'}, in 100 left (${told(left)})`);
    ok(gap(lit) < 0.12, `${name}: and as many of them are alight (${told(lit)})`);
    // (To minute 27, where the mend was measured: after it the holes take unevenly, and no layer is as thick as the next.)
    ok(thick.filter(([f]) => f <= 0.45).every(([, by]) => by > 0.93 && by < 1.07), `${name}: from the side the first cut is as thick as the rest (${thick.map(([f, by]) => `${f}: ${by.toFixed(2)}`).join('  ')})`);
    let late = 0;
    for (let i = 0; i < life.count; i += 1) if (!(life.swallow[i] <= R.LAST_SWALLOW + 1e-6) || !(life.tau[i] > 0)) late += 1;
    ok(late === 0, `${name}: each of ${life.count} galaxies burns, and none goes after the last swallow (${late}; ${life.held} holes held back, ${life.leftOut} galaxies left out)`);
  }
});

/* ---------------------------------------------------------------- 2. the dark */
part('dark', () => {
  for (const [u, n] of cycles.filter(([, n]) => DI.drawnFrom(n))) {
    const cycle = R.makeCycle(u, n);
    const { drawn } = R.patchRailsOf(cycle);
    const { coast, heaviest } = drawn;
    const name = `universe ${u}, cycle ${n}`;
    const random = e.lib('starfieldplus/universe.ts').seeded(n);
    let [apartAt0, nearer] = [0, 0];
    for (let k = 0; k < 4000; k += 1) {
      const [x, y] = [random() * W, random() * H];
      apartAt0 = Math.max(apartAt0, Math.abs(DARK.darkWayAt(coast, x, y, 0) - DI.edgeWay(coast, x, y)));
      const ways = [0, 0.03, 0.08, 0.15, 0.25].map((z) => DARK.darkWayAt(coast, x, y, z));
      if (!ways.every((way, j) => j === 0 || way > ways[j - 1])) nearer += 1;
    }
    ok(apartAt0 < 1e-12, `${name}: at depth 0 the edge is the map's own (${apartAt0.toExponential(1)} apart at 4,000 places)`);
    ok(nearer === 0, `${name}: and it comes later the deeper a place is (${nearer} of 4,000 where it does not)`);
    const life = L.makeLife(cycle);
    let [after, edge] = [0, 0];
    for (let i = 0; i < life.count; i += 1) {
      if (life.by[i] === DI.BY_EDGE) edge += 1;
      else if (life.swallow[i] > life.holes[life.owner[i]].joins) after += 1;
    }
    let own = 0;
    for (const by of cycle.by) if (by === DI.BY_EDGE) own += 1;
    ok(after === 0, `${name}: a hole the edge has reached takes no more (${after} taken after)`);
    ok(Math.abs(edge / life.count - own / cycle.matter.n) < 0.2 && edge > 0, `${name}: the edge takes ${((100 * edge) / life.count).toFixed(0)} in 100 of the block's, ${((100 * own) / cycle.matter.n).toFixed(0)} of the map's`);
    ok(life.holes.every((hole, k) => (hole.known ? hole.joins === cycle.joins[k] : hole.joins < Infinity)) && life.holes[heaviest].joins === Infinity, `${name}: only the map's heaviest hole is never reached`);
    let alone = 0;
    for (const f of [0.62, 0.68, 0.74, 0.8, 0.84, 0.85]) {
      const { holes } = L.placesAt(life, f);
      const due = life.holes.filter((hole) => !hole.known && hole.joins + 0.01 > f).length;
      alone += f === 0.85 ? holes.length : Math.abs(holes.length / L.HOLE_STRIDE - due);
    }
    ok(alone === 0, `${name}: each hole off the map goes with the edge, and none is left at the end (${alone} out of step)`);
  }
});

/* ---------------------------------------------------------------- 3. the inks */
part('inks', () => {
  for (const f of [0.12, 0.3, 0.45, 0.58]) {
    const run = sky(e, { f });
    run.step(3);
    run.draw();
    const { cosmos } = run.state;
    const { rails, cycle, matterLut } = cosmos;
    // (Those the map lights blue about a meeting are its own affair: asked of it, not guessed at.)
    const LB = e.lib('cyclical/last-blue.ts');
    const blue = LB.lastBlueOf(cycle);
    let [other, all, shining] = [0, 0, 0];
    for (let i = 0; i < cycle.matter.n; i += 1) {
      if (rails.matterIn[i] === 1) continue;
      if (blue !== null && LB.blueAt(blue, i, rails.f) > 0) {
        shining += 1;
        continue;
      }
      all += 1;
      if (matterLut[L.inkStep(rails.potential[i], rails.friction[i])] !== S.inkOf(cosmos, i, null)) other += 1;
    }
    ok(all > 1000 && other === 0, `f ${f}: the step is the ink the map draws it in (${other} of ${all} in another; ${shining} shine blue about a meeting)`);
  }
});

/* ---------------------------------------------------------------- 4. the next cycle, and the shares */
part('next', () => {
  const run = sky(e, { n: 463, f: 0.845 });
  run.step(2);
  run.act(e.BLOCK.on);
  run.step(60);
  const b = e.B.blockOf(run.state);
  ok(b.places?.n === 463, 'before POINT B it has this cycle\'s block');
  run.at(0.87);
  run.step(5);
  const asked = e.made.asked;
  ok(b.places?.n === 464, `in the dark after it, the next cycle's is made (${b.places?.n})`);
  run.step(200, 0);
  ok(e.made.asked === asked, `and asked for once (${e.made.asked - asked} times more)`);
  const makes = e.made.ms.length;
  const slowest = Math.max(...e.made.ms.slice(-1));
  run.at(1.081);
  run.step(2);
  ok(run.state.cosmos.n === 464 && b.places?.n === 464 && run.says().made === 'yes', `when the web has spread again it is there (${makes} answers, ${slowest.toFixed(0)} ms the last)`);
  // Arriving in the dark: the same.
  const late = sky(e, { n: 463, f: 0.88 });
  late.step(2);
  late.act(e.BLOCK.on);
  late.step(5);
  ok(e.B.blockOf(late.state).places?.n === 464, 'and for somebody who comes in the dark');

  const life = L.makeLife(R.makeCycle(0, 463));
  const all = L.placesAt(life, 0.45, 1);
  const cells = new Set(all.cell);
  ok(cells.size === all.count, `each of ${all.count} galaxies has a box of its own`);
  for (const [detail, share] of [['MEDIUM', 0.5], ['LOW', 0.25]]) {
    const some = L.placesAt(life, 0.45, share);
    const where = new Map([...all.cell].map((cell, i) => [cell, i]));
    let moved = 0;
    for (let i = 0; i < some.count; i += 1) {
      const j = where.get(some.cell[i]);
      if (j === undefined || all.x[j] !== some.x[i] || all.y[j] !== some.y[i] || all.z[j] !== some.z[i] || all.ink[j] !== some.ink[i]) moved += 1;
    }
    ok(moved === 0 && Math.abs(some.count / all.count - share) < 0.02, `${detail} shows ${((100 * some.count) / all.count).toFixed(0)} in 100 of HIGH's, each where HIGH has it (${moved} not)`);
  }
});

console.log(`${claims} claims, ${wrong.length} red`);
if (plant !== null) {
  console.log(wrong.length > 0 ? `CAUGHT: ${plant}` : `NOT CAUGHT: ${plant}`);
  process.exit(wrong.length > 0 ? 0 : 1);
}
if (claims === 0 || wrong.length > 0) process.exit(1);
