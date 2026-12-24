// THE LAPTOP's numbers for A HAND ON A WORLD (nothing else running): a step of the land, and what a picture costs with a hand's land in it, at his size (600 x 323 by default).
//   node Temp/hand/laptop.cjs [--w 600 --h 323]
const { spawnSync } = require('node:child_process'); const path = require('node:path'); const { open, overCell } = require('./scene.cjs');
const args = process.argv.slice(2), opt = (n, d) => { const i = args.indexOf(`--${n}`); return i < 0 ? d : +args[i + 1]; };
console.log(spawnSync(process.execPath, [path.join(__dirname, 'bench-time.cjs')], { encoding: 'utf8' }).stdout.trim() + ' (aim: 1.7 ms on the laptop)');
const W = opt('w', 600), H = opt('h', 323), at = (v, q) => [...v].sort((a, b) => a - b)[Math.min(v.length - 1, Math.floor(v.length * q))].toFixed(1);
const S = open({ nth: 10, W, H }); overCell(S, 5212, 1.0045); S.whole(); const a = S.under(W * 0.3, H * 0.6), b = S.under(W * 0.6, H * 0.6);
const time = (n, each) => { const v = [], lay = []; for (let k = 0; k < n; k += 1) { each?.(k); S.clock += 1 / 60; const from = performance.now(); S.draw(); v.push(performance.now() - from); lay.push(S.laid ?? 0); } return `the middle ${at(v, 0.5)}, slow ${at(v, 0.95)}, slowest ${at(v, 1)} ms; of it the hand's own: the middle ${at(lay, 0.5)}, slow ${at(lay, 0.95)}`; };
S.L.TL.handOn.before = ((was) => (wt, frame) => { const from = performance.now(); const r = was(wt, frame); S.laid = performance.now() - from; return r; })(S.L.TL.handOn.before);
time(60); console.log(`a picture, untouched, the view still:      ${time(240)}`);
const pour = (k) => { const what = k % 240 < 120 ? 'rain' : 'raise', p = k % 240 < 120 ? a : b; for (let n = 0; n < (k & 1 ? 1 : 2); n += 1) S.run(1, () => S.hand(what, p, 12)); if (k % 2 === 1) S.tell(); };
console.log(`a picture while he pours (steps not counted): ${time(480, pour)}; ${S.land.awake.length} tiles awake`);
// ...and the single pictures: the slowest as it is now, and as the first session had it.
for (const more of [[], ['--as-it-was']]) console.log(spawnSync(process.execPath, [path.join(__dirname, 'hitch.cjs'), '--w', String(W), '--h', String(H), '--n', '360', '--top', '3', ...more], { encoding: 'utf8' }).stdout.trim());
