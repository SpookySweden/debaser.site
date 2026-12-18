// GALAXY MEANING M5a part 1 (2026-12-18): each plant breaks one thing in a copy of lanes.ts's own compile, and Temp/check-omega-lanes.cjs
// must fail on it; with nothing broken it must pass. The compile is made here first (the same tsc line as the check's header, into
// Temp/lanes-plant-base), so this runs on its own:
//   node Temp/cyclical/mutate-omega-lanes.cjs ["<name>|<name>"]      (only the plants whose name holds one of these)
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..');
const BASE = path.join(ROOT, 'Temp', 'lanes-plant-base');
const TO = path.join(__dirname, 'lanes-plant-out');
const CHECK = path.join(ROOT, 'Temp', 'check-omega-lanes.cjs');

const LN = 'starfieldplus/lanes.js';
const PLANTS = [
  { name: 'nothing broken' },
  { name: 'lines over bodies (the body and sun test off)', file: LN, from: /const blocked = body && \(isSun\(x, y\) \|\| input\.onBody\(x, y\)\);/, to: 'const blocked = false;' },
  { name: 'the fade off', file: LN, from: /const fading = [^;]*;/, to: 'const fading = false;' },
  { name: 'the budget removed', file: LN, from: [/if \(out\.count >= budget\)\s*return;/, /if \(total > budget\) \{/], to: ['', 'if (false) {'] },
  { name: 'a ring on a PLACE', file: LN, from: /\(tier !== [\w.]*TIER\.anchor && tier !== [\w.]*TIER\.hub\)/, to: '(tier > 2)' },
  { name: 'a lane to a gone sun', file: LN, from: / && !on\(input\.gone, k\)/, to: '' },
  { name: 'a trunk at a lane\'s spacing', file: LN, from: 'trunk: { every: 2', to: 'trunk: { every: 3' },
  { name: 'a line drawn to a sun that is not shown', file: LN, from: 'on(input.shown, k) && ', to: '' },
  { name: 'thinning that drops traces first', file: LN, from: 'keep[q] = out.demand[q] === 0 ? 0 :', to: 'keep[q] = out.demand[q] === 0 || q === 2 ? 0 :' },
  { name: 'the trunk rung read in units a cell', file: LN, from: /const easeTrunk = [^;]*;/, to: 'const easeTrunk = (0, exports.easeUnits)(u, 110);' },
  { name: 'no ease (full ink from a rung\'s first step)', file: LN, from: [/const easeSpan = [^;]*;/, /const easeUnits = [^;]*;/], to: ['const easeSpan = (span, from) => (span > from ? 1 : 0);', 'const easeUnits = (u, n) => (u < n ? 1 : 0);'] },
  { name: 'dots counted from the clip, not from the a end', file: LN, from: 'const s = i * every;', to: 'const s = (i - i0) * every;' },
  { name: 'a line to a sun behind the camera', file: LN, from: ' && on(input.front, k)', to: '' },
  { name: 'a sun past the chart\'s count planned', file: LN, from: 'k >= 0 && k < n && ', to: 'k >= 0 && ' },
  { name: 'a ring not dottedRing\'s rule', file: LN, from: 'Math.round(r * 3.1)', to: 'Math.round(r * 3)' },
];

const only = process.argv[2] ? process.argv[2].split('|') : null;
const wanted = PLANTS.filter((p) => only === null || only.some((o) => p.name.includes(o)));

fs.rmSync(BASE, { recursive: true, force: true });
const tsc = spawnSync(
  process.execPath,
  [path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc'), '--strictNullChecks', 'app/lib/backdrops/starfieldplus/lanes.ts', 'app/lib/backdrops/cyclical/structure.ts', 'app/lib/backdrops/cyclical/chart.ts', 'app/lib/backdrops/cyclical/skeleton.ts', '--outDir', BASE, '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--skipLibCheck', '--esModuleInterop'],
  { cwd: ROOT, encoding: 'utf8' },
);
if (!fs.existsSync(path.join(BASE, LN))) throw new Error(`mutate-omega-lanes: the compile failed: ${tsc.stdout}${tsc.stderr}`);

let right = 0;
for (const p of wanted) {
  fs.rmSync(TO, { recursive: true, force: true });
  fs.cpSync(BASE, TO, { recursive: true });
  if (p.from) {
    const file = path.join(TO, p.file);
    let text = fs.readFileSync(file, 'utf8');
    const froms = Array.isArray(p.from) ? p.from : [p.from];
    const tos = Array.isArray(p.to) ? p.to : [p.to];
    froms.forEach((f, i) => {
      const next = text.replace(f, () => tos[i]);
      if (next === text) throw new Error(`mutate-omega-lanes: nothing to break for "${p.name}" (${f})`);
      text = next;
    });
    fs.writeFileSync(file, text);
  }
  const r = spawnSync(process.execPath, [CHECK], { encoding: 'utf8', env: { ...process.env, LANES_OUT: TO } });
  const failed = r.status !== 0;
  const should = p.from !== undefined;
  const as = failed === should;
  if (as) right += 1;
  const said = `${r.stdout}\n${r.stderr}`.split('\n').find((l) => l.startsWith('  - ') || /Error/.test(l)) || (r.stdout.trim().split('\n').pop() || '');
  const n = (r.stdout.match(/^FAIL check-omega-lanes: (\d+) of/m) || [])[1];
  console.log(`${as ? 'ok  ' : 'BAD '} ${p.name}: ${should ? (failed ? `red${n ? ` (${n} claims)` : ''}: ${said.trim().slice(0, 150)}` : 'the check still passed') : failed ? `it failed: ${said.trim().slice(0, 160)}` : 'passed'}`);
}
fs.rmSync(TO, { recursive: true, force: true });
fs.rmSync(BASE, { recursive: true, force: true });
console.log(`mutate-omega-lanes: ${right} of ${wanted.length} as they should be`);
process.exit(right === wanted.length ? 0 : 1);
