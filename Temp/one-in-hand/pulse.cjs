/* THE SHARED PULSE on the gaming PC, a real browser, the new holes on (this branch's code): when the next pulse of universe N comes after minute M is worked out by the engine itself, then ridden on AUTO and HIGH, on the whole map, twice each; and the map at rest beside it.
 *   node Temp/run-mock-drive.cjs Temp/one-in-hand/pulse.cjs --built [--sky 3950:30] [--rounds 2]     (one build for all its rides) */
'use strict';
const opt = (name, or) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : or);
const { spawnSync } = require('node:child_process'), L = require('../THE-VIEW/load.cjs'), own = L.engine();
const [N, M] = opt('--sky', '3950:30').split(':').map(Number), from = Date.UTC(2026, 11, 5) + (N + M / 60) * 600_000, { CYCLE_EPOCH } = own.C;
// (Forty seconds for the page to open and to have done its practising.)
let at = 0; for (let slot = Math.floor((from - CYCLE_EPOCH) / own.S.REALM.slot); at < from + 40_000; slot += 1) at = CYCLE_EPOCH + own.S.realmStart(slot);
console.log('PULSE with ?holes=1, each dot by its own fire');
console.log(`PULSE of universe ${N}: ${((at - from) / 1000).toFixed(1)} s after minute ${M}, at minute ${(M + (at - from) / 10000).toFixed(1)}`);
let red = 0;
const ride = (...more) => { const run = spawnSync(process.execPath, ['scripts/drive-omega-in-hand.cjs', '--base', opt('--base'), '--gpu', '--ways', 'off', '--rounds', opt('--rounds', '2'), '--at', `${N}:${M}`, '--window', '2560x1440', '--search', '?holes=1', ...more], { stdio: 'inherit' }); red = red || run.status; };
// (AUTO as it opens on this computer: nothing remembered from a slower one, and no waiting for dots that never grow here. Fifteen minutes are the most a speed test has there.)
if (!process.argv.includes('--rest-only')) for (const detail of opt('--pulse-on', 'auto').split(',')) ride('--detail', detail, '--as-opened', '--warm', '8', '--pulse', '--pulse-at', String(at - from));
if (!process.argv.includes('--pulse-only')) for (const detail of ['auto', 'high']) ride('--detail', detail, '--as-opened', '--warm', '20', '--seconds', '20');
process.exit(red ?? 1);
