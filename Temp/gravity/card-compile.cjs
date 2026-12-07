// Compiles cyclical/card-forces.ts (and what it imports) to browser modules, for check-card-forces.cjs and bench-card-forces.cjs.
// CARDFORCES_SRC names another card-forces.ts (a planted copy): the .ts files of app/lib/backdrops are copied into
// Temp/gravity/plant-src (inside the repo, so three still resolves from node_modules), the plant laid over card-forces.ts,
// and that tree compiled instead. The real files are never touched.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..', '..');
const REAL = path.join(ROOT, 'app', 'lib', 'backdrops');

function copyTs(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (entry.isDirectory()) copyTs(path.join(from, entry.name), path.join(to, entry.name));
    else if (entry.name.endsWith('.ts')) fs.copyFileSync(path.join(from, entry.name), path.join(to, entry.name));
  }
}

/** Returns the folder holding the compiled `cyclical/card-forces.js`; exits the process with tsc's output when the compile fails. */
function compile() {
  const plant = process.env.CARDFORCES_SRC;
  const src = plant ? path.join(__dirname, 'plant-src', 'backdrops') : REAL;
  const out = path.join(__dirname, plant ? 'card-plant-out' : 'card-out');
  if (plant) {
    fs.rmSync(path.join(__dirname, 'plant-src'), { recursive: true, force: true });
    copyTs(REAL, src);
    fs.copyFileSync(plant, path.join(src, 'cyclical', 'card-forces.ts'));
  }
  const c = spawnSync(process.execPath, [path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), path.join(src, 'cyclical', 'card-forces.ts'), '--outDir', out, '--rootDir', src, '--module', 'es2020', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--strictNullChecks'], { encoding: 'utf8' });
  if (c.status !== 0) {
    console.error(c.stdout, c.stderr);
    process.exit(1);
  }
  return out;
}

module.exports = { compile, ROOT };
