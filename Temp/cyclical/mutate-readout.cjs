// The readout's render check, shown red (R1205-12 push 3): each mutation breaks one promise in the compiled component and
// Temp/check-cyclical-readout.cjs must fail on it; the compile is restored after each. Run after `npm run checks -- --only
// check-cyclical-readout` has compiled it: node Temp/cyclical/mutate-readout.cjs
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 5 * 60_000).unref();
const FILE = path.join(__dirname, '..', 'cyclical-readout', 'components', 'backdrops', 'CyclicalReadout.js');
const SCALE_FILE = path.join(__dirname, '..', 'cyclical-readout', 'lib', 'backdrops', 'shared', 'time-scale.js');
const READOUT_FILE = path.join(__dirname, '..', 'cyclical-readout', 'lib', 'backdrops', 'cyclical', 'readout.js');
const MUTATIONS = [
  { name: 'READOUT OFF ignored', from: "values.readout !== 'off'", to: 'true' },
  { name: 'shown on any background', from: "id === 'cyclical' ? (0, store_1.backdropValues)('cyclical') : null", to: "(0, store_1.backdropValues)('cyclical')", also: ["const ours = id === 'cyclical' && ", 'const ours = '] },
  { name: 'the clock line shows the title', from: 'children: lines.status', to: 'children: lines.title' },
  // Push 4: PARALLEL's pane lines.
  { name: 'PARALLEL ignored: no pane lines', from: 'asked === 2 || asked === 3 || asked === 4 ? asked : 1;', to: '1;' },
  { name: 'every pane line at the first pane corner', from: "'--pane': (j + 1) / panes", to: "'--pane': 0" },
  // Push 4b: the label above the windows, the pane lines in the sky, both hidden under 640 wide.
  { name: 'the label left under the windows', from: ": 'z-sky-label'", to: ": 'z-backdrop'" },
  { name: 'the label over its settings window', from: "'z-menu' : 'z-sky-label'", to: "'z-sky-label' : 'z-sky-label'" },
  { name: 'the pane lines lifted over the windows too', from: 'cyclical-readout cyclical-readout-pane z-backdrop', to: 'cyclical-readout cyclical-readout-pane z-sky-label' },
  { name: 'the label shown at phone width', from: 'bg-hardware text-label max-sm:hidden', to: 'bg-hardware text-label' },
  // SPEC-starfield-3 push 1: the time scale.
  { name: 'the time scale shows the bare number', from: '(0, time_scale_1.scaleWords)(', to: 'String(' },
  { name: 'the time scale ignores the CYCLE length', from: '(sandbox.clock, real, minutes)', to: '(sandbox.clock, real, 60)' },
  { name: 'the time scale not dimmed', from: 'className: "time-scale"', to: 'className: "time-scale-off"' },
  // OMEGA-STRUCTURE part 5: the distance line.
  { file: READOUT_FILE, name: 'wrong unit: billions read as millions', from: '} BILLION LY`', to: '} MILLION LY`' },
  { file: READOUT_FILE, name: 'wrong unit: thousand suns read as millions', from: '} THOUSAND SUNS`', to: '} MILLION SUNS`' },
  { file: READOUT_FILE, name: 'AU read as LY', from: "} AU`;", to: "} LY`;" },
  { file: READOUT_FILE, name: 'home distance shown while home is in view', from: "(of('home-in-view') ?? 0) > 0", to: 'false' },
  { file: READOUT_FILE, name: 'a cosmos line without its view width', from: 'if (view === null || !(view > 0))\n            return null;', to: '' },
  { file: READOUT_FILE, name: 'a galaxy line without its heart reading', from: 'if (kind === null || across === null || heart === null)', to: 'if (false)' },
  { file: READOUT_FILE, name: 'a dwarf is shown a heart', from: "kind === 'DWARF' ? 'THE MIDDLE' : 'THE HEART'", to: "'THE HEART'" },
  // THE HOLE IS FAR (2026-12-24).
  { file: READOUT_FILE, name: 'the corner says how far FROM the heart, not TO it', from: '} TO THE HEART`', to: '} FROM THE HEART`' },
  { file: READOUT_FILE, name: 'the way down not told in AU at the last', from: 'const au = ly * 63_241;', to: 'const au = ly;' },
  { file: READOUT_FILE, name: 'the court line drops the next sun', from: 'return next === null ? from :', to: 'return true ? from :' },
  { name: 'the line drawn among the meters', from: 'children: lines.status', to: "children: lines.status + ' · ' + (where ?? '')" },
  { name: 'the line drawn under the time scale', from: 'inside.galaxy === null ? null', to: 'where === null ? null : (0, jsx_runtime_1.jsx)("div", { "data-time-scale-after": "", children: where })' },
  { name: 'the line not drawn at all', from: 'where === null ? null : (0, jsx_runtime_1.jsx)("div", { "data-cyclical-where": "", children: where })', to: 'null' },
  { file: SCALE_FILE, name: 'the scale drops its one decimal', from: 'n.toFixed(1)', to: 'n.toFixed(0)' },
  { file: SCALE_FILE, name: 'an ease over 1 speeds time up', from: 'Math.min(1, Math.max(0, ease))', to: 'Math.max(0, ease)' },
];
const originals = new Map([FILE, SCALE_FILE, READOUT_FILE].map((file) => [file, fs.readFileSync(file, 'utf8')]));
let bad = 0;
try {
  for (const m of MUTATIONS) {
    const file = m.file ?? FILE;
    const original = originals.get(file);
    if (!original.includes(m.from)) {
      console.log(`MISSING ${m.name}: "${m.from}" not in the compile`);
      bad += 1;
      continue;
    }
    let mutated = original.replace(m.from, m.to);
    if (m.also !== undefined) mutated = mutated.replace(m.also[0], m.also[1]);
    for (const [other, text] of originals) fs.writeFileSync(other, text);
    fs.writeFileSync(file, mutated);
    const run = spawnSync(process.execPath, [path.join(__dirname, '..', 'check-cyclical-readout.cjs')], { encoding: 'utf8' });
    const why = /AssertionError[^:]*: ([^\n]*)/.exec(run.stderr)?.[1] ?? run.stderr.split('\n').find((l) => l.trim()) ?? '';
    if (run.status === 0) bad += 1;
    console.log(`${run.status === 0 ? 'STILL GREEN' : 'red'}  ${m.name}: ${why.slice(0, 160)}`);
  }
} finally {
  for (const [file, text] of originals) fs.writeFileSync(file, text);
}
console.log(bad === 0 ? 'mutate-readout: every mutation turned the check red' : `mutate-readout: ${bad} mutation(s) not caught`);
process.exit(bad === 0 ? 0 : 1);
