// Which commit's nebulae.ts turns Temp/check-starfieldplus-nebulae.cjs red: runs it with NEBULAE_SRC from each, first failing line.
// Run: node Temp/LIVING-SKY/bisect-nebulae.cjs
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync, execFileSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bisect-nebulae-'));
for (const commit of ['70fb7769', '5d9ed77d', '113f9029']) {
  const file = path.join(dir, `${commit}-nebulae.ts`);
  fs.writeFileSync(file, execFileSync('git', ['show', `${commit}:app/lib/backdrops/starfieldplus/nebulae.ts`], { cwd: ROOT, encoding: 'utf8' }));
  const sim = path.join(dir, `${commit}-sim.ts`);
  fs.writeFileSync(sim, execFileSync('git', ['show', `${commit}:app/lib/backdrops/starfieldplus/sim.ts`], { cwd: ROOT, encoding: 'utf8' }));
  const out = spawnSync(process.execPath, [path.join(ROOT, 'Temp', 'check-starfieldplus-nebulae.cjs')], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, NEBULAE_SRC: file, SIM_SRC: sim } });
  const why = ((out.stdout || '') + (out.stderr || '')).split('\n').find((l) => /AssertionError|Error:/.test(l)) || '';
  console.log(`${commit}: ${out.status === 0 ? 'ok' : 'RED ' + why.slice(0, 200)}`);
}
fs.rmSync(dir, { recursive: true, force: true });
