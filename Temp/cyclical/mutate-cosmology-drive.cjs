// C3's lag, shown red (2026-12-13): scripts/drive-omega-cosmology.cjs measures, at the collapse, how far the frame on the
// screen stands from the moment the corner readout shows. Each plant breaks the page's own source for one drive (the mock dev
// server builds from it), and the drive must fail on the claim named; with nothing broken it must pass. The source is put back
// after each, whatever happens. About four minutes a plant.
//   node Temp/cyclical/mutate-cosmology-drive.cjs
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..');
const SIM = path.join(ROOT, 'app', 'lib', 'backdrops', 'cyclical', 'sim.ts');
const PLANTS = [
  { name: 'nothing broken' },
  // The sky's thread drawing each frame two seconds behind the moment the readout shows: the lag as it looked on 12-12.
  {
    name: 'the frame two seconds behind the readout',
    file: SIM,
    from: 'return simNow(state?.root.sandbox.clock ?? CALM.clock, CYCLICAL_CLOCK.now());',
    to: 'return simNow(state?.root.sandbox.clock ?? CALM.clock, CYCLICAL_CLOCK.now()) - 2000;',
    fails: 'the frame on the screen is the readout',
  },
];

let wrong = 0;
for (const plant of PLANTS) {
  const had = plant.file ? fs.readFileSync(plant.file, 'utf8') : null;
  try {
    if (plant.file) {
      if (!had.includes(plant.from)) throw new Error(`nothing to break for '${plant.name}'`);
      fs.writeFileSync(plant.file, had.replace(plant.from, plant.to));
    }
    const run = spawnSync(process.execPath, [path.join(ROOT, 'Temp', 'run-mock-drive.cjs'), 'scripts/drive-omega-cosmology.cjs'], { cwd: ROOT, encoding: 'utf8', timeout: 15 * 60_000 });
    const said = `${run.stdout ?? ''}\n${run.stderr ?? ''}`;
    const failedOn = (said.match(/drive-omega-cosmology: FAILED: ([^\n]*)/) ?? [])[1] ?? null;
    const ok = plant.fails ? run.status !== 0 && failedOn !== null && failedOn.includes(plant.fails) : run.status === 0;
    if (!ok) wrong += 1;
    console.log(`${ok ? 'ok  ' : 'WRONG'} ${plant.name}: ${failedOn ?? (run.status === 0 ? 'passed' : `exit ${run.status}`)}`);
  } catch (error) {
    wrong += 1;
    console.log(`WRONG ${plant.name}: ${error.message}`);
  } finally {
    if (plant.file) fs.writeFileSync(plant.file, had);
  }
}
console.log(`mutate-cosmology-drive: ${PLANTS.length - wrong} of ${PLANTS.length} as they should be`);
process.exitCode = wrong === 0 ? 0 : 1;
