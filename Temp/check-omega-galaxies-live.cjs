/**
 * GALAXIES THAT LIVE (`cyclical/form.ts`, `?galaxies=1`): a galaxy's shape by what has happened to it. The law, without a picture:
 *   1 it is off as shipped, and its address alone turns it on
 *   2 left alone a galaxy only grows, its lumps only go, its arms only fade; it begins small and lumpy, is a whole spiral in between, and ends a plain disc
 *   3 a meeting makes it rounder and no larger or younger, and stirs it only while it lasts
 *   4 the same galaxy has the same shape at every DETAIL and whichever way the clock was moved there (of a real cycle, all its galaxies)
 *   5 a picture's step says its form back, and the whole self's step is the stamp every galaxy had before, cell for cell
 *   6 each spiral lies its own way, by its seed alone: the sines spread evenly from its least to open, none on its very edge; what the map, the way in and the meeting read is that one; off, they all lie as they did
 *   7 a young one's newborn suns stand on its gas, and its older ones all round; a grown one's stand where they always stood; none leaps on the way; and as its arms go their suns are spread round their circle
 *   9 the dates of a galaxy's life (`galaxy-dates.ts`) are those the law has: each outburst begins and ends where its heart does, every meeting is told, the same at LOW and HIGH
 *   8 a spiral's heart is quiet at first, blazes once as its lumps sink, blows its middle clear and goes quiet while gas comes back; again at a meeting with gas left, not at one without; the same whichever way one came
 * Run: node Temp/check-omega-galaxies-live.cjs    node Temp/check-omega-galaxies-live.cjs --plants (each planted fault must be caught)
 */
