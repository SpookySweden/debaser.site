/*
 * SOFT LANDING 2: what the practice costs him who is still in orbit, second by second from the first ground shown; old and new in turns in ONE run, each a page of its own.
 *   node Temp/soft-landing/orbit.cjs [--kinds green,ice] [--rounds 4] [--size 384x216] [--seconds 5] [--turn] [--sides old,new] [--fall 2]
 * The flight there is played at the screen's own pace, as he sees it (line `flight`: its last two seconds before the ground). `--turn`: a hand turning the view all the while.
 * `--flight 1.3`: the way there made so short (seconds), so that some of the practice is left for orbit.
 * Sides: `old` (nothing practised, as `main` on a screen this size), `new`, `first:26` (only so many of the small pictures), `old:again` (what is only noise), `main` and `git:<commit>` (the ground's files as there).
 * `--fall 1`: the wheel rolled down (2 s) so many seconds after the first ground, and what that fall was like. Nothing beside it.
 */
const { spawnSync } = require('node:child_process');
const B = require('./lib.cjs');
const arg = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; };
if (process.argv[2] === '--one') {
  const [, , , which, kind, size, seconds, turn, wait, short] = process.argv;
  const [W, H] = size.split('x').map(Number);
  (async () => {
    const hits = (globalThis.__practised = []);
    // (Each small picture's own time, and when: read only, the same line on both sides.)
    const plants = /^(main|git:)/.test(which) ? [] : [['globe.ts', '  const n = warmed;\n', '  const n = warmed;\n  globalThis.__practised.push(n);\n']];
    if (which.startsWith('first:')) plants.push(['globe.ts', 'const WARMS = WARM_HEIGHTS.length * 2 + WARM_NIGHTS.length;', `const WARMS = ${Number(which.slice(6))};`]);
    const flight = [];
    const orbit = [];
    let shown = false;
    const hear = (ms, p) => {
      shown ||= p.state.galaxy.terrain.seen.size > 0;
      (shown ? orbit : flight).push(ms);
    };
    const p = await B.orbit({ which, kind, W, H, plants, settle: 0, flown: hear, flight: Number(short) });
    const before = hits.length;
    const turned = turn === '1' ? () => { p.state.galaxy.visit.yaw += 0.02; } : undefined;
    // (So many pictures from the first with ground in it: the world is made over some pictures after he is there.)
    const much = Math.round((wait === 'no' ? Number(seconds) : Number(wait)) * 60);
    for (let n = 0; n < 900 && (!shown || orbit.length < much); n += 1) await B.play(p, 1, turned, (_, ms) => hear(ms, p));
    const practised = hits.length;
    const fall = wait === 'no' ? [] : (await B.fall(p, 2)).map((q) => q.ms);
    process.stdout.write(JSON.stringify({ flight, orbit, before, practised, fall }));
    process.exit(0);
  })().catch((e) => { console.error(e); process.exit(1); });
} else {
  const kinds = arg('--kinds', 'green,ice').split(',');
  const rounds = Number(arg('--rounds', 4));
  const sides = arg('--sides', 'old,new').split(',');
  const waits = arg('--fall', 'no').split(',');
  const seconds = arg('--seconds', '5');
  const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
  const all = [];
  for (const wait of waits) for (const kind of kinds) {
    const got = Object.fromEntries(sides.map((s) => [s, []]));
    for (let r = 0; r < rounds; r += 1) for (const which of r % 2 === 0 ? sides : [...sides].reverse()) {
      const c = spawnSync(process.execPath, [__filename, '--one', which, kind, arg('--size', '384x216'), seconds, process.argv.includes('--turn') ? '1' : '0', wait, arg('--flight', '0')], { encoding: 'utf8', maxBuffer: 1e8 });
      if (c.status !== 0) { console.error(c.stderr); process.exit(1); }
      got[which].push(JSON.parse(c.stdout));
      all.push({ kind, wait, which, ...got[which][r] });
    }
    console.log(`${kind}, ${rounds} runs each${wait === 'no' ? '' : `, the wheel after ${wait} s`}: ${sides.map((s) => `${s} practised ${got[s].map((r) => `${r.practised}`).join(' ')} (${got[s].map((r) => r.before).join(' ')} on the flight)`).join('; ')}`);
    const line = (name, cut) => {
      // (All runs' pictures of that second together: of sixty alone, one in twenty is the third worst, which jumps by half from run to run.)
      const s = sides.map((w) => [B.said(got[w].flatMap(cut))]);
      const [mid, p95, worst] = ['mid', 'p95', 'worst'].map((k) => s.map((l) => mean(l.map((x) => x[k]))));
      const than = (l) => ` ${l.slice(1).map((x) => `${x >= l[0] ? '+' : ''}${((x / l[0] - 1) * 100).toFixed(0)}%`).join(' ')}`.padEnd(6 * l.length - 6);
      console.log(`  ${name.padEnd(9)} middle ${mid.map((x) => x.toFixed(1)).join(' -> ')}${than(mid)} | one in twenty ${p95.map((x) => x.toFixed(1)).join(' -> ')}${than(p95)} | worst ${worst.map((x) => x.toFixed(0)).join(' -> ')} | over 16.7 ${s.map((l) => (l[0].over17 / rounds).toFixed(1)).join(' -> ')}`);
    };
    line('flight', (r) => r.flight.slice(-120));
    if (wait === 'no') for (let n = 0; n < Number(seconds); n += 1) line(`second ${n + 1}`, (r) => r.orbit.slice(n * 60, n * 60 + 60));
    else line('the fall', (r) => r.fall);
  }
  if (process.argv.includes('--keep')) require('node:fs').writeFileSync(arg('--keep'), JSON.stringify(all));
}
