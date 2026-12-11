// What 900 and 3,000 handed dots cost a picture: A (none) against B (dots) alternating in one process, at raised priority.
// Run it ALONE on SERVER: node Temp/OMEGA-CROWD/time-dots.cjs  (heavy-step --alone). It stops itself after 10 minutes.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 10 * 60_000).unref();
const ROOT = path.join(__dirname, '..', '..');
const OUT = fs.mkdtempSync(path.join(os.tmpdir(), 'dots-time-'));
const B = 'app/lib/backdrops';
spawnSync(process.execPath, [path.join(ROOT, 'node_modules/typescript/bin/tsc'), ...['sim', 'def', 'universe', 'powers'].map((n) => `${B}/starfieldplus/${n}.ts`), `${B}/engine.ts`, `${B}/knobs.ts`, '--outDir', OUT, '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { cwd: ROOT, encoding: 'utf8' });
try {
  os.setPriority(0, os.constants.priority.PRIORITY_HIGH);
  console.log('priority', os.getPriority(0));
} catch (error) {
  console.log('could not raise the priority:', error.message);
}
for (let run = 1; run <= 3; run += 1) {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'Temp/check-starfieldplus-dots.cjs'), OUT], { encoding: 'utf8' });
  console.log(`run ${run}: exit ${r.status}\n${r.stdout.split('\n').filter((l) => /dots:|passed/.test(l)).join('\n')}${r.stderr.slice(0, 400)}`);
}
