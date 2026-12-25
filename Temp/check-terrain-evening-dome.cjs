/**
 * THE EVENING'S GOLD IS THE SUN'S OWN LIGHT (app/lib/backdrops/starfieldplus/terrain/sunair.ts `thrown`; its instrument: Temp/SECOND-SUNS/dome.cjs), as the coordinator set it, 2026-12-24. One sun, a mild world, READ off as
 * visitors have it, from 25 degrees to 9 under, every two degrees, in five depths of air from thin to deep, over the whole dome from the horizon to the zenith, each piece of sky counted by how large it is:
 *   DOME    all of it together only ever loses light as the sun goes down: as the eye sees it, to half a step of 255; and added up as light, to a thousandth of full white more than the old sky's own unevenness
 *   THROWN  the gold (the sky with the evening on, less the old one) is strongest round the sun, less with every step away from it, and none is left behind you
 *   LAND    the far land and sea, just under the horizon, where the haze lies, take their gold from the same sky: with your back to the sun they are no more golden (red over blue) than without the evening
 *   THERE   and there is an evening: close round a sun 5 degrees up under usual and deep air the sky is lighter by 30 of 255 than the old one
 * Plants (--plants, or DOME_PLANT=number): each red at its own claim.
 */
const { spawn } = require('node:child_process');
const { domeOf } = require('./SECOND-SUNS/dome.cjs'), { NOW } = require('./SECOND-SUNS/dome-laws.cjs');
const PLANTS = [
  ['a layer of it over all of the sky, as it was', 'DOME', [[NOW, 'const lit = g.lit;']]],
  ['twice as much of it', 'DOME', [['lift: grown(0, 0.04 + 0.26 * soft, 0.05 * soft), wide: grown(0,', 'lift: 2 * grown(0, 0.04 + 0.26 * soft, 0.05 * soft), wide: 2 * grown(0,'], ['const FORWARD = 0.55;', 'const FORWARD = 0.3;']]],
  ['thrown back as much as forward', 'THROWN', [[NOW, 'const lit = g.lit * thrown(Math.abs(c));']]],
  ['some of it left behind you', 'THROWN', [[NOW, 'const lit = g.lit * Math.max(0.25, thrown(c));']]],
  ['the haze over the land golden whichever way you look', 'LAND', [[/* the far haze asks the sky toward each way */ 'export function glowAt(n: number, x: number, y: number, z: number): number {', 'export function glowAt(n: number, x: number, y: number, z: number): number {\n  if (n >= 0) return 0.5 * GLOWS[n].low;']]],
  ['no evening at all', 'THERE', [[NOW, 'const lit = 0 * g.lit * thrown(c);'], ['litMid: f.within *', 'litMid: 0 * f.within *']]],
];
if (process.argv.includes('--plants')) {
  let [next, bad] = [0, 0];
  const one = (n) => new Promise((done) => { const c = spawn(process.execPath, [__filename], { env: { ...process.env, DOME_PLANT: String(n + 1) } }); let out = ''; c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d)); c.on('close', () => { const [what, want] = PLANTS[n], red = out.split('\n').find((l) => l.startsWith(`FAIL ${want}`)); console.log(`${red ? 'seen red' : 'NOT SEEN'}: ${n + 1} ${what} (${red ?? out.slice(-300)})`); if (!red) bad += 1; done(); }); });
  Promise.all(Array.from({ length: 3 }, async () => { while (next < PLANTS.length) await one(next++); })).then(() => process.exit(bad === 0 ? 0 : 1));
} else {
  const plant = Number(process.env.DOME_PLANT ?? 0), edits = plant > 0 ? PLANTS[plant - 1][2] : []; let red = 0;
  const claim = (name, ok, said) => { const line = `${ok ? 'ok  ' : 'FAIL'} ${name.padEnd(7)}${said}`; if (!ok) { red += 1; console.error(`AssertionError: ${name}: ${said}`); } console.log(line); };
  for (const depth of plant > 0 ? [0.7] : [0.4, 0.55, 0.7, 0.85, 1]) {
    const { ups, seen, BANDS } = domeOf(depth, edits);
    const rise = (on, key) => { let [least, most, at] = [Infinity, 0, ups[0]]; for (const up of ups) { const v = seen[`${on}/${up}`][key]; if (v - least > most) [most, at] = [v - least, up]; least = Math.min(least, v); } return { most, at }; };
    const [eye, light, old] = [rise(true, 'all'), rise(true, 'light'), rise(false, 'light')];
    claim('DOME', eye.most <= 0.5 && light.most <= old.most + 1, `air ${depth}: the whole dome grows lighter by ${eye.most.toFixed(1)} of 255 at most, the sun at ${eye.at} degrees (0.5); added up as light by ${light.most.toFixed(1)} thousandths of white, at ${light.at} (the old sky's own ${old.most.toFixed(1)}, and 1)`);
    // (The gold by itself: the blue overhead, a law of its own (check-terrain-overhead), left out of both.)
    const { seen: gilt } = domeOf(depth, edits, false);
    let [worse, behind] = [[0, 0, 0], [0, 0]];
    for (const up of ups) { const gold = gilt[`true/${up}`].bands.map((v, b) => v - gilt[`false/${up}`].bands[b]); for (let b = 1; b < gold.length; b += 1) if (gold[b] - gold[b - 1] > worse[0]) worse = [gold[b] - gold[b - 1], up, b]; if (Math.abs(gold[gold.length - 1]) > behind[0]) behind = [Math.abs(gold[gold.length - 1]), up]; }
    claim('THROWN', worse[0] <= 1 && behind[0] <= 1, `air ${depth}: nowhere more gold farther from the sun than nearer (${worse[0].toFixed(1)} of 255 at most, the sun at ${worse[1]} degrees, ${BANDS[worse[2]].join(' to ')} from it; 1); behind you ${behind[0].toFixed(1)} of it at most, at ${behind[1]} (1)`);
    const most = ups.map((up) => [seen[`true/${up}`].land.back - seen[`false/${up}`].land.back, up]).sort((a, b) => b[0] - a[0])[0], toward = Math.max(...ups.map((up) => seen[`true/${up}`].land.toward - seen[`false/${up}`].land.toward));
    claim('LAND', most[0] <= 1 && seen['true/5'].land.cells > 300, `air ${depth}: behind you the far land and sea are ${most[0].toFixed(2)} of 255 more golden for the evening at most, the sun at ${most[1]} degrees (1); toward the sun ${toward.toFixed(1)}; ${seen['true/5'].land.cells} cells of it`);
    const near = gilt['true/5'].bands[0] - gilt['false/5'].bands[0];
    if (depth >= 0.7) claim('THERE', near > 30, `air ${depth}: close round the sun, 5 degrees up, ${near.toFixed(0)} of 255 lighter than the old sky (30)`);
  }
  process.exit(red === 0 ? 0 : 1);
}
