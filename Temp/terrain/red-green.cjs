/*
 * TERRAIN T1 red-green proof (R1206-09): compiles the terrain's copy, then runs its check green and with every planted
 * fault (each must go red on its own claim). One heavy step:
 *   node <heavy-step.cjs> TERRAIN -- node Temp/terrain/red-green.cjs
 */
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.join(__dirname, '..', '..');
const run = (args) => execFileSync(process.execPath, args, { cwd: root, stdio: 'inherit' });
run([path.join(root, 'node_modules', 'typescript', 'bin', 'tsc'),
  'app/lib/backdrops/starfieldplus/terrain/index.ts', 'app/lib/backdrops/starfieldplus/bodies.ts', 'app/lib/backdrops/starfieldplus/universe.ts', 'app/lib/ui/themes.ts',
  '--outDir', 'Temp/starfield-terrain-out', '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop']);
run([path.join(root, 'Temp', 'check-starfield-terrain.cjs'), '--mutants', ...process.argv.slice(2)]);
