// Plants for Temp/check-cyclical-great-hover.cjs (GL2b hooked up): each breaks the wiring in a copy of app/lib, and the check must go
// red on every one (and green unplanted). Run: node Temp/cyclical/mutate-great-hover.cjs ["name part|name part"]
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..', '..');
const CHECK = path.join(ROOT, 'Temp', 'check-cyclical-great-hover.cjs');
const GREAT = 'backdrops/cyclical/great.ts';
const SIM = 'backdrops/cyclical/sim.ts';
const PLANTS = [
  { name: 'a slice skips a step', file: GREAT, from: '    const step = building.run.next();', to: '    building.run.next();\n    const step = building.run.next();' },
  { name: 'the finished list is not kept (asked again, it starts over)', file: GREAT, from: '  if (done) return done.meetings;', to: '  if (done && budgetMs < 0) return done.meetings;' },
  { name: 'MEETS and MET swapped (the tense of the meeting)', file: GREAT, from: 'f < pick.start ? `MEETS', to: 'f >= pick.end ? `MEETS' },
  { name: 'the last meeting said, not the next', file: GREAT, from: '    if (m.end > f) break;\n', to: '' },
  { name: 'great and quiet swapped', file: GREAT, from: "kept.has(pick) ? 'A GREAT COLLISION' : 'A QUIET JOIN'", to: "kept.has(pick) ? 'A QUIET JOIN' : 'A GREAT COLLISION'" },
  { name: 'the taking said after it has happened', file: GREAT, from: '  if (f < takenAt) parts.push(', to: '  if (f < 2) parts.push(' },
  { name: "HOME's hover gets a meeting from the list", file: SIM, from: '  const great = home ? null : greatLine(state, patch);', to: '  const great = greatLine(state, patch);' },
  { name: 'in a page the list is made at once (a second of work inside the hover)', file: SIM, from: "  if (scope.window === undefined && scope.WorkerGlobalScope === undefined && typeof scope.importScripts !== 'function') return made(meetingsOf(cycle));", to: '  return made(meetingsOf(cycle));' },
  { name: 'in the worker the list is made at once (no window read as node)', file: SIM, from: "scope.window === undefined && scope.WorkerGlobalScope === undefined && typeof scope.importScripts !== 'function'", to: "scope.window === undefined" },
  { name: 'the list is made inside a frame', file: SIM, from: '  const pulse = env.still === true ? 0 : realmGlow(real);', to: '  greatListOf(state.cycle);\n  const pulse = env.still === true ? 0 : realmGlow(real);' },
  { name: 'the hover never shows it (the line dropped)', file: SIM, from: "${great === null ? '' : `\\n${great}`}", to: '' },
];

const run = (lib) => spawnSync(process.execPath, [CHECK], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, ...(lib ? { GREAT_HOVER_LIB: lib } : {}) }, maxBuffer: 1 << 26 });
const tail = (r) => ((r.stdout || '') + (r.stderr || '')).split('\n').filter((l) => /AssertionError|Error:|held/.test(l))[0] ?? '';
const only = process.argv[2] ? process.argv[2].split('|') : null;
const base = run(null);
console.log(`${base.status === 0 ? 'green' : 'RED  '}  unplanted: ${tail(base).slice(0, 160)}`);
let bad = base.status === 0 ? 0 : 1;
const TMP = path.join(ROOT, 'Temp', 'mutate-great-hover-lib');
for (const p of PLANTS.filter((q) => only === null || only.some((o) => q.name.includes(o)))) {
  fs.rmSync(TMP, { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, 'app', 'lib'), TMP, { recursive: true });
  const file = path.join(TMP, p.file);
  const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  if (text.split(p.from).length !== 2) throw new Error(`mutate-great-hover: nothing to break (or more than one) for "${p.name}"`);
  fs.writeFileSync(file, text.replace(p.from, p.to));
  const r = run(TMP);
  const red = r.status !== 0;
  if (!red) bad += 1;
  console.log(`${red ? 'red  ' : 'STILL GREEN'}  ${p.name}${red ? `: ${tail(r).slice(0, 170)}` : ''}`);
}
fs.rmSync(TMP, { recursive: true, force: true });
console.log(bad === 0 ? `mutate-great-hover: unplanted green, all plants turned the check red` : `mutate-great-hover: ${bad} problem(s)`);
process.exit(bad === 0 ? 0 : 1);
