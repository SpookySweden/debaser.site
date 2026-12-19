/*
 * GAS GIANTS, red first: check-omega-gas-giants on the engine as it was before (`--old <sim.ts>`), then on copies of giants.ts and
 * sim.ts each with one bug planted. Each must be red. A few at a time.
 *   node Temp/gasgiants/mutate.cjs [--only a,b]
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
setTimeout(() => process.exit(3), 14 * 60_000).unref();
const ROOT = path.join(__dirname, '..', '..');
const SKY = path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus');
const OUT = path.join(__dirname, 'plants');
const BEFORE = 'f3dbc642';
const CASES = {
  // The code as it is: this one green, or the reds below say nothing.
  clean: null,
  // The engine as it was: a giant rolled down to shows none of this.
  before: 'old',
  notops: ['sim', 'const drawDeck = (part: number) => low !== null &&', 'const drawDeck = (part: number) => low === null &&'],
  nobelts: ['giants', 'tone * 0.31 * whole', 'tone * 0 * whole'],
  frozen: ['giants', '* JET_SPEED * clock;', '* 0;'],
  glued: ['giants', 'const [x, y, z] = [m[n * 3], m[n * 3 + 1], m[n * 3 + 2]];', 'const [x, y, z] = [n === 0 ? 1 : 0, n === 1 ? -0.94 : n === 2 ? 0.34 : 0, n === 1 ? -0.34 : n === 2 ? -0.94 : 0];'],
  palestorm: ['giants', 'const inside = (0.1 + 0.16 * out', 'const inside = (0.9 + 0.16 * out'],
  nostorms: ['giants', 'const STORM_CHANCE = 0.6;', 'const STORM_CHANCE = 0;'],
  brightnight: ['giants', 'const NIGHT_KEEP = 0.16;', 'const NIGHT_KEEP = 0.8;'],
  onefamily: ['giants', 'const pattern = look.pattern % PATTERN_NAMES.length;', 'const pattern = 0;'],
  stillpattern: ['giants', 'const drift = look.clock * PATTERN_DRIFT;', 'const drift = 0;'],
  stillring: ['giants', '(RING_ORBIT * look.clock)', '0'],
  nogap: ['giants', 'const RING_GAP = [1.86, 1.93];', 'const RING_GAP = [9, 9];'],
  noring: ['sim', 'if (low !== null && ring >= 0 && groundPart > 0) ringNear(', 'if (false) ringNear('],
  noripple: ['sim', 'if (groundPart > 0) drawDeck(groundPart);', ''],
  race: ['giants', 'const DECK_SLOW = 0.01;', 'const DECK_SLOW = 1;'],
  noturn: ['giants', 'return least > 0.6 ? null : best;', 'return null;'],
  wasted: ['sim', '} else if (close && low !== null && groundPart === 1) drawDeck(1);', '} else if (false) drawDeck(1);'],
  unfrozen: ['sim', 'const deck = state.features.omega && mine', 'const deck = mine'],
};
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1].split(',') : Object.keys(CASES);
fs.mkdirSync(OUT, { recursive: true });
const read = (file) => fs.readFileSync(path.join(SKY, `${file}.ts`), 'utf8').replace(/\r\n/g, '\n');
const jobs = only.map((name) => {
  const plant = CASES[name];
  if (plant === null) return { name, env: {} };
  const at = path.join(OUT, `${name}.ts`);
  if (plant === 'old') {
    fs.writeFileSync(at, execFileSync('git', ['show', `${BEFORE}:app/lib/backdrops/starfieldplus/sim.ts`], { cwd: ROOT, maxBuffer: 1 << 26 }));
    return { name, env: { SIM_SRC: at } };
  }
  const [file, find, put] = plant;
  const source = read(file);
  if (source.split(find).length !== 2) throw new Error(`${name}: found ${source.split(find).length - 1} times: ${find}`);
  fs.writeFileSync(at, source.replace(find, () => put));
  return { name, env: { [file === 'sim' ? 'SIM_SRC' : 'GIANTS_SRC']: at } };
});
let wrong = 0;
const run = (job) => new Promise((done) => {
  const child = spawn(process.execPath, [path.join(ROOT, 'Temp', 'check-omega-gas-giants.cjs')], { cwd: ROOT, env: { ...process.env, ...job.env } });
  let said = '';
  child.stdout.on('data', (d) => (said += d));
  child.stderr.on('data', (d) => (said += d));
  child.on('close', (code) => {
    const fails = said.split('\n').filter((line) => /^FAIL|Error/.test(line));
    const clean = job.name === 'clean';
    if ((code === 0) !== clean) wrong += 1;
    console.log(`${job.name} => ${code === 0 ? (clean ? 'green' : 'GREEN (not caught)') : `red (${fails.length})`}: ${(fails.slice(0, clean ? 9 : 2).join(' | ') || said.trim().split('\n').pop()).slice(0, clean ? 900 : 260)}`);
    done();
  });
});
(async () => {
  const lanes = Array.from({ length: 3 }, async () => {
    while (jobs.length > 0) await run(jobs.shift());
  });
  await Promise.all(lanes);
  fs.rmSync(OUT, { recursive: true, force: true });
  console.log(wrong === 0 ? 'the code green, every plant red' : `${wrong} WRONG`);
  process.exit(wrong === 0 ? 0 : 1);
})();
