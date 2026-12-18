/**
 * Planted bugs for `Temp/check-omega-heartveil.cjs`: each is put in a copy of one source (the real files are not touched), the check
 * is run on it, and it must go red every time. Run: node Temp/LIVING-SKY/mutate-heartveil.cjs
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..');
const BD = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'heartveil-'));

const PLANTS = [
  ['the streamers go the wrong way round', 'heartveil', 'way: 1, dt', 'way: -1, dt'],
  ['the streamers are never put down', 'heartveil', 'look.put(', 'void (0 as number) || ((..._: number[]) => undefined)('],
  ['veils in an unlit galaxy too', 'sim', 'state.features.omega === true && !starless ? drawHeartVeils', 'state.features.omega === true ? drawHeartVeils'],
  ['the still wisps are not hushed', 'nebulae', 'const light = hush ? wisp.light *', 'const light = false ? wisp.light *'],
  ['the hush cuts off in one step', 'nebulae', 'wisp.light * smooth(hush.to, hush.from, Math.hypot(wisp.x - hush.x, wisp.y - hush.y, wisp.z - hush.z))', 'wisp.light * Number(Math.hypot(wisp.x - hush.x, wisp.y - hush.y, wisp.z - hush.z) >= hush.to)'],
  ['shells round suns that are alive', 'deadshells', 'tau: (input.drawOf(k) / input.dwarfs) * DEAD_SPAN', 'tau: 0.02'],
  ['a new list every picture', 'deadshells', 'if (d.from !== clouds || d.shells !== shells) {', 'if (true) {'],
  ['the shells are worked out and not drawn', 'sim', 'drawClouds(pixels, w, h, camera, gassed,', 'drawClouds(pixels, w, h, camera, shown,'],
  ['no gas read along the star lines', 'starsky', 'sky.gas[c] = clamp01(', 'sky.gas[c] = 0 * clamp01('],
  ['the sim never asks for the gas twinkle', 'sim', 'const gasTwinkle = skyOn && !still ?', 'const gasTwinkle = skyOn && still && !still ?'],
  ['the gas twinkles held still', 'sim', 'const gasTwinkle = skyOn && !still ?', 'const gasTwinkle = skyOn ?'],
];

let missed = 0;
for (const [n, [what, file, from, to]] of PLANTS.entries()) {
  const source = fs.readFileSync(path.join(BD, `${file}.ts`), 'utf8');
  if (source.split(from).length < 2) { console.error(`NOT PLANTED: ${what}`); missed += 1; continue; }
  const at = path.join(tmp, `${n}-${file}.ts`);
  fs.writeFileSync(at, source.split(from).join(to));
  const run = spawnSync(process.execPath, [path.join(ROOT, 'Temp', 'check-omega-heartveil.cjs')], { env: { ...process.env, [`${file.toUpperCase()}_SRC`]: at }, encoding: 'utf8', timeout: 240000 });
  const red = run.status !== 0;
  console.log(`${red ? 'red ' : 'GREEN'} ${what}${red ? `: ${(run.stderr.split('\n').find((l) => l.startsWith('FAIL')) || run.stderr.split('\n')[0]).slice(0, 150)}` : ''}`);
  if (!red) missed += 1;
}
fs.rmSync(tmp, { recursive: true, force: true });
if (missed > 0) { console.error(`mutate-heartveil: ${missed} of ${PLANTS.length} not caught`); process.exit(1); }
console.log(`mutate-heartveil: all ${PLANTS.length} caught`);
