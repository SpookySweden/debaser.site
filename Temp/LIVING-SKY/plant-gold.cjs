/**
 * The planted fault for check-starfieldplus-portrait's "its gold comes up with the wave": the heart's gold at once (`risen: 1`).
 * The check must FAIL. Its own file, so it runs on a worker too (settings in the environment are not carried there).
 * Run: node Temp/LIVING-SKY/plant-gold.cjs
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..');
const source = fs.readFileSync(path.join(ROOT, 'app', 'lib', 'backdrops', 'starfieldplus', 'sim.ts'), 'utf8');
const [from, to] = ['risen: portrait === null ? 1 : wave', 'risen: 1'];
if (source.split(from).length !== 2) throw new Error('the plant does not fit sim.ts');
const copy = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'gold-')), 'sim.ts');
fs.writeFileSync(copy, source.replace(from, to));
const run = spawnSync(process.execPath, [path.join(ROOT, 'Temp', 'check-starfieldplus-portrait.cjs')], { env: { ...process.env, SIM_SRC: copy }, encoding: 'utf8' });
const why = String(run.stderr).split('\n').find((line) => line.includes('its gold comes up with the wave'));
console.log(why ? `caught: its gold at once — ${why.trim().slice(0, 140)}` : `MISSED: its gold at once (exit ${run.status}) ${String(run.stderr).slice(0, 300)}`);
process.exit(why ? 0 : 1);
