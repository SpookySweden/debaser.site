/**
 * One call: the check green on the real source, then red on each planted bug (a copy of the source with one wrong line).
 * Run: node Temp/OMEGA-PLACES/plant.cjs
 */
const cp = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..');
const TSC = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
const FILES = ['cyclical/places.ts', 'cyclical/rails.ts', 'cyclical/cycle.ts', 'cyclical/fft.ts', 'starfieldplus/universe.ts'];
const PLANTS = [
  ['place read from the dot, not its patch', 'cyclical/places.ts', "return { index, place: PLACE_IDS[places.place[index]], kind: KIND_IDS[places.kind[index]]", "const own = foldsAt(places.cycle, qx, qy); return { index, place: PLACE_IDS[own.d2 <= KNOT_GROWTH ? 2 : own.d1 <= THREAD_GROWTH ? 1 : 0], kind: KIND_IDS[places.kind[index]]", (s) => s.replace('seatPatch: Int32Array;\n};', 'seatPatch: Int32Array;\n  cycle: Cycle;\n};').replace('seatPatch: new Int32Array(cycle.holes.length),\n  };', 'seatPatch: new Int32Array(cycle.holes.length),\n    cycle,\n  };')],
  ['THREAD_GROWTH 1 (the plain rule: too many threads)', 'cyclical/places.ts', 'THREAD_GROWTH = 0.58', 'THREAD_GROWTH = 1'],
  ['KNOT_GROWTH 0.5 (too few knots)', 'cyclical/places.ts', 'KNOT_GROWTH = 1;', 'KNOT_GROWTH = 0.5;'],
  ['a seat not made a giant', 'cyclical/places.ts', '    out.kind[found] = 2;\n', ''],
  ['a seat may be home or another seat', 'cyclical/places.ts', 'if (out.home[i] || out.seat[i] >= 0) continue;', 'if (false) continue;'],
  ['home not a spiral', 'cyclical/places.ts', 'out.kind[i] = out.home[i] ? 1 : place;', 'out.kind[i] = place;'],
  ['heart mass exponent 4', 'cyclical/places.ts', 'Math.pow(r / 10, 4.3)', 'Math.pow(r / 10, 4)'],
  ['a dwarf with a heart', 'cyclical/places.ts', "if (kind === 'dwarf') return null;", "if (kind === 'dwarf') return { r: 6, suns: 1e6 };"],
  ['seat words in millions', 'cyclical/places.ts', 'export const SUNS_PER_MASS = 1_000_000_000;', 'export const SUNS_PER_MASS = 1_000_000;'],
  ['kind from the wrong place (thread giant)', 'cyclical/places.ts', "thread: 'spiral', knot: 'giant'", "thread: 'giant', knot: 'spiral'"],
  ['foldsAt reading d1 as d2 (rails disagree)', 'cyclical/rails.ts', 'd2: l2 < 0 ? -1 / l2 : Infinity };', 'd2: l1 < 0 ? -1 / l1 : Infinity };'],
];

function build(name, edit) {
  const base = path.join(ROOT, 'Temp', 'omega-places-plant', name);
  fs.rmSync(base, { recursive: true, force: true });
  for (const f of FILES) {
    const to = path.join(base, 'src', 'backdrops', f);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    let text = fs.readFileSync(path.join(ROOT, 'app', 'lib', 'backdrops', f), 'utf8');
    if (edit && edit.file === f) {
      if (!text.includes(edit.from)) throw new Error(`plant "${name}": the line to change is not in ${f}`);
      text = text.replace(edit.from, edit.to);
      if (edit.more) text = edit.more(text);
    }
    fs.writeFileSync(to, text);
  }
  const out = path.join(base, 'out');
  const r = cp.spawnSync(process.execPath, [TSC, path.join(base, 'src', 'backdrops', 'cyclical', 'places.ts'), '--outDir', out, '--rootDir', path.join(base, 'src'), '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop', '--strict'], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`plant "${name}" does not compile:\n${r.stdout}${r.stderr}`);
  return out;
}

function run(out) {
  const r = cp.spawnSync(process.execPath, [path.join(ROOT, 'Temp', 'check-cyclical-places.cjs')], { encoding: 'utf8', env: { ...process.env, PLACES_OUT: out } });
  return { status: r.status, text: `${r.stdout}${r.stderr}` };
}

let bad = 0;
const green = run(build('green', null));
console.log(`GREEN run on the real source: ${green.status === 0 ? 'passes' : 'FAILS'}`);
if (green.status !== 0) {
  console.log(green.text.slice(-3000));
  process.exit(1);
}
for (const [name, file, from, to, more] of PLANTS) {
  const out = build(name.replace(/[^a-z0-9]+/gi, '-').slice(0, 40), { file, from, to, more });
  const r = run(out);
  const line = (r.text.split('\n').find((l) => /AssertionError|Error:/.test(l)) || '').slice(0, 140);
  if (r.status === 0) {
    bad += 1;
    console.log(`PLANT NOT CAUGHT: ${name}`);
  } else console.log(`red as planted: ${name}  [${line}]`);
}
console.log(bad === 0 ? `\nall ${PLANTS.length} plants red` : `\n${bad} plants were NOT caught`);
process.exit(bad === 0 ? 0 : 1);
