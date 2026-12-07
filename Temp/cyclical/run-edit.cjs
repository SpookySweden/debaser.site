// One call for the INSPECT/EDIT proof (heavy-step wants one command): compiles the two files the way the check's header says,
// then runs Temp/check-cyclical-edit.cjs, then (with `mutate`) Temp/cyclical/mutate-edit.cjs.
// node Temp/cyclical/run-edit.cjs [mutate]
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 30 * 60_000).unref();
const ROOT = path.join(__dirname, '..', '..');
const step = (args) => {
  const r = spawnSync(process.execPath, args, { cwd: ROOT, stdio: 'inherit' });
  if (r.status !== 0) process.exit(r.status ?? 1);
};
step([
  require.resolve('typescript/bin/tsc'),
  'app/lib/backdrops/cyclical/edit-model.ts',
  'app/components/backdrops/InspectCard.tsx',
  '--rootDir', 'app', '--outDir', 'Temp/omega-edit-out', '--module', 'commonjs', '--target', 'es2020',
  '--moduleResolution', 'node', '--jsx', 'react-jsx', '--skipLibCheck', '--esModuleInterop',
]);
step(['Temp/check-cyclical-edit.cjs']);
if (process.argv[2] === 'mutate') step(['Temp/cyclical/mutate-edit.cjs']);
