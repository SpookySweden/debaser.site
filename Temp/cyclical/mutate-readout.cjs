// The readout's render check, shown red (R1205-12 push 3): each mutation breaks one promise in the compiled component and
// Temp/check-cyclical-readout.cjs must fail on it; the compile is restored after each. Run after `npm run checks -- --only
// check-cyclical-readout` has compiled it: node Temp/cyclical/mutate-readout.cjs
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
setTimeout(() => process.exit(3), 5 * 60_000).unref();
const FILE = path.join(__dirname, '..', 'cyclical-readout', 'components', 'backdrops', 'CyclicalReadout.js');
const MUTATIONS = [
  { name: 'READOUT OFF ignored', from: "values.readout !== 'off'", to: 'true' },
  { name: 'shown on any background', from: "id === 'cyclical' ? (0, store_1.backdropValues)('cyclical') : null", to: "(0, store_1.backdropValues)('cyclical')", also: ["const shown = id === 'cyclical' && ", 'const shown = '] },
  { name: 'the clock line shows the title', from: 'children: lines.status', to: 'children: lines.title' },
  // Push 4: PARALLEL's pane lines.
  { name: 'PARALLEL ignored: no pane lines', from: 'const panes = asked === 2 || asked === 3 || asked === 4 ? asked : 1;', to: 'const panes = 1;' },
  { name: 'every pane line at the first pane corner', from: "'--pane': (j + 1) / panes", to: "'--pane': 0" },
  // Push 4b: the label above the windows, the pane lines in the sky, both hidden under 640 wide.
  { name: 'the label left under the windows', from: 'cyclical-readout cyclical-readout-label z-sky-label', to: 'cyclical-readout cyclical-readout-label z-backdrop' },
  { name: 'the pane lines lifted over the windows too', from: 'cyclical-readout cyclical-readout-pane z-backdrop', to: 'cyclical-readout cyclical-readout-pane z-sky-label' },
  { name: 'the label shown at phone width', from: 'bg-hardware text-label max-sm:hidden', to: 'bg-hardware text-label' },
];
const original = fs.readFileSync(FILE, 'utf8');
let bad = 0;
try {
  for (const m of MUTATIONS) {
    if (!original.includes(m.from)) {
      console.log(`MISSING ${m.name}: "${m.from}" not in the compile`);
      bad += 1;
      continue;
    }
    let mutated = original.replace(m.from, m.to);
    if (m.also !== undefined) mutated = mutated.replace(m.also[0], m.also[1]);
    fs.writeFileSync(FILE, mutated);
    const run = spawnSync(process.execPath, [path.join(__dirname, '..', 'check-cyclical-readout.cjs')], { encoding: 'utf8' });
    const why = /AssertionError[^:]*: ([^\n]*)/.exec(run.stderr)?.[1] ?? run.stderr.split('\n').find((l) => l.trim()) ?? '';
    if (run.status === 0) bad += 1;
    console.log(`${run.status === 0 ? 'STILL GREEN' : 'red'}  ${m.name}: ${why.slice(0, 160)}`);
  }
} finally {
  fs.writeFileSync(FILE, original);
}
console.log(bad === 0 ? 'mutate-readout: every mutation turned the check red' : `mutate-readout: ${bad} mutation(s) not caught`);
process.exit(bad === 0 ? 0 : 1);
