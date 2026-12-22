/*
 * FOUR WAYS OF SEEING, the frame time of a layer: the same code, the same frames of the same places, with no layer (MIX, as OMEGA came) and with one,
 * in turns on one machine. The size is Luke's screen: DOT SIZE 4 (600 x 322 cells) and 6 (400 x 215), DETAIL HIGH.
 *   node Temp/SEEING/time.cjs [layer, natural] [rounds, 3] [cell, 4]      --control: no layer against no layer
 * Red past 5% AND 0.3 ms over the picture without it.
 */
const path = require('node:path');
const { spawnSync } = require('node:child_process');
if (process.argv[2] === '--one') {
  const [, , , layer, scene, cell] = process.argv;
  process.env.SEEING_CELL = cell;
  const P = require('./pictures.cjs');
  const O = P.L.of('cyclical/dive.ts');
  P.SEEING.layer = 'off';
  const p = P.SCENES[scene]();
  const v = layer === 'off' ? { ...p.v, colours: 'mix' } : { ...p.v, colours: 'true', layer };
  const frame = () => { P.L.tick(16); O.omegaEngine.step(p.st, v, p.env); O.omegaEngine.render(p.st, v, p.px, P.palette, p.env); };
  for (let k = 0; k < 60; k += 1) frame();
  const took = [];
  for (let k = 0; k < 240; k += 1) { const t = process.hrtime.bigint(); frame(); took.push(Number(process.hrtime.bigint() - t) / 1e6); }
  took.sort((a, b) => a - b);
  process.stdout.write('\nTOOK ' + JSON.stringify([took[120], took[228]]));
  process.exit(0);
}
const control = process.argv.includes('--control');
const [layer = 'natural', rounds = '3', cell = '4'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const middle = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
let bad = 0;
for (const scene of ['web', 'galaxy', 'nebula', 'star']) {
  const got = { off: [], on: [] };
  for (let r = 0; r < Number(rounds); r += 1) for (const side of r % 2 ? ['on', 'off'] : ['off', 'on']) {
    const run = spawnSync(process.execPath, [__filename, '--one', side === 'off' || control ? 'off' : layer, scene, cell], { encoding: 'utf8', cwd: path.join(__dirname, '..', '..') });
    const line = run.stdout.split('\n').find((l) => l.startsWith('TOOK '));
    if (line === undefined) { console.log(run.stdout.slice(-300), run.stderr.slice(-600)); process.exit(1); }
    got[side].push(JSON.parse(line.slice(5)));
  }
  const [a, b] = [middle(got.off.map((t) => t[0])), middle(got.on.map((t) => t[0]))];
  const [a95, b95] = [middle(got.off.map((t) => t[1])), middle(got.on.map((t) => t[1]))];
  const red = b > a * 1.05 && b - a > 0.3;
  if (red) bad += 1;
  console.log(`${red ? 'RED ' : 'ok  '} ${control ? 'control' : layer} ${scene.padEnd(7)} DOT SIZE ${cell}: median ${a.toFixed(2)} -> ${b.toFixed(2)} ms (${(100 * (b / a - 1)).toFixed(1)}%), 95th ${a95.toFixed(2)} -> ${b95.toFixed(2)}`);
}
process.exit(bad === 0 ? 0 : 1);
