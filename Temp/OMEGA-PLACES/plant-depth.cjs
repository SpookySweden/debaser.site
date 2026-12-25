/**
 * One call: Temp/check-cyclical-depth.cjs green on the real source, then red on each planted bug (a copy of backdrops/ with one
 * wrong line). Run: node Temp/OMEGA-PLACES/plant-depth.cjs
 */
const cp = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');
const TSC = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
const SIM = 'cyclical/sim.ts';
const PLANTS = [
  ['past so many cells no galaxy shaped', SIM, '    if (c.colour[j] === 0) continue;\n    // (The one its own sky', '    if (c.colour[j] === 0 || drawn > 2000) continue;\n    // (The one its own sky'],
  ['the web clipped again (no slab fix)', SIM, 'const e = smooth((view.z - SLAB.from) / (SLAB.full - SLAB.from));', 'const e = 0;'],
  ['galaxies not boosted at 16', SIM, 'boost: 0.7', 'boost: 0'],
  ['spirals not longer at 48', SIM, 'longer: 0.5', 'longer: 0'],
  ['no darker web round a galaxy', SIM, 'dim: 0.65', 'dim: 1'],
  ['core not brightened, no fallback', SIM, ['core: 0.8', '? core : CORE;'], ['core: 0', '? core : core;']],
  ['disc not capped on the screen', SIM, 'if (raw <= top) return raw;', 'return raw;'],
  ['disc cap at the whole height', SIM, 'DISC = { from: 0.25, most: 0.36, soft: 0.2 }', 'DISC = { from: 0.25, most: 0.9, soft: 0.2 }'],
  ['RIM not wired', SIM, 'bend: bendRim, budget: 1.5', 'bend: null, budget: 1.5'],
  ['no warm ring on a great disc', SIM, 'const warm = r > BIGGEST_DISC && state.palette !== null ? dye(state.palette, RIM_DYE) : 0;', 'const warm = 0;'],
  ['zoom stops at 16', SIM, 'ZOOM = { most: 48,', 'ZOOM = { most: 16,'],
  ['kind ignored in size', SIM, 'size: [0.6, 1, 1.5]', 'size: [1, 1, 1]'],
  ['tones ranked in the window only (voids grey)', SIM, 'view: 0.25, black: 0.5', 'view: 1, black: 0.5'],
  ['no background below a rank (voids lit)', SIM, 'black: 0.5, rise: 7, floor: 0.2', 'black: -0.5, rise: 7, floor: 0.2'],
  ['the top tone a flat slab', SIM, 'rise: 7,', 'rise: 30,'],
  ['a giant a filled lamp', SIM, 'SMUDGE.swarm.density * fade * fade * Math.sqrt(fade)', '1.5'],
  ['a giant with its old dark ring', SIM, 'else if (k * k > BAYER[row + (x & 3)]) pixels[y * w + x] = shade(p, 1 - (1 - SMUDGE.dim) * SMUDGE.swarm.dim);', 'else pixels[y * w + x] = shade(p, 1 - (1 - SMUDGE.dim) * k);'],
  ['a giant with a flat lit middle', SIM, 'grainOf(gy, gx, trait + 7) < 1 - q / SMUDGE.swarm.core ? middle : edge', 'q < 0.4 ? middle : edge'],
  ['every galaxy one size', SIM, 'sizes: [0.65, 1.35]', 'sizes: [1, 1]'],
];

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const a = path.join(from, entry.name);
    const b = path.join(to, entry.name);
    if (entry.isDirectory()) copyDir(a, b);
    else if (entry.name.endsWith('.ts')) fs.copyFileSync(a, b);
  }
}

function build(name, edit) {
  const base = path.join(ROOT, 'Temp', 'omega-depth-plant', name);
  fs.rmSync(base, { recursive: true, force: true });
  const src = path.join(base, 'src');
  copyDir(path.join(ROOT, 'app', 'lib', 'backdrops'), src);
  if (edit) {
    const file = path.join(src, edit.file);
    let text = fs.readFileSync(file, 'utf8');
    const froms = [].concat(edit.from);
    const tos = [].concat(edit.to);
    froms.forEach((from, n) => {
      if (!text.includes(from)) throw new Error(`plant "${name}": the line to change is not in ${edit.file}: ${from}`);
      text = text.replace(from, tos[n]);
    });
    fs.writeFileSync(file, text);
  }
  const out = path.join(base, 'out');
  const r = cp.spawnSync(process.execPath, [TSC, path.join(src, 'cyclical', 'sim.ts'), path.join(src, 'cyclical', 'places.ts'), '--outDir', out, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`plant "${name}" does not compile:\n${r.stdout}${r.stderr}`);
  return out;
}

function run(out) {
  const r = cp.spawnSync(process.execPath, [path.join(ROOT, 'Temp', 'check-cyclical-depth.cjs')], { encoding: 'utf8', timeout: 150_000, env: { ...process.env, DEPTH_OUT: out } });
  return { status: r.status === null ? 99 : r.status, text: `${r.stdout}${r.stderr}${r.status === null ? 'AssertionError [X]: TIMED OUT after 150 s' : ''}` };
}

let bad = 0;
const green = run(build('green', null));
console.log(`GREEN run on the real source: ${green.status === 0 ? 'passes' : 'FAILS'}`);
if (green.status !== 0) {
  console.log(green.text.slice(-3000));
  process.exit(1);
}
for (const [name, file, from, to] of PLANTS) {
  const out = build(name.replace(/[^a-z0-9]+/gi, '-').slice(0, 40), { file, from, to });
  const r = run(out);
  const why = (r.text.match(/AssertionError[^\n]*: ([^\n]*)/) || [])[1] || '';
  console.log(`${r.status !== 0 ? 'red  ' : 'STAYS GREEN'} ${name}${why ? `  <- ${why.slice(0, 90)}` : ''}`);
  if (r.status === 0) bad += 1;
}
console.log(bad === 0 ? `all ${PLANTS.length} plants go red` : `${bad} plant(s) stay green`);
process.exit(bad === 0 ? 0 : 1);
