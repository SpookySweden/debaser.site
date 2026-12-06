// The live bake check (GRAVITY push 4): the bytes downloaded to Temp/gravity/live-bake.bin against the X-Bake-Sum the route
// sent and against the same key baked here from a fresh compile of bakers.ts. node Temp/gravity/live-bake-sum.cjs <sum>
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..');
const OUT = path.join(__dirname, 'live-bake-out');
const c = spawnSync(process.execPath, [path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), path.join(ROOT, 'app', 'lib', 'backdrops', 'shared', 'bakers.ts'), '--outDir', OUT, '--module', 'commonjs', '--target', 'es2020', '--skipLibCheck'], { encoding: 'utf8' });
if (c.status !== 0) {
  console.error(c.stdout, c.stderr);
  process.exit(1);
}
const B = require(path.join(OUT, 'bakers.js'));
const live = new Uint8Array(fs.readFileSync(path.join(__dirname, 'live-bake.bin')));
const here = B.bakeHere('standin', 'v1-5.64');
const same = live.length === here.length && Buffer.compare(Buffer.from(live), Buffer.from(here)) === 0;
console.log(`live ${live.length} bytes, sum ${B.sumOf(live)}; header said ${process.argv[2]}; baked here ${here.length} bytes, sum ${B.sumOf(here)}; ${same ? 'the very same bytes' : 'DIFFERENT'}`);
process.exit(same && B.sumOf(live) === process.argv[2] ? 0 : 1);