'use strict';
const assert = require('node:assert/strict'), path = require('node:path'), { spawn } = require('node:child_process'), { loader } = require('./no-hitch/kit.cjs');
const ROOT = path.join(__dirname, '..'), argv = process.argv.slice(2);
const FORM = 'cyclical/form.ts', LOOK = 'cyclical/form-look.ts', STAMPS = 'cyclical/stamps.ts', SUNS = 'starfieldplus/hearth-suns.ts', HEART = 'cyclical/heart-life.ts';
/** name: [file, what is there, what is put there, the claim that must catch it] */
const PLANTS = {
  shipped: ['cyclical/galaxies-switch.ts', 'GALAXIES_LIVE = { on: false', 'GALAXIES_LIVE = { on: true', '1'],
  shrinks: [FORM, '(1 - FORM.least * FORM.least) * (1 - gas)', '(1 - FORM.least * FORM.least) * gas', '2'],
  spiral: [FORM, "out.rag = kind === 'dwarf' ? 1 : 1 - (1 - untidy) * (1 - stirred);", 'out.rag = 0;', '2'],
  unmarked: [FORM, '    disc *= 1 + (stays - 1) * ease(0, 1, since);\n', '', '3'],
  forever: [FORM, '4 * since * (1 - since)', '4 * since * (since > 0.5 ? 0.5 : 1 - since)', '3'],
  chance: [FORM, '  let stirred = 0;\n', '  let stirred = (life.patch + Math.random()) * 1e-9;\n', '4'],
  steps: [LOOK, '(rest - arms) / (STEPS.arms + 1) / STEPS.rag', '(rest - arms) / STEPS.arms / STEPS.rag', '5'],
  alike: ['cyclical/lie.ts', '% STEPS)', '% 3)', '6'],
  deaf: ['cyclical/sim.ts', 'lieOf(trait) || SMUDGE.flat / long', 'SMUDGE.flat / long', '6'],
  strings: [SUNS, '[known(first), known(first + 1)]', '[grown, grown]', '7'],
  leaps: [SUNS, '[known(first), known(first + 1)]', '[first > 0 && !stands[first] ? grown : known(first), known(first + 1)]', '7'],
  armed: [SUNS, '(1 - arms) * (ends[i] - 0.5)', '0 * (ends[i] - 0.5)', '7'],
  always: [HEART, '4 * rag * (1 - rag)', '0.9', '8'],
  starved: [HEART, 'Math.min(1, 2.4 * Math.sqrt(gas))', '1', '8'],
  hollow: [HEART, '* Math.exp(-long / fills)', '* 1', '8'],
  late: ['cyclical/galaxy-dates.ts', '[from, most, at] = [edge(f - STEP, f), 0, f]', '[from, most, at] = [f + 0.01, 0, f]', '9'],
  alone: ['cyclical/galaxy-dates.ts', 'meetings: meetingsOfPatch(meetings, patch)', 'meetings: meetingsOfPatch(null, patch)', '9'],
  other: [STAMPS, 'code !== CODE_WHOLE ? stepOf(code) : null', 'code >= 0 ? stepOf(0) : null', '5'],
};
if (argv.includes('--plants')) {
  // (Side by side, each with only the claim that must catch it.)
  // (And first the code as it is: where that is red already, a planted fault would be 'caught' for nothing.)
  const tries = [['as it is', [, , , 'none']], ...Object.entries(PLANTS)].map(([name, [, , , claim]]) => new Promise((done) => {
    const run = spawn(process.execPath, [...process.execArgv, __filename, ...(claim === 'none' ? [] : ['--plant', name])]); let said = '';
    for (const s of [run.stdout, run.stderr]) s.on('data', (d) => { said += d; });
    run.on('close', (code) => { if (claim === 'none') { console.log(code === 0 ? 'green   as it is' : `RED     as it is: nothing below is proved\n${said}`); return done(code === 0); } const caught = code === 1 && said.includes(`RED ${claim}`); console.log(`${caught ? 'caught' : 'MISSED'}  ${name} (claim ${claim})${caught ? '' : `\n${said}`}`); done(caught); });
  }));
  Promise.all(tries).then((all) => process.exit(all.every(Boolean) ? 0 : 1));
} else {
const plant = argv.includes('--plant') ? PLANTS[argv[argv.indexOf('--plant') + 1]] : null;
const L = loader(ROOT, plant ? [plant.slice(0, 3)] : []);
const W = L('cyclical/galaxies-switch.ts'), F = L(FORM), K = L(LOOK), R = L('cyclical/rails.ts'), P = L('cyclical/places.ts'), G = L('cyclical/great.ts'), S = L(STAMPS);
const life = (kind, over = {}) => ({ kind, patch: 1, ignite: 0.3, tau: 0.08, meetings: [], kindOf: () => 'spiral', ...over });
const at = (l, f) => ({ ...F.formInto(K.newForm(), l, f) });
const LOW = 1e-9;
const test = {
  1() {
    assert.equal(W.GALAXIES_LIVE.on, false, 'on as shipped');
    assert.deepEqual(['?galaxies=1', '?a=2&galaxies=1', '', '?galaxies=0', '?holes=1'].map(W.galaxiesAsked), [true, true, false, false, false]);
  },
  2() {
    for (const kind of ['spiral', 'giant', 'dwarf']) {
      let was = at(life(kind), 0.3);
      assert.ok(was.size < 0.5 && Math.abs(was.size - F.FORM.least) < 1e-9 && was.rag > 0.99, `${kind} begins ${JSON.stringify(was)}`);
      for (let f = 0.301; f < 0.845; f += 0.001) {
        const now = at(life(kind), f);
        assert.ok(now.size >= was.size - LOW && now.rag <= was.rag + LOW && now.arms <= was.arms + LOW && now.round === 0, `${kind} at ${f.toFixed(3)} goes back`);
        for (const v of Object.values(now)) assert.ok(v >= 0 && v <= 1);
        was = now;
      }
      assert.ok(was.size > 0.98, `${kind} ends small`);
    }
    const mid = at(life('spiral'), 0.3 + 0.08 * 1.6);
    assert.ok(mid.rag < 0.01 && mid.arms > 0.99 && mid.size > 0.9, `no whole spiral in between ${JSON.stringify(mid)}`);
    assert.ok(at(life('spiral'), 0.8).arms < 0.01, 'its arms outlast its gas');
    assert.equal(at(life('dwarf'), 0.8).rag, 1, 'a dwarf lies down as a disc');
  },
  3() {
    const m = { i: 1, j: 2, start: 0.45, end: 0.6, len: 0.1 };
    const one = life('spiral', { meetings: [m] }), alone = life('spiral');
    assert.deepEqual(at(one, 0.449), at(alone, 0.449), 'it knows before it happens');
    const [during, after, late] = [at(one, 0.5), at(one, 0.551), at(one, 0.7)];
    assert.ok(during.rag > at(alone, 0.5).rag + 0.3, 'not stirred');
    assert.ok(after.round > 0.1 && after.round === late.round, `round ${after.round} ${late.round}`);
    assert.equal(after.rag, at(alone, 0.551).rag, 'stirred for ever');
    assert.equal(after.size, at(alone, 0.551).size);
    assert.ok(at(life('spiral', { meetings: [m], kindOf: () => 'dwarf' }), 0.7).round < after.round, 'a dwarf does as much as a spiral');
  },
  4() {
    const cycle = R.makeCycle(0, 900, { detail: 'high' }), low = R.makeCycle(0, 900, { detail: 'low' }), all = G.meetingsOf(cycle), { kind } = P.placesOf(cycle);
    const shape = (c, i, f, meetings) => { const patch = P.patchIndexOf(c.matter.qx[i], c.matter.qy[i]); return [patch, JSON.stringify(at({ kind: P.KIND_IDS[kind[patch]], patch, ignite: c.ignite[i], tau: c.tau[i], meetings: F.meetingsOfPatch(meetings, patch), kindOf: (p) => P.KIND_IDS[kind[p]] }, f))]; };
    const first = new Map(), moments = [0.32, 0.4, 0.55];
    for (const f of moments) for (let i = 0; i < cycle.matter.n; i += 1) { const [patch, s] = shape(cycle, i, f, all); first.set(`${patch} ${f}`, s); }
    let same = 0;
    const lowMeets = G.meetingsOf(low);
    for (const f of [...moments].reverse()) {
      for (let i = 0; i < low.matter.n; i += 1) { const [patch, s] = shape(low, i, f, lowMeets), had = first.get(`${patch} ${f}`); if (had === undefined) continue; assert.equal(s, had, `patch ${patch} at ${f}: another shape at LOW`); same += 1; }
      for (let i = 0; i < cycle.matter.n; i += 7) { const [patch, s] = shape(cycle, i, f, all); assert.equal(s, first.get(`${patch} ${f}`), `patch ${patch} at ${f}: another shape the second time`); }
    }
    assert.ok(same > 5000, `only ${same} galaxies compared`);
    return `${same} shapes the same at LOW and HIGH`;
  },
  5() {
    for (let rag = 0; rag <= 8; rag += 1) for (let arms = 0; arms <= 5; arms += 1) for (let round = 0; round <= 5; round += 1) {
      const form = { size: 1, rag: rag / 8, arms: arms / 5, round: round / 5 };
      assert.deepEqual(K.stepOf(K.codeOf(form)), form);
    }
    for (let seed = 1; seed < 40; seed += 1) {
      const [old, now] = [S.makeStamp('spiral', 'spiral', seed, 14, 0.5, 0.4), S.makeStamp('spiral', 'spiral', seed, 14, 0.5, 0.4, K.CODE_WHOLE)];
      assert.deepEqual(now.dens, old.dens);
      // (The sum every stamp was made with before: an arm's cell in a whole spiral is lit; and a newborn is another picture.)
      assert.ok(old.shift.some((s) => s === 2), 'the whole self has no heart');
      assert.notDeepEqual(S.makeStamp('spiral', 'spiral', seed, 14, 0.5, 0.4, K.codeOf({ size: 1, rag: 1, arms: 1, round: 0 })).dens, old.dens);
    }
  },
  6() {
    const I = L('cyclical/lie.ts'), Z = L('cyclical/sim.ts'), sines = Array.from({ length: 20000 }, (_, k) => I.lieOfSeed((k * 2654435761) >>> 0)).sort((a, b) => a - b), least = sines[0];
    assert.ok(least >= 0.22 && sines[sines.length - 1] < 1, `from ${least} to ${sines[sines.length - 1]}`);
    for (const share of [0.1, 0.25, 0.5, 0.75, 0.9]) assert.ok(Math.abs(sines[Math.floor(share * sines.length)] - (0.22 + 0.78 * share)) < 0.03, `not spread evenly: ${share} of them under ${sines[Math.floor(share * sines.length)].toFixed(2)}`);
    const cycle = R.makeCycle(0, 900, { detail: 'low' }), was = Uint16Array.from(Z.traitsOf(cycle));
    W.GALAXIES_LIVE.on = true;
    const now = Z.traitsOf(cycle), seedOf = L('cyclical/galaxies.ts').galaxySeed;
    let spirals = 0;
    for (let i = 0; i < now.length; i += 1) {
      assert.equal(now[i] & 2047, was[i] & 2047, 'its kind, tilt or size is another');
      assert.equal(was[i] >> 11, 0, 'off, it lies its own way');
      if ((now[i] & 3) !== 1 || now[i] >> 11 === 0) { assert.equal(Z.lieOf(now[i]), 0); continue; }
      spirals += 1;
      for (const long of [1, 1.5]) assert.equal(Z.flatOf(now[i], long), I.lieOfSeed(seedOf(0, 900, cycle.matter, i)), 'read as another lie than its own');
    }
    W.GALAXIES_LIVE.on = false;
    assert.ok(spirals > 500 && Z.flatOf(was[0] & ~3 | 1, 1.5) === Z.SMUDGE.flat / 1.5, 'off, they do not all lie as they did');
    return `${spirals} spirals of one cycle, half of them over ${((Math.asin(sines[10000]) * 180) / Math.PI).toFixed(0)} degrees`;
  },
  7() {
    const N = 4000, A = L(SUNS), H = L('starfieldplus/hearth.ts'), { LIVE_SIDE: M } = K, steps = L('cyclical/hearth-gas.ts').youngSteps(7, 0), from = Date.now();
    let q; do q = steps.next(); while (!q.done);
    const { map, lie } = q.value, ran = Date.now() - from;
    // (A made-up grown one: half of its suns on two arms, half all over.)
    const at = new Float32Array(N * 3), onArm = Uint8Array.from({ length: N }, (_, i) => i % 2); let s = 9; const lot = () => (s = (s * 48271) % 2147483647) / 2147483647;
    for (let i = 0; i < N; i += 1) { const r = 0.2 + 0.7 * lot(), t = onArm[i] ? Math.PI * (i % 4 === 1 ? 0 : 1) + 3 * Math.log(r) + 0.08 * (lot() - 0.5) : lot() * 2 * Math.PI; at.set([r * Math.cos(t), 0.01, r * Math.sin(t)], i * 3); }
    const home = Float32Array.from(at), shares = A.sharesOf({ n: N, at, onArm }), stands = [A.standOf(shares, lie), null, null], now = new Float32Array(N * 3);
    const lightAt = (p, i) => { const [u, v] = [p[i * 3], p[i * 3 + 2]].map((x) => Math.floor((x / H.BOX + 0.5) * M)); return u < 0 || v < 0 || u >= M || v >= M ? 0 : Math.min(5, map[(v * M + u) * H.MAPS + 2]); };
    const mean = (p, sort) => { let [a, n] = [0, 0]; for (let i = 0; i < N; i += 1) if (shares.sort[i] === sort) { a += lightAt(p, i); n += 1; } return a / n; };
    A.stood(shares, stands, 0, 1, now);
    const [on, off, had] = [mean(now, 0), mean(now, 1), mean(home, 0)];
    assert.ok(on > 1.35 * off && on > 2 * had, `newborn suns stand on ${on.toFixed(2)} of its young light, older ones on ${off.toFixed(2)}, along the grown one's arms it is ${had.toFixed(2)}`);
    const quarters = [0, 0, 0, 0]; for (let i = 0; i < N; i += 1) if (shares.sort[i] === 1) quarters[(now[i * 3] > 0 ? 1 : 0) + (now[i * 3 + 2] > 0 ? 2 : 0)] += 1;
    assert.ok(Math.min(...quarters) > N / 16, `its older suns are on one side: ${quarters}`);
    let [most, was] = [0, Float32Array.from(now)];
    for (let along = 0.01; along <= 3.0001; along += 0.01) { A.stood(shares, stands, along, 1, now); for (let i = 0; i < N; i += 1) most = Math.max(most, Math.hypot(now[i * 3] - was[i * 3], now[i * 3 + 2] - was[i * 3 + 2])); was = Float32Array.from(now); }
    assert.ok(most < 0.12, `one leaps by ${most.toFixed(2)} of its radius`);
    for (let i = 0; i < N * 3; i += 1) assert.ok(i % 3 === 1 || Math.abs(now[i] - home[i]) < 1e-5, 'grown, one stands elsewhere than it did');
    const spread = (arms) => { A.stood(shares, [], 0, arms, now); const ring = new Array(12).fill(0); let n = 0; for (let i = 0; i < N; i += 1) { const r = Math.hypot(now[i * 3], now[i * 3 + 2]); if (shares.sort[i] !== 0 || r < 0.5 || r > 0.6) continue; n += 1; ring[Math.floor((Math.atan2(now[i * 3 + 2], now[i * 3]) / (2 * Math.PI) + 1) * 12) % 12] += 1; } return (Math.max(...ring) * 12) / n; };
    const [whole, gone] = [spread(1), spread(0)];
    assert.ok(whole > 2.5 && gone < 1.7, `its arms' suns crowd ${whole.toFixed(1)} times with arms, ${gone.toFixed(1)} without`);
    return `newborn on ${on.toFixed(1)} times the mean young light, older on ${off.toFixed(1)}; its gas ran ${ran} ms`;
  },
  8() {
    const A = L(HEART), run = (l) => Array.from({ length: 1400 }, (_, k) => 0.3 + k * 0.00025).map((f) => ({ f, ...A.heartAt(l, f) })), blazes = (all) => all.filter((h, k) => k > 0 && h.blaze > 0.5 && all[k - 1].blaze <= 0.5).length;
    const alone = run(life('spiral')), peak = alone.reduce((a, b) => (b.clear > a.clear ? b : a)), last = alone[alone.length - 1], lit = alone.filter((h) => h.blaze > 0.5);
    assert.ok(alone[0].feeds === 0 && alone[0].blaze === 0 && alone[0].clear === 0, 'it begins blazing');
    assert.equal(blazes(alone), 1, `alone it blazes ${blazes(alone)} times`);
    assert.ok(peak.clear > 0.6 && peak.f > lit[0].f && peak.f < lit[lit.length - 1].f + 0.02, `its middle is clearest at ${peak.f.toFixed(3)}, it blazed from ${lit[0].f.toFixed(3)} to ${lit[lit.length - 1].f.toFixed(3)}`);
    assert.ok(last.feeds === 0 && last.blaze === 0 && last.clear < 0.02, `it ends ${JSON.stringify(last)}`);
    for (let k = 1; k < alone.length; k += 1) for (const what of ['feeds', 'blaze', 'clear']) assert.ok(Math.abs(alone[k][what] - alone[k - 1][what]) < 0.12, `${what} leaps at ${alone[k].f.toFixed(4)}`);
    const meets = (start) => run(life('spiral', { meetings: [{ i: 1, j: 2, start, end: start + 0.07, len: 0.07 }] }));
    assert.equal(blazes(meets(0.385)), 2, 'a meeting with gas left lights nothing');
    assert.equal(blazes(meets(0.55)), 1, 'a meeting without gas lights it');
    for (const kind of ['dwarf', 'giant']) assert.ok(run(life(kind)).every((h) => h.feeds + h.blaze + h.clear === 0), `a ${kind} lives by this too`);
    const again = A.heartAt(life('spiral'), 0.35); A.heartAt(life('spiral'), 0.6); assert.deepEqual(A.heartAt(life('spiral'), 0.35), again);
    return `it blazes ${((lit[lit.length - 1].f - lit[0].f) * 100).toFixed(1)} hundredths of a cycle, its middle at most ${(100 * peak.clear).toFixed(0)} in 100 clear`;
  },
  9() {
    const D = L('cyclical/galaxy-dates.ts'), A = L(HEART), cycles = ['high', 'low'].map((detail) => R.makeCycle(0, 900, { detail })), all = cycles.map((c) => G.meetingsOf(c));
    const told = cycles.map((c, k) => { const by = new Map(); for (let i = 0; i < c.matter.n; i += k === 0 ? 5 : 1) { const life = D.galaxyLife(c, i, all[k]); by.set(life.patch, { life, dates: D.galaxyDates(life) }); } return by; });
    let same = 0, bursts = 0, spirals = 0, stirred = 0, long = 0;
    for (const [patch, { life, dates }] of told[0]) {
      const low = told[1].get(patch);
      if (low) { same += 1; assert.deepEqual(low.dates, dates, `patch ${patch}: other dates at LOW`); }
      assert.equal(dates.meets.length, all[0].filter((m) => m.i === patch || m.j === patch).length, `patch ${patch}: not all its meetings`);
      if (life.kind !== 'spiral') { assert.equal(dates.outbursts.length, 0, 'only a spiral blazes by this law'); continue; }
      spirals += 1;
      let before = life.ignite - 1e-3;
      for (const o of dates.outbursts) {
        assert.ok(o.from > before && o.to > o.from && o.at >= o.from && o.at <= o.to && o.most > 0.5, `patch ${patch}: out of order ${JSON.stringify(o)}`);
        assert.ok(A.heartAt(life, o.from + 1e-5).blaze > 0.5 && A.heartAt(life, o.from - 1e-5).blaze <= 0.5, `patch ${patch}: it does not begin at ${o.from}`);
        if (o.to < 1) assert.ok(A.heartAt(life, o.to - 1e-5).blaze > 0.5 && A.heartAt(life, o.to + 1e-5).blaze <= 0.5, `patch ${patch}: it does not end at ${o.to}`);
        if (o.by !== null) stirred += 1;
        before = o.to; bursts += 1; long += o.to - o.from;
      }
    }
    assert.ok(same > 300 && spirals > 500 && bursts > spirals * 0.5 && stirred > 0, `${same} compared, ${spirals} spirals, ${bursts} outbursts, ${stirred} by a meeting`);
    return `${bursts} outbursts of ${spirals} spirals, ${stirred} of them by a meeting, ${((100 * long) / bursts).toFixed(1)} hundredths of a cycle each; ${same} galaxies the same at LOW and HIGH`;
  },
};
let red = 0;
for (const [name, run] of Object.entries(test)) {
  if (plant && plant[3] !== name) continue;
  const from = Date.now();
  try { const says = run(); console.log(`ok  ${name}  ${Date.now() - from} ms${says ? `  ${says}` : ''}`); } catch (e) { red += 1; console.log(`RED ${name}  ${String(e.message).split('\n').slice(0, 6).join(' ')}`); }
}
process.exit(red === 0 ? 0 : 1);
}
