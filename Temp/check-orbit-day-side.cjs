/* eslint-disable */
/**
 * THE DAY SIDE (docs/lanes/orbit-to-ground/BRIEF.md, 3): the wheel turned as one arrives at a world, while the view still comes round to it.      node Temp/check-orbit-day-side.cjs [--plants]
 * The ground's camera took over in the middle of that turn, and all that was left of it was made in one picture, up to 99 degrees. Every switch as it stands; no browser; it reads nothing but the site's own files.
 *   SWING   the first roll at four moments round the flight's end: down to the ground the look turns in no step by more than a flight's view may, 2.4 degrees, and the whole picture (its upright too) by no more than 10
 * `--plants`: the hand-over not waiting for the view is seen.
 */
const { fork } = require('node:child_process'), { open, angle } = require('./orbit-to-ground/lib.cjs'), i = process.argv.indexOf('--job');
const VISIT = 'starfieldplus/step-visit.ts', WAITS = ' && !(visit.behind === true && visit.arrive >= 1)) {';
function swing({ at, spoil }) { const X = open({ n: 145, minutes: 10, f: 0.4, w: 160, h: 86, spoil, solids: [] }); X.galaxy(1207029547); X.go(99, 0); X.step(at); let a = X.ball(), look = 0, whole = 0, there = false; for (let j = 0; j < 700; j += 1) { if (j % 4 === 0) X.act('wheel-in'); X.step(); const b = X.ball(); look = Math.max(look, angle(b.look, a.look)); whole = Math.max(whole, angle(b.look, a.look), angle(b.tall, a.tall)); a = b; if (b.ground && b.away < 1.05) { there = true; break; } } return { look, whole, there }; }
const run = (job) => new Promise((ok, no) => { const p = fork(__filename, ['--job', JSON.stringify(job)]); let got = null; p.on('message', (m) => { got = m; }); p.on('exit', () => (got ? ok(got) : no(new Error(`no answer: ${JSON.stringify(job)}`)))); });
if (i > 0) process.send(swing(JSON.parse(process.argv[i + 1])), () => process.exit(0));
else (async () => {
  let reds = 0; const claim = (good, words) => { if (!good) reds += 1; console.log(`${good ? 'ok  ' : 'RED '} ${words}`); }, r = await Promise.all([585, 589, 593, 597].map((at) => run({ at }))), [look, whole] = ['look', 'whole'].map((k) => Math.max(...r.map((q) => q[k])));
  claim(look <= 2.41 && whole <= 10 && r.every((q) => q.there), `SWING: rolled in as one arrives, ${r.length} rides, all come to the ground: the look turns by ${look.toFixed(2)} degrees in a step at the most, the whole picture by ${whole.toFixed(1)}`);
  if (process.argv.includes('--plants')) { const q = await run({ at: 589, spoil: [[VISIT, WAITS, ') {']] }); claim(q.look > 2.41, `  planted, the ground's camera not waiting for the view: ${q.look.toFixed(1)} degrees`); }
  process.exit(reds === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
