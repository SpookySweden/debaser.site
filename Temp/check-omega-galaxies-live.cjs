/**
 * GALAXIES THAT LIVE (`cyclical/form.ts`, `?galaxies=1`): a galaxy's shape by what has happened to it. The law, without a picture:
 *   1 it is off as shipped, and its address alone turns it on
 *   2 left alone a galaxy only grows, its lumps only go, its arms only fade; it begins small and lumpy, is a whole spiral in between, and ends a plain disc
 *   3 a meeting makes it rounder and no larger or younger, and stirs it only while it lasts
 *   4 the same galaxy has the same shape at every DETAIL and whichever way the clock was moved there (of a real cycle, all its galaxies)
 *   5 a picture's step says its form back, and the whole self's step is the stamp every galaxy had before, cell for cell
 *   6 each spiral lies its own way, by its seed alone: the sines spread evenly from its least to open, none on its very edge; what the map, the way in and the meeting read is that one; off, they all lie as they did
 * Run: node Temp/check-omega-galaxies-live.cjs    node Temp/check-omega-galaxies-live.cjs --plants (each planted fault must be caught)
 */
'use strict';
const assert = require('node:assert/strict'), path = require('node:path'), { spawn } = require('node:child_process'), { loader } = require('./no-hitch/kit.cjs');
const ROOT = path.join(__dirname, '..'), argv = process.argv.slice(2);
const FORM = 'cyclical/form.ts', LOOK = 'cyclical/form-look.ts', STAMPS = 'cyclical/stamps.ts';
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
};
let red = 0;
for (const [name, run] of Object.entries(test)) {
  if (plant && plant[3] !== name) continue;
  const from = Date.now();
  try { const says = run(); console.log(`ok  ${name}  ${Date.now() - from} ms${says ? `  ${says}` : ''}`); } catch (e) { red += 1; console.log(`RED ${name}  ${String(e.message).split('\n').slice(0, 6).join(' ')}`); }
}
process.exit(red === 0 ? 0 : 1);
}
