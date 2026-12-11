// The terrain check's planted faults on code compiled here and now: node Temp/terrain/plants.cjs [--plants=1-31]
const { spawnSync } = require('node:child_process');
const run = (args) => spawnSync(process.execPath, args, { stdio: 'inherit' }).status;
const P = 'app/lib/backdrops/starfieldplus/';
run(['node_modules/typescript/bin/tsc', P + 'terrain/index.ts', P + 'bodies.ts', P + 'universe.ts', 'app/lib/ui/themes.ts', '--outDir', 'Temp/starfield-terrain-out', '--rootDir', 'app/lib', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop']);
process.exitCode = run(['Temp/check-starfield-terrain.cjs', '--mutants', ...process.argv.slice(2)]);
