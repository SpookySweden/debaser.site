/* AN EVENING OF TWO SUNS TO FILM: the best places on a world for it, and nine pictures of each evening, from its afternoon to its night (visitors' ground).
     node Temp/SECOND-SUNS/scout.cjs <dot> <sys> <world> <degrees apart, 0: whenever they go down side by side> <out.png> [places, 3]      (after stage.cjs's build; SHARE: the hour of the cycle, 0 to 1; WIDE: at least so many degrees apart along the horizon) */
'use strict';
const { execFileSync } = require('node:child_process'), path = require('node:path'), sharp = require('sharp');
const [dot, sys, world, apart, out, places = '3'] = process.argv.slice(2), G = path.join(__dirname, 'ground.cjs');
const run = (...a) => execFileSync(process.execPath, [G, '--dot', dot, '--sys', sys, '--world', world, ...(Number(apart) > 0 ? ['--apart', apart] : []), '--live', '1', '--share', process.env.SHARE ?? '0.3', '--wide', process.env.WIDE ?? '0', '--days', process.env.DAYS ?? '60', ...a], { encoding: 'utf8', maxBuffer: 1e8 });
(async () => {
  const said = run(Number(apart) > 0 ? '--find' : '--beside', places); console.log(said);
  const day = Number(/a day is ([\d.]+)/.exec(said)[1]), best = said.split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l)), tiles = [], [W, H, GAP] = [260, 140, 4];
  for (const [n, b] of best.entries()) {
    const [a, z] = [Math.min(b.first, b.second) - 0.13 * day, Math.max(b.first, b.second) + 0.06 * day], t = Array.from({ length: 10 }, (_, k) => (a + ((z - a) * k) / 9).toFixed(3));
    run('--spot', `${b.n},${b.way}`, '--user', '0.14', '--t', t.join(','), '--w', String(W), '--h', String(H), '--cell', '1', '--name', `s${n}`);
    for (let k = 0; k < 10; k += 1) tiles.push({ input: path.join(__dirname, '..', 'second-suns-shots', `s${n}-${k}.png`), left: (k % 5) * (W + GAP), top: (n * 2 + Math.floor(k / 5)) * (H + GAP) });
    console.log(`PLACE ${n}: --spot ${b.n},${b.way} --t ${t[0]} to ${t[9]}`);
  }
  if (best.length === 0) return console.log('NO PLACE there with both going down in one view');
  await sharp({ create: { width: 5 * (W + GAP) - GAP, height: best.length * 2 * (H + GAP) - GAP, channels: 3, background: '#0a0a0c' } }).composite(tiles).png().toFile(out);
})();
