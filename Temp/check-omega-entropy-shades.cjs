/*
 * ENTROPY's bar in two shades (readout.ts `entropyStrip`; the number: sim.ts `hidden`), in plain node: full cells for what is hidden in the dark, hollow ones for
 * what is only spent. Over whole universes what is hidden is never more than ENTROPY, never goes back, and at the end is all of it; the bar is as long as it was.
 *   node Temp/check-omega-entropy-shades.cjs
 */
'use strict';
const assert = require('node:assert/strict'); const path = require('node:path'); const { loadTs } = require('./cyclical/ts-load.cjs');
const load = (f) => loadTs(path.join(__dirname, '..', 'app', 'lib', 'backdrops', f));
const R = load('cyclical/readout.ts'), S = load('cyclical/sim.ts'), C = load('cyclical/cycle.ts'), K = load('knobs.ts'); const { CYCLICAL_DEF } = load('cyclical/def.ts');
assert.equal(R.entropyStrip(60, 20), '■□□··'); assert.equal(R.entropyStrip(60, 60), '■■■··'); assert.equal(R.entropyStrip(100, 100), '■■■■■'); assert.equal(R.entropyStrip(0, 0), '·····'); assert.equal(R.entropyStrip(40, 90), '■■···'); assert.equal(R.entropyStrip(60, null), R.strip(60)); assert.equal(R.entropyStrip(null, 10), R.strip(null));
for (let v = 0; v <= 100; v += 1) for (const h of [0, v / 3, v]) assert.equal(R.entropyStrip(v, h).replace(/□/g, '■'), R.strip(v), 'the bar became longer or shorter');
S.AUTO.on = false; let now = 0; S.CYCLICAL_CLOCK.now = () => now; S.CYCLICAL_CLOCK.perf = () => 0; const values = K.parseValues(CYCLICAL_DEF, { twinkle: 0, detail: 'low', cycle: 60 }); const HOUR = 3600_000;
for (const hour of [24, 31]) { const env = { w: 120, h: 68, pointer: null, solids: [], random: () => 0.5, ground: 0, still: true }; now = C.CYCLE_EPOCH + hour * HOUR + 1000; const state = S.cyclicalEngine.init(env, values); let most = 0; const told = [];
  for (let m = 1; m <= 59; m += 2) { now = C.CYCLE_EPOCH + hour * HOUR + m * 60_000; S.cyclicalEngine.step(state, values, env); const at = Object.fromEntries(S.cyclicalMeters(state).map((x) => [x.id, x.value])); assert.ok(at.hidden <= at.entropy + 1, `minute ${m}: ${at.hidden} hidden of ${at.entropy}`); if (m <= 45) { assert.ok(at.hidden >= most, `minute ${m}: less is hidden than before (${at.hidden}, ${most})`); most = at.hidden; } if (m % 10 === 1) told.push(`${m}: ${R.entropyStrip(at.entropy, at.hidden)}`); }
  assert.ok(most > 5, `nothing much is ever hidden (${most})`); console.log(`ok   universe of hour ${hour}: by the minute ${told.join('  ')}`); }
