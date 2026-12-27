/* eslint-disable */
/**
 * THE LAND ON THE BALL STANDS WHERE THE EYE IS (docs/lanes/orbit-to-ground/REPORT.md, 3 of "What isn't right"): one moment, one eye, drawn with the wheel at rest and with a roll just sent.      node Temp/check-orbit-land-still.cjs [--plants]
 * The ball's own drawing was told how far off the wheel had SENT the eye, so with each roll its land moved by some cells in one picture. No browser; it reads nothing but the site's own files.
 *   STILL   at most one in a hundred of the ball's cells is another for a roll just sent and as it was once the roll is taken back (what its ground does meanwhile as it comes in is not the roll's), three worlds from three distances
 * `--plants`: the line as it was is seen, on every world.
 */
const { fork } = require('node:child_process'), { open } = require('./orbit-to-ground/lib.cjs'), i = process.argv.indexOf('--job');
const WAS = [['starfieldplus/draw-bodies.ts', 'away: terraHere ? away : stands,', 'away,']], WORLDS = [523, 505, 502];
function look({ n, spoil }) {
  const E = require('./orbit-to-ground/worlds.json').worlds[n], X = open({ n, f: (E.shines[0] + E.shines[1]) / 2, spoil }), out = [];
  X.galaxy(E.galaxy); X.go(E.system, E.planet); X.arrive(); X.step(60); const v = X.state.galaxy.visit;
  for (const to of [3.6, 3.2, 2.9]) {
    v.zoom = v.shown = (v.shown * to) / X.ball().away; X.step(2); const b = X.ball(); for (let k = 0; k < 12; k += 1) X.draw(); const a = X.draw(), rest = X.draw(); v.zoom = v.shown / 1.25; const sent = X.draw(); v.zoom = v.shown; const after = X.draw();
    let all = 0, still = 0, moved = 0; for (let y = 0; y < X.h; y += 1) for (let x = 0; x < X.w; x += 1) if (Math.hypot(x - b.x, y - b.y) < b.r * 0.95) { const k = y * X.w + x; all += 1; if (a[k] !== rest[k]) still += 1; if (rest[k] === after[k] && rest[k] !== sent[k]) moved += 1; }
    out.push({ away: b.away, r: b.r, all, still: (100 * still) / all, moved: (100 * moved) / all }); }
  return out;
}
const run = (job) => new Promise((ok, no) => { const p = fork(__filename, ['--job', JSON.stringify(job)]); let got = null; p.on('message', (m) => { got = m; }); p.on('exit', () => (got ? ok(got) : no(new Error(`no answer: ${JSON.stringify(job)}`)))); });
if (i > 0) process.send(look(JSON.parse(process.argv[i + 1])), () => process.exit(0));
else (async () => {
  let reds = 0; const claim = (good, words) => { if (!good) reds += 1; console.log(`${good ? 'ok  ' : 'RED '} ${words}`); }, plants = process.argv.includes('--plants');
  const [now, was] = await Promise.all([Promise.all(WORLDS.map((n) => run({ n }))), plants ? Promise.all(WORLDS.map((n) => run({ n, spoil: WAS }))) : null]), say = (r) => r.map((q) => `${q.away.toFixed(1)} radii off ${q.still.toFixed(1)} / ${q.moved.toFixed(1)}`).join(', ');
  now.forEach((r, k) => claim(r.every((q) => q.all > 2000 && q.moved <= 1), `STILL ${WORLDS[k]}: of 100 cells of the ball so many differ from one picture at rest to the next / are another for the roll alone: ${say(r)}`));
  was?.forEach((r, k) => claim(r.some((q) => q.moved > 10), `  planted, drawn for where the wheel has sent the eye, ${WORLDS[k]}: ${say(r)}`));
  process.exit(reds === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
