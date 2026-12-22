// The freeze plant as it should be: while one is followed every galaxy stays where it was (it piled them all on one spot, and an
// older claim caught that, not claim 12's TWO). Exact-once.
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..', '..');
const f = path.join(ROOT, 'Temp/cyclical/mutate-spread.cjs');
const raw = fs.readFileSync(f, 'utf8');
const s = raw.replace(/\r\n/g, '\n');
const sim = fs.readFileSync(path.join(ROOT, 'app/lib/backdrops/cyclical/sim.ts'), 'utf8').replace(/\r\n/g, '\n');
const a = '    const was = followed(state, env);\n';
const b = '    if (was !== null) follow(state, was);\n';
const from = sim.slice(sim.indexOf(a), sim.indexOf(b) + b.length);
if (sim.split(from).length !== 2 || from.length > 600) throw new Error('sim.ts: no fit');
const to = from
  .replace(a, () => a + '    const still = was === null ? null : [state.rails.matterX.slice(), state.rails.matterY.slice()];\n')
  .replace(b, () => '    if (still !== null) {\n      state.rails.matterX.set(still[0]);\n      state.rails.matterY.set(still[1]);\n    }\n' + b);
const line = s.split('\n').filter((l) => l.startsWith("  'the follow freezes every galaxy':"));
if (line.length !== 1) throw new Error('plant: no fit');
const out = s.replace(line[0], () => `  'the follow freezes every galaxy': ['backdrops/cyclical/sim.ts', ${JSON.stringify(from)}, ${JSON.stringify(to)}],`);
fs.writeFileSync(f, raw.includes('\r\n') ? out.replace(/\n/g, '\r\n') : out);
console.log(to);
